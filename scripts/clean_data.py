import json
from pathlib import Path

RAW_PATH = Path("data/raw/vcdb.json")
OUTPUT_PATH = Path("data/breaches_clean.json")

# Correspondance des 2 premiers chiffres du code NAICS vers un grand secteur
NAICS_MAP = {
    "11": "Agriculture",
    "21": "Énergie & Mines",
    "22": "Services publics",
    "23": "Construction",
    "31": "Industrie",
    "32": "Industrie",
    "33": "Industrie",
    "42": "Commerce & Retail",
    "44": "Commerce & Retail",
    "45": "Commerce & Retail",
    "48": "Transport & Logistique",
    "49": "Transport & Logistique",
    "51": "Tech & Médias",
    "52": "Finance & Assurance",
    "53": "Immobilier",
    "54": "Services & Conseil",
    "55": "Services & Conseil",
    "56": "Services & Conseil",
    "61": "Éducation",
    "62": "Santé",
    "71": "Culture & Loisirs",
    "72": "Hôtellerie & Restauration",
    "81": "Autres services",
    "92": "Administration publique",
}

ACTION_LABELS = {
    "hacking": "Hacking",
    "malware": "Malware / Ransomware",
    "social": "Ingénierie sociale / Phishing",
    "error": "Erreur humaine",
    "misuse": "Abus interne",
    "physical": "Physique",
    "environmental": "Environnemental",
}


def get_sector(industry_code: str) -> str:
  if not industry_code:
    return "Inconnu"
  code = str(industry_code)[:2]
  return NAICS_MAP.get(code, "Inconnu")


def get_main_action(action_dict: dict) -> tuple[str, str]:
  """Retourne (action_principale, detail_variete)."""
  if not isinstance(action_dict, dict):
    return "Inconnu", "Inconnu"

  for key in ACTION_LABELS:
    if key in action_dict:
      label = ACTION_LABELS[key]
      varieties = action_dict[key].get("variety", [])
      # Si c'est un ransomware explicite dans malware, on le met en avant
      if key == "malware" and "Ransomware" in varieties:
        label = "Ransomware"
      detail = varieties[0] if varieties else "Inconnu"
      return label, detail

  return "Inconnu", "Inconnu"


def get_main_actor(actor_dict: dict) -> str:
  if not isinstance(actor_dict, dict):
    return "Inconnu"
  for key, label in [
      ("external", "Externe"),
      ("internal", "Interne"),
      ("partner", "Partenaire"),
  ]:
    if key in actor_dict:
      return label
  return "Inconnu"


def main():
  with open(RAW_PATH, "r", encoding="utf-8") as f:
    raw_data = json.load(f)

  cleaned = []

  for inc in raw_data:
    # Filtrer pour garder uniquement les incidents avec date valide
    timeline = inc.get("timeline", {}).get("incident", {})
    year = timeline.get("year")
    if not year or year < 2010:
      continue

    month = timeline.get("month") or 1
    day = timeline.get("day") or 1
    date_str = f"{year:04d}-{int(month):02d}-{int(day):02d}"

    # Garder les vraies fuites / impacts confidentialité si disponible
    conf = inc.get("attribute", {}).get("confidentiality", {})
    data_disclosure = conf.get("data_disclosure", "Unknown")
    records = conf.get("data_total")  # Peut être absent ou None

    # Victime (pays, secteur)
    victim = inc.get("victim", {})
    countries = victim.get("country", [])
    country = countries[0] if countries else "Unknown"
    sector = get_sector(victim.get("industry"))

    # Action et acteur
    action_label, action_detail = get_main_action(inc.get("action", {}))
    actor_label = get_main_actor(inc.get("actor", {}))

    # Types de données touchées (ex: Personal, Credentials, Medical)
    data_types = [
        d.get("variety")
        for d in conf.get("data", [])
        if isinstance(d, dict) and d.get("variety") and d.get("variety") != "Unknown"
    ]

    cleaned.append({
        "id": inc.get("incident_id", ""),
        "date": date_str,
        "year": int(year),
        "country": country,
        "sector": sector,
        "actor": actor_label,
        "vector": action_label,
        "vector_detail": action_detail,
        "data_disclosure": data_disclosure,
        "records_exposed": int(records) if isinstance(records, (int, float)) else None,
        "data_types": data_types[:3],  # Max 3 pour garder le fichier léger
    })

  # Écriture minifiée pour GitHub Pages
  OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
  with open(OUTPUT_PATH, "w", encoding="utf-8") as f:
    json.dump(cleaned, f, ensure_ascii=False, separators=(",", ":"))

  size_mb = OUTPUT_PATH.stat().st_size / (1024 * 1024)
  print(f"Fini ! {len(cleaned)} incidents exportés vers {OUTPUT_PATH}")
  print(f"Taille finale : {size_mb:.2f} Mo")

  # Aperçu rapide de quelques stats
  with_records = sum(1 for x in cleaned if x["records_exposed"])
  fr_count = sum(1 for x in cleaned if x["country"] == "FR")
  print(f"Incidents avec 'records_exposed' renseigné : {with_records}")
  print(f"Incidents France (FR) conservés : {fr_count}")


if __name__ == "__main__":
  main()
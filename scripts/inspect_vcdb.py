import json 
from collections import Counter
from pathlib import Path

# Chemin vers le fichier brut
RAW_PATH = Path("data/raw/vcdb.json")

with open(RAW_PATH, "r", encoding="utf-8") as f:
    data = json.load(f)

print(f"Nombre total d'incidents : {len(data)}")

# Afficher les clés principales du premier incident
print("\nClés principales d'un incident :")
print(list(data[0].keys()))

# Compter les années et les pays
years = Counter()
countries = Counter()
fr_years = Counter()

for incident in data:
    year = incident.get("timeline", {}).get("incident", {}).get("year")
    if year:
        years[year] += 1

    # Dans VCDB, victim.country est souvent une liste (ex : ["FR"])
    victim_countries = incident.get("victim", {}).get("country", [])
    for c in victim_countries:
        countries[c] += 1
        if c == "FR" and year:
            fr_years[year] += 1

print("\nTop 10 des pays :")
print(countries.most_common(10))

print("\nRépartition des incidents FR par année (trié par année) :")
print(sorted(fr_years.items()))

print("\nDernières années présentes dans la base globale :")
print(sorted(years.items())[-10:])

# Afficher un exemple d'incident français formaté pour voir les champs exacts
for incident in data:
    if "FR" in incident.get("victim", {}).get("country", []):
        print("\nExemple d'incident FR :")
        print(json.dumps(incident, indent=2, ensure_ascii=False)[:1500])
        break
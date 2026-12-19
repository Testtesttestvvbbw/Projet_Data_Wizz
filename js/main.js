/**
 * Point d'entrée principal :
 * - Charge data/breaches_clean.json
 * - Branche les filtres globaux sur les graphiques
 */
let allData = [];

function updateVisualizations() {
  const country = document.getElementById("country-filter").value;
  const metric = document.getElementById("metric-filter").value;

  const filtered =
    country === "ALL"
      ? allData
      : allData.filter((d) => d.country === country);

  // Appel du graphique
  window.renderTimelineChart(filtered, { metric });

  // Quand ton binôme aura fini chart_breakdown.js :
  // window.renderBreakdownChart(filtered, { metric });
}

d3.json("data/breaches_clean.json")
  .then((data) => {
    allData = data;
    updateVisualizations();

    document
      .getElementById("country-filter")
      .addEventListener("change", updateVisualizations);
    document
      .getElementById("metric-filter")
      .addEventListener("change", updateVisualizations);
  })
  .catch((err) => {
    console.error("Erreur de chargement des données :", err);
  });
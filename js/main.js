// js/main.js
let allData = [];

d3.json("data/breaches_clean.json")
  .then(data => {
    allData = data;
    populateFilters(allData);
    TimelineChart.init();
    BreakdownChart.init();
    updateTimeline();
    updateBreakdown();
  })
  .catch(err => console.error("Erreur chargement JSON :", err));

function populateFilters(data) {
  const years = Array.from(new Set(data.map(d => d.year).filter(Boolean))).sort((a, b) => b - a);
  const sectors = Array.from(new Set(data.map(d => d.sector).filter(Boolean))).sort();

  const yearSelect = d3.select("#filter-year");
  years.forEach(y => yearSelect.append("option").attr("value", y).text(y));

  const sectorSelect = d3.select("#filter-sector");
  sectors.forEach(s => sectorSelect.append("option").attr("value", s).text(s));

  // Filtre global (Zone géographique) -> met à jour les DEUX graphiques
  d3.select("#filter-country").on("change", () => {
    updateTimeline();
    updateBreakdown();
  });

  // Filtres locaux du graphique de droite -> ne met à jour QUE BreakdownChart
  d3.selectAll("#filter-year, #filter-sector").on("change", () => {
    updateBreakdown();
  });

  // Bouton Réinitialiser -> remet tout à zéro et met à jour les deux
  d3.select("#btn-reset").on("click", () => {
    d3.select("#filter-year").property("value", "all");
    d3.select("#filter-country").property("value", "all");
    d3.select("#filter-sector").property("value", "all");
    updateTimeline();
    updateBreakdown();
  });
}

function updateTimeline() {
  const country = d3.select("#filter-country").property("value");
  const timelineData = allData.filter(d => country === "all" || d.country === country);
  TimelineChart.update(timelineData);
}

function updateBreakdown() {
  const year = d3.select("#filter-year").property("value");
  const country = d3.select("#filter-country").property("value");
  const sector = d3.select("#filter-sector").property("value");

  const breakdownData = allData.filter(d => {
    const matchYear = year === "all" || String(d.year) === year;
    const matchCountry = country === "all" || d.country === country;
    const matchSector = sector === "all" || d.sector === sector;
    return matchYear && matchCountry && matchSector;
  });

  BreakdownChart.update(breakdownData);
}
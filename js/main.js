// js/main.js
let allData = [];

d3.json("data/breaches_clean.json")
  .then(data => {
    allData = data;
    populateFilters(allData);
    BreakdownChart.init();
    TimelineChart.init();
    applyFilters();
  })
  .catch(err => console.error("Erreur chargement JSON :", err));

function populateFilters(data) {
  const years = Array.from(new Set(data.map(d => d.year).filter(Boolean))).sort((a, b) => b - a);
  const sectors = Array.from(new Set(data.map(d => d.sector).filter(Boolean))).sort();

  const yearSelect = d3.select("#filter-year");
  years.forEach(y => yearSelect.append("option").attr("value", y).text(y));

  const sectorSelect = d3.select("#filter-sector");
  sectors.forEach(s => sectorSelect.append("option").attr("value", s).text(s));

  d3.selectAll("#filter-year, #filter-country, #filter-sector").on("change", applyFilters);
  d3.select("#btn-reset").on("click", () => {
    d3.select("#filter-year").property("value", "all");
    d3.select("#filter-country").property("value", "all");
    d3.select("#filter-sector").property("value", "all");
    applyFilters();
  });
}

function applyFilters() {
  const year = d3.select("#filter-year").property("value");
  const country = d3.select("#filter-country").property("value");
  const sector = d3.select("#filter-sector").property("value");

  // Graphique de gauche (Timeline) : filtré uniquement par zone géographique
  const timelineData = allData.filter(d => {
    return country === "all" || d.country === country;
  });

  // Graphique de droite (Breakdown) : filtré par année, zone et secteur
  const breakdownData = allData.filter(d => {
    const matchYear = year === "all" || String(d.year) === year;
    const matchCountry = country === "all" || d.country === country;
    const matchSector = sector === "all" || d.sector === sector;
    return matchYear && matchCountry && matchSector;
  });

  TimelineChart.update(timelineData);
  BreakdownChart.update(breakdownData);
}

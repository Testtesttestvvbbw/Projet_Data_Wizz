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

  // Remplir le filtre Année (droite)
  const yearSelect = d3.select("#filter-year");
  years.forEach(y => yearSelect.append("option").attr("value", y).text(y));

  // Remplir les deux filtres Secteur (gauche ET droite)
  const timelineSectorSelect = d3.select("#filter-timeline-sector");
  const breakdownSectorSelect = d3.select("#filter-sector");
  sectors.forEach(s => {
    timelineSectorSelect.append("option").attr("value", s).text(s);
    breakdownSectorSelect.append("option").attr("value", s).text(s);
  });

  // Filtre global (Zone géographique) -> met à jour les DEUX graphiques
  d3.select("#filter-country").on("change", () => {
    updateTimeline();
    updateBreakdown();
  });

  // Filtres locaux de gauche -> ne met à jour QUE TimelineChart
  d3.selectAll("#filter-timeline-period, #filter-timeline-sector").on("change", () => {
    updateTimeline();
  });

  // Filtres locaux de droite -> ne met à jour QUE BreakdownChart
  d3.selectAll("#filter-year, #filter-sector").on("change", () => {
    updateBreakdown();
  });

  // Bouton Réinitialiser -> remet tout à zéro et met à jour les deux
  d3.select("#btn-reset").on("click", () => {
    d3.select("#filter-country").property("value", "all");
    d3.select("#filter-timeline-period").property("value", "all");
    d3.select("#filter-timeline-sector").property("value", "all");
    d3.select("#filter-year").property("value", "all");
    d3.select("#filter-sector").property("value", "all");
    updateTimeline();
    updateBreakdown();
  });
}

function updateTimeline() {
  const country = d3.select("#filter-country").property("value");
  const period = d3.select("#filter-timeline-period").property("value");
  const sector = d3.select("#filter-timeline-sector").property("value");

  const timelineData = allData.filter(d => {
    const matchCountry = country === "all" || d.country === country;
    const matchSector = sector === "all" || d.sector === sector;

    let matchPeriod = true;
    if (period === "2010-2019") {
      matchPeriod = d.year >= 2010 && d.year <= 2019;
    } else if (period === "2020-2026") {
      matchPeriod = d.year >= 2020 && d.year <= 2026;
    }

    return matchCountry && matchSector && matchPeriod;
  });

  TimelineChart.update(timelineData);
}

function updateBreakdown() {
  const country = d3.select("#filter-country").property("value");
  const year = d3.select("#filter-year").property("value");
  const sector = d3.select("#filter-sector").property("value");

  const breakdownData = allData.filter(d => {
    const matchCountry = country === "all" || d.country === country;
    const matchYear = year === "all" || String(d.year) === year;
    const matchSector = sector === "all" || d.sector === sector;
    return matchCountry && matchYear && matchSector;
  });

  BreakdownChart.update(breakdownData);
}
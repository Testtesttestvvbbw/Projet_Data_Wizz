// js/chart_timeline.js
// Graphique Binôme A : Évolution annuelle par vecteur d'attaque

const TimelineChart = (() => {
  const vectorColors = {
    "Hacking": "#38bdf8",
    "Erreur humaine": "#f59e0b",
    "Abus interne": "#f43f5e",
    "Physique": "#a855f7",
    "Ransomware": "#ef4444",
    "Malware / Ransomware": "#ec4899",
    "Ingénierie sociale / Phishing": "#10b981",
    "Environnemental": "#14b8a6",
    "Inconnu": "#64748b"
  };

  const VECTORS = Object.keys(vectorColors);
  const colorScale = d3
    .scaleOrdinal()
    .domain(VECTORS)
    .range(Object.values(vectorColors))
    .unknown("#94a3b8");

  let container, legendContainer, tooltip;
  let activeVector = null; // Pour filtrer/surligner au clic sur la légende
  let currentData = [];

  function init() {
    container = d3.select("#chart-timeline");
    legendContainer = d3.select("#legend-timeline");
    tooltip = d3.select("#tooltip");
  }

  function update(data) {
    currentData = data;
    if (!container || container.empty()) init();

    container.selectAll("*").remove();
    legendContainer.selectAll("*").remove();

    if (!data || data.length === 0) {
      container
        .append("p")
        .style("color", "#94a3b8")
        .style("text-align", "center")
        .style("padding", "2rem 0")
        .text("Aucun incident ne correspond aux filtres sélectionnés.");
      return;
    }

    const margin = { top: 20, right: 20, bottom: 45, left: 55 };
    const width = 620 - margin.left - margin.right;
    const height = 400 - margin.top - margin.bottom;

    const svg = container
      .append("svg")
      .attr("viewBox", `0 0 ${width + margin.left + margin.right} ${height + margin.top + margin.bottom}`)
      .attr("preserveAspectRatio", "xMidYMid meet")
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    // Agrégation par année et par vecteur
    const years = Array.from(new Set(data.map(d => d.year))).sort(d3.ascending);
    const aggregated = years.map(year => {
      const row = { year, total: 0 };
      VECTORS.forEach(v => (row[v] = 0));

      data
        .filter(d => d.year === year)
        .forEach(d => {
          const v = VECTORS.includes(d.vector) ? d.vector : "Inconnu";
          row[v] += 1;
          row.total += 1;
        });

      return row;
    });

    const activeVectors = VECTORS.filter(v => aggregated.some(row => row[v] > 0));
    const series = d3.stack().keys(activeVectors)(aggregated);

    const x = d3.scaleBand().domain(years).range([0, width]).padding(0.2);
    const maxY = d3.max(aggregated, d => d.total) || 1;
    const y = d3.scaleLinear().domain([0, maxY]).nice().range([height, 0]);

    // Grille horizontale
    svg
      .append("g")
      .attr("class", "grid")
      .call(d3.axisLeft(y).ticks(5).tickSize(-width).tickFormat(""))
      .selectAll("line")
      .attr("stroke", "#334155")
      .attr("stroke-opacity", 0.4)
      .attr("stroke-dasharray", "3,3");

    svg.selectAll(".grid .domain").remove();

    // Axes
    svg
      .append("g")
      .attr("class", "axis axis-x")
      .attr("transform", `translate(0,${height})`)
      .call(d3.axisBottom(x).tickFormat(d3.format("d")))
      .selectAll("text")
      .attr("fill", "#94a3b8")
      .style("font-size", "10px");

    svg
      .append("g")
      .attr("class", "axis axis-y")
      .call(d3.axisLeft(y).ticks(5).tickFormat(d3.format("d")))
      .selectAll("text")
      .attr("fill", "#94a3b8")
      .style("font-size", "11px");

    svg.selectAll(".domain, .tick line").attr("stroke", "#334155");

    // Libellé axe Y
    svg
      .append("text")
      .attr("transform", "rotate(-90)")
      .attr("x", -height / 2)
      .attr("y", -42)
      .attr("text-anchor", "middle")
      .attr("fill", "#94a3b8")
      .style("font-size", "12px")
      .text("Nombre d'incidents");

    // Dessin des barres empilées avec survol interactif
    svg
      .selectAll("g.layer")
      .data(series)
      .join("g")
      .attr("class", "layer")
      .attr("fill", d => colorScale(d.key))
      .selectAll("rect")
      .data(d =>
        d.map(point => ({
          vector: d.key,
          year: point.data.year,
          total: point.data.total,
          y0: point[0],
          y1: point[1],
          count: point[1] - point[0]
        }))
      )
      .join("rect")
      .attr("x", d => x(d.year))
      .attr("width", x.bandwidth())
      .attr("y", height)
      .attr("height", 0)
      .attr("rx", 2)
      .style("cursor", "pointer")
      .style("opacity", d => (!activeVector || d.vector === activeVector ? 1 : 0.2))
      .on("mouseover", function (event, d) {
        if (d.count === 0) return;
        const pct = ((d.count / d.total) * 100).toFixed(1);

        d3.select(this)
          .attr("stroke", "#f8fafc")
          .attr("stroke-width", 1)
          .style("opacity", 0.85);

        tooltip
          .style("display", "block")
          .html(`
            <strong>${d.year}</strong><br>
            Vecteur : <span style="color:${colorScale(d.vector)};font-weight:600">${d.vector}</span><br>
            Incidents : <strong>${d3.format(",")(d.count).replace(/,/g, " ")}</strong> (${pct} % de l'année)<br>
            Total année : ${d3.format(",")(d.total).replace(/,/g, " ")}
          `);
      })
      .on("mousemove", event => {
        tooltip
          .style("left", `${event.pageX + 12}px`)
          .style("top", `${event.pageY - 28}px`);
      })
      .on("mouseout", function (event, d) {
        d3.select(this)
          .attr("stroke", "none")
          .style("opacity", !activeVector || d.vector === activeVector ? 1 : 0.2);

        tooltip.style("display", "none");
      })
      .transition()
      .duration(500)
      .attr("y", d => y(d.y1))
      .attr("height", d => Math.max(0, y(d.y0) - y(d.y1)));

    // Légende interactive (clic pour isoler un vecteur)
    renderLegend(activeVectors);
  }

  function renderLegend(vectors) {
    const items = legendContainer
      .selectAll(".legend-item")
      .data(vectors)
      .join("button")
      .attr("type", "button")
      .attr("class", "legend-item")
      .style("display", "inline-flex")
      .style("align-items", "center")
      .style("gap", "6px")
      .style("background", "transparent")
      .style("border", "none")
      .style("color", d => (!activeVector || activeVector === d ? "#f1f5f9" : "#64748b"))
      .style("cursor", "pointer")
      .style("font-size", "0.82rem")
      .on("click", (_, vec) => {
        activeVector = activeVector === vec ? null : vec;
        update(currentData);
      });

    items
      .append("span")
      .style("display", "inline-block")
      .style("width", "10px")
      .style("height", "10px")
      .style("border-radius", "2px")
      .style("background-color", d => colorScale(d));

    items.append("span").text(d => d);
  }

  return { init, update };
})();
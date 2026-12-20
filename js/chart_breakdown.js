// js/chart_breakdown.js
// Graphique Binôme B : Répartition des incidents par secteur et vecteur d'attaque

const BreakdownChart = (() => {
  const margin = { top: 10, right: 25, bottom: 45, left: 175 };
  const width = 620;
  const height = 400;
  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;

  let svg, chartGroup, gx, gy, layersGroup, emptyMsg;
  let xScale, yScale, colorScale;
  let activeVector = null; // Pour filtrer/surligner au clic sur la légende
  let currentData = [];

  // Palette de couleurs cohérente avec le thème sombre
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

  function init() {
    const container = d3.select("#chart-breakdown");
    container.selectAll("*").remove();

    svg = container
      .append("svg")
      .attr("viewBox", `0 0 ${width} ${height}`)
      .attr("preserveAspectRatio", "xMidYMid meet");

    chartGroup = svg
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    // Échelles
    xScale = d3.scaleLinear().range([0, innerWidth]);
    yScale = d3.scaleBand().range([0, innerHeight]).padding(0.22);

    colorScale = d3.scaleOrdinal()
      .domain(Object.keys(vectorColors))
      .range(Object.values(vectorColors))
      .unknown("#94a3b8");

    // Groupes pour les axes et les barres
    gx = chartGroup.append("g")
      .attr("class", "axis axis-x")
      .attr("transform", `translate(0,${innerHeight})`);

    gy = chartGroup.append("g")
      .attr("class", "axis axis-y");

    layersGroup = chartGroup.append("g").attr("class", "layers");

    // Libellé de l'axe X
    chartGroup.append("text")
      .attr("x", innerWidth / 2)
      .attr("y", innerHeight + 36)
      .attr("text-anchor", "middle")
      .attr("fill", "#94a3b8")
      .style("font-size", "12px")
      .text("Nombre d'incidents");

    // Message si aucun résultat après filtrage
    emptyMsg = chartGroup.append("text")
      .attr("x", innerWidth / 2)
      .attr("y", innerHeight / 2)
      .attr("text-anchor", "middle")
      .attr("fill", "#94a3b8")
      .style("font-size", "14px")
      .style("display", "none")
      .text("Aucun incident ne correspond aux filtres sélectionnés.");
  }

  function update(data) {
    currentData = data;
    if (!svg) init();

    const tooltip = d3.select("#tooltip");
    const t = () => d3.transition().duration(500);

    // 1. Cas où les filtres ne renvoient aucune donnée
    if (!data || data.length === 0) {
      layersGroup.selectAll("*").remove();
      emptyMsg.style("display", "block");
      return;
    }
    emptyMsg.style("display", "none");

    // 2. Agrégation des données par secteur puis par vecteur
    const vectorsSet = new Set();
    const rolled = d3.rollup(
      data,
      v => v.length,
      d => d.sector || "Inconnu",
      d => {
        const vec = d.vector || "Inconnu";
        vectorsSet.add(vec);
        return vec;
      }
    );

    const vectors = Array.from(vectorsSet);

    // Transformation en tableau plat pour d3.stack(), trié par total décroissant (Top 10)
    let sectorRows = Array.from(rolled, ([sector, vecMap]) => {
      const row = { sector, total: 0 };
      vectors.forEach(vec => {
        const count = vecMap.get(vec) || 0;
        row[vec] = count;
        row.total += count;
      });
      return row;
    })
      .sort((a, b) => d3.descending(a.total, b.total))
      .slice(0, 10);

    // 3. Mise à jour des domaines des échelles
    xScale.domain([0, d3.max(sectorRows, d => d.total) || 1]).nice();
    yScale.domain(sectorRows.map(d => d.sector));

    // Mise à jour des axes avec transition
    gx.transition(t())
      .call(d3.axisBottom(xScale).ticks(5).tickFormat(d3.format("d")))
      .selectAll("text")
      .attr("fill", "#94a3b8");

    gy.transition(t())
      .call(d3.axisLeft(yScale).tickSize(0))
      .selectAll("text")
      .attr("fill", "#f1f5f9")
      .style("font-size", "11px");

    chartGroup.selectAll(".domain, .tick line").attr("stroke", "#334155");

    // 4. Empilement (stack) et dessin des barres avec .join()
    const stackedData = d3.stack().keys(vectors)(sectorRows);

    const layers = layersGroup
      .selectAll("g.layer")
      .data(stackedData, d => d.key)
      .join("g")
      .attr("class", "layer")
      .attr("fill", d => colorScale(d.key));

    layers
      .selectAll("rect")
      .data(
        d => d.map(point => ({ ...point, vector: d.key })),
        d => d.data.sector
      )
      .join(
        enter => enter.append("rect")
          .attr("y", d => yScale(d.data.sector))
          .attr("height", yScale.bandwidth())
          .attr("x", xScale(0))
          .attr("width", 0)
          .attr("rx", 2),
        update => update,
        exit => exit.transition(t()).attr("width", 0).remove()
      )
      .style("cursor", "pointer")
      .on("mouseover", function (event, d) {
        const count = d[1] - d[0];
        const pct = ((count / d.data.total) * 100).toFixed(1);
        d3.select(this).attr("opacity", 0.8).attr("stroke", "#f8fafc").attr("stroke-width", 1);

        tooltip
          .style("display", "block")
          .html(`
            <strong>${d.data.sector}</strong><br>
            Vecteur : <span style="color:${colorScale(d.vector)};font-weight:600">${d.vector}</span><br>
            Incidents : <strong>${d3.format(",")(count).replace(/,/g, " ")}</strong> (${pct} % du secteur)<br>
            Total secteur : ${d3.format(",")(d.data.total).replace(/,/g, " ")}
          `);
      })
      .on("mousemove", event => {
        tooltip
          .style("left", `${event.pageX + 12}px`)
          .style("top", `${event.pageY - 28}px`);
      })
      .on("mouseout", function () {
        d3.select(this).attr("opacity", d => (!activeVector || d.vector === activeVector ? 1 : 0.2))
          .attr("stroke", "none");
        tooltip.style("display", "none");
      })
      .transition(t())
      .attr("y", d => yScale(d.data.sector))
      .attr("height", yScale.bandwidth())
      .attr("x", d => xScale(d[0]))
      .attr("width", d => Math.max(0, xScale(d[1]) - xScale(d[0])))
      .attr("opacity", d => (!activeVector || d.vector === activeVector ? 1 : 0.2));

    // 5. Mise à jour de la légende interactive
    renderLegend(vectors);
  }

  function renderLegend(vectors) {
    const legend = d3.select("#legend-breakdown");
    legend.selectAll("*").remove();

    const items = legend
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

    items.append("span")
      .style("width", "10px")
      .style("height", "10px")
      .style("border-radius", "2px")
      .style("background-color", d => colorScale(d));

    items.append("span").text(d => d);
  }

  return { init, update };
})();

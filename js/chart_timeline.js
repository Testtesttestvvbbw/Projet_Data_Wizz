/**
 * Module D3.js : graphique en barres empilées par année et par vecteur d'attaque.
 * Exposé via window.renderTimelineChart(data, options).
 */
(function () {
  const VECTORS = [
    "Hacking",
    "Ransomware",
    "Malware / Ransomware",
    "Ingénierie sociale / Phishing",
    "Erreur humaine",
    "Abus interne",
    "Physique",
    "Inconnu",
  ];

  // Palette fixe pour garder les mêmes couleurs entre tous les graphiques
  const colorScale = d3
    .scaleOrdinal()
    .domain(VECTORS)
    .range([
      "#38bdf8", // Hacking
      "#ef4444", // Ransomware
      "#f97316", // Malware / Ransomware
      "#eab308", // Ingénierie sociale / Phishing
      "#22c55e", // Erreur humaine
      "#a855f7", // Abus interne
      "#ec4899", // Physique
      "#64748b", // Inconnu
    ]);

  // Formatage lisible des grands nombres (ex: 1,2 M)
  const formatRecords = (val) => {
    if (val >= 1e9) return (val / 1e9).toFixed(2) + " Md";
    if (val >= 1e6) return (val / 1e6).toFixed(2) + " M";
    if (val >= 1e3) return (val / 1e3).toFixed(1) + " k";
    return d3.format(",d")(val);
  };

  window.renderTimelineChart = function (data, { metric = "count" } = {}) {
    const container = d3.select("#timeline-chart");
    const legendContainer = d3.select("#timeline-legend");
    const tooltip = d3.select("#tooltip");

    // Nettoyage avant redraw (lors d'un changement de filtre)
    container.selectAll("*").remove();
    legendContainer.selectAll("*").remove();

    const margin = { top: 20, right: 20, bottom: 40, left: 65 };
    const width = 960 - margin.left - margin.right;
    const height = 420 - margin.top - margin.bottom;

    const svg = container
      .append("svg")
      .attr("viewBox", `0 0 ${width + margin.left + margin.right} ${height + margin.top + margin.bottom}`)
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    // 1. Agrégation des données par année puis par vecteur
    const years = Array.from(new Set(data.map((d) => d.year))).sort(d3.ascending);

    const aggregated = years.map((year) => {
      const row = { year };
      VECTORS.forEach((v) => (row[v] = 0));

      data
        .filter((d) => d.year === year)
        .forEach((d) => {
          const v = VECTORS.includes(d.vector) ? d.vector : "Inconnu";
          if (metric === "count") {
            row[v] += 1;
          } else {
            // On ignore les null pour éviter NaN
            row[v] += d.records_exposed ? d.records_exposed : 0;
          }
        });

      return row;
    });

    // 2. Empilement D3 (stack)
    const stack = d3.stack().keys(VECTORS);
    const series = stack(aggregated);

    // 3. Échelles X et Y
    const x = d3.scaleBand().domain(years).range([0, width]).padding(0.2);

    const maxY = d3.max(series, (layer) => d3.max(layer, (d) => d[1])) || 1;
    const y = d3.scaleLinear().domain([0, maxY]).nice().range([height, 0]);

    // 4. Grille horizontale
    svg
      .append("g")
      .attr("class", "grid")
      .call(d3.axisLeft(y).ticks(6).tickSize(-width).tickFormat(""));

    // 5. Axes
    svg
      .append("g")
      .attr("class", "axis")
      .attr("transform", `translate(0,${height})`)
      .call(d3.axisBottom(x).tickFormat(d3.format("d")));

    svg
      .append("g")
      .attr("class", "axis")
      .call(
        d3
          .axisLeft(y)
          .ticks(6)
          .tickFormat(metric === "count" ? d3.format("d") : formatRecords)
      );

    // 6. Dessin des barres empilées avec transitions et survol
    svg
      .selectAll("g.layer")
      .data(series)
      .join("g")
      .attr("class", "layer")
      .attr("fill", (d) => colorScale(d.key))
      .selectAll("rect")
      .data((layer) =>
        layer.map((d) => ({
          vector: layer.key,
          year: d.data.year,
          y0: d[0],
          y1: d[1],
          value: d[1] - d[0],
        }))
      )
      .join("rect")
      .attr("x", (d) => x(d.year))
      .attr("width", x.bandwidth())
      // Départ à 0 pour l'animation d'entrée
      .attr("y", height)
      .attr("height", 0)
      .on("mousemove", (event, d) => {
        if (d.value === 0) return;
        const formattedValue =
          metric === "count"
            ? `${d.value} incident${d.value > 1 ? "s" : ""}`
            : `${formatRecords(d.value)} comptes exposés`;

        tooltip
          .classed("hidden", false)
          .style("left", `${event.clientX + 14}px`)
          .style("top", `${event.clientY - 14}px`)
          .html(
            `<strong>${d.year}</strong><br/>` +
              `<span style="color:${colorScale(d.vector)}">●</span> ${d.vector}<br/>` +
              `${formattedValue}`
          );
      })
      .on("mouseleave", () => {
        tooltip.classed("hidden", true);
      })
      .transition()
      .duration(600)
      .attr("y", (d) => y(d.y1))
      .attr("height", (d) => Math.max(0, y(d.y0) - y(d.y1)));

    // 7. Légende (affiche uniquement les vecteurs présents)
    const activeVectors = VECTORS.filter((v) =>
      aggregated.some((row) => row[v] > 0)
    );

    activeVectors.forEach((vector) => {
      const item = legendContainer.append("div").attr("class", "legend-item");
      item
        .append("span")
        .attr("class", "legend-color")
        .style("background-color", colorScale(vector));
      item.append("span").text(vector);
    });
  };
})();
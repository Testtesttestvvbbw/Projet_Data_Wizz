(function () {
  // Même palette que BreakdownChart pour que les couleurs correspondent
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
  const colorScale = d3.scaleOrdinal().domain(VECTORS).range(Object.values(vectorColors));

  const formatRecords = (val) => {
    if (val >= 1e9) return (val / 1e9).toFixed(2) + " Md";
    if (val >= 1e6) return (val / 1e6).toFixed(2) + " M";
    if (val >= 1e3) return (val / 1e3).toFixed(1) + " k";
    return d3.format(",d")(val);
  };

  let container, legendContainer, tooltip;

  window.TimelineChart = {
    init() {
      container = d3.select("#chart-timeline");
      legendContainer = d3.select("#legend-timeline");
      tooltip = d3.select("#tooltip");
    },

    update(data, { metric = "count" } = {}) {
      if (!container || container.empty()) return;

      container.selectAll("*").remove();
      legendContainer.selectAll("*").remove();

      if (!data.length) {
        container.append("p").text("Aucun incident pour ces filtres.");
        return;
      }

      const margin = { top: 20, right: 20, bottom: 40, left: 65 };
      const width = 960 - margin.left - margin.right;
      const height = 420 - margin.top - margin.bottom;

      const svg = container
        .append("svg")
        .attr(
          "viewBox",
          `0 0 ${width + margin.left + margin.right} ${height + margin.top + margin.bottom}`
        )
        .append("g")
        .attr("transform", `translate(${margin.left},${margin.top})`);

      // Agrégation par année et vecteur
      const years = Array.from(new Set(data.map((d) => d.year))).sort(d3.ascending);
      const aggregated = years.map((year) => {
        const row = { year };
        VECTORS.forEach((v) => (row[v] = 0));
        data
          .filter((d) => d.year === year)
          .forEach((d) => {
            const v = VECTORS.includes(d.vector) ? d.vector : "Inconnu";
            row[v] += metric === "count" ? 1 : d.records_exposed || 0;
          });
        return row;
      });

      const series = d3.stack().keys(VECTORS)(aggregated);
      const x = d3.scaleBand().domain(years).range([0, width]).padding(0.2);
      const maxY = d3.max(series, (layer) => d3.max(layer, (d) => d[1])) || 1;
      const y = d3.scaleLinear().domain([0, maxY]).nice().range([height, 0]);

      svg.append("g").attr("class", "grid").call(d3.axisLeft(y).ticks(6).tickSize(-width).tickFormat(""));
      svg.append("g").attr("class", "axis").attr("transform", `translate(0,${height})`).call(d3.axisBottom(x).tickFormat(d3.format("d")));
      svg.append("g").attr("class", "axis").call(d3.axisLeft(y).ticks(6).tickFormat(metric === "count" ? d3.format("d") : formatRecords));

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
        .attr("y", height)
        .attr("height", 0)
        .on("mousemove", (event, d) => {
          if (d.value === 0 || tooltip.empty()) return;
          const label =
            metric === "count"
              ? `${d.value} incident${d.value > 1 ? "s" : ""}`
              : `${formatRecords(d.value)} comptes exposés`;
          tooltip
            .classed("hidden", false)
            .style("left", `${event.clientX + 14}px`)
            .style("top", `${event.clientY - 14}px`)
            .html(`<strong>${d.year}</strong><br/><span style="color:${colorScale(d.vector)}">●</span> ${d.vector}<br/>${label}`);
        })
        .on("mouseleave", () => !tooltip.empty() && tooltip.classed("hidden", true))
        .transition()
        .duration(600)
        .attr("y", (d) => y(d.y1))
        .attr("height", (d) => Math.max(0, y(d.y0) - y(d.y1)));

        VECTORS.filter((v) => aggregated.some((row) => row[v] > 0)).forEach((vector) => {
          const item = legendContainer
            .append("div")
            .attr("class", "legend-item")
            .style("display", "inline-flex")
            .style("align-items", "center")
            .style("gap", "6px")
            .style("font-size", "0.82rem")
            .style("color", "#f1f5f9");
  
          item
            .append("span")
            .style("display", "inline-block")
            .style("width", "10px")
            .style("height", "10px")
            .style("border-radius", "2px")
            .style("background-color", colorScale(vector));
  
          item.append("span").text(vector);
      });
    },
  };
})();
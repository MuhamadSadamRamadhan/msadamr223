const svgNamespace = "http://www.w3.org/2000/svg";
const number = new Intl.NumberFormat("id-ID");
function svg(tag, attributes, text) {
  const element = document.createElementNS(svgNamespace, tag);
  for (const [key, value] of Object.entries(attributes))
    element.setAttribute(key, value);
  if (text !== undefined) element.textContent = text;
  return element;
}
export function dashboard() {
  const table = document.querySelector("#dashboard table");
  const [series, month, type] = document.querySelectorAll(".filters select");
  const months = Array.from(table.tHead.rows[0].cells)
    .slice(1, -1)
    .map((cell) => cell.textContent.trim());
  const rows = Array.from(table.tBodies[0].rows).map((row) => ({
    label: row.cells[0].textContent.trim(),
    recordedTotal: row.cells[row.cells.length - 1].textContent.trim(),
    values: Array.from(row.cells)
      .slice(1, -1)
      .map((cell) => {
        const text = cell.textContent.trim();
        return /^\d[\d.]*$/.test(text)
          ? Number(text.replaceAll(".", ""))
          : null;
      }),
  }));
  // The overview and chart share the visible source table on every page load.
  for (const link of document.querySelectorAll(
    '#ringkasan a[href="#dashboard"]',
  )) {
    const row = rows.find(
      (item) => item.label === link.querySelector("span").textContent.trim(),
    );
    if (row)
      link.querySelector("b").textContent =
        row.recordedTotal || "Belum tersedia";
  }
  rows.forEach((row, i) => series.add(new Option(row.label, i)));
  series.value = String(rows.findIndex((row) => row.label === "Safety Patrol"));
  month.add(new Option("Semua bulan", "all"));
  months.forEach((label, i) =>
    month.add(new Option(i === 6 ? "1–4 Des" : label, i)),
  );
  const chart = document.querySelector("#trend");
  const readout = document.querySelector("#readout");
  function render() {
    const report = rows[Number(series.value)];
    const points = report.values
      .map((value, i) => ({ value, i, label: i === 6 ? "1–4 Des" : months[i] }))
      .filter(
        (point) => month.value === "all" || point.i === Number(month.value),
      );
    const values = points.filter((point) => point.value !== null);
    const total = values.reduce((sum, point) => sum + point.value, 0);
    const maximum = Math.max(1, ...values.map((point) => point.value));
    document.querySelector("#metric").textContent = values.length
      ? number.format(total)
      : "Belum tersedia";
    const summary = report.label + " · " + month.selectedOptions[0].textContent;
    readout.textContent = summary;
    chart.replaceChildren(svg("title", {}, summary));
    const bottom = 173;
    for (const fraction of [0, 0.5, 1]) {
      const y = bottom - fraction * 140;
      chart.append(
        svg("line", {
          x1: 60,
          x2: 656,
          y1: y,
          y2: y,
          stroke: "#567274",
          "stroke-dasharray": "3 5",
        }),
        svg(
          "text",
          { x: 46, y: y + 4, "text-anchor": "end" },
          number.format(Math.round(fraction * maximum)),
        ),
      );
    }
    let path = "";
    points.forEach((point, k) => {
      const x =
        points.length === 1 ? 350 : 72 + (k * 565) / (points.length - 1);
      const y = bottom - (point.value / maximum) * 140;
      chart.append(
        svg("text", { x, y: 201, "text-anchor": "middle" }, point.label),
      );
      if (point.value === null) {
        path += " ";
        return;
      }
      const label =
        point.label + " · " + number.format(point.value) + " laporan";
      const mark =
        type.value === "line"
          ? svg("circle", { cx: x, cy: y, r: 6, fill: "#eadcc8" })
          : svg("rect", {
              x: x - 17,
              y: y - 1,
              width: 34,
              height: Math.max(2, bottom - y + 1),
              rx: 2,
              fill: "#7fb3b8",
            });
      path += (!path || path.endsWith(" ") ? "M" : "L") + x + " " + y;
      mark.setAttribute("tabindex", "0");
      mark.setAttribute("role", "img");
      mark.setAttribute("aria-label", label);
      mark.setAttribute("class", "chart-point");
      mark.append(svg("title", {}, label));
      for (const event of ["pointerenter", "focus", "click"])
        mark.addEventListener(event, () => (readout.textContent = label));
      chart.append(mark);
    });
    if (type.value === "line")
      chart.insertBefore(
        svg("path", {
          d: path,
          pathLength: 1,
          class: "draw",
          fill: "none",
          stroke: "#7fb3b8",
          "stroke-width": 3,
          "pointer-events": "none",
        }),
        chart.querySelector(".chart-point"),
      );
  }
  [series, month, type].forEach((input) =>
    input.addEventListener("change", render),
  );
  render();
}

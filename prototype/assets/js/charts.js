/* =========================================================
   CMMS — lightweight SVG charts (no dependencies)
   ========================================================= */
(function () {
  "use strict";
  const CMMS = (window.CMMS = window.CMMS || {});
  let uid = 0;

  function smoothPath(pts) {
    if (!pts.length) return "";
    if (pts.length < 3) return "M" + pts.map((p) => p.join(",")).join(" L");
    let d = `M${pts[0][0]},${pts[0][1]}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[i + 2] || p2;
      const c1x = p1[0] + (p2[0] - p0[0]) / 6;
      const c1y = p1[1] + (p2[1] - p0[1]) / 6;
      const c2x = p2[0] - (p3[0] - p1[0]) / 6;
      const c2y = p2[1] - (p3[1] - p1[1]) / 6;
      d += ` C${c1x.toFixed(2)},${c1y.toFixed(2)} ${c2x.toFixed(2)},${c2y.toFixed(2)} ${p2[0].toFixed(2)},${p2[1].toFixed(2)}`;
    }
    return d;
  }

  /**
   * Sparkline
   * @param {number[]} values
   */
  function sparkline(values, opts) {
    const o = Object.assign({ width: 112, height: 34, color: "#4f46e5", fill: true, pad: 3 }, opts || {});
    const id = `sp${++uid}`;
    const max = Math.max.apply(null, values);
    const min = Math.min.apply(null, values);
    const range = max - min || 1;
    const innerW = o.width - o.pad * 2;
    const innerH = o.height - o.pad * 2;

    const pts = values.map((v, i) => [
      o.pad + (i / (values.length - 1)) * innerW,
      o.pad + innerH - ((v - min) / range) * innerH
    ]);

    const line = smoothPath(pts);
    const area = `${line} L${pts[pts.length - 1][0].toFixed(2)},${o.height} L${pts[0][0].toFixed(2)},${o.height} Z`;
    const last = pts[pts.length - 1];

    return `<svg class="kpi__spark" width="${o.width}" height="${o.height}" viewBox="0 0 ${o.width} ${o.height}" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${o.color}" stop-opacity=".26"/>
          <stop offset="100%" stop-color="${o.color}" stop-opacity="0"/>
        </linearGradient>
      </defs>
      ${o.fill ? `<path d="${area}" fill="url(#${id})"/>` : ""}
      <path d="${line}" stroke="${o.color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="${last[0].toFixed(2)}" cy="${last[1].toFixed(2)}" r="2.4" fill="${o.color}" stroke="var(--surface)" stroke-width="1.6"/>
    </svg>`;
  }

  /**
   * Donut
   * @param {{label:string,value:number,color:string}[]} items
   */
  function donut(items, opts) {
    const o = Object.assign({ size: 150, stroke: 15, gap: 0.012 }, opts || {});
    const r = (o.size - o.stroke) / 2;
    const c = 2 * Math.PI * r;
    const total = items.reduce((s, i) => s + i.value, 0) || 1;
    let offset = 0;

    const arcs = items
      .map((item) => {
        const frac = item.value / total;
        const len = Math.max(frac * c - o.gap * c, 0.8);
        const seg = `<circle cx="${o.size / 2}" cy="${o.size / 2}" r="${r}"
          fill="none" stroke="${item.color}" stroke-width="${o.stroke}"
          stroke-dasharray="${len.toFixed(2)} ${(c - len).toFixed(2)}"
          stroke-dashoffset="${(-offset * c).toFixed(2)}"
          stroke-linecap="butt"/>`;
        offset += frac;
        return seg;
      })
      .join("");

    return `<svg width="${o.size}" height="${o.size}" viewBox="0 0 ${o.size} ${o.size}"
      style="transform:rotate(-90deg)" aria-hidden="true">
      <circle cx="${o.size / 2}" cy="${o.size / 2}" r="${r}" fill="none"
        stroke="var(--surface-3)" stroke-width="${o.stroke}"/>
      ${arcs}
    </svg>`;
  }

  /**
   * Vertical bars
   * @param {{label:string,value:number,current?:boolean}[]} items
   */
  function bars(items, opts) {
    const o = Object.assign({ min: 0, max: 100, unit: "%" }, opts || {});
    const cols = items
      .map((item) => {
        const pct = Math.max(6, ((item.value - o.min) / (o.max - o.min)) * 100);
        return `<div class="bars__col ${item.current ? "is-current" : ""}" title="${item.label}: ${item.value}${o.unit}">
          <div class="bars__bar" style="height:${pct.toFixed(1)}%"></div>
          <span class="bars__x">${item.label}</span>
        </div>`;
      })
      .join("");
    return `<div class="bars">${cols}</div>`;
  }

  /**
   * Horizontal mini distribution bar (100% width, segments)
   */
  function stacked(items) {
    const total = items.reduce((s, i) => s + i.value, 0) || 1;
    const segs = items
      .map(
        (i) =>
          `<i style="width:${((i.value / total) * 100).toFixed(2)}%;background:${i.color};height:100%;display:block"></i>`
      )
      .join("");
    return `<div style="display:flex;height:7px;border-radius:99px;overflow:hidden;gap:2px">${segs}</div>`;
  }

  CMMS.charts = { sparkline, donut, bars, stacked };
})();

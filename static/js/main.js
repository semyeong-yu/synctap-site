/* SyncTAP project page: nav, logo animation, result charts, tabs, image zoom, BibTeX copy. */
(() => {
"use strict";
const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

/* ---------------- Data (paper Tables 1 and 2) ---------------- */
// Synchronization: [δ_mean, δ_median, δ_std (ms), A@100, A@500 (%)]. "No Sync" = error of predicting zero offset.
const SYNC = {
  metrics: [
    { label: "δ<sub>mean</sub>", unit: "ms", lower: true },
    { label: "δ<sub>median</sub>", unit: "ms", lower: true },
    { label: "δ<sub>std</sub>", unit: "ms", lower: true },
    { label: "A@100", unit: "%", lower: false },
    { label: "A@500", unit: "%", lower: false },
  ],
  datasets: {
    "MV-Kubric2": [
      ["No Sync", 351.1, 325.3, 188.7, 9.9, 39.3], ["SyncNeRF", 386.4, 345.8, 408.0, 5.4, 37.2],
      ["MASt3R", 157.0, 147.6, 79.2, 40.0, 74.7], ["VisualSync", 94.4, 73.3, 71.7, 56.9, 85.0],
      ["SyncTAP (Ours)", 30.2, 25.4, 18.2, 73.3, 94.1]],
    "Panoptic Studio": [
      ["No Sync", 361.1, 355.6, 163.6, 8.3, 33.4], ["SyncNeRF", 350.3, 344.9, 445.3, 11.6, 33.8],
      ["MASt3R", 479.6, 511.1, 209.7, 14.4, 42.0], ["VisualSync", 168.5, 166.7, 89.2, 31.5, 67.8],
      ["SyncTAP (Ours)", 29.4, 27.5, 18.3, 70.9, 94.0]],
    "DexYCB": [
      ["No Sync", 193.3, 190.0, 57.1, 20.0, 61.5], ["SyncNeRF", 255.0, 229.1, 303.8, 15.4, 51.5],
      ["MASt3R", 233.3, 230.0, 112.5, 18.3, 62.0], ["VisualSync", 133.3, 100.0, 100.8, 45.0, 73.7],
      ["SyncTAP (Ours)", 44.7, 32.4, 33.3, 70.4, 91.4]],
    "3D-POP": [
      ["No Sync", 483.3, 475.0, 163.8, 6.9, 25.1], ["MASt3R", 463.9, 491.7, 219.4, 5.6, 31.4],
      ["VisualSync", 350.0, 341.7, 240.6, 12.5, 38.3], ["SyncTAP (Ours)", 37.2, 38.9, 27.4, 68.2, 93.2]],
    "Harmony4D": [
      ["No Sync", 262.0, 227.8, 150.7, 22.0, 47.3], ["MASt3R", 392.6, 363.9, 181.6, 14.4, 43.0],
      ["VisualSync", 264.8, 208.3, 162.6, 25.2, 53.1], ["SyncTAP (Ours)", 135.6, 125.7, 90.3, 49.3, 73.6]],
  },
};

// 3D tracking: [ψ_aj, ψ_pa, ψ_oa (%), δ_mte (cm)] per dataset (paper Table 2, whole-interval protocol).
const TRACK_METHODS = ["MVTracker", "MASt3R + MVTracker", "VisualSync + MVTracker", "MVTracker (re-trained)",
  "MASt3R + MVTracker (re-trained)", "VisualSync + MVTracker (re-trained)", "SyncTAP (Ours)"];
const TRACK = {
  metrics: [
    { label: "ψ<sub>aj</sub>", unit: "", lower: false, name: "Average Jaccard" },
    { label: "ψ<sub>pa</sub>", unit: "", lower: false, name: "Average position accuracy" },
    { label: "ψ<sub>oa</sub>", unit: "", lower: false, name: "Occlusion accuracy" },
    { label: "δ<sub>mte</sub>", unit: "cm", lower: true, name: "Median trajectory error" },
  ],
  data: {
    whole: {
      "MV-Kubric2":      [[51.6, 70.6, 76.8, 20.4], [50.8, 69.6, 77.3, 20.3], [52.8, 71.1, 78.4, 19.8], [50.3, 70.6, 76.0, 20.8], [54.8, 72.3, 81.1, 16.5], [58.2, 74.3, 83.4, 15.8], [62.0, 73.6, 90.2, 15.8]],
      "Panoptic Studio": [[56.9, 84.1, 67.6, 7.8], [53.0, 81.6, 66.2, 7.6], [51.7, 80.6, 65.0, 7.0], [59.3, 83.6, 70.8, 7.9], [57.5, 83.1, 71.4, 7.3], [59.6, 83.4, 76.6, 6.0], [67.7, 86.5, 85.4, 4.4]],
      "DexYCB":          [[67.4, 82.7, 80.6, 3.22], [66.4, 82.2, 79.0, 3.37], [67.2, 83.4, 79.7, 2.98], [65.5, 81.4, 82.1, 3.53], [64.4, 81.1, 80.7, 3.64], [66.8, 82.2, 82.4, 3.33], [74.4, 85.3, 89.6, 2.95]],
    },
  },
};

/* ---------------- Nav ---------------- */
const nav = $("#nav");
const onScroll = () => nav.classList.toggle("show", scrollY > 420);
addEventListener("scroll", onScroll, { passive: true });
onScroll();

/* ---------------- KaTeX ---------------- */
// main.js is deferred after the KaTeX scripts, so auto-render is available here.
if (window.renderMathInElement) {
  renderMathInElement(document.body, { delimiters: [{ left: "$$", right: "$$", display: true }], throwOnError: false });
}

/* ---------------- Logo: droplets from three streams fall at the same speed but start at different times (unsynchronized) ---------------- */
(function logo() {
  const svg = $("#mark");
  if (!svg || REDUCED) return;                       // keep the static (ghost + aligned) droplets
  const NS = "http://www.w3.org/2000/svg";
  const STREAMS = [   // same Beziers as the static mark
    [[92, 66], [90, 92], [80, 114], [75, 152], "#8ecfff"],
    [[92, 66], [92.5, 95], [91.5, 122], [92, 152], "#3d9bff"],
    [[92, 66], [94, 92], [104, 114], [109, 152], "#1560d0"],
  ];
  const Y0 = 70, Y1 = 152, SYNC_Y = 138;
  const OFFS = [0.12, 0.0, 0.31];                    // per-stream start delays (fraction of a cycle), kept constant
  const PERIOD = 2.8;                                 // seconds per drop cycle
  const bez = (p, t) => { const m = 1 - t; return [0, 1].map(k => m*m*m*p[0][k] + 3*m*m*t*p[1][k] + 3*m*t*t*p[2][k] + t*t*t*p[3][k]); };
  const xAt = (p, y) => { let lo = 0, hi = 1; for (let i = 0; i < 30; i++) { const mid = (lo + hi) / 2; if (bez(p, mid)[1] < y) lo = mid; else hi = mid; } return bez(p, (lo + hi) / 2)[0]; };

  $$(".mk-static", svg).forEach(c => c.style.display = "none");
  const sync = $("#mk-sync", svg);
  const layer = $("#mk-drops", svg);
  const drops = [];
  STREAMS.forEach((s, i) => {
    for (let k = 0; k < 2; k++) {
      const c = document.createElementNS(NS, "circle");
      c.setAttribute("r", "4.4"); c.setAttribute("fill", s[4]); c.setAttribute("stroke", "#fff"); c.setAttribute("stroke-width", "1.5");
      layer.appendChild(c);
      drops.push({ c, s, off: OFFS[i], phase: k * 0.5 });
    }
  });
  let visible = true;
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(svg);
  const t0 = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    if (!visible) return;
    const T = (now - t0) / 1000 / PERIOD;
    let pulse = 0;
    for (const d of drops) {
      const p = (T + d.phase - d.off + 1) % 1;               // same speed, constant time offset per stream
      const y = Y0 + p * (Y1 - Y0);
      const show = p > 0 && p < 1;
      d.c.style.display = show ? "" : "none";
      if (!show) continue;
      d.c.setAttribute("cx", xAt(d.s, y).toFixed(2));
      d.c.setAttribute("cy", y.toFixed(2));
      d.c.setAttribute("opacity", Math.min(1, p / 0.12, (1 - p) / 0.08).toFixed(2));
      pulse = Math.max(pulse, 1 - Math.min(1, Math.abs(y - SYNC_Y) / 4));   // flashes as each drop crosses, at different times
    }
    sync.setAttribute("stroke", pulse > 0.05 ? "#1a73e8" : "#a9c2de");
    sync.setAttribute("stroke-width", (1.4 + 1.2 * pulse).toFixed(2));
  }
  requestAnimationFrame(frame);
})();

/* ---------------- Bar charts ---------------- */
const fmt = v => (Math.abs(v) < 10 && v % 1 !== 0 && String(v).split(".")[1]?.length === 2) ? v.toFixed(2) : v.toFixed(1);

function makeButtons(host, items, active, onPick, cls) {
  host.innerHTML = "";
  items.forEach(([key, html]) => {
    const b = el("button", key === active ? "on" : "", html);
    b.type = "button";
    b.addEventListener("click", () => { $$("button", host).forEach(x => x.classList.remove("on")); b.classList.add("on"); onPick(key); });
    host.appendChild(b);
  });
}

function renderBars(host, rows, metric) {
  // rows: [{name, value, ours, ref}]
  const max = Math.max(...rows.map(r => r.value)) * 1.08;
  if (host.children.length !== rows.length || host.dataset.sig !== rows.map(r => r.name).join("|")) {
    host.innerHTML = "";
    host.dataset.sig = rows.map(r => r.name).join("|");
    rows.forEach(r => {
      const row = el("div", "bar-row" + (r.ours ? " ours" : "") + (r.ref ? " ref" : ""));
      row.append(el("div", "name", r.name), el("div", "bar-track", '<div class="bar-fill"></div>'), el("div", "val"));
      host.appendChild(row);
    });
  }
  rows.forEach((r, i) => {
    const row = host.children[i];
    $(".val", row).textContent = fmt(r.value) + (metric.unit ? " " + metric.unit : "");
    const w = (100 * r.value / max).toFixed(2) + "%";
    requestAnimationFrame(() => { $(".bar-fill", row).style.width = w; });
    row.title = `${r.name}: ${fmt(r.value)}${metric.unit ? " " + metric.unit : ""}`;
  });
}

(function syncChart() {
  const root = $("#sync-chart");
  const st = { ds: "MV-Kubric2", m: 0 };
  const draw = () => {
    const metric = SYNC.metrics[st.m];
    const rows = SYNC.datasets[st.ds].map(r => ({ name: r[0], value: r[1 + st.m], ours: r[0].startsWith("SyncTAP"), ref: r[0] === "No Sync" }));
    renderBars($('[data-role="bars"]', root), rows, metric);
    $('[data-role="note"]', root).innerHTML = `${metric.label} ${metric.lower ? "↓ lower is better" : "↑ higher is better"} · <i>No Sync</i> = error without synchronization (GT offset magnitude)`;
  };
  makeButtons($('[data-role="dataset"]', root), Object.keys(SYNC.datasets).map(k => [k, k]), st.ds, k => { st.ds = k; draw(); });
  makeButtons($('[data-role="metric"]', root), SYNC.metrics.map((m, i) => [i, m.label]), st.m, k => { st.m = k; draw(); });
  draw();
})();

(function trackChart() {
  const root = $("#track-chart");
  const st = { ds: "MV-Kubric2", m: 0 };
  const draw = () => {
    const metric = TRACK.metrics[st.m];
    const rows = TRACK.data.whole[st.ds].map((r, i) => ({ name: TRACK_METHODS[i], value: r[st.m], ours: i === TRACK_METHODS.length - 1 }));
    renderBars($('[data-role="bars"]', root), rows, metric);
    $('[data-role="note"]', root).innerHTML = `${metric.label}: ${metric.name} ${metric.lower ? "↓ lower is better" : "↑ higher is better"}`;
  };
  makeButtons($('[data-role="dataset"]', root), Object.keys(TRACK.data.whole).map(k => [k, k]), st.ds, k => { st.ds = k; draw(); });
  makeButtons($('[data-role="metric"]', root), TRACK.metrics.map((m, i) => [i, m.label]), st.m, k => { st.m = k; draw(); });
  draw();
})();

/* ---------------- Tabs ---------------- */
$$("[data-tabs]").forEach(group => {
  const panels = $$(".tab-panel", group.parentElement).filter(p => $(`[data-tab="${p.dataset.panel}"]`, group));
  $$("button", group).forEach(b => b.addEventListener("click", () => {
    $$("button", group).forEach(x => x.classList.toggle("on", x === b));
    panels.forEach(p => p.classList.toggle("on", p.dataset.panel === b.dataset.tab));
  }));
});

/* ---------------- Click an image to enlarge it ---------------- */
(function imageZoom() {
  const dlg = $("#zoom"), big = $("img", dlg);
  const open = img => {
    // Same background as the section around the image, so the color does not change.
    const bg = getComputedStyle(img.closest("section")).backgroundColor;
    dlg.style.setProperty("--zoom-bg", bg === "rgba(0, 0, 0, 0)" ? getComputedStyle(document.body).backgroundColor : bg);
    // Fit the window; if that barely enlarges the image, use the full width (scroll down); on phones, 2x (scroll sideways).
    const page = img.clientWidth, full = innerWidth * .94, fit = Math.min(full, innerHeight * .95 * img.naturalWidth / img.naturalHeight);
    const W = fit >= 1.2 * page ? fit : full >= 1.2 * page ? full : 2 * page;
    big.src = img.src; big.alt = img.alt; big.style.width = W + "px";
    dlg.showModal();
    dlg.scrollTo(0, 0);
  };
  $$(".figure img").forEach(img => {
    img.tabIndex = 0;
    img.setAttribute("role", "button");
    img.title = "Click to enlarge";
    img.addEventListener("click", () => open(img));
    img.addEventListener("keydown", e => { if (e.key === "Enter") open(img); });
  });
  dlg.addEventListener("click", () => dlg.close());      // a click anywhere closes it; Esc works too (native dialog)
})();

/* ---------------- BibTeX copy ---------------- */
$("#copy-bib")?.addEventListener("click", async e => {
  const btn = e.currentTarget;
  try { await navigator.clipboard.writeText($("#bib-text").textContent); btn.textContent = "Copied"; }
  catch { btn.textContent = "Select & copy"; }
  setTimeout(() => (btn.textContent = "Copy"), 1600);
});
})();

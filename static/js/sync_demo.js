/* "Reading time from a trajectory": ground-truth trajectory of one point in two views of an MV-Kubric2 scene.
   The second view is offset by tau* frames (simulated). For a candidate offset tau, the point in view 2 is sampled at
   its own frame index k_i - tau (linear interpolation between frames); it meets the epipolar line of x_i only at tau*. */
(() => {
"use strict";
const $ = s => document.querySelector(s);
const root = $("#demo");
if (!root) return;
const V = 512, LW = 980, LH = 190, TMIN = -6, TMAX = 6, NT = 24;
const COL = { stream: "#3d9bff", halo: "rgba(61,155,255,.22)", navy: "#0f2d52", epi: "#e0457b", cand: "#1a73e8", ghost: "#9fb0c4", gt: "#11a36b", grid: "#dfe8f2", muted: "#6a7587" };
const FONT = '500 12px "Google Sans","Noto Sans",sans-serif';

Promise.resolve(window.SYNCTAP_SCENE).then(D => {                  // set by static/data/scene10484.js
  if (!D) throw new Error("scene data (static/data/scene10484.js) not loaded");
  const S = D.sprite, M = D.demo, F = M.F, FPS = D.fps;
  const img = {}; [M.ref, M.tgt].forEach(v => { img[v] = new Image(); img[v].src = S.files[v]; img[v].onload = () => draw(); });
  const at = (tr, g) => { const g0 = Math.max(0, Math.min(NT - 2, Math.floor(g))), a = g - g0; return [tr[g0][0] * (1 - a) + tr[g0 + 1][0] * a, tr[g0][1] * (1 - a) + tr[g0 + 1][1] * a]; };
  const inImg = p => p[0] >= 0 && p[0] < V && p[1] >= 0 && p[1] < V;
  const valid = g => g >= 0 && g <= NT - 1 && inImg(at(M.tgt_xy, g));   // the point must be inside view 2 at that time
  const mv = (A, x) => A.map(r => r[0] * x[0] + r[1] * x[1] + r[2] * x[2]);
  const Ft = [0, 1, 2].map(i => [0, 1, 2].map(j => F[j][i]));
  const sampson = (xi, xj) => {
    const a = [xi[0], xi[1], 1], b = [xj[0], xj[1], 1], l = mv(F, a), m = mv(Ft, b), c = b[0] * l[0] + b[1] * l[1] + l[2];
    return c * c / (l[0] * l[0] + l[1] * l[1] + m[0] * m[0] + m[1] * m[1]);
  };

  const st = { ki: 8, tauGT: 3.0, tau: 0, playing: false };
  const gOf = tau => st.ki - tau + st.tauGT;               // time of view 2 sampled at its own index k_i - tau
  const xi = () => at(M.ref_xy, st.ki);

  /* ---------- canvases ---------- */
  const cvI = $("#cv-i"), cvJ = $("#cv-j"), cvL = $("#cv-land");
  const fit = (cv, vw, vh) => {
    const dpr = Math.min(2, devicePixelRatio || 1), w = cv.getBoundingClientRect().width || vw;
    cv.width = Math.round(w * dpr); cv.height = Math.round(w * vh / vw * dpr);
    const c = cv.getContext("2d"); c.setTransform(cv.width / vw, 0, 0, cv.height / vh, 0, 0); return c;
  };
  let ci, cj, cl, lastW = -1;
  const resize = () => { const w = root.getBoundingClientRect().width; if (w === lastW) return; lastW = w; ci = fit(cvI, V, V); cj = fit(cvJ, V, V); cl = fit(cvL, LW, LH); draw(); };

  function frame(c, v, f) {
    c.fillStyle = "#fff"; c.fillRect(0, 0, V, V);
    const im = img[v]; f = Math.max(0, Math.min(S.frames - 1, Math.round(f)));
    if (im.complete && im.naturalWidth) { c.globalAlpha = 0.5; c.drawImage(im, (f % S.cols) * S.tile, Math.floor(f / S.cols) * S.tile, S.tile, S.tile, 0, 0, V, V); c.globalAlpha = 1; }
  }
  const poly = (c, pts) => { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); };
  function stream(c, tr) {                                  // ground-truth trajectory drawn as a water stream
    const pts = []; for (let g = 0; g <= NT - 1 + 1e-9; g += 0.25) pts.push(at(tr, g));
    c.lineJoin = "round"; c.lineCap = "round";
    c.strokeStyle = "rgba(255,255,255,.75)"; c.lineWidth = 15; poly(c, pts);
    c.strokeStyle = COL.halo; c.lineWidth = 12; poly(c, pts);
    c.strokeStyle = COL.stream; c.lineWidth = 3.5; poly(c, pts);
    for (let f = 0; f < NT; f++) { c.beginPath(); c.arc(tr[f][0], tr[f][1], 2.6, 0, 7); c.fillStyle = "#fff"; c.fill(); c.lineWidth = 1.4; c.strokeStyle = COL.stream; c.stroke(); }
  }
  function dot(c, p, r, fill) { c.beginPath(); c.arc(p[0], p[1], r, 0, 7); c.fillStyle = fill; c.fill(); c.lineWidth = 2.5; c.strokeStyle = "#fff"; c.stroke(); }
  function tag(c, p, txt, color) { c.font = '600 17px "Google Sans","Noto Sans",sans-serif'; c.lineWidth = 4; c.strokeStyle = "rgba(255,255,255,.9)"; c.strokeText(txt, p[0] + 12, p[1] + 5); c.fillStyle = color; c.fillText(txt, p[0] + 12, p[1] + 5); }
  function lineAcross(c, l) {
    const pts = [], add = (x, y) => { if (x >= -1 && x <= V + 1 && y >= -1 && y <= V + 1) pts.push([x, y]); };
    if (Math.abs(l[1]) > 1e-12) { add(0, -l[2] / l[1]); add(V, -(l[0] * V + l[2]) / l[1]); }
    if (Math.abs(l[0]) > 1e-12) { add(-l[2] / l[0], 0); add(-(l[1] * V + l[2]) / l[0], V); }
    if (pts.length < 2) return;
    c.save(); c.setLineDash([10, 8]); c.strokeStyle = COL.epi; c.lineWidth = 3; c.beginPath(); c.moveTo(...pts[0]); c.lineTo(...pts[1]); c.stroke(); c.restore();
  }

  function drawViews() {
    const p = xi(), g = gOf(st.tau), g0 = gOf(0);
    frame(ci, M.ref, st.ki); stream(ci, M.ref_xy); dot(ci, p, 9, COL.navy); tag(ci, p, "xᵢ", COL.navy);
    frame(cj, M.tgt, valid(g) ? g : g0); stream(cj, M.tgt_xy);
    const l = mv(F, [p[0], p[1], 1]); lineAcross(cj, l);
    if (valid(g0)) dot(cj, at(M.tgt_xy, g0), 7, COL.ghost);
    if (valid(g)) {
      const q = at(M.tgt_xy, g), n = Math.hypot(l[0], l[1]), d = (l[0] * q[0] + l[1] * q[1] + l[2]) / n;
      cj.strokeStyle = COL.epi; cj.lineWidth = 2; cj.beginPath(); cj.moveTo(...q); cj.lineTo(q[0] - d * l[0] / n, q[1] - d * l[1] / n); cj.stroke();
      dot(cj, q, 9, COL.cand); tag(cj, q, "xⱼ", COL.cand);
    }
  }

  const PAD = { l: 46, r: 16, t: 16, b: 32 };
  const lx = tau => PAD.l + (tau - TMIN) / (TMAX - TMIN) * (LW - PAD.l - PAD.r);
  function drawLandscape() {
    const c = cl, p = xi(), data = [];
    for (let tau = TMIN; tau <= TMAX + 1e-9; tau += 0.05) { const g = gOf(tau); data.push([tau, valid(g) ? Math.sqrt(sampson(p, at(M.tgt_xy, g))) : null]); }
    const vmax = Math.max(8, ...data.map(d => d[1]).filter(v => v != null)) * 1.08, ly = v => LH - PAD.b - v / vmax * (LH - PAD.t - PAD.b);
    c.clearRect(0, 0, LW, LH); c.font = FONT; c.textAlign = "center";
    for (let t = TMIN; t <= TMAX; t++) {
      const x = lx(t); c.strokeStyle = t === 0 ? "#c3cfdd" : COL.grid; c.lineWidth = 1; c.beginPath(); c.moveTo(x, PAD.t); c.lineTo(x, LH - PAD.b); c.stroke();
      if (t % 2 === 0) { c.fillStyle = COL.muted; c.fillText(String(t), x, LH - PAD.b + 16); }
    }
    c.fillStyle = COL.muted; c.fillText("candidate time offset τ (frames, 12 fps)", (PAD.l + LW - PAD.r) / 2, LH - 2);
    c.save(); c.translate(13, (PAD.t + LH - PAD.b) / 2); c.rotate(-Math.PI / 2); c.fillText("epipolar error √E (px)", 0, 0); c.restore();
    const segs = []; let cur = [];
    data.forEach(([t, v]) => { if (v == null) { if (cur.length) segs.push(cur); cur = []; } else cur.push([lx(t), ly(v)]); });
    if (cur.length) segs.push(cur);
    segs.forEach(s => {
      const grd = c.createLinearGradient(0, PAD.t, 0, LH - PAD.b); grd.addColorStop(0, "rgba(61,155,255,.22)"); grd.addColorStop(1, "rgba(61,155,255,.02)");
      c.beginPath(); c.moveTo(s[0][0], LH - PAD.b); s.forEach(q => c.lineTo(...q)); c.lineTo(s[s.length - 1][0], LH - PAD.b); c.closePath(); c.fillStyle = grd; c.fill();
      c.strokeStyle = COL.stream; c.lineWidth = 2.5; poly(c, s);
    });
    const xg = lx(st.tauGT); c.save(); c.setLineDash([4, 4]); c.strokeStyle = COL.gt; c.lineWidth = 1.5; c.beginPath(); c.moveTo(xg, PAD.t); c.lineTo(xg, LH - PAD.b); c.stroke(); c.restore();
    c.fillStyle = COL.gt; c.textAlign = "left"; c.fillText("GT τ*", xg + 5, PAD.t + 11);
    const x = lx(st.tau); c.strokeStyle = COL.cand; c.lineWidth = 2; c.beginPath(); c.moveTo(x, PAD.t); c.lineTo(x, LH - PAD.b); c.stroke();
    const g = gOf(st.tau); if (valid(g)) dot(c, [x, ly(Math.sqrt(sampson(p, at(M.tgt_xy, g))))], 6, COL.cand);
  }

  const slider = $("#tau"), out = $("#tau-out"), ms = fr => (fr * 1000 / FPS).toFixed(1);
  function readout() {
    slider.value = st.tau.toFixed(2);
    out.textContent = `${st.tau >= 0 ? "+" : ""}${st.tau.toFixed(2)} frames (${ms(st.tau)} ms)`;
    const g = gOf(st.tau);
    $("#ro-err").textContent = valid(g) ? Math.sqrt(sampson(xi(), at(M.tgt_xy, g))).toFixed(2) + " px" : "–";
    const e = Math.abs(st.tau - st.tauGT), gt = $("#ro-gt");
    gt.textContent = `${e.toFixed(2)} frames (${ms(e)} ms)`; gt.classList.toggle("good", e < 0.05);
  }
  function draw() { if (!ci) return; drawViews(); drawLandscape(); readout(); }

  slider.addEventListener("input", () => { st.tau = parseFloat(slider.value); draw(); });
  $("#btn-reset").addEventListener("click", () => { st.tau = 0; draw(); });
  $("#btn-new").addEventListener("click", () => { let v; do { v = Math.round((Math.random() * 8 - 4) * 100) / 100; } while (Math.abs(v) < 1.5); st.tauGT = v; st.tau = 0; draw(); });
  const play = $("#btn-play");
  play.addEventListener("click", () => {
    st.playing = !st.playing; play.classList.toggle("playing", st.playing);
    play.setAttribute("aria-label", st.playing ? "Pause" : "Play"); play.title = st.playing ? "Pause" : "Play"; kick();
  });

  let raf = 0, last = 0, visible = true;
  function loop(now) {
    raf = 0; const dt = last ? Math.min(0.1, (now - last) / 1000) : 0; last = now;
    if (st.playing) { st.ki += dt * 4; if (st.ki > 18) st.ki = 3; }            // 4 frames per second
    draw();
    if (st.playing && visible) raf = requestAnimationFrame(loop); else last = 0;     // user-initiated, so not gated by reduce-motion
  }
  function kick() { if (!raf) raf = requestAnimationFrame(loop); }
  new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible && st.playing) kick(); }).observe(root);
  if ("ResizeObserver" in window) new ResizeObserver(resize).observe(root); else addEventListener("resize", resize);
  resize();
}).catch(err => console.error("sync demo:", err));
})();

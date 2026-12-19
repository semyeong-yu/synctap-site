/* Task illustration: unsynchronized multi-view videos in, time offsets + one-to-one 2D/3D trajectories out.
   Real MV-Kubric2 scene (ground-truth tracks); per-view time offsets are simulated by shifting each view's frames. */
(() => {
"use strict";
const cvIn = document.getElementById("task-in"), cvOut = document.getElementById("task-out");
if (!cvIn || !cvOut) return;
const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
const VIEW_COL = ["#3fa9e0", "#d96fcb", "#ef9a6b"];          // Cam 1/2/3 colors as in Figure 1
const FONT = (w, s) => `${w} ${s}px "Google Sans","Noto Sans",sans-serif`;
const IN_W = 318, OUT_W = 640, H = 392, TILE = 118, ROW_Y = [6, 137, 268], BAR_X = 134, U = 7;
const FPS_ANIM = 8, TRAIL = 30;                    // TRAIL: keep the whole path so that the bend stays visible

const fit = (cv, vw, vh) => {
  const dpr = Math.min(2, devicePixelRatio || 1), w = cv.getBoundingClientRect().width || vw;
  cv.width = Math.round(w * dpr); cv.height = Math.round(w * vh / vw * dpr);
  const c = cv.getContext("2d"); c.setTransform(cv.width / vw, 0, 0, cv.height / vh, 0, 0); return c;
};
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };

Promise.resolve(window.SYNCTAP_SCENE).then(D => {                  // set by static/data/scene10484.js
  if (!D) throw new Error("scene data (static/data/scene10484.js) not loaded");
  const T = D.task, S = D.sprite;
  const crop = v => T.crop[v];                                 // [x0, y0, size] in source pixels
  const toTile = (v, p, x, y) => { const [cx, cy, cs] = crop(v); return [x + (p[0] - cx) * TILE / cs, y + (p[1] - cy) * TILE / cs]; };
  const sprites = T.views.map(v => { const im = new Image(); im.src = S.files[v]; return im; });
  const ptCol = T.points.map((_, i) => `hsl(${Math.round(i * 360 / T.points.length)}, 78%, 50%)`);
  const span = Math.max(...T.shift) + T.len;                   // physical frames covered by all views
  const s0 = T.shift[0];
  const tauMs = T.shift.map(s => Math.round((s - s0) * 1000 / D.fps));
  let ci, co;
  const resize = () => { ci = fit(cvIn, IN_W, H); co = fit(cvOut, OUT_W, H); draw(); };

  function tile(c, v, frame, x, y, dim) {
    c.save(); rr(c, x, y, TILE, TILE, 10); c.clip();
    const im = sprites[v];
    if (im.complete && im.naturalWidth) {
      const [cx, cy, cs] = crop(v), k = S.tile / D.size;
      const sx = (frame % S.cols) * S.tile + cx * k, sy = Math.floor(frame / S.cols) * S.tile + cy * k;
      c.drawImage(im, sx, sy, cs * k, cs * k, x, y, TILE, TILE);
    } else { c.fillStyle = "#eef3f9"; c.fillRect(x, y, TILE, TILE); }
    if (dim) {
      c.fillStyle = "rgba(245,249,254,.88)"; c.fillRect(x, y, TILE, TILE);
      c.fillStyle = "#8a96a8"; c.font = FONT(500, 11); c.textAlign = "center"; c.fillText("not recorded", x + TILE / 2, y + TILE / 2 + 4);
    }
    c.restore();
    c.lineWidth = 2.5; c.strokeStyle = VIEW_COL[v]; rr(c, x, y, TILE, TILE, 10); c.stroke();
    c.font = FONT(600, 11); const lbl = `Cam ${v + 1}`, w = c.measureText(lbl).width + 12;
    c.fillStyle = "rgba(255,255,255,.9)"; rr(c, x + 6, y + 6, w, 18, 9); c.fill();
    c.fillStyle = "#13233d"; c.textAlign = "left"; c.fillText(lbl, x + 12, y + 19);
  }
  function filmBar(c, v, x0, nFrames, y, cur) {
    const w = nFrames * U, h = 22;
    c.fillStyle = VIEW_COL[v] + "33"; rr(c, x0, y, w, h, 5); c.fill();
    c.strokeStyle = VIEW_COL[v]; c.lineWidth = 1.5; rr(c, x0, y, w, h, 5); c.stroke();
    c.fillStyle = "#fff";
    for (let k = 0; k < nFrames; k++) { c.fillRect(x0 + k * U + 2, y + 3, U - 4, 3); c.fillRect(x0 + k * U + 2, y + h - 6, U - 4, 3); }
    if (cur != null && cur >= 0 && cur < nFrames) { c.fillStyle = VIEW_COL[v]; c.fillRect(x0 + cur * U + 1, y + 7, U - 2, h - 14); }
  }
  function star(c, x, y) {                                     // the moment the toy hits the ground
    c.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? 4.2 : 9.5; c.lineTo(x + q * Math.cos(a), y + q * Math.sin(a)); }
    c.closePath(); c.lineJoin = "round"; c.lineWidth = 3; c.strokeStyle = "#fff"; c.stroke();
    c.fillStyle = "#ffb300"; c.fill(); c.lineWidth = 1.2; c.strokeStyle = "#8a5a00"; c.stroke();
  }
  function cursor(c, x, y0, y1) { c.save(); c.strokeStyle = "#0f2d52"; c.lineWidth = 1.5; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(x, y0); c.lineTo(x, y1); c.stroke(); c.restore(); }

  function drawIn(k) {
    const c = ci; c.clearRect(0, 0, IN_W, H);
    c.font = FONT(500, 11); c.fillStyle = "#6a7587"; c.textAlign = "left";
    c.fillText("frame index k", BAR_X, ROW_Y[0] + 12);
    T.views.forEach((v, r) => {
      tile(c, v, T.shift[r] + k, 0, ROW_Y[r], false);
      filmBar(c, v, BAR_X, T.len, ROW_Y[r] + TILE / 2 - 11, k);
    });
    cursor(c, BAR_X + (k + 0.5) * U, ROW_Y[0] + 22, ROW_Y[2] + TILE - 8);
    T.views.forEach((v, r) => star(c, BAR_X + (T.event - T.shift[r] + 0.5) * U, ROW_Y[r] + TILE / 2));
  }

  // ---- 3D panel (world z-up), slowly orbiting virtual camera ----
  const P3 = { x: 372, y: 6, w: OUT_W - 372, h: H - 12 };
  const [bl, bh] = T.bbox, ctr = [(bl[0] + bh[0]) / 2, (bl[1] + bh[1]) / 2, Math.max(0.5, (bl[2] + bh[2]) / 3)];
  const rad = Math.hypot(bh[0] - bl[0], bh[1] - bl[1]) / 2 + 0.5;
  function view3d(az) {
    const el = 0.55, dist = rad * 2.4, f = 330;
    const pos = [ctr[0] + dist * Math.cos(el) * Math.cos(az), ctr[1] + dist * Math.cos(el) * Math.sin(az), ctr[2] + dist * Math.sin(el)];
    const fw = norm(sub(ctr, pos)), rt = norm(cross(fw, [0, 0, 1])), dn = cross(fw, rt);
    return X => { const d = sub(X, pos), z = dot(d, fw); return z < 0.1 ? null : [P3.x + P3.w / 2 + f * dot(d, rt) / z, P3.y + P3.h / 2 + 18 + f * dot(d, dn) / z]; };
  }
  const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = a => { const n = Math.hypot(...a); return a.map(v => v / n); };

  function draw3d(c, t, az) {
    c.save(); rr(c, P3.x, P3.y, P3.w, P3.h, 12); c.fillStyle = "#f7fbff"; c.fill(); c.strokeStyle = "#e3eaf3"; c.lineWidth = 1; c.stroke(); c.clip();
    const pr = view3d(az);
    c.strokeStyle = "#dce6f1"; c.lineWidth = 1;
    const G = Math.ceil(rad);
    for (let g = -G; g <= G; g++) {
      [[[ctr[0] + g, ctr[1] - G, 0], [ctr[0] + g, ctr[1] + G, 0]], [[ctr[0] - G, ctr[1] + g, 0], [ctr[0] + G, ctr[1] + g, 0]]].forEach(([a, b]) => {
        const p = pr(a), q = pr(b); if (p && q) { c.beginPath(); c.moveTo(...p); c.lineTo(...q); c.stroke(); }
      });
    }
    T.points.forEach((p, i) => {
      const pts = []; for (let f = 0; f <= t; f++) { const q = pr(p.xyz[f]); if (q) pts.push(q); }
      c.strokeStyle = ptCol[i]; c.lineWidth = 2;
      for (let k = 1; k < pts.length; k++) {                      // full history, older segments fade out
        c.globalAlpha = 0.25 + 0.75 * Math.max(0, 1 - (pts.length - 1 - k) / 14);
        c.beginPath(); c.moveTo(...pts[k - 1]); c.lineTo(...pts[k]); c.stroke();
      }
      c.globalAlpha = 1;
      const h = pts[pts.length - 1]; if (h) { c.beginPath(); c.arc(h[0], h[1], 4.2, 0, 7); c.fillStyle = ptCol[i]; c.fill(); c.lineWidth = 1.2; c.strokeStyle = "#fff"; c.stroke(); }
    });
    c.restore();
    c.font = FONT(600, 12); c.fillStyle = "#13233d"; c.textAlign = "left"; c.fillText("③ 3D trajectories (world space)", P3.x + 12, P3.y + 20);
  }

  function drawOut(t, az) {
    const c = co; c.clearRect(0, 0, OUT_W, H);
    c.font = FONT(500, 11); c.fillStyle = "#6a7587"; c.textAlign = "left";
    c.fillText("physical time", BAR_X, ROW_Y[0] + 12);
    T.views.forEach((v, r) => {
      const s = T.shift[r], rec = t >= s && t < s + T.len;
      tile(c, v, rec ? t : Math.min(Math.max(t, s), s + T.len - 1), 0, ROW_Y[r], !rec);
      if (rec) {                                                         // ② 2D trajectories in this view
        c.save(); rr(c, 0, ROW_Y[r], TILE, TILE, 10); c.clip();
        T.points.forEach((p, i) => {
          const xy = p.xy[v], vis = p.vis[v]; c.strokeStyle = ptCol[i]; c.lineWidth = 1.8; c.beginPath(); let started = false;
          for (let f = Math.max(s, t - TRAIL); f <= t; f++) {
            if (!vis[f]) { started = false; continue; }
            const [X, Y] = toTile(v, xy[f], 0, ROW_Y[r]);
            if (started) c.lineTo(X, Y); else { c.moveTo(X, Y); started = true; }
          }
          c.stroke();
          if (vis[t]) { const [X, Y] = toTile(v, xy[t], 0, ROW_Y[r]); c.beginPath(); c.arc(X, Y, 2.8, 0, 7); c.fillStyle = ptCol[i]; c.fill(); c.lineWidth = 1; c.strokeStyle = "#fff"; c.stroke(); }
        });
        c.restore();
      }
      const by = ROW_Y[r] + TILE / 2 - 2;
      filmBar(c, v, BAR_X + s * U, T.len, by, rec ? t - s : null);
      c.font = FONT(600, 11.5); c.fillStyle = "#13233d"; c.textAlign = "left";
      const txt = r === 0 ? "τ₁ = 0 ms (reference)" : `τ${"₁₂₃"[r]} = ${tauMs[r] > 0 ? "+" : "−"}${Math.abs(tauMs[r])} ms`;
      c.fillText(txt, BAR_X + s * U, by - 8);
    });
    cursor(c, BAR_X + (t + 0.5) * U, ROW_Y[0] + 22, ROW_Y[2] + TILE - 4);
    T.views.forEach((v, r) => star(c, BAR_X + (T.event + 0.5) * U, ROW_Y[r] + TILE / 2 + 9));
    c.font = FONT(500, 10.5); c.fillStyle = "#8a96a8"; c.textAlign = "center";
    for (let sec = 0; sec * D.fps <= span; sec++) c.fillText(`${sec} s`, BAR_X + sec * D.fps * U, H - 4);
    draw3d(c, Math.min(t, T.nframes - 1), az);
  }

  // Autoplays; with "reduce motion" it starts paused on an informative frame and the play button starts it.
  let el = REDUCED ? 9 / FPS_ANIM : 0, last = 0, visible = true, raf = 0, playing = !REDUCED;
  function draw() {
    if (!ci) return;
    const n = Math.floor(el * FPS_ANIM);
    drawIn(n % T.len);
    drawOut(n % span, 0.9 + el * 0.12);
  }
  function loop(now) {
    raf = 0; if (last) el += Math.min(0.1, (now - last) / 1000); last = now; draw();
    if (visible && playing) raf = requestAnimationFrame(loop); else last = 0;
  }
  const kick = () => { if (!raf && playing && visible) raf = requestAnimationFrame(loop); };
  const btn = document.getElementById("task-play");
  const setBtn = () => { if (!btn) return; btn.classList.toggle("playing", playing); btn.setAttribute("aria-label", playing ? "Pause" : "Play"); btn.title = playing ? "Pause" : "Play"; };
  btn?.addEventListener("click", () => { playing = !playing; setBtn(); kick(); });
  setBtn();
  new IntersectionObserver(es => { visible = es[0].isIntersecting; kick(); }).observe(cvOut);
  sprites.forEach(im => im.addEventListener("load", () => draw()));
  let lastW = -1;
  const onResize = () => { const w = cvOut.getBoundingClientRect().width + cvIn.getBoundingClientRect().width; if (w !== lastW) { lastW = w; resize(); } };
  if ("ResizeObserver" in window) new ResizeObserver(onResize).observe(cvOut.closest(".task")); else addEventListener("resize", onResize);
  onResize();
}).catch(err => console.error("task animation:", err));
})();

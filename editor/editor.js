"use strict";
// Editor de Reels: notas por segundo, versiones, cortes, textos, subtítulos y exportación. Todo en el dispositivo.

// ---------- utilidades ----------
const $ = (s, r = document) => r.querySelector(s);
function h(tag, at, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(at || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (k === "class") e.className = v;
    else if (k === "style") e.style.cssText = v;
    else if (k === "html") e.innerHTML = v;
    else if (k === "value") e.value = v;
    else if (k in e && typeof v !== "string") e[k] = v;
    else e.setAttribute(k, v === true ? "" : v);
  }
  for (const k of kids.flat(9)) if (k != null && k !== false) e.append(k.nodeType ? k : document.createTextNode(k));
  return e;
}
const uid = () => Math.random().toString(36).slice(2, 9);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const copia = o => JSON.parse(JSON.stringify(o));
function fmt(t, dec = 1) {
  t = Math.max(0, t || 0);
  const m = Math.floor(t / 60), s = t - m * 60;
  return m + ":" + (s < 10 ? "0" : "") + s.toFixed(dec);
}
function aviso(txt, ms = 2600) {
  const a = $("#aviso"); a.textContent = txt; a.classList.add("ver");
  clearTimeout(aviso.t); aviso.t = setTimeout(() => a.classList.remove("ver"), ms);
}
const esIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

// ---------- paleta y tipografías ----------
const PALETA = ["#FFFFFF", "#000000", "#FFE98A", "#FF8FB8", "#14213D", "#7B1E3A", "#FFFEF7"];
const FUENTES = [
  ["Anton", [400]], ["Bebas Neue", [400]], ["Archivo Black", [400]], ["Montserrat", [400, 700, 900]],
  ["Poppins", [400, 700, 900]], ["Inter", [400, 700, 900]], ["Oswald", [400, 700]], ["League Spartan", [400, 700, 900]],
  ["Bricolage Grotesque", [400, 800]], ["Space Grotesk", [400, 700]], ["Rubik", [400, 700, 900]], ["Fredoka", [400, 700]],
  ["Nunito", [400, 800]], ["Playfair Display", [400, 700, 900]], ["DM Serif Display", [400]], ["Instrument Serif", [400]],
  ["Abril Fatface", [400]], ["Shrikhand", [400]], ["Righteous", [400]], ["Bangers", [400]],
  ["Pacifico", [400]], ["Lobster", [400]], ["Caveat", [400, 700]], ["Dancing Script", [400, 700]], ["Permanent Marker", [400]]
];
(function cargarCssFuentes() {
  const fam = FUENTES.map(([n, p]) => "family=" + n.replace(/ /g, "+") + (p.length > 1 ? ":wght@" + p.join(";") : "")).join("&");
  document.head.append(h("link", { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?" + fam + "&display=swap" }));
})();
const pesosDe = n => (FUENTES.find(f => f[0] === n) || [n, [400, 700]])[1];
const pedidas = new Set();
function asegurarFuente(font, peso) {
  const k = peso + " " + font;
  if (pedidas.has(k)) return;
  pedidas.add(k);
  document.fonts.load(`${peso} 40px "${font}"`).then(() => { sucio = true; }).catch(() => {});
}

// ---------- almacenamiento ----------
const idb = {
  _db: null,
  abrir() {
    return this._db || (this._db = new Promise((ok, ko) => {
      const r = indexedDB.open("editor-reels", 1);
      r.onupgradeneeded = () => r.result.createObjectStore("archivos");
      r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error);
    }));
  },
  async op(modo, fn) {
    const db = await this.abrir();
    return new Promise((ok, ko) => {
      const tx = db.transaction("archivos", modo), r = fn(tx.objectStore("archivos"));
      tx.oncomplete = () => ok(r && r.result); tx.onerror = () => ko(tx.error); tx.onabort = () => ko(tx.error);
    });
  },
  put(k, v) { return this.op("readwrite", s => s.put(v, k)); },
  get(k) { return this.op("readonly", s => s.get(k)); },
  del(k) { return this.op("readwrite", s => s.delete(k)); }
};
const CLAVE = "editor-reels1";
let S = (() => { try { return JSON.parse(localStorage.getItem(CLAVE)) || null; } catch { return null; } })() || { proyectos: [], fuentes: [] };
let tGuardar;
function guardar() {
  clearTimeout(tGuardar);
  tGuardar = setTimeout(() => {
    try { localStorage.setItem(CLAVE, JSON.stringify(S)); }
    catch { aviso("No pude guardar: el almacenamiento está lleno."); }
  }, 300);
}
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

// ---------- modelo ----------
function recetaNueva() {
  return {
    cortes: [], vel: 1, formato: "9:16", calidad: 1080, encuadre: "llenar", panX: 0.5, panY: 0.5,
    zooms: [], textos: [], volVideo: 1, musica: null,
    subs: { items: [], estilo: { font: "Montserrat", peso: 900, size: 0.07, color: "#FFFFFF", resalta: "#FFE98A", estilo: "borde", fondo: "#14213D", y: 0.7, mayus: true, palabras: 3, anim: "pop" } }
  };
}
let P = null, V = null, R = null; // proyecto, versión, receta
const ui = { tab: "notas", sel: null, selSub: null, inn: null, out: null, zoomTL: 1, zonas: false, original: false, tNota: null, tipoNota: "general", verPrev: false, cajas: [] };
let hist = [], sucio = true;
const vid = $("#vid"), mus = $("#mus");
function cambio() { hist.push(JSON.stringify(R)); if (hist.length > 80) hist.shift(); }
function deshacer() {
  if (!hist.length) return aviso("No hay nada que deshacer");
  const r = JSON.parse(hist.pop()); Object.keys(R).forEach(k => delete R[k]); Object.assign(R, r);
  guardar(); panel(); sucio = true; aviso("Deshecho");
}
function tocar() { P.editado = Date.now(); guardar(); sucio = true; }

function normCortes() {
  const d = P.dur, c = R.cortes.map(x => ({ a: clamp(x.a, 0, d), b: clamp(x.b, 0, d) })).filter(x => x.b - x.a > 0.04).sort((x, y) => x.a - y.a);
  const m = [];
  for (const x of c) { const u = m[m.length - 1]; if (u && x.a <= u.b + 0.03) u.b = Math.max(u.b, x.b); else m.push({ ...x }); }
  R.cortes = m;
}
function tramos() {
  if (ui.original && !ui.exportando) return [{ a: 0, b: P.dur }];
  const out = []; let t = 0;
  for (const c of R.cortes) { if (c.a > t) out.push({ a: t, b: c.a }); t = Math.max(t, c.b); }
  if (t < P.dur) out.push({ a: t, b: P.dur });
  return out.filter(x => x.b - x.a > 0.04);
}
const enCorte = t => (ui.original && !ui.exportando) ? null : R.cortes.find(c => t >= c.a - 0.001 && t < c.b);
function salida(t) { let s = 0; for (const x of tramos()) { if (t >= x.b) s += x.b - x.a; else { if (t > x.a) s += t - x.a; break; } } return s / R.vel; }
const durSalida = () => tramos().reduce((s, x) => s + x.b - x.a, 0) / R.vel;

// ---------- audio ----------
let actx = null, gV, gM, gAlt, destExp;
function audio() {
  if (actx) return actx.state === "suspended" ? actx.resume() : Promise.resolve();
  actx = new (window.AudioContext || window.webkitAudioContext)();
  const mix = actx.createGain();
  gV = actx.createGain(); gM = actx.createGain(); gAlt = actx.createGain();
  actx.createMediaElementSource(vid).connect(gV).connect(mix);
  actx.createMediaElementSource(mus).connect(gM).connect(mix);
  mix.connect(gAlt).connect(actx.destination);
  destExp = actx.createMediaStreamDestination(); mix.connect(destExp);
  volumenes();
  return actx.resume();
}
function volumenes() { if (!actx) return; gV.gain.value = R ? R.volVideo : 1; gM.gain.value = R && R.musica ? R.musica.vol : 0; }
function sincMusica() {
  if (!R.musica || !mus.src) return;
  const quiere = R.musica.desde + salida(vid.currentTime);
  if (vid.paused) { if (!mus.paused) mus.pause(); return; }
  if (mus.paused) { mus.currentTime = quiere; mus.play().catch(() => {}); }
  else if (Math.abs(mus.currentTime - quiere) > 0.35) mus.currentTime = quiere;
}

// ---------- análisis de audio (ondas, silencios, transcripción) ----------
async function analizarAudio(blob) {
  ui.audio = null; ui.picos = null;
  try {
    const buf = await blob.arrayBuffer();
    const Off = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const off = new Off(1, Math.ceil((P.dur + 1) * 16000), 16000);
    const ab = await off.decodeAudioData(buf);
    const n = ab.length, mono = new Float32Array(n);
    for (let c = 0; c < ab.numberOfChannels; c++) { const d = ab.getChannelData(c); for (let i = 0; i < n; i++) mono[i] += d[i] / ab.numberOfChannels; }
    ui.audio = mono;
    const N = 1600, paso = Math.max(1, Math.floor(n / N)), picos = new Float32Array(N);
    let max = 0.0001;
    for (let i = 0; i < N; i++) { let m = 0; for (let j = i * paso; j < Math.min(n, (i + 1) * paso); j += 4) m = Math.max(m, Math.abs(mono[j])); picos[i] = m; max = Math.max(max, m); }
    for (let i = 0; i < N; i++) picos[i] /= max;
    ui.picos = picos;
  } catch (e) { ui.sinAudio = true; }
  sucio = true; if (ui.tab === "cortes") panel();
}
function buscarSilencios(umbralDb, minDur, margen) {
  const a = ui.audio; if (!a) return [];
  const f = 320, n = Math.floor(a.length / f), res = [];
  let ini = -1;
  for (let i = 0; i <= n; i++) {
    let rms = 0;
    if (i < n) { for (let j = i * f; j < (i + 1) * f; j++) rms += a[j] * a[j]; rms = Math.sqrt(rms / f); }
    const db = i < n ? 20 * Math.log10(rms + 1e-9) : 0;
    if (db < umbralDb) { if (ini < 0) ini = i; }
    else if (ini >= 0) {
      const t0 = ini * 0.02, t1 = i * 0.02;
      if (t1 - t0 >= minDur) res.push({ a: t0 === 0 ? 0 : t0 + margen, b: i >= n ? P.dur : t1 - margen });
      ini = -1;
    }
  }
  return res.filter(x => x.b - x.a > 0.12);
}
function sugerirUmbral() {
  const a = ui.audio; if (!a) return -40;
  const f = 320, dbs = [];
  for (let i = 0; i < a.length / f - 1; i++) { let r = 0; for (let j = i * f; j < (i + 1) * f; j++) r += a[j] * a[j]; dbs.push(20 * Math.log10(Math.sqrt(r / f) + 1e-9)); }
  dbs.sort((x, y) => x - y);
  const bajo = dbs[Math.floor(dbs.length * 0.1)] || -60, alto = dbs[Math.floor(dbs.length * 0.9)] || -10;
  return Math.round(clamp(bajo + (alto - bajo) * 0.3, -60, -20));
}
let trabajador = null;
function transcribir() {
  if (!ui.audio) return aviso(ui.sinAudio ? "Este video no tiene audio que pueda leer." : "Espera: todavía estoy leyendo el audio.");
  ui.trans = { estado: "Descargando el modelo de voz (solo la primera vez, ~80 MB)…", p: 0 }; panel();
  if (!trabajador) trabajador = new Worker("whisper-worker.js", { type: "module" });
  trabajador.onmessage = e => {
    const m = e.data;
    if (m.tipo === "carga") { ui.trans = { estado: "Descargando el modelo de voz (solo la primera vez)…", p: m.p }; actualizarTrans(); }
    else if (m.tipo === "trabajando") { ui.trans = { estado: "Escuchando tu video y escribiendo los subtítulos…", p: -1 }; actualizarTrans(); }
    else if (m.tipo === "error") { ui.trans = { error: m.msg }; panel(); }
    else if (m.tipo === "fin") {
      const pal = [];
      for (const c of m.out.chunks || []) {
        const [a, b] = c.timestamp; const fin = b == null ? a + 1 : b;
        const ws = c.text.trim().split(/\s+/).filter(Boolean);
        if (m.out.porFrase) ws.forEach((w, i) => pal.push({ t: w, a: a + (fin - a) * i / ws.length, b: a + (fin - a) * (i + 1) / ws.length }));
        else if (ws.length) pal.push({ t: ws.join(" "), a, b: fin });
      }
      cambio();
      R.subs.items = armarBloques(pal, R.subs.estilo.palabras);
      ui.trans = null; tocar(); panel();
      aviso(pal.length ? `Listo: ${R.subs.items.length} subtítulos. Revísalos y corrige lo que haga falta.` : "No escuché palabras en el video.");
    }
  };
  trabajador.onerror = () => { ui.trans = { error: "No pude iniciar el modelo de voz en este navegador." }; panel(); };
  const audioCopia = ui.audio.slice();
  trabajador.postMessage({ audio: audioCopia, modelo: "onnx-community/whisper-base_timestamped", idioma: "spanish" }, [audioCopia.buffer]);
}
function actualizarTrans() {
  const e = $("#trans-estado"); if (!e || !ui.trans) return panel();
  e.querySelector("span").textContent = ui.trans.estado;
  const b = e.querySelector("progress"); if (ui.trans.p >= 0) b.value = ui.trans.p; else b.removeAttribute("value");
}
function armarBloques(pal, n) {
  const out = []; let cur = [];
  pal.forEach((w, i) => {
    cur.push(w);
    const sig = pal[i + 1], fin = /[.,!?;:…]$/.test(w.t), hueco = sig && sig.a - w.b > 0.6;
    if (cur.length >= n || fin || hueco || !sig) { out.push({ id: uid(), a: cur[0].a, b: cur[cur.length - 1].b, txt: cur.map(x => x.t).join(" "), w: cur }); cur = []; }
  });
  return out;
}
function repartir(it) { // reparte el tiempo entre palabras tras editar el texto
  const ws = it.txt.trim().split(/\s+/).filter(Boolean), d = (it.b - it.a) / Math.max(1, ws.length);
  it.w = ws.map((t, i) => ({ t, a: it.a + d * i, b: it.a + d * (i + 1) }));
}
const MULETILLAS = /^(e+h*|e+m+|m+h*|a+h+|eh+m+|o+h+)[.,…]*$/i;

// ---------- dibujo ----------
const blurOK = (() => { try { const c = document.createElement("canvas").getContext("2d"); c.filter = "blur(2px)"; return c.filter === "blur(2px)"; } catch { return false; } })();
function tamSalida() {
  const q = R.calidad === 720 ? 720 / 1080 : 1;
  let W, H;
  switch (R.formato) {
    case "1:1": W = H = 1080; break;
    case "4:5": W = 1080; H = 1350; break;
    case "16:9": W = 1920; H = 1080; break;
    case "original": { const k = 1920 / Math.max(P.vw, P.vh); W = P.vw * Math.min(1, k); H = P.vh * Math.min(1, k); break; }
    default: W = 1080; H = 1920;
  }
  return { W: Math.round(W * q / 2) * 2, H: Math.round(H * q / 2) * 2 };
}
function zoomEn(t) {
  let z = 1;
  for (const x of R.zooms) {
    if (t < x.a || t >= x.b) continue;
    const r = x.suave ? Math.min(1, (t - x.a) / 0.25, (x.b - t) / 0.25) : 1;
    z = Math.max(z, 1 + (x.s - 1) * r);
  }
  return z;
}
function pintarTexto(cx, o) {
  cx.save();
  cx.globalAlpha = o.alfa == null ? 1 : o.alfa;
  cx.font = `${o.peso} ${o.px}px "${o.font}", sans-serif`;
  cx.textBaseline = "middle"; cx.textAlign = "left";
  const txt = o.mayus ? o.txt.toUpperCase() : o.txt;
  const esp = cx.measureText(" ").width, lineas = [];
  let idx = 0;
  for (const par of txt.split("\n")) {
    let lin = [], ancho = 0;
    for (const w of par.split(/\s+/).filter(Boolean)) {
      const mw = cx.measureText(w).width;
      if (lin.length && ancho + esp + mw > o.maxW) { lineas.push({ ws: lin, ancho }); lin = []; ancho = 0; }
      ancho += (lin.length ? esp : 0) + mw; lin.push({ w, mw, i: idx++ });
    }
    lineas.push({ ws: lin, ancho });
  }
  const lh = o.px * 1.18, alto = lineas.length * lh, padX = o.px * 0.32, padY = o.px * 0.1;
  const anchoMax = Math.max(...lineas.map(l => l.ancho));
  cx.translate(o.x, o.y + (o.dy || 0)); cx.scale(o.escala || 1, o.escala || 1);
  if (o.estilo === "caja") {
    cx.fillStyle = o.fondo;
    lineas.forEach((l, i) => {
      if (!l.ws.length) return;
      const y = -alto / 2 + lh * i - padY, x = -l.ancho / 2 - padX, w = l.ancho + padX * 2, hh = lh + padY * 2;
      cx.beginPath(); cx.roundRect ? cx.roundRect(x, y, w, hh, o.px * 0.22) : cx.rect(x, y, w, hh); cx.fill();
    });
  }
  if (o.estilo === "sombra") { cx.shadowColor = "rgba(0,0,0,.6)"; cx.shadowBlur = o.px * 0.18; cx.shadowOffsetY = o.px * 0.06; }
  let quedan = o.chars == null ? Infinity : o.chars;
  lineas.forEach((l, i) => {
    let x = -l.ancho / 2; const y = -alto / 2 + lh * (i + 0.5);
    for (const w of l.ws) {
      if (quedan <= 0) break;
      const s = quedan < w.w.length ? w.w.slice(0, quedan) : w.w; quedan -= w.w.length + 1;
      const activa = o.resalta && o.resalta.i === w.i;
      if (o.estilo === "borde") { cx.lineWidth = o.px * 0.17; cx.lineJoin = "round"; cx.strokeStyle = o.fondo; cx.strokeText(s, x, y); }
      if (activa && o.resalta.caja) {
        cx.save(); cx.shadowColor = "transparent"; cx.fillStyle = o.resalta.color;
        cx.beginPath(); cx.roundRect ? cx.roundRect(x - o.px * 0.12, y - lh / 2, w.mw + o.px * 0.24, lh, o.px * 0.18) : cx.rect(x, y - lh / 2, w.mw, lh); cx.fill(); cx.restore();
      }
      cx.fillStyle = activa && !o.resalta.caja ? o.resalta.color : o.color;
      cx.fillText(s, x, y);
      x += w.mw + esp;
    }
  });
  cx.restore();
  const e = o.escala || 1;
  return { x: o.x - (anchoMax / 2 + padX) * e, y: o.y - (alto / 2 + padY) * e, w: (anchoMax + padX * 2) * e, h: (alto + padY * 2) * e };
}
function animar(an, t, a, b, txt) {
  const dt = t - a, fin = b - t, r = { escala: 1, alfa: 1, dy: 0, chars: null };
  if (an === "pop") { const k = clamp(dt / 0.22, 0, 1); r.escala = k < 1 ? 0.6 + 0.4 * (1 - Math.pow(1 - k, 3)) + Math.sin(k * Math.PI) * 0.08 : 1; }
  if (an === "fade") r.alfa = clamp(Math.min(dt, fin) / 0.3, 0, 1);
  if (an === "sube") { const k = clamp(dt / 0.3, 0, 1); r.dy = (1 - k) * 40; r.alfa = k; }
  if (an === "maquina") r.chars = Math.floor(clamp(dt / Math.min(1.2, (b - a) / 2), 0, 1) * txt.length);
  return r;
}
function dibujar(cx, W, H, t, prev) {
  cx.setTransform(1, 0, 0, 1, 0, 0);
  cx.fillStyle = "#000"; cx.fillRect(0, 0, W, H);
  if (vid.readyState >= 2 && vid.videoWidth) {
    const vw = vid.videoWidth, vh = vid.videoHeight, z = zoomEn(t);
    const cover = Math.max(W / vw, H / vh), fit = Math.min(W / vw, H / vh);
    if (R.encuadre === "ajustar") {
      const s = cover * 1.15;
      cx.save(); if (blurOK) cx.filter = "blur(30px) brightness(.65)";
      cx.drawImage(vid, (W - vw * s) / 2, (H - vh * s) / 2, vw * s, vh * s); cx.restore();
      if (!blurOK) { cx.fillStyle = "rgba(20,33,61,.6)"; cx.fillRect(0, 0, W, H); }
      const s2 = fit * z, dw = vw * s2, dh = vh * s2;
      cx.drawImage(vid, (W - dw) / 2, (H - dh) / 2, dw, dh);
    } else {
      const s = cover * z, dw = vw * s, dh = vh * s;
      cx.drawImage(vid, (W - dw) * R.panX, (H - dh) * R.panY, dw, dh);
    }
  }
  const base = Math.min(W, H);
  if (prev) ui.cajas = [];
  for (const x of R.textos) {
    if (t < x.a || t >= x.b) continue;
    asegurarFuente(x.font, x.peso);
    const an = animar(x.anim, t, x.a, x.b, x.txt);
    const bb = pintarTexto(cx, { txt: x.txt, font: x.font, peso: x.peso, px: x.size * base, color: x.color, estilo: x.estilo, fondo: x.fondo, mayus: x.mayus, x: x.x * W, y: x.y * H, maxW: (x.ancho || 0.86) * W, ...an });
    if (prev) ui.cajas.push({ tipo: "texto", id: x.id, ...bb });
  }
  const it = subEn(t);
  if (it) {
    const e = R.subs.estilo; asegurarFuente(e.font, e.peso);
    let i = -1; (it.w || []).forEach((w, k) => { if (t >= w.a) i = k; });
    const an = e.anim === "pop" ? animar("pop", t, it.a, it.b, it.txt) : e.anim === "fade" ? animar("fade", t, it.a, it.b, it.txt) : {};
    const bb = pintarTexto(cx, { txt: it.txt, font: e.font, peso: e.peso, px: e.size * base, color: e.color, estilo: e.estilo, fondo: e.fondo, mayus: e.mayus, x: W / 2, y: e.y * H, maxW: 0.84 * W,
      resalta: e.resalta && i >= 0 ? { i, color: e.resalta, caja: e.estilo === "caja" } : null, ...an });
    if (prev) ui.cajas.push({ tipo: "sub", ...bb });
  }
  if (prev && ui.zonas) {
    cx.fillStyle = "rgba(255,143,184,.28)";
    cx.fillRect(0, 0, W, H * 0.11); cx.fillRect(0, H * 0.79, W, H * 0.21); cx.fillRect(W * 0.86, H * 0.42, W * 0.14, H * 0.37);
    cx.strokeStyle = "#FF8FB8"; cx.setLineDash([10, 8]); cx.lineWidth = 3; cx.strokeRect(W * 0.04, H * 0.11, W * 0.82, H * 0.68); cx.setLineDash([]);
  }
  if (prev && ui.sel) { const b = ui.cajas.find(c => c.id === ui.sel); if (b) { cx.strokeStyle = "#FFE98A"; cx.lineWidth = 3; cx.setLineDash([8, 6]); cx.strokeRect(b.x, b.y, b.w, b.h); cx.setLineDash([]); } }
}
function subEn(t) {
  const its = R.subs.items;
  for (let k = 0; k < its.length; k++) {
    const x = its[k], sig = its[k + 1];
    const fin = sig && sig.a - x.b < 0.35 ? sig.a : x.b + 0.1;
    if (t >= x.a && t < fin) return x;
  }
  return null;
}

// ---------- vista previa y bucle ----------
let lienzo = null, lctx = null;
function prepararLienzo() {
  lienzo = $("#visor"); if (!lienzo) return;
  const { W, H } = tamSalida(), k = Math.min(1, 1100 / Math.max(W, H));
  lienzo.width = Math.round(W * k); lienzo.height = Math.round(H * k);
  lctx = lienzo.getContext("2d");
  medirVisor();
  sucio = true;
}
function medirVisor() {
  const caja = $(".visor-caja"), izq = $(".izq"); if (!caja || !izq || !P) return;
  const { W, H } = tamSalida(), maxH = innerHeight * (innerWidth < 900 ? 0.56 : 0.64);
  const w = Math.min(izq.clientWidth, maxH * W / H);
  caja.style.width = Math.floor(w) + "px"; caja.style.height = Math.floor(w * H / W) + "px";
}
function tActual() { return ui.tNota != null && document.activeElement && document.activeElement.id === "nota-txt" ? ui.tNota : vid.currentTime; }
function bucle() {
  requestAnimationFrame(bucle);
  if (!P || !R || ui.exportando) return;
  if (!vid.paused) {
    const c = enCorte(vid.currentTime);
    if (c) { if (c.b >= P.dur - 0.05) { vid.pause(); } else vid.currentTime = c.b; }
    sincMusica();
  }
  if (sucio || !vid.paused) {
    sucio = false;
    if (lctx) dibujar(lctx, lienzo.width, lienzo.height, vid.currentTime, true);
    linea();
    const tt = $("#tiempo"); if (tt) tt.textContent = fmt(vid.currentTime) + " / " + fmt(P.dur) + (R.cortes.length && !ui.original ? "  ·  final " + fmt(durSalida(), 0) : "");
    const pb = $("#btn-play"); if (pb) pb.textContent = vid.paused ? "▶" : "❚❚";
    const tn = $("#nota-t"); if (tn && !(document.activeElement && document.activeElement.id === "nota-txt")) tn.textContent = fmt(vid.currentTime);
  }
}
async function playPausa() {
  if (!P) return;
  await audio().catch(() => {});
  if (vid.paused) {
    const tr = tramos();
    if (vid.currentTime >= (tr[tr.length - 1] || { b: P.dur }).b - 0.05) vid.currentTime = (tr[0] || { a: 0 }).a;
    vid.playbackRate = R.vel; vid.play().catch(() => {});
  } else vid.pause();
  sucio = true;
}
function ir(t) { vid.currentTime = clamp(t, 0, P.dur); sucio = true; }
function mover(d) { vid.pause(); ir(vid.currentTime + d); if (ui.tNota != null) { ui.tNota = vid.currentTime; const tn = $("#nota-t"); if (tn) tn.textContent = fmt(ui.tNota); } }
const buscar = t => new Promise(ok => { const f = () => { vid.removeEventListener("seeked", f); ok(); }; vid.addEventListener("seeked", f); vid.currentTime = t; setTimeout(f, 2500); });
["loadeddata", "seeked", "pause", "play", "ended"].forEach(ev => vid.addEventListener(ev, () => { sucio = true; }));

// ---------- línea de tiempo ----------
function linea() {
  const c = $("#linea"); if (!c || !P) return;
  const cont = c.parentElement, W = Math.max(cont.clientWidth, 200) * ui.zoomTL, H = 128, dpr = window.devicePixelRatio || 1;
  if (c.width !== Math.round(W * dpr)) { c.width = Math.round(W * dpr); c.height = H * dpr; c.style.width = W + "px"; c.style.height = H + "px"; }
  const g = c.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const X = t => t / P.dur * W;
  g.fillStyle = "#14213D"; g.fillRect(0, 0, W, H);
  // miniaturas
  if (ui.minis && ui.minis.length) {
    const th = 58, tw = th * P.vw / P.vh;
    for (let x = 0; x < W; x += tw) { const m = ui.minis[Math.min(ui.minis.length - 1, Math.floor(x / W * ui.minis.length))]; if (m) g.drawImage(m, x, 18, tw, th); }
  }
  // ondas
  if (ui.picos) {
    g.fillStyle = "rgba(255,233,138,.85)";
    const n = ui.picos.length;
    for (let x = 0; x < W; x += 2) { const v = ui.picos[Math.floor(x / W * n)] || 0, hh = Math.max(1, v * 22); g.fillRect(x, 88 - hh / 2 + 6, 1.5, hh); }
  }
  // cortes
  for (const k of R.cortes) {
    g.fillStyle = "rgba(123,30,58,.78)"; g.fillRect(X(k.a), 14, X(k.b) - X(k.a), 92);
    g.strokeStyle = "rgba(255,143,184,.9)"; g.lineWidth = 1; g.beginPath();
    for (let x = X(k.a) - 92; x < X(k.b); x += 9) { g.moveTo(Math.max(x, X(k.a)), 14 + Math.max(0, X(k.a) - x)); g.lineTo(Math.min(x + 92, X(k.b)), 106 - Math.max(0, x + 92 - X(k.b))); }
    g.save(); g.beginPath(); g.rect(X(k.a), 14, X(k.b) - X(k.a), 92); g.clip(); g.stroke(); g.restore();
  }
  // zooms
  g.fillStyle = "#FF8FB8"; for (const z of R.zooms) g.fillRect(X(z.a), 14, Math.max(2, X(z.b) - X(z.a)), 3);
  // textos y subtítulos
  for (const x of R.textos) { g.fillStyle = x.id === ui.sel ? "#FFFEF7" : "#FFE98A"; g.fillRect(X(x.a), 108, Math.max(3, X(x.b) - X(x.a)), 8); }
  g.fillStyle = "rgba(255,254,247,.55)"; for (const x of R.subs.items) g.fillRect(X(x.a), 119, Math.max(2, X(x.b) - X(x.a) - 1), 5);
  // selección
  if (ui.inn != null) {
    const a = ui.inn, b = ui.out != null ? ui.out : vid.currentTime;
    g.fillStyle = "rgba(255,233,138,.25)"; g.fillRect(X(Math.min(a, b)), 0, Math.abs(X(b) - X(a)), H);
    g.fillStyle = "#FFE98A"; g.fillRect(X(a) - 1, 0, 2, H); if (ui.out != null) g.fillRect(X(ui.out) - 1, 0, 2, H);
  }
  // notas
  for (const n of V.notas) {
    const x = X(n.t);
    g.fillStyle = n.hecha ? "#9aa3b5" : "#FF8FB8";
    g.beginPath(); g.moveTo(x, 13); g.lineTo(x - 5, 3); g.lineTo(x + 5, 3); g.fill();
  }
  // regla
  g.fillStyle = "rgba(255,254,247,.6)"; g.font = "10px Nunito, sans-serif";
  const paso = [1, 2, 5, 10, 15, 30, 60].find(p => W / P.dur * p > 48) || 120;
  for (let t = 0; t <= P.dur; t += paso) g.fillText(fmt(t, 0), X(t) + 2, 126);
  // cabezal
  const x = X(vid.currentTime);
  g.fillStyle = "#FFFEF7"; g.fillRect(x - 1, 0, 2, H);
  g.beginPath(); g.arc(x, 4, 5, 0, 7); g.fill();
  if (!vid.paused && ui.zoomTL > 1) { const sc = cont.scrollLeft, w = cont.clientWidth; if (x < sc || x > sc + w - 30) cont.scrollLeft = x - 40; }
}
function lineaPuntero(e) {
  const c = $("#linea"), r = c.getBoundingClientRect();
  const t = clamp((e.clientX - r.left) / r.width, 0, 1) * P.dur;
  const nota = V.notas.find(n => Math.abs((n.t / P.dur) * r.width - (e.clientX - r.left)) < 7 && e.clientY - r.top < 16);
  vid.pause(); ir(nota ? nota.t : t);
  if (nota) { ui.tab = "notas"; ui.resaltaNota = nota.id; panel(); }
  const tx = R.textos.find(x => e.clientY - r.top > 106 && e.clientY - r.top < 118 && t >= x.a && t <= x.b);
  if (tx) { ui.sel = tx.id; ui.tab = "textos"; panel(); }
}
async function miniaturas(url) {
  ui.minis = [];
  const v = document.createElement("video"); v.muted = true; v.playsInline = true; v.preload = "auto"; v.src = url;
  await new Promise(ok => { v.onloadeddata = ok; v.onerror = ok; setTimeout(ok, 5000); });
  const n = 24, th = 72, tw = Math.round(th * (v.videoWidth || 9) / (v.videoHeight || 16));
  for (let i = 0; i < n; i++) {
    if (!P) return;
    await new Promise(ok => { v.onseeked = ok; v.currentTime = (i + 0.5) / n * P.dur; setTimeout(ok, 1500); });
    const c = document.createElement("canvas"); c.width = tw; c.height = th;
    try { c.getContext("2d").drawImage(v, 0, 0, tw, th); } catch {}
    ui.minis.push(c); sucio = true;
    if (i === 2 && !P.thumb) { const t = document.createElement("canvas"); t.width = tw * 2; t.height = th * 2; t.getContext("2d").drawImage(v, 0, 0, t.width, t.height); P.thumb = t.toDataURL("image/jpeg", 0.7); guardar(); }
  }
  v.removeAttribute("src"); v.load();
}

// ---------- pantallas ----------
function render() {
  const app = $("#app"); app.innerHTML = "";
  if (!P) return app.append(inicio());
  app.append(editor());
  prepararLienzo(); panel();
}
function inicio() {
  const ps = [...S.proyectos].sort((a, b) => (b.editado || 0) - (a.editado || 0));
  const entrada = h("input", { type: "file", accept: "video/*", hidden: true, onchange: e => e.target.files[0] && nuevoProyecto(e.target.files[0]) });
  return h("div", { class: "inicio" },
    h("header", { class: "ini-cab" },
      h("div", {}, h("h1", { class: "titulo" }, "Notas del reel"), h("p", {}, "Sube tu video, pausa en el segundo exacto y deja tus correcciones. Lo que se puede hacer solo, se hace aquí mismo.")),
      h("a", { class: "btn btn-sec", href: "../" }, "← Hub de Vida")),
    h("label", { class: "subir" }, entrada, h("b", {}, "＋ Nuevo video"), h("span", {}, "Elige un video de tu galería o de tu ordenador. Se queda en este dispositivo.")),
    ps.length ? h("div", { class: "proyectos" }, ps.map(p => h("article", { class: "tarjeta-p" },
      h("button", { class: "tp-img", onclick: () => abrir(p.id), style: p.thumb ? `background-image:url(${p.thumb})` : "" }, p.thumb ? "" : "🎬"),
      h("div", { class: "tp-txt" },
        h("b", {}, p.nombre),
        h("small", {}, `${p.vers.length} versión${p.vers.length > 1 ? "es" : ""} · ${p.vers.reduce((s, v) => s + v.notas.length, 0)} notas · ${fmt(p.dur, 0)}`),
        h("div", { class: "fila" },
          h("button", { class: "btn btn-mini", onclick: () => abrir(p.id) }, "Abrir"),
          h("button", { class: "btn btn-mini btn-sec", onclick: () => { const n = prompt("Nuevo nombre", p.nombre); if (n) { p.nombre = n; guardar(); render(); } } }, "Renombrar"),
          h("button", { class: "btn btn-mini btn-peligro", onclick: () => borrarProyecto(p) }, "Borrar")))))) :
      h("p", { class: "vacio" }, "Todavía no tienes videos aquí."),
    h("section", { class: "como" },
      h("h2", {}, "Qué hace solo y qué hace Claude"),
      h("ul", {},
        h("li", {}, h("b", {}, "Solo, en tu teléfono: "), "cortes, quitar silencios, subtítulos automáticos con resaltado de palabras, textos con 25 tipografías (o la tuya), zooms, velocidad, música, formato 9:16 y exportar el MP4."),
        h("li", {}, h("b", {}, "Con Claude (opcional): "), "cuando una nota pide criterio (\"hazlo más dinámico\", \"pon un gancho mejor\"), copias el pedido, lo pegas en Claude y pegas su respuesta. Se crea una versión nueva con los cambios."))));
}
async function nuevoProyecto(file) {
  aviso("Preparando tu video…", 8000);
  const id = uid(), url = URL.createObjectURL(file);
  const v = document.createElement("video"); v.preload = "metadata"; v.src = url;
  const ok = await new Promise(r => { v.onloadedmetadata = () => r(true); v.onerror = () => r(false); setTimeout(() => r(!!v.duration), 8000); });
  if (!ok || !isFinite(v.duration)) { aviso("Este navegador no puede abrir ese video. Prueba con un MP4 o MOV."); return; }
  const p = { id, nombre: (file.name || "Mi video").replace(/\.[^.]+$/, ""), creado: Date.now(), editado: Date.now(), vid: "v_" + id, dur: v.duration, vw: v.videoWidth, vh: v.videoHeight, vActual: 1,
    vers: [{ n: 1, creado: Date.now(), comentario: "", receta: recetaNueva(), notas: [] }] };
  if (p.vw > p.vh) p.vers[0].receta.formato = "original";
  try { await idb.put(p.vid, file); }
  catch { p.sinGuardar = true; aviso("No cupo en el almacenamiento: puedes editarlo ahora, pero tendrás que volver a subirlo después.", 6000); }
  S.proyectos.push(p); guardar();
  abrir(id, file);
}
async function borrarProyecto(p) {
  if (!confirm(`¿Borrar "${p.nombre}" con todas sus versiones y notas? El video original de tu galería no se toca.`)) return;
  S.proyectos = S.proyectos.filter(x => x !== p); guardar();
  idb.del(p.vid).catch(() => {}); render();
}
async function abrir(id, archivo) {
  const p = S.proyectos.find(x => x.id === id); if (!p) return;
  let blob = archivo;
  if (!blob) { try { blob = await idb.get(p.vid); } catch {} }
  if (!blob) {
    const inp = h("input", { type: "file", accept: "video/*", onchange: async e => { const f = e.target.files[0]; if (!f) return; try { await idb.put(p.vid, f); p.sinGuardar = false; } catch {} abrir(id, f); } });
    aviso("No encuentro el video guardado en este dispositivo. Elígelo otra vez.", 5000); inp.click(); return;
  }
  P = p; V = p.vers.find(v => v.n === p.vActual) || p.vers[p.vers.length - 1]; R = V.receta;
  Object.assign(R, { ...recetaNueva(), ...R }); R.subs.estilo = { ...recetaNueva().subs.estilo, ...R.subs.estilo };
  hist = []; ui.sel = null; ui.inn = ui.out = null; ui.minis = []; ui.picos = null; ui.audio = null; ui.sinAudio = false;
  if (ui.url) URL.revokeObjectURL(ui.url);
  ui.url = URL.createObjectURL(blob);
  vid.src = ui.url; vid.load();
  await cargarMusica();
  render(); $("#aviso").classList.remove("ver");
  analizarAudio(blob); miniaturas(ui.url);
}
async function cargarMusica() {
  mus.removeAttribute("src");
  if (R.musica) { try { const b = await idb.get(R.musica.key); if (b) mus.src = URL.createObjectURL(b); } catch {} }
  volumenes();
}
function cerrar() { vid.pause(); mus.pause(); P = V = R = null; render(); }
function cambiarVersion(n) { vid.pause(); P.vActual = n; V = P.vers.find(v => v.n === n); R = V.receta; hist = []; ui.sel = null; guardar(); cargarMusica(); render(); }
function nuevaVersion(receta, comentario, marcar = true) {
  const n = Math.max(...P.vers.map(v => v.n)) + 1;
  const pendientes = V.notas.filter(x => !x.hecha && !marcar).map(x => ({ ...x, id: uid() }));
  if (marcar) V.notas.forEach(x => x.hecha = true);
  else V.notas.forEach(x => { if (!x.hecha) x.pasada = true; });
  P.vers.push({ n, creado: Date.now(), comentario: comentario || "", receta: receta || copia(R), notas: pendientes });
  cambiarVersion(n);
  aviso(`Versión ${n} creada` + (pendientes.length ? `. Te traje ${pendientes.length} nota${pendientes.length > 1 ? "s" : ""} sin hacer.` : ""));
}

function editor() {
  const anteriores = P.vers.filter(v => v.n < V.n).reduce((s, v) => s + v.notas.length, 0);
  const lienzoEl = h("canvas", { id: "visor", class: "visor" });
  let arr = null;
  lienzoEl.addEventListener("pointerdown", e => {
    const r = lienzoEl.getBoundingClientRect(), kx = lienzoEl.width / r.width, ky = lienzoEl.height / r.height;
    const x = (e.clientX - r.left) * kx, y = (e.clientY - r.top) * ky;
    const c = [...ui.cajas].reverse().find(b => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
    if (!c) { arr = { mov: false, vacio: true, x0: e.clientX, y0: e.clientY }; return; }
    lienzoEl.setPointerCapture(e.pointerId);
    if (c.tipo === "texto") { const t = R.textos.find(q => q.id === c.id); cambio(); arr = { t, dx: x / lienzoEl.width - t.x, dy: y / lienzoEl.height - t.y, mov: false }; if (ui.sel !== t.id) { ui.sel = t.id; ui.tab = "textos"; panel(); } }
    else { cambio(); arr = { sub: true, dy: y / lienzoEl.height - R.subs.estilo.y, mov: false }; }
    sucio = true;
  });
  lienzoEl.addEventListener("pointermove", e => {
    if (!arr || arr.vacio) return;
    const r = lienzoEl.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width, ny = (e.clientY - r.top) / r.height;
    arr.mov = true;
    if (arr.t) { arr.t.x = clamp(nx - arr.dx, 0.05, 0.95); arr.t.y = clamp(ny - arr.dy, 0.03, 0.97); }
    else R.subs.estilo.y = clamp(ny - arr.dy, 0.05, 0.95);
    sucio = true;
  });
  lienzoEl.addEventListener("pointerup", e => {
    if (arr && arr.vacio && Math.hypot(e.clientX - arr.x0, e.clientY - arr.y0) < 8) playPausa();
    else if (arr && arr.mov) tocar(); else if (arr && !arr.vacio) hist.pop();
    arr = null;
  });
  const contLinea = h("div", { class: "linea-cont" }, h("canvas", { id: "linea" }));
  let arrL = false;
  contLinea.addEventListener("pointerdown", e => { arrL = true; contLinea.setPointerCapture(e.pointerId); lineaPuntero(e); });
  contLinea.addEventListener("pointermove", e => { if (arrL) { vid.pause(); const r = $("#linea").getBoundingClientRect(); ir(clamp((e.clientX - r.left) / r.width, 0, 1) * P.dur); } });
  contLinea.addEventListener("pointerup", () => { arrL = false; });

  return h("div", { class: "editor" },
    h("header", { class: "ed-cab" },
      h("button", { class: "btn-icono", onclick: cerrar, title: "Mis videos" }, "←"),
      h("div", { class: "ed-tit" },
        h("h1", { class: "titulo" }, "Notas del reel"),
        h("p", {}, "Pausa en el segundo exacto, escribe qué cambiarías y pulsa «Guardar nota».")),
      h("div", { class: "ed-acc" },
        h("button", { class: "btn-icono", onclick: deshacer, title: "Deshacer (Ctrl+Z)" }, "↶"),
        h("button", { class: "btn", onclick: () => { ui.tab = "exportar"; panel(); } }, "Exportar"))),
    h("div", { class: "pildoras" },
      h("details", { class: "versiones" },
        h("summary", { class: "pildora" }, `${P.nombre} · versión ${V.n}`),
        h("div", { class: "menu-v" },
          [...P.vers].reverse().map(v => h("button", { class: "item-v" + (v.n === V.n ? " activa" : ""), onclick: () => cambiarVersion(v.n) },
            h("b", {}, "Versión " + v.n), h("small", {}, new Date(v.creado).toLocaleString("es", { dateStyle: "medium", timeStyle: "short" }) + " · " + v.notas.length + " notas" + (v.comentario ? " · " + v.comentario : "")))),
          h("button", { class: "btn btn-mini", onclick: () => nuevaVersion(null, "", false) }, "＋ Nueva versión a partir de esta"))),
      anteriores ? h("span", { class: "pildora suave" }, `${anteriores} notas de versiones anteriores`) : null),
    h("div", { class: "ed-grid" },
      h("section", { class: "izq" },
        h("div", { class: "visor-caja" }, lienzoEl),
        h("div", { class: "controles" },
          h("button", { class: "btn-icono", onclick: () => mover(-1 / 30), title: "Fotograma anterior" }, "‹"),
          h("button", { class: "btn-icono", onclick: () => mover(-1), title: "−1 s (←)" }, "−1s"),
          h("button", { id: "btn-play", class: "btn-icono play", onclick: playPausa, title: "Reproducir (espacio)" }, "▶"),
          h("button", { class: "btn-icono", onclick: () => mover(1), title: "+1 s (→)" }, "+1s"),
          h("button", { class: "btn-icono", onclick: () => mover(1 / 30), title: "Fotograma siguiente" }, "›"),
          h("span", { id: "tiempo", class: "tiempo" }, "0:00.0")),
        contLinea,
        h("div", { class: "fila chica" },
          h("label", { class: "check" }, h("input", { type: "checkbox", checked: ui.original, onchange: e => { ui.original = e.target.checked; sucio = true; } }), "Ver sin cortes"),
          h("label", { class: "check" }, h("input", { type: "checkbox", checked: ui.zonas, onchange: e => { ui.zonas = e.target.checked; sucio = true; } }), "Zonas seguras de Reels/TikTok"),
          h("label", { class: "check" }, "Acercar línea", h("input", { type: "range", min: 1, max: 10, step: 0.5, value: ui.zoomTL, oninput: e => { ui.zoomTL = +e.target.value; sucio = true; } })))),
      h("section", { class: "der" },
        h("nav", { class: "pestanas" },
          [["notas", "Notas"], ["textos", "Textos"], ["subs", "Subtítulos"], ["cortes", "Cortes y ritmo"], ["exportar", "Formato y exportar"], ["claude", "Con Claude"]].map(([k, n]) =>
            h("button", { class: "pest" + (ui.tab === k ? " activa" : ""), "data-tab": k, onclick: () => { ui.tab = k; panel(); } }, n))),
        h("div", { id: "panel", class: "panel" }))));
}

// ---------- paneles ----------
function panel() {
  const p = $("#panel"); if (!p) return;
  document.querySelectorAll(".pest").forEach(b => b.classList.toggle("activa", b.dataset.tab === ui.tab));
  p.innerHTML = "";
  p.append(({ notas: pNotas, textos: pTextos, subs: pSubs, cortes: pCortes, exportar: pExportar, claude: pClaude })[ui.tab]());
  sucio = true;
}
const TIPOS = [["general", "General"], ["cortar", "✂️ Cortar"], ["texto", "Aa Texto"], ["subtitulo", "Subtítulo"], ["zoom", "🔍 Zoom"], ["musica", "♪ Música"], ["ritmo", "Ritmo"]];
function pNotas() {
  const ta = h("textarea", { id: "nota-txt", rows: 3, placeholder: "Ej: aquí el título tapa la cara, súbelo un poco",
    onfocus: () => { vid.pause(); if (ui.tNota == null) ui.tNota = vid.currentTime; $("#nota-t").textContent = fmt(ui.tNota); },
    onkeydown: e => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) guardarNota(); } });
  const guardarNota = () => {
    const txt = ta.value.trim(); if (!txt) return aviso("Escribe la nota primero");
    const t = ui.tNota != null ? ui.tNota : vid.currentTime;
    V.notas.push({ id: uid(), t, txt, tipo: ui.tipoNota, hecha: false, creada: Date.now() });
    ui.tNota = null; tocar(); panel(); aviso("Nota guardada en " + fmt(t));
  };
  const notas = [...V.notas].sort((a, b) => a.t - b.t);
  const prev = P.vers.filter(v => v.n < V.n).flatMap(v => v.notas.map(n => ({ ...n, v: v.n })));
  const hechas = notas.filter(n => n.hecha).length;
  return h("div", {},
    h("div", { class: "caja-nota" },
      h("div", { class: "fila" }, h("span", { id: "nota-t", class: "chip-t" }, fmt(tActual())), h("b", {}, "Nota en este segundo")),
      ta,
      h("div", { class: "fila tipos" }, TIPOS.map(([k, n]) => h("button", { class: "chip" + (ui.tipoNota === k ? " activa" : ""), onclick: e => { ui.tipoNota = k; e.target.parentElement.querySelectorAll(".chip").forEach(c => c.classList.toggle("activa", c === e.target)); } }, n))),
      h("div", { class: "fila" },
        h("button", { class: "btn", onclick: guardarNota }, "Guardar nota"),
        h("button", { class: "chip amarillo", onpointerdown: e => e.preventDefault(), onclick: () => mover(-1) }, "−1 s"),
        h("button", { class: "chip amarillo", onpointerdown: e => e.preventDefault(), onclick: () => mover(1) }, "+1 s"),
        h("button", { class: "chip", onpointerdown: e => e.preventDefault(), onclick: () => mover(-0.1) }, "−0,1"),
        h("button", { class: "chip", onpointerdown: e => e.preventDefault(), onclick: () => mover(0.1) }, "+0,1"))),
    h("div", { class: "fila entre" }, h("h2", { class: "sub-tit" }, "Tus notas"), notas.length ? h("small", {}, `${hechas} de ${notas.length} hechas`) : null),
    notas.length ? h("ul", { class: "lista-notas" }, notas.map(n => h("li", { class: (n.hecha ? "hecha " : "") + (ui.resaltaNota === n.id ? "resaltada" : "") },
      h("button", { class: "chip-t", onclick: () => { vid.pause(); ir(n.t); } }, fmt(n.t)),
      h("div", { class: "n-txt" },
        h("p", { contentEditable: "true", onblur: e => { n.txt = e.target.textContent.trim() || n.txt; tocar(); } }, n.txt),
        h("div", { class: "fila" },
          h("span", { class: "chip mini" }, (TIPOS.find(x => x[0] === n.tipo) || TIPOS[0])[1]),
          accionNota(n),
          h("label", { class: "check" }, h("input", { type: "checkbox", checked: n.hecha, onchange: e => { n.hecha = e.target.checked; tocar(); panel(); } }), "Hecha"),
          h("button", { class: "chip mini peligro", onclick: () => { V.notas = V.notas.filter(x => x !== n); tocar(); panel(); } }, "Borrar"))))))
      : h("p", { class: "vacio" }, "Todavía no hay notas de esta versión. Pausa el video donde quieras cambiar algo y escribe la primera."),
    prev.length ? h("details", { class: "prev" }, h("summary", {}, `${prev.length} notas de versiones anteriores, ya aplicadas en esta`),
      h("ul", { class: "lista-notas" }, prev.sort((a, b) => a.t - b.t).map(n => h("li", { class: "hecha" }, h("button", { class: "chip-t", onclick: () => ir(n.t) }, fmt(n.t)), h("div", { class: "n-txt" }, h("p", {}, n.txt), h("small", {}, "Versión " + n.v)))))) : null,
    notas.some(n => !n.hecha) ? h("div", { class: "pie-notas" },
      h("p", {}, "¿Ya hiciste los cambios? Guarda una versión nueva para comparar. ¿Necesitas ayuda con alguna nota? Pídeselo a Claude."),
      h("div", { class: "fila" },
        h("button", { class: "btn btn-sec", onclick: () => nuevaVersion(null, "", false) }, "Guardar como versión " + (V.n + 1)),
        h("button", { class: "btn", onclick: () => { ui.tab = "claude"; panel(); } }, "Pedir a Claude"))) : null);
}
function accionNota(n) {
  const hacer = {
    cortar: ["Cortar aquí", () => { ui.inn = n.t; ui.out = null; ir(n.t); ui.tab = "cortes"; panel(); aviso("Inicio del corte marcado. Mueve el video y pulsa «Fin»."); }],
    texto: ["Poner texto aquí", () => { ir(n.t); nuevoTexto({ txt: n.txt.length < 40 ? n.txt : "Tu texto" }); }],
    zoom: ["Zoom aquí", () => { cambio(); R.zooms.push({ id: uid(), a: n.t, b: Math.min(P.dur, n.t + 1.5), s: 1.18, suave: false }); n.hecha = true; tocar(); panel(); aviso("Zoom de 1,5 s añadido"); }],
    subtitulo: ["Ver subtítulo", () => { ir(n.t); ui.tab = "subs"; const s = subEn(n.t); ui.selSub = s && s.id; panel(); }],
    musica: ["Abrir música", () => { ui.tab = "exportar"; panel(); }],
    ritmo: ["Quitar silencios", () => { ui.tab = "cortes"; panel(); }]
  }[n.tipo];
  return hacer ? h("button", { class: "chip mini amarillo", onclick: hacer[1] }, hacer[0]) : null;
}

// --- textos ---
const PRESETS = [
  ["Gancho", { font: "Anton", peso: 400, size: 0.12, color: "#FFE98A", estilo: "borde", fondo: "#14213D", y: 0.2, anim: "pop", mayus: true, dur: 3 }],
  ["Título", { font: "Playfair Display", peso: 900, size: 0.085, color: "#FFFEF7", estilo: "caja", fondo: "#7B1E3A", y: 0.16, anim: "fade" }],
  ["Llamado a la acción", { font: "Montserrat", peso: 900, size: 0.065, color: "#14213D", estilo: "caja", fondo: "#FFE98A", y: 0.74, anim: "sube", mayus: true }],
  ["Etiqueta", { font: "Poppins", peso: 700, size: 0.05, color: "#FFFFFF", estilo: "caja", fondo: "#FF8FB8", y: 0.12, anim: "pop" }],
  ["A mano", { font: "Caveat", peso: 700, size: 0.11, color: "#FF8FB8", estilo: "sombra", fondo: "#000000", y: 0.3, anim: "maquina" }]
];
function nuevoTexto(base = {}) {
  cambio();
  const t = vid.currentTime, d = base.dur || 3;
  const x = { id: uid(), txt: "Tu texto", a: t, b: Math.min(P.dur, t + d), x: 0.5, y: 0.2, font: "Anton", peso: 400, size: 0.09, color: "#FFFFFF", estilo: "caja", fondo: "#14213D", anim: "pop", mayus: false, ancho: 0.86, ...base };
  delete x.dur;
  R.textos.push(x); ui.sel = x.id; ui.tab = "textos"; tocar(); panel();
  setTimeout(() => { const ta = $("#tx-txt"); if (ta) { ta.focus(); ta.select(); } }, 50);
}
function selectorFuente(actual, alElegir) {
  const todas = [...FUENTES.map(f => f[0]), ...S.fuentes.map(f => f.n)];
  todas.forEach(f => asegurarFuente(f, 400));
  const subir = h("input", { type: "file", accept: ".ttf,.otf,.woff,.woff2,font/*", hidden: true, onchange: async e => {
    const f = e.target.files[0]; if (!f) return;
    const n = f.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ");
    try { const ff = new FontFace(n, await f.arrayBuffer()); await ff.load(); document.fonts.add(ff); const key = "f_" + uid(); await idb.put(key, f); S.fuentes.push({ n, key }); guardar(); alElegir(n); aviso("Fuente «" + n + "» lista"); }
    catch { aviso("No pude leer esa fuente."); }
  } });
  return h("div", { class: "fuentes" },
    todas.map(f => h("button", { class: "fuente" + (f === actual ? " activa" : ""), style: `font-family:"${f}"`, onclick: () => alElegir(f) }, f)),
    h("label", { class: "fuente subir-f" }, subir, "＋ Mi fuente"));
}
function colores(actual, alElegir) {
  return h("div", { class: "colores" }, PALETA.map(c => h("button", { class: "color" + (c.toLowerCase() === (actual || "").toLowerCase() ? " activa" : ""), style: "background:" + c, title: c, onclick: () => alElegir(c) })),
    h("input", { type: "color", value: actual || "#ffffff", oninput: e => alElegir(e.target.value) }));
}
function campo(et, ...el) { return h("div", { class: "campo" }, h("span", { class: "et" }, et), ...el); }
function opciones(lista, actual, alElegir) {
  return h("div", { class: "fila" }, lista.map(([k, n]) => h("button", { class: "chip" + (k === actual ? " activa" : ""), onclick: () => alElegir(k) }, n)));
}
function pTextos() {
  const x = R.textos.find(t => t.id === ui.sel);
  const cab = h("div", {},
    h("p", { class: "ayuda" }, "Pon el video en el segundo donde empieza el texto y elige un estilo. Arrastra el texto sobre el video para moverlo."),
    h("div", { class: "fila" }, PRESETS.map(([n, o]) => h("button", { class: "chip amarillo", onclick: () => nuevoTexto({ ...o, txt: n === "Gancho" ? "Esto nadie te lo cuenta" : n === "Llamado a la acción" ? "Guárdalo para después" : "Tu texto" }) }, "＋ " + n))),
    R.textos.length ? h("ul", { class: "lista-tx" }, [...R.textos].sort((a, b) => a.a - b.a).map(t => h("li", { class: t.id === ui.sel ? "activa" : "", onclick: () => { ui.sel = t.id; ir(t.a + 0.01); panel(); } },
      h("span", { class: "chip-t" }, fmt(t.a)), h("span", { style: `font-family:"${t.font}";font-weight:${t.peso}` }, t.txt.slice(0, 40))))) : null);
  if (!x) return cab;
  const upd = (k, v, re) => { cambio(); x[k] = v; if (k === "font" && !pesosDe(v).includes(x.peso)) x.peso = pesosDe(v).slice(-1)[0]; tocar(); if (re) panel(); };
  return h("div", {}, cab,
    h("div", { class: "editor-tx" },
      h("textarea", { id: "tx-txt", rows: 2, value: x.txt, oninput: e => { x.txt = e.target.value; tocar(); }, onfocus: () => cambio() }),
      campo("Tipografía", selectorFuente(x.font, f => upd("font", f, true)),
        h("button", { class: "chip mini", onclick: () => { cambio(); R.textos.forEach(t => { t.font = x.font; t.peso = x.peso; }); tocar(); aviso("Tipografía aplicada a todos los textos"); } }, "Usar en todos los textos")),
      campo("Grosor", opciones(pesosDe(x.font).map(p => [p, { 400: "Normal", 700: "Negrita", 800: "Extra", 900: "Black" }[p]]), x.peso, v => upd("peso", v, true)),
        h("label", { class: "check" }, h("input", { type: "checkbox", checked: x.mayus, onchange: e => upd("mayus", e.target.checked) }), "MAYÚSCULAS")),
      campo("Tamaño", h("input", { type: "range", min: 0.03, max: 0.2, step: 0.005, value: x.size, onpointerdown: () => cambio(), oninput: e => { x.size = +e.target.value; tocar(); } })),
      campo("Ancho máximo", h("input", { type: "range", min: 0.3, max: 0.96, step: 0.02, value: x.ancho || 0.86, onpointerdown: () => cambio(), oninput: e => { x.ancho = +e.target.value; tocar(); } })),
      campo("Color", colores(x.color, c => upd("color", c, true))),
      campo("Estilo", opciones([["caja", "Caja"], ["borde", "Contorno"], ["sombra", "Sombra"], ["nada", "Limpio"]], x.estilo, v => upd("estilo", v, true))),
      x.estilo === "caja" || x.estilo === "borde" ? campo(x.estilo === "caja" ? "Color de la caja" : "Color del contorno", colores(x.fondo, c => upd("fondo", c, true))) : null,
      campo("Animación", opciones([["pop", "Pop"], ["fade", "Aparecer"], ["sube", "Subir"], ["maquina", "Máquina de escribir"], ["nada", "Ninguna"]], x.anim, v => upd("anim", v, true))),
      campo("Cuándo",
        h("div", { class: "fila" },
          h("button", { class: "chip", onclick: () => { upd("a", Math.min(vid.currentTime, x.b - 0.1), true); } }, "Empieza: " + fmt(x.a)),
          h("button", { class: "chip", onclick: () => { upd("b", Math.max(vid.currentTime, x.a + 0.1), true); } }, "Termina: " + fmt(x.b)),
          h("button", { class: "chip mini", onclick: () => { const tr = tramos(); upd("a", tr[0] ? tr[0].a : 0); upd("b", P.dur, true); } }, "Todo el video")),
        h("small", {}, "Mueve el video al momento y toca «Empieza» o «Termina».")),
      h("div", { class: "fila" },
        h("button", { class: "btn btn-sec", onclick: () => { cambio(); const c = { ...copia(x), id: uid(), y: Math.min(0.95, x.y + 0.08) }; R.textos.push(c); ui.sel = c.id; tocar(); panel(); } }, "Duplicar"),
        h("button", { class: "btn btn-peligro", onclick: () => { cambio(); R.textos = R.textos.filter(t => t !== x); ui.sel = null; tocar(); panel(); } }, "Borrar texto"))));
}

// --- subtítulos ---
function pSubs() {
  const e = R.subs.estilo;
  const updE = (k, v, re) => { cambio(); e[k] = v; if (k === "font" && !pesosDe(v).includes(e.peso)) e.peso = pesosDe(v).slice(-1)[0]; tocar(); if (re) panel(); };
  const srt = h("input", { type: "file", accept: ".srt,.vtt,text/*", hidden: true, onchange: async ev => {
    const f = ev.target.files[0]; if (!f) return;
    const its = leerSrt(await f.text()); if (!its.length) return aviso("No encontré subtítulos en ese archivo");
    cambio(); R.subs.items = its; tocar(); panel(); aviso(its.length + " subtítulos importados");
  } });
  const t = ui.trans;
  return h("div", {},
    h("div", { class: "caja-auto" },
      h("b", {}, "Subtítulos automáticos"),
      h("p", { class: "ayuda" }, "Se generan en tu dispositivo con Whisper (gratis, sin enviar tu video a nadie). La primera vez descarga el modelo de voz (~80 MB); después es más rápido. Revisa nombres propios y palabras en inglés."),
      t && !t.error ? h("div", { id: "trans-estado", class: "progreso" }, h("span", {}, t.estado), h("progress", { max: 100, value: t.p >= 0 ? t.p : null })) :
        h("div", { class: "fila" },
          h("button", { class: "btn", onclick: () => { if (R.subs.items.length && !confirm("Esto reemplaza los subtítulos actuales. ¿Seguir?")) return; transcribir(); } }, R.subs.items.length ? "Volver a generar" : "Generar subtítulos"),
          h("label", { class: "btn btn-sec" }, srt, "Importar .srt"),
          R.subs.items.length ? h("button", { class: "btn btn-sec", onclick: () => descargar(new Blob([hacerSrt()], { type: "text/plain" }), P.nombre + ".srt") }, "Descargar .srt") : null),
      t && t.error ? h("p", { class: "error" }, "No se pudo: " + t.error + ". Prueba en Chrome o Safari actualizados, con buena conexión la primera vez.") : null),
    R.subs.items.length ? h("div", {},
      h("h2", { class: "sub-tit" }, "Estilo"),
      campo("Tipografía", selectorFuente(e.font, f => updE("font", f, true))),
      campo("Grosor", opciones(pesosDe(e.font).map(p => [p, { 400: "Normal", 700: "Negrita", 800: "Extra", 900: "Black" }[p]]), e.peso, v => updE("peso", v, true)),
        h("label", { class: "check" }, h("input", { type: "checkbox", checked: e.mayus, onchange: ev => updE("mayus", ev.target.checked) }), "MAYÚSCULAS")),
      campo("Tamaño", h("input", { type: "range", min: 0.035, max: 0.13, step: 0.005, value: e.size, onpointerdown: () => cambio(), oninput: ev => { e.size = +ev.target.value; tocar(); } })),
      campo("Altura (o arrástralos en el video)", h("input", { type: "range", min: 0.1, max: 0.92, step: 0.01, value: e.y, onpointerdown: () => cambio(), oninput: ev => { e.y = +ev.target.value; tocar(); } })),
      campo("Color", colores(e.color, c => updE("color", c, true))),
      campo("Palabra que se está diciendo", colores(e.resalta, c => updE("resalta", c, true)), h("button", { class: "chip mini", onclick: () => updE("resalta", "", true) }, "Sin resaltar")),
      campo("Estilo", opciones([["borde", "Contorno"], ["caja", "Caja"], ["sombra", "Sombra"], ["nada", "Limpio"]], e.estilo, v => updE("estilo", v, true))),
      e.estilo === "borde" || e.estilo === "caja" ? campo(e.estilo === "caja" ? "Color de la caja" : "Color del contorno", colores(e.fondo, c => updE("fondo", c, true))) : null,
      campo("Animación", opciones([["pop", "Pop"], ["fade", "Aparecer"], ["nada", "Ninguna"]], e.anim, v => updE("anim", v, true))),
      campo("Palabras por subtítulo", opciones([[1, "1"], [2, "2"], [3, "3"], [4, "4"], [6, "6"], [10, "Frase"]], e.palabras, v => {
        cambio(); e.palabras = v; R.subs.items = armarBloques(R.subs.items.flatMap(it => it.w && it.w.length ? it.w : (repartir(it), it.w)), v); tocar(); panel();
      })),
      h("div", { class: "fila entre" }, h("h2", { class: "sub-tit" }, "Texto (toca para corregir)"),
        h("button", { class: "chip mini peligro", onclick: () => { if (confirm("¿Borrar todos los subtítulos?")) { cambio(); R.subs.items = []; tocar(); panel(); } } }, "Borrar todos")),
      h("ul", { class: "lista-subs" }, R.subs.items.map(it => h("li", { class: ui.selSub === it.id ? "activa" : "" },
        h("button", { class: "chip-t", onclick: () => { vid.pause(); ir(it.a + 0.01); ui.selSub = it.id; } }, fmt(it.a)),
        h("input", { value: it.txt, onfocus: () => { vid.pause(); ir(it.a + 0.01); cambio(); }, oninput: ev => { it.txt = ev.target.value; repartir(it); tocar(); } }),
        h("button", { class: "chip mini peligro", title: "Borrar", onclick: () => { cambio(); R.subs.items = R.subs.items.filter(x => x !== it); tocar(); panel(); } }, "✕"))))) :
      h("p", { class: "vacio" }, "Aún no hay subtítulos."));
}
function leerSrt(txt) {
  const ts = s => { const m = s.trim().replace(",", ".").split(":").map(Number); return m.length === 3 ? m[0] * 3600 + m[1] * 60 + m[2] : m[0] * 60 + m[1]; };
  const out = [];
  for (const bl of txt.replace(/\r/g, "").split(/\n\n+/)) {
    const ls = bl.split("\n"), i = ls.findIndex(l => l.includes("-->")); if (i < 0) continue;
    const [a, b] = ls[i].split("-->").map(x => ts(x.split(" ").filter(Boolean)[0] || x));
    const it = { id: uid(), a, b, txt: ls.slice(i + 1).join(" ").replace(/<[^>]+>/g, "").trim() }; repartir(it); if (it.txt) out.push(it);
  }
  return out;
}
function hacerSrt() {
  const f = t => { const hh = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60; return `${String(hh).padStart(2, "0")}:${String(m).padStart(2, "0")}:${s.toFixed(3).padStart(6, "0").replace(".", ",")}`; };
  const its = R.subs.items.filter(it => !enCorte(it.a + 0.01));
  return its.map((it, i) => `${i + 1}\n${f(salida(it.a))} --> ${f(salida(it.b))}\n${it.txt}\n`).join("\n");
}

// --- cortes y ritmo ---
function pCortes() {
  const quitado = R.cortes.reduce((s, c) => s + c.b - c.a, 0);
  ui.umbral = ui.umbral == null ? sugerirUmbral() : ui.umbral;
  ui.minSil = ui.minSil || 0.45; ui.margen = ui.margen == null ? 0.1 : ui.margen;
  const sil = ui.audio ? buscarSilencios(ui.umbral, ui.minSil, ui.margen) : [];
  const muletillas = R.subs.items.flatMap(it => (it.w || []).filter(w => MULETILLAS.test(w.t)));
  const sel = ui.inn != null && ui.out != null ? { a: Math.min(ui.inn, ui.out), b: Math.max(ui.inn, ui.out) } : null;
  return h("div", {},
    h("div", { class: "caja-auto" },
      h("b", {}, "Marcar un tramo"),
      h("p", { class: "ayuda" }, "Lleva el video al inicio y toca «Inicio», luego al final y toca «Fin». Atajos en ordenador: I y O."),
      h("div", { class: "fila" },
        h("button", { class: "chip amarillo", onclick: () => { ui.inn = vid.currentTime; if (ui.out != null && ui.out <= ui.inn) ui.out = null; panel(); } }, "Inicio " + (ui.inn != null ? fmt(ui.inn) : "")),
        h("button", { class: "chip amarillo", onclick: () => { if (ui.inn == null) ui.inn = 0; ui.out = vid.currentTime; panel(); } }, "Fin " + (ui.out != null ? fmt(ui.out) : "")),
        ui.inn != null ? h("button", { class: "chip mini", onclick: () => { ui.inn = ui.out = null; panel(); } }, "Quitar marca") : null),
      sel ? h("div", { class: "fila" },
        h("button", { class: "btn", onclick: () => { cambio(); R.cortes.push(sel); normCortes(); ui.inn = ui.out = null; tocar(); panel(); aviso("Tramo quitado (" + (sel.b - sel.a).toFixed(1) + " s)"); } }, "✂️ Quitar este tramo"),
        h("button", { class: "btn btn-sec", onclick: () => { cambio(); R.zooms.push({ id: uid(), a: sel.a, b: sel.b, s: 1.2, suave: true }); ui.inn = ui.out = null; tocar(); panel(); } }, "🔍 Zoom aquí"),
        h("button", { class: "btn btn-sec", onclick: () => { ir(sel.a); nuevoTexto({ dur: sel.b - sel.a }); ui.inn = ui.out = null; } }, "Aa Texto aquí")) : null,
      h("div", { class: "fila" },
        h("button", { class: "chip", onclick: () => { cambio(); R.cortes.push({ a: 0, b: vid.currentTime }); normCortes(); tocar(); panel(); } }, "Quitar todo lo de antes"),
        h("button", { class: "chip", onclick: () => { cambio(); R.cortes.push({ a: vid.currentTime, b: P.dur }); normCortes(); tocar(); panel(); } }, "Quitar todo lo de después"))),
    h("div", { class: "caja-auto" },
      h("b", {}, "Quitar silencios automáticamente"),
      ui.audio ? h("div", {},
        campo(`Qué cuenta como silencio: ${ui.umbral} dB`, h("input", { type: "range", min: -65, max: -15, step: 1, value: ui.umbral, onchange: e => { ui.umbral = +e.target.value; panel(); } }),
          h("small", {}, "Más a la derecha corta más. Si te corta palabras, muévelo a la izquierda.")),
        campo(`Pausas más largas de ${ui.minSil.toFixed(2)} s`, h("input", { type: "range", min: 0.2, max: 1.5, step: 0.05, value: ui.minSil, onchange: e => { ui.minSil = +e.target.value; panel(); } })),
        campo(`Respiro que dejo: ${ui.margen.toFixed(2)} s`, h("input", { type: "range", min: 0, max: 0.3, step: 0.02, value: ui.margen, onchange: e => { ui.margen = +e.target.value; panel(); } })),
        h("div", { class: "fila" },
          h("button", { class: "btn", disabled: !sil.length, onclick: () => { cambio(); R.cortes.push(...sil); normCortes(); tocar(); panel(); aviso(`Quité ${sil.length} silencios`); } },
            sil.length ? `Quitar ${sil.length} silencios (${sil.reduce((s, x) => s + x.b - x.a, 0).toFixed(1)} s)` : "No encontré silencios"))) :
        h("p", { class: "ayuda" }, ui.sinAudio ? "No pude leer el audio de este video." : "Leyendo el audio…")),
    muletillas.length ? h("div", { class: "caja-auto" },
      h("b", {}, "Muletillas (eh, em, mmm)"),
      h("p", { class: "ayuda" }, `Encontré ${muletillas.length} en los subtítulos.`),
      h("button", { class: "btn", onclick: () => { cambio(); R.cortes.push(...muletillas.map(w => ({ a: w.a, b: w.b }))); normCortes(); R.subs.items.forEach(it => { it.w = (it.w || []).filter(w => !MULETILLAS.test(w.t)); it.txt = it.w.map(w => w.t).join(" "); }); R.subs.items = R.subs.items.filter(it => it.txt); tocar(); panel(); } }, "Quitarlas")) : null,
    campo("Velocidad", opciones([[1, "1×"], [1.1, "1,1×"], [1.2, "1,2×"], [1.25, "1,25×"], [1.5, "1,5×"]], R.vel, v => { cambio(); R.vel = v; vid.playbackRate = v; tocar(); panel(); })),
    h("div", { class: "fila entre" }, h("h2", { class: "sub-tit" }, "Tramos quitados"), h("small", {}, `${fmt(P.dur, 0)} → ${fmt(durSalida(), 0)} (−${quitado.toFixed(1)} s)`)),
    R.cortes.length ? h("ul", { class: "lista-tx" }, R.cortes.map(c => h("li", {},
      h("button", { class: "chip-t", onclick: () => { ui.original = true; vid.pause(); ir(Math.max(0, c.a - 0.8)); render(); } }, fmt(c.a) + " – " + fmt(c.b)),
      h("span", {}, (c.b - c.a).toFixed(1) + " s"),
      h("button", { class: "chip mini", onclick: () => { cambio(); R.cortes = R.cortes.filter(x => x !== c); tocar(); panel(); } }, "Recuperar")))) : h("p", { class: "vacio" }, "Nada quitado todavía."),
    R.cortes.length ? h("button", { class: "chip mini peligro", onclick: () => { cambio(); R.cortes = []; tocar(); panel(); } }, "Recuperar todo") : null,
    R.zooms.length ? h("div", {}, h("h2", { class: "sub-tit" }, "Zooms"), h("ul", { class: "lista-tx" }, R.zooms.map(z => h("li", {},
      h("button", { class: "chip-t", onclick: () => ir(z.a) }, fmt(z.a) + " – " + fmt(z.b)),
      h("input", { type: "range", min: 1.05, max: 1.6, step: 0.05, value: z.s, title: "Intensidad", oninput: e => { z.s = +e.target.value; tocar(); } }),
      h("label", { class: "check" }, h("input", { type: "checkbox", checked: z.suave, onchange: e => { z.suave = e.target.checked; tocar(); } }), "Suave"),
      h("button", { class: "chip mini peligro", onclick: () => { cambio(); R.zooms = R.zooms.filter(x => x !== z); tocar(); panel(); } }, "✕"))))) : null);
}

// --- formato, música y exportar ---
function pExportar() {
  const music = h("input", { type: "file", accept: "audio/*", hidden: true, onchange: async e => {
    const f = e.target.files[0]; if (!f) return;
    const key = "m_" + uid();
    try { await idb.put(key, f); } catch { aviso("No pude guardar la canción"); return; }
    cambio(); R.musica = { key, nombre: f.name.replace(/\.[^.]+$/, ""), vol: 0.25, desde: 0 }; tocar(); await cargarMusica(); panel();
  } });
  const ex = ui.exportando, res = ui.resultado;
  return h("div", {},
    campo("Formato", opciones([["9:16", "9:16 Reel/TikTok"], ["4:5", "4:5 Feed"], ["1:1", "1:1"], ["16:9", "16:9 YouTube"], ["original", "Original"]], R.formato, v => { cambio(); R.formato = v; tocar(); prepararLienzo(); panel(); })),
    campo("Encuadre", opciones([["llenar", "Llenar pantalla"], ["ajustar", "Ver completo (fondo difuminado)"]], R.encuadre, v => { cambio(); R.encuadre = v; tocar(); panel(); })),
    R.encuadre === "llenar" ? campo("Mover el encuadre", h("div", { class: "fila" },
      h("label", { class: "check" }, "↔", h("input", { type: "range", min: 0, max: 1, step: 0.01, value: R.panX, oninput: e => { R.panX = +e.target.value; tocar(); } })),
      h("label", { class: "check" }, "↕", h("input", { type: "range", min: 0, max: 1, step: 0.01, value: R.panY, oninput: e => { R.panY = +e.target.value; tocar(); } })))) : null,
    campo("Volumen de tu voz", h("input", { type: "range", min: 0, max: 2, step: 0.05, value: R.volVideo, oninput: e => { R.volVideo = +e.target.value; volumenes(); tocar(); } })),
    campo("Música de fondo",
      R.musica ? h("div", {},
        h("div", { class: "fila" }, h("b", {}, "♪ " + R.musica.nombre), h("button", { class: "chip mini peligro", onclick: () => { cambio(); idb.del(R.musica.key).catch(() => {}); R.musica = null; mus.pause(); mus.removeAttribute("src"); tocar(); panel(); } }, "Quitar")),
        h("label", { class: "check" }, "Volumen", h("input", { type: "range", min: 0, max: 1, step: 0.02, value: R.musica.vol, oninput: e => { R.musica.vol = +e.target.value; volumenes(); tocar(); } })),
        h("label", { class: "check" }, "Empieza la canción en el segundo", h("input", { type: "number", min: 0, step: 1, value: R.musica.desde, style: "width:5em", onchange: e => { R.musica.desde = Math.max(0, +e.target.value || 0); tocar(); } }))) :
        h("label", { class: "btn btn-sec" }, music, "＋ Añadir canción"),
      h("small", {}, "Usa música libre de derechos; en Instagram/TikTok puedes poner la música de la app después.")),
    campo("Calidad", opciones([[1080, "Alta (1080p)"], [720, "Ligera (720p)"]], R.calidad, v => { cambio(); R.calidad = v; tocar(); prepararLienzo(); panel(); })),
    h("div", { class: "caja-auto" },
      h("b", {}, "Exportar video"),
      h("p", { class: "ayuda" }, `Duración final: ${fmt(durSalida(), 0)}. Se graba mientras se reproduce, así que tarda lo mismo que el video. Deja esta pantalla abierta y sin bloquear el teléfono.`),
      ex ? h("div", { class: "progreso" }, h("span", { id: "exp-txt" }, "Exportando…"), h("progress", { id: "exp-bar", max: 1, value: 0 }), h("button", { class: "btn btn-peligro", onclick: () => { ex.cancelar = true; } }, "Cancelar")) :
        h("button", { class: "btn grande", onclick: exportar }, "Exportar MP4"),
      res ? h("div", { class: "resultado" },
        h("video", { src: res.url, controls: true, playsInline: true }),
        h("div", { class: "fila" },
          navigator.canShare ? h("button", { class: "btn", onclick: () => compartir(res) }, esIOS ? "Guardar en Fotos / Compartir" : "Compartir") : null,
          h("button", { class: "btn btn-sec", onclick: () => descargar(res.blob, res.nombre) }, "Descargar"))) : null),
    h("div", { class: "fila" },
      h("button", { class: "chip", onclick: () => descargar(new Blob([textoNotas()], { type: "text/plain" }), P.nombre + "-notas.txt") }, "Descargar notas"),
      R.subs.items.length ? h("button", { class: "chip", onclick: () => descargar(new Blob([hacerSrt()], { type: "text/plain" }), P.nombre + ".srt") }, "Descargar subtítulos .srt") : null));
}
function descargar(blob, nombre) {
  const a = h("a", { href: URL.createObjectURL(blob), download: nombre }); document.body.append(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
}
async function compartir(res) {
  const f = new File([res.blob], res.nombre, { type: res.blob.type });
  if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], title: P.nombre }); } catch {} }
  else descargar(res.blob, res.nombre);
}
async function exportar() {
  if (ui.exportando) return;
  if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) return aviso("Este navegador no puede exportar video. Usa Safari o Chrome actualizados.");
  const tipo = ['video/mp4;codecs="avc1.640028,mp4a.40.2"', "video/mp4;codecs=avc1,mp4a.40.2", "video/mp4", 'video/webm;codecs="vp9,opus"', "video/webm"].find(t => MediaRecorder.isTypeSupported(t)) || "";
  const { W, H } = tamSalida();
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const cx = cv.getContext("2d");
  await audio().catch(() => {});
  if (ui.resultado) { URL.revokeObjectURL(ui.resultado.url); ui.resultado = null; }
  const ex = ui.exportando = { cancelar: false };
  panel();
  vid.pause(); mus.pause(); gAlt.gain.value = 0; vid.playbackRate = R.vel;
  const tr = tramos(), total = tr.reduce((s, x) => s + x.b - x.a, 0);
  const pista = cv.captureStream(30);
  const rec = new MediaRecorder(new MediaStream([...pista.getVideoTracks(), ...destExp.stream.getAudioTracks()]),
    { ...(tipo ? { mimeType: tipo } : {}), videoBitsPerSecond: W * H > 1.5e6 ? 12e6 : 6e6, audioBitsPerSecond: 160000 });
  const partes = []; rec.ondataavailable = e => { if (e.data && e.data.size) partes.push(e.data); };
  const fin = new Promise(ok => { rec.onstop = ok; });
  const barra = () => $("#exp-bar"), txt = () => $("#exp-txt");
  let hecho = 0;
  const wakeLock = navigator.wakeLock ? await navigator.wakeLock.request("screen").catch(() => null) : null;
  try {
    for (let i = 0; i < tr.length && !ex.cancelar; i++) {
      const s = tr[i];
      await buscar(s.a);
      dibujar(cx, W, H, vid.currentTime, false);
      if (i === 0) rec.start(1000); else rec.resume();
      if (R.musica && mus.src) { mus.currentTime = R.musica.desde + salida(s.a); mus.play().catch(() => {}); }
      await vid.play();
      await new Promise(ok => {
        const paso = () => {
          if (ex.cancelar || vid.currentTime >= s.b - 0.02 || vid.ended || vid.paused) { vid.pause(); return ok(); }
          dibujar(cx, W, H, vid.currentTime, false);
          const p = (hecho + vid.currentTime - s.a) / total;
          if (barra()) barra().value = p; if (txt()) txt().textContent = `Exportando… ${Math.round(p * 100)} %`;
          requestAnimationFrame(paso);
        };
        requestAnimationFrame(paso);
      });
      rec.pause(); mus.pause(); hecho += s.b - s.a;
    }
    rec.stop(); await fin;
  } catch (e) { try { rec.stop(); } catch {} aviso("Algo falló al exportar: " + (e.message || e)); }
  if (wakeLock) wakeLock.release().catch(() => {});
  gAlt.gain.value = 1; pista.getTracks().forEach(t => t.stop());
  ui.exportando = null;
  if (!ex.cancelar && partes.length) {
    const mime = (tipo.split(";")[0] || partes[0].type || "video/webm"), ext = mime.includes("mp4") ? "mp4" : "webm";
    const blob = new Blob(partes, { type: mime });
    ui.resultado = { blob, url: URL.createObjectURL(blob), nombre: `${P.nombre}-v${V.n}.${ext}` };
    aviso(ext === "mp4" ? "¡Listo! Tu video está exportado." : "Listo. Este navegador lo guarda en WebM; en Safari o Chrome reciente sale en MP4.", 5000);
  } else if (ex.cancelar) aviso("Exportación cancelada");
  panel(); sucio = true;
}
function textoNotas() {
  return `Notas de "${P.nombre}" (versión ${V.n})\n\n` + [...V.notas].sort((a, b) => a.t - b.t).map(n => `${fmt(n.t)}  [${n.hecha ? "x" : " "}] ${n.txt}`).join("\n");
}

// --- Claude ---
function pedidoClaude() {
  const pend = V.notas.filter(n => !n.hecha).sort((a, b) => a.t - b.t);
  const r = copia(R);
  r.subs.items = r.subs.items.map(it => ({ a: +it.a.toFixed(2), b: +it.b.toFixed(2), txt: it.txt }));
  if (r.musica) r.musica = { ...r.musica, key: "(no tocar)" };
  return `Eres mi editora de video. Edito mis Reels en mi app "Editor de Reels", que guarda la edición como una receta JSON. Aplica mis notas cambiando la receta y devuélvela completa.

VIDEO: "${P.nombre}", dura ${P.dur.toFixed(2)} s, ${P.vw}x${P.vh}. Versión actual: ${V.n}.

MIS NOTAS (segundo del video original → lo que quiero):
${pend.length ? pend.map(n => `- ${fmt(n.t)} (${n.t.toFixed(2)} s) [${n.tipo}]: ${n.txt}`).join("\n") : "- (sin notas: mejora el ritmo, el gancho y los textos con tu criterio)"}

LO QUE DIGO (subtítulos con tiempos):
${R.subs.items.length ? R.subs.items.map(it => `${it.a.toFixed(2)}-${it.b.toFixed(2)}: ${it.txt}`).join("\n") : "(no hay transcripción)"}

CÓMO FUNCIONA LA RECETA (todos los tiempos en segundos del video ORIGINAL):
- cortes: [{a,b}] tramos que se quitan.
- vel: velocidad (1, 1.1, 1.25…). formato: "9:16" | "4:5" | "1:1" | "16:9" | "original". encuadre: "llenar" | "ajustar". panX/panY 0-1.
- zooms: [{id,a,b,s (1.05-1.6),suave (bool)}].
- textos: [{id,txt,a,b,x,y (0-1, centro),font,peso,size (fracción del lado corto, 0.03-0.2),color,estilo ("caja"|"borde"|"sombra"|"nada"),fondo,anim ("pop"|"fade"|"sube"|"maquina"|"nada"),mayus,ancho (0.3-0.96)}].
- Fuentes disponibles: ${FUENTES.map(f => f[0] + " (" + f[1].join("/") + ")").join(", ")}${S.fuentes.length ? ", " + S.fuentes.map(f => f.n).join(", ") : ""}.
- subs: {items:[{a,b,txt}], estilo:{font,peso,size,color,resalta,estilo,fondo,y,mayus,palabras,anim}}. Puedes corregir textos de subtítulos.
- volVideo 0-2. musica: déjala igual.
- Mi paleta: amarillo #FFE98A, rosa #FF8FB8, marino #14213D, vino #7B1E3A, crema #FFFEF7.

RECETA ACTUAL:
${JSON.stringify(r)}

Responde con: 1) una lista corta de lo que cambiaste, en español, y 2) la receta nueva COMPLETA en un solo bloque \`\`\`json. Si una nota no se puede hacer con la receta (por ejemplo, grabar otra toma o corrección de color), dímelo en la lista.`;
}
function leerRespuesta(txt) {
  const bloques = [...txt.matchAll(/```(?:json)?\s*([\s\S]*?)```/g)].map(m => m[1]);
  const cand = bloques.length ? bloques : [txt.slice(txt.indexOf("{"), txt.lastIndexOf("}") + 1)];
  for (const c of cand.reverse()) {
    try {
      const o = JSON.parse(c.trim()); const r = o.receta || o;
      if (typeof r !== "object" || !(r.cortes || r.textos || r.subs)) continue;
      const base = copia(R), n = { ...base, ...r };
      n.musica = base.musica;
      n.cortes = (n.cortes || []).filter(x => isFinite(x.a) && isFinite(x.b)).map(x => ({ a: +x.a, b: +x.b }));
      n.textos = (n.textos || []).map(t => ({ ...{ x: 0.5, y: 0.2, font: "Anton", peso: 400, size: 0.09, color: "#FFFFFF", estilo: "caja", fondo: "#14213D", anim: "pop", mayus: false, ancho: 0.86 }, ...t, id: t.id || uid(), txt: String(t.txt || "") }));
      n.zooms = (n.zooms || []).map(z => ({ suave: false, s: 1.15, ...z, id: z.id || uid() }));
      n.subs = { estilo: { ...base.subs.estilo, ...((r.subs || {}).estilo || {}) }, items: ((r.subs || {}).items || base.subs.items).map(it => { const x = { id: it.id || uid(), a: +it.a, b: +it.b, txt: String(it.txt || "") }; const viejo = base.subs.items.find(q => Math.abs(q.a - x.a) < 0.01 && q.txt === x.txt); x.w = viejo ? viejo.w : null; if (!x.w) repartir(x); return x; }) };
      return n;
    } catch {}
  }
  return null;
}
function pClaude() {
  const pend = V.notas.filter(n => !n.hecha).length;
  const ta = h("textarea", { rows: 6, placeholder: "Pega aquí la respuesta completa de Claude" });
  return h("div", {},
    h("p", { class: "ayuda" }, "Para las notas que piden criterio. Tu video no se sube a ningún lado: Claude recibe tus notas, lo que dices y la receta de la edición, y te devuelve la receta corregida."),
    h("ol", { class: "pasos" },
      h("li", {}, h("b", {}, "Copia el pedido. "), pend ? `Lleva tus ${pend} nota${pend > 1 ? "s" : ""} pendiente${pend > 1 ? "s" : ""}.` : "No tienes notas pendientes: Claude mejorará ritmo y textos con su criterio.",
        R.subs.items.length ? "" : " Consejo: genera antes los subtítulos para que Claude sepa qué dices.",
        h("div", { class: "fila" },
          h("button", { class: "btn", onclick: async () => { const t = pedidoClaude(); try { await navigator.clipboard.writeText(t); aviso("Pedido copiado"); } catch { descargar(new Blob([t], { type: "text/plain" }), "pedido-claude.txt"); } } }, "Copiar pedido"),
          h("a", { class: "btn btn-sec", href: "https://claude.ai/new", target: "_blank", rel: "noopener" }, "Abrir Claude"))),
      h("li", {}, h("b", {}, "Pégalo en Claude "), "y espera su respuesta."),
      h("li", {}, h("b", {}, "Copia toda la respuesta y pégala aquí."), ta,
        h("button", { class: "btn", onclick: () => {
          const n = leerRespuesta(ta.value);
          if (!n) return aviso("No encontré la receta en ese texto. Copia la respuesta completa, con el bloque de código.", 5000);
          nuevaVersion(n, "Cambios de Claude", true); aviso("Versión " + V.n + " creada con los cambios de Claude. Revísala y deja notas nuevas si hace falta.", 5000);
        } }, "Aplicar como versión nueva"))),
    h("p", { class: "ayuda" }, "Si no te gusta, vuelve a la versión anterior desde el selector de versiones de arriba."));
}

// ---------- teclado ----------
document.addEventListener("keydown", e => {
  if (!P) return;
  const tag = (e.target.tagName || "").toLowerCase();
  if (tag === "textarea" || tag === "input" || e.target.isContentEditable) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); return deshacer(); }
  const k = e.key;
  if (k === " " || k === "k") { e.preventDefault(); playPausa(); }
  else if (k === "ArrowLeft") { e.preventDefault(); mover(e.shiftKey ? -0.1 : -1); }
  else if (k === "ArrowRight") { e.preventDefault(); mover(e.shiftKey ? 0.1 : 1); }
  else if (k === ",") mover(-1 / 30);
  else if (k === ".") mover(1 / 30);
  else if (k === "n") { e.preventDefault(); ui.tab = "notas"; panel(); $("#nota-txt").focus(); }
  else if (k === "i") { ui.inn = vid.currentTime; if (ui.out != null && ui.out <= ui.inn) ui.out = null; ui.tab = "cortes"; panel(); }
  else if (k === "o") { if (ui.inn == null) ui.inn = 0; ui.out = vid.currentTime; ui.tab = "cortes"; panel(); }
  else if ((k === "Delete" || k === "Backspace") && ui.sel) { cambio(); R.textos = R.textos.filter(t => t.id !== ui.sel); ui.sel = null; tocar(); panel(); }
});
window.addEventListener("resize", () => { medirVisor(); sucio = true; });

// ---------- arranque ----------
(async function () {
  for (const f of S.fuentes) { try { const b = await idb.get(f.key); if (b) { const ff = new FontFace(f.n, await b.arrayBuffer()); await ff.load(); document.fonts.add(ff); } } catch {} }
  render(); requestAnimationFrame(bucle);
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("../sw.js").catch(() => {});
})();
window.__ed = { get P() { return P; }, get R() { return R; }, ui, leerRespuesta, pedidoClaude, armarBloques, buscarSilencios, hacerSrt, tramos, durSalida };

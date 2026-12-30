// Monitor en vivo: el iPhone transmite su cámara al iPad o PC por WebRTC (directo entre equipos).
// Supabase Realtime solo presenta a los equipos; lo que pasa por ahí va cifrado con el código.
(() => {
"use strict";
const $ = id => document.getElementById(id);
const LS = {get: k => localStorage.getItem("monitor:" + k), set: (k, v) => localStorage.setItem("monitor:" + k, v), del: k => localStorage.removeItem("monitor:" + k)};
const LETRAS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // sin I, L, O, 0, 1
const ICE = [{urls: ["stun:stun.l.google.com:19302", "stun:stun.cloudflare.com:3478"]}];
const video = $("video");
let rol = null, codigo = "", corriendo = false, turno = 0;

const limpio = s => [...(s || "").toUpperCase()].filter(c => LETRAS.includes(c)).join("");
const bonito = c => c.slice(0, 4) + "-" + c.slice(4);
function codigoNuevo() {
  let s = "";
  while (s.length < 8) { const b = crypto.getRandomValues(new Uint8Array(1))[0]; if (b < 248) s += LETRAS[b % 31]; }
  return s;
}
const azar = () => crypto.randomUUID();
const mmss = s => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
let tAviso;
function aviso(t) { $("aviso").textContent = t; $("aviso").hidden = false; clearTimeout(tAviso); tAviso = setTimeout(() => $("aviso").hidden = true, 5000); }
function el(tag, props = {}, ...hijos) { const e = Object.assign(document.createElement(tag), props); e.append(...hijos); return e; }
const boton = (texto, clase, onclick) => el("button", {type: "button", className: "btn " + clase, textContent: texto, onclick});

// ---------- Presentación entre equipos (cifrada) ----------
const b64 = u => { let s = ""; for (const b of u) s += String.fromCharCode(b); return btoa(s); };
const deB64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function claves(cod) {
  const te = new TextEncoder();
  const base = await crypto.subtle.importKey("raw", te.encode(cod), "PBKDF2", false, ["deriveBits"]);
  const bits = new Uint8Array(await crypto.subtle.deriveBits({name: "PBKDF2", hash: "SHA-256", salt: te.encode("monitor-en-vivo-1"), iterations: 200000}, base, 384));
  return {tema: "monitor-" + [...bits.slice(0, 16)].map(b => b.toString(16).padStart(2, "0")).join(""),
    llave: await crypto.subtle.importKey("raw", bits.slice(16), "AES-GCM", false, ["encrypt", "decrypt"])};
}
async function abrirCanal(cod, alMensaje, alEstado) {
  const {tema, llave} = await claves(cod);
  const cfg = window.HUB_CONFIG;
  const cli = supabase.createClient(cfg.supabaseUrl, cfg.supabaseKey, {auth: {persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: "monitor-auth"}});
  let ch = null, cerrado = false, listo = false, reintento;
  function unir() {
    if (cerrado) return;
    clearTimeout(reintento);
    const viejo = ch; ch = null; listo = false;
    if (viejo) cli.removeChannel(viejo);
    const este = ch = cli.channel(tema, {config: {broadcast: {self: false, ack: false}}});
    este.on("broadcast", {event: "m"}, async ({payload}) => {
      try {
        const plano = await crypto.subtle.decrypt({name: "AES-GCM", iv: deB64(payload.i)}, llave, deB64(payload.d));
        if (!cerrado) alMensaje(JSON.parse(new TextDecoder().decode(plano)));
      } catch { /* no es nuestro */ }
    }).subscribe(e => {
      if (cerrado || ch !== este) return;
      listo = e === "SUBSCRIBED";
      alEstado(listo);
      if (!listo) { clearTimeout(reintento); reintento = setTimeout(unir, 3000); }
    });
  }
  unir();
  return {
    async enviar(m) {
      if (!listo || cerrado) return;
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const d = new Uint8Array(await crypto.subtle.encrypt({name: "AES-GCM", iv}, llave, new TextEncoder().encode(JSON.stringify(m))));
      if (listo && ch) await ch.send({type: "broadcast", event: "m", payload: {i: b64(iv), d: b64(d)}});
    },
    revisar() { if (!listo) unir(); },
    cerrar() { cerrado = true; clearTimeout(reintento); if (ch) cli.removeChannel(ch); cli.realtime.disconnect(); }
  };
}
// Espera a tener las rutas de red para mandar todo en un solo mensaje.
const rutasListas = pc => pc.iceGatheringState === "complete" ? Promise.resolve() : new Promise(ok => {
  const t = setTimeout(ok, 1500);
  pc.addEventListener("icegatheringstatechange", () => { if (pc.iceGatheringState === "complete") { clearTimeout(t); ok(); } });
});

// ---------- Pantalla siempre encendida ----------
let candado = null;
async function despierta() {
  if (!corriendo || document.hidden || (candado && !candado.released)) return;
  try { const c = await navigator.wakeLock.request("screen"); if (corriendo) candado = c; else c.release(); } catch { /* sin soporte o batería baja */ }
}
function dormir() { candado?.release().catch(() => {}); candado = null; }

// ---------- Escena ----------
function estado(t, vivo) { $("estado").textContent = t; $("estado").classList.toggle("vivo", !!vivo); }
const mensaje = t => { if ($("mensaje").textContent !== t) $("mensaje").textContent = t; };
function acomodar() {
  const w = video.videoWidth || 9, h = video.videoHeight || 16, e = Math.min(innerWidth / w, innerHeight / h);
  $("marco").style.width = w * e + "px"; $("marco").style.height = h * e + "px";
}
video.addEventListener("resize", acomodar); video.addEventListener("loadedmetadata", acomodar); addEventListener("resize", acomodar);
const GUIAS = ["centro", "tercios", "nada"], NOMBRE_GUIA = {centro: "Guía: centro", tercios: "Guía: tercios", nada: "Sin guía"};
function pintarGuias() {
  const g = LS.get("guia") || "centro";
  const l = (x1, y1, x2, y2, c = "") => `<line class="${c}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
  $("guias").innerHTML = g === "centro" ? l(50, 0, 50, 100) + l(0, 33.3, 100, 33.3, "fina")
    : g === "tercios" ? l(33.3, 0, 33.3, 100, "fina") + l(66.7, 0, 66.7, 100, "fina") + l(0, 33.3, 100, 33.3, "fina") + l(0, 66.7, 100, 66.7, "fina") : "";
}
function botonGuia() {
  const b = boton(NOMBRE_GUIA[LS.get("guia") || "centro"], "", () => {
    const s = GUIAS[(GUIAS.indexOf(LS.get("guia") || "centro") + 1) % 3];
    LS.set("guia", s); b.textContent = NOMBRE_GUIA[s]; pintarGuias();
  });
  return b;
}
function pintarGrabacion(rec, seg, cuenta) {
  document.body.classList.toggle("grabando", !!rec);
  $("reloj").hidden = !rec; $("reloj").textContent = "Grabando " + mmss(seg || 0);
  $("cuenta").textContent = cuenta || "";
  const b = $("btnRec"); if (b) b.textContent = rec ? "Parar" : cuenta ? "Cancelar" : "Grabar";
}
function abrirEscena() {
  $("inicio").hidden = true; $("escena").hidden = false; mensaje(""); pintarGrabacion(false); pintarGuias(); acomodar(); despierta();
}

// ---------- Videos guardados en el iPhone (por partes, para no perder nada) ----------
let dbp;
const bd = () => dbp ||= new Promise((ok, mal) => {
  const r = indexedDB.open("monitor-videos", 1);
  r.onupgradeneeded = () => { r.result.createObjectStore("videos", {keyPath: "id"}); r.result.createObjectStore("partes", {keyPath: ["v", "n"]}); };
  r.onsuccess = () => ok(r.result); r.onerror = () => { dbp = null; mal(r.error); };
});
async function tx(tiendas, modo, f) {
  const d = await bd();
  return new Promise((ok, mal) => { const t = d.transaction(tiendas, modo); const r = f(t); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => mal(t.error); });
}
const rango = v => IDBKeyRange.bound([v, 0], [v, Infinity]);
const listaVideos = () => tx(["videos"], "readonly", t => t.objectStore("videos").getAll());
const borrarVideo = id => tx(["videos", "partes"], "readwrite", t => { t.objectStore("videos").delete(id); t.objectStore("partes").delete(rango(id)); });
async function archivo(v) {
  const p = await tx(["partes"], "readonly", t => t.objectStore("partes").getAll(rango(v.id)));
  const tipo = v.tipo.split(";")[0];
  const f = new Date(v.fecha), n = x => String(x).padStart(2, "0");
  return new File(p.map(x => x.datos), `video-${f.getFullYear()}-${n(f.getMonth() + 1)}-${n(f.getDate())}-${n(f.getHours())}${n(f.getMinutes())}${n(f.getSeconds())}.${tipo.includes("mp4") ? "mp4" : "webm"}`, {type: tipo});
}
async function pintarVideos(caja) {
  let vs = [];
  try { vs = (await listaVideos()).filter(v => v.id !== grab?.v.id); } catch { /* sin almacenamiento */ }
  if (!vs.length || !caja.isConnected) return caja.replaceChildren();
  const filas = vs.reverse().map(v => {
    const cuando = new Date(v.fecha).toLocaleString("es", {day: "numeric", month: "short", hour: "numeric", minute: "2-digit"});
    let listoF = null;
    const bG = boton("Preparar", "si", async () => {
      // iOS solo abre "Compartir" justo después de un toque, por eso primero se prepara el archivo.
      if (!listoF) { bG.disabled = true; try { listoF = await archivo(v); bG.textContent = "Guardar"; } catch { aviso("No pude abrir ese video."); } bG.disabled = false; return; }
      if (navigator.canShare?.({files: [listoF]})) { try { await navigator.share({files: [listoF]}); } catch (e) { if (e.name !== "AbortError") aviso("No se pudo guardar. Inténtalo otra vez."); } }
      else { const u = URL.createObjectURL(listoF); el("a", {href: u, download: listoF.name}).click(); setTimeout(() => URL.revokeObjectURL(u), 60000); }
    });
    if (vs.length <= 3) bG.click();
    let seguro = false;
    const bB = boton("Borrar", "", async () => {
      if (!seguro) { seguro = true; bB.textContent = "¿Seguro?"; setTimeout(() => { seguro = false; bB.textContent = "Borrar"; }, 4000); return; }
      await borrarVideo(v.id); pintarVideos(caja);
    });
    return el("div", {className: "video-fila"}, el("span", {textContent: cuando + (v.seg ? " · " + mmss(v.seg) : "")}), bG, bB);
  });
  caja.replaceChildren(el("div", {className: "videos"}, el("h2", {textContent: "Tus videos"}),
    el("p", {className: "suave", textContent: "Toca Guardar y elige «Guardar video» para pasarlo a Fotos. Después bórralo de aquí para liberar espacio."}), ...filas));
}

// ---------- iPhone: cámara ----------
let sesion = "", prompter = false, ventana = false, // ventana: el PC pasa al iPad la pantalla duplicada del iPhone
   canal = null, flujo = null, visores = new Map(), pausada = false, grab = null, cuentaT = null, cuentaN = 0, latido, pidiendo = null;
const pistaV = () => flujo?.getVideoTracks()[0];
const camaraViva = () => pistaV()?.readyState === "live" && !pistaV().muted;
async function pedirCamara() {
  if (ventana) return navigator.mediaDevices.getDisplayMedia({video: {frameRate: {ideal: 30}}, audio: false});
  const k4 = LS.get("calidad") === "4k";
  const v = {facingMode: prompter ? "user" : LS.get("lente") || "environment", width: {ideal: k4 ? 3840 : 1920}, height: {ideal: k4 ? 2160 : 1080}, frameRate: {ideal: 30}};
  const a = {echoCancellation: false, noiseSuppression: false, autoGainControl: true};
  try { return await navigator.mediaDevices.getUserMedia({video: v, audio: a}); }
  catch (e) {
    const s = await navigator.mediaDevices.getUserMedia({video: v}); // sin micrófono al menos se puede ver
    aviso("Sin permiso de micrófono: los videos quedarán sin sonido."); return s;
  }
}
async function tomarCamara() {
  if (pidiendo) return pidiendo;
  const mio = turno;
  return pidiendo = (async () => {
    flujo?.getTracks().forEach(t => t.stop());
    const s = await pedirCamara();
    if (!corriendo || mio !== turno) { s.getTracks().forEach(t => t.stop()); return; }
    flujo = s;
    const v = pistaV(); v.contentHint = "motion";
    v.onmute = v.onunmute = difundir;
    v.onended = () => { if (corriendo && flujo === s) { if (ventana) return desconectar(); pararGrabacion(); difundir(); if (!document.hidden) recuperar(); } };
    video.srcObject = s; video.play().catch(() => {});
    for (const x of visores.values()) { await x.envio.replaceTrack(v).catch(() => {}); ajustarEnvio(x); }
    difundir();
  })().finally(() => pidiendo = null);
}
async function recuperar() {
  if (ventana || !corriendo || rol !== "camara") return;
  if (pistaV()?.readyState !== "live") { try { await tomarCamara(); } catch { mensaje("Otra app está usando la cámara. Ciérrala y vuelve aquí."); return; } }
  video.play().catch(() => {}); canal?.revisar(); canal?.enviar({t: "aqui", sesion}); difundir();
}
function ajustarEnvio(x) {
  const s = pistaV()?.getSettings() || {}, corto = Math.min(s.width || 1080, s.height || 1080);
  const p = x.envio.getParameters(); if (!p.encodings?.length) return;
  p.encodings[0].maxBitrate = 4e6; p.encodings[0].scaleResolutionDownBy = Math.max(1, corto / 720);
  p.degradationPreference = "maintain-framerate";
  x.envio.setParameters(p).catch(() => {});
}
const situacion = () => ({t: "estado", ventana, viva: camaraViva() && !pausada, rec: !!grab, seg: grab ? (performance.now() - grab.t0) / 1000 : 0, cuenta: cuentaN});
function difundir() {
  if (rol !== "camara" || !corriendo) return;
  const s = situacion(), n = [...visores.values()].filter(x => x.pc.connectionState === "connected").length;
  for (const x of visores.values()) if (x.dc.readyState === "open") x.dc.send(JSON.stringify(s));
  estado(!flujo ? (ventana ? "Elige la ventana…" : "Abriendo cámara…") : !camaraViva() ? "Imagen en pausa" : n ? (n === 1 ? "1 pantalla te está viendo" : n + " pantallas te están viendo") : prompter ? "Teleprompter" : ventana ? "Esperando tu iPad" : "Esperando tu iPad o PC", n && s.viva);
  if (camaraViva()) mensaje("");
  pintarGrabacion(s.rec, s.seg, s.cuenta);
}
function soltar(id) { const x = visores.get(id); if (x) { visores.delete(id); x.pc.close(); } }
async function atender(id, intento) {
  const ya = visores.get(id);
  if (ya && ya.intento === intento) return;
  soltar(id);
  if (!pistaV()) return;
  const pc = new RTCPeerConnection({iceServers: ICE});
  const tr = pc.addTransceiver(pistaV(), {direction: "sendonly", streams: [flujo]});
  const caps = RTCRtpSender.getCapabilities?.("video")?.codecs;
  if (caps && tr.setCodecPreferences) try { tr.setCodecPreferences([...caps].sort((a, b) => (b.mimeType === "video/H264") - (a.mimeType === "video/H264"))); } catch { /* orden normal */ }
  const x = {pc, intento, envio: tr.sender, dc: pc.createDataChannel("ordenes")};
  visores.set(id, x);
  x.dc.onopen = difundir;
  x.dc.onmessage = e => { try { const m = JSON.parse(e.data); if (m.t === "rec") alternarGrabacion(m.espera); } catch { /* nada */ } };
  pc.onconnectionstatechange = () => {
    if (pc.connectionState === "connected") ajustarEnvio(x);
    if (pc.connectionState === "failed" && visores.get(id) === x) soltar(id);
    difundir();
  };
  try {
    await pc.setLocalDescription(await pc.createOffer()); await rutasListas(pc);
    if (visores.get(id) === x) canal?.enviar({t: "oferta", para: id, intento, sesion, sdp: pc.localDescription.sdp});
  } catch { if (visores.get(id) === x) soltar(id); }
}
function oirCamara(m) {
  if (m.t === "hola") atender(m.de, m.intento);
  else if (m.t === "respuesta") { const x = visores.get(m.de); if (x?.intento === m.intento && x.pc.signalingState === "have-local-offer") x.pc.setRemoteDescription({type: "answer", sdp: m.sdp}).catch(() => soltar(m.de)); }
  else if (m.t === "chao") { soltar(m.de); difundir(); }
}

// ---------- iPhone: grabar ----------
const TIPOS = ["video/mp4;codecs=avc1.640033,mp4a.40.2", "video/mp4;codecs=avc1.640028,mp4a.40.2", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm"];
function alternarGrabacion(espera = 0) {
  if (grab) return pararGrabacion();
  if (cuentaN) { clearInterval(cuentaT); cuentaN = 0; return difundir(); }
  if (ventana) return;
  if (!camaraViva()) return aviso("La cámara está en pausa.");
  espera = Math.min(10, Math.max(0, Math.round(Number(espera)) || 0));
  if (!espera) return grabar();
  cuentaN = espera; difundir();
  cuentaT = setInterval(() => { cuentaN--; if (!cuentaN) { clearInterval(cuentaT); grabar(); } else difundir(); }, 1000);
}
// En iOS 26/27 la pista vertical puede grabarse acostada (WebKit 323550): si pasa, se graba lo que se dibuja.
function pistaParaGrabar() {
  const v = pistaV(), s = v.getSettings(), largo = Math.max(video.videoWidth, video.videoHeight), corto = Math.min(video.videoWidth, video.videoHeight);
  if (!largo || !(s.width > s.height)) return {pista: v, fin() {}};
  const m = el("canvas", {width: 16, height: 16}), c = m.getContext("2d");
  c.scale(16 / largo, 16 / largo); c.drawImage(video, 0, 0);
  const alfa = (x, y) => c.getImageData(x, y, 1, 1).data[3];
  if (!(alfa(0, 15) && !alfa(15, 0))) return {pista: v, fin() {}};
  const lienzo = el("canvas", {width: corto, height: largo}), g = lienzo.getContext("2d", {alpha: false});
  let sigue = true;
  const pinta = () => { if (!sigue) return; g.drawImage(video, 0, 0); video.requestVideoFrameCallback ? video.requestVideoFrameCallback(pinta) : requestAnimationFrame(pinta); };
  pinta();
  const pista = lienzo.captureStream(30).getVideoTracks()[0];
  return {pista, fin() { sigue = false; pista.stop(); }};
}
function grabar() {
  if (grab || !camaraViva()) return difundir();
  const fuente = pistaParaGrabar();
  try {
    const tipo = TIPOS.find(t => MediaRecorder.isTypeSupported(t));
    const mr = new MediaRecorder(new MediaStream([fuente.pista, ...flujo.getAudioTracks()]), {mimeType: tipo, videoBitsPerSecond: LS.get("calidad") === "4k" ? 45e6 : 18e6, audioBitsPerSecond: 192000});
    const v = {id: Date.now(), fecha: Date.now(), tipo: mr.mimeType || tipo, seg: 0};
    const g = {mr, v, t0: performance.now()};
    let n = 0, cola = tx(["videos"], "readwrite", t => { t.objectStore("videos").put(v); }), fallo = false;
    const falla = () => { if (!fallo) { fallo = true; aviso("Se llenó el espacio del iPhone. Guardé hasta aquí."); if (mr.state !== "inactive") mr.stop(); } };
    mr.ondataavailable = e => {
      if (!e.data.size) return;
      const i = n++, seg = (performance.now() - g.t0) / 1000;
      cola = cola.then(async () => { if (fallo) return; const datos = await e.data.arrayBuffer(); v.seg = seg; await tx(["videos", "partes"], "readwrite", t => { t.objectStore("partes").put({v: v.id, n: i, datos}); t.objectStore("videos").put(v); }); }).catch(falla);
    };
    mr.onstop = async () => { fuente.fin(); if (grab === g) grab = null; texto.parar(); difundir(); await cola; if (!n) await borrarVideo(v.id).catch(() => {}); else if (!fallo) aviso("Video listo. Lo encuentras al desconectar."); g.listo(); };
    mr.onerror = () => { if (mr.state !== "inactive") mr.stop(); };
    g.fin = new Promise(r => g.listo = r);
    mr.start(2000); grab = g; if (prompter) texto.empezar();
  } catch { fuente.fin(); aviso("Este equipo no pudo empezar a grabar."); }
  difundir();
}
function pararGrabacion() { const g = grab; if (g && g.mr.state !== "inactive") g.mr.stop(); return g?.fin; }

// ---------- iPhone: teleprompter ----------
const texto = (() => {
  const caja = $("lectura"), hoja = $("hoja");
  let y = 0, corre = false, antes = 0, cuadro;
  const tam = () => +(LS.get("letra") || 30), vel = () => +(LS.get("velocidad") || 5);
  const pinta = () => { hoja.style.fontSize = tam() + "px"; hoja.style.transform = `translateY(${-y}px)`; };
  function paso(t) {
    if (!corre) return;
    y = Math.min(y + (antes ? Math.min(t - antes, 100) / 1000 : 0) * vel() * tam() * .14, Math.max(0, hoja.scrollHeight - tam())); antes = t;
    pinta(); cuadro = requestAnimationFrame(paso);
  }
  const seguir = si => { corre = si; antes = 0; cancelAnimationFrame(cuadro); if (si) cuadro = requestAnimationFrame(paso); caja.classList.toggle("quieto", !si); };
  // Tocar pausa o sigue; arrastrar mueve el texto.
  let dedo = null;
  caja.onpointerdown = e => { dedo = {y0: e.clientY, y, corria: corre, movio: false}; caja.setPointerCapture(e.pointerId); };
  caja.onpointermove = e => { if (!dedo) return; const d = e.clientY - dedo.y0; if (Math.abs(d) > 8) { if (!dedo.movio) seguir(false); dedo.movio = true; } if (dedo.movio) { y = Math.max(0, Math.min(hoja.scrollHeight - tam(), dedo.y - d)); pinta(); } };
  caja.onpointerup = caja.onpointercancel = () => { if (!dedo) return; seguir(dedo.movio ? dedo.corria : !corre); dedo = null; };
  const cambia = (k, d, min, max) => { LS.set(k, Math.min(max, Math.max(min, (k === "letra" ? tam() : vel()) + d))); pinta(); };
  const conNombre = (b, n) => { b.setAttribute("aria-label", n); return b; };
  return {
    abrir() { hoja.textContent = LS.get("guion") || ""; y = 0; caja.hidden = false; seguir(false); pinta(); },
    cerrar() { seguir(false); caja.hidden = true; },
    empezar() { y = 0; pinta(); seguir(true); },
    parar() { if (!caja.hidden) seguir(false); },
    botones: () => [
      conNombre(boton("A−", "", () => cambia("letra", -3, 18, 60)), "Letra más pequeña"), conNombre(boton("A+", "", () => cambia("letra", 3, 18, 60)), "Letra más grande"),
      boton("Lento", "", () => { cambia("velocidad", -1, 1, 15); aviso("Velocidad " + vel()); }), boton("Rápido", "", () => { cambia("velocidad", 1, 1, 15); aviso("Velocidad " + vel()); })]
  };
})();

async function iniciarCamara() {
  estado("Abriendo cámara…"); sesion = azar();
  document.body.classList.toggle("leyendo", prompter);
  $("marco").classList.toggle("espejo", prompter || (!ventana && LS.get("lente") === "user")); // solo en pantalla: el video queda al derecho
  if (prompter) texto.abrir();
  $("controles").replaceChildren(
    ...(ventana ? [] : [Object.assign(boton("Grabar", "rec", () => alternarGrabacion(prompter ? 3 : 0)), {id: "btnRec"})]),
    ...(ventana ? [] : prompter ? texto.botones() : [boton("Oscurecer", "", () => $("oscuro").hidden = false), botonGuia()]),
    boton("Desconectar", "salir", desconectar));
  try { await tomarCamara(); }
  catch (e) {
    const deVentana = ventana;
    await desconectar();
    return aviso(deVentana ? "No se eligió ninguna ventana." : e.name === "NotAllowedError" ? "Falta el permiso de cámara. En el iPhone: Ajustes → Apps → Safari → Cámara → Permitir." : "No pude abrir la cámara. Cierra otras apps que la usen.");
  }
  if (!corriendo) return;
  const mio = turno;
  latido = setInterval(difundir, 1000);
  // Sin internet no se puede ver desde otra pantalla, pero sí grabar y leer.
  const c = await abrirCanal(codigo, oirCamara, ok => { if (ok) canal?.enviar({t: "aqui", sesion}); });
  if (mio !== turno) return c.cerrar();
  canal = c;
}

// ---------- iPad / PC: ver ----------
let sesionCam = null, pcV = null, dcV = null, yo = azar(), intentoV = null, desde = 0, cuadros = -1, ultimoCuadro = 0, camEstado = null, pulso;
function reiniciarVista() { pcV?.close(); pcV = dcV = null; intentoV = azar(); desde = performance.now(); camEstado = null; cuadros = -1; pintarGrabacion(false); saludar(); }
const saludar = () => canal?.enviar({t: "hola", de: yo, intento: intentoV});
async function oirVisor(m) {
  if (m.t === "aqui") { if (pcV && m.sesion !== sesionCam) reiniciarVista(); else if (!pcV) saludar(); sesionCam = m.sesion; }
  else if (m.t === "adios") { reiniciarVista(); video.srcObject = null; mensaje("El iPhone se desconectó. Vuelve a conectarlo y apareces aquí."); }
  else if (m.t === "oferta" && m.para === yo && m.intento === intentoV && !pcV) {
    sesionCam = m.sesion;
    const pc = pcV = new RTCPeerConnection({iceServers: ICE}); desde = performance.now();
    pc.ontrack = e => {
      if ("jitterBufferTarget" in e.receiver) e.receiver.jitterBufferTarget = 0; // lo más inmediato posible
      video.srcObject = new MediaStream([e.track]); video.play().catch(() => {});
    };
    pc.ondatachannel = e => { dcV = e.channel; dcV.onmessage = x => { camEstado = JSON.parse(x.data); verEspejo(); pintarGrabacion(camEstado.rec, camEstado.seg, camEstado.cuenta); vigilar(); }; };
    pc.onconnectionstatechange = () => { if (pcV !== pc) return; if (pc.connectionState === "failed") reiniciarVista(); else { if (pc.connectionState === "connected") ultimoCuadro = performance.now(); vigilar(); } };
    try {
      await pc.setRemoteDescription({type: "offer", sdp: m.sdp});
      await pc.setLocalDescription(await pc.createAnswer()); await rutasListas(pc);
      if (pcV === pc) canal?.enviar({t: "respuesta", de: yo, intento: intentoV, sdp: pc.localDescription.sdp});
    } catch { if (pcV === pc) reiniciarVista(); }
  }
}
function vigilar() {
  if (!corriendo || rol !== "visor") return;
  const vivo = pcV?.connectionState === "connected";
  if (vivo && camEstado && !camEstado.viva) { estado("iPhone en pausa"); mensaje(camEstado.ventana ? "La ventana está en pausa en el PC. Vuelve a abrirla." : "El iPhone salió de la app o recibió una llamada. Vuelve a abrir Monitor en el iPhone."); }
  else if (vivo && video.videoWidth && performance.now() - ultimoCuadro < 3000) { estado("En vivo", true); mensaje(""); }
  else { estado(cuadros >= 0 ? "Reconectando…" : "Buscando tu iPhone…"); if (!$("mensaje").textContent) mensaje("Buscando tu iPhone. Abre Monitor allá y toca Conectar."); }
  $("btnRec").disabled = !(vivo && camEstado?.viva);
}
async function pulsar() {
  const pc = pcV, ahora = performance.now();
  if (pc?.connectionState === "connected") {
    let n = -1; try { (await pc.getStats()).forEach(r => { if (r.type === "inbound-rtp" && r.kind === "video") n = r.framesDecoded || 0; }); } catch { /* sin datos */ }
    if (pcV !== pc) return;
    if (n !== cuadros) { cuadros = n; ultimoCuadro = ahora; }
    if (ahora - ultimoCuadro > 6000 && camEstado?.viva !== false) reiniciarVista();
    else if (ahora - ultimoCuadro > 20000) reiniciarVista();
  } else if (ahora - desde > (pc ? 10000 : 8000)) reiniciarVista();
  else if (!pc) saludar();
  vigilar();
}
const conEspejo = () => LS.get("espejo") !== "no";
// La pantalla duplicada del iPhone trae sus propios botones y letras: esa no se voltea.
const verEspejo = () => { $("marco").classList.toggle("espejo", conEspejo() && !camEstado?.ventana); $("btnRec").hidden = $("btnEspera").hidden = $("btnEspejo").hidden = !!camEstado?.ventana; };
async function iniciarVisor() {
  const b = Object.assign(boton("Grabar", "rec", () => { if (dcV?.readyState === "open") dcV.send(JSON.stringify({t: "rec", espera: +(LS.get("espera") ?? 3)})); }), {id: "btnRec", disabled: true});
  const txtE = () => { const e = LS.get("espera") ?? "3"; return e === "0" ? "Sin espera" : "Espera " + e + " s"; };
  const bE = boton(txtE(), "", () => { const o = ["0", "3", "10"]; LS.set("espera", o[(o.indexOf(LS.get("espera") ?? "3") + 1) % 3]); bE.textContent = txtE(); });
  const txtM = () => conEspejo() ? "Espejo: sí" : "Espejo: no";
  const bM = boton(txtM(), "", () => { LS.set("espejo", conEspejo() ? "no" : "si"); bM.textContent = txtM(); verEspejo(); });
  bE.id = "btnEspera"; bM.id = "btnEspejo";
  const pc = [b, bE, botonGuia(), bM];
  if (document.fullscreenEnabled && !matchMedia("(display-mode: standalone)").matches) pc.push(boton("Pantalla completa", "", () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {})));
  $("controles").replaceChildren(...pc, boton("Desconectar", "salir", desconectar));
  camEstado = null; verEspejo();
  intentoV = azar(); desde = performance.now(); cuadros = -1; vigilar();
  const mio = turno;
  const c = await abrirCanal(codigo, oirVisor, ok => { if (ok && !pcV) saludar(); });
  if (mio !== turno) return c.cerrar();
  canal = c; pulso = setInterval(pulsar, 1500);
}

// ---------- Conectar / desconectar ----------
function conectar(modo) { prompter = modo === "leer"; ventana = modo === "ventana"; if (ventana) rol = "camara"; corriendo = true; turno++; abrirEscena(); (rol === "camara" ? iniciarCamara() : iniciarVisor()).catch(() => { desconectar(); aviso("No pude conectar. Revisa tu internet."); }); }
async function desconectar() {
  if (!corriendo) return;
  corriendo = false; turno++;
  clearInterval(latido); clearInterval(pulso); clearInterval(cuentaT); cuentaN = 0;
  dormir(); $("oscuro").hidden = true;
  const c = canal; canal = null;
  try { await Promise.race([Promise.all([pararGrabacion(), c?.enviar(rol === "camara" ? {t: "adios"} : {t: "chao", de: yo})]), new Promise(r => setTimeout(r, 4000))]); } catch { /* da igual */ }
  c?.cerrar();
  for (const id of [...visores.keys()]) soltar(id);
  pcV?.close(); pcV = dcV = null;
  flujo?.getTracks().forEach(t => t.stop()); flujo = null; video.srcObject = null;
  texto.cerrar(); $("marco").classList.remove("espejo"); document.body.classList.remove("grabando", "leyendo");
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  pintarInicio();
}
document.addEventListener("visibilitychange", () => {
  if (!corriendo) return;
  pausada = document.hidden && !ventana;
  if (ventana) return document.hidden ? undefined : despierta();
  if (rol === "camara") { if (document.hidden) { clearInterval(cuentaT); cuentaN = 0; pararGrabacion(); difundir(); } else recuperar(); }
  else if (!document.hidden) { canal?.revisar(); video.play().catch(() => {}); pulsar(); }
  if (!document.hidden) despierta();
});
addEventListener("online", () => canal?.revisar());
$("oscuro").onclick = () => $("oscuro").hidden = true;

// ---------- Inicio ----------
function pintarInicio() {
  $("escena").hidden = true; const p = $("inicio"); p.hidden = false;
  rol = LS.get("rol"); codigo = limpio(LS.get("codigo"));
  if (!rol) return p.replaceChildren(
    el("h1", {textContent: "Mírate en vivo mientras grabas"}),
    el("p", {className: "suave", textContent: "Elige qué es este equipo. Solo se pregunta una vez."}),
    ((b) => (b.append(el("small", {textContent: "Muestra lo que ve su cámara"})), b))(boton("Es el iPhone que me graba", "rol", () => { LS.set("rol", "camara"); LS.set("codigo", codigoNuevo()); pintarInicio(); })),
    ((b) => (b.append(el("small", {textContent: "iPad o PC donde me voy a ver"})), b))(boton("Es mi pantalla", "rol", () => { LS.set("rol", "visor"); LS.del("codigo"); pintarInicio(); })));
  const cambiar = el("button", {type: "button", className: "enlace", textContent: "Cambiar qué es este equipo", onclick: () => { LS.del("rol"); LS.del("codigo"); pintarInicio(); }});
  const instalar = /iPhone|iPad|Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1 && !navigator.standalone
    ? [el("p", {className: "suave", textContent: "Para tenerla como app: Compartir → Añadir a pantalla de inicio. Hazlo antes de vincular tus equipos."})] : [];
  if (rol === "camara") {
    const videos = el("div");
    const sel = (k, def, ops) => { const s = el("select", {onchange: () => LS.set(k, s.value)}); for (const [v, t] of ops) s.append(el("option", {value: v, textContent: t})); s.value = LS.get(k) || def; return s; };
    p.replaceChildren(
      el("h1", {textContent: "Tu iPhone es la cámara"}), ...instalar,
      boton("Conectar", "principal", conectar),
      boton("Teleprompter", "segundo", pintarGuion),
      el("p", {className: "suave", textContent: "Código para tu iPad o PC (se escribe una sola vez):"}),
      el("div", {className: "codigo", id: "miCodigo", textContent: bonito(codigo)}),
      el("label", {className: "campo"}, "Cámara", sel("lente", "environment", [["environment", "Trasera"], ["user", "Frontal"]])),
      el("label", {className: "campo"}, "Calidad al grabar", sel("calidad", "1080", [["1080", "1080p"], ["4k", "4K si se puede"]])),
      videos, cambiar);
    return pintarVideos(videos);
  }
  if (codigo.length !== 8) {
    const i = el("input", {className: "codigo", id: "codigo", placeholder: "ABCD-2345", autocomplete: "off", spellcheck: false, maxLength: 9});
    i.setAttribute("autocapitalize", "characters"); i.setAttribute("aria-label", "Código del iPhone");
    const vincular = () => { const c = limpio(i.value); if (c.length !== 8) return aviso("El código tiene 8 letras y números."); LS.set("codigo", c); codigo = c; pintarInicio(); conectar(); };
    i.onkeydown = e => { if (e.key === "Enter") vincular(); };
    return p.replaceChildren(el("h1", {textContent: "Vincula tu iPhone"}), ...instalar,
      el("p", {className: "suave", textContent: "Abre Monitor en el iPhone y escribe aquí el código que muestra. Solo la primera vez."}), i, boton("Vincular", "principal", vincular), cambiar);
  }
  p.replaceChildren(el("h1", {textContent: "Tu pantalla en vivo"}), ...instalar, boton("Conectar", "principal", conectar),
    el("details", {}, el("summary", {textContent: "Grabar con la app Cámara o TikTok"}),
      el("p", {className: "suave", textContent: "Se duplica la pantalla del iPhone en tu PC con Windows, sin límite de tiempo. Instala uxplay-windows (gratis) y ábrelo. En el iPhone: Centro de control → Duplicar pantalla → elige tu PC. Los dos en el mismo Wi-Fi."}),
      el("a", {href: "https://github.com/leapbtw/uxplay-windows/releases/latest", target: "_blank", rel: "noopener", textContent: "Descargar uxplay-windows"}),
      ...(navigator.mediaDevices?.getDisplayMedia && navigator.maxTouchPoints < 2 || new URLSearchParams(location.search).has("ventana") ? [
        el("p", {className: "suave", textContent: "¿Quieres verlo en el iPad? Toca aquí en el PC, elige la ventana donde se ve tu iPhone, y en el iPad toca Conectar."}),
        boton("Pasar al iPad", "segundo", () => conectar("ventana"))] : [])),
    el("div", {className: "fila"}, el("button", {type: "button", className: "enlace", textContent: "Vincular otro iPhone", onclick: () => { LS.del("codigo"); pintarInicio(); }}), cambiar));
}
function pintarGuion() {
  const t = el("textarea", {id: "guion", rows: 9, value: LS.get("guion") || "", placeholder: "Pega o escribe aquí lo que vas a decir", oninput: () => LS.set("guion", t.value)});
  t.setAttribute("aria-label", "Tu texto");
  $("inicio").replaceChildren(el("h1", {textContent: "Teleprompter"}),
    el("p", {className: "suave", textContent: "Usa la cámara frontal. El texto empieza a subir cuando grabas; tócalo para pausarlo. En el video no sale el texto."}), t,
    boton("Abrir cámara", "principal", () => t.value.trim() ? conectar("leer") : aviso("Escribe o pega tu texto primero.")),
    el("button", {type: "button", className: "enlace", textContent: "Volver", onclick: pintarInicio}));
}
pintarInicio();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
})();

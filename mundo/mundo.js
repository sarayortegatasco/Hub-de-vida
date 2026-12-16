/* =========================================================
   Mi mundo 3D · Mi equipo IA — conectado a Hub de Vida
   Lee tus datos del Hub (misma dirección, mismo dispositivo) y
   guarda tu equipo y sus encargos dentro del Hub, así se
   sincroniza con Supabase como todo lo demás.
   ========================================================= */
import * as THREE from "three";
import {OrbitControls} from "three/addons/OrbitControls.js";

const HUB_K = "hub2", SYNC_K = "hub:sync", dentro = window.parent !== window;
if (dentro) document.body.classList.add("dentro");

/* ---------- datos ---------- */
const leer = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || "null") ?? d; } catch { return d; } };
let hub = leer(HUB_K, {}) || {};
const col = n => (hub.c && hub.c[n]) || [];
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const hoy = () => iso(new Date());
const masDias = (d, n) => { const x = new Date(d + "T12:00"); x.setDate(x.getDate() + n); return iso(x); };
const fCorta = d => d ? new Date(d + "T12:00").toLocaleDateString("es-CO", {day: "numeric", month: "short"}) : "";
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const posts = () => (leer("contenido1", {}) || {}).posts || [];

const COLORES = ["#FF8FB8", "#FFC94D", "#7FB8F0", "#86CFA3", "#B996FF", "#FF9F80", "#C2185B", "#3E8E9E"];
const AGENTES_BASE = [
  {id: "claude", nombre: "Claude", rol: "Tu jefa de gabinete: tu día, tus correos, tus tareas y tus fechas", emoji: "🧭", color: COLORES[1], link: "https://claude.ai/messages", ve: "dia"},
  {id: "apps", nombre: "Aplicaciones", rol: "Construye y mejora tus apps: Hub de Vida, el planeador y el editor", emoji: "🛠️", color: COLORES[2], link: "https://claude.ai/code/project/chan_01JLrfCg5M2MTFu1eq97zxQd", ve: "apps"},
  {id: "marca", nombre: "Marca personal", rol: "Tu contenido, tus guiones, UGC y tus productos digitales", emoji: "📱", color: COLORES[0], link: "https://claude.ai/code/project/chan_01CppHe6iS4Up5yd64juAxFP", ve: "marca"},
  {id: "alma", nombre: "Alma Studio", rol: "Tu agencia de marketing: clientes, propuestas y marca", emoji: "✨", color: COLORES[3], link: "https://claude.ai/code/project/chan_019D7n1Wjzm3aANZvShptjge", ve: "agencia"},
  {id: "aprende", nombre: "Aprendizaje", rol: "Te enseña a sacarle todo a Claude y te acompaña en la U y tus cursos", emoji: "🎓", color: COLORES[4], link: "https://claude.ai/messages/chan_01KDhNwL8tvzt7dniWNKX8SK", ve: "aprender"}
];
const VE = {dia: "Mi día (agenda, tareas, prioridades)", apps: "Mis apps", marca: "Marca, contenido y UGC", agencia: "Agencia y negocio", aprender: "Universidad y cursos", ninguno: "Nada del Hub"};

function equipo() {
  const E = hub.equipo && typeof hub.equipo === "object" ? hub.equipo : {};
  if (!Array.isArray(E.agentes) || !E.agentes.length) E.agentes = AGENTES_BASE.map(a => ({...a}));
  if (!Array.isArray(E.encargos)) E.encargos = [];
  hub.equipo = E; return E;
}
const agentes = () => equipo().agentes.filter(a => !a.fuera);
const agente = id => equipo().agentes.find(a => a.id === id);
const encargos = id => equipo().encargos.filter(x => !x.fuera && x.ag === id);
const pendientes = id => encargos(id).filter(x => !x.hecha);

function guardar() {
  const E = equipo();
  if (dentro) { try { window.parent.postMessage({tipo: "hub-equipo", equipo: E}, location.origin); } catch {} }
  else {
    const fresco = leer(HUB_K, {}) || {}; fresco.equipo = E; hub = fresco;
    try { localStorage.setItem(HUB_K, JSON.stringify(fresco)); const s = leer(SYNC_K, {}) || {}; s.sucio = true; localStorage.setItem(SYNC_K, JSON.stringify(s)); } catch { aviso("No hay espacio para guardar"); }
  }
  actualizarMundo();
}

/* ---------- lo que cada agente ve de tu Hub ---------- */
const hechaEval = e => e.estado === "Entregado" || e.estado === "Calificado" || (e.nota !== "" && e.nota != null);
function tareas() {
  const t = [], add = o => t.push(o);
  col("almatareas").forEach(x => add({t: x.t + (x.cliente ? " · " + x.cliente : ""), d: x.fecha, h: x.hora, hecha: !!x.hecha, ic: "✨", k: "agencia", sec: "agencia"}));
  col("voltareas").forEach(x => add({t: x.t, d: x.fecha, hecha: !!x.hecha, ic: "🌍", k: "vol", sec: "vol"}));
  col("evals").forEach(x => add({t: `${x.tipo ? x.tipo + ": " : ""}${x.titulo || ""}${x.materia ? " · " + x.materia : ""}`, d: x.fecha, h: x.hora, hecha: hechaEval(x), ic: "📝", k: "uni", sec: "uni"}));
  (hub.tablero || []).forEach(x => add({t: x.t, d: x.f, hecha: x.col === 2, ic: "💼", k: "negocio", sec: "negocio"}));
  col("colabs").forEach(x => x.entrega && add({t: `Entrega para ${x.marca}`, d: x.entrega, hecha: ["Entregada", "Pagada"].includes(x.estado), ic: "📦", k: "marca", sec: "colabs"}));
  (hub.eventos || []).forEach(e => add({t: e.t, d: e.d, h: e.h, hecha: false, ic: "📅", k: "agenda", sec: "agenda"}));
  posts().forEach(p => p.fecha && add({t: `Publicar: ${p.titulo || "contenido"}`, d: p.fecha, h: p.hora, hecha: p.estado === "publicado", ic: "🎬", k: "marca", sec: "contenido"}));
  return t;
}
const orden = (a, b) => (a.d || "9") < (b.d || "9") ? -1 : (a.d || "9") > (b.d || "9") ? 1 : (a.h || "") < (b.h || "") ? -1 : 1;
const item = x => ({t: `${x.ic} ${x.t}`, s: x.d ? (x.d < hoy() ? "atrasada · " : x.d === hoy() ? "hoy · " : "") + fCorta(x.d) + (x.h ? " · " + x.h : "") : "", sec: x.sec});

function verHub(a) {
  const H = hoy(), sem = masDias(H, 7), T = tareas().filter(x => !x.hecha && x.d);
  if (a.ve === "dia") {
    const dia = T.filter(x => x.d <= H).sort(orden), pr = (hub.prioridades || []).filter(x => !x.hecha);
    return {chips: [`${dia.filter(x => x.d === H).length} para hoy`, `${dia.filter(x => x.d < H).length} atrasadas`, `${pr.length} prioridades`],
      items: [...dia.map(item), ...pr.map(x => ({t: "⭐ " + x.t, s: "prioridad de la semana", sec: "inicio"}))].slice(0, 8), ir: "agenda"};
  }
  if (a.ve === "apps") return {chips: ["3 apps conectadas"], items: [
    {t: "🏠 Hub de Vida", s: "tu vida en un solo lugar", href: "../"}, {t: "🎬 Planeador de contenido", s: `${posts().length} piezas`, href: "../contenido/"}, {t: "✂️ Editor de reels", s: "notas por segundo y versiones", href: "../editor/"}], ir: "ajustes"};
  if (a.ve === "marca") {
    const ps = posts().filter(p => p.fecha && p.fecha >= H && p.fecha <= sem && p.estado !== "publicado").sort((x, y) => x.fecha < y.fecha ? -1 : 1);
    const cs = col("colabs").filter(c => !["Pagada", "Rechazada", "Perdida"].includes(c.estado));
    return {chips: [`${ps.length} por publicar esta semana`, `${cs.length} marcas en curso`], ir: "contenido",
      items: [...ps.map(p => ({t: `🎬 ${p.titulo || "Contenido"}`, s: `${fCorta(p.fecha)}${p.hora ? " · " + p.hora : ""} · ${p.formato || ""}`, sec: "contenido"})),
        ...cs.map(c => ({t: `🤝 ${c.marca || "Marca"}`, s: c.estado || "", sec: "colabs"}))].slice(0, 8)};
  }
  if (a.ve === "agencia") {
    const ag = col("agencia"), act = ag.filter(p => p.estado === "Activo"), prop = ag.filter(p => ["Prospecto", "Propuesta"].includes(p.estado));
    const ts = T.filter(x => x.k === "agencia" || x.k === "negocio").sort(orden);
    return {chips: [`${act.length} clientes activos`, `${prop.length} propuestas abiertas`], ir: "agencia",
      items: [...ts.map(item), ...prop.map(p => ({t: `📨 ${p.cliente || p.nombre || "Propuesta"}`, s: p.estado, sec: "agencia"}))].slice(0, 8)};
  }
  if (a.ve === "aprender") {
    const ev = T.filter(x => x.k === "uni").sort(orden), cu = col("cursos").filter(c => c.estado !== "Terminado");
    return {chips: [`${ev.length} entregas y parciales`, `${cu.length} cursos en curso`], ir: "uni",
      items: [...ev.map(item), ...cu.map(c => ({t: `🎓 ${c.nombre || "Curso"}`, s: c.estado || "", sec: "cursos"}))].slice(0, 8)};
  }
  return {chips: [], items: []};
}

function mensaje(a, texto) {
  const v = verHub(a), lineas = v.items.slice(0, 6).map(i => `- ${i.t}${i.s ? ` (${i.s})` : ""}`).join("\n");
  return `Hola ${a.nombre}, te escribo desde mi mundo en Hub de Vida.\n\nEncargo: ${texto}\n\n${lineas ? `Lo que tengo en mi Hub que te puede servir:\n${lineas}\n` : ""}`;
}
function resumenReunion() {
  const H = hoy(), T = tareas().filter(x => !x.hecha && x.d && x.d <= H);
  let s = `Reunión de equipo desde mi Hub de Vida (${fCorta(H)}).\n\nHoy tengo ${T.filter(x => x.d === H).length} cosas para hoy y ${T.filter(x => x.d < H).length} atrasadas.\n`;
  agentes().forEach(a => { const p = pendientes(a.id); s += `\n${a.emoji} ${a.nombre}: ${p.length ? p.map(x => x.t).join("; ") : "sin encargos pendientes"}`; });
  return s + `\n\n¿Qué me sugieres priorizar hoy y a quién del equipo le paso cada cosa?`;
}

async function copiar(texto) {
  try { await navigator.clipboard.writeText(texto); return true; }
  catch { const t = document.createElement("textarea"); t.value = texto; document.body.append(t); t.select(); let ok = false; try { ok = document.execCommand("copy"); } catch {} t.remove(); return ok; }
}
function abrir(link) { if (link) window.open(link, "_blank", "noopener"); }
function irHub(sec) { if (!sec) return; if (dentro) window.parent.postMessage({tipo: "hub-ir", id: sec}, location.origin); else location.href = "../#" + sec; }

/* ---------- interfaz ---------- */
const $panel = document.getElementById("panel"), $pc = document.getElementById("panel-c");
let elegido = null, tAviso;
function aviso(t) { const a = document.getElementById("aviso"); a.textContent = t; a.hidden = false; clearTimeout(tAviso); tAviso = setTimeout(() => a.hidden = true, 2600); }
function resumen() {
  const H = hoy(), T = tareas().filter(x => !x.hecha && x.d === H).length, P = equipo().encargos.filter(x => !x.fuera && !x.hecha).length;
  document.getElementById("resumen").textContent = `${agentes().length} agentes · ${P} ${P === 1 ? "encargo" : "encargos"} · ${T} ${T === 1 ? "cosa" : "cosas"} para hoy en tu Hub`;
}

function pAgente(id) {
  const a = agente(id); if (!a) return cerrar();
  const v = verHub(a), es = encargos(id).sort((x, y) => x.hecha - y.hecha);
  return `<div class="ag-cab"><div class="ag-ic" style="background:${a.color}">${esc(a.emoji)}</div><div><h2>${esc(a.nombre)}</h2><p>${esc(a.rol)}</p></div></div>
    <div class="fila"><button class="b am" data-act="chat" data-id="${a.id}">💬 Abrir su chat</button><button class="b cl mini" data-act="editar" data-id="${a.id}">✏️ Editar</button></div>
    <h3>📋 Encargos <span class="chip ro">${pendientes(id).length} pendientes</span></h3>
    <ul class="lista">${es.length ? es.map(x => `<li class="${x.hecha ? "hecha" : ""}"><input type="checkbox" data-act="hecho" data-id="${x.id}" ${x.hecha ? "checked" : ""} aria-label="Hecho"><span class="t">${esc(x.t)}<small>${fCorta(x.d)}</small></span>${x.hecha ? "" : `<button class="env" data-act="enviar" data-id="${x.id}" title="Copiar el mensaje y abrir su chat">Enviar ↗</button>`}<button class="x" data-act="borrar" data-id="${x.id}" aria-label="Borrar">✕</button></li>`).join("") : `<li class="vacio">Todavía no le has pasado nada. Escribe abajo qué necesitas.</li>`}</ul>
    <form class="f" data-form="encargo" data-id="${a.id}"><input name="t" placeholder="Ej.: guion para el reel del jueves" required autocomplete="off"><button class="b mini">＋</button></form>
    <p class="nota">Con «Enviar» copio el encargo junto con lo que ve de tu Hub y abro su chat: solo pegas y envías.</p>
    <h3>👀 Lo que ve de tu Hub ${v.ir ? `<button class="b cl mini" data-act="hub" data-id="${v.ir}">Abrir en Hub</button>` : ""}</h3>
    ${v.chips.length ? `<div class="chips">${v.chips.map((c, i) => `<span class="chip ${i % 2 ? "ro" : ""}">${esc(c)}</span>`).join("")}</div>` : ""}
    <ul class="lista" style="margin-top:8px">${v.items.length ? v.items.map(i => `<li><span class="t">${i.href ? `<a href="${i.href}" target="_blank" rel="noopener">${esc(i.t)}</a>` : esc(i.t)}${i.s ? `<small>${esc(i.s)}</small>` : ""}</span></li>`).join("") : `<li class="vacio">${a.ve === "ninguno" ? "Este agente no mira tu Hub." : "Nada pendiente por ahora en esta parte de tu Hub."}</li>`}</ul>`;
}
function pHub() {
  const H = hoy(), T = tareas().filter(x => !x.hecha && x.d && x.d <= H).sort(orden);
  return `<div class="ag-cab"><div class="ag-ic" style="background:var(--am)">💎</div><div><h2>Hub de Vida</h2><p>El corazón de tu mundo: todos tus agentes leen de aquí.</p></div></div>
    <div class="chips"><span class="chip">${T.filter(x => x.d === H).length} para hoy</span><span class="chip ro">${T.filter(x => x.d < H).length} atrasadas</span><span class="chip">${(hub.metas || []).length} metas</span><span class="chip ro">${(hub.habitos || []).length} hábitos</span></div>
    <h3>📅 Para hoy</h3><ul class="lista">${T.length ? T.slice(0, 10).map(x => { const i = item(x); return `<li><span class="t">${esc(i.t)}<small>${esc(i.s)}</small></span></li>`; }).join("") : `<li class="vacio">Nada pendiente para hoy. ¡Día libre para crear!</li>`}</ul>
    <div class="fila"><button class="b am" data-act="hub" data-id="inicio">🏠 Abrir mi Hub</button><button class="b cl" data-act="reunion">👥 Reunión de equipo</button></div>`;
}
function pReunion() {
  const ags = agentes();
  return `<div class="ag-cab"><div class="ag-ic" style="background:var(--ro)">👥</div><div><h2>Reunión de equipo</h2><p>Todo tu equipo y sus encargos en un solo lugar.</p></div></div>
    ${ags.map(a => { const p = pendientes(a.id); return `<div class="reu-ag"><b>${esc(a.emoji)} ${esc(a.nombre)}</b> <span class="chip ${p.length ? "ro" : ""}">${p.length} pendientes</span>
      ${p.length ? `<ul class="lista" style="margin-top:6px">${p.map(x => `<li><span class="t">${esc(x.t)}</span><button class="env" data-act="enviar" data-id="${x.id}">Enviar ↗</button></li>`).join("")}</ul>` : ""}
      <div class="fila" style="margin-top:6px"><button class="b cl mini" data-act="ver" data-id="${a.id}">Ir con ${esc(a.nombre)}</button></div></div>`; }).join("")}
    <div class="fila"><button class="b am" data-act="resumen">📋 Copiar resumen y abrir a Claude</button></div>
    <p class="nota">El resumen lleva tus pendientes de hoy y los encargos de cada agente, para que Claude te ayude a repartir el día.</p>`;
}
function pEditar(id) {
  const a = id ? agente(id) : {nombre: "", rol: "", emoji: "🤖", color: COLORES[agentes().length % COLORES.length], link: "", ve: "ninguno"};
  return `<div class="ag-cab"><div class="ag-ic" style="background:${a.color}">${esc(a.emoji)}</div><div><h2>${id ? "Editar agente" : "Nuevo agente"}</h2><p>Cada agente puede ser un proyecto o chat tuyo de Claude.</p></div></div>
    <form data-form="agente" data-id="${id || ""}">
      <label class="c">Nombre<input name="nombre" value="${esc(a.nombre)}" required maxlength="30"></label>
      <label class="c">Qué hace<input name="rol" value="${esc(a.rol)}" maxlength="120"></label>
      <label class="c">Emoji<input name="emoji" value="${esc(a.emoji)}" maxlength="4"></label>
      <label class="c">Link de su chat o proyecto en Claude<input name="link" type="url" value="${esc(a.link)}" placeholder="https://claude.ai/…"></label>
      <label class="c">Qué mira de tu Hub<select name="ve">${Object.entries(VE).map(([k, t]) => `<option value="${k}" ${a.ve === k ? "selected" : ""}>${t}</option>`).join("")}</select></label>
      <label class="c">Color<div class="colores">${COLORES.map(c => `<label><input type="radio" name="color" value="${c}" ${a.color === c ? "checked" : ""}><span style="background:${c}"></span></label>`).join("")}</div></label>
      <div class="fila"><button class="b am">Guardar</button>${id ? `<button type="button" class="b cl" data-act="ver" data-id="${id}">Cancelar</button><button type="button" class="b cl" data-act="quitar" data-id="${id}">Quitar del mundo</button>` : ""}</div>
    </form>`;
}
function mostrar(html) { $pc.innerHTML = html; $panel.hidden = false; $panel.scrollTop = 0; document.getElementById("pista").style.opacity = 0; }
function cerrar() { $panel.hidden = true; elegido = null; volar(null); document.getElementById("pista").style.opacity = 1; }
function verAgente(id) { elegido = id; mostrar(pAgente(id)); volar(id); }
function repintar() { resumen(); if ($panel.hidden) return; if (elegido && agente(elegido)) $pc.innerHTML = pAgente(elegido); }

const ACT = {
  cerrar,
  reunion: () => { elegido = null; mostrar(pReunion()); volar(null); },
  nuevo: () => { elegido = null; mostrar(pEditar(null)); },
  editar: id => mostrar(pEditar(id)),
  ver: id => verAgente(id),
  chat: id => { const a = agente(id); if (!a?.link) { aviso("Ponle el link de su chat en Editar"); return; } abrir(a.link); },
  hub: sec => irHub(sec),
  hecho: id => { const x = equipo().encargos.find(e => e.id === id); if (x) { x.hecha = !x.hecha; x.mod = Date.now(); if (x.hecha) celebrar(x.ag); guardar(); repintar(); } },
  borrar: id => { const x = equipo().encargos.find(e => e.id === id); if (x) { x.fuera = true; guardar(); repintar(); } },
  enviar: async id => { const x = equipo().encargos.find(e => e.id === id), a = x && agente(x.ag); if (!a) return;
    const ok = await copiar(mensaje(a, x.t)); aviso(ok ? `Mensaje copiado. Pégalo en el chat de ${a.nombre}` : "No pude copiar: abre su chat y escríbele el encargo"); abrir(a.link); },
  resumen: async () => { const ok = await copiar(resumenReunion()), a = agentes().find(x => x.ve === "dia") || agentes()[0]; aviso(ok ? "Resumen copiado. Pégalo en el chat de Claude" : "No pude copiar el resumen"); abrir(a?.link); },
  quitar: id => { const a = agente(id); if (a && confirm(`¿Quitar a ${a.nombre} de tu mundo?`)) { a.fuera = true; guardar(); cerrar(); } }
};
document.addEventListener("click", e => { const el = e.target.closest("[data-act]"); if (!el || el.tagName === "INPUT" && el.type !== "checkbox") return; const f = ACT[el.dataset.act]; if (f) { if (el.tagName !== "INPUT") e.preventDefault(); f(el.dataset.id); } });
document.addEventListener("submit", e => {
  const f = e.target, d = Object.fromEntries(new FormData(f)); e.preventDefault();
  if (f.dataset.form === "encargo") { const t = (d.t || "").trim(); if (!t) return; equipo().encargos.push({id: uid(), ag: f.dataset.id, t, d: hoy(), hecha: false}); guardar(); repintar(); setTimeout(() => $pc.querySelector("[data-form=encargo] input")?.focus(), 30); }
  if (f.dataset.form === "agente") {
    const id = f.dataset.id, datos = {nombre: d.nombre.trim(), rol: (d.rol || "").trim(), emoji: (d.emoji || "🤖").trim() || "🤖", link: (d.link || "").trim(), ve: d.ve || "ninguno", color: d.color || COLORES[0]};
    if (datos.link && !/^https:\/\//.test(datos.link)) { aviso("El link tiene que empezar con https://"); return; }
    if (id) Object.assign(agente(id), datos); else { const n = {id: uid(), ...datos}; equipo().agentes.push(n); guardar(); verAgente(n.id); return; }
    guardar(); verAgente(id);
  }
});
addEventListener("keydown", e => { if (e.key === "Escape" && !$panel.hidden) cerrar(); });
addEventListener("storage", e => { if (e.key === HUB_K || e.key === "contenido1") { hub = leer(HUB_K, {}) || {}; actualizarMundo(); repintar(); } });

/* =========================================================
   EL MUNDO 3D
   ========================================================= */
const PALETAS = {
  original: ["#FFE98A", "#FF8FB8", "#14213D", "#7B1E3A", "#FFFEF7", "#FFF6CC", "#FFE3EE"], rosa: ["#FFC9DE", "#FF7EB3", "#5A1F3D", "#C2185B", "#FFF7FA", "#FFE8F1", "#FFD6E7"],
  neutros: ["#EADFCB", "#D7BBA9", "#3B3631", "#8B6F5C", "#FAF7F2", "#F4EDE1", "#F2E6DE"], azul: ["#C4E4FF", "#7FB8F0", "#0F2A4A", "#1E5AA8", "#F6FAFF", "#E3F2FF", "#DCEBFB"],
  lavanda: ["#E6D9FF", "#B996FF", "#2E2348", "#6B4BB5", "#FBF9FF", "#F1EAFF", "#ECE3FF"], menta: ["#D3F1D8", "#86CFA3", "#1E3A2F", "#2F7D4F", "#F7FCF8", "#E9F8EB", "#DDF2E5"],
  atardecer: ["#FFD59E", "#FF9F80", "#3D2230", "#C04A3B", "#FFFAF4", "#FFEDD3", "#FFE0D6"], cafe: ["#F2D7A6", "#D9A78B", "#2B1D16", "#7A4A2E", "#FFFBF5", "#FAEEDC", "#F5E4DA"]
};
const P = PALETAS[hub.tema] || PALETAS.original, [cAm, cRo, cMa, cVi, cCr, cAm2, cRo2] = P;
["am", "ro", "ma", "vi", "cr", "am2", "ro2"].forEach((k, i) => document.documentElement.style.setProperty("--" + k, P[i]));
document.querySelector('meta[name="theme-color"]')?.setAttribute("content", cMa);

const cont = document.getElementById("escena");
let renderer;
try { renderer = new THREE.WebGLRenderer({antialias: true}); }
catch { document.getElementById("pista").textContent = "Tu dispositivo no pudo abrir el 3D. Tu equipo sigue disponible en «Reunión de equipo»."; }
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.1, 300);
const lejos = () => innerWidth < 700 ? 30 : 24;
camera.position.set(0, 15, lejos());
let controls;
if (renderer) {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  cont.append(renderer.domElement);
  controls = new OrbitControls(camera, renderer.domElement);
  Object.assign(controls, {enableDamping: true, dampingFactor: 0.08, maxPolarAngle: Math.PI * 0.46, minDistance: 6, maxDistance: 48, enablePan: false, autoRotate: true, autoRotateSpeed: 0.35});
  controls.target.set(0, 1, 0);
  controls.addEventListener("start", () => { vuelo = null; controls.autoRotate = false; });
}
scene.background = new THREE.Color(cRo2); scene.fog = new THREE.Fog(cRo2, 40, 95);
scene.add(new THREE.HemisphereLight(0xffffff, new THREE.Color(cAm), 1.15));
const sol = new THREE.DirectionalLight(0xffffff, 1.7); sol.position.set(10, 20, 9); sol.castShadow = true;
sol.shadow.mapSize.set(1024, 1024); Object.assign(sol.shadow.camera, {left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 60}); scene.add(sol);

const mat = (c, o = {}) => new THREE.MeshStandardMaterial({color: c, roughness: 0.75, metalness: 0.02, ...o});
const malla = (geo, m, x = 0, y = 0, z = 0, sombra = true) => { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); me.castShadow = sombra; me.receiveShadow = true; return me; };
const mezcla = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t);

/* isla flotante */
const isla = new THREE.Group(); scene.add(isla);
isla.add(malla(new THREE.CylinderGeometry(12.5, 12.5, 1.2, 72), mat(mezcla(cAm2, "#9ED9A0", 0.45)), 0, -0.6, 0, false));
isla.add(malla(new THREE.ConeGeometry(12.4, 9, 72).rotateX(Math.PI), mat(mezcla(cVi, "#8A5A44", 0.55)), 0, -5.7, 0, false));
isla.add(malla(new THREE.TorusGeometry(7.2, 0.55, 8, 90).rotateX(Math.PI / 2).scale(1, 1, 0.15), mat(cCr), 0, 0.01, 0, false));
const borde = malla(new THREE.TorusGeometry(12.5, 0.22, 8, 90).rotateX(Math.PI / 2), mat(cRo), 0, 0, 0, false); isla.add(borde);

let semilla = 7; const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
for (let i = 0; i < 26; i++) { // árboles y flores
  const ang = azar() * Math.PI * 2, r = 9 + azar() * 3, x = Math.cos(ang) * r, z = Math.sin(ang) * r;
  if (azar() < 0.55) { const s = 0.7 + azar() * 0.6, g = new THREE.Group(); g.position.set(x, 0, z);
    g.add(malla(new THREE.CylinderGeometry(0.12 * s, 0.16 * s, 0.9 * s, 8), mat("#8A5A44"), 0, 0.45 * s));
    g.add(malla(new THREE.IcosahedronGeometry(0.75 * s, 0), mat(mezcla("#7CC68A", i % 3 ? cAm : cRo, 0.25), {flatShading: true}), 0, 1.25 * s)); isla.add(g); }
  else { const f = malla(new THREE.SphereGeometry(0.16, 10, 8), mat([cRo, cAm, "#ffffff", cVi][i % 4]), x, 0.22, z); isla.add(f); isla.add(malla(new THREE.CylinderGeometry(0.03, 0.03, 0.22), mat("#5DAA6B"), x, 0.1, z, false)); }
}
const nubes = new THREE.Group(); scene.add(nubes);
for (let i = 0; i < 7; i++) { const n = new THREE.Group(), ang = i / 7 * Math.PI * 2, r = 17 + azar() * 6;
  n.position.set(Math.cos(ang) * r, 7 + azar() * 6, Math.sin(ang) * r);
  for (let j = 0; j < 4; j++) n.add(malla(new THREE.SphereGeometry(1 + azar() * 0.8, 14, 10), mat("#ffffff", {roughness: 1}), j * 1.1 - 1.6, azar() * 0.5, azar() * 0.6, false));
  nubes.add(n); }

/* etiquetas */
function etiqueta(texto, {fondo = cCr, borde = cMa, color = cMa, tam = 44, alto = 0.55} = {}) {
  const c = document.createElement("canvas"), x = c.getContext("2d"), f = `600 ${tam}px Fredoka, Nunito, sans-serif`; x.font = f;
  const w = Math.ceil(x.measureText(texto).width) + tam * 1.1, h = Math.ceil(tam * 1.6); c.width = w; c.height = h;
  x.font = f; x.fillStyle = fondo; x.strokeStyle = borde; x.lineWidth = 5; const r = h / 2 - 3;
  x.beginPath(); x.roundRect(3, 3, w - 6, h - 6, r); x.fill(); x.stroke();
  x.fillStyle = color; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(texto, w / 2, h / 2 + 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({map: t, depthWrite: false})); s.scale.set(alto * w / h, alto, 1); s.renderOrder = 5; return s;
}
function emojiSprite(e, tam = 0.9) {
  const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d");
  x.font = "96px 'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(e, 64, 72);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({map: t, depthWrite: false})); s.scale.set(tam, tam, 1); return s;
}

/* el corazón: Hub de Vida */
const hubG = new THREE.Group(); hubG.userData.hub = true; scene.add(hubG);
hubG.add(malla(new THREE.CylinderGeometry(1.9, 2.2, 0.7, 40), mat(cMa), 0, 0.35));
hubG.add(malla(new THREE.CylinderGeometry(1.5, 1.5, 0.12, 40), mat(cAm), 0, 0.76, 0, false));
const cristal = malla(new THREE.OctahedronGeometry(1.05, 0), mat(cRo, {flatShading: true, emissive: new THREE.Color(cRo), emissiveIntensity: 0.35, roughness: 0.3, metalness: 0.15}), 0, 2.6); hubG.add(cristal);
const anillo = malla(new THREE.TorusGeometry(1.6, 0.06, 8, 60).rotateX(Math.PI / 2), mat(cAm, {emissive: new THREE.Color(cAm), emissiveIntensity: 0.5}), 0, 2.6, 0, false); hubG.add(anillo);
const hubNombre = etiqueta("💎 Hub de Vida", {fondo: cAm, tam: 46, alto: 0.7}); hubNombre.position.set(0, 4.35, 0); hubG.add(hubNombre);
let hubCifra = null;
function cifraHub() { if (hubCifra) { hubG.remove(hubCifra); hubCifra.material.map.dispose(); }
  const H = hoy(), n = tareas().filter(x => !x.hecha && x.d === H).length; hubCifra = etiqueta(n ? `${n} ${n === 1 ? "cosa" : "cosas"} para hoy` : "Hoy: día libre ✨", {tam: 36, alto: 0.48}); hubCifra.position.set(0, 3.75, 0); hubG.add(hubCifra); }

/* agentes */
const mundoAg = new THREE.Group(); scene.add(mundoAg);
let figuras = [], lazos = [];
function robot(a) {
  const g = new THREE.Group(), cuerpo = new THREE.Group(), c = new THREE.Color(a.color); g.add(cuerpo);
  const brillo = malla(new THREE.TorusGeometry(0.95, 0.07, 8, 40).rotateX(Math.PI / 2), mat(c, {emissive: c, emissiveIntensity: 0.3}), 0, 0.06, 0, false); g.add(brillo);
  g.add(malla(new THREE.CylinderGeometry(0.85, 0.95, 0.12, 32), mat(cCr), 0, 0.06, 0, false));
  cuerpo.add(malla(new THREE.CapsuleGeometry(0.48, 0.45, 8, 18), mat(c), 0, 1.0));
  cuerpo.add(malla(new THREE.CircleGeometry(0.17, 20), mat(cCr), 0, 1.05, 0.49, false));
  const cabeza = new THREE.Group(); cabeza.position.y = 2.0; cuerpo.add(cabeza);
  cabeza.add(malla(new THREE.SphereGeometry(0.58, 28, 20).scale(1.18, 0.92, 1), mat(cCr, {roughness: 0.5})));
  cabeza.add(malla(new THREE.SphereGeometry(0.47, 24, 16).scale(1.1, 0.72, 0.35), mat(cMa, {roughness: 0.3}), 0, -0.02, 0.43, false));
  const ojos = [-0.17, 0.17].map(x => { const o = malla(new THREE.SphereGeometry(0.075, 12, 10).scale(1, 1.25, 0.5), mat(c, {emissive: c, emissiveIntensity: 1.2}), x, 0.02, 0.58, false); cabeza.add(o); return o; });
  cabeza.add(malla(new THREE.TorusGeometry(0.07, 0.022, 6, 16, Math.PI).rotateZ(Math.PI), mat(c, {emissive: c, emissiveIntensity: 1}), 0, -0.13, 0.59, false));
  [-0.72, 0.72].forEach(x => cabeza.add(malla(new THREE.CylinderGeometry(0.12, 0.12, 0.16, 14).rotateZ(Math.PI / 2), mat(c), x, 0, 0)));
  cabeza.add(malla(new THREE.CylinderGeometry(0.025, 0.025, 0.35, 6), mat(cMa), 0, 0.68, 0, false));
  const antena = malla(new THREE.SphereGeometry(0.1, 12, 10), mat(c, {emissive: c, emissiveIntensity: 0.8}), 0, 0.88, 0, false); cabeza.add(antena);
  const brazos = [-1, 1].map(s => { const h = new THREE.Group(); h.position.set(0.58 * s, 1.35, 0); h.add(malla(new THREE.CapsuleGeometry(0.12, 0.42, 6, 10), mat(c), 0, -0.3, 0)); h.rotation.z = 0.25 * s; cuerpo.add(h); return h; });
  const icono = emojiSprite(a.emoji, 0.85); icono.position.y = 3.35; g.add(icono);
  const nombre = etiqueta(a.nombre, {tam: 40, alto: 0.46}); nombre.position.y = 2.95 + 0.9; g.add(nombre);
  const n = pendientes(a.id).length; let globo = null;
  if (n) { globo = etiqueta(String(n), {fondo: cRo, tam: 44, alto: 0.42}); globo.position.set(0.75, 2.75, 0); g.add(globo); }
  // escritorio con portátil
  const mesa = new THREE.Group(); mesa.position.set(1.55, 0, 0.2); g.add(mesa);
  mesa.add(malla(new THREE.BoxGeometry(1.1, 0.08, 0.7), mat(cCr), 0, 0.72));
  [[-0.48, -0.28], [0.48, -0.28], [-0.48, 0.28], [0.48, 0.28]].forEach(([x, z]) => mesa.add(malla(new THREE.CylinderGeometry(0.035, 0.035, 0.7, 6), mat(cMa), x, 0.36, z)));
  mesa.add(malla(new THREE.BoxGeometry(0.55, 0.03, 0.38), mat(cMa), 0, 0.78, 0.05));
  const pant = malla(new THREE.BoxGeometry(0.55, 0.36, 0.03), mat(cMa), 0, 0.97, -0.14); pant.rotation.x = -0.25; mesa.add(pant);
  const luz = malla(new THREE.PlaneGeometry(0.48, 0.3), mat(c, {emissive: c, emissiveIntensity: 0.9}), 0, 0.97, -0.12, false); luz.rotation.x = -0.25; mesa.add(luz);
  g.traverse(o => o.userData.ag = a.id);
  return {g, cuerpo, cabeza, ojos, brazos, antena, brillo, icono, globo, n, fase: azar() * 6};
}
function actualizarMundo() {
  resumen(); if (!renderer) return; cifraHub();
  figuras.forEach(f => mundoAg.remove(f.g)); lazos.forEach(l => { mundoAg.remove(l.tubo); mundoAg.remove(l.chispa); });
  figuras = []; lazos = [];
  const ags = agentes(), R = 7.2;
  ags.forEach((a, i) => {
    const ang = i / ags.length * Math.PI * 2 + Math.PI / 2, f = robot(a);
    f.g.position.set(Math.cos(ang) * R, 0, Math.sin(ang) * R); f.g.rotation.y = Math.PI / 2 - ang; f.ang = ang; f.id = a.id;
    mundoAg.add(f.g); figuras.push(f);
    const ini = new THREE.Vector3(Math.cos(ang) * (R - 1), 0.15, Math.sin(ang) * (R - 1)), fin = new THREE.Vector3(Math.cos(ang) * 2.1, 0.75, Math.sin(ang) * 2.1);
    const curva = new THREE.QuadraticBezierCurve3(ini, ini.clone().lerp(fin, 0.5).setY(2.2), fin);
    const tubo = new THREE.Mesh(new THREE.TubeGeometry(curva, 40, 0.045, 6), mat(a.color, {transparent: true, opacity: 0.55, emissive: new THREE.Color(a.color), emissiveIntensity: 0.4}));
    const chispa = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), mat(a.color, {emissive: new THREE.Color(a.color), emissiveIntensity: 1.2}));
    mundoAg.add(tubo, chispa); lazos.push({tubo, chispa, curva, fase: i / ags.length, ida: f.n > 0});
  });
}

/* volar hacia un agente */
let vuelo = null;
function volar(id) {
  if (!renderer) return;
  const f = figuras.find(x => x.id === id);
  if (!f) { vuelo = {cam: new THREE.Vector3(0, 15, lejos()), obj: new THREE.Vector3(0, 1, 0)}; controls.autoRotate = true; return; }
  controls.autoRotate = false;
  const fuera = new THREE.Vector3(Math.cos(f.ang), 0, Math.sin(f.ang)), pos = f.g.position.clone(), movil = innerWidth < 700;
  vuelo = {obj: pos.clone().setY(movil ? 0.6 : 1.7).add(new THREE.Vector3(0, 0, 0)), cam: pos.clone().add(fuera.multiplyScalar(movil ? 8.5 : 6.5)).setY(movil ? 5.5 : 4)};
  if (!movil) { const lado = new THREE.Vector3(-Math.sin(f.ang), 0, Math.cos(f.ang)); vuelo.obj.add(lado.clone().multiplyScalar(-1.2)); vuelo.cam.add(lado.multiplyScalar(-1.2)); }
}
const fiestas = [];
function celebrar(id) {
  const f = figuras.find(x => x.id === id); if (!f || !renderer) return;
  for (let i = 0; i < 18; i++) { const m = malla(new THREE.BoxGeometry(0.09, 0.09, 0.02), mat([cRo, cAm, cVi, "#ffffff"][i % 4]), 0, 0, 0, false);
    m.position.copy(f.g.position).setY(3.2); m.userData.v = new THREE.Vector3((azar() - 0.5) * 0.12, 0.09 + azar() * 0.08, (azar() - 0.5) * 0.12); m.userData.vida = 70; scene.add(m); fiestas.push(m); }
}

/* tocar */
const ray = new THREE.Raycaster(), punto = new THREE.Vector2(); let abajo = null;
function tocado(e) {
  const r = renderer.domElement.getBoundingClientRect(); punto.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
  ray.setFromCamera(punto, camera); const hit = ray.intersectObjects([mundoAg, hubG], true).find(h => h.object.userData.ag || h.object.parent);
  if (!hit) return null; let o = hit.object; while (o && !o.userData.ag && !o.userData.hub) o = o.parent; return o ? (o.userData.ag ? {ag: o.userData.ag} : o.userData.hub ? {hub: true} : null) : null;
}
if (renderer) {
  const el = renderer.domElement;
  el.addEventListener("pointerdown", e => abajo = {x: e.clientX, y: e.clientY});
  el.addEventListener("pointerup", e => { if (!abajo || Math.hypot(e.clientX - abajo.x, e.clientY - abajo.y) > 7) return; abajo = null; const t = tocado(e);
    if (t?.ag) verAgente(t.ag); else if (t?.hub) { elegido = null; mostrar(pHub()); vuelo = {cam: new THREE.Vector3(0, 7, 9), obj: new THREE.Vector3(0, 2, 0)}; controls.autoRotate = false; } });
  let ult = 0; el.addEventListener("pointermove", e => { if (e.pointerType !== "mouse" || performance.now() - ult < 80) return; ult = performance.now(); el.style.cursor = tocado(e) ? "pointer" : "grab"; });
  addEventListener("resize", () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
}

/* animación */
const reloj = new THREE.Clock();
function animar() {
  requestAnimationFrame(animar); const t = reloj.getElapsedTime();
  cristal.rotation.y = t * 0.6; cristal.position.y = 2.6 + Math.sin(t * 1.4) * 0.15; anillo.rotation.z = t * 0.4; anillo.position.y = cristal.position.y;
  nubes.rotation.y = t * 0.01;
  figuras.forEach(f => {
    const sel = f.id === elegido, k = t * 2 + f.fase;
    f.cuerpo.position.y = Math.sin(k) * 0.06 + (sel ? 0.12 : 0); f.icono.position.y = 3.35 + Math.sin(k + 1) * 0.08;
    f.cabeza.rotation.y = Math.sin(t * 0.7 + f.fase) * 0.25; f.cabeza.rotation.z = sel ? Math.sin(t * 3) * 0.08 : 0;
    const parpadeo = (t + f.fase) % 4 < 0.12 ? 0.15 : 1; f.ojos.forEach(o => o.scale.y = parpadeo);
    f.brazos[1].rotation.z = sel ? -2.4 + Math.sin(t * 9) * 0.35 : 0.25 + Math.sin(k) * 0.05;
    f.brazos[0].rotation.x = Math.sin(k * 0.5) * 0.1;
    f.antena.material.emissiveIntensity = f.n ? 0.6 + Math.sin(t * 5) * 0.5 : 0.5;
    f.brillo.material.emissiveIntensity = sel ? 0.9 + Math.sin(t * 4) * 0.3 : f.n ? 0.45 + Math.sin(t * 3) * 0.2 : 0.25;
    if (f.globo) f.globo.position.y = 2.75 + Math.abs(Math.sin(t * 3 + f.fase)) * 0.12;
  });
  lazos.forEach(l => { const u = (t * 0.22 + l.fase) % 1; l.chispa.position.copy(l.curva.getPoint(l.ida ? 1 - u : u)); });
  for (let i = fiestas.length - 1; i >= 0; i--) { const m = fiestas[i]; m.position.add(m.userData.v); m.userData.v.y -= 0.004; m.rotation.x += 0.2; m.rotation.y += 0.15;
    if (--m.userData.vida <= 0) { scene.remove(m); fiestas.splice(i, 1); } }
  if (vuelo) { camera.position.lerp(vuelo.cam, 0.06); controls.target.lerp(vuelo.obj, 0.08); if (camera.position.distanceTo(vuelo.cam) < 0.05) vuelo = null; }
  controls.update(); renderer.render(scene, camera);
}

(document.fonts?.ready || Promise.resolve()).then(() => {
  actualizarMundo(); if (renderer) animar();
  if (!hub.eventos && !hub.c) aviso("Abre tu Hub en este dispositivo para que tus agentes vean tus datos");
  const p = new URLSearchParams(location.search).get("agente"); if (p && agente(p)) verAgente(p);
});

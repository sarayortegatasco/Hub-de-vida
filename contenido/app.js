/* Planeador de Contenido · PWA sin compilación. Datos en localStorage "contenido1" + Supabase (tabla contenido_datos). */
"use strict";
{
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const pad = n => String(n).padStart(2, "0");
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const hoy = () => iso(new Date());
const deISO = s => { const [a, m, d] = s.split("-").map(Number); return new Date(a, m - 1, d); };
const sumar = (s, n) => { const d = deISO(s); d.setDate(d.getDate() + n); return iso(d); };
const lunes = s => { const d = deISO(s); const w = (d.getDay() + 6) % 7; d.setDate(d.getDate() - w); return iso(d); };
const fLarga = s => deISO(s).toLocaleDateString("es-CO", {weekday: "long", day: "numeric", month: "long"});
const fCorta = s => s ? deISO(s).toLocaleDateString("es-CO", {day: "numeric", month: "short"}) : "Sin fecha";
const MESES = ["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];
const DIAS = ["Lun","Mar","Mié","Jue","Vie","Sáb","Dom"];
const num = n => (+n || 0).toLocaleString("es-CO");
const corto = n => { n = +n || 0; return n >= 1e6 ? (n / 1e6).toFixed(1).replace(".0", "") + " M" : n >= 1e3 ? (n / 1e3).toFixed(1).replace(".0", "") + " K" : String(n); };

/* ---------- iconos (trazos simples) ---------- */
const P = {
  inicio: "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z",
  calendario: "M4 5h16v15H4zM4 10h16M8 3v4M16 3v4",
  feed: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  tablero: "M4 4h4v16H4zM10 4h4v10h-4zM16 4h4v13h-4z",
  ideas: "M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z",
  guiones: "M6 3h9l4 4v14H6zM14 3v5h5M9 12h7M9 16h7",
  ganchos: "M12 3v10a4 4 0 1 1-4-4M12 3l4 3",
  audios: "M9 18V5l11-2v13M9 18a3 3 0 1 1-3-3 3 3 0 0 1 3 3zM20 16a3 3 0 1 1-3-3 3 3 0 0 1 3 3z",
  pilares: "M4 20h16M6 20V9M10 20V9M14 20V9M18 20V9M3 9l9-5 9 5z",
  metricas: "M4 20V10M10 20V4M16 20v-7M22 20H2",
  recursos: "M4 5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2zM4 21V5M8 7h6",
  ajustes: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z",
  mas: "M12 5v14M5 12h14",
  menu: "M4 7h16M4 12h16M4 17h16",
  video: "M5 5l14 7-14 7z",
  carrusel: "M7 6h10v12H7zM3 8v8M21 8v8",
  foto: "M4 5h16v14H4zM4 15l5-5 4 4 3-3 4 4",
  buscar: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-5-5",
  copiar: "M8 8h11v13H8zM5 16V3h11",
  izq: "M15 5l-7 7 7 7", der: "M9 5l7 7-7 7"
};
const ico = (k, cls = "") => `<span class="ic ${cls}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${P[k] || P.mas}"/></svg></span>`;

/* ---------- datos ---------- */
const CLAVE = "contenido1";
const VACIO = () => ({v: 1, posts: [], ideas: [], pilares: BIB.pilaresBase.map(p => ({...p})), favs: {g: [], s: [], a: [], i: []},
  misGanchos: [], misAudios: [], misGuiones: [], misHashtags: [], seguidores: [], borrados: {},
  ajustes: {nombre: "", usuario: "", bio: "", foto: "", meta: 5, metaSeg: 100000, plats: ["ig", "tt", "yt", "li"], feedPlat: "ig"}});
let db;
try { db = Object.assign(VACIO(), JSON.parse(localStorage.getItem(CLAVE) || "null") || {}); } catch { db = VACIO(); }
db.ajustes = {...VACIO().ajustes, ...db.ajustes}; db.favs = {...VACIO().favs, ...db.favs};
if (!db.posts.length && !db.ideas.length && !localStorage.getItem(CLAVE)) semilla();
function guardar() { try { localStorage.setItem(CLAVE, JSON.stringify(db)); } catch (e) { aviso("No hay espacio: borra portadas grandes"); } marcarCambio(); }
function borrar(col, id) { const i = db[col].findIndex(x => x.id === id); if (i < 0) return; const [x] = db[col].splice(i, 1); db.borrados[id] = Date.now(); guardar();
  aviso("Eliminado", "Deshacer", () => { db[col].splice(i, 0, x); delete db.borrados[id]; guardar(); pintar(); }); }

function semilla() {
  const h = hoy(), l = lunes(h);
  const ej = [
    ["3 errores que frenan tu crecimiento en Instagram", "p-mkt", "Reel", "guion", 1, "g-err"],
    ["5 IAs gratis para creadoras de contenido", "p-ia", "Carrusel", "grabar", 2, "g-car-edu"],
    ["Detrás de cámaras de un video UGC", "p-ugc", "Reel", "idea", 3, "g-bts"],
    ["Lo que nadie te dice de irte de intercambio", "p-vida", "Reel", "editar", 4, "g-nadie"],
    ["Cómo planeo un mes de contenido en 2 horas", "p-mkt", "Carrusel", "listo", 5, "g-tut"],
    ["Mi setup UGC con poco presupuesto", "p-ugc", "Reel", "publicado", -3, "g-lis"],
    ["Herramienta de IA que edita por mí", "p-ia", "Reel", "publicado", -5, "g-ia"]
  ];
  db.posts = ej.map(([t, pil, f, e, d, g]) => { const pl = BIB.guiones.find(x => x.id === g);
    return {id: uid() + d, titulo: t, pilar: pil, formato: f, estado: e, fecha: sumar(l, d + 1), hora: "19:00", plats: ["ig", "tt"], gancho: "", plantilla: g, partes: pl ? pl.p.map(() => "") : [], guion: "", caption: "", hashtags: "", cta: "", audio: "", portada: "", notas: "", check: {}, met: e === "publicado" ? {vistas: d === -3 ? 12400 : 8300, likes: d === -3 ? 980 : 640, com: 54, guar: 210, comp: 88, seg: 61, alc: 10200} : {}, ejemplo: true, creado: Date.now(), mod: Date.now()}; });
  db.ideas = [{id: uid(), t: "Reto: 30 días publicando con ayuda de IA", pilar: "p-ia", creado: Date.now()}, {id: uid() + "b", t: "Diferencias culturales Colombia vs México", pilar: "p-vida", creado: Date.now()}];
}

/* ---------- utilidades de datos ---------- */
const est = id => BIB.estados.find(e => e[0] === id) || BIB.estados[0];
const pil = id => db.pilares.find(p => p.id === id);
const colorPil = id => pil(id)?.color || "#E7EAF1";
const platN = id => (BIB.plataformas.find(p => p[0] === id) || [id, id])[1];
const todosGanchos = () => [...BIB.ganchos.map((g, i) => ({id: "b" + i, cat: g[0], t: g[1]})), ...db.misGanchos.map(g => ({...g, mio: true}))];
const todosAudios = () => [...BIB.audios.map((a, i) => ({id: "a" + i, n: a[0], a: a[1], mood: a[2], uso: a[3]})), ...db.misAudios.map(a => ({...a, mio: true}))];
const todasPlantillas = () => [...BIB.guiones, ...db.misGuiones.map(g => ({...g, mio: true}))];
const tipoIco = f => /Carrusel|LinkedIn/.test(f) ? "carrusel" : /Post foto|Pin/.test(f) ? "foto" : "video";
const postsDe = d => db.posts.filter(p => p.fecha === d).sort((a, b) => (a.hora || "").localeCompare(b.hora || ""));
const especiales = d => { const md = d.slice(5); return [...BIB.fechas.filter(f => f[0] === md).map(f => f[1]), ...(BIB.fechasMoviles[d.slice(0, 4)] || []).filter(f => f[0] === d).map(f => f[1])]; };
const azarDia = (arr, sal = 0) => { const d = deISO(hoy()); const n = Math.floor(d / 864e5) + sal; return arr[((n % arr.length) + arr.length) % arr.length]; };
const rellenar = (t, tema) => tema ? t.replace(/\[tema\]/g, tema) : t;
function nuevoPost(extra = {}) {
  return {id: uid(), titulo: "", pilar: db.pilares[0]?.id || "", formato: "Reel", estado: "idea", fecha: "", hora: "", plats: [db.ajustes.feedPlat || "ig"], gancho: "", plantilla: "", partes: [], guion: "", caption: "", hashtags: "", cta: "", audio: "", portada: "", notas: "", check: {}, met: {}, creado: Date.now(), mod: Date.now(), ...extra};
}

/* ---------- navegación ---------- */
const SECC = [
  ["Planear", [["inicio", "Inicio"], ["calendario", "Calendario"], ["feed", "Vista del feed"], ["tablero", "Producción"]]],
  ["Crear", [["ideas", "Ideas"], ["guiones", "Guiones virales"], ["ganchos", "Ganchos"], ["audios", "Canciones y audios"]]],
  ["Crecer", [["pilares", "Pilares"], ["metricas", "Métricas"], ["recursos", "Recursos"], ["ajustes", "Ajustes"]]]
];
const NOMBRES = Object.fromEntries(SECC.flatMap(g => g[1]));
const BARRA = [["inicio", "Inicio"], ["calendario", "Calendario"], ["feed", "Feed"], ["tablero", "Producción"], ["mas", "Más"]];
let actual = (location.hash.slice(1) in NOMBRES) ? location.hash.slice(1) : "inicio";
const ui = {mes: hoy().slice(0, 7), calModo: "mes", semana: lunes(hoy()), ideasTab: "mias", ideaCat: "", gCat: "", gBus: "", tema: "", aMood: "", aBus: "", sCat: "", feedTodo: false, feedTT: false, metDias: 30, recTab: "ctas", gen: null};

function pintarMenu() {
  $("#menu").innerHTML = SECC.map(([g, it]) => `<div class="grupo">${g}</div>` + it.map(([id, n]) => `<button data-act="ir" data-id="${id}" class="${id === actual ? "on" : ""}">${ico(id)}${n}</button>`).join("")).join("");
  $("#barra").innerHTML = BARRA.map(([id, n]) => `<button data-act="${id === "mas" ? "mas" : "ir"}" data-id="${id}" class="${id === actual || (id === "mas" && !BARRA.some(b => b[0] === actual)) ? "on" : ""}">${ico(id === "mas" ? "menu" : id)}${n}</button>`).join("");
}
function ir(id) { actual = id; if (location.hash.slice(1) !== id) history.replaceState(null, "", "#" + id); pintar(); scrollTo(0, 0); }
addEventListener("hashchange", () => { const h = location.hash.slice(1); if (h in NOMBRES && h !== actual) { actual = h; pintar(); } });

function pintar() {
  pintarMenu();
  $("#titulo").textContent = NOMBRES[actual];
  $("#fecha").textContent = fLarga(hoy());
  const v = $("#vista");
  v.innerHTML = (VISTAS[actual] || VISTAS.inicio)();
  despues[actual]?.();
  pintarSync();
}

/* =========================================================
   VISTAS
   ========================================================= */
const VISTAS = {};
const despues = {};

/* ---------- Inicio ---------- */
VISTAS.inicio = () => {
  const l = lunes(hoy()), dias = [...Array(7)].map((_, i) => sumar(l, i));
  const sem = db.posts.filter(p => p.fecha >= l && p.fecha <= sumar(l, 6));
  const pubSem = sem.filter(p => p.estado === "publicado").length;
  const pend = db.posts.filter(p => p.estado !== "publicado");
  const proximos = db.posts.filter(p => p.fecha >= hoy() && p.estado !== "publicado").sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora)).slice(0, 5);
  const urgentes = db.posts.filter(p => p.fecha && p.fecha <= sumar(hoy(), 3) && p.fecha >= hoy() && ["idea", "guion", "grabar", "editar"].includes(p.estado));
  const sinFecha = db.posts.filter(p => !p.fecha && p.estado !== "publicado").length;
  const g = azarDia(todosGanchos()), idea = azarDia(BIB.ideas, 7), au = azarDia(BIB.audios, 3), gu = azarDia(BIB.guiones, 2);
  return `
  <section class="hero">
    <div class="hero-top"><div><h2>Esta semana: ${sem.length} ${sem.length === 1 ? "publicación" : "publicaciones"} planeadas</h2>
      <p>${pubSem} publicadas de tu meta de ${db.ajustes.meta}. ${urgentes.length ? `${urgentes.length} por terminar en los próximos 3 días.` : "Nada urgente en los próximos 3 días."}</p></div>
      <button class="btn" data-act="nuevo">${ico("mas")}Nuevo post</button></div>
    <div class="semana">${dias.map((d, i) => `<div class="dia-s ${d === hoy() ? "hoy" : ""}"><b>${DIAS[i]} ${deISO(d).getDate()}</b>
      ${postsDe(d).map(p => `<button class="post-mini" data-act="editar" data-id="${p.id}"><span class="punto" style="background:${colorPil(p.pilar)}"></span>${esc(p.titulo || "Sin título")}</button>`).join("")}
      <button class="mas" data-act="nuevo" data-fecha="${d}" aria-label="Añadir el ${d}">+</button></div>`).join("")}</div>
    <div class="stats">
      <div class="stat"><span class="num">${pend.length}</span><small>en producción</small></div>
      <div class="stat"><span class="num">${db.ideas.length}</span><small>ideas guardadas</small></div>
      <div class="stat"><span class="num">${sinFecha}</span><small>sin fecha asignada</small></div>
      <div class="stat"><span class="num">${db.posts.filter(p => p.estado === "publicado").length}</span><small>publicados</small></div>
    </div>
  </section>
  <section class="t s4"><h2>Próximas publicaciones <button class="btn mini bl" data-act="ir" data-id="calendario">Calendario</button></h2>
    <div class="lista">${proximos.map(itemPost).join("") || `<p class="vacio">No hay nada programado. Toca «Nuevo post» o usa una idea del banco.</p>`}</div></section>
  <section class="t s4"><h2>Estado de producción</h2>${barrasEstados()}</section>
  <section class="t s4"><h2>Balance de pilares <button class="btn mini bl" data-act="ir" data-id="pilares">Ver</button></h2>${barrasPilares(30)}</section>
  <section class="t am s6"><h2>Gancho del día</h2><p class="gancho" style="font-family:Fredoka;font-size:1.35rem;line-height:1.25">${esc(g.t)}</p>
    <p class="sub" style="margin:6px 0 12px">${esc(BIB.catGanchos[g.cat] || "Mío")} · Úsalo con el guion «${esc(gu.n)}»</p>
    <div class="fila"><button class="btn bl" data-act="usar-gancho" data-t="${esc(g.t)}" data-g="${gu.id}">Crear post con este gancho</button><button class="btn cr" data-act="copiar" data-t="${esc(g.t)}">${ico("copiar")}Copiar</button></div></section>
  <section class="t ro s6"><h2>Idea del día</h2><p style="font-family:Fredoka;font-size:1.35rem;line-height:1.25">${esc(idea[1])}</p>
    <p class="sub" style="margin:6px 0 12px">${esc(BIB.catIdeas[idea[0]])} · Canción sugerida: ${esc(au[0])} (${esc(au[1])})</p>
    <div class="fila"><button class="btn bl" data-act="planear-idea" data-t="${esc(idea[1])}">Planear esta idea</button><button class="btn cr" data-act="ir" data-id="ideas">Generador de ideas</button></div></section>`;
};
const itemPost = p => `<button class="item" data-act="editar" data-id="${p.id}"><span class="miniatura" style="${p.portada ? `background-image:url(${p.portada})` : `background:${colorPil(p.pilar)}`}">${p.portada ? "" : ico(tipoIco(p.formato))}</span>
  <span class="tx"><b>${esc(p.titulo || "Sin título")}</b><small>${fCorta(p.fecha)}${p.hora ? " · " + p.hora : ""} · ${esc(p.formato)} · ${esc(est(p.estado)[1])}</small></span></button>`;
function barrasEstados() {
  const tot = db.posts.length || 1;
  return `<div class="barras">${BIB.estados.map(([id, n, c]) => { const k = db.posts.filter(p => p.estado === id).length;
    return `<div class="barra-f"><div class="fila entre"><b>${n}</b><span>${k}</span></div><div class="pista"><div class="relleno" style="width:${k / tot * 100}%;background:${c}"></div></div></div>`; }).join("")}</div>`;
}
function distribucion(dias) {
  const desde = sumar(hoy(), -dias), hasta = sumar(hoy(), dias);
  const ps = db.posts.filter(p => p.fecha && p.fecha >= desde && p.fecha <= hasta);
  const tot = ps.length || 1;
  return db.pilares.map(pl => ({...pl, k: ps.filter(p => p.pilar === pl.id).length, pct: Math.round(ps.filter(p => p.pilar === pl.id).length / tot * 100)}));
}
function barrasPilares(dias) {
  if (!db.pilares.length) return `<p class="vacio">Crea tus pilares en la sección Pilares.</p>`;
  return `<div class="barras">${distribucion(dias).map(p => `<div class="barra-f"><div class="fila entre"><span class="fila"><span class="punto" style="background:${p.color}"></span><b>${esc(p.n)}</b></span><span>${p.pct}% <small class="sub">meta ${p.meta}%</small></span></div>
    <div class="pista"><div class="relleno" style="width:${p.pct}%;background:${p.color}"></div><div class="meta" style="left:${Math.min(99, p.meta)}%"></div></div></div>`).join("")}</div>
    <p class="sub" style="margin-top:8px">Publicaciones con fecha en ±${dias} días. La raya vino marca tu meta.</p>`;
}

/* ---------- Calendario ---------- */
VISTAS.calendario = () => {
  const cab = `<div class="cal-cab"><div class="fila"><button class="btn-icono" data-act="cal-mover" data-n="-1" aria-label="Anterior">${ico("izq")}</button>
    <h2 style="margin:0">${ui.calModo === "mes" ? `${MESES[+ui.mes.slice(5) - 1]} ${ui.mes.slice(0, 4)}` : `Semana del ${fCorta(ui.semana)}`}</h2>
    <button class="btn-icono" data-act="cal-mover" data-n="1" aria-label="Siguiente">${ico("der")}</button><button class="btn mini bl" data-act="cal-hoy">Hoy</button></div>
    <div class="fila"><div class="chips"><button class="chip ${ui.calModo === "mes" ? "on" : ""}" data-act="cal-modo" data-m="mes">Mes</button><button class="chip ${ui.calModo === "semana" ? "on" : ""}" data-act="cal-modo" data-m="semana">Semana</button></div>
    <button class="btn" data-act="nuevo">${ico("mas")}Nuevo</button></div></div>`;
  const leyenda = `<div class="fila" style="margin-top:12px">${db.pilares.map(p => `<span class="fila" style="gap:4px"><span class="punto" style="background:${p.color}"></span><small>${esc(p.n)}</small></span>`).join("")}<small class="sub">· Arrastra un post a otro día para moverlo.</small></div>`;
  if (ui.calModo === "semana") {
    const dias = [...Array(7)].map((_, i) => sumar(ui.semana, i));
    return `<section class="t s12">${cab}<div class="cal-semana">${dias.map((d, i) => `<div class="col-s ${d === hoy() ? "hoy" : ""}"><h3>${DIAS[i]} ${deISO(d).getDate()}</h3>
      ${especiales(d).map(e => `<span class="especial">${esc(e)}</span>`).join("")}
      <div class="zona chips-dia" data-fecha="${d}" style="min-height:120px;gap:8px">${postsDe(d).map(tarjetaPost).join("")}</div>
      <button class="btn mini cr" data-act="nuevo" data-fecha="${d}">+ Añadir</button></div>`).join("")}</div>${leyenda}</section>${sinFechaCard()}`;
  }
  const [a, m] = ui.mes.split("-").map(Number), ini = lunes(`${a}-${pad(m)}-01`);
  const celdas = [...Array(42)].map((_, i) => sumar(ini, i));
  const recortar = celdas.slice(35).every(d => +d.slice(5, 7) !== m) ? celdas.slice(0, 35) : celdas;
  return `<section class="t s12">${cab}<div class="cal">${DIAS.map(d => `<div class="nd">${d}</div>`).join("")}
    ${recortar.map(d => `<div class="celda ${+d.slice(5, 7) !== m ? "fuera" : ""} ${d === hoy() ? "hoy" : ""}" data-act="celda" data-fecha="${d}">
      <div class="n"><span>${deISO(d).getDate()}</span></div>${especiales(d).map(e => `<span class="especial">${esc(e)}</span>`).join("")}
      <div class="chips-dia" data-fecha="${d}">${postsDe(d).map(p => `<div class="pc ${p.estado === "publicado" ? "pub" : ""}" data-act="editar" data-id="${p.id}" style="background:${colorPil(p.pilar)}${["#14213D", "#7B1E3A"].includes(colorPil(p.pilar)) ? ";color:#FFFEF7" : ""}"><span class="punto" style="background:${est(p.estado)[2]}"></span><span>${esc(p.titulo || "Sin título")}</span></div>`).join("")}</div></div>`).join("")}</div>${leyenda}</section>${sinFechaCard()}`;
};
const tarjetaPost = p => `<div class="tarjeta-post" data-act="editar" data-id="${p.id}" style="border-left:8px solid ${colorPil(p.pilar)}"><b>${esc(p.titulo || "Sin título")}</b>
  <div class="fila"><span class="etq" style="background:${est(p.estado)[2]}${p.estado === "publicado" ? ";color:#FFFEF7" : ""}">${est(p.estado)[1]}</span><span class="etq">${esc(p.formato)}</span>${p.hora ? `<small>${p.hora}</small>` : ""}</div></div>`;
function sinFechaCard() {
  const s = db.posts.filter(p => !p.fecha && p.estado !== "publicado");
  return `<section class="t s12 cr"><h2>Sin fecha (${s.length}) <small class="sub">Arrástralos a un día del calendario</small></h2><div class="chips-dia fila" data-fecha="" style="gap:8px;align-items:stretch">${s.map(tarjetaPost).join("") || `<p class="vacio">Todo tiene fecha.</p>`}</div></section>`;
}
despues.calendario = () => {
  if (!window.Sortable) return;
  $$(".chips-dia").forEach(z => Sortable.create(z, {group: "cal", animation: 150, ghostClass: "fantasma", delay: 180, delayOnTouchOnly: true,
    onEnd: e => { const p = db.posts.find(x => x.id === e.item.dataset.id); const f = e.to.dataset.fecha;
      if (p && p.fecha !== f) { p.fecha = f; p.mod = Date.now(); guardar(); aviso(f ? "Movido al " + fCorta(f) : "Quitada la fecha"); } setTimeout(pintar, 0); }}));
};

/* ---------- Vista del feed ---------- */
VISTAS.feed = () => {
  const a = db.ajustes, plat = a.feedPlat || "ig";
  const enFeed = p => p.plats?.includes(plat) && (ui.feedTodo || (plat === "ig" ? /Reel|Carrusel|Post foto/.test(p.formato) : !/Stories|Live/.test(p.formato)));
  const ps = db.posts.filter(enFeed).sort((x, y) => ((y.fecha || "9999") + (y.hora || "")).localeCompare((x.fecha || "9999") + (x.hora || "")));
  const pub = ps.filter(p => p.estado === "publicado").length;
  const tt = plat === "tt" || plat === "yt";
  const huecos = (3 - ps.length % 3) % 3;
  return `<section class="t s12">
    <div class="fila entre" style="margin-bottom:14px"><div class="chips">${a.plats.map(p => `<button class="chip ${p === plat ? "on" : ""}" data-act="feed-plat" data-p="${p}">${esc(platN(p))}</button>`).join("")}</div>
      <label class="chip" style="display:inline-flex;gap:6px;align-items:center"><input type="checkbox" data-act="feed-todo" ${ui.feedTodo ? "checked" : ""}>Incluir todos los formatos</label></div>
    <div class="perfil" style="max-width:620px;margin:0 auto 14px"><div class="avatar" style="${a.foto ? `background-image:url(${a.foto})` : ""}">${a.foto ? "" : esc((a.nombre || "Tú")[0])}</div>
      <div><b style="font-size:1.1rem">${esc(a.usuario ? "@" + a.usuario.replace(/^@/, "") : "@tu_usuario")}</b>
      <div class="cifras"><span><b>${ps.length}</b>posts</span><span><b>${corto(ultimoSeg(plat))}</b>seguidores</span><span><b>${pub}</b>publicados</span></div>
      <div><b>${esc(a.nombre || "Tu nombre")}</b><p class="sub" style="white-space:pre-line">${esc(a.bio || "Escribe tu bio en Ajustes para ver cómo queda.")}</p></div></div></div>
    <div class="grid-feed ${tt ? "tt" : ""}" id="grid-feed">${ps.map(p => `<button class="tile ${p.portada ? "foto" : ""}" data-act="editar" data-id="${p.id}" style="${p.portada ? `background-image:url(${p.portada})` : `background:${colorPil(p.pilar)}`};${!p.portada && ["#14213D", "#7B1E3A"].includes(colorPil(p.pilar)) ? "color:#FFFEF7" : ""}">
      <span class="badge etq" style="background:${est(p.estado)[2]}${p.estado === "publicado" ? ";color:#FFFEF7" : ""}">${p.estado === "publicado" ? "Publicado" : fCorta(p.fecha)}</span><span class="tipo">${ico(tipoIco(p.formato))}</span>
      <span class="tt-t">${esc(p.titulo || "Sin título")}</span></button>`).join("")}${[...Array(huecos)].map(() => `<button class="tile vacia" data-act="nuevo">+ Añadir</button>`).join("")}
      ${ps.length ? "" : `<button class="tile vacia" data-act="nuevo">+ Primer post</button>`}</div>
    <p class="sub" style="text-align:center;margin-top:12px">Así se verá tu perfil: lo más nuevo arriba. Sube portadas en cada post y arrastra las casillas para cambiar el orden (se intercambian las fechas).</p></section>`;
};
const ultimoSeg = plat => { const r = db.seguidores.filter(s => s.plat === plat).sort((a, b) => b.fecha.localeCompare(a.fecha))[0]; return r ? r.n : 0; };
despues.feed = () => {
  const g = $("#grid-feed"); if (!g || !window.Sortable) return;
  Sortable.create(g, {animation: 150, ghostClass: "fantasma", delay: 180, delayOnTouchOnly: true, filter: ".vacia",
    onEnd: () => { const ids = $$(".tile[data-id]", g).map(t => t.dataset.id), ps = ids.map(id => db.posts.find(p => p.id === id));
      const fechas = ps.map(p => [p.fecha, p.hora]).sort((a, b) => ((b[0] || "9999") + (b[1] || "")).localeCompare((a[0] || "9999") + (a[1] || "")));
      ps.forEach((p, i) => { p.fecha = fechas[i][0]; p.hora = fechas[i][1]; p.mod = Date.now(); }); guardar(); aviso("Orden del feed actualizado"); pintar(); }});
};

/* ---------- Tablero de producción ---------- */
VISTAS.tablero = () => `<div class="barra-filtros"><p class="sub" style="flex:1">Arrastra cada tarjeta a la etapa en la que está. Lo publicado pasa a Métricas.</p><button class="btn" data-act="nuevo">${ico("mas")}Nuevo</button></div>
  <div class="tablero">${BIB.estados.map(([id, n, c]) => { const ps = db.posts.filter(p => p.estado === id).sort((a, b) => (a.fecha || "9999").localeCompare(b.fecha || "9999"));
    const lista = id === "publicado" ? ps.reverse().slice(0, 12) : ps;
    return `<div class="colk" style="background:${id === "publicado" ? "var(--ma2)" : c}"><h3>${n}<span class="etq">${ps.length}</span></h3>
    <div class="zona" data-estado="${id}">${lista.map(p => `<div class="tarjeta-post" data-act="editar" data-id="${p.id}" style="border-left:8px solid ${colorPil(p.pilar)}"><b>${esc(p.titulo || "Sin título")}</b>
      <small>${fCorta(p.fecha)} · ${esc(p.formato)}</small><div class="fila">${(p.plats || []).map(x => `<span class="etq">${esc(platN(x))}</span>`).join("")}</div></div>`).join("")}</div>
    <button class="btn mini cr" data-act="nuevo" data-estado="${id}">+ Añadir</button></div>`; }).join("")}</div>`;
despues.tablero = () => {
  if (!window.Sortable) return;
  $$(".colk .zona").forEach(z => Sortable.create(z, {group: "tab", animation: 150, ghostClass: "fantasma", delay: 180, delayOnTouchOnly: true,
    onEnd: e => { const p = db.posts.find(x => x.id === e.item.dataset.id), s = e.to.dataset.estado;
      if (p && p.estado !== s) { p.estado = s; if (s === "publicado" && !p.fecha) p.fecha = hoy(); p.mod = Date.now(); guardar(); if (s === "publicado") aviso("¡Publicado! Anota sus métricas cuando las tengas"); } setTimeout(pintar, 0); }}));
};

/* ---------- Ideas ---------- */
VISTAS.ideas = () => {
  const tab = ui.ideasTab;
  const gen = ui.gen;
  const cab = `<div class="pestanas">${[["mias", `Mis ideas (${db.ideas.length})`], ["banco", `Banco de ideas (${BIB.ideas.length})`]].map(([k, n]) => `<button class="chip ${tab === k ? "on" : ""}" data-act="ideas-tab" data-t="${k}">${n}</button>`).join("")}</div>
  <section class="t ma s12"><h2>Generador de ideas <button class="btn" data-act="generar">Dame una idea</button></h2>
    ${gen ? `<div class="gen"><div><small>Tema</small>${esc(gen.idea)}</div><div><small>Gancho</small>${esc(gen.gancho)}</div><div><small>Estructura</small>${esc(gen.guion.n)} (${esc(gen.guion.d)})</div><div><small>Canción</small>${esc(gen.audio[0])} · ${esc(gen.audio[1])}</div><div><small>Pilar</small>${esc(pil(gen.pilar)?.n || "")}</div></div>
    <div class="fila" style="margin-top:12px"><button class="btn" data-act="gen-planear">Planear esto</button><button class="btn cr" data-act="gen-guardar">Guardar en mis ideas</button></div>` : `<p style="color:var(--am2)">Combina al azar un tema del banco, un gancho, una estructura de guion probada y una canción. Úsalo cuando no sepas qué publicar.</p>`}</section>`;
  if (tab === "mias") return cab + `<section class="t s12"><h2>Anotar idea</h2><form class="f fg" data-form="idea"><label class="campo" style="grid-column:span 2">Idea<input name="t" required placeholder="Ej.: Lo que aprendí en mi primer mes en Puebla"></label>
    <label class="campo">Pilar<select name="pilar">${db.pilares.map(p => `<option value="${p.id}">${esc(p.n)}</option>`).join("")}</select></label><button class="btn">Guardar idea</button></form></section>
    <section class="t s12"><h2>Mis ideas</h2><div class="grid-bib">${db.ideas.slice().reverse().map(i => `<div class="bib" style="border-top:8px solid ${colorPil(i.pilar)}"><p class="gancho">${esc(i.t)}</p><small class="sub">${esc(pil(i.pilar)?.n || "Sin pilar")}</small>
      <div class="pie"><button class="btn mini" data-act="idea-planear" data-id="${i.id}">Planear</button><button class="x" data-act="idea-borrar" data-id="${i.id}" aria-label="Borrar idea">✕</button></div></div>`).join("") || `<p class="vacio">Aún no tienes ideas propias. Anota la primera o toma una del banco.</p>`}</div></section>`;
  const lista = BIB.ideas.filter(i => !ui.ideaCat || i[0] === ui.ideaCat);
  return cab + `<div class="barra-filtros"><div class="chips"><button class="chip ${!ui.ideaCat ? "on" : ""}" data-act="idea-cat" data-c="">Todas</button>${Object.entries(BIB.catIdeas).map(([k, n]) => `<button class="chip ${ui.ideaCat === k ? "on" : ""}" data-act="idea-cat" data-c="${k}">${n}</button>`).join("")}</div></div>
    <section class="t s12"><div class="grid-bib">${lista.map(i => `<div class="bib"><small class="sub">${esc(BIB.catIdeas[i[0]])}</small><p class="gancho">${esc(i[1])}</p>
      <div class="pie"><button class="btn mini" data-act="planear-idea" data-t="${esc(i[1])}">Planear</button><button class="btn mini cr" data-act="idea-copiar-banco" data-t="${esc(i[1])}">A mis ideas</button></div></div>`).join("")}</div></section>`;
};

/* ---------- Guiones ---------- */
VISTAS.guiones = () => {
  const ls = todasPlantillas();
  return `<section class="t am s12"><h2>Esqueletos de guiones virales</h2><p>Estructuras probadas que se repiten en los videos con más vistas: gancho, tensión y cierre. Elige una, rellena cada parte y grábala leyendo en el teleprompter.</p>
    <div class="fila" style="margin-top:10px"><button class="btn bl" data-act="guion-propio">+ Crear mi propia plantilla</button></div></section>
  <section class="t s12"><div class="grid-bib">${ls.map(g => `<div class="bib"><div class="fila entre"><span class="etq">${esc(g.f)}</span><small class="sub">${esc(g.d)}</small></div>
    <p class="gancho">${esc(g.n)}</p><p class="sub">${esc(g.por)}</p>
    <ol style="padding-left:20px;font-size:.9rem">${g.p.map(x => `<li>${esc(x[0])}</li>`).join("")}</ol>
    <div class="pie"><button class="btn mini" data-act="guion-ver" data-id="${g.id}">Ver detalle</button><button class="btn mini ro" data-act="guion-usar" data-id="${g.id}">Usar en un post</button>
    <button class="estrella" data-act="fav" data-k="s" data-id="${g.id}" aria-label="Favorito">${db.favs.s.includes(g.id) ? "★" : "☆"}</button>${g.mio ? `<button class="x" data-act="guion-borrar" data-id="${g.id}" aria-label="Borrar">✕</button>` : ""}</div></div>`).join("")}</div></section>`;
};

/* ---------- Ganchos ---------- */
VISTAS.ganchos = () => {
  const b = ui.gBus.toLowerCase();
  const ls = todosGanchos().filter(g => (!ui.gCat || (ui.gCat === "fav" ? db.favs.g.includes(g.t) : ui.gCat === "mio" ? g.mio : g.cat === ui.gCat)) && (!b || g.t.toLowerCase().includes(b)));
  return `<div class="barra-filtros"><input class="buscar" type="search" data-inp="gBus" value="${esc(ui.gBus)}" placeholder="Buscar gancho…" aria-label="Buscar gancho">
    <input style="flex:1;min-width:180px" data-inp="tema" value="${esc(ui.tema)}" placeholder="Tu tema (rellena [tema])" aria-label="Tu tema"></div>
  <div class="barra-filtros chips"><button class="chip ${!ui.gCat ? "on" : ""}" data-act="g-cat" data-c="">Todos (${todosGanchos().length})</button><button class="chip ${ui.gCat === "fav" ? "on" : ""}" data-act="g-cat" data-c="fav">★ Favoritos</button><button class="chip ${ui.gCat === "mio" ? "on" : ""}" data-act="g-cat" data-c="mio">Míos</button>
    ${Object.entries(BIB.catGanchos).map(([k, n]) => `<button class="chip ${ui.gCat === k ? "on" : ""}" data-act="g-cat" data-c="${k}">${n}</button>`).join("")}</div>
  <section class="t s12"><form class="f fg" data-form="gancho" style="margin-bottom:14px"><label class="campo" style="grid-column:span 2">Añadir mi gancho<input name="t" required placeholder="Un gancho que te funcionó"></label>
    <label class="campo">Tipo<select name="cat">${Object.entries(BIB.catGanchos).map(([k, n]) => `<option value="${k}">${n}</option>`).join("")}</select></label><button class="btn">Guardar</button></form>
    <p class="sub" id="g-cuenta" style="margin-bottom:10px">${ls.length} ganchos</p><div class="grid-bib" id="g-lista">${listaGanchos(ls)}</div></section>`;
};
const listaGanchos = ls => ls.map(g => { const t = rellenar(g.t, ui.tema); return `<div class="bib"><small class="sub">${esc(BIB.catGanchos[g.cat] || "Mío")}</small><p class="gancho">${esc(t)}</p>
  <div class="pie"><button class="btn mini" data-act="usar-gancho" data-t="${esc(t)}">Usar</button><button class="btn mini cr" data-act="copiar" data-t="${esc(t)}">Copiar</button>
  <button class="estrella" data-act="fav" data-k="g" data-id="${esc(g.t)}" aria-label="Favorito">${db.favs.g.includes(g.t) ? "★" : "☆"}</button>${g.mio ? `<button class="x" data-act="mi-borrar" data-col="misGanchos" data-id="${g.id}" aria-label="Borrar">✕</button>` : ""}</div></div>`; }).join("") || `<p class="vacio">Nada con ese filtro.</p>`;

/* ---------- Audios ---------- */
VISTAS.audios = () => {
  const b = ui.aBus.toLowerCase();
  const ls = todosAudios().filter(a => (!ui.aMood || (ui.aMood === "fav" ? db.favs.a.includes(a.n + "|" + a.a) : a.mood === ui.aMood)) && (!b || (a.n + " " + a.a + " " + (a.uso || "")).toLowerCase().includes(b)));
  const q = a => encodeURIComponent(a.n + " " + a.a);
  return `<section class="t ro s12"><h2>Canciones que nunca pasan de moda</h2><p>Organizadas por emoción y por el tipo de video donde mejor funcionan. Toca un enlace para buscarla. ${esc(BIB.notaAudios)}</p></section>
  <div class="barra-filtros"><input class="buscar" type="search" data-inp="aBus" value="${esc(ui.aBus)}" placeholder="Buscar canción, artista o uso…" aria-label="Buscar canción"></div>
  <div class="barra-filtros chips"><button class="chip ${!ui.aMood ? "on" : ""}" data-act="a-mood" data-c="">Todas</button><button class="chip ${ui.aMood === "fav" ? "on" : ""}" data-act="a-mood" data-c="fav">★ Favoritas</button>${Object.entries(BIB.moods).map(([k, n]) => `<button class="chip ${ui.aMood === k ? "on" : ""}" data-act="a-mood" data-c="${k}">${n}</button>`).join("")}</div>
  <section class="t s12"><form class="f fg" data-form="audio" style="margin-bottom:14px"><label class="campo">Canción o audio<input name="n" required placeholder="Nombre"></label><label class="campo">Artista<input name="a"></label>
    <label class="campo">Ánimo<select name="mood">${Object.entries(BIB.moods).map(([k, n]) => `<option value="${k}">${n}</option>`).join("")}</select></label><label class="campo">Para qué<input name="uso" placeholder="Ej.: transiciones de outfit"></label><button class="btn">Añadir</button></form>
  <div class="grid-bib">${ls.map(a => `<div class="bib"><small class="sub">${esc(BIB.moods[a.mood] || "")}</small><p class="gancho">${esc(a.n)}</p><p class="sub">${esc(a.a)}${a.uso ? " · " + esc(a.uso) : ""}</p>
    <div class="pie"><a class="btn mini bl" href="https://open.spotify.com/search/${q(a)}" target="_blank" rel="noopener">Spotify</a><a class="btn mini bl" href="https://www.tiktok.com/search?q=${q(a)}" target="_blank" rel="noopener">TikTok</a><a class="btn mini bl" href="https://www.youtube.com/results?search_query=${q(a)}" target="_blank" rel="noopener">YouTube</a>
    <button class="estrella" data-act="fav" data-k="a" data-id="${esc(a.n + "|" + a.a)}" aria-label="Favorita">${db.favs.a.includes(a.n + "|" + a.a) ? "★" : "☆"}</button>${a.mio ? `<button class="x" data-act="mi-borrar" data-col="misAudios" data-id="${a.id}" aria-label="Borrar">✕</button>` : ""}</div></div>`).join("") || `<p class="vacio">Nada con ese filtro.</p>`}</div></section>`;
};

/* ---------- Pilares ---------- */
VISTAS.pilares = () => {
  const suma = db.pilares.reduce((s, p) => s + (+p.meta || 0), 0);
  return `<section class="t s7"><h2>Tus pilares de contenido</h2><p class="sub" style="margin-bottom:12px">Los 3–5 temas que repites para que tu audiencia sepa qué esperar. Metas: ${suma}% ${suma !== 100 ? "(idealmente suman 100%)" : "✓"}</p>
    <div class="pila">${db.pilares.map(p => `<form class="f fg bib" data-form="pilar" data-id="${p.id}" style="grid-template-columns:auto minmax(0,2fr) 90px auto;align-items:center">
      <input type="color" name="color" value="${p.color}" aria-label="Color" style="width:48px;height:44px;padding:2px">
      <div class="pila"><input name="n" value="${esc(p.n)}" aria-label="Nombre"><input name="desc" value="${esc(p.desc || "")}" placeholder="De qué trata" aria-label="Descripción"></div>
      <label class="campo">Meta %<input name="meta" type="number" min="0" max="100" value="${p.meta}"></label>
      <div class="pila"><button class="btn mini">Guardar</button><button type="button" class="x" data-act="pilar-borrar" data-id="${p.id}" aria-label="Borrar pilar">✕</button></div></form>`).join("")}</div>
    <button class="btn cr" data-act="pilar-nuevo" style="margin-top:12px">+ Añadir pilar</button></section>
  <section class="t s5"><h2>Balance real</h2>${barrasPilares(30)}
    <h3>Ideas y posts por pilar</h3><div class="lista">${db.pilares.map(p => `<div class="item"><span class="punto" style="background:${p.color}"></span><span class="tx"><b>${esc(p.n)}</b><small>${db.posts.filter(x => x.pilar === p.id).length} posts · ${db.ideas.filter(x => x.pilar === p.id).length} ideas</small></span></div>`).join("")}</div></section>`;
};

/* ---------- Métricas ---------- */
VISTAS.metricas = () => {
  const desde = sumar(hoy(), -ui.metDias);
  const pubs = db.posts.filter(p => p.estado === "publicado").sort((a, b) => (b.fecha || "").localeCompare(a.fecha || ""));
  const rango = pubs.filter(p => (p.fecha || "") >= desde);
  const s = k => rango.reduce((t, p) => t + (+p.met?.[k] || 0), 0);
  const inter = p => { const m = p.met || {}; const base = +m.alc || +m.vistas; return base ? ((+m.likes || 0) + (+m.com || 0) + (+m.guar || 0) + (+m.comp || 0)) / base * 100 : 0; };
  const top = rango.slice().sort((a, b) => (+b.met?.vistas || 0) - (+a.met?.vistas || 0)).slice(0, 5);
  const engProm = rango.length ? rango.reduce((t, p) => t + inter(p), 0) / rango.length : 0;
  const porFmt = {}; rango.forEach(p => { porFmt[p.formato] = porFmt[p.formato] || {n: 0, v: 0}; porFmt[p.formato].n++; porFmt[p.formato].v += +p.met?.vistas || 0; });
  const maxV = Math.max(1, ...Object.values(porFmt).map(x => x.v / x.n));
  const segAct = db.ajustes.plats.reduce((t, p) => t + ultimoSeg(p), 0), metaS = +db.ajustes.metaSeg || 100000;
  return `<div class="barra-filtros chips">${[7, 30, 90, 365].map(d => `<button class="chip ${ui.metDias === d ? "on" : ""}" data-act="met-dias" data-d="${d}">Últimos ${d} días</button>`).join("")}</div>
  <section class="hero"><div class="stats">
    <div class="stat"><span class="num">${corto(s("vistas"))}</span><small>vistas</small></div>
    <div class="stat"><span class="num">${engProm.toFixed(1)}%</span><small>interacción media</small></div>
    <div class="stat"><span class="num">${num(s("guar"))}</span><small>guardados</small></div>
    <div class="stat"><span class="num">+${num(s("seg"))}</span><small>seguidores ganados</small></div></div>
    <div><div class="fila entre"><b>Meta: ${corto(metaS)} seguidores</b><span>${corto(segAct)} (${Math.min(100, segAct / metaS * 100).toFixed(1)}%)</span></div>
    <div class="barra-f"><div class="pista" style="background:rgba(255,254,247,.15)"><div class="relleno" style="width:${Math.min(100, segAct / metaS * 100)}%;background:var(--am)"></div></div></div></div></section>
  <section class="t s6"><h2>Lo que mejor funcionó</h2><div class="lista">${top.map(p => `<button class="item" data-act="editar" data-id="${p.id}"><span class="tx"><b>${esc(p.titulo)}</b><small>${corto(p.met?.vistas)} vistas · ${inter(p).toFixed(1)}% interacción · ${esc(pil(p.pilar)?.n || "")}</small></span></button>`).join("") || `<p class="vacio">Anota métricas en tus posts publicados.</p>`}</div></section>
  <section class="t s6"><h2>Vistas promedio por formato</h2><div class="barras">${Object.entries(porFmt).map(([f, x]) => `<div class="barra-f"><div class="fila entre"><b>${esc(f)}</b><span>${corto(Math.round(x.v / x.n))} · ${x.n} posts</span></div><div class="pista"><div class="relleno" style="width:${x.v / x.n / maxV * 100}%;background:var(--ro)"></div></div></div>`).join("") || `<p class="vacio">Sin datos en este periodo.</p>`}</div></section>
  <section class="t s12"><h2>Métricas por publicación <small class="sub">Edita y se guarda solo</small></h2><div class="scroll"><table><thead><tr><th>Post</th><th>Fecha</th><th>Vistas</th><th>Alcance</th><th>Me gusta</th><th>Coment.</th><th>Guardados</th><th>Compartidos</th><th>Seguidores</th><th>Interacción</th></tr></thead>
    <tbody>${pubs.slice(0, 60).map(p => `<tr><td><button class="btn mini bl" data-act="editar" data-id="${p.id}" style="max-width:220px;overflow:hidden;text-overflow:ellipsis">${esc(p.titulo || "Sin título")}</button></td><td>${fCorta(p.fecha)}</td>
      ${["vistas", "alc", "likes", "com", "guar", "comp", "seg"].map(k => `<td><input type="number" min="0" inputmode="numeric" data-met="${k}" data-id="${p.id}" value="${p.met?.[k] ?? ""}" aria-label="${k}"></td>`).join("")}<td><b>${inter(p).toFixed(1)}%</b></td></tr>`).join("") || `<tr><td colspan="10" class="vacio">Cuando marques un post como Publicado aparecerá aquí.</td></tr>`}</tbody></table></div>
    <p class="sub" style="margin-top:8px">Interacción = (me gusta + comentarios + guardados + compartidos) ÷ alcance (o vistas si no anotas alcance).</p></section>
  <section class="t s12"><h2>Crecimiento de seguidores</h2><form class="f fg" data-form="seg"><label class="campo">Plataforma<select name="plat">${db.ajustes.plats.map(p => `<option value="${p}">${esc(platN(p))}</option>`).join("")}</select></label>
    <label class="campo">Fecha<input type="date" name="fecha" value="${hoy()}"></label><label class="campo">Seguidores<input type="number" name="n" min="0" required></label><button class="btn">Anotar</button></form>
    <div class="grafico" id="graf-seg" style="margin-top:14px"></div></section>`;
};
despues.metricas = () => {
  const el = $("#graf-seg"); if (!el) return;
  const dibujar = () => {
    const w = el.clientWidth || 600, h = 220, m = 34;
    const reg = db.seguidores.slice().sort((a, b) => a.fecha.localeCompare(b.fecha));
    if (reg.length < 1) { el.innerHTML = `<p class="vacio">Anota tus seguidores cada semana para ver la curva.</p>`; return; }
    const t0 = deISO(reg[0].fecha) - 0, t1 = Math.max(t0 + 864e5, deISO(reg.at(-1).fecha) - 0), max = Math.max(...reg.map(r => +r.n)) * 1.1 || 1;
    const X = f => m + (deISO(f) - t0) / (t1 - t0) * (w - m * 2), Y = n => h - m + 10 - n / max * (h - m - 10);
    const cols = ["#7B1E3A", "#FF8FB8", "#14213D", "#E0B400", "#3aa76d", "#555", "#999"];
    const ps = [...new Set(reg.map(r => r.plat))];
    el.innerHTML = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Seguidores en el tiempo"><line x1="${m}" y1="${h - m + 10}" x2="${w - m}" y2="${h - m + 10}" stroke="#14213D" stroke-width="1.5"/>
      ${ps.map((p, i) => { const r = reg.filter(x => x.plat === p), c = cols[i % cols.length];
        return `<polyline fill="none" stroke="${c}" stroke-width="3" points="${r.map(x => X(x.fecha) + "," + Y(x.n)).join(" ")}"/>${r.map(x => `<circle cx="${X(x.fecha)}" cy="${Y(x.n)}" r="4" fill="${c}"><title>${esc(platN(p))}: ${num(x.n)} (${x.fecha})</title></circle>`).join("")}
        <text x="${Math.min(w - m - 4, X(r.at(-1).fecha))}" y="${Y(r.at(-1).n) - 8}" text-anchor="end" font-size="12" font-weight="800" fill="${c}">${esc(platN(p))} ${corto(r.at(-1).n)}</text>`; }).join("")}
      <text x="${m}" y="${h - 4}" font-size="11" fill="#14213D">${fCorta(reg[0].fecha)}</text><text x="${w - m}" y="${h - 4}" font-size="11" text-anchor="end" fill="#14213D">${fCorta(reg.at(-1).fecha)}</text></svg>`;
  };
  dibujar(); const ro = new ResizeObserver(dibujar); ro.observe(el);
};

/* ---------- Recursos ---------- */
VISTAS.recursos = () => {
  const tabs = [["ctas", "Llamados a la acción"], ["captions", "Plantillas de caption"], ["hashtags", "Hashtags"], ["check", "Checklist"], ["specs", "Medidas"], ["fechas", "Fechas especiales"]];
  const t = ui.recTab;
  let c = "";
  if (t === "ctas") c = `<div class="grid-bib">${BIB.ctas.map(x => `<div class="bib"><small class="sub">${esc(x[0])}</small><p class="gancho">${esc(x[1])}</p><div class="pie"><button class="btn mini cr" data-act="copiar" data-t="${esc(x[1])}">Copiar</button></div></div>`).join("")}</div>`;
  if (t === "captions") c = `<div class="grid-bib">${BIB.captions.map(x => `<div class="bib"><b>${esc(x.n)}</b><pre style="white-space:pre-wrap;font:inherit;font-size:.9rem">${esc(x.t)}</pre><div class="pie"><button class="btn mini cr" data-act="copiar" data-t="${esc(x.t)}">Copiar</button></div></div>`).join("")}</div>`;
  if (t === "hashtags") c = `<p class="sub" style="margin-bottom:12px">${esc(BIB.notaHashtags)}</p>
    <form class="f fg" data-form="hash" style="margin-bottom:14px"><label class="campo">Nombre del grupo<input name="n" required></label><label class="campo" style="grid-column:span 2">Hashtags<input name="tags" required placeholder="#uno #dos #tres"></label><button class="btn">Guardar grupo</button></form>
    <div class="grid-bib">${[...db.misHashtags.map(h => [h.n, h.tags, h.id]), ...BIB.hashtags].map(x => `<div class="bib"><b>${esc(x[0])}</b><p>${esc(x[1])}</p><div class="pie"><button class="btn mini cr" data-act="copiar" data-t="${esc(x[1])}">Copiar</button>${x[2] ? `<button class="x" data-act="mi-borrar" data-col="misHashtags" data-id="${x[2]}" aria-label="Borrar">✕</button>` : ""}</div></div>`).join("")}</div>`;
  if (t === "check") c = `<p class="sub" style="margin-bottom:10px">Esta lista aparece dentro de cada post para marcarla antes de publicar.</p><ol style="padding-left:22px;display:grid;gap:6px">${BIB.checklist.map(x => `<li>${esc(x)}</li>`).join("")}</ol><h3>Mejores horarios</h3><p>${esc(BIB.horarios)}</p>`;
  if (t === "specs") c = `<div class="lista">${BIB.specs.map(x => `<div class="item"><span class="tx"><b>${esc(x[0])}</b><small style="font-size:.9rem;opacity:.85">${esc(x[1])}</small></span></div>`).join("")}</div>`;
  if (t === "fechas") { const a = new Date().getFullYear(); const fs = [...BIB.fechas.map(f => [`${a}-${f[0]}`, f[1]]), ...BIB.fechas.map(f => [`${a + 1}-${f[0]}`, f[1]]), ...Object.values(BIB.fechasMoviles).flat()].filter(f => f[0] >= hoy()).sort((x, y) => x[0].localeCompare(y[0])).slice(0, 30);
    c = `<p class="sub" style="margin-bottom:10px">Planea con 2–3 semanas de anticipación. También aparecen dentro del calendario.</p><div class="lista">${fs.map(f => `<div class="item"><span class="tx"><b>${esc(f[1])}</b><small>${fLarga(f[0])}</small></span><button class="btn mini" data-act="nuevo" data-fecha="${f[0]}" data-titulo="${esc("Post para " + f[1])}">Planear</button></div>`).join("")}</div>`; }
  return `<div class="pestanas">${tabs.map(([k, n]) => `<button class="chip ${t === k ? "on" : ""}" data-act="rec-tab" data-t="${k}">${n}</button>`).join("")}</div><section class="t s12">${c}</section>`;
};

/* ---------- Ajustes ---------- */
VISTAS.ajustes = () => {
  const a = db.ajustes;
  return `<section class="t s6"><h2>Tu perfil (para la vista del feed)</h2><form class="f" data-form="perfil">
    <div class="fila"><div class="avatar" style="${a.foto ? `background-image:url(${a.foto})` : ""}">${a.foto ? "" : esc((a.nombre || "Tú")[0])}</div><label class="btn cr">Cambiar foto<input type="file" accept="image/*" data-foto="perfil" hidden></label></div>
    <label class="campo">Nombre<input name="nombre" value="${esc(a.nombre)}"></label><label class="campo">Usuario<input name="usuario" value="${esc(a.usuario)}" placeholder="@usuario"></label>
    <label class="campo">Bio<textarea name="bio" rows="3">${esc(a.bio)}</textarea></label>
    <label class="campo">Meta de publicaciones por semana<input type="number" min="1" max="30" name="meta" value="${a.meta}"></label>
    <label class="campo">Meta de seguidores (todas las redes)<input type="number" min="0" name="metaSeg" value="${a.metaSeg}"></label>
    <fieldset class="campo" style="border:0;padding:0"><legend>Mis plataformas</legend><div class="chips">${BIB.plataformas.map(([k, n]) => `<label class="chip"><input type="checkbox" name="plats" value="${k}" ${a.plats.includes(k) ? "checked" : ""}>${n}</label>`).join("")}</div></fieldset>
    <button class="btn">Guardar</button></form></section>
  <section class="t s6" id="sync-card">${tarjetaSync()}</section>
  <section class="t s6"><h2>Copia de seguridad</h2><p class="sub" style="margin-bottom:10px">Descarga todo en un archivo o restáuralo.</p>
    <div class="fila"><button class="btn" data-act="exportar">Descargar copia</button><label class="btn cr">Restaurar copia<input type="file" accept="application/json,.json" data-importar hidden></label></div>
    <h3>Ejemplos</h3><div class="fila"><button class="btn mini bl" data-act="borrar-ejemplos">Quitar posts de ejemplo</button></div></section>
  <section class="t s6 cr"><h2>Instalar en tus dispositivos</h2><p><b>iPhone / iPad:</b> abre la app en Safari → botón Compartir → «Agregar a pantalla de inicio».</p><p><b>PC:</b> en Chrome o Edge, icono de instalar en la barra de direcciones.</p><p class="sub" style="margin-top:8px">Funciona sin internet; se sincroniza al volver la conexión.</p></section>`;
};

/* =========================================================
   EDITOR DE POST
   ========================================================= */
let edit = null;
function abrirPost(p, nuevo) {
  edit = JSON.parse(JSON.stringify(p)); edit._nuevo = !!nuevo;
  pintarEditor(); $("#modal").hidden = false;
}
function pintarEditor() {
  const p = edit, pl = todasPlantillas().find(g => g.id === p.plantilla);
  $("#modal-c").innerHTML = `<form class="f" data-form="post">
  <h2>${p._nuevo ? "Nuevo post" : "Editar post"}<button type="button" class="x" data-act="cerrar" aria-label="Cerrar">✕</button></h2>
  <label class="campo">Título o tema<input name="titulo" value="${esc(p.titulo)}" placeholder="De qué trata" required></label>
  <div class="f fg"><label class="campo">Fecha<input type="date" name="fecha" value="${p.fecha}"></label><label class="campo">Hora<input type="time" name="hora" value="${p.hora}"></label>
    <label class="campo">Estado<select name="estado">${BIB.estados.map(e => `<option value="${e[0]}" ${e[0] === p.estado ? "selected" : ""}>${e[1]}</option>`).join("")}</select></label>
    <label class="campo">Formato<select name="formato">${BIB.formatos.map(f => `<option ${f === p.formato ? "selected" : ""}>${f}</option>`).join("")}</select></label>
    <label class="campo">Pilar<select name="pilar"><option value="">Sin pilar</option>${db.pilares.map(x => `<option value="${x.id}" ${x.id === p.pilar ? "selected" : ""}>${esc(x.n)}</option>`).join("")}</select></label></div>
  <fieldset class="campo" style="border:0;padding:0"><legend>Dónde se publica</legend><div class="chips">${BIB.plataformas.map(([k, n]) => `<label class="chip"><input type="checkbox" name="plats" value="${k}" ${p.plats?.includes(k) ? "checked" : ""}>${n}</label>`).join("")}</div></fieldset>
  <div class="fila"><div class="portada-prev" style="${p.portada ? `background-image:url(${p.portada})` : ""}"></div><div class="pila"><label class="btn cr">Subir portada<input type="file" accept="image/*" data-foto="post" hidden></label>${p.portada ? `<button type="button" class="btn mini bl" data-act="quitar-portada">Quitar portada</button>` : ""}<small class="sub">Se ve en la vista del feed</small></div></div>
  <details class="sec" open><summary>Gancho y guion</summary><div class="f">
    <label class="campo">Gancho (primeros 2 segundos)<div class="fila" style="flex-wrap:nowrap"><input name="gancho" value="${esc(p.gancho)}" placeholder="La frase que detiene el scroll"><button type="button" class="btn mini ro" data-act="elegir-gancho">Banco</button></div></label>
    <label class="campo">Estructura<select name="plantilla" data-act-change="plantilla"><option value="">Guion libre</option>${todasPlantillas().map(g => `<option value="${g.id}" ${g.id === p.plantilla ? "selected" : ""}>${esc(g.n)}</option>`).join("")}</select></label>
    ${pl ? pl.p.map((x, i) => `<label class="campo">${i + 1}. ${esc(x[0])}<small class="sub" style="font-weight:400">${esc(x[1])}${x[2] ? " Ej.: " + esc(x[2]) : ""}</small><textarea name="parte${i}" rows="2">${esc(p.partes?.[i] || "")}</textarea></label>`).join("") : ""}
    <label class="campo">${pl ? "Notas extra del guion" : "Guion"}<textarea name="guion" rows="${pl ? 2 : 6}">${esc(p.guion)}</textarea></label>
    <div class="fila"><button type="button" class="btn ma" data-act="prompter">Abrir teleprompter</button></div></div></details>
  <details class="sec"><summary>Caption, audio y hashtags</summary><div class="f">
    <label class="campo">Caption<textarea name="caption" rows="5">${esc(p.caption)}</textarea></label>
    <div class="fila"><button type="button" class="btn mini bl" data-act="caption-plantilla">Usar plantilla de caption</button><button type="button" class="btn mini bl" data-act="copiar-caption">Copiar caption + hashtags</button></div>
    <label class="campo">Llamado a la acción<input name="cta" value="${esc(p.cta)}" list="lista-ctas"></label><datalist id="lista-ctas">${BIB.ctas.map(c => `<option value="${esc(c[1])}">`).join("")}</datalist>
    <label class="campo">Canción / audio<input name="audio" value="${esc(p.audio)}" list="lista-audios"></label><datalist id="lista-audios">${todosAudios().map(a => `<option value="${esc(a.n + " · " + a.a)}">`).join("")}</datalist>
    <label class="campo">Hashtags<input name="hashtags" value="${esc(p.hashtags)}" list="lista-hash"></label><datalist id="lista-hash">${[...db.misHashtags.map(h => h.tags), ...BIB.hashtags.map(h => h[1])].map(t => `<option value="${esc(t)}">`).join("")}</datalist>
  </div></details>
  <details class="sec"><summary>Checklist antes de publicar (${BIB.checklist.filter((_, i) => p.check?.[i]).length}/${BIB.checklist.length})</summary><div class="pila">${BIB.checklist.map((c, i) => `<label class="fila" style="flex-wrap:nowrap;font-weight:600"><input type="checkbox" name="check${i}" ${p.check?.[i] ? "checked" : ""} style="width:22px;height:22px;flex:none">${esc(c)}</label>`).join("")}</div></details>
  <details class="sec" ${p.estado === "publicado" ? "open" : ""}><summary>Métricas</summary><div class="f fg">${[["vistas", "Vistas"], ["alc", "Alcance"], ["likes", "Me gusta"], ["com", "Comentarios"], ["guar", "Guardados"], ["comp", "Compartidos"], ["seg", "Seguidores ganados"]].map(([k, n]) => `<label class="campo">${n}<input type="number" min="0" inputmode="numeric" name="met_${k}" value="${p.met?.[k] ?? ""}"></label>`).join("")}
    <label class="campo">Enlace al post<input name="link" value="${esc(p.link || "")}" placeholder="https://"></label></div></details>
  <label class="campo">Notas<textarea name="notas" rows="2">${esc(p.notas)}</textarea></label>
  <div class="pegajoso">${p._nuevo ? "" : `<button type="button" class="btn bl" data-act="post-borrar">Eliminar</button><button type="button" class="btn bl" data-act="post-duplicar">Duplicar</button>`}<button class="btn">Guardar</button></div></form>`;
}
function leerEditor(form) {
  const fd = new FormData(form), p = edit;
  ["titulo", "fecha", "hora", "estado", "formato", "pilar", "gancho", "plantilla", "guion", "caption", "cta", "audio", "hashtags", "notas", "link"].forEach(k => { if (fd.has(k)) p[k] = fd.get(k).trim?.() ?? fd.get(k); });
  p.plats = fd.getAll("plats");
  const pl = todasPlantillas().find(g => g.id === p.plantilla);
  if (pl) p.partes = pl.p.map((_, i) => fd.has("parte" + i) ? fd.get("parte" + i) : (p.partes?.[i] || ""));
  p.check = {}; BIB.checklist.forEach((_, i) => { if (fd.get("check" + i)) p.check[i] = 1; });
  p.met = {}; ["vistas", "alc", "likes", "com", "guar", "comp", "seg"].forEach(k => { const v = fd.get("met_" + k); if (v !== "" && v != null) p.met[k] = +v; });
  return p;
}
function guardarPost(form) {
  const p = leerEditor(form); const nuevo = p._nuevo; delete p._nuevo; p.mod = Date.now(); delete p.ejemplo;
  if (p.estado === "publicado" && !p.fecha) p.fecha = hoy();
  const i = db.posts.findIndex(x => x.id === p.id); if (i >= 0) db.posts[i] = p; else db.posts.push(p);
  guardar(); cerrar(); aviso(nuevo ? "Post creado" : "Guardado"); pintar();
}
function textoGuion(p) {
  const pl = todasPlantillas().find(g => g.id === p.plantilla);
  return [p.gancho, ...(pl ? pl.p.map((x, i) => p.partes?.[i] || "") : []), p.guion, p.cta].filter(x => x && x.trim()).join("\n\n");
}
function cerrar() { $("#modal").hidden = true; $("#modal-c").innerHTML = ""; edit = null; }

/* ---------- selectores en modal ---------- */
function elegirGancho() {
  const form = $("[data-form=post]"); if (form) leerEditor(form);
  const vuelve = edit;
  $("#modal-c").innerHTML = `<h2>Elige un gancho<button class="x" data-act="volver-post" aria-label="Volver">✕</button></h2>
    <input type="search" id="bus-g" placeholder="Buscar…" style="margin-bottom:10px"><input id="tema-g" placeholder="Tu tema (rellena [tema])" value="${esc(vuelve.titulo)}" style="margin-bottom:10px">
    <div class="lista" id="lista-g"></div>`;
  const dib = () => { const b = $("#bus-g").value.toLowerCase(), t = $("#tema-g").value;
    $("#lista-g").innerHTML = todosGanchos().filter(g => !b || g.t.toLowerCase().includes(b)).sort((x, y) => db.favs.g.includes(y.t) - db.favs.g.includes(x.t)).slice(0, 80)
      .map(g => `<button class="item" data-act="poner-gancho" data-t="${esc(rellenar(g.t, t))}"><span class="tx"><b>${esc(rellenar(g.t, t))}</b><small>${esc(BIB.catGanchos[g.cat] || "Mío")}${db.favs.g.includes(g.t) ? " · ★" : ""}</small></span></button>`).join(""); };
  $("#bus-g").oninput = dib; $("#tema-g").oninput = dib; dib();
}
function elegirCaption() {
  const form = $("[data-form=post]"); if (form) leerEditor(form);
  $("#modal-c").innerHTML = `<h2>Plantilla de caption<button class="x" data-act="volver-post" aria-label="Volver">✕</button></h2><div class="lista">${BIB.captions.map((c, i) => `<button class="item" data-act="poner-caption" data-i="${i}"><span class="tx"><b>${esc(c.n)}</b><small style="white-space:pre-line">${esc(c.t.slice(0, 120))}…</small></span></button>`).join("")}</div>`;
}
function verGuion(id) {
  const g = todasPlantillas().find(x => x.id === id); if (!g) return;
  $("#modal-c").innerHTML = `<h2>${esc(g.n)}<button class="x" data-act="cerrar" aria-label="Cerrar">✕</button></h2>
    <div class="fila" style="margin-bottom:10px"><span class="etq">${esc(g.f)}</span><span class="etq">${esc(g.d)}</span></div><p style="margin-bottom:14px"><b>Por qué funciona:</b> ${esc(g.por)}</p>
    <div class="partes">${g.p.map((x, i) => `<div class="parte"><b>${i + 1}. ${esc(x[0])}</b>${esc(x[1])}${x[2] ? `<i>Ejemplo: «${esc(x[2])}»</i>` : ""}</div>`).join("")}</div>
    <div class="pegajoso"><button class="btn mini cr" data-act="copiar" data-t="${esc(g.n + "\n\n" + g.p.map((x, i) => `${i + 1}. ${x[0]}: ${x[1]}`).join("\n"))}">Copiar estructura</button><button class="btn" data-act="guion-usar" data-id="${g.id}">Usar en un post</button></div>`;
  $("#modal").hidden = false;
}
function guionPropio() {
  $("#modal-c").innerHTML = `<form class="f" data-form="guion-propio"><h2>Mi plantilla de guion<button type="button" class="x" data-act="cerrar" aria-label="Cerrar">✕</button></h2>
    <label class="campo">Nombre<input name="n" required placeholder="Ej.: Mi formato de tips de IA"></label>
    <div class="f fg"><label class="campo">Formato<input name="f" value="Reel"></label><label class="campo">Duración<input name="d" value="30 s"></label></div>
    <label class="campo">Por qué funciona<textarea name="por" rows="2"></textarea></label>
    <label class="campo">Partes (una por línea; opcional «Parte: instrucción»)<textarea name="p" rows="6" placeholder="Gancho: frase que detiene el scroll&#10;Desarrollo: 3 puntos&#10;CTA: guarda el video"></textarea></label>
    <div class="pegajoso"><button class="btn">Guardar plantilla</button></div></form>`;
  $("#modal").hidden = false;
}
function teleprompter(texto) {
  const d = document.createElement("div"); d.className = "prompter";
  d.innerHTML = `<div class="ctrl"><button class="btn mini" data-p="play">Iniciar</button><label class="fila" style="color:var(--cr)">Velocidad<input type="range" min="1" max="10" value="3" data-p="vel"></label>
    <label class="fila" style="color:var(--cr)">Tamaño<input type="range" min="24" max="80" value="44" data-p="tam"></label><button class="btn mini cr" data-p="espejo">Espejo</button><button class="btn mini ro" data-p="salir" style="margin-left:auto">Cerrar</button></div>
    <div class="texto" style="font-size:44px">${esc(texto || "Escribe tu guion para leerlo aquí.")}</div>`;
  document.body.append(d);
  const tx = $(".texto", d); let on = false, vel = 3, raf, ult;
  const paso = t => { if (!on) return; if (ult) tx.scrollTop += vel * (t - ult) / 22; ult = t; raf = requestAnimationFrame(paso); };
  d.addEventListener("click", e => { const b = e.target.closest("[data-p]")?.dataset.p;
    if (b === "play") { on = !on; ult = 0; e.target.textContent = on ? "Pausa" : "Iniciar"; if (on) raf = requestAnimationFrame(paso); }
    if (b === "espejo") d.classList.toggle("espejo");
    if (b === "salir") { on = false; cancelAnimationFrame(raf); d.remove(); } });
  d.addEventListener("input", e => { if (e.target.dataset.p === "vel") vel = +e.target.value; if (e.target.dataset.p === "tam") tx.style.fontSize = e.target.value + "px"; });
}

/* ---------- imágenes ---------- */
function reducir(file, ancho, alto) {
  return new Promise((ok, mal) => { const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => { const c = document.createElement("canvas"); c.width = ancho; c.height = alto; const x = c.getContext("2d");
      const r = Math.max(ancho / img.width, alto / img.height), w = img.width * r, h = img.height * r; x.drawImage(img, (ancho - w) / 2, (alto - h) / 2, w, h);
      URL.revokeObjectURL(url); ok(c.toDataURL("image/jpeg", .72)); };
    img.onerror = mal; img.src = url; });
}

/* =========================================================
   EVENTOS
   ========================================================= */
document.addEventListener("click", async e => {
  const b = e.target.closest("[data-act]"); if (!b) return;
  const a = b.dataset.act, id = b.dataset.id;
  if (a === "feed-todo") return;
  if (a === "celda") { if (e.target.closest(".pc")) return; abrirPost(nuevoPost({fecha: b.dataset.fecha, estado: "idea"}), true); return; }
  if (b.tagName === "A") return;
  e.preventDefault();
  const acc = {
    ir: () => ir(id),
    mas: () => { $("#modal-c").innerHTML = `<h2>Secciones<button class="x" data-act="cerrar" aria-label="Cerrar">✕</button></h2>${SECC.map(([g, it]) => `<h3 style="margin:10px 0 6px">${g}</h3><div class="grid-bib" style="grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">${it.map(([k, n]) => `<button class="btn bl" data-act="ir-m" data-id="${k}" style="justify-content:flex-start">${ico(k)}${n}</button>`).join("")}</div>`).join("")}`; $("#modal").hidden = false; },
    "ir-m": () => { cerrar(); ir(id); },
    nuevo: () => abrirPost(nuevoPost({fecha: b.dataset.fecha || "", estado: b.dataset.estado || "idea", titulo: b.dataset.titulo || ""}), true),
    "insp-pal": () => { ui.inspPal = id; pintar(); }, "insp-cat": () => { ui.inspCat = id; pintar(); },
    "insp-usar": () => abrirPost(nuevoPost({titulo: b.dataset.titulo || "", formato: b.dataset.formato || "Carrusel", notas: b.dataset.notas || "", estado: "idea"}), true),
    editar: () => { const p = db.posts.find(x => x.id === id); if (p) abrirPost(p); },
    cerrar,
    "volver-post": () => pintarEditor(),
    "elegir-gancho": elegirGancho,
    "poner-gancho": () => { edit.gancho = b.dataset.t; pintarEditor(); },
    "caption-plantilla": elegirCaption,
    "poner-caption": () => { edit.caption = BIB.captions[+b.dataset.i].t; pintarEditor(); $("details.sec:nth-of-type(2)")?.setAttribute("open", ""); },
    "copiar-caption": () => { const f = $("[data-form=post]"); leerEditor(f); copiar([edit.caption, edit.cta, edit.hashtags].filter(Boolean).join("\n\n")); },
    "quitar-portada": () => { leerEditor($("[data-form=post]")); edit.portada = ""; pintarEditor(); },
    prompter: () => { leerEditor($("[data-form=post]")); teleprompter(textoGuion(edit)); },
    "post-borrar": () => { const pid = edit.id; cerrar(); borrar("posts", pid); pintar(); },
    "post-duplicar": () => { leerEditor($("[data-form=post]")); const c = {...JSON.parse(JSON.stringify(edit)), id: uid(), titulo: edit.titulo + " (copia)", estado: "idea", met: {}, check: {}, creado: Date.now()}; abrirPost(c, true); },
    copiar: () => copiar(b.dataset.t),
    "usar-gancho": () => { const g = b.dataset.g, pl = g && todasPlantillas().find(x => x.id === g); abrirPost(nuevoPost({gancho: b.dataset.t, titulo: "", plantilla: pl ? g : "", partes: pl ? pl.p.map(() => "") : []}), true); },
    "planear-idea": () => abrirPost(nuevoPost({titulo: b.dataset.t}), true),
    "cal-mover": () => { const n = +b.dataset.n; if (ui.calModo === "mes") { const [y, m] = ui.mes.split("-").map(Number), d = new Date(y, m - 1 + n, 1); ui.mes = `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; } else ui.semana = sumar(ui.semana, 7 * n); pintar(); },
    "cal-hoy": () => { ui.mes = hoy().slice(0, 7); ui.semana = lunes(hoy()); pintar(); },
    "cal-modo": () => { ui.calModo = b.dataset.m; pintar(); },
    "feed-plat": () => { db.ajustes.feedPlat = b.dataset.p; guardar(); pintar(); },
    "ideas-tab": () => { ui.ideasTab = b.dataset.t; pintar(); },
    "idea-cat": () => { ui.ideaCat = b.dataset.c; pintar(); },
    generar: () => { const r = arr => arr[Math.floor(Math.random() * arr.length)]; const idea = r([...BIB.ideas.map(i => i[1]), ...db.ideas.map(i => i.t)]);
      ui.gen = {idea, gancho: rellenar(r(todosGanchos()).t, idea.toLowerCase()), guion: r(todasPlantillas()), audio: r(BIB.audios), pilar: r(db.pilares)?.id || ""}; pintar(); },
    "gen-planear": () => { const g = ui.gen; abrirPost(nuevoPost({titulo: g.idea, gancho: g.gancho, plantilla: g.guion.id, partes: g.guion.p.map(() => ""), audio: g.audio[0] + " · " + g.audio[1], pilar: g.pilar}), true); },
    "gen-guardar": () => { db.ideas.push({id: uid(), t: ui.gen.idea, pilar: ui.gen.pilar, creado: Date.now()}); guardar(); aviso("Guardada en tus ideas"); },
    "idea-planear": () => { const i = db.ideas.find(x => x.id === id); if (!i) return; const p = nuevoPost({titulo: i.t, pilar: i.pilar}); abrirPost(p, true); },
    "idea-borrar": () => { borrar("ideas", id); pintar(); },
    "idea-copiar-banco": () => { db.ideas.push({id: uid(), t: b.dataset.t, pilar: db.pilares[0]?.id || "", creado: Date.now()}); guardar(); aviso("Añadida a tus ideas"); },
    "guion-ver": () => verGuion(id),
    "guion-usar": () => { const g = todasPlantillas().find(x => x.id === id); cerrar(); abrirPost(nuevoPost({plantilla: id, partes: g.p.map(() => ""), formato: /Carrusel/.test(g.f) ? "Carrusel" : /LinkedIn/.test(g.f) ? "Post LinkedIn" : /YouTube$/.test(g.f) ? "Video YouTube" : /UGC/.test(g.f) ? "Video UGC" : "Reel"}), true); },
    "guion-propio": guionPropio,
    "guion-borrar": () => { borrar("misGuiones", id); pintar(); },
    fav: () => { const k = b.dataset.k, l = db.favs[k], i = l.indexOf(id); if (i >= 0) l.splice(i, 1); else l.push(id); guardar(); b.textContent = i >= 0 ? "☆" : "★"; },
    "g-cat": () => { ui.gCat = b.dataset.c; pintar(); },
    "a-mood": () => { ui.aMood = b.dataset.c; pintar(); },
    "mi-borrar": () => { borrar(b.dataset.col, id); pintar(); },
    "pilar-nuevo": () => { db.pilares.push({id: uid(), n: "Nuevo pilar", color: "#FF8FB8", meta: 10, desc: ""}); guardar(); pintar(); },
    "pilar-borrar": () => { borrar("pilares", id); pintar(); },
    "met-dias": () => { ui.metDias = +b.dataset.d; pintar(); },
    "rec-tab": () => { ui.recTab = b.dataset.t; pintar(); },
    exportar: () => { const bl = new Blob([JSON.stringify(db, null, 1)], {type: "application/json"}); const u = URL.createObjectURL(bl); const l = document.createElement("a"); l.href = u; l.download = `contenido-${hoy()}.json`; document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 2000); },
    "borrar-ejemplos": () => { db.posts.filter(p => p.ejemplo).forEach(p => db.borrados[p.id] = Date.now()); db.posts = db.posts.filter(p => !p.ejemplo); guardar(); aviso("Ejemplos quitados"); pintar(); },
    "sync-entrar": () => entrar(false), "sync-crear": () => entrar(true), "sync-ahora": () => sincronizar(true),
    "sync-salir": async () => { await sync.cli?.auth.signOut(); sync.user = null; sync.estado = "sin-sesion"; pintar(); }
  };
  acc[a]?.();
});
document.addEventListener("change", async e => {
  const t = e.target;
  if (t.dataset.act === "feed-todo") { ui.feedTodo = t.checked; pintar(); return; }
  if (t.dataset.actChange === "plantilla") { leerEditor(t.form); const pl = todasPlantillas().find(g => g.id === t.value); edit.partes = pl ? pl.p.map((_, i) => edit.partes?.[i] || "") : []; pintarEditor(); return; }
  if (t.dataset.met) { const p = db.posts.find(x => x.id === t.dataset.id); if (!p) return; p.met = p.met || {}; if (t.value === "") delete p.met[t.dataset.met]; else p.met[t.dataset.met] = +t.value; p.mod = Date.now(); guardar(); return; }
  if (t.dataset.foto && t.files[0]) {
    try { if (t.dataset.foto === "post") { leerEditor(t.closest("form")); edit.portada = await reducir(t.files[0], 360, 480); pintarEditor(); }
      else { db.ajustes.foto = await reducir(t.files[0], 200, 200); guardar(); pintar(); } } catch { aviso("No se pudo leer la imagen"); }
    return;
  }
  if (t.hasAttribute("data-importar") && t.files[0]) {
    try { const d = JSON.parse(await t.files[0].text()); if (!Array.isArray(d.posts)) throw 0; db = Object.assign(VACIO(), d); guardar(); aviso("Copia restaurada"); pintar(); } catch { aviso("Ese archivo no es una copia válida"); }
  }
});
let tInp;
document.addEventListener("input", e => {
  const k = e.target.dataset.inp; if (!k) return;
  ui[k] = e.target.value; clearTimeout(tInp);
  tInp = setTimeout(() => { const pos = e.target.selectionStart; pintar(); const n = $(`[data-inp=${k}]`); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch {} } }, 220);
});
document.addEventListener("submit", e => {
  const f = e.target, k = f.dataset.form; if (!k) return; e.preventDefault();
  const fd = new FormData(f), v = n => (fd.get(n) || "").toString().trim();
  if (k === "post") return guardarPost(f);
  if (k === "idea") { db.ideas.push({id: uid(), t: v("t"), pilar: v("pilar"), creado: Date.now()}); guardar(); aviso("Idea guardada"); pintar(); }
  if (k === "gancho") { db.misGanchos.push({id: uid(), t: v("t"), cat: v("cat")}); guardar(); aviso("Gancho guardado"); pintar(); }
  if (k === "audio") { db.misAudios.push({id: uid(), n: v("n"), a: v("a"), mood: v("mood"), uso: v("uso")}); guardar(); aviso("Audio guardado"); pintar(); }
  if (k === "hash") { db.misHashtags.push({id: uid(), n: v("n"), tags: v("tags")}); guardar(); pintar(); }
  if (k === "seg") { db.seguidores.push({id: uid(), plat: v("plat"), fecha: v("fecha") || hoy(), n: +v("n")}); guardar(); aviso("Anotado"); pintar(); }
  if (k === "pilar") { const p = db.pilares.find(x => x.id === f.dataset.id); Object.assign(p, {n: v("n"), desc: v("desc"), color: v("color"), meta: +v("meta") || 0}); guardar(); aviso("Pilar guardado"); pintar(); }
  if (k === "perfil") { Object.assign(db.ajustes, {nombre: v("nombre"), usuario: v("usuario"), bio: fd.get("bio") || "", meta: +v("meta") || 5, metaSeg: +v("metaSeg") || 100000, plats: fd.getAll("plats").length ? fd.getAll("plats") : ["ig"]}); guardar(); aviso("Guardado"); pintar(); }
  if (k === "guion-propio") { const partes = v("p").split("\n").map(l => l.trim()).filter(Boolean).map(l => { const [a, ...r] = l.split(":"); return [a.trim(), r.join(":").trim(), ""]; });
    db.misGuiones.push({id: "m" + uid(), n: v("n"), f: v("f"), d: v("d"), por: v("por"), p: partes.length ? partes : [["Gancho", "", ""], ["Desarrollo", "", ""], ["CTA", "", ""]]}); guardar(); cerrar(); aviso("Plantilla creada"); pintar(); }
  if (k === "sync-conf") { try { localStorage.setItem(CONF_K, JSON.stringify({url: v("url"), key: v("key")})); } catch {} iniciarSync(); }
});
$("#modal").addEventListener("click", e => { if (e.target.id === "modal") cerrar(); });
addEventListener("keydown", e => { if (e.key === "Escape" && !$("#modal").hidden) cerrar(); if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && $("[data-form=post]")) $("[data-form=post]").requestSubmit(); });

async function copiar(t) { try { await navigator.clipboard.writeText(t); aviso("Copiado"); } catch { aviso("No se pudo copiar"); } }
let tAv;
function aviso(t, btn, fn) {
  const a = $("#aviso"); a.innerHTML = esc(t) + (btn ? ` <button>${esc(btn)}</button>` : ""); a.hidden = false;
  if (btn) a.querySelector("button").onclick = () => { a.hidden = true; fn(); };
  clearTimeout(tAv); tAv = setTimeout(() => a.hidden = true, btn ? 6000 : 2200);
}

/* =========================================================
   SINCRONIZACIÓN (Supabase, misma cuenta que Hub de Vida)
   ========================================================= */
const SYNC_K = "contenido:sync", CONF_K = "hub:conf";
const sync = {cli: null, user: null, estado: "apagada", msg: "", t: null, ocupado: false};
const metaSync = () => { try { return JSON.parse(localStorage.getItem(SYNC_K) || "{}"); } catch { return {}; } };
const ponMeta = m => { try { localStorage.setItem(SYNC_K, JSON.stringify({...metaSync(), ...m})); } catch {} };
const confSync = () => { let c = {}; try { c = JSON.parse(localStorage.getItem(CONF_K) || "{}"); } catch {} const g = window.HUB_CONFIG || {}; return {url: c.url || g.supabaseUrl || "", key: c.key || g.supabaseKey || ""}; };
function marcarCambio() { ponMeta({sucio: true}); if (sync.user) { clearTimeout(sync.t); sync.t = setTimeout(() => sincronizar(), 2000); } }
function fusionar(rem, loc) {
  const conId = a => a.every(x => x && typeof x === "object" && "id" in x);
  if (Array.isArray(rem) && Array.isArray(loc)) { if (conId(rem) && conId(loc)) { const m = new Map(rem.map(x => [x.id, x])); loc.forEach(x => { const r = m.get(x.id); if (!r || (x.mod || 0) >= (r.mod || 0)) m.set(x.id, x); }); return [...m.values()]; } return loc; }
  if (rem && loc && typeof rem === "object" && typeof loc === "object" && !Array.isArray(rem) && !Array.isArray(loc)) { const o = {...rem}; for (const k in loc) o[k] = k in rem ? fusionar(rem[k], loc[k]) : loc[k]; return o; }
  return loc ?? rem;
}
function limpiarBorrados(d) { const b = d.borrados || {}; for (const k in d) if (Array.isArray(d[k])) d[k] = d[k].filter(x => !(x && x.id && b[x.id])); return d; }
function cargarLib() {
  if (window.supabase) return Promise.resolve();
  return new Promise((ok, mal) => { const s = document.createElement("script"); s.src = "../lib/supabase.js"; s.onload = ok; s.onerror = mal; document.head.append(s); });
}
async function iniciarSync() {
  const {url, key} = confSync(); if (!url || !key) { sync.estado = "sin-config"; pintarSync(); return; }
  try {
    await cargarLib();
    sync.cli = supabase.createClient(url, key, {auth: {persistSession: true, autoRefreshToken: true, storageKey: "hub-auth"}});
    const {data} = await sync.cli.auth.getSession(); sync.user = data.session?.user || null;
    sync.cli.auth.onAuthStateChange((_e, s) => { const antes = sync.user; sync.user = s?.user || null; if (sync.user && !antes) sincronizar(); if (actual === "ajustes") pintar(); });
    sync.estado = sync.user ? "lista" : "sin-sesion";
    if (sync.user) sincronizar();
  } catch (e) { sync.estado = "error"; sync.msg = "Sin conexión con el servidor de sincronización"; }
  pintarSync(); if (actual === "ajustes") pintar();
}
async function sincronizar(manual) {
  if (!sync.cli || !sync.user || sync.ocupado || !navigator.onLine) return;
  sync.ocupado = true; sync.estado = "sincronizando"; pintarSync();
  try {
    const m = metaSync();
    const {data: fila, error} = await sync.cli.from("contenido_datos").select("datos, actualizado").eq("user_id", sync.user.id).maybeSingle();
    if (error) throw error;
    let subir = !!m.sucio || !fila;
    if (fila && fila.actualizado !== m.rev) {
      const remoto = fila.datos || {};
      if (m.sucio) { db = limpiarBorrados(Object.assign(VACIO(), fusionar(remoto, db))); subir = true; }
      else { db = limpiarBorrados(Object.assign(VACIO(), remoto)); try { localStorage.setItem(CLAVE, JSON.stringify(db)); } catch {} ponMeta({rev: fila.actualizado}); }
      if ($("#modal").hidden) pintar();
    }
    if (subir) {
      const ahora = new Date().toISOString();
      const {error: e2} = await sync.cli.from("contenido_datos").upsert({user_id: sync.user.id, datos: db, actualizado: ahora});
      if (e2) throw e2;
      try { localStorage.setItem(CLAVE, JSON.stringify(db)); } catch {}
      ponMeta({rev: ahora, sucio: false});
    }
    ponMeta({ultima: new Date().toISOString()}); sync.estado = "lista"; sync.msg = "";
    if (manual) aviso("Sincronizado");
  } catch (e) { sync.estado = "error"; sync.msg = traducir(e.message || e.code || "Error al sincronizar"); }
  sync.ocupado = false; pintarSync();
}
function traducir(m = "") {
  if (/Invalid login/i.test(m)) return "Email o contraseña incorrectos";
  if (/contenido_datos|relation|does not exist|schema cache/i.test(m)) return "Falta crear la tabla: pega supabase-contenido.sql en Supabase → SQL Editor.";
  if (/permission denied|42501/i.test(m)) return "Falta un permiso: pega supabase-contenido.sql en Supabase → SQL Editor.";
  if (/Failed to fetch|NetworkError|Load failed/i.test(m)) return "Sin conexión. Se sincronizará al volver internet.";
  return m;
}
async function entrar(crear) {
  const email = $("#s-email")?.value.trim(), pass = $("#s-pass")?.value;
  if (!email || !pass) return aviso("Escribe email y contraseña");
  if (!sync.cli) await iniciarSync();
  if (!sync.cli) return aviso(sync.msg || "No se pudo conectar");
  const r = crear ? await sync.cli.auth.signUp({email, password: pass}) : await sync.cli.auth.signInWithPassword({email, password: pass});
  if (r.error) { sync.estado = "error"; sync.msg = traducir(r.error.message); pintar(); return; }
  aviso("Sesión iniciada");
}
function pintarSync() {
  const el = $("#sync-punto");
  if (el) { el.dataset.e = sync.estado; el.title = {lista: "Sincronizado", sincronizando: "Sincronizando…", error: "Error de sincronización", "sin-sesion": "Sin iniciar sesión", "sin-config": "Sin configurar"}[sync.estado] || ""; }
  const c = $("#sync-card"); if (c && !c.contains(document.activeElement)) c.innerHTML = tarjetaSync();
}
function tarjetaSync() {
  const m = metaSync(), {url} = confSync();
  if (sync.user) return `<h2>Sincronización</h2><p>Conectada como <b>${esc(sync.user.email)}</b>. Tus posts se ven igual en PC, iPad e iPhone.</p>
    <p class="sub" style="margin:6px 0 10px">${sync.estado === "error" ? "⚠ " + esc(sync.msg) : m.ultima ? "Última sincronización: " + new Date(m.ultima).toLocaleString("es-CO") : ""}</p>
    <div class="fila"><button class="btn" data-act="sync-ahora">Sincronizar ahora</button><button class="btn bl" data-act="sync-salir">Cerrar sesión</button></div>`;
  if (!url) return `<h2>Sincronización</h2><form class="f" data-form="sync-conf"><label class="campo">Project URL<input name="url" required></label><label class="campo">Publishable key<input name="key" required></label><button class="btn">Conectar</button></form>`;
  return `<h2>Sincronización</h2><p class="sub" style="margin-bottom:10px">Entra con la misma cuenta de Hub de Vida.</p>${sync.estado === "error" ? `<p style="color:var(--vi);font-weight:800;margin-bottom:8px">${esc(sync.msg)}</p>` : ""}
    <div class="f"><label class="campo">Email<input id="s-email" type="email" autocomplete="email"></label><label class="campo">Contraseña<input id="s-pass" type="password" autocomplete="current-password"></label>
    <div class="fila"><button class="btn" data-act="sync-entrar">Entrar</button><button class="btn bl" data-act="sync-crear">Crear cuenta</button></div></div>`;
}
addEventListener("online", () => sincronizar());
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") sincronizar(); });

/* ---------- arranque ---------- */
/* ---------- Inspiración de diseño: plantillas de posts hechas con CSS (originales) ---------- */
P.inspiracion = "M12 3l2.5 5.5L20 9l-4 4 1 6-5-3-5 3 1-6-4-4 5.5-.5z";
SECC[1][1].splice(1, 0, ["inspiracion", "Inspiración de diseño"]); NOMBRES.inspiracion = "Inspiración de diseño";
if (location.hash.slice(1) === "inspiracion") actual = "inspiracion";
const PAL_INSP = {
  mios: {n: "Mis colores", v: ["#FFE98A", "#FF8FB8", "#14213D", "#7B1E3A", "#FFFEF7"]},
  editorial: {n: "Editorial", v: ["#EDE6DA", "#C9B8A6", "#111111", "#6B5B4B", "#FAF7F2"]},
  pastel: {n: "Pastel", v: ["#FDE2E4", "#CDE7F0", "#3D3B54", "#9A8FD1", "#FFFBF7"]},
  neon: {n: "Tech / neón", v: ["#C6FF00", "#FF3EA5", "#0B0B14", "#6C5CE7", "#F4F4F8"]},
  tierra: {n: "Tierra", v: ["#E9C46A", "#E76F51", "#264653", "#2A9D8F", "#FBF6EE"]}
};
// cada diseño: [id, nombre, categoría, formato, html, por qué funciona, tips]
const INSP = [
  ["portada-grande", "Portada de carrusel con número gigante", "Carrusel", "Carrusel", `<div class="ip ip-num"><span class="n">7</span><b>herramientas de IA</b><i>que uso cada semana para crear contenido</i><small>desliza →</small></div>`,
    "El número grande promete algo concreto y fácil de consumir; la flecha invita a deslizar (y deslizar sube el alcance).", ["Número enorme, título corto (máx. 6 palabras)", "Usa siempre la misma fuente de título", "Pon tu @ pequeño en una esquina"]],
  ["mito-realidad", "Mito vs. realidad", "Carrusel", "Carrusel", `<div class="ip ip-mito"><div class="m"><small>MITO</small><b>Necesitas 10k seguidores para cobrar UGC</b></div><div class="r"><small>REALIDAD</small><b>Las marcas pagan por tu contenido, no por tu audiencia</b></div></div>`,
    "El contraste genera tensión y desmiente una creencia: la gente guarda y comparte para «corregir» a otros.", ["Rojo/tachado para el mito, color de marca para la realidad", "Una idea por slide", "Última slide: ¿qué otro mito conoces?"]],
  ["frase-editorial", "Frase estilo revista", "Frase", "Post foto", `<div class="ip ip-frase"><span class="q">“</span><b>La constancia le gana al talento cuando el talento no publica.</b><small>— @saray.ortega</small></div>`,
    "Las frases cortas y potentes se guardan y se comparten en historias: alcance gratis.", ["Mucho espacio vacío", "Comillas gigantes como elemento gráfico", "Firma con tu @"]],
  ["checklist", "Checklist para guardar", "Educativo", "Carrusel", `<div class="ip ip-check"><b>Antes de publicar un reel</b><ul><li class="ok">Gancho en 3 s</li><li class="ok">Subtítulos</li><li class="ok">Portada bonita</li><li>CTA claro</li><li>Audio en tendencia</li></ul><small>📌 guárdalo</small></div>`,
    "Los checklists son contenido «utilitario»: la gente los guarda para volver, y los guardados son oro para el algoritmo.", ["Máximo 5–7 puntos", "Casillas visuales (✓)", "Pide explícitamente que lo guarden"]],
  ["antes-despues", "Antes / Después", "Transformación", "Carrusel", `<div class="ip ip-ad"><div class="a"><small>ANTES</small><b>Feed sin estrategia</b><span>😵‍💫</span></div><div class="d"><small>DESPUÉS</small><b>Pilares + calendario</b><span>✨</span></div></div>`,
    "Mostrar una transformación es el formato más persuasivo: el cerebro ama comparar.", ["Divide en dos mitades iguales", "El «después» con tu color de marca", "Cuenta cómo lo lograste en el caption"]],
  ["paso-a-paso", "Tutorial paso a paso", "Educativo", "Carrusel", `<div class="ip ip-pasos"><small>PASO</small><span class="n">02</span><b>Escribe tu prompt con rol + tarea + formato</b><div class="barra"><i></i><i class="on"></i><i></i><i></i></div></div>`,
    "La barra de progreso dice «sigue, ya casi», y aumenta el tiempo de visualización del carrusel.", ["Numera con dos dígitos (01, 02…)", "Una acción por slide", "Captura de pantalla real en las slides del medio"]],
  ["dato", "Dato impactante", "Dato", "Post foto", `<div class="ip ip-dato"><span class="n">73%</span><b>de las personas compra después de ver un video UGC</b><small>Fuente: tu fuente aquí</small></div>`,
    "Un número sorprendente detiene el scroll; si es de tu nicho, te posiciona como experta.", ["El número ocupa media pieza", "Cita siempre la fuente", "Debajo: tu opinión en el caption"]],
  ["error-comun", "El error número 1", "Carrusel", "Carrusel", `<div class="ip ip-error"><span class="x">✕</span><b>El error #1 al pedir colaboraciones</b><i>(y qué escribir en su lugar)</i></div>`,
    "El miedo a equivocarse engancha más que la promesa de ganar. Funciona como portada de carrusel o de reel.", ["Ícono de ✕ grande", "Promete la solución entre paréntesis", "En la última slide: la plantilla correcta"]],
  ["comparativa", "Comparativa de herramientas", "Comparativa", "Carrusel", `<div class="ip ip-vs"><div><b>ChatGPT</b><small>ideas rápidas</small></div><span class="vs">VS</span><div><b>Claude</b><small>textos largos</small></div></div>`,
    "Las comparaciones generan debate en comentarios (todos tienen su favorita) y eso multiplica el alcance.", ["Dos columnas simétricas", "Termina preguntando: ¿cuál usas tú?", "Sé honesta: pros y contras"]],
  ["testimonio", "Testimonio / resultado de clienta", "Prueba social", "Post foto", `<div class="ip ip-testi"><div class="estrellas">★★★★★</div><b>“En 2 meses triplicamos las ventas por Instagram”</b><small>— Laura, cliente de Alma Studio</small></div>`,
    "La prueba social vende sin vender. Ideal para tu agencia y tu portafolio UGC.", ["Estrellas o captura del mensaje real", "Resultado con número", "Nombre y foto (con permiso)"]],
  ["detras", "Detrás de cámaras", "Behind the scenes", "Carrusel", `<div class="ip ip-bts"><div class="fotos"><i></i><i></i><i></i></div><b>Así grabo 4 videos UGC en 1 hora</b><small>mi set-up real</small></div>`,
    "Mostrar el proceso humaniza tu marca y genera confianza en marcas que quieren contratarte.", ["Collage de 3 fotos reales", "Texto corto sobre la foto", "Etiqueta las herramientas que usas"]],
  ["guarda-esto", "Guarda esto (plantilla)", "Plantilla", "Carrusel", `<div class="ip ip-plant"><small>PLANTILLA</small><b>Mensaje para pitchear a una marca</b><div class="lineas"><i></i><i></i><i class="c"></i><i></i></div><span>📌 GUÁRDALO</span></div>`,
    "Dar una plantilla lista para copiar es de lo que más se guarda y se comparte por DM.", ["Simula un documento o nota", "Resalta las partes a personalizar", "CTA: «comenta PLANTILLA y te la envío»"]],
  ["pregunta", "Pregunta a la comunidad", "Comunidad", "Post foto", `<div class="ip ip-preg"><b>¿Qué te frena para empezar a crear contenido?</b><div class="ops"><span>A. El miedo</span><span>B. El tiempo</span><span>C. Las ideas</span></div></div>`,
    "Las preguntas con opciones bajan la barrera para comentar. Más comentarios = más alcance.", ["Opciones A/B/C", "Responde todos los comentarios la primera hora", "Usa las respuestas para tus próximos videos"]],
  ["lista-numerada", "Lista editorial", "Educativo", "Carrusel", `<div class="ip ip-lista"><b>5 hábitos de las creadoras que crecen</b><ol><li>Publican aunque no sea perfecto</li><li>Repiten lo que funciona</li><li>Responden todo</li><li>Graban en bloque</li><li>Miden cada semana</li></ol></div>`,
    "Las listas son escaneables: en 2 segundos se entiende el valor del post.", ["Números grandes de color", "Frases de máximo 5 palabras", "Una slide extra para el detalle de cada punto"]],
  ["lanzamiento", "Anuncio de lanzamiento", "Venta", "Post foto", `<div class="ip ip-lanz"><small>NUEVO</small><b>Guía de prompts para emprendedoras</b><span class="precio">Disponible hoy · link en bio</span><i class="destello">✦</i></div>`,
    "Un anuncio claro y emocionante para tus infoproductos o servicios de la agencia.", ["Etiqueta «NUEVO» o «ÚLTIMOS CUPOS»", "Beneficio en el título, no el nombre del producto", "Fecha o urgencia real"]],
  ["moodboard", "Moodboard / estética", "Inspiración", "Carrusel", `<div class="ip ip-mood"><i></i><i></i><i></i><i></i><b>mood de diciembre</b></div>`,
    "Los moodboards son contenido aspiracional que se guarda mucho en nichos de moda, belleza y viajes (tus nichos UGC).", ["Cuadrícula irregular de fotos", "Paleta de 4 colores", "Texto mínimo, en minúscula"]],
  ["hilo", "Hilo / tweet", "Opinión", "Post foto", `<div class="ip ip-tweet"><div class="cab"><i></i><div><b>Saray Ortega</b><small>@saray.ortega</small></div></div><p>Nadie habla de esto: el contenido que más vende es el que enseña a pensar, no el que enseña a hacer.</p><small>12:45 · 16 dic</small></div>`,
    "El formato de tweet se lee como una opinión personal: genera conversación y se comparte en historias.", ["Opinión fuerte, no obvia", "Fondo liso de tu color", "Sin hashtags dentro de la imagen"]],
  ["agenda-visual", "Calendario / reto de 7 días", "Reto", "Carrusel", `<div class="ip ip-reto"><b>Reto 7 días de contenido</b><div class="dias">${[1, 2, 3, 4, 5, 6, 7].map(d => `<span class="${d < 4 ? "on" : ""}">${d}</span>`).join("")}</div><small>¿te unes? comenta RETO</small></div>`,
    "Los retos crean hábito en tu audiencia: vuelven cada día y comentan su avance.", ["Días numerados como casillas", "Una tarea simple por día", "Comparte los resultados de la comunidad"]]
];
const INSP_CATS = [...new Set(INSP.map(x => x[2]))];
VISTAS.inspiracion = () => { const pal = PAL_INSP[ui.inspPal] || PAL_INSP.mios, cat = ui.inspCat || "";
  const vs = `--a:${pal.v[0]};--b:${pal.v[1]};--c:${pal.v[2]};--d:${pal.v[3]};--e:${pal.v[4]}`;
  return `<section class="t s12 insp-cab"><h2>✨ Inspiración de diseño</h2><p class="sub">Plantillas de posts que funcionan, listas para recrear en Canva o CapCut. Cambia la paleta para ver cómo quedan con otros colores y toca «Usar» para llevar la idea a tu calendario.</p>
    <div class="chips">${Object.entries(PAL_INSP).map(([k, p]) => `<button class="chip ${k === (ui.inspPal || "mios") ? "on" : ""}" data-act="insp-pal" data-id="${k}"><span class="ip-sw" style="background:linear-gradient(90deg,${p.v.slice(0, 4).join(",")})"></span>${p.n}</button>`).join("")}</div>
    <div class="chips" style="margin-top:8px"><button class="chip ${!cat ? "on" : ""}" data-act="insp-cat" data-id="">Todas</button>${INSP_CATS.map(c => `<button class="chip ${c === cat ? "on" : ""}" data-act="insp-cat" data-id="${esc(c)}">${esc(c)}</button>`).join("")}</div></section>
  <div class="insp-g" style="${vs}">${INSP.filter(x => !cat || x[2] === cat).map(([id, n, c, f, html, por, tips]) => `<article class="insp-it"><div class="ip-marco">${html}</div><div class="insp-t"><small>${esc(c)} · ${esc(f)}</small><b>${esc(n)}</b><p>${esc(por)}</p><ul>${tips.map(t => `<li>${esc(t)}</li>`).join("")}</ul>
    <button class="btn mini" data-act="insp-usar" data-titulo="${esc(n)}" data-formato="${esc(f)}" data-notas="${esc("Diseño: " + n + "\n" + tips.map(t => "• " + t).join("\n"))}">${ico("mas")}Usar en un post</button></div></article>`).join("")}</div>
  <p class="sub" style="grid-column:1/-1;text-align:center;margin:18px 0">Más referencias: busca en Pinterest «instagram carousel design», «editorial instagram post» o «aesthetic infographic» y guarda tus favoritas en un tablero.</p>`; };

pintar();
iniciarSync();
if ("serviceWorker" in navigator && location.protocol === "https:" && !/claude|anthropic/.test(location.hostname)) navigator.serviceWorker.register("sw.js").catch(() => {});
window.__contenido = {db: () => db, ui};
}

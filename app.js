{
/* =========================================================
   Hub de Vida + Metas 2027 — todo se guarda en este dispositivo
   ========================================================= */
const CLAVE = "hub2";
const VACIO = () => ({
  ajustes: {nombre: "", moneda: "COP"},
  intencion: {}, prioridades: [], eventos: [], metas: [], habitos: [],
  movs: [], presupuestos: {}, tablero: [], listas: {casa: [], compras: [], escuela: [], deseos: []},
  menu: {}, ciclo: {inicios: [], duracion: 28, regla: 5}, diario: {}
});
let db;
try { db = Object.assign(VACIO(), JSON.parse(localStorage.getItem(CLAVE) || "null") || {}); } catch { db = VACIO(); }
const guardar = () => { try { localStorage.setItem(CLAVE, JSON.stringify(db)); } catch { aviso("No hay espacio: quita imágenes del moodboard"); } try { marcarCambio(); } catch {} };

/* --- migrar datos de la primera versión --- */
try {
  if (!localStorage.getItem(CLAVE)) {
    const v = k => JSON.parse(localStorage.getItem("hub:" + k) || "[]");
    v("agenda").forEach(e => db.eventos.push({id: uid(), t: e.t, d: e.d, h: e.h || "", cat: "Personal"}));
    v("gastos").forEach(x => db.movs.push({id: uid(), tipo: "gasto", c: x.c, m: x.m, cat: x.cat, d: x.d}));
    v("metas").forEach(m => db.metas.push({id: uid(), t: m.t, porque: "", area: m.area, p: m.p, f: m.f, hitos: [],
      acciones: m.acciones.map(a => ({id: uid(), t: a.t, hecha: a.hecha})), hab: m.hab}));
    const L = (k, dest) => v(k).forEach(x => db.listas[dest].push({id: uid(), t: x.texto, hecha: x.hecha}));
    L("Casa/Tareas de casa", "casa"); L("Casa/Lista de compras", "compras");
    v("Inicio/Prioridades de la semana").forEach(x => db.prioridades.push({id: uid(), t: x.texto, hecha: x.hecha}));
    ["Negocio/Proyectos", "Negocio/Pendientes", "Negocio/Ideas"].forEach((k, i) =>
      v(k).forEach(x => db.tablero.push({id: uid(), t: x.texto, col: x.hecha ? 2 : [1, 0, 0][i]})));
    guardar();
  }
} catch {}

/* --- utilidades --- */
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
let HOYX = null; // día que se está registrando en Hábitos (para marcar días pasados)
const hoyReal = () => iso(new Date());
const hoy = () => HOYX || iso(new Date());
const fecha = s => new Date(s + "T00:00");
const masDias = (s, n) => { const d = fecha(s); d.setDate(d.getDate() + n); return iso(d); };
const difDias = (a, b) => Math.round((fecha(b) - fecha(a)) / 864e5);
const fCorta = s => fecha(s).toLocaleDateString("es", {day: "numeric", month: "short"});
const fLarga = s => fecha(s).toLocaleDateString("es", {weekday: "long", day: "numeric", month: "long"});
const dinero = (n, cur) => { cur = cur || db.ajustes.moneda || "COP"; try { return (+n || 0).toLocaleString("es", {style: "currency", currency: cur, maximumFractionDigits: ["COP", "CLP"].includes(cur) ? 0 : 2}); } catch { return (+n || 0).toFixed(2) + " " + cur; } };
const pct = (a, b) => b ? Math.round(100 * a / b) : 0;
const porId = (arr, id) => arr.find(x => x.id === id);
function aviso(t) { const a = document.getElementById("aviso"); a.textContent = t; a.hidden = false; clearTimeout(aviso.t); aviso.t = setTimeout(() => a.hidden = true, 2200); }

const CATS_EV = {Personal: "#FF8FB8", Negocio: "#7B1E3A", Salud: "#FFE98A", Escuela: "#14213D", Casa: "#FFFEF7"};
const AREAS = ["Personal", "Negocio", "Salud", "Dinero", "Aprendizaje", "Relaciones", "Hogar"];
const CATS_G = ["Casa", "Comida", "Negocio", "Transporte", "Salud", "Personal", "Ocio", "Ahorro", "Otros"];
const CATS_I = ["UGC", "Colaboraciones", "Infoproductos", "Agencia", "Negocio", "Sueldo", "Ventas", "Otros"];
const DIAS = ["lun", "mar", "mié", "jue", "vie", "sáb", "dom"];
const ANIMOS = ["😞", "😕", "😐", "🙂", "😄"];
const HCOL = ["#7B1E3A", "#FF8FB8", "#14213D", "#FFE98A"];

/* --- estado de la interfaz (no se guarda) --- */
const ui = {mes: hoy().slice(0, 7), dia: hoy(), area: "Todas", fmes: hoy().slice(0, 7), ddia: hoy()};

/* =========================================================
   SECCIONES
   ========================================================= */
const SECC = [
  ["inicio", "Inicio", "☀"], ["agenda", "Agenda", "📅"], ["habitos", "Hábitos", "✔"], ["diario", "Agradecimiento", "🙏"], ["revision", "Mi revisión", "📊"],
  ["redes", "Redes y marca", "📱"], ["colabs", "UGC y marcas", "🤝"], ["agencia", "Agencia", "🚀"], ["negocio", "Negocio", "💼"],
  ["uni", "Universidad", "🏫"], ["vol", "Voluntariados", "🌍"], ["metas", "Metas 2027", "🎯"], ["libro", "Mi libro", "✍"], ["cursos", "Cursos", "🎓"], ["lecturas", "Lecturas", "📚"], ["ideas", "Mi cerebro", "🧠"], ["idiomas", "Idiomas", "🗣"], ["ajedrez", "Ajedrez", "♟"],
  ["finanzas", "Finanzas", "💶"], ["salud", "Salud", "🩺"], ["ciclo", "Ciclo", "🌸"], ["casa", "Casa", "🏡"], ["viajes", "Viajes", "✈"], ["gym", "Gimnasio", "💪"],
  ["ajustes", "Ajustes", "⚙"]
];
const GRUPOS = [["Mi día", ["inicio", "agenda", "habitos", "diario", "revision"]], ["Mi marca", ["redes", "colabs", "agencia", "negocio"]],
  ["Crecer", ["uni", "vol", "metas", "ideas", "idiomas", "ajedrez", "libro", "cursos", "lecturas"]], ["Mi vida", ["finanzas", "salud", "ciclo", "gym", "casa", "viajes"]]];

/* ---------- piezas comunes ---------- */
const check = (act, id, on, extra = "") => `<input type="checkbox" class="check" data-act="${act}" data-id="${id}" ${extra} ${on ? "checked" : ""} aria-label="Hecho">`;
function lista(nombre, items, ph) {
  return `<ul class="lista" data-sort="${nombre}">${items.length ? items.map(x => `<li data-id="${x.id}" class="${x.hecha ? "hecha" : ""}"><span class="asa" aria-hidden="true">⋮⋮</span>${check("lista-check", x.id, x.hecha, `data-l="${nombre}"`)}<span class="txt">${esc(x.t)}</span><button class="x" data-act="lista-borrar" data-l="${nombre}" data-id="${x.id}" aria-label="Borrar">✕</button></li>`).join("")
    : `<li class="vacio">Todavía no hay nada aquí</li>`}</ul>
    <form class="f" data-form="lista" data-l="${nombre}"><input name="t" placeholder="${ph}" required autocomplete="off"><button class="btn">+</button></form>`;
}
const getLista = n => n === "prioridades" ? db.prioridades : db.listas[n];
const progMeta = m => { const t = m.acciones.length + m.hitos.length; return pct(m.acciones.filter(a => a.hecha).length + m.hitos.filter(a => a.hecha).length, t); };
const lunes = d => masDias(d, -((fecha(d).getDay() + 6) % 7));
const hechosSemana = (hb, d = hoy()) => { const l = lunes(d); let n = 0; for (let i = 0; i < 7; i++) if (hb.dias[masDias(l, i)]) n++; return n; };
const frecH = hb => hb.frec || (+hb.meta >= 7 ? "diario" : "veces");
const tocaH = (hb, d = hoy()) => frecH(hb) !== "dias" || !hb.diasSem?.length || hb.diasSem.includes((fecha(d).getDay() + 6) % 7);
const metaH = hb => { const f = frecH(hb); return f === "diario" ? 7 : f === "dias" ? (hb.diasSem?.length || 7) : (+hb.meta || 7); };
const rachaSem = hb => { let n = 0, l = lunes(hoy()); if (hechosSemana(hb, l) < metaH(hb)) l = masDias(l, -7); while (hechosSemana(hb, l) >= metaH(hb)) { n++; l = masDias(l, -7); } return n; };
const racha = hb => { let n = 0, d = hoy(); if (!hb.dias[d]) d = masDias(d, -1); while (hb.dias[d]) { n++; d = masDias(d, -1); } return n; };
const movsMes = m => db.movs.filter(x => x.d.startsWith(m));
const sumar = (arr, tipo) => arr.filter(x => x.tipo === tipo).reduce((s, x) => s + mBase(x), 0);

/* ---------- INICIO ---------- */
function vInicio() {
  const d = hoy(), evs = evVis(d, d).sort((a, b) => (a.h || "99").localeCompare(b.h || "99"));
  const metas = [...db.metas].sort((a, b) => a.p - b.p);
  const mm = movsMes(d.slice(0, 7)), gasto = sumar(mm, "gasto"), ingreso = sumar(mm, "ingreso");
  const habHoy = db.habitos.filter(h => h.dias[d]).length;
  const pasos = metas.flatMap(m => m.acciones.filter(a => !a.hecha).slice(0, 1).map(a => ({a, m}))).slice(0, 4);
  const hora = new Date().getHours(), saludo = hora < 13 ? "Buenos días" : hora < 20 ? "Buenas tardes" : "Buenas noches";
  const proximos = evVis(masDias(d, 1), masDias(d, 60)).sort((a, b) => (a.d + a.h).localeCompare(b.d + b.h)).slice(0, 3);
  return `
  <section class="hero">
    <div>
      <h2>${saludo}${db.ajustes.nombre ? ", " + esc(db.ajustes.nombre) : ""} ✨</h2>
      <p>${evs.length ? `Hoy tienes ${evs.length} ${evs.length === 1 ? "cosa" : "cosas"} en tu agenda.` : "Tu agenda de hoy está libre."} ${db.metas.length ? `Vas por el ${pct(db.metas.reduce((s, m) => s + progMeta(m), 0), db.metas.length * 100)}% de tus metas 2027.` : ""}</p>
      ${db.intencion[d] ? `<p class="int-txt">✨ “${esc(db.intencion[d])}”</p>` : ""}<form class="intencion" data-form="intencion"><textarea name="t" rows="2" placeholder="Mi intención para hoy…" aria-label="Intención del día">${esc(db.intencion[d] || "")}</textarea><button class="btn am">${db.intencion[d] ? "Cambiar" : "Guardar"}</button></form>
    </div>
    <div class="stats">
      <div class="stat"><span class="num">${evs.length}</span><small>eventos hoy</small></div>
      <div class="stat"><span class="num">${habHoy}/${db.habitos.length}</span><small>hábitos hoy</small></div>
      <div class="stat"><span class="num">${db.metas.length}</span><small>metas 2027</small></div>
      <div class="stat"><span class="num">${dinero(ingreso - gasto)}</span><small>balance del mes</small></div>
    </div>
  </section>
  <section class="t am"><h2>Hoy <button class="btn cl mini" data-act="ir" data-id="agenda">Agenda</button></h2>
    <ul class="lista">${evs.length ? evs.map(e => `<li><span class="hora">${rangoHora(e)}</span><span class="punto" style="background:${CATS_EV[e.cat] || "#fff"}"></span><span class="txt">${esc(e.t)}</span></li>`).join("") : `<li class="vacio">Nada agendado hoy</li>`}</ul>
    ${proximos.length ? `<h3>Próximamente</h3><ul class="lista">${proximos.map(e => `<li><span class="chip">${fCorta(e.d)}</span><span class="txt">${esc(e.t)}</span></li>`).join("")}</ul>` : ""}
  </section>
  <section class="t vi"><h2>Metas 2027 <button class="btn mini" data-act="ir" data-id="metas">Ver mapa</button></h2>
    ${metas.length ? metas.slice(0, 4).map(m => `<div class="fila-meta"><div class="top"><span>${esc(m.t)}</span><span>${progMeta(m)}%</span></div><div class="barra-p"><div style="width:${progMeta(m)}%"></div></div></div>`).join("") : `<p class="vacio">Crea tu primera meta en Metas 2027</p>`}
    ${pasos.length ? `<h3>Próximos pasos</h3><ul class="lista">${pasos.map(({a, m}) => `<li>${check("accion-check", a.id, false, `data-m="${m.id}"`)}<span class="txt">${esc(a.t)}</span></li>`).join("")}</ul>` : ""}
  </section>
  <section class="t ro"><h2>Prioridades de la semana</h2>${lista("prioridades", db.prioridades, "Añadir prioridad")}</section>
  <section class="t s6"><h2>Hábitos de hoy <button class="btn cl mini" data-act="ir" data-id="habitos">Todos</button></h2>
    ${db.habitos.length ? `<div class="hoy-hab">${db.habitos.map(h => `<button class="${h.dias[d] ? "si" : ""}" data-act="hab-dia" data-id="${h.id}" data-d="${d}">${h.dias[d] ? "✓ " : ""}${esc(h.t)}</button>`).join("")}</div>` : `<p class="vacio">Añade hábitos en la sección Hábitos</p>`}
  </section>
  <section class="t s6 cr"><h2>Este mes <button class="btn cl mini" data-act="ir" data-id="finanzas">Finanzas</button></h2>
    <ul class="lista"><li><span class="txt">Ingresos</span><span class="der">${dinero(ingreso)}</span></li><li><span class="txt">Gastos</span><span class="der">${dinero(gasto)}</span></li><li><span class="txt"><b>Balance</b></span><span class="der">${dinero(ingreso - gasto)}</span></li></ul>
  </section>`;
}

/* ---------- AGENDA ---------- */
function vAgenda() {
  return `<section class="t s8 cal-t"><div id="ec"></div></section>${ladoAgenda()}`;
}
function ladoAgenda() {
  const evs = evVis(ui.dia, ui.dia).sort((a, b) => (a.h || "").localeCompare(b.h || ""));
  const p = ui.pre || {};
  return `<section class="t am" id="lado-agenda"><h2 class="cap">${fLarga(ui.dia)}</h2>
    <ul class="lista">${evs.length ? evs.map(e => `<li><span class="hora">${rangoHora(e)}</span><span class="punto" style="background:${CATS_EV[e.cat]}"></span><span class="txt">${esc(e.t)}${e.nota ? `<br><span class="sub">${esc(e.nota)}</span>` : ""}</span><button class="x" data-act="ev-abrir" data-id="${e.id}" aria-label="Editar">✎</button></li>`).join("") : `<li class="vacio">Sin eventos este día. Toca o arrastra sobre el calendario para crear uno.</li>`}</ul>
    <form class="f form-ev" data-form="evento">
      <input name="t" placeholder="Añade un título" required autocomplete="off" id="ev-titulo">
      <input name="d" type="date" value="${p.d || ui.dia}" required aria-label="Fecha">
      <label class="campo-check todo-dia"><input type="checkbox" class="check" name="todo" ${p.todo ? "checked" : ""}> Todo el día</label>
      <div class="horas"><label class="campo">De<input name="h" type="time" value="${p.h || ""}" aria-label="Hora de inicio"></label><label class="campo">A<input name="hf" type="time" value="${p.hf || ""}" aria-label="Hora de fin"></label></div>
      <select name="cat" aria-label="Categoría">${Object.keys(CATS_EV).map(c => `<option>${c}</option>`).join("")}</select>
      <input name="nota" placeholder="Nota (opcional)">
      <button class="btn">Añadir</button>
    </form>
    <div class="chips" style="margin-top:12px">${Object.entries(CATS_EV).map(([c, col]) => `<span class="chip"><span class="punto" style="background:${col}"></span>${c}</span>`).join("")}</div>
  </section>`;
}
const masHora = (h, n = 60) => { if (!h) return ""; const [a, b] = h.split(":").map(Number), t = Math.min(23 * 60 + 59, a * 60 + b + n); return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`; };
const rangoHora = e => e.h ? `${e.h}${e.hf ? "–" + e.hf : ""}` : "Todo el día";
function modalEvento(e) {
  return `<h2><span>Editar evento</span><button class="x" data-act="cerrar" aria-label="Cerrar">✕</button></h2>
  <form class="f" data-form="ev-editar" data-id="${e.id}">
    <label class="campo" style="flex-basis:100%">Título<input name="t" value="${esc(e.t)}" required></label>
    <label class="campo">Fecha<input type="date" name="d" value="${e.d}" required></label>
    <label class="campo-check todo-dia"><input type="checkbox" class="check" name="todo" ${!e.h ? "checked" : ""}> Todo el día</label>
    <div class="horas"><label class="campo">De<input type="time" name="h" value="${e.h || ""}"></label><label class="campo">A<input type="time" name="hf" value="${e.hf || masHora(e.h)}"></label></div>
    <label class="campo">Categoría<select name="cat">${Object.keys(CATS_EV).map(c => `<option ${c === e.cat ? "selected" : ""}>${c}</option>`).join("")}</select></label>
    <label class="campo" style="flex-basis:100%">Nota<input name="nota" value="${esc(e.nota || "")}"></label>
    <div class="fila-btn" style="flex-basis:100%;justify-content:space-between"><button type="button" class="btn peligro mini" data-act="ev-borrar" data-id="${e.id}">Borrar evento</button><button class="btn am">Guardar</button></div>
  </form>`;
}

/* ---------- METAS 2027 ---------- */
function vMetas() {
  const ms = db.metas.filter(m => ui.area === "Todas" || m.area === ui.area).sort((a, b) => a.p - b.p || a.f.localeCompare(b.f));
  const trim = f => f < "2027-04-01" ? 0 : f < "2027-07-01" ? 1 : f < "2027-10-01" ? 2 : 3;
  const T = [["T1", "Enero – Marzo"], ["T2", "Abril – Junio"], ["T3", "Julio – Septiembre"], ["T4", "Octubre – Diciembre"]];
  const total = db.metas.length ? pct(db.metas.reduce((s, m) => s + progMeta(m), 0), db.metas.length * 100) : 0;
  return `
  <section class="t s8 vi"><h2>Mi año 2027</h2>
    <p>Convierte cada meta en un plan: fecha, prioridad, hitos, acciones concretas y las habilidades que necesitas.</p>
    <div style="margin-top:14px" class="fila-meta"><div class="top"><span>Progreso total</span><span>${total}%</span></div><div class="barra-p"><div style="width:${total}%"></div></div></div>
  </section>
  <section class="t am"><h2>Nueva meta</h2><p class="sub">Escribe tu meta y luego tócala para planificarla.</p>
    <button class="btn" style="margin-top:12px;width:100%" data-act="meta-nueva">+ Crear meta</button></section>
  <div class="filtros">${["Todas", ...AREAS].map(a => `<button class="${ui.area === a ? "on" : ""}" data-act="area" data-id="${a}">${a}</button>`).join("")}</div>
  <div class="mapa mapa-metas">${T.map(([t, r], i) => { const de = ms.filter(m => trim(m.f) === i); return `
    <div class="trim"><h3>${t} · 2027</h3><p class="sub">${r}</p>
      ${de.length ? de.map(m => `<button class="meta p${m.p}" data-act="meta-abrir" data-id="${m.id}">
        <b>${esc(m.t)}</b><div class="chips"><span class="chip">${m.area}</span><span class="chip">📅 ${fCorta(m.f)}</span></div>
        <div class="barra-p"><div style="width:${progMeta(m)}%"></div></div>
        <p class="sub" style="margin-top:4px">${progMeta(m)}% · ${m.acciones.filter(a => !a.hecha).length} acciones pendientes</p></button>`).join("") : `<p class="vacio">Sin metas en este trimestre</p>`}
    </div>`; }).join("")}</div>
  <section class="t s12 mm-t"><h2>Mapa mental de mi 2027 <span class="sub">Toca una meta para abrirla · arrastra para moverte</span></h2><div id="mapa-mental" class="mm"></div></section>
  ${db.metas.length ? `<section class="t s12"><h2>Progreso por meta</h2><div class="fig" style="min-height:${Math.max(160, db.metas.length * 44)}px"><canvas id="ch-metas"></canvas></div></section>` : ""}
  <section class="t s6"><h2>Habilidades que voy a desarrollar</h2>
    ${(() => { const hs = [...new Set(db.metas.flatMap(m => m.hab))]; return hs.length ? `<div class="chips">${hs.map((h, i) => `<span class="chip ${["am", "ro", "vi", "ma"][i % 4]}">${esc(h)}</span>`).join("")}</div>` : `<p class="vacio">Se llenará con las habilidades de tus metas</p>`; })()}
  </section>
  <section class="t s6 ro"><h2>Próximos hitos</h2>
    ${(() => { const hs = db.metas.flatMap(m => m.hitos.filter(h => !h.hecha).map(h => ({h, m}))).sort((a, b) => a.h.f.localeCompare(b.h.f)).slice(0, 6);
      return hs.length ? `<ul class="lista">${hs.map(({h, m}) => `<li><span class="chip">${fCorta(h.f)}</span><span class="txt">${esc(h.t)}<br><span class="sub">${esc(m.t)}</span></span></li>`).join("")}</ul>` : `<p class="vacio">Añade hitos con fecha dentro de cada meta</p>`; })()}
  </section>`;
}
function modalMeta(m) {
  const p = progMeta(m);
  return `<h2><span>${esc(m.t)}</span><button class="x" data-act="cerrar" aria-label="Cerrar">✕</button></h2>
  <div class="ciclo-dia" style="margin-bottom:14px"><div class="anillo" style="--p:${p}"><span>${p}%</span></div>
    <div class="chips"><span class="chip">${m.area}</span><span class="chip ${["", "vi", "ro", "am"][m.p]}">Prioridad ${["", "alta", "media", "baja"][m.p]}</span><span class="chip">📅 ${fecha(m.f).toLocaleDateString("es", {day: "numeric", month: "long", year: "numeric"})}</span></div></div>
  <form class="f" data-form="meta-editar" data-id="${m.id}">
    <label class="campo" style="flex-basis:100%">Meta<input name="t" value="${esc(m.t)}" required></label>
    <label class="campo" style="flex-basis:100%">¿Por qué es importante para mí?<textarea name="porque" style="min-height:70px">${esc(m.porque)}</textarea></label>
    <label class="campo">Área<select name="area">${AREAS.map(a => `<option ${a === m.area ? "selected" : ""}>${a}</option>`).join("")}</select></label>
    <label class="campo">Prioridad<select name="p">${["alta", "media", "baja"].map((x, i) => `<option value="${i + 1}" ${m.p === i + 1 ? "selected" : ""}>${x}</option>`).join("")}</select></label>
    <label class="campo">Fecha límite<input type="date" name="f" value="${m.f}"></label>
    <button class="btn" style="align-self:end">Guardar cambios</button>
  </form>
  <h3 style="margin-top:20px">Hitos (con fecha)</h3>
  <ul class="lista">${m.hitos.map(h => `<li class="${h.hecha ? "hecha" : ""}">${check("hito-check", h.id, h.hecha, `data-m="${m.id}"`)}<span class="chip">${fCorta(h.f)}</span><span class="txt">${esc(h.t)}</span><button class="x" data-act="hito-borrar" data-m="${m.id}" data-id="${h.id}">✕</button></li>`).join("") || `<li class="vacio">Divide la meta en etapas</li>`}</ul>
  <form class="f" data-form="hito" data-id="${m.id}"><input name="t" placeholder="Hito" required><input type="date" name="f" value="${m.f}" class="corto" style="flex-basis:150px"><button class="btn">+</button></form>
  <h3 style="margin-top:20px">Acciones concretas</h3>
  <ul class="lista">${m.acciones.map(a => `<li class="${a.hecha ? "hecha" : ""}">${check("accion-check", a.id, a.hecha, `data-m="${m.id}"`)}<span class="txt">${esc(a.t)}</span><button class="x" data-act="accion-borrar" data-m="${m.id}" data-id="${a.id}">✕</button></li>`).join("") || `<li class="vacio">¿Cuál es el primer paso?</li>`}</ul>
  <form class="f" data-form="accion" data-id="${m.id}"><input name="t" placeholder="Acción" required><button class="btn">+</button></form>
  <h3 style="margin-top:20px">Habilidades por desarrollar</h3>
  <div class="chips">${m.hab.map((h, i) => `<button class="chip ro" data-act="hab-quitar" data-m="${m.id}" data-id="${i}">${esc(h)} ✕</button>`).join("") || `<span class="vacio">Ninguna todavía</span>`}</div>
  <form class="f" data-form="habilidad" data-id="${m.id}"><input name="t" placeholder="Habilidad" required><button class="btn">+</button></form>
  <div class="fila-btn" style="margin-top:22px;justify-content:space-between"><button class="btn peligro mini" data-act="meta-borrar" data-id="${m.id}">Borrar meta</button><button class="btn am" data-act="cerrar">Listo</button></div>`;
}

/* ---------- HÁBITOS ---------- */
function vHabitos() {
  const l = lunes(hoy()), dias = []; for (let i = 0; i < 7; i++) dias.push(masDias(l, i));
  const opts = v => [1, 2, 3, 4, 5, 6, 7].map(n => `<option value="${n}" ${n === v ? "selected" : ""}>${n} ${n === 1 ? "día" : "días"}/sem</option>`).join("");
  return `
  <section class="t s8"><h2>Esta semana <span class="sub">lunes a domingo</span></h2>
    ${db.habitos.length ? `<div class="scroll"><table class="hab-tabla"><thead><tr><th>Hábito</th>${dias.map(d => `<th class="${d === hoy() ? "hoy-col" : ""}">${fecha(d).toLocaleDateString("es", {weekday: "short"}).slice(0, 3)}<br>${fecha(d).getDate()}</th>`).join("")}<th>Meta</th><th></th></tr></thead>
    <tbody>${db.habitos.map(h => { const n = hechosSemana(h), m = metaH(h), ok = n >= m; return `<tr><td>${esc(h.t)}<br><select class="hmeta" data-hmeta="${h.id}" aria-label="Días por semana">${opts(m)}</select></td>${dias.map(d => `<td><button class="dia ${h.dias[d] ? "si" : ""} ${d > hoy() ? "futuro" : ""}" style="--hc:${h.color}" data-act="hab-dia" data-id="${h.id}" data-d="${d}" ${d > hoy() ? "disabled" : ""} aria-label="${esc(h.t)} ${d}">${h.dias[d] ? "✓" : ""}</button></td>`).join("")}
      <td class="racha"><span class="chip ${ok ? "am" : ""}">${ok ? "✓ " : ""}${n}/${m}</span><br><small>🔥 ${rachaSem(h)} sem</small></td><td><button class="x" data-act="hab-borrar" data-id="${h.id}" aria-label="Borrar">✕</button></td></tr>`; }).join("")}</tbody></table></div>`
    : `<p class="vacio">Añade tu primer hábito: agua, leer, moverte, meditar…</p>`}
    <form class="f" data-form="habito"><input name="t" placeholder="Nuevo hábito" required><select name="meta" class="corto" style="flex-basis:150px" aria-label="Días por semana">${opts(5)}</select><button class="btn">Añadir</button></form>
    <p class="sub" style="margin-top:8px">Elige cuántos días por semana quieres cumplir cada hábito. La racha 🔥 cuenta las semanas seguidas en que lo lograste.</p>
  </section>
  <section class="t ro"><h2>Resumen del mes</h2>
    ${db.habitos.length ? db.habitos.map(h => { const mes = hoy().slice(0, 7), n = Object.keys(h.dias).filter(d => d.startsWith(mes) && h.dias[d]).length, obj = Math.max(1, Math.round(metaH(h) / 7 * fecha(hoy()).getDate()));
      return `<div class="fila-meta"><div class="top"><span>${esc(h.t)}</span><span>${n}/${obj} días</span></div><div class="barra-p"><div style="width:${Math.min(100, pct(n, obj))}%"></div></div></div>`; }).join("") : `<p class="vacio">Aquí verás tu constancia</p>`}
    <p class="sub" style="margin-top:8px">El objetivo del mes se calcula con tu meta semanal.</p>
  </section>`;
}

/* ---------- FINANZAS ---------- */
function vFinanzas() {
  const mm = movsMes(ui.fmes), ing = sumar(mm, "ingreso"), gas = sumar(mm, "gasto");
  const por = {}; mm.filter(x => x.tipo === "gasto").forEach(x => por[x.cat] = (por[x.cat] || 0) + mBase(x));
  const cats = [...new Set([...Object.keys(db.presupuestos).filter(c => db.presupuestos[c] > 0), ...Object.keys(por)])];
  const nombreMes = fecha(ui.fmes + "-01").toLocaleDateString("es", {month: "long", year: "numeric"});
  return `
  <div class="filtros"><button data-act="fmes" data-id="-1" aria-label="Mes anterior">‹</button><b class="cap" style="font-family:Fredoka;font-size:1.2rem">${nombreMes}</b><button data-act="fmes" data-id="1" aria-label="Mes siguiente">›</button></div>
  <div class="cifras">
    <div class="cifra"><small><b>Ingresos</b></small><span class="num">${dinero(ing)}</span></div>
    <div class="cifra"><small><b>Gastos</b></small><span class="num">${dinero(gas)}</span></div>
    <div class="cifra"><small><b>Balance</b></small><span class="num">${dinero(ing - gas)}</span></div>
  </div>
  <section class="t s6"><h2>Nuevo movimiento</h2>
    <form class="f" data-form="mov">
      <select name="tipo" aria-label="Tipo"><option value="gasto">Gasto</option><option value="ingreso">Ingreso</option></select>
      <input name="c" placeholder="Concepto" required>
      <input name="m" type="number" step="0.01" min="0" inputmode="decimal" placeholder="Importe" required>
      <select name="mon" aria-label="Moneda">${MONEDAS.map(([m, f]) => `<option value="${m}" ${m === (ui.monUlt || monBase()) ? "selected" : ""}>${f} ${m}</option>`).join("")}</select>
      <select name="cat" aria-label="Categoría">${[...CATS_G, ...CATS_I.filter(c => !CATS_G.includes(c))].map(c => `<option>${c}</option>`).join("")}</select>
      <input name="d" type="date" value="${ui.fmes === hoy().slice(0, 7) ? hoy() : ui.fmes + "-01"}">
      <button class="btn">Añadir</button>
    </form>
  </section>
  <section class="t s6 am"><h2>Gasto por categoría</h2>
    ${Object.keys(por).length ? `<div class="fig" style="min-height:230px"><canvas id="ch-cat"></canvas></div>` : ""}
    ${cats.length ? cats.map(c => { const g = por[c] || 0, b = db.presupuestos[c] || 0; return `<div class="cat-fila"><div class="top"><span>${c}</span><span>${dinero(g)}${b ? " / " + dinero(b) : ""}</span></div><div class="barra-p ${b && g > b ? "pasado" : ""}"><div style="width:${b ? Math.min(100, pct(g, b)) : pct(g, gas)}%"></div></div></div>`; }).join("") : `<p class="vacio">Sin gastos este mes</p>`}
    <details style="margin-top:12px"><summary><b>Presupuestos mensuales</b></summary>
      <form class="f" data-form="presupuesto"><select name="cat">${CATS_G.map(c => `<option>${c}</option>`).join("")}</select><input name="m" type="number" min="0" step="1" placeholder="Límite" required><button class="btn">Guardar</button></form></details>
  </section>
  ${monedasPanel(mm)}
  <section class="t s12"><h2>Últimos 6 meses</h2><div class="fig" style="min-height:260px"><canvas id="ch-meses"></canvas></div></section>
  <section class="t s12"><h2>Movimientos</h2>
    <ul class="lista mov">${mm.length ? [...mm].sort((a, b) => b.d.localeCompare(a.d)).map(x => `<li><span class="chip ${x.tipo === "ingreso" ? "am" : ""}">${fCorta(x.d)}</span><span class="txt">${esc(x.c)} <span class="sub">· ${x.cat}</span></span><span class="der ${x.tipo === "gasto" ? "neg" : ""}">${x.tipo === "gasto" ? "−" : "+"}${dinero(x.m, x.mon)}${(x.mon || monBase()) !== monBase() ? `<small class="conv">≈ ${dinero(mBase(x))}</small>` : ""}</span>${x.origen ? `<button class="chip am" data-act="ir" data-id="${(typeof ORIGEN_SEC !== "undefined" && ORIGEN_SEC[x.origen.split(":")[0]]) || "redes"}" title="Se actualiza solo">auto</button>` : `<button class="x" data-act="mov-borrar" data-id="${x.id}" aria-label="Borrar">✕</button>`}</li>`).join("") : `<li class="vacio">Sin movimientos</li>`}</ul>
  </section>`;
}

/* ---------- NEGOCIO ---------- */
function vNegocio() {
  const C = ["Ideas", "En curso", "Hecho"];
  return `<p class="sub" style="grid-column:1/-1">Arrastra las tarjetas entre columnas o usa las flechas.</p><div class="tablero">${C.map((c, i) => { const ts = db.tablero.filter(t => t.col === i); return `
    <div class="col"><h3><span>${c}</span><span class="chip">${ts.length}</span></h3>
      <div class="zona" data-col="${i}">${ts.map(t => `<div class="tarea" data-id="${t.id}"><span class="txt">${esc(t.t)}</span>${t.f ? `<span class="chip">📅 ${fCorta(t.f)}</span>` : ""}
        <div class="fila-btn">${i > 0 ? `<button data-act="mover" data-id="${t.id}" data-d="-1" aria-label="Mover atrás">←</button>` : ""}${i < 2 ? `<button data-act="mover" data-id="${t.id}" data-d="1" aria-label="Mover adelante">→</button>` : ""}<button data-act="tarea-borrar" data-id="${t.id}" aria-label="Borrar">✕</button></div></div>`).join("")}</div>
      ${i === 0 ? `<form class="f" data-form="tarea"><input name="t" placeholder="Nueva idea o tarea" required><input name="f" type="date" aria-label="Fecha"><button class="btn">+</button></form>` : ""}
    </div>`; }).join("")}</div>
  <section class="t s6 vi"><h2>Ingresos del negocio este mes</h2>
    <p class="num" style="font-size:2rem">${dinero(movsMes(hoy().slice(0, 7)).filter(x => x.tipo === "ingreso" && ["Negocio", "Ventas"].includes(x.cat)).reduce((s, x) => s + x.m, 0))}</p>
    <p class="sub">Se calcula con los ingresos de Finanzas en las categorías Negocio y Ventas.</p></section>
  <section class="t s6 am"><h2>Metas de negocio</h2>
    ${db.metas.filter(m => m.area === "Negocio").map(m => `<div class="fila-meta"><div class="top"><span>${esc(m.t)}</span><span>${progMeta(m)}%</span></div><div class="barra-p"><div style="width:${progMeta(m)}%"></div></div></div>`).join("") || `<p class="vacio">Crea metas con el área Negocio</p>`}</section>`;
}

/* ---------- CASA ---------- */
function vCasa() {
  const D = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
  return `
  <section class="t am"><h2>Tareas de casa</h2>${lista("casa", db.listas.casa, "Nueva tarea")}</section>
  <section class="t ro"><h2>Lista de compras</h2>${lista("compras", db.listas.compras, "Añadir producto")}
    ${db.listas.compras.some(x => x.hecha) ? `<button class="btn cl mini" style="margin-top:10px" data-act="limpiar" data-id="compras">Quitar lo comprado</button>` : ""}</section>
  <section class="t"><h2>Escuela / estudios</h2>${lista("escuela", db.listas.escuela, "Tarea o entrega")}</section>
  <section class="t s8 cr"><h2>Menú semanal</h2>
    <div class="f" style="margin-top:0">${D.map(d => `<label class="campo" style="flex-basis:200px">${d}<input data-menu="${d}" value="${esc(db.menu[d] || "")}" placeholder="¿Qué comemos?"></label>`).join("")}</div></section>
  <section class="t vi"><h2>Lista de deseos</h2>${lista("deseos", db.listas.deseos, "Algo que quiero")}</section>`;
}

/* ---------- DIARIO ---------- */
const PREGUNTAS = ["¿Qué persona te hizo sonreír hoy?", "¿Qué pequeño detalle disfrutaste hoy?", "¿Qué aprendiste hoy?", "¿Qué parte de tu cuerpo te sostuvo hoy?",
  "¿Qué logro, por pequeño que sea, celebras hoy?", "¿Qué comida agradeces hoy?", "¿Qué lugar te hace sentir en casa?", "¿Qué oportunidad tienes hoy que antes no tenías?",
  "¿Qué conversación te alegró el día?", "¿Qué te dio calma hoy?", "¿Qué herramienta o tecnología te facilitó la vida hoy?", "¿Qué momento quieres recordar de hoy?",
  "¿Qué agradeces de tu trabajo o de tu marca?", "¿A quién te gustaría dar las gracias y por qué?", "¿Qué dificultad te hizo más fuerte?", "¿Qué te inspiró hoy?",
  "¿Qué hábito te está cambiando la vida?", "¿Qué cosa sencilla das por hecho y agradeces?", "¿Qué te hizo reír hoy?", "¿Qué meta está más cerca que hace un mes?",
  "¿Qué amabilidad recibiste hoy?", "¿Qué te gusta de la persona que estás siendo?", "¿Qué sonido, olor o paisaje disfrutaste?", "¿Qué te regaló el día de hoy?",
  "¿Qué recuerdo bonito vino hoy a tu mente?", "¿Qué de tu hogar agradeces hoy?", "¿Qué cliente, marca o seguidor te alegró?", "¿Qué decisión pasada agradeces hoy?",
  "¿Qué parte de tu rutina disfrutas más?", "¿Qué te emociona de mañana?", "¿Por qué estás orgullosa de ti hoy?"];
const tieneGratitud = v => v && (v.g1 || v.g2 || v.g3 || v.gratitud || v.texto);
const rachaGratitud = () => { let n = 0, d = hoy(); if (!tieneGratitud(db.diario[d])) d = masDias(d, -1); while (tieneGratitud(db.diario[d])) { n++; d = masDias(d, -1); } return n; };
function vDiario() {
  const d = ui.ddia, e = db.diario[d] || {}, n = Math.floor((fecha(d) - new Date(fecha(d).getFullYear(), 0, 0)) / 864e5), preg = PREGUNTAS[n % PREGUNTAS.length];
  const ents = Object.entries(db.diario).filter(([, v]) => tieneGratitud(v)).sort((a, b) => b[0].localeCompare(a[0]));
  const mes = d.slice(0, 7), [y, m] = mes.split("-").map(Number), diasMes = new Date(y, m, 0).getDate(), primero = (new Date(y, m - 1, 1).getDay() + 6) % 7;
  const delMes = ents.filter(([k]) => k.startsWith(mes)).length;
  return `
  <section class="hero hero-gratitud"><div>
      <h2>Hoy agradezco… 🙏</h2><p class="cap">${fLarga(d)} <input type="date" data-act="ddia" value="${d}" class="fecha-g" aria-label="Elegir día"></p>
      <p class="pregunta">✨ ${preg}</p>
      <div class="gratitud-in g3">${[1, 2, 3].map(i => { const q = pregGratitud(d, i); return `<div class="g-item"><span>${i}</span><div><b class="g-preg">${esc(q)}</b><input data-diario="g${i}" value="${esc(e["g" + i] || "")}" placeholder="Agradezco…"><input class="g-por" data-diario="w${i}" value="${esc(e["w" + i] || "")}" placeholder="…porque"></div></div>`; }).join("")}</div>
      <textarea data-diario="texto" placeholder="Lo mejor de mi día fue… (opcional)">${esc(e.texto || e.gratitud || "")}</textarea>
      <p class="sub" style="color:var(--am2)">Se guarda solo mientras escribes.</p>
    </div>
    <div class="stats">
      <div class="stat"><span class="num">🔥 ${rachaGratitud()}</span><small>días seguidos agradeciendo</small></div>
      <div class="stat"><span class="num">${delMes}/${diasMes}</span><small>días este mes</small></div>
      <div class="stat"><span class="num">${ents.length}</span><small>días en total</small></div>
      <div class="stat"><span class="num">${ANIMOS[e.animo] || "·"}</span><small>ánimo de hoy</small></div>
    </div></section>
  <section class="t s6 am"><h2>¿Cómo me siento?</h2>
    <div class="animos">${ANIMOS.map((a, i) => `<button class="${e.animo === i ? "on" : ""}" data-act="animo" data-id="${i}" aria-label="Ánimo ${i + 1}">${a}</button>`).join("")}</div>
    <h3>Mi mes de gratitud</h3>
    <div class="mes-g">${["L", "M", "X", "J", "V", "S", "D"].map(x => `<b>${x}</b>`).join("")}${"<i></i>".repeat(primero)}${Array.from({length: diasMes}, (_, i) => { const k = `${mes}-${String(i + 1).padStart(2, "0")}`; return `<button class="${tieneGratitud(db.diario[k]) ? "si" : ""} ${k === d ? "sel" : ""} ${k === hoy() ? "hoy" : ""}" data-act="gdia" data-id="${k}">${i + 1}</button>`; }).join("")}</div>
  </section>
  <section class="t s6"><h2>Mis agradecimientos</h2>
    ${ents.length ? ents.slice(0, ui.gMas ? 120 : 15).map(([k, v]) => `<div class="entrada"><b>${v.animo != null ? ANIMOS[v.animo] + " " : ""}${fCorta(k)}</b>${[1, 2, 3].filter(i => v["g" + i]).length ? `<ul class="g-lista">${[1, 2, 3].filter(i => v["g" + i]).map(i => `<li><small class="g-q">${esc(pregGratitud(k, i))}</small>${esc(v["g" + i])}${v["w" + i] ? `<span class="g-porq"> porque ${esc(v["w" + i])}</span>` : ""}</li>`).join("")}</ul>` : ""}${v.texto || v.gratitud ? `<p>${esc((v.texto || v.gratitud).slice(0, 180))}</p>` : ""}</div>`).join("") : `<p class="vacio">Tu primer agradecimiento empieza hoy 💛</p>`}${ents.length > 15 && !ui.gMas ? `<button class="btn cl mini" data-act="g-mas">Ver todos (${ents.length})</button>` : ""}
  </section>`;
}

/* ---------- AJUSTES ---------- */
function vAjustes() {
  return `
  <section class="t s6"><h2>Mis datos</h2>
    <form class="f" data-form="ajustes">
      <label class="campo">Mi nombre<input name="nombre" value="${esc(db.ajustes.nombre)}" placeholder="¿Cómo te llamo?"></label>
      <label class="campo">Moneda<select name="moneda">${["COP", "USD", "MXN", "EUR"].map(m => `<option ${m === db.ajustes.moneda ? "selected" : ""}>${m}</option>`).join("")}</select></label>
      <button class="btn" style="align-self:end">Guardar</button>
    </form></section>
  <section class="t s6 am"><h2>Copia de seguridad</h2>
    <p>Tus datos viven en este dispositivo. Exporta una copia para pasarla a tu iPad o iPhone, o para no perderla.</p>
    <div class="fila-btn" style="margin-top:12px"><button class="btn" data-act="exportar">Descargar copia</button><button class="btn cl" data-act="copiar">Copiar copia</button>
      <label class="btn ro" style="display:inline-flex;align-items:center">Importar copia<input type="file" accept="application/json,.json" data-act="importar" hidden></label></div></section>
  <section class="t s6 cr"><h2>Instalar la app</h2>
    <p><b>iPhone / iPad (Safari):</b> botón Compartir → “Añadir a pantalla de inicio”.</p>
    <p><b>PC (Chrome o Edge):</b> icono de instalar en la barra de direcciones.</p></section>
  <section class="t s6 vi"><h2>Empezar de cero</h2><p>Borra todos los datos de este dispositivo.</p>
    <button class="btn" style="margin-top:12px" data-act="borrar-todo">Borrar todo</button></section>`;
}

const VISTAS = {inicio: vInicio, agenda: vAgenda, metas: vMetas, habitos: vHabitos, finanzas: vFinanzas, negocio: vNegocio, casa: vCasa, ciclo: vCiclo, diario: vDiario, ajustes: vAjustes};

/* =========================================================
   RENDER Y NAVEGACIÓN
   ========================================================= */
const $v = document.getElementById("vista"), $modal = document.getElementById("modal"), $mc = document.getElementById("modal-c");
let actual = (location.hash.slice(1) in VISTAS) ? location.hash.slice(1) : (localStorage.getItem("hub:vista") || "inicio");
if (!(actual in VISTAS)) actual = "inicio";
let metaAbierta = null, evAbierto = null;
let ec = null, charts = [], mind = null;

function vincularFinanzas() {
  const quiero = new Map();
  (db.c?.colabs || []).forEach(c => { if (c.pago === "Pagado" && +c.tarifa > 0) quiero.set("colab:" + c.id, {tipo: "ingreso", c: `${c.tipo === "UGC" ? "UGC" : c.tipo || "Colaboración"}: ${c.marca}`, m: +c.tarifa, mon: c.moneda || monBase(), cat: c.tipo === "UGC" ? "UGC" : "Colaboraciones", d: c.fechaPago || c.entrega || hoy()}); });
  (db.c?.ventas || []).forEach(v => { if (+v.importe > 0) quiero.set("venta:" + v.id, {tipo: "ingreso", c: `Venta: ${v.producto || "infoproducto"}`, m: +v.importe, mon: v.moneda || monBase(), cat: "Infoproductos", d: v.fecha || hoy()}); });
  if (typeof finanzasViajes === "function") try { finanzasViajes(quiero); } catch {}
  if (typeof finanzasAlma === "function") try { finanzasAlma(quiero); } catch {}
  let cambio = false; const fuera = [];
  db.movs.forEach(x => { if (!x.origen) return; const q = quiero.get(x.origen);
    if (!q) { fuera.push(x); return; }
    for (const k in q) if (x[k] !== q[k]) { x[k] = q[k]; cambio = true; }
    quiero.delete(x.origen); });
  if (fuera.length) { db.movs = db.movs.filter(x => !fuera.includes(x)); cambio = true; }
  quiero.forEach((q, origen) => { db.movs.push({id: uid(), origen, ...q}); cambio = true; });
  return cambio;
}
function pintar() {
  try { let ch = vincularFinanzas(); if (typeof dedupCasa === "function") ch = dedupCasa() | dedupOrgs() | ch; if (ch) guardar(); } catch (err) { console.warn(err); }
  document.getElementById("fecha").textContent = fLarga(hoy());
  document.getElementById("titulo").textContent = SECC.find(s => s[0] === actual)[1];
  const b = id => { const [, n, ic] = SECC.find(s => s[0] === id); return `<button class="${id === actual ? "on" : ""}" data-act="ir" data-id="${id}"><span class="ic">${ic}</span><span>${n}</span></button>`; };
  document.getElementById("menu").innerHTML = GRUPOS.map(([g, ids]) => { const v = ids.filter(id => !secOculta(id) || id === actual), c = grupoCerrado(g) && !v.includes(actual); return v.length ? `<button class="grupo ${c ? "cerrado" : ""}" data-act="grupo" data-id="${g}" aria-expanded="${!c}">${g} <span class="flecha">▾</span></button><div class="grupo-l" ${c ? "hidden" : ""}>${v.map(b).join("")}</div>` : ""; }).join("");
  const enBarra = ["inicio", "agenda", "redes", "metas"];
  document.getElementById("barra").innerHTML = enBarra.map(b).join("") + `<button class="${enBarra.includes(actual) ? "" : "on"}" data-act="mas"><span class="ic">☰</span><span>${enBarra.includes(actual) ? "Más" : SECC.find(s => s[0] === actual)[1]}</span></button>`;
  desmontar();
  const y = scrollY; $v.innerHTML = VISTAS[actual](); scrollTo(0, y);
  $v.classList.toggle("animar", animar);
  try { MONTAR[actual]?.(); } catch (err) { console.warn(err); }
  try { postRender(); } catch (err) { console.warn(err); }
  animar = false;
  const abierto = !$modal.hidden;
  if (masAbierto) { $mc.innerHTML = modalMas(); $modal.hidden = false; }
  else if (regAbierto) { const hm = modalReg(regAbierto); if (hm) { $mc.innerHTML = hm; $modal.hidden = false; } else { regAbierto = null; $modal.hidden = true; } }
  else if (evAbierto) { const e = porId(db.eventos, evAbierto); if (e) { $mc.innerHTML = modalEvento(e); $modal.hidden = false; } else { evAbierto = null; $modal.hidden = true; } }
  else if (metaAbierta) { const m = porId(db.metas, metaAbierta); if (m) { $mc.innerHTML = modalMeta(m); $modal.hidden = false; } else cerrar(); }
  if (!abierto && !$modal.hidden) $modal.querySelector(".hoja").scrollTop = 0;
  try { pintarPantalla(); } catch (err) { console.warn(err); }
}
function ir(id) { if (typeof pantalla !== "undefined" && pantalla) { pantalla = null; try { document.exitFullscreen?.().catch(() => {}); } catch {} } actual = id; metaAbierta = null; evAbierto = null; regAbierto = null; masAbierto = false; animar = true; $modal.hidden = true; try { localStorage.setItem("hub:vista", id); history.replaceState(null, "", "#" + id); } catch {} scrollTo(0, 0); pintar(); }
function cerrar() { metaAbierta = null; evAbierto = null; regAbierto = null; masAbierto = false; $modal.hidden = true; pintar(); }
addEventListener("hashchange", () => { const h = location.hash.slice(1); if (h in VISTAS && h !== actual) ir(h); });

/* ---------- acciones (clics) ---------- */
const doble = (el, txt, fn) => { if (el.dataset.ok) return fn(); el.dataset.ok = 1; const o = el.textContent; el.textContent = txt; setTimeout(() => { delete el.dataset.ok; el.textContent = o; }, 3000); };
const meta = el => porId(db.metas, el.dataset.m);
const ACT = {
  ir: el => ir(el.dataset.id),
  cerrar: () => cerrar(),
  "lista-check": el => { const x = porId(getLista(el.dataset.l), el.dataset.id); x.hecha = !x.hecha; },
  "lista-borrar": el => { const l = getLista(el.dataset.l); l.splice(l.indexOf(porId(l, el.dataset.id)), 1); },
  limpiar: el => { db.listas[el.dataset.id] = db.listas[el.dataset.id].filter(x => !x.hecha); },
  mes: el => { const [y, m] = ui.mes.split("-").map(Number); ui.mes = iso(new Date(y, m - 1 + +el.dataset.id, 1)).slice(0, 7); },
  dia: el => { ui.dia = el.dataset.id; ui.mes = ui.dia.slice(0, 7); },
  "ev-borrar": el => doble(el, "¿Seguro? Toca otra vez", () => { db.eventos = db.eventos.filter(e => e.id !== el.dataset.id); evAbierto = null; $modal.hidden = true; guardar(); pintar(); }),
  "ev-abrir": el => { evAbierto = el.dataset.id; },
  area: el => { ui.area = el.dataset.id; },
  "meta-nueva": () => { const m = {id: uid(), t: "Nueva meta", porque: "", area: "Personal", p: 2, f: "2027-12-31", hitos: [], acciones: [], hab: []}; db.metas.push(m); metaAbierta = m.id; },
  "meta-abrir": el => { metaAbierta = el.dataset.id; },
  "meta-borrar": el => doble(el, "¿Seguro? Toca otra vez", () => { db.metas = db.metas.filter(m => m.id !== el.dataset.id); metaAbierta = null; $modal.hidden = true; guardar(); pintar(); }),
  "hito-check": el => { const h = porId(meta(el).hitos, el.dataset.id); h.hecha = !h.hecha; },
  "hito-borrar": el => { const m = meta(el); m.hitos = m.hitos.filter(h => h.id !== el.dataset.id); },
  "accion-check": el => { const a = porId(meta(el).acciones, el.dataset.id); a.hecha = !a.hecha; },
  "accion-borrar": el => { const m = meta(el); m.acciones = m.acciones.filter(a => a.id !== el.dataset.id); },
  "hab-quitar": el => { meta(el).hab.splice(+el.dataset.id, 1); },
  "hab-dia": el => { const h = porId(db.habitos, el.dataset.id); h.dias[el.dataset.d] = !h.dias[el.dataset.d]; if (!h.dias[el.dataset.d]) delete h.dias[el.dataset.d]; },
  "hab-borrar": el => doble(el, "¿Borrar?", () => { db.habitos = db.habitos.filter(h => h.id !== el.dataset.id); guardar(); pintar(); }),
  fmes: el => { const [y, m] = ui.fmes.split("-").map(Number); ui.fmes = iso(new Date(y, m - 1 + +el.dataset.id, 1)).slice(0, 7); },
  "mov-borrar": el => { db.movs = db.movs.filter(x => x.id !== el.dataset.id); },
  mover: el => { const t = porId(db.tablero, el.dataset.id); t.col = Math.max(0, Math.min(2, t.col + +el.dataset.d)); },
  "tarea-borrar": el => { db.tablero = db.tablero.filter(t => t.id !== el.dataset.id); },
  gdia: el => { ui.ddia = el.dataset.id; },
  animo: el => { (db.diario[ui.ddia] ||= {}).animo = +el.dataset.id; },
  exportar: () => {
    const txt = JSON.stringify(db, null, 1), a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([txt], {type: "application/json"})); a.download = `hub-de-vida-${hoy()}.json`; a.click();
    aviso("Copia descargada"); return false;
  },
  copiar: () => { navigator.clipboard?.writeText(JSON.stringify(db)).then(() => aviso("Copia copiada"), () => aviso("No se pudo copiar")); return false; },
  "borrar-todo": el => doble(el, "¿Segura? Toca otra vez para borrar todo", () => { db = VACIO(); guardar(); aviso("Datos borrados"); ir("inicio"); })
};
document.addEventListener("click", e => {
  const el = e.target.closest("[data-act]");
  if (e.target === $modal) return cerrar();
  if (!el || el.tagName === "INPUT" && el.type !== "checkbox") return;
  const fn = ACT[el.dataset.act]; if (!fn) return;
  if (el.type === "checkbox") e.preventDefault();
  if (fn(el) === false || el.dataset.ok) return;
  guardar(); pintar();
});
document.addEventListener("keydown", e => { if (e.key === "Escape" && !$modal.hidden) cerrar(); });

/* ---------- formularios ---------- */
const FORM = {
  lista: (d, f) => getLista(f.dataset.l).push({id: uid(), t: d.t.trim(), hecha: false}),
  intencion: d => { db.intencion[hoy()] = d.t.trim(); aviso("Intención guardada"); },
  "ev-editar": (d, f) => { const e = porId(db.eventos, f.dataset.id); Object.assign(e, {t: d.t.trim(), d: d.d, ...horasEv(d), cat: d.cat, nota: d.nota.trim()}); ui.dia = d.d; evAbierto = null; $modal.hidden = true; aviso("Evento guardado"); },
  evento: d => { db.eventos.push({id: uid(), t: d.t.trim(), d: d.d, ...horasEv(d), cat: d.cat, nota: d.nota.trim()}); ui.dia = d.d; ui.mes = d.d.slice(0, 7); ui.pre = null; aviso("Evento guardado"); },
  "meta-editar": (d, f) => { Object.assign(porId(db.metas, f.dataset.id), {t: d.t.trim(), porque: d.porque, area: d.area, p: +d.p, f: d.f || "2027-12-31"}); aviso("Meta guardada"); },
  hito: (d, f) => porId(db.metas, f.dataset.id).hitos.push({id: uid(), t: d.t.trim(), f: d.f, hecha: false}),
  accion: (d, f) => porId(db.metas, f.dataset.id).acciones.push({id: uid(), t: d.t.trim(), hecha: false}),
  habilidad: (d, f) => porId(db.metas, f.dataset.id).hab.push(d.t.trim()),
  habito: d => db.habitos.push({id: uid(), t: d.t.trim(), meta: +d.meta || 5, color: HCOL[db.habitos.length % HCOL.length], dias: {}}),
  mov: d => { const m = parseFloat(String(d.m).replace(",", ".")); if (!(m > 0)) return; ui.monUlt = d.mon; db.movs.push({id: uid(), tipo: d.tipo, c: d.c.trim(), m, mon: d.mon || monBase(), cat: d.cat, d: d.d || hoy()}); ui.fmes = (d.d || hoy()).slice(0, 7); },
  presupuesto: d => { db.presupuestos[d.cat] = +d.m; },
  tarea: d => db.tablero.push({id: uid(), t: d.t.trim(), col: 0, f: d.f}),
  ajustes: d => { db.ajustes.nombre = d.nombre.trim(); db.ajustes.moneda = d.moneda; aviso("Guardado"); }
};
document.addEventListener("submit", e => {
  const f = e.target.closest("[data-form]"); if (!f) return;
  e.preventDefault();
  const d = Object.fromEntries(new FormData(f));
  FORM[f.dataset.form]?.(d, f);
  guardar(); pintar();
  const nf = document.querySelector(`[data-form="${f.dataset.form}"] input[name=t]`); if (nf && f.dataset.form !== "intencion" && f.dataset.form !== "meta-editar") nf.focus();
});

/* ---------- campos que se guardan solos ---------- */
document.addEventListener("input", e => {
  const t = e.target;
  if (t.dataset.menu) { db.menu[t.dataset.menu] = t.value; guardarLuego(); }
  if (t.dataset.diario) { (db.diario[ui.ddia] ||= {})[t.dataset.diario] = t.value; guardarLuego(); }
});
document.addEventListener("change", e => {
  const t = e.target;
  if (t.dataset.act === "ddia" && t.value) { ui.ddia = t.value; pintar(); }
  if (t.dataset.act === "importar" && t.files[0]) {
    t.files[0].text().then(txt => { const n = JSON.parse(txt); if (!n || typeof n !== "object" || !("metas" in n)) throw 0; db = Object.assign(VACIO(), n); guardar(); aviso("Copia importada"); ir("inicio"); })
      .catch(() => aviso("Ese archivo no es una copia válida"));
  }
});

/* =========================================================
   HERRAMIENTAS: EventCalendar, Mind Elixir, Chart.js, SortableJS
   ========================================================= */
const PAL = {am: "#FFE98A", ro: "#FF8FB8", ma: "#14213D", vi: "#7B1E3A", cr: "#FFFEF7"};
const COLS_G = [PAL.vi, PAL.ro, PAL.ma, PAL.am, "#B8476A", "#FFC2D8", "#3A4A6E", "#FFF3BF", "#9AA3B5"];
if (window.Chart) {
  Chart.defaults.font.family = "Nunito, system-ui, sans-serif"; Chart.defaults.font.size = 13;
  Chart.defaults.color = PAL.ma; Chart.defaults.borderColor = "rgba(20,33,61,.12)";
  Chart.defaults.plugins.legend.labels.usePointStyle = true;
}
function desmontar() {
  if (ec) { try { ui.ecVista = ec.getOption("view"); ui.ecFecha = ec.getOption("date"); EventCalendar.destroy(ec); } catch {} ec = null; }
  charts.forEach(c => c.destroy()); charts = [];
  if (mind) { try { mind.destroy?.(); } catch {} mind = null; }
}
const hora = d => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
function horasEv(d) { if (d.todo || !d.h) return {h: "", hf: ""}; let hf = d.hf && d.hf > d.h ? d.hf : masHora(d.h); return {h: d.h, hf}; }
const aEc = e => {
  const ini = e.h ? new Date(`${e.d}T${e.h}`) : fecha(e.d); let fin = new Date(ini);
  if (e.h) { if (e.hf && e.hf > e.h) fin = new Date(`${e.d}T${e.hf}`); else fin.setHours(fin.getHours() + 1); } else fin.setDate(fin.getDate() + 1);
  const bg = CATS_EV[e.cat] || PAL.ro;
  return {id: e.id, title: (e.rep ? "↻ " : "") + e.t, start: ini, end: fin, allDay: !e.h, backgroundColor: bg, textColor: oscuro(bg) ? "#fff" : PAL.ma, borderColor: oscuro(bg) ? bg : "rgba(20,33,61,.25)"};
};
function ordenarSortable(el, lista) {
  const ids = [...el.querySelectorAll(":scope > [data-id]")].map(x => x.dataset.id);
  lista.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
}
function montarListas() {
  if (!window.Sortable) return;
  document.querySelectorAll("ul.lista[data-sort]").forEach(ul => Sortable.create(ul, {
    animation: 160, handle: ".asa", ghostClass: "fantasma",
    onEnd: () => { ordenarSortable(ul, getLista(ul.dataset.sort)); guardar(); }
  }));
}
const MONTAR = {
  inicio: montarListas,
  casa: montarListas,
  agenda: () => {
    const el = document.getElementById("ec"); if (!el || !window.EventCalendar) return;
    const movil = innerWidth < 600;
    ec = EventCalendar.create(el, {
      view: ui.ecVista || (movil ? "listWeek" : "dayGridMonth"), date: ui.ecFecha || fecha(ui.dia),
      locale: "es", firstDay: 1, dayMaxEvents: true, nowIndicator: true, height: movil ? "auto" : "640px",
      scrollTime: "08:00:00", slotMinTime: "06:00:00", eventStartEditable: true, eventDurationEditable: true, selectable: true, slotDuration: "00:30:00", snapDuration: "00:15:00",
      headerToolbar: {start: "prev,next today", center: "title", end: "dayGridMonth,timeGridWeek,timeGridDay,listWeek"},
      buttonText: t => ({...t, today: "Hoy", dayGridMonth: "Mes", timeGridWeek: "Semana", timeGridDay: "Día", listWeek: "Agenda"}),
      select: info => {
        const d = iso(info.start); ui.dia = d;
        ui.pre = info.allDay ? {d, todo: true} : {d, h: hora(info.start), hf: hora(info.end)};
        document.getElementById("lado-agenda").outerHTML = ladoAgenda(); ui.pre = null;
        const t = document.getElementById("ev-titulo"); t?.focus(); t?.scrollIntoView({block: "center", behavior: "smooth"});
        try { ec.unselect(); } catch {}
      },
      eventResize: info => {
        const e = porId(db.eventos, info.event.id); if (!e) { info.revert?.(); return; }
        e.h = hora(info.event.start); e.hf = hora(info.event.end); guardar(); document.getElementById("lado-agenda").outerHTML = ladoAgenda(); aviso("Horario cambiado");
      },
      allDayContent: "Todo el día", noEventsContent: "Sin eventos",
      events: [...evVis(masDias(ui.dia, -120), masDias(ui.dia, 400)).map(aEc), ...eventosExtra()],
      dateClick: info => { ui.dia = iso(info.date); document.getElementById("lado-agenda").outerHTML = ladoAgenda(); },
      eventClick: info => {
        if (info.event.id.startsWith("x|")) { const [, c, id] = info.event.id.split("|"); regAbierto = {c, id}; $mc.innerHTML = modalReg(regAbierto); $modal.hidden = false; return; }
        evAbierto = info.event.id; $mc.innerHTML = modalEvento(porId(db.eventos, evAbierto)); $modal.hidden = false; },
      eventDrop: info => {
        if (info.event.id.startsWith("x|")) {
          const [, c, id, campo] = info.event.id.split("|"), r = porId(col(c), id); if (!r) return;
          const nd = iso(info.event.start); if (c === "viajes" && r.fin) r.fin = masDias(r.fin, difDias(r.inicio, nd));
          r[campo] = nd; if ("hora" in r && !info.event.allDay) r.hora = hora(info.event.start); guardar(); aviso("Fecha cambiada"); return;
        }
        const e = porId(db.eventos, info.event.id); if (!e) return;
        e.d = iso(info.event.start); if (info.event.allDay) { e.h = ""; e.hf = ""; } else { e.h = hora(info.event.start); e.hf = info.event.end ? hora(info.event.end) : masHora(e.h); }
        guardar(); ui.dia = e.d; document.getElementById("lado-agenda").outerHTML = ladoAgenda(); aviso("Evento movido");
      }
    });
  },
  metas: async () => {
    const ch = document.getElementById("ch-metas");
    if (ch && window.Chart) {
      const ms = [...db.metas].sort((a, b) => a.p - b.p);
      charts.push(new Chart(ch, {type: "bar", data: {labels: ms.map(m => m.t.length > 34 ? m.t.slice(0, 32) + "…" : m.t),
        datasets: [{label: "Progreso", data: ms.map(progMeta), backgroundColor: ms.map(m => [, PAL.vi, PAL.ro, PAL.am][m.p]), borderColor: PAL.ma, borderWidth: 2, borderRadius: 8, borderSkipped: false}]},
        options: {indexAxis: "y", maintainAspectRatio: false, scales: {x: {min: 0, max: 100, ticks: {callback: v => v + "%"}}}, plugins: {legend: {display: false}, tooltip: {callbacks: {label: c => c.raw + "% completado"}}}}}));
    }
    const el = document.getElementById("mapa-mental"); if (!el) return;
    try {
      const {default: ME} = await import("./lib/MindElixir.js");
      if (!document.body.contains(el)) return;
      const areas = [...new Set(db.metas.map(m => m.area))];
      const nodo = m => ({id: "m-" + m.id, topic: `${m.t} · ${progMeta(m)}%`, tags: ["📅 " + fCorta(m.f)],
        style: {background: [, PAL.vi, PAL.ro, PAL.am][m.p], color: m.p === 1 ? PAL.cr : PAL.ma},
        children: [...m.hitos.map(h => ({id: "h-" + h.id, topic: (h.hecha ? "✅ " : "🏁 ") + h.t + " · " + fCorta(h.f)})),
          ...m.acciones.map(a => ({id: "x-" + a.id, topic: (a.hecha ? "✅ " : "◻ ") + a.t})),
          ...(m.hab.length ? [{id: "s-" + m.id, topic: "Habilidades", children: m.hab.map((h, i) => ({id: `s-${m.id}-${i}`, topic: "⭐ " + h}))}] : [])]});
      const nodeData = {id: "raiz", topic: "Mi 2027 ✨", children: db.metas.length
        ? areas.map(a => ({id: "a-" + a, topic: a, children: db.metas.filter(m => m.area === a).map(nodo)}))
        : [{id: "vacio", topic: "Crea tu primera meta ↑"}]};
      mind = new ME({el, direction: ME.SIDE ?? 2, editable: false, contextMenu: false, toolBar: true, keypress: false,
        overflowHidden: false,
        theme: {name: "Hub", type: "light", palette: [PAL.vi, PAL.ro, PAL.ma, "#B8476A", "#3A4A6E", "#E26C99"],
          cssVar: {"--main-color": PAL.ma, "--main-bgcolor": "#FFFFFF", "--color": PAL.ma, "--bgcolor": PAL.cr,
            "--root-color": PAL.cr, "--root-bgcolor": PAL.ma, "--root-border-color": PAL.am, "--selected": PAL.ro,
            "--panel-color": "20, 33, 61", "--panel-bgcolor": "255, 254, 247", "--panel-border-color": PAL.ma}}});
      mind.init({nodeData});
      setTimeout(() => { try { mind.scaleFit?.(); mind.toCenter?.(); } catch {} }, 60);
      mind.bus.addListener("selectNodes", ns => {
        const id = ns?.[0]?.id; if (!id || !id.startsWith("m-")) return;
        const m = porId(db.metas, id.slice(2)); if (!m) return;
        metaAbierta = m.id; $mc.innerHTML = modalMeta(m); $modal.hidden = false;
      });
    } catch (err) { console.warn(err); el.innerHTML = `<p class="vacio">No se pudo cargar el mapa mental.</p>`; }
  },
  finanzas: () => {
    if (!window.Chart) return;
    const c1 = document.getElementById("ch-cat");
    if (c1) {
      const por = {}; movsMes(ui.fmes).filter(x => x.tipo === "gasto").forEach(x => por[x.cat] = (por[x.cat] || 0) + x.m);
      charts.push(new Chart(c1, {type: "doughnut", data: {labels: Object.keys(por), datasets: [{data: Object.values(por), backgroundColor: COLS_G, borderColor: PAL.ma, borderWidth: 2}]},
        options: {maintainAspectRatio: false, cutout: "58%", plugins: {legend: {position: "right"}, tooltip: {callbacks: {label: c => `${c.label}: ${dinero(c.raw)}`}}}}}));
    }
    const c2 = document.getElementById("ch-meses");
    if (c2) {
      const [y, m] = ui.fmes.split("-").map(Number), meses = [];
      for (let i = 5; i >= 0; i--) meses.push(iso(new Date(y, m - 1 - i, 1)).slice(0, 7));
      const et = meses.map(k => fecha(k + "-01").toLocaleDateString("es", {month: "short"}));
      charts.push(new Chart(c2, {type: "bar", data: {labels: et, datasets: [
        {label: "Ingresos", data: meses.map(k => sumar(movsMes(k), "ingreso")), backgroundColor: PAL.am, borderColor: PAL.ma, borderWidth: 2, borderRadius: 6},
        {label: "Gastos", data: meses.map(k => sumar(movsMes(k), "gasto")), backgroundColor: PAL.ro, borderColor: PAL.ma, borderWidth: 2, borderRadius: 6}]},
        options: {maintainAspectRatio: false, scales: {y: {beginAtZero: true, ticks: {callback: v => dinero(v)}}}, plugins: {tooltip: {callbacks: {label: c => `${c.dataset.label}: ${dinero(c.raw)}`}}}}}));
    }
  },
  negocio: () => {
    if (!window.Sortable) return;
    document.querySelectorAll(".zona").forEach(z => Sortable.create(z, {
      group: "tablero", animation: 160, ghostClass: "fantasma", delay: 120, delayOnTouchOnly: true, filter: "button", preventOnFilter: false,
      onEnd: () => {
        const orden = [];
        document.querySelectorAll(".zona").forEach(zz => zz.querySelectorAll(".tarea").forEach(t => { const x = porId(db.tablero, t.dataset.id); if (x) { x.col = +zz.dataset.col; orden.push(x); } }));
        db.tablero = orden; guardar(); pintar();
      }
    }));
  }
};

/* =========================================================
   V3: marca personal, colaboraciones, agencia, libro, lecturas,
   salud, cursos y viajes + motor genérico de colecciones
   ========================================================= */
const col = c => (db.c ||= {}, db.c[c] ||= []);
let regAbierto = null, masAbierto = false, animar = false;
ui.sub = ui.sub || {}; ui.filtro = ui.filtro || {}; ui.banco = {tipo: "Ganchos", pilar: "Todos", q: "", fav: false, n: 60};
const REDES = ["Instagram", "TikTok", "YouTube", "LinkedIn"];
const RED_COL = {Instagram: "#FF8FB8", TikTok: "#14213D", YouTube: "#7B1E3A", LinkedIn: "#FFE98A"};
const PILARES = ["Marketing digital", "IA", "Tecnología", "Marca personal y UGC"];
const num = n => (+n || 0).toLocaleString("es");
const corto = n => { n = +n || 0; return n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace(".", ",") + " M" : n >= 1e4 ? Math.round(n / 1e3) + " k" : num(n); };
const chip = (t, c = "") => t ? `<span class="chip ${c}">${esc(t)}</span>` : "";
const GENEROS_LIB = ["Novela", "Romance", "Fantasía", "Ciencia ficción", "Misterio y suspenso", "Thriller", "Terror", "Histórica", "Clásico", "Realismo mágico", "Juvenil", "Poesía", "Cuento", "Desarrollo personal", "Negocios y emprendimiento", "Marketing", "Finanzas", "Psicología", "Espiritualidad", "Biografía y memorias", "Divulgación científica", "Tecnología", "Filosofía", "Cómic y manga", "Otro"];
const SAGA_TOT = {"Bilogía": 2, "Trilogía": 3, "Tetralogía": 4};
const sagaTxt = r => !r.serie || r.serie === "Libro único" ? "" : `${r.serieN || r.serie}${r.serieI ? ` · ${r.serieI}${SAGA_TOT[r.serie] ? "/" + SAGA_TOT[r.serie] : ""}` : ""}`;
const estrellas = n => { n = Math.round((+n || 0) * 2) / 2; const e = Math.floor(n), m = n - e ? 1 : 0; return `<span class="estrellas" aria-label="${String(n).replace(".", ",")} de 5">${"★".repeat(e)}${m ? `<b class="media-e">★</b>` : ""}<i>${"★".repeat(5 - e - m)}</i>${m ? `<small class="est-num">${String(n).replace(".", ",")}</small>` : ""}</span>`; };
const lineas = s => String(s || "").split("\n").map(x => x.trim()).filter(Boolean);
const cuenta = (n, f = "num") => `<span class="num" data-cuenta="${+n || 0}" data-f="${f}">${f === "dinero" ? dinero(+n || 0) : f === "corto" ? corto(n) : f === "pct" ? (+n || 0) + "%" : num(n)}</span>`;
const subtabs = (s, ls) => { const a = ui.sub[s] || ls[0]; return `<nav class="subtabs" aria-label="Apartados">${ls.map(x => `<button class="${x === a ? "on" : ""}" data-act="sub" data-s="${s}" data-id="${x}">${x}</button>`).join("")}</nav>`; };
const subDe = (s, ls) => ui.sub[s] && ls.includes(ui.sub[s]) ? ui.sub[s] : ls[0];

/* ---------- definiciones de colecciones ---------- */
const F = (n, l, t = "text", o = {}) => ({n, l, t, ...o});
const DEF = {
  contenido: {uno: "contenido", tit: "titulo", estado: "estado", fin: "Publicado", campos: [
    F("titulo", "Título o tema", "text", {req: 1, full: 1}), F("estado", "Etapa", "sel", {o: ["Idea", "Guion", "Grabación", "Edición", "Programado", "Publicado"]}),
    F("red", "Red", "sel", {o: REDES}), F("formato", "Formato", "sel", {o: ["Reel", "Carrusel", "TikTok", "Short", "Video largo", "Post", "Historia", "Live", "Artículo"]}),
    F("pilar", "Pilar", "sel", {o: PILARES}), F("fecha", "Fecha de publicación", "date"), F("hora", "Hora", "time"),
    F("gancho", "Gancho", "text", {full: 1}), F("guion", "Guion", "area", {rows: 6}), F("cta", "Llamado a la acción", "text", {full: 1}),
    F("hashtags", "Hashtags", "area", {rows: 2}), F("link", "Enlace publicado", "url", {full: 1}),
    F("vistas", "Visualizaciones", "num"), F("interacciones", "Interacciones", "num"), F("nota", "Notas", "area", {rows: 2})],
    ficha: r => `<div class="chips">${chip(r.red, r.red === "TikTok" ? "ma" : r.red === "YouTube" ? "vi" : r.red === "LinkedIn" ? "am" : "ro")}${chip(r.formato)}${r.fecha ? chip("📅 " + fCorta(r.fecha)) : ""}</div>${r.vistas ? `<small>👁 ${corto(r.vistas)} · 💬 ${corto(r.interacciones)}</small>` : ""}`},
  metricas: {uno: "registro de métricas", tit: "red", campos: [
    F("fecha", "Fecha", "date", {def: hoy}), F("red", "Red", "sel", {o: REDES}), F("seguidores", "Seguidores", "num", {req: 1}),
    F("visualizaciones", "Visualizaciones del periodo", "num"), F("alcance", "Cuentas alcanzadas", "num"),
    F("interacciones", "Interacciones (me gusta + comentarios + guardados + compartidos)", "num", {full: 1}), F("nota", "Nota", "text", {full: 1})]},
  productos: {uno: "infoproducto", tit: "nombre", estado: "estado", fin: "Lanzado", campos: [
    F("nombre", "Nombre", "text", {req: 1, full: 1}), F("estado", "Estado", "sel", {o: ["Idea", "Creando", "Lanzado", "Pausado"]}),
    F("tipo", "Tipo", "sel", {o: ["Ebook", "Curso", "Plantillas", "Taller", "Mentoría", "Guía", "Membresía", "Otro"]}),
    F("precio", "Precio", "num"), F("plataforma", "Plataforma (Hotmart, Gumroad…)"), F("link", "Enlace de venta", "url", {full: 1}), F("nota", "Notas", "area", {rows: 3})],
    ficha: r => `<div class="chips">${chip(r.tipo)}${r.precio ? chip(dinero(+r.precio), "am") : ""}</div>`},
  ventas: {uno: "venta", tit: "producto", campos: [
    F("producto", "Producto", "sel", {o: () => [...col("productos").map(p => p.nombre), "Otro"]}), F("fecha", "Fecha", "date", {def: hoy}),
    F("unidades", "Unidades", "num", {def: 1}), F("importe", "Importe total", "num", {req: 1}), F("moneda", "Moneda", "sel", {o: () => monOpc()}), F("canal", "¿De dónde vino?", "sel", {o: [...REDES, "Web", "Email", "Directo", "Otro"]}), F("nota", "Nota", "text", {full: 1})]},
  colabs: {uno: "colaboración", tit: "marca", estado: "estado", fin: "Pagada", campos: [
    F("marca", "Marca", "text", {req: 1}), F("tipo", "Tipo", "sel", {o: ["UGC", "Colaboración", "Embajadora", "Evento", "Canje"]}),
    F("estado", "Etapa", "sel", {o: ["Prospecto", "Propuesta enviada", "Negociando", "Aceptada", "En producción", "Entregada", "Pagada"]}),
    F("nicho", "Nicho", "sel", {o: ["Tecnología y apps", "Moda", "Belleza", "Viajes y experiencias", "Comida y restaurantes", "Mascotas", "Educación", "Otro"]}),
    F("contacto", "Persona de contacto"), F("email", "Email o WhatsApp"), F("tarifa", "Tarifa", "num"), F("moneda", "Moneda", "sel", {o: () => monOpc()}), F("red", "Dónde se publica", "sel", {o: ["Solo entrega (UGC)", ...REDES]}),
    F("entregables", "Entregables", "area", {rows: 3, ph: "2 videos de 30 s, 5 fotos, 1 Reel…"}), F("entrega", "Fecha de entrega", "date"),
    F("pago", "Pago", "sel", {o: ["Pendiente", "Facturado", "Pagado"]}), F("fechaPago", "Fecha de pago", "date"),
    F("derechos", "Derechos de uso", "text", {ph: "3 meses en anuncios"}), F("revisiones", "Revisiones incluidas", "num"), F("nota", "Notas", "area", {rows: 3})],
    ficha: r => `<div class="chips">${chip(r.tipo, r.tipo === "UGC" ? "ro" : "am")}${r.tarifa ? chip(dinero(+r.tarifa, r.moneda)) : ""}${r.entrega ? chip("📦 " + fCorta(r.entrega), r.entrega < hoy() && !["Entregada", "Pagada"].includes(r.estado) ? "vi" : "") : ""}${chip(r.pago === "Pagado" ? "✓ Pagado" : r.pago, r.pago === "Pagado" ? "ma" : "")}</div>`},
  tarifas: {uno: "tarifa", tit: "servicio", campos: [F("servicio", "Servicio", "text", {req: 1, full: 1}), F("precio", "Precio", "num"), F("incluye", "Qué incluye", "area", {rows: 3})],
    ficha: r => `<div class="chips">${r.precio ? chip(dinero(+r.precio), "am") : ""}</div>${r.incluye ? `<small>${esc(r.incluye.slice(0, 90))}</small>` : ""}`},
  agencia: {uno: "proyecto de agencia", tit: "cliente", estado: "estado", fin: "Terminado", campos: [
    F("cliente", "Cliente o proyecto", "text", {req: 1, full: 1}), F("estado", "Etapa", "sel", {o: ["Prospecto", "Propuesta", "Activo", "En pausa", "Terminado"]}),
    F("servicio", "Servicio", "sel", {o: ["Gestión de redes", "Publicidad (Ads)", "Branding", "Página web", "Contenido UGC", "Estrategia", "Consultoría", "Automatización con IA"]}),
    F("fee", "Fee mensual", "num"), F("unico", "Pago único", "num"), F("inicio", "Inicio", "date"), F("fin", "Fin", "date"),
    F("contacto", "Contacto"), F("entregables", "Entregables", "area", {rows: 3}), F("tareas", "Pendientes (uno por línea)", "area", {rows: 4}), F("nota", "Notas", "area", {rows: 3})],
    ficha: r => `<div class="chips">${chip(r.servicio)}${r.fee ? chip(dinero(+r.fee) + "/mes", "am") : ""}${r.unico ? chip(dinero(+r.unico)) : ""}</div>${lineas(r.tareas).length ? `<small>☐ ${lineas(r.tareas).length} pendientes</small>` : ""}`},
  servicios: {uno: "servicio de la agencia", tit: "nombre", campos: [F("nombre", "Servicio", "text", {req: 1, full: 1}), F("precio", "Precio desde", "num"), F("descripcion", "Descripción", "area", {rows: 3})],
    ficha: r => `${r.precio ? chip("desde " + dinero(+r.precio), "am") : ""}${r.descripcion ? `<small>${esc(r.descripcion.slice(0, 90))}</small>` : ""}`},
  capitulos: {uno: "capítulo", tit: "titulo", estado: "estado", fin: "Final", campos: [
    F("titulo", "Título", "text", {req: 1}), F("orden", "Número", "num"), F("estado", "Estado", "sel", {o: ["Idea", "Esquema", "Borrador", "Revisión", "Final"]}),
    F("pov", "Punto de vista"), F("resumen", "Resumen", "area", {rows: 4}), F("nota", "Notas", "area", {rows: 3})],
    ficha: r => `<div class="chips">${r.orden ? chip("Cap. " + r.orden) : ""}${chip(num(palabras(r.texto)) + " palabras", "am")}</div>${r.resumen ? `<small>${esc(r.resumen.slice(0, 90))}</small>` : ""}`},
  personajes: {uno: "personaje", tit: "nombre", campos: [
    F("foto", "Foto o ilustración", "img"), F("nombre", "Nombre", "text", {req: 1}), F("rol", "Rol", "sel", {o: ["Protagonista", "Antagonista", "Secundario", "Mentor", "Interés amoroso", "Otro"]}), F("edad", "Edad"),
    F("frase", "Frase que lo define", "text", {full: 1}),
    F("apariencia", "Apariencia", "area", {rows: 2}), F("personalidad", "Personalidad", "area", {rows: 2}), F("motivacion", "Qué quiere y qué teme", "area", {rows: 2}),
    F("arco", "Arco del personaje", "area", {rows: 2}), F("relaciones", "Relaciones", "area", {rows: 2}), F("nota", "Notas", "area", {rows: 2})],
    ficha: r => `<div class="chips">${chip(r.rol, r.rol === "Protagonista" ? "vi" : r.rol === "Antagonista" ? "ma" : "ro")}${r.edad ? chip(r.edad + " años") : ""}</div>${r.motivacion ? `<small>${esc(r.motivacion.slice(0, 90))}</small>` : ""}`},
  linea: {uno: "evento de la historia", tit: "evento", campos: [F("evento", "Qué pasa", "text", {req: 1, full: 1}), F("momento", "Cuándo (en la historia)"), F("capitulo", "Capítulo"), F("descripcion", "Descripción", "area", {rows: 3})]},
  mundo: {uno: "elemento del mundo", tit: "nombre", campos: [F("imagen", "Imagen (cómo me lo imagino)", "img"), F("nombre", "Nombre", "text", {req: 1}), F("tipo", "Tipo", "sel", {o: ["Lugar", "Objeto", "Criatura", "Cultura", "Magia y reglas", "Mapa", "Vestuario", "Comida", "Música y ambiente", "Investigación", "Idea suelta"]}), F("descripcion", "Descripción", "area", {rows: 5}), F("detalles", "Detalles extra (colores, sonidos, olores, historia…)", "area", {rows: 3})],
    ficha: r => `${chip(r.tipo, "am")}${r.descripcion ? `<small>${esc(r.descripcion.slice(0, 110))}</small>` : ""}`},
  libros: {uno: "libro", tit: "titulo", estado: "estado", fin: "Leído", campos: [
    F("titulo", "Título", "text", {req: 1}), F("autor", "Autor"), F("estado", "Estado", "sel", {o: ["Quiero leer", "Leyendo", "Leído", "Abandonado"]}),
    F("portada", "Portada", "img"), F("color", "Color del lomo", "sel", {o: ["Automático", "Rosa", "Amarillo", "Marino", "Vino", "Crema"]}),
    F("estrellas", "Mi puntuación", "stars"), F("genero", "Género", "sel", {o: () => ["", ...new Set([...GENEROS_LIB, ...col("libros").map(l => l.genero).filter(Boolean)])]}), F("lectura", "¿Primera vez o relectura?", "sel", {o: ["Primera vez", "Relectura"]}), F("veces", "¿Cuántas veces lo has leído? (contando esta)", "num"),
    F("serie", "¿Es parte de una saga?", "sel", {o: ["Libro único", "Bilogía", "Trilogía", "Tetralogía", "Saga"]}), F("serieN", "Nombre de la saga"), F("serieI", "Número en la saga", "num"),
    F("paginas", "Páginas", "num"), F("pagina", "Voy en la página", "num"),
    F("inicio", "Empecé", "date"), F("fin", "Terminé", "date"), F("resena", "Mi reseña", "area", {rows: 4}), F("notas", "Notas y aprendizajes", "area", {rows: 4}), F("citas", "Citas favoritas", "area", {rows: 3})],
    ficha: r => `${r.autor ? `<small>${esc(r.autor)}</small>` : ""}${r.genero ? ` <span class="chip mini-c">${esc(r.genero)}</span>` : ""}${r.lectura === "Relectura" ? ` <span class="chip mini-c am">🔁 Relectura${+r.veces > 1 ? ` (${r.veces}.ª vez)` : ""}</span>` : ""}${sagaTxt(r) ? ` <span class="chip mini-c ro">📚 ${esc(sagaTxt(r))}</span>` : ""}${r.estrellas ? estrellas(r.estrellas) : ""}${r.estado === "Leyendo" && r.paginas ? `<div class="barra-p" style="margin-top:6px"><div style="width:${pct(+r.pagina || 0, +r.paginas)}%"></div></div><small>${pct(+r.pagina || 0, +r.paginas)}% leído</small>` : ""}`},
  citas: {uno: "cita médica", tit: "especialidad", campos: [
    F("especialidad", "Especialidad o motivo", "text", {req: 1}), F("doctor", "Doctor/a"), F("fecha", "Fecha", "date", {def: hoy}), F("hora", "Hora", "time"),
    F("lugar", "Lugar"), F("motivo", "Qué quiero preguntar", "area", {rows: 3}), F("resultado", "Resultado e indicaciones", "area", {rows: 3}), F("proxima", "Próxima cita", "date")],
    ficha: r => `<div class="chips">${r.fecha ? chip("📅 " + fCorta(r.fecha) + (r.hora ? " · " + r.hora : ""), r.fecha >= hoy() ? "ro" : "") : ""}${r.doctor ? chip(r.doctor) : ""}</div>`},
  medicamentos: {uno: "medicamento", tit: "nombre", campos: [
    F("nombre", "Medicamento o suplemento", "text", {req: 1}), F("dosis", "Dosis"), F("frecuencia", "Frecuencia", "sel", {o: ["Una vez al día", "Dos veces al día", "Tres veces al día", "Cada 8 horas", "Semanal", "Según necesidad"]}),
    F("horarios", "Horarios (separados por comas)", "text", {ph: "08:00, 20:00"}), F("desde", "Desde", "date"), F("hasta", "Hasta", "date"),
    F("para", "Para qué es"), F("receta", "Recetado por"), F("activo", "Lo estoy tomando", "check", {def: true}), F("nota", "Notas", "area", {rows: 2})],
    ficha: r => `<div class="chips">${chip(r.dosis)}${chip(r.frecuencia)}${r.activo ? chip("Activo", "ro") : chip("Terminado")}</div>`},
  registros: {uno: "registro de salud", tit: "tipo", campos: [
    F("fecha", "Fecha", "date", {def: hoy}), F("tipo", "Tipo", "sel", {o: ["Síntoma", "Peso", "Presión arterial", "Glucosa", "Sueño (horas)", "Energía (1-10)", "Ejercicio", "Agua (vasos)", "Otro"]}),
    F("valor", "Valor"), F("nota", "Notas", "area", {rows: 2})]},
  contactos: {uno: "contacto médico", tit: "nombre", campos: [F("nombre", "Nombre", "text", {req: 1}), F("especialidad", "Especialidad"), F("telefono", "Teléfono"), F("email", "Email"), F("direccion", "Dirección", "text", {full: 1}), F("nota", "Notas", "area", {rows: 2})],
    ficha: r => `${chip(r.especialidad, "ro")}${r.telefono ? `<small>📞 ${esc(r.telefono)}</small>` : ""}`},
  cursos: {uno: "curso", tit: "nombre", estado: "estado", fin: "Terminado", campos: [
    F("nombre", "Curso", "text", {req: 1, full: 1}), F("estado", "Estado", "sel", {o: ["Quiero hacer", "En curso", "Terminado"]}),
    F("area", "Área", "sel", {o: ["Marketing", "IA", "Tecnología", "Escritura", "Negocios", "UGC y contenido", "Idiomas", "Bienestar", "Otro"]}),
    F("donde", "Dónde está (plataforma o escuela)"), F("link", "Enlace", "url"), F("precio", "Precio", "num"), F("progreso", "Progreso (%)", "num"),
    F("inicio", "Inicio", "date"), F("fin", "Fin", "date"), F("como", "Cómo lo hice / cómo lo haré", "area", {rows: 3}),
    F("claves", "Lo más importante (para tenerlo a mano)", "area", {rows: 6}), F("certificado", "Enlace del certificado", "url", {full: 1})],
    ficha: r => `<div class="chips">${chip(r.area, "am")}${r.donde ? chip(r.donde) : ""}</div>${r.estado === "En curso" ? `<div class="barra-p" style="margin-top:6px"><div style="width:${Math.min(100, +r.progreso || 0)}%"></div></div>` : ""}${r.claves ? `<small>💡 ${esc(lineas(r.claves)[0] || "").slice(0, 80)}</small>` : ""}`},
  viajes: {uno: "viaje", tit: "destino", estado: "estado", fin: "Hecho", campos: [
    F("destino", "Destino", "text", {req: 1}), F("pais", "País"), F("estado", "Estado", "sel", {o: ["Soñando", "Planeando", "Reservado", "Hecho"]}),
    F("inicio", "Salida", "date"), F("fin", "Regreso", "date"), F("presupuesto", "Presupuesto", "num"), F("gastado", "Gastado", "num"),
    F("ruta", "Ruta (una parada por línea)", "area", {rows: 5, ph: "Bucaramanga\nBogotá — vuelo 7:00\nCiudad de México\nPuebla — 5 meses"}),
    F("alojamiento", "Alojamiento", "area", {rows: 2}), F("transporte", "Transporte y reservas", "area", {rows: 2}),
    F("maleta", "Maleta (una cosa por línea)", "area", {rows: 4}), F("nota", "Notas e ideas", "area", {rows: 3})],
    ficha: r => `<div class="chips">${r.pais ? chip(r.pais) : ""}${r.inicio ? chip("✈ " + fCorta(r.inicio) + (r.fin ? " – " + fCorta(r.fin) : ""), "ro") : ""}</div>${lineas(r.ruta).length ? `<ol class="ruta mini">${lineas(r.ruta).slice(0, 4).map(p => `<li>${esc(p)}</li>`).join("")}${lineas(r.ruta).length > 4 ? `<li>…</li>` : ""}</ol>` : ""}`},
  banco: {uno: "idea propia", tit: "texto", campos: [F("texto", "Texto", "area", {req: 1, rows: 3}), F("tipo", "Tipo", "sel", {o: ["Ganchos", "Ideas", "CTA", "Hashtags"]}), F("pilar", "Pilar", "sel", {o: PILARES})]}
};
const palabras = s => (String(s || "").trim().match(/\S+/g) || []).length;

/* ---------- motor genérico ---------- */
function campoHTML(k, v) {
  const full = k.full || k.t === "area" ? " full" : "", req = k.req ? "required" : "", ph = k.ph ? `placeholder="${esc(k.ph)}"` : "";
  if (k.t === "stars") return `<div class="campo${full}">${k.l}<span class="estrellas-in">${[5, 4.5, 4, 3.5, 3, 2.5, 2, 1.5, 1, .5].map(n => { const id = `st-${k.n}-${String(n).replace(".", "-")}`; return `<input type="radio" name="${k.n}" value="${n}" id="${id}" ${+v === n ? "checked" : ""}><label for="${id}" class="${n % 1 ? "mi" : "md"}" title="${String(n).replace(".", ",")} estrellas"><span>★</span></label>`; }).join("")}<output class="est-val">${+v ? String(+v).replace(".", ",") : ""}</output></span></div>`;
  if (k.t === "img") return `<div class="campo campo-img full">${k.l}<div class="img-in"><div class="img-prev">${v ? `<img src="${esc(v)}" alt="">` : `<span class="img-vacia">🖼️</span>`}</div><div class="fila-btn"><label class="btn ro mini">${v ? "Cambiar imagen" : "Subir imagen"}<input type="file" accept="image/*" data-img-campo hidden></label>${v ? `<button type="button" class="btn cl mini" data-act="img-quitar">Quitar</button>` : ""}</div></div><input type="hidden" name="${k.n}" value="${esc(v)}"></div>`;
  if (k.t === "check") return `<label class="campo campo-check${full}"><input type="checkbox" class="check" name="${k.n}" ${v ? "checked" : ""}> ${k.l}</label>`;
  const lab = `<label class="campo${full}">${k.l}`;
  if (k.t === "area") return `${lab}<textarea name="${k.n}" rows="${k.rows || 4}" ${req} ${ph}>${esc(v)}</textarea></label>`;
  if (k.t === "sel") { const o = typeof k.o === "function" ? k.o() : k.o; return `${lab}<select name="${k.n}">${o.map(x => `<option ${x === v ? "selected" : ""}>${esc(x)}</option>`).join("")}</select></label>`; }
  const tipo = {num: "number", date: "date", time: "time", url: "url"}[k.t] || "text";
  return `${lab}<input type="${tipo}" name="${k.n}" value="${esc(v)}" ${tipo === "number" ? 'step="any" inputmode="decimal"' : ""} ${req} ${ph}></label>`;
}
function modalReg({c, id, preset}) {
  const def = DEF[c], r = id ? porId(col(c), id) : {...preset};
  if (id && !r) return "";
  const val = k => r[k.n] ?? (id ? "" : (typeof k.def === "function" ? k.def() : k.def ?? ""));
  return `<h2><span>${id ? esc(r[def.tit] || def.uno) : "Nuevo " + def.uno}</span><button class="x" data-act="cerrar" aria-label="Cerrar">✕</button></h2>
  ${id && def.detalle ? def.detalle(r) : ""}
  <form class="f fg" data-form="reg" data-c="${c}" data-id="${id || ""}">${def.campos.map(k => campoHTML(k, val(k))).join("")}
    <div class="fila-btn full" style="justify-content:space-between;margin-top:8px">${id ? `<button type="button" class="btn peligro mini" data-act="reg-borrar" data-c="${c}" data-id="${id}">Borrar</button>` : "<span></span>"}<button class="btn am">Guardar</button></div></form>`;
}
const ficha = (c, r) => `<button class="ficha" data-act="reg-abrir" data-c="${c}" data-id="${r.id}"><b>${esc(r[DEF[c].tit] || "Sin título")}</b>${DEF[c].ficha ? DEF[c].ficha(r) : ""}</button>`;
function tablero(c, items = col(c)) {
  const def = DEF[c], est = def.campos.find(k => k.n === def.estado).o;
  return `<div class="tablero-x">${est.map((e, i) => { const de = items.filter(r => (r[def.estado] || est[0]) === e); return `
    <div class="colx c${i % 4}"><h3><span>${e}</span><span class="chip">${de.length}</span></h3>
      <div class="zona-x" data-c="${c}" data-v="${esc(e)}">${de.map(r => ficha(c, r)).join("")}</div>
      <button class="mas-x" data-act="reg-nuevo" data-c="${c}" data-k="${def.estado}" data-v="${esc(e)}">+ Añadir</button></div>`; }).join("")}</div>`;
}
const rejilla = (c, items = col(c), vacio = "Todavía no hay nada aquí") => items.length ? `<div class="rejilla">${items.map(r => ficha(c, r)).join("")}</div>` : `<p class="vacio">${vacio}</p>`;
const btnNuevo = (c, txt, cls = "") => `<button class="btn ${cls}" data-act="reg-nuevo" data-c="${c}">${txt}</button>`;

/* ---------- celebraciones y animación ---------- */
const sinMov = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
function fiesta(n = 90) {
  if (sinMov()) return aviso("🎉 ¡Bien hecho!");
  const cols = ["#FFE98A", "#FF8FB8", "#14213D", "#7B1E3A", "#FFFEF7"], cont = document.createElement("div");
  cont.className = "confeti";
  for (let i = 0; i < n; i++) {
    const p = document.createElement("i");
    p.style.cssText = `left:${Math.random() * 100}%;background:${cols[i % 5]};--x:${(Math.random() - .5) * 240}px;--r:${Math.random() * 720}deg;animation-delay:${Math.random() * .3}s;animation-duration:${1.6 + Math.random() * 1.2}s;${i % 3 ? "" : "border-radius:50%;"}`;
    cont.append(p);
  }
  document.body.append(cont); setTimeout(() => cont.remove(), 3400);
}
function contar(anim) {
  document.querySelectorAll("#vista .num[data-cuenta]").forEach(el => {
    const fin = +el.dataset.cuenta, f = el.dataset.f, fmt = v => f === "dinero" ? dinero(v) : f === "corto" ? corto(Math.round(v)) : f === "pct" ? Math.round(v) + "%" : num(Math.round(v));
    if (!anim || sinMov() || !fin) { el.textContent = fmt(fin); return; }
    const t0 = performance.now(), d = 900;
    const paso = t => { const k = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(fin * e); if (k < 1) requestAnimationFrame(paso); };
    requestAnimationFrame(paso);
  });
}

/* =========================================================
   REDES Y MARCA PERSONAL
   ========================================================= */
const ultimas = () => { const u = {}; [...col("metricas")].sort((a, b) => a.fecha.localeCompare(b.fecha)).forEach(m => u[m.red] = m); return u; };
const previas = red => [...col("metricas")].filter(m => m.red === red).sort((a, b) => b.fecha.localeCompare(a.fecha));
const engagement = m => m ? Math.round(1000 * (+m.interacciones || 0) / ((+m.alcance || +m.visualizaciones) || 1)) / 10 : 0;
function vRedes() {
  const S = ["Resumen", "Contenido", "Banco de ideas", "Métricas", "Ventas"], s = subDe("redes", S);
  return subtabs("redes", S) + ({"Resumen": redesResumen, "Contenido": redesContenido, "Banco de ideas": redesBanco, "Métricas": redesMetricas, "Ventas": redesVentas})[s]();
}
function redesResumen() {
  const u = ultimas(), seg = REDES.reduce((s, r) => s + (+u[r]?.seguidores || 0), 0);
  const vistas = col("metricas").reduce((s, m) => s + (+m.visualizaciones || 0), 0) + col("contenido").reduce((s, c) => s + (+c.vistas || 0), 0);
  const metaS = db.redesMeta?.seguidores || 100000, metaV = db.redesMeta?.vistas || 1000000;
  const semana = []; for (let i = 0; i < 7; i++) semana.push(masDias(hoy(), i));
  const etapas = DEF.contenido.campos[1].o, cont = col("contenido");
  const ventasMes = col("ventas").filter(v => v.fecha?.startsWith(hoy().slice(0, 7))).reduce((s, v) => s + iBase(v), 0);
  return `
  <section class="hero hero-redes">
    <div><h2>Rumbo a ${corto(metaS)} seguidores y ${corto(metaV)} de vistas</h2>
      <p>Tu marca personal en Instagram, TikTok, YouTube y LinkedIn: marketing digital, IA y tecnología.</p>
      <div class="meta-grande"><div class="top"><span>Seguidores</span><span>${cuenta(seg)} / ${corto(metaS)}</span></div><div class="barra-p"><div style="width:${Math.min(100, pct(seg, metaS))}%"></div></div></div>
      <div class="meta-grande"><div class="top"><span>Visualizaciones</span><span>${cuenta(vistas, "corto")} / ${corto(metaV)}</span></div><div class="barra-p"><div style="width:${Math.min(100, pct(vistas, metaV))}%"></div></div></div>
    </div>
    <div class="stats">${REDES.map(r => { const m = u[r], p = previas(r)[1], dif = m && p ? (+m.seguidores) - (+p.seguidores) : 0;
      return `<div class="stat red-${r}"><small>${r}</small><span class="num">${m ? corto(m.seguidores) : "—"}</span><small>${m ? `${dif >= 0 ? "▲" : "▼"} ${corto(Math.abs(dif))} · ${engagement(m)}% eng.` : "Sin datos"}</small></div>`; }).join("")}</div>
  </section>
  <section class="t s12"><h2>Próximos 7 días de contenido <button class="btn cl mini" data-act="sub" data-s="redes" data-id="Contenido">Calendario</button></h2>
    <div class="semana">${semana.map(d => { const cs = cont.filter(c => c.fecha === d); return `<div class="dia-s ${d === hoy() ? "hoy" : ""}"><b>${fecha(d).toLocaleDateString("es", {weekday: "short"})} ${fecha(d).getDate()}</b>${cs.map(c => `<button class="mini-post red-${c.red}" data-act="reg-abrir" data-c="contenido" data-id="${c.id}">${esc(c.titulo)}<small>${c.estado}</small></button>`).join("") || `<span class="sub">—</span>`}</div>`; }).join("")}</div>
  </section>
  <section class="t s8"><h2>Seguidores por red</h2><div class="fig"><canvas id="ch-seg"></canvas></div>${col("metricas").length ? "" : `<p class="vacio">Registra tus métricas en la pestaña Métricas para ver tu crecimiento.</p>`}</section>
  <section class="t ro"><h2>Embudo de contenido</h2>
    ${etapas.map(e => { const n = cont.filter(c => c.estado === e).length; return `<div class="cat-fila"><div class="top"><span>${e}</span><span>${n}</span></div><div class="barra-p"><div style="width:${pct(n, Math.max(1, cont.length))}%"></div></div></div>`; }).join("")}
    <button class="btn" style="margin-top:12px" data-act="reg-nuevo" data-c="contenido">+ Nueva idea</button></section>
  <section class="t s12 am"><h2>Este mes</h2>
    <div class="cifras-mini"><div><small>Publicados</small>${cuenta(cont.filter(c => c.estado === "Publicado" && c.fecha?.startsWith(hoy().slice(0, 7))).length)}</div>
    <div><small>Ventas infoproductos</small>${cuenta(ventasMes, "dinero")}</div>
    <div><small>Colaboraciones activas</small>${cuenta(col("colabs").filter(c => ["Aceptada", "En producción"].includes(c.estado)).length)}</div>
    <div><small>Por cobrar</small>${cuenta(col("colabs").filter(c => c.pago !== "Pagado" && ["Entregada", "Aceptada", "En producción"].includes(c.estado)).reduce((s, c) => s + tBase(c), 0), "dinero")}</div></div>
    <form class="f" data-form="redes-meta"><label class="campo">Meta de seguidores<input type="number" name="s" value="${metaS}"></label><label class="campo">Meta de visualizaciones<input type="number" name="v" value="${metaV}"></label><button class="btn" style="align-self:end">Guardar metas</button></form>
  </section>`;
}
function redesContenido() {
  const f = ui.filtro.red || "Todas", items = col("contenido").filter(c => f === "Todas" || c.red === f)
    .sort((a, b) => (a.fecha || "9").localeCompare(b.fecha || "9"));
  return `<div class="filtros">${["Todas", ...REDES].map(r => `<button class="${f === r ? "on" : ""}" data-act="filtro" data-k="red" data-id="${r}">${r}</button>`).join("")}<span class="sub">Arrastra las tarjetas entre etapas. Las que tienen fecha aparecen también en tu Agenda.</span></div>
  <div class="s12x">${tablero("contenido", items)}</div>`;
}

/* --- banco de ideas: más de 1.000 entradas generadas + las tuyas --- */
const TEMAS = {
  "Marketing digital": ["el embudo de ventas", "los anuncios de Meta", "el email marketing", "el copywriting", "el SEO", "las métricas de Instagram", "los lanzamientos de infoproductos", "el marketing de contenidos"],
  "IA": ["ChatGPT", "Claude", "Gemini", "la IA para crear contenido", "los prompts", "la IA para editar videos", "los agentes de IA", "la IA para emprendedoras"],
  "Tecnología": ["Notion", "Canva", "CapCut", "las automatizaciones", "las apps de productividad", "el celular para grabar", "las herramientas gratuitas", "Google Calendar"],
  "Marca personal y UGC": ["la marca personal", "el contenido UGC", "un portafolio UGC", "las colaboraciones con marcas", "la bio de Instagram", "los Reels", "TikTok", "LinkedIn"]
};
const GANCHOS = ["Nadie te dice esto sobre {t}…", "Si usas {t}, deja de cometer este error", "3 trucos de {t} que ojalá hubiera sabido antes", "Así uso {t} para ahorrar 5 horas a la semana",
  "Lo que aprendí después de 30 días usando {t}", "El error número 1 con {t} (y cómo evitarlo)", "¿{T} vale la pena en 2027? Mi opinión honesta", "Guarda este video si quieres dominar {t}",
  "Te explico {t} en menos de 60 segundos", "Esto cambió por completo mi forma de ver {t}", "Haz esto antes de volver a usar {t}", "Probé {t} para que tú no tengas que hacerlo",
  "La forma más fácil de empezar con {t} desde cero", "Mito o realidad: lo que todos creen sobre {t}", "Si yo empezara hoy con {t}, haría esto", "5 señales de que estás usando mal {t}",
  "No publiques nada más hasta saber esto de {t}", "{T}: lo que nadie te cuenta", "Cómo aprovecho {t} sin ser experta en tecnología", "Paso a paso: {t} para principiantes",
  "Lo que casi nadie entiende de {t} (explicado fácil)", "Comenta «GUÍA» y te paso mi método con {t}", "Antes vs. después de aprender {t}", "Por qué tu contenido no crece (y qué tiene que ver {t})",
  "Lo que haría distinto con {t} si empezara otra vez"];
const FORMATOS = ["Carrusel: 7 errores comunes con {t}", "Reel: tutorial de {t} en 3 pasos", "YouTube: guía completa de {t} para 2027", "LinkedIn: lo que {t} me enseñó sobre los negocios",
  "TikTok: reacciono a mitos sobre {t}", "Historias: encuesta «¿usas {t}?» + respuesta en video", "Live: preguntas y respuestas sobre {t}", "Carrusel: checklist para empezar con {t}",
  "Reel: un día de trabajo usando {t}", "Short: un dato rápido sobre {t} que sorprende", "Carrusel: mis herramientas favoritas para {t}", "Reel: tendencia de audio aplicada a {t}",
  "YouTube: caso real, resultados de aplicar {t} durante un mes", "LinkedIn: mi opinión sobre el futuro de {t}", "TikTok: storytime de cómo descubrí {t}"];
const CTAS = ["Guarda este post para cuando lo necesites", "Compártelo con alguien que lo necesita", "Comenta «QUIERO» y te mando la guía", "Sígueme para más tips de IA y marketing",
  "¿Cuál probarías primero? Te leo en comentarios", "Escríbeme «INFO» por DM", "Link en mi bio para descargar la plantilla", "Activa la campanita para la segunda parte",
  "Etiqueta a tu socia de negocios", "Dale like si te sirvió y comenta tu duda", "Únete a mi lista de correo (link en la bio)", "Mira el video completo en mi YouTube",
  "Reserva tu llamada gratuita en el link de la bio", "¿Te hago la parte 2? Comenta «SÍ»", "Guárdalo y aplícalo hoy mismo", "Cuéntame en comentarios tu mayor reto con esto",
  "Comparte en tus historias y te reposteo", "Descarga gratis mis prompts en la bio", "Escribe «LISTA» y te paso las herramientas", "Sígueme si quieres crecer con IA en 2027",
  "Comenta tu nicho y te doy una idea de contenido", "Pruébalo y cuéntame cómo te fue", "Te espero en el live del jueves", "Pídeme la plantilla por DM", "Suscríbete a mi canal para el tutorial completo"];
const HASH = {
  "Marketing digital": ["#marketingdigital", "#marketing", "#estrategiadigital", "#emprendedoras", "#ventasonline", "#copywriting", "#embudodeventas", "#emailmarketing", "#marketingdecontenidos", "#negociodigital", "#infoproductos", "#publicidaddigital", "#metaads", "#socialmediamarketing", "#communitymanager"],
  "IA": ["#inteligenciaartificial", "#ia", "#chatgpt", "#claudeai", "#iaparanegocios", "#prompts", "#herramientasia", "#aitools", "#iaenespañol", "#automatizacion", "#futurodigital", "#iagenerativa", "#productividadconia", "#techlatam", "#aiespañol"],
  "Tecnología": ["#tecnologia", "#tech", "#apps", "#productividad", "#notion", "#canva", "#capcut", "#herramientasdigitales", "#techtips", "#appsutiles", "#trucostech", "#mujeresentech", "#innovacion", "#digital", "#gadgets"],
  "Marca personal y UGC": ["#marcapersonal", "#personalbranding", "#ugc", "#ugccreator", "#creadoradecontenido", "#contentcreator", "#ugclatam", "#creadoraugc", "#colaboraciones", "#influencermarketing", "#creadoresdecontenido", "#tipsdeinstagram", "#crecerenredes", "#ugccolombia", "#ugcmexico"]
};
const RED_HASH = {Instagram: ["#reels", "#instagramtips", "#reelsinstagram"], TikTok: ["#tiktoklatam", "#aprendeentiktok", "#fyp"], YouTube: ["#youtube", "#tutorial", "#youtubeespañol"], LinkedIn: ["#linkedin", "#liderazgo", "#carreraprofesional"]};
let BANCO = null;
function banco() {
  if (BANCO) return BANCO;
  const out = [], cap = s => s[0].toUpperCase() + s.slice(1);
  PILARES.forEach(p => TEMAS[p].forEach(t => {
    GANCHOS.forEach(g => out.push({tipo: "Ganchos", pilar: p, texto: g.replace("{T}", cap(t)).replace("{t}", t)}));
    FORMATOS.forEach(g => out.push({tipo: "Ideas", pilar: p, texto: g.replace("{t}", t)}));
  }));
  PILARES.forEach(p => { HASH[p].forEach(h => out.push({tipo: "Hashtags", pilar: p, texto: h}));
    REDES.forEach(r => out.push({tipo: "Hashtags", pilar: p, texto: `Set ${r}: ${[...HASH[p].slice(0, 6), ...RED_HASH[r]].join(" ")}`})); });
  CTAS.forEach((c, i) => out.push({tipo: "CTA", pilar: PILARES[i % 4], texto: c}));
  return BANCO = out.map((x, i) => ({...x, id: "b" + i}));
}
function redesBanco() {
  const b = ui.banco, todos = [...col("banco").map(x => ({...x, propio: 1})), ...banco()];
  const q = b.q.toLowerCase(), favs = db.favBanco || {};
  const res = todos.filter(x => x.tipo === b.tipo && (b.pilar === "Todos" || x.pilar === b.pilar) && (!q || x.texto.toLowerCase().includes(q)) && (!b.fav || favs[x.id]));
  const conteo = t => todos.filter(x => x.tipo === t).length;
  return `<section class="t s12 cr"><h2>Banco de ideas <span class="sub">${num(todos.length)} ganchos, ideas, CTA y hashtags</span></h2>
    <div class="filtros" style="margin-bottom:10px">${["Ganchos", "Ideas", "CTA", "Hashtags"].map(t => `<button class="${b.tipo === t ? "on" : ""}" data-act="banco" data-k="tipo" data-id="${t}">${t} · ${conteo(t)}</button>`).join("")}</div>
    <div class="filtros" style="margin-bottom:10px">${["Todos", ...PILARES].map(t => `<button class="${b.pilar === t ? "on" : ""}" data-act="banco" data-k="pilar" data-id="${t}">${t}</button>`).join("")}<button class="${b.fav ? "on" : ""}" data-act="banco" data-k="fav" data-id="1">★ Favoritos</button></div>
    <input type="search" id="banco-q" value="${esc(b.q)}" placeholder="Buscar en ${b.tipo.toLowerCase()}… (ej. ChatGPT, Canva, ventas)" aria-label="Buscar">
    <p class="sub" style="margin:10px 0">${num(res.length)} resultados</p>
    <div class="banco">${res.slice(0, b.n).map(x => `<div class="idea"><p>${esc(x.texto)}</p><div class="fila-btn">${chip(x.pilar)}${x.propio ? chip("Mía", "am") : ""}
      <button class="ib ${favs[x.id] ? "on" : ""}" data-act="fav" data-id="${x.id}" aria-label="Favorito">★</button><button class="ib" data-act="copiar-txt" data-t="${esc(x.texto)}" aria-label="Copiar">⧉</button>${x.tipo !== "Hashtags" && x.tipo !== "CTA" ? `<button class="ib usar" data-act="usar-idea" data-t="${esc(x.texto)}" data-p="${esc(x.pilar)}" data-tipo="${x.tipo}">+ Usar</button>` : ""}</div></div>`).join("")}</div>
    ${res.length > b.n ? `<button class="btn cl" style="margin-top:14px" data-act="banco-mas">Ver más (${num(res.length - b.n)} restantes)</button>` : ""}
    <div class="fila-btn" style="margin-top:14px">${btnNuevo("banco", "+ Añadir una idea mía", "ro")}</div>
  </section>`;
}
function redesMetricas() {
  const ms = [...col("metricas")].sort((a, b) => b.fecha.localeCompare(a.fecha)), u = ultimas();
  return `<section class="t s12 cr"><h2>Mis métricas ${btnNuevo("metricas", "+ Registrar métricas")}</h2>
    <p class="sub">Registra cada semana o cada mes los datos de cada red (los ves en las estadísticas de la app). El engagement se calcula con interacciones ÷ alcance.</p></section>
  ${REDES.map(r => { const m = u[r]; return `<section class="t s3 red-card red-${r}"><h2>${r}</h2>${m ? `<p class="num grande">${corto(m.seguidores)}</p><p>seguidores · ${engagement(m)}% engagement</p><p class="sub">${corto(m.visualizaciones)} vistas · actualizado ${fCorta(m.fecha)}</p>` : `<p class="vacio">Sin registros</p>`}</section>`; }).join("")}
  <section class="t s6"><h2>Crecimiento de seguidores</h2><div class="fig"><canvas id="ch-seg"></canvas></div></section>
  <section class="t s6"><h2>Engagement por red</h2><div class="fig"><canvas id="ch-eng"></canvas></div></section>
  <section class="t s12"><h2>Historial</h2><div class="scroll"><table class="tabla"><thead><tr><th>Fecha</th><th>Red</th><th>Seguidores</th><th>Vistas</th><th>Alcance</th><th>Interacciones</th><th>Engagement</th><th></th></tr></thead>
    <tbody>${ms.map(m => `<tr><td>${fCorta(m.fecha)}</td><td>${m.red}</td><td class="n">${num(m.seguidores)}</td><td class="n">${num(m.visualizaciones)}</td><td class="n">${num(m.alcance)}</td><td class="n">${num(m.interacciones)}</td><td class="n">${engagement(m)}%</td><td><button class="x" data-act="reg-abrir" data-c="metricas" data-id="${m.id}" aria-label="Editar">✎</button></td></tr>`).join("") || `<tr><td colspan="8" class="vacio">Sin registros todavía</td></tr>`}</tbody></table></div></section>`;
}
function redesVentas() {
  const vs = [...col("ventas")].sort((a, b) => b.fecha.localeCompare(a.fecha)), mes = hoy().slice(0, 7);
  const tot = vs.reduce((s, v) => s + iBase(v), 0), totMes = vs.filter(v => v.fecha.startsWith(mes)).reduce((s, v) => s + iBase(v), 0);
  const uds = vs.reduce((s, v) => s + (+v.unidades || 0), 0);
  return `<div class="cifras">
    <div class="cifra"><small><b>Ventas este mes</b></small>${cuenta(totMes, "dinero")}</div>
    <div class="cifra"><small><b>Ventas totales</b></small>${cuenta(tot, "dinero")}</div>
    <div class="cifra"><small><b>Unidades vendidas</b></small>${cuenta(uds)}</div></div>
  <section class="t s12"><h2>Mis infoproductos ${btnNuevo("productos", "+ Producto")}</h2>${tablero("productos")}</section>
  <section class="t s6"><h2>Ventas por mes</h2><div class="fig"><canvas id="ch-ventas"></canvas></div></section>
  <section class="t s6 am"><h2>¿De dónde vienen las ventas?</h2><div class="fig"><canvas id="ch-canal"></canvas></div></section>
  <section class="t s12"><h2>Ventas ${btnNuevo("ventas", "+ Registrar venta")}</h2>
    <ul class="lista">${vs.map(v => `<li><span class="chip">${fCorta(v.fecha)}</span><span class="txt">${esc(v.producto)} <span class="sub">· ${v.unidades || 1} ud. · ${esc(v.canal)}</span></span><span class="der">${dinero(+v.importe, v.moneda)}</span><button class="x" data-act="reg-abrir" data-c="ventas" data-id="${v.id}" aria-label="Editar">✎</button></li>`).join("") || `<li class="vacio">Aún no hay ventas registradas</li>`}</ul></section>`;
}

/* =========================================================
   UGC Y MARCAS
   ========================================================= */
const PORTAFOLIO = "https://sarayortegaugc.my.canva.site/";
function vColabs() {
  const S = ["Pipeline", "Entregas y pagos", "Propuestas", "Mis tarifas"], s = subDe("colabs", S);
  const cs = col("colabs"), cobrado = cs.filter(c => c.pago === "Pagado").reduce((a, c) => a + tBase(c), 0);
  const pend = cs.filter(c => c.pago !== "Pagado" && ["Aceptada", "En producción", "Entregada"].includes(c.estado)).reduce((a, c) => a + tBase(c), 0);
  const cab = `<div class="cifras">
    <div class="cifra"><small><b>Cobrado</b></small>${cuenta(cobrado, "dinero")}</div>
    <div class="cifra"><small><b>Por cobrar</b></small>${cuenta(pend, "dinero")}</div>
    <div class="cifra"><small><b>Marcas en conversación</b></small>${cuenta(cs.filter(c => ["Prospecto", "Propuesta enviada", "Negociando"].includes(c.estado)).length)}</div></div>`;
  if (s === "Pipeline") return subtabs("colabs", S) + cab + `<div class="filtros"><span class="sub">Arrastra cada marca a su etapa. Al pasar a «Pagada» lo celebramos 🎉</span></div><div class="s12x">${tablero("colabs")}</div>`;
  if (s === "Entregas y pagos") {
    const ent = cs.filter(c => c.entrega && !["Entregada", "Pagada"].includes(c.estado)).sort((a, b) => a.entrega.localeCompare(b.entrega));
    const pag = cs.filter(c => c.tarifa && c.pago !== "Pagado" && ["Aceptada", "En producción", "Entregada"].includes(c.estado));
    return subtabs("colabs", S) + cab + `
    <section class="t s6 am"><h2>Próximas entregas</h2><ul class="lista">${ent.map(c => `<li><span class="chip ${c.entrega < hoy() ? "vi" : ""}">${c.entrega < hoy() ? "Atrasada · " : ""}${fCorta(c.entrega)}</span><span class="txt"><b>${esc(c.marca)}</b><br><span class="sub">${esc(lineas(c.entregables)[0] || c.tipo)}</span></span><button class="x" data-act="reg-abrir" data-c="colabs" data-id="${c.id}">✎</button></li>`).join("") || `<li class="vacio">Nada pendiente de entregar</li>`}</ul></section>
    <section class="t s6 ro"><h2>Pagos pendientes</h2><ul class="lista">${pag.map(c => `<li><span class="txt"><b>${esc(c.marca)}</b> <span class="sub">· ${c.pago || "Pendiente"}</span></span><span class="der">${dinero(+c.tarifa, c.moneda)}</span><button class="btn mini" data-act="pagado" data-id="${c.id}">Marcar pagado</button></li>`).join("") || `<li class="vacio">Todo cobrado ✨</li>`}</ul></section>
    <section class="t s12"><h2>Ingresos por colaboraciones</h2><div class="fig"><canvas id="ch-colabs"></canvas></div></section>`;
  }
  if (s === "Propuestas") {
    const p = db.propuesta || (db.propuesta = {tipo: "UGC", marca: "", producto: "", entregables: "2 videos verticales de 30–45 s con guion, gancho y CTA", tarifa: "", plazo: "7 días hábiles", derechos: "uso orgánico y en anuncios por 3 meses"});
    return subtabs("colabs", S) + `
    <section class="t s6"><h2>Datos de la propuesta</h2>
      <form class="f fg" data-form="propuesta">
        <label class="campo">Tipo<select name="tipo">${["UGC", "Colaboración"].map(t => `<option ${p.tipo === t ? "selected" : ""}>${t}</option>`).join("")}</select></label>
        <label class="campo">Marca<input name="marca" value="${esc(p.marca)}" placeholder="Nombre de la marca"></label>
        <label class="campo full">Producto o servicio<input name="producto" value="${esc(p.producto)}"></label>
        <label class="campo full">Entregables<textarea name="entregables" rows="3">${esc(p.entregables)}</textarea></label>
        <label class="campo">Tarifa<input name="tarifa" value="${esc(p.tarifa)}" placeholder="Precio"></label>
        <label class="campo">Plazo<input name="plazo" value="${esc(p.plazo)}"></label>
        <label class="campo full">Derechos de uso<input name="derechos" value="${esc(p.derechos)}"></label>
        <div class="fila-btn full"><button class="btn am">Actualizar texto</button></div>
      </form></section>
    <section class="t s6 cr"><h2>Tu propuesta <button class="btn mini" data-act="copiar-txt" data-t="${esc(textoPropuesta(p))}">Copiar</button></h2><pre class="propuesta">${esc(textoPropuesta(p))}</pre></section>`;
  }
  return subtabs("colabs", S) + `<section class="t s12"><h2>Mis tarifas ${btnNuevo("tarifas", "+ Tarifa")}</h2><p class="sub" style="margin-bottom:12px">Tu lista de precios para responder rápido a las marcas.</p>${rejilla("tarifas", col("tarifas"), "Añade tus paquetes: video UGC, pack de 3, fotos, derechos de uso…")}</section>`;
}
function textoPropuesta(p) {
  const marca = p.marca || "[marca]", prod = p.producto || "[producto]";
  if (p.tipo === "UGC") return `Hola, equipo de ${marca} 👋

Soy Saray Ortega, creadora de contenido UGC. Me encantaría crear videos para ${prod} que conecten con tu audiencia y conviertan, con un estilo auténtico y cercano.

Lo que te propongo:
${lineas(p.entregables).map(x => "• " + x).join("\n")}

✔ Guion con gancho de alta retención y llamado a la acción
✔ Grabación y edición en formato vertical listo para anuncios
✔ Plazo de entrega: ${p.plazo}
✔ Derechos: ${p.derechos}

Inversión: ${p.tarifa || "[tarifa]"}

Puedes ver mi trabajo con marcas de tecnología, moda, belleza, viajes y comida aquí:
${PORTAFOLIO}

¿Te parece si agendamos una llamada corta esta semana para conocer tu objetivo?

¡Gracias!
Saray`;
  return `Hola, equipo de ${marca} ✨

Soy Saray Ortega, creadora de contenido sobre marketing digital, IA y tecnología en Instagram, TikTok, YouTube y LinkedIn. Mi comunidad busca herramientas que le ahorren tiempo y le ayuden a crecer, y creo que ${prod} encaja perfecto con lo que comparto.

Propuesta de colaboración:
${lineas(p.entregables).map(x => "• " + x).join("\n")}

✔ Contenido nativo, con mi voz y enfocado en resultados
✔ Informe de métricas al terminar la campaña
✔ Publicación en: ${p.plazo}
✔ Derechos: ${p.derechos}

Inversión: ${p.tarifa || "[tarifa]"}

Mi portafolio: ${PORTAFOLIO}

Me encantaría crear algo juntos. ¿Hablamos?

Saray`;
}

/* =========================================================
   AGENCIA DE MARKETING
   ========================================================= */
function vAgencia() {
  const S = ["Proyectos", "Servicios", "Plan de la agencia"], s = subDe("agencia", S), a = col("agencia");
  const mrr = a.filter(p => p.estado === "Activo").reduce((x, p) => x + (+p.fee || 0), 0);
  const cab = `<div class="cifras">
    <div class="cifra"><small><b>Ingreso mensual recurrente</b></small>${cuenta(mrr, "dinero")}</div>
    <div class="cifra"><small><b>Clientes activos</b></small>${cuenta(a.filter(p => p.estado === "Activo").length)}</div>
    <div class="cifra"><small><b>Propuestas abiertas</b></small>${cuenta(a.filter(p => ["Prospecto", "Propuesta"].includes(p.estado)).length)}</div></div>`;
  if (s === "Proyectos") return subtabs("agencia", S) + cab + `<div class="s12x">${tablero("agencia")}</div>
    <section class="t s12 am"><h2>Pendientes de la agencia</h2>${lista("agencia", (db.listas.agencia ||= []), "Nueva tarea")}</section>`;
  if (s === "Servicios") return subtabs("agencia", S) + `<section class="t s12"><h2>Servicios que ofrezco ${btnNuevo("servicios", "+ Servicio")}</h2>${rejilla("servicios", col("servicios"), "Define tus paquetes: gestión de redes, ads, branding, contenido UGC…")}</section>`;
  const i = db.agenciaInfo ||= {};
  return subtabs("agencia", S) + `<section class="t s12 cr"><h2>Plan de mi agencia</h2>
    <form class="f fg" data-form="agencia-info">
      <label class="campo">Nombre de la agencia<input name="nombre" value="${esc(i.nombre || "")}"></label>
      <label class="campo">Nicho o cliente ideal<input name="nicho" value="${esc(i.nicho || "")}"></label>
      <label class="campo full">Propuesta de valor<textarea name="valor" rows="3">${esc(i.valor || "")}</textarea></label>
      <label class="campo full">Metas del primer año<textarea name="metas" rows="3">${esc(i.metas || "")}</textarea></label>
      <label class="campo full">Pasos para lanzarla<textarea name="pasos" rows="5" placeholder="Registrar marca&#10;Crear portafolio&#10;Primeros 3 clientes">${esc(i.pasos || "")}</textarea></label>
      <div class="fila-btn full"><button class="btn am">Guardar plan</button></div></form></section>`;
}

/* =========================================================
   MI LIBRO
   ========================================================= */
function vLibro() {
  const S = ["Resumen", "Escribir", "Capítulos", "Personajes", "Línea de tiempo", "Mundo", "Moodboard"], s = subDe("libro", S);
  const L = db.libro ||= {titulo: "", genero: "", sinopsis: "", meta: 50000, sesiones: {}};
  const caps = [...col("capitulos")].sort((a, b) => (+a.orden || 99) - (+b.orden || 99)), total = caps.reduce((x, c) => x + palabras(c.texto), 0);
  let racha = 0, d = hoy(); if (!L.sesiones[d]) d = masDias(d, -1); while (L.sesiones[d] > 0) { racha++; d = masDias(d, -1); }
  if (s === "Resumen") return subtabs("libro", S) + `
  <section class="hero hero-libro"><div><h2>${esc(L.titulo || "Mi primer libro")}</h2><p>${esc(L.genero || "Define el género y la sinopsis abajo")}</p>
    <div class="meta-grande"><div class="top"><span>Palabras</span><span>${cuenta(total)} / ${num(L.meta)}</span></div><div class="barra-p"><div style="width:${Math.min(100, pct(total, L.meta))}%"></div></div></div>
    <button class="btn am" style="margin-top:14px" data-act="sub" data-s="libro" data-id="Escribir">✍ Escribir ahora</button></div>
    <div class="stats"><div class="stat"><span class="num">${caps.length}</span><small>capítulos</small></div><div class="stat"><span class="num">${col("personajes").length}</span><small>personajes</small></div>
      <div class="stat"><span class="num">${num(L.sesiones[hoy()] || 0)}</span><small>palabras hoy</small></div><div class="stat"><span class="num">🔥 ${racha}</span><small>días seguidos</small></div></div></section>
  <section class="t s8"><h2>Palabras escritas (últimos 30 días)</h2><div class="fig"><canvas id="ch-libro"></canvas></div></section>
  <section class="t ro"><h2>Capítulos por estado</h2>${DEF.capitulos.campos[2].o.map(e => { const n = caps.filter(c => (c.estado || "Idea") === e).length; return `<div class="cat-fila"><div class="top"><span>${e}</span><span>${n}</span></div><div class="barra-p"><div style="width:${pct(n, Math.max(1, caps.length))}%"></div></div></div>`; }).join("")}</section>
  <section class="t s12 cr"><h2>Ficha del libro</h2><form class="f fg" data-form="libro-info">
    <label class="campo">Título<input name="titulo" value="${esc(L.titulo)}"></label><label class="campo">Género<input name="genero" value="${esc(L.genero)}"></label>
    <label class="campo">Meta de palabras<input type="number" name="meta" value="${L.meta}"></label><label class="campo">Público lector<input name="publico" value="${esc(L.publico || "")}"></label>
    <label class="campo full">Sinopsis<textarea name="sinopsis" rows="4">${esc(L.sinopsis)}</textarea></label>
    <label class="campo full">Tema y mensaje<textarea name="tema" rows="2">${esc(L.tema || "")}</textarea></label>
    <div class="fila-btn full"><button class="btn am">Guardar</button></div></form></section>`;
  if (s === "Escribir") {
    if (!caps.length) return subtabs("libro", S) + `<section class="t s12 am"><h2>Empieza tu primer capítulo</h2><p>Crea un capítulo y aquí tendrás tu espacio de escritura, con contador de palabras y guardado automático.</p>${btnNuevo("capitulos", "+ Crear capítulo")}</section>`;
    const c = porId(caps, ui.cap) || caps[0]; ui.cap = c.id;
    const tema = hojaPref().tema || "papel";
    return subtabs("libro", S) + `<section class="t s12 lanzador-esc"><h2>✍ Mi hoja de escritura</h2>
      <p>Tu capítulo se abre en <b>pantalla completa</b>, sin recuadros. Elige cómo quieres verla:</p>
      <div class="temas-esc">${TEMAS_HOJA.map(([t, ic, n]) => `<button class="tema-op t-${t} ${t === tema ? "on" : ""}" data-act="hoja-tema" data-id="${t}"><span>${ic}</span>${n}</button>`).join("")}</div>
      <div class="caps-esc">${caps.map((x, j) => `<div class="cap-esc ${x.id === c.id ? "on" : ""}"><div><b>${x.orden || j + 1}. ${esc(x.titulo)}</b><small>${num(palabras(x.texto))} palabras · ${esc(x.estado || "Idea")}</small></div>
        <button class="btn mini" data-act="pantalla" data-modo="escribir" data-id="${x.id}">✍ Escribir</button><button class="btn cl mini" data-act="pantalla" data-modo="leer" data-id="${x.id}">📖 Leer</button></div>`).join("")}</div>
      <div class="fila-btn" style="margin-top:12px"><button class="btn am" data-act="pantalla" data-modo="escribir">⤢ Abrir pantalla completa</button>${btnNuevo("capitulos", "+ Capítulo", "cl")}</div>
      <p class="sub">Hoy llevas <b class="pal-hoy">${num(L.sesiones[hoy()] || 0)}</b> palabras.</p></section>`;
  }
  if (s === "Capítulos") return subtabs("libro", S) + `<div class="s12x">${tablero("capitulos", caps)}</div>`;
  if (s === "Personajes") return subtabs("libro", S) + vPersonajes();
  if (s === "Línea de tiempo") return subtabs("libro", S) + `<section class="t s12"><h2>Línea de tiempo de la historia ${btnNuevo("linea", "+ Evento")}</h2><p class="sub">Arrastra los eventos para ordenarlos.</p>
    <ol class="timeline" data-sortc="linea">${col("linea").map(e => `<li data-id="${e.id}"><span class="asa">⋮⋮</span><button class="ficha" data-act="reg-abrir" data-c="linea" data-id="${e.id}"><b>${esc(e.evento)}</b><div class="chips">${chip(e.momento, "am")}${e.capitulo ? chip("Cap. " + e.capitulo) : ""}</div>${e.descripcion ? `<small>${esc(e.descripcion.slice(0, 140))}</small>` : ""}</button></li>`).join("") || `<li class="vacio">Añade el primer evento de tu historia</li>`}</ol></section>`;
  if (s === "Mundo") return subtabs("libro", S) + vMundo();
  const mb = db.moodboard ||= [];
  return subtabs("libro", S) + `<section class="t s12"><h2>Moodboard <label class="btn ro mini">+ Subir imágenes<input type="file" accept="image/*" multiple data-act="mood-subir" hidden></label></h2>
    <p class="sub">Imágenes que inspiran tu historia. Se reducen para ocupar poco espacio.</p>
    <div class="mood">${mb.map((m, i) => `<figure><button class="mood-ver" data-act="pantalla" data-modo="mood" data-id="${i}" aria-label="Ver en grande"><img src="${m.src}" alt=""></button><figcaption><input data-mood="${m.id}" value="${esc(m.nota || "")}" placeholder="Nota…" aria-label="Nota"><button class="x" data-act="mood-borrar" data-id="${m.id}" aria-label="Quitar">✕</button></figcaption></figure>`).join("") || `<p class="vacio">Sube tu primera imagen de inspiración</p>`}</div></section>`;
}

/* =========================================================
   LECTURAS, CURSOS, SALUD, VIAJES
   ========================================================= */
function vLecturas() {
  const ls = col("libros"), año = hoy().slice(0, 4), leidos = ls.filter(l => l.estado === "Leído" && (l.fin || l.creado || año).startsWith(año)), sinFecha = ls.filter(l => l.estado === "Leído" && !l.fin);
  const meta = db.metaLectura || 12, pags = ls.filter(l => l.estado === "Leído").reduce((s, l) => s + (+l.paginas || 0), 0);
  const media = ls.filter(l => l.estrellas).length ? (ls.reduce((s, l) => s + (+l.estrellas || 0), 0) / ls.filter(l => l.estrellas).length).toFixed(1).replace(".", ",") : "—";
  return `<div class="cifras">
    <div class="cifra"><small><b>Leídos en ${año}</b></small><span class="num">${leidos.length} / ${meta}</span><div class="barra-p" style="margin-top:6px"><div style="width:${Math.min(100, pct(leidos.length, meta))}%"></div></div></div>
    <div class="cifra"><small><b>Páginas leídas</b></small>${cuenta(pags)}</div>
    <div class="cifra"><small><b>Puntuación media</b></small><span class="num">${media} ★</span></div></div>
  <div class="filtros"><form data-form="meta-lectura" class="fila-btn"><label class="sub">Meta de libros este año <input type="number" name="m" value="${meta}" style="width:90px;display:inline-block"></label><button class="btn mini">Guardar</button></form></div>${sinFecha.length ? `<p class="aviso-ciclo" style="grid-column:1/-1">📅 ${sinFecha.length} ${sinFecha.length === 1 ? "libro leído no tiene" : "libros leídos no tienen"} fecha de «Terminé», así que ${sinFecha.length === 1 ? "cuenta" : "cuentan"} para ${año}. Si alguno lo leíste otro año, ábrelo y ponle la fecha.</p>` : ""}
  ${vEstanteria()}<h2 class="s12x" style="margin:6px 0 -6px">Organizar por estado</h2>
  <div class="s12x">${tablero("libros")}</div>`;
}
function vCursos() {
  const cs = col("cursos"), q = (ui.filtro.cursoQ || "").toLowerCase();
  const hechos = cs.filter(c => c.estado === "Terminado" && (!q || (c.nombre + c.claves + c.donde).toLowerCase().includes(q)));
  return `<div class="cifras">
    <div class="cifra"><small><b>Terminados</b></small>${cuenta(cs.filter(c => c.estado === "Terminado").length)}</div>
    <div class="cifra"><small><b>En curso</b></small>${cuenta(cs.filter(c => c.estado === "En curso").length)}</div>
    <div class="cifra"><small><b>Quiero hacer</b></small>${cuenta(cs.filter(c => c.estado === "Quiero hacer").length)}</div></div>
  <div class="s12x">${tablero("cursos")}</div>
  <section class="t s12 cr"><h2>Mis notas clave <span class="sub">lo más importante de cada curso, siempre a mano</span></h2>
    <input type="search" id="curso-q" value="${esc(ui.filtro.cursoQ || "")}" placeholder="Buscar en mis cursos y notas…" aria-label="Buscar">
    ${hechos.map(c => `<details class="nota-curso"><summary><b>${esc(c.nombre)}</b> ${chip(c.area, "am")} ${c.donde ? chip(c.donde) : ""}</summary>
      ${c.claves ? `<ul>${lineas(c.claves).map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : `<p class="vacio">Sin notas todavía</p>`}
      ${c.como ? `<p><b>Cómo lo hice:</b> ${esc(c.como)}</p>` : ""}
      <div class="fila-btn">${c.link ? `<a class="btn cl mini" href="${esc(c.link)}" target="_blank" rel="noopener">Ir al curso</a>` : ""}${c.certificado ? `<a class="btn cl mini" href="${esc(c.certificado)}" target="_blank" rel="noopener">Certificado</a>` : ""}<button class="btn mini" data-act="reg-abrir" data-c="cursos" data-id="${c.id}">Editar</button></div></details>`).join("") || `<p class="vacio" style="margin-top:10px">Cuando termines un curso, sus notas clave aparecerán aquí.</p>`}
  </section>`;
}
function vSalud() {
  const S = ["Hoy", "Citas", "Medicamentos", "Registros", "Contactos", "Mis datos"], s = subDe("salud", S);
  const meds = col("medicamentos").filter(m => m.activo), t = (db.tomas ||= {})[hoy()] || {};
  const tomas = meds.flatMap(m => (lineas((m.horarios || "").replace(/,/g, "\n")).length ? lineas(m.horarios.replace(/,/g, "\n")) : [""]).map(h => ({m, h, k: m.id + "@" + h}))).sort((a, b) => a.h.localeCompare(b.h));
  const prox = col("citas").filter(c => c.fecha >= hoy()).sort((a, b) => (a.fecha + (a.hora || "")).localeCompare(b.fecha + (b.hora || "")));
  if (s === "Hoy") return subtabs("salud", S) + `
  <section class="t s6 ro"><h2>Medicamentos de hoy <span class="chip">${tomas.filter(x => t[x.k]).length}/${tomas.length}</span></h2>
    <ul class="lista">${tomas.map(x => `<li class="${t[x.k] ? "hecha" : ""}"><input type="checkbox" class="check" data-act="toma" data-id="${esc(x.k)}" ${t[x.k] ? "checked" : ""} aria-label="Tomado"><span class="hora">${x.h || "—"}</span><span class="txt">${esc(x.m.nombre)} <span class="sub">${esc(x.m.dosis || "")}</span></span></li>`).join("") || `<li class="vacio">No tienes medicamentos activos</li>`}</ul></section>
  <section class="t s6 am"><h2>Próximas citas</h2><ul class="lista">${prox.slice(0, 5).map(c => `<li><span class="chip">${fCorta(c.fecha)}${c.hora ? " · " + c.hora : ""}</span><span class="txt">${esc(c.especialidad)} <span class="sub">${esc(c.doctor || "")}</span></span><button class="x" data-act="reg-abrir" data-c="citas" data-id="${c.id}">✎</button></li>`).join("") || `<li class="vacio">Sin citas próximas</li>`}</ul>
    <div class="fila-btn" style="margin-top:10px">${btnNuevo("citas", "+ Cita")}${btnNuevo("registros", "+ Registro", "cl")}</div></section>
  <section class="t s12"><h2>Últimos registros</h2><div class="fig" style="min-height:220px"><canvas id="ch-salud"></canvas></div>
    <ul class="lista">${[...col("registros")].sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 6).map(r => `<li><span class="chip">${fCorta(r.fecha)}</span><span class="txt"><b>${r.tipo}</b> ${esc(r.valor || "")} <span class="sub">${esc(r.nota || "")}</span></span></li>`).join("") || `<li class="vacio">Registra síntomas, peso, sueño, energía…</li>`}</ul></section>`;
  if (s === "Citas") return subtabs("salud", S) + `<section class="t s12"><h2>Citas médicas ${btnNuevo("citas", "+ Cita")}</h2>${rejilla("citas", [...col("citas")].sort((a, b) => b.fecha.localeCompare(a.fecha)), "Registra tus citas y lo que te indicaron")}</section>`;
  if (s === "Medicamentos") return subtabs("salud", S) + `<section class="t s12"><h2>Medicamentos y suplementos ${btnNuevo("medicamentos", "+ Medicamento")}</h2>${rejilla("medicamentos", col("medicamentos"), "Añade lo que tomas, con dosis y horarios")}</section>`;
  if (s === "Registros") return subtabs("salud", S) + `<section class="t s12"><h2>Registros ${btnNuevo("registros", "+ Registro")}</h2>
    <div class="scroll"><table class="tabla"><thead><tr><th>Fecha</th><th>Tipo</th><th>Valor</th><th>Notas</th><th></th></tr></thead><tbody>${[...col("registros")].sort((a, b) => b.fecha.localeCompare(a.fecha)).map(r => `<tr><td>${fCorta(r.fecha)}</td><td>${r.tipo}</td><td>${esc(r.valor || "")}</td><td>${esc(r.nota || "")}</td><td><button class="x" data-act="reg-abrir" data-c="registros" data-id="${r.id}">✎</button></td></tr>`).join("") || `<tr><td colspan="5" class="vacio">Sin registros</td></tr>`}</tbody></table></div></section>`;
  if (s === "Contactos") return subtabs("salud", S) + `<section class="t s12"><h2>Contactos médicos ${btnNuevo("contactos", "+ Contacto")}</h2>${rejilla("contactos", col("contactos"), "Tus doctores, clínicas y farmacias")}</section>`;
  const i = db.saludInfo ||= {};
  return subtabs("salud", S) + `<section class="t s12 cr"><h2>Mis datos de salud</h2><form class="f fg" data-form="salud-info">
    <label class="campo">Tipo de sangre<input name="sangre" value="${esc(i.sangre || "")}"></label><label class="campo">Seguro médico / EPS<input name="seguro" value="${esc(i.seguro || "")}"></label>
    <label class="campo full">Alergias<textarea name="alergias" rows="2">${esc(i.alergias || "")}</textarea></label>
    <label class="campo full">Condiciones y antecedentes<textarea name="condiciones" rows="3">${esc(i.condiciones || "")}</textarea></label>
    <label class="campo full">Contacto de emergencia<input name="emergencia" value="${esc(i.emergencia || "")}"></label>
    <div class="fila-btn full"><button class="btn am">Guardar</button></div></form></section>`;
}
function vViajesAnt() {
  const vs = col("viajes"), prox = vs.filter(v => v.inicio >= hoy() && v.estado !== "Hecho").sort((a, b) => a.inicio.localeCompare(b.inicio))[0];
  return `${prox ? `<section class="hero hero-viaje"><div><h2>Próximo viaje: ${esc(prox.destino)}</h2><p>${fLarga(prox.inicio)}${prox.fin ? " → " + fLarga(prox.fin) : ""}</p>
      <p class="cuenta-atras">${cuenta(Math.max(0, difDias(hoy(), prox.inicio)))} días</p></div>
      <div>${lineas(prox.ruta).length ? `<ol class="ruta">${lineas(prox.ruta).map(p => `<li>${esc(p)}</li>`).join("")}</ol>` : `<p>Añade la ruta para verla aquí</p>`}
      ${prox.presupuesto ? `<div class="meta-grande"><div class="top"><span>Presupuesto</span><span>${dinero(+prox.gastado || 0)} / ${dinero(+prox.presupuesto)}</span></div><div class="barra-p"><div style="width:${Math.min(100, pct(+prox.gastado || 0, +prox.presupuesto))}%"></div></div></div>` : ""}
      <button class="btn am" style="margin-top:12px" data-act="reg-abrir" data-c="viajes" data-id="${prox.id}">Abrir viaje</button></div></section>` : ""}
  <div class="s12x">${tablero("viajes")}</div>
  ${(() => { const v = prox || vs.find(x => lineas(x.maleta).length); if (!v || !lineas(v.maleta).length) return ""; const m = (db.maleta ||= {})[v.id] || {};
    return `<section class="t s12 ro"><h2>Maleta para ${esc(v.destino)}</h2><ul class="lista maleta">${lineas(v.maleta).map((x, i) => `<li class="${m[i] ? "hecha" : ""}"><input type="checkbox" class="check" data-act="maleta" data-v="${v.id}" data-id="${i}" ${m[i] ? "checked" : ""} aria-label="Listo"><span class="txt">${esc(x)}</span></li>`).join("")}</ul></section>`; })()}`;
}

/* ---------- inicio ampliado ---------- */
function inicioExtra() {
  const g = tieneGratitud(db.diario[hoy()]);
  const tarjetaG = `<section class="t s12 ${g ? "cr" : "ro"} g-inicio"><h2>${g ? "✓ Hoy ya agradeciste 💛" : "🙏 ¿Qué agradeces hoy?"} <button class="btn ${g ? "cl" : ""} mini" data-act="ir" data-id="diario">${g ? "Ver" : "Escribir"}</button></h2>${g ? `<p>${esc([db.diario[hoy()].g1, db.diario[hoy()].g2, db.diario[hoy()].g3].filter(Boolean).join(" · ") || "")}</p>` : `<p>${PREGUNTAS[new Date().getDate() % PREGUNTAS.length]}</p>`}<p class="sub">🔥 ${rachaGratitud()} días seguidos</p></section>`;
  return revInicio() + tarjetaG + porHacerInicio() + uniInicio() + volInicio() + viajesInicio() + gymInicio() + comidasInicio() + (typeof idiomasInicio === "function" ? idiomasInicio() + ajedrezInicio() : "") + dejarInicio() + cerebroInicio() + cicloInicio() + inicioExtra2();
}
function inicioExtra2() {
  const cont = col("contenido").filter(c => c.fecha >= hoy() && c.estado !== "Publicado").sort((a, b) => a.fecha.localeCompare(b.fecha)).slice(0, 3);
  const ent = col("colabs").filter(c => c.entrega && !["Entregada", "Pagada"].includes(c.estado)).sort((a, b) => a.entrega.localeCompare(b.entrega)).slice(0, 3);
  const u = ultimas(), seg = REDES.reduce((s, r) => s + (+u[r]?.seguidores || 0), 0), metaS = db.redesMeta?.seguidores || 100000;
  const meds = col("medicamentos").filter(m => m.activo).length, L = db.libro || {sesiones: {}};
  return `
  <section class="t s6 ma"><h2>Mi marca <button class="btn mini" data-act="ir" data-id="redes">Abrir</button></h2>
    <div class="meta-grande"><div class="top"><span>Seguidores</span><span>${corto(seg)} / ${corto(metaS)}</span></div><div class="barra-p"><div style="width:${Math.min(100, pct(seg, metaS))}%"></div></div></div>
    <h3>Próximas publicaciones</h3><ul class="lista">${cont.map(c => `<li><span class="chip am">${fCorta(c.fecha)}</span><span class="txt">${esc(c.titulo)} <span class="sub">· ${c.red} · ${c.estado}</span></span></li>`).join("") || `<li class="vacio">Programa contenido en Redes</li>`}</ul></section>
  <section class="t s6"><h2>Entregas a marcas <button class="btn cl mini" data-act="ir" data-id="colabs">UGC y marcas</button></h2>
    <ul class="lista">${ent.map(c => `<li><span class="chip ${c.entrega < hoy() ? "vi" : "ro"}">${fCorta(c.entrega)}</span><span class="txt">${esc(c.marca)} <span class="sub">· ${c.tipo}</span></span></li>`).join("") || `<li class="vacio">Sin entregas pendientes</li>`}</ul>
    <div class="fila-btn" style="margin-top:12px"><button class="btn cl mini" data-act="ir" data-id="libro">✍ Libro: ${num(L.sesiones?.[hoy()] || 0)} palabras hoy</button>${meds ? `<button class="btn cl mini" data-act="ir" data-id="salud">🩺 ${meds} medicamentos</button>` : ""}</div></section>`;
}

/* =========================================================
   CONEXIÓN CON LA APP: vistas, acciones, formularios, montajes
   ========================================================= */
Object.assign(VISTAS, {redes: vRedes, colabs: vColabs, agencia: vAgencia, libro: vLibro, lecturas: vLecturas, cursos: vCursos, salud: vSalud, viajes: vViajesAnt});
const _vInicio = VISTAS.inicio; VISTAS.inicio = () => _vInicio() + inicioExtra();

function modalMas() {
  return `<h2><span>Todas las secciones</span><button class="x" data-act="cerrar" aria-label="Cerrar">✕</button></h2>
  ${GRUPOS.map(([g, ids]) => { ids = ids.filter(id => !secOculta(id)); const c = grupoCerrado(g); return !ids.length ? "" : `<button class="grupo-t ${c ? "cerrado" : ""}" data-act="grupo" data-id="${g}">${g} <span class="flecha">▾</span> <small>${ids.length}</small></button><div class="mas-grid" ${c ? "hidden" : ""}>${ids.map(id => { const s = SECC.find(x => x[0] === id); return `<button class="${id === actual ? "on" : ""}" data-act="ir" data-id="${id}"><span class="ic">${s[2]}</span>${s[1]}</button>`; }).join("")}</div>`; }).join("")}<p class="sub" style="margin-top:12px">Toca el nombre de un grupo para abrirlo o cerrarlo. Puedes ocultar secciones en Ajustes → Mi menú.</p>`;
}
function eventosExtra() {
  const ev = [], claro = bg => [PAL.am, PAL.ro, PAL.cr].includes(bg) ? PAL.ma : PAL.cr;
  const add = (c, r, campo, title, bg, h) => { if (!r[campo]) return; const ini = h ? new Date(`${r[campo]}T${h}`) : fecha(r[campo]), fin = new Date(ini);
    if (h) fin.setHours(fin.getHours() + 1); else fin.setDate(fin.getDate() + 1);
    ev.push({id: `x|${c}|${r.id}|${campo}`, title, start: ini, end: fin, allDay: !h, backgroundColor: bg, textColor: claro(bg)}); };
  col("contenido").forEach(r => add("contenido", r, "fecha", `📱 ${r.titulo}`, RED_COL[r.red] || PAL.ro, r.hora));
  col("colabs").forEach(r => add("colabs", r, "entrega", `📦 Entrega ${r.marca}`, PAL.vi));
  col("citas").forEach(r => add("citas", r, "fecha", `🩺 ${r.especialidad}`, PAL.am, r.hora));
  col("viajes").forEach(r => { if (!r.inicio) return; const fin = fecha(r.fin || r.inicio); fin.setDate(fin.getDate() + 1);
    ev.push({id: `x|viajes|${r.id}|inicio`, title: `✈ ${r.destino}`, start: fecha(r.inicio), end: fin, allDay: true, backgroundColor: PAL.ma, textColor: PAL.cr}); });
  try { ev.push(...eventosUni()); } catch (err) { console.warn(err); }
  try { ev.push(...eventosVol()); } catch (err) { console.warn(err); }
  try { ev.push(...eventosViajes()); } catch (err) { console.warn(err); }
  try { ev.push(...eventosAlma()); } catch (err) { console.warn(err); }
  return ev;
}

Object.assign(ACT, {
  "reg-abrir": el => { regAbierto = {c: el.dataset.c, id: el.dataset.id}; },
  "reg-nuevo": el => { regAbierto = {c: el.dataset.c, id: null, preset: el.dataset.k ? {[el.dataset.k]: el.dataset.v} : {}}; },
  "reg-borrar": el => doble(el, "¿Seguro? Toca otra vez", () => { const l = col(el.dataset.c), i = l.findIndex(r => r.id === el.dataset.id); if (i >= 0) l.splice(i, 1); regAbierto = null; $modal.hidden = true; guardar(); pintar(); }),
  sub: el => { ui.sub[el.dataset.s] = el.dataset.id; animar = true; if (actual !== el.dataset.s) { ir(el.dataset.s); return false; } },
  filtro: el => { ui.filtro[el.dataset.k] = el.dataset.id; },
  banco: el => { if (el.dataset.k === "fav") ui.banco.fav = !ui.banco.fav; else ui.banco[el.dataset.k] = el.dataset.id; ui.banco.n = 60; },
  "banco-mas": () => { ui.banco.n += 60; },
  fav: el => { const f = db.favBanco ||= {}; if (f[el.dataset.id]) delete f[el.dataset.id]; else f[el.dataset.id] = 1; },
  "copiar-txt": el => { (navigator.clipboard ? navigator.clipboard.writeText(el.dataset.t) : Promise.reject()).then(() => aviso("Copiado ✓"), () => aviso("No se pudo copiar")); return false; },
  "usar-idea": el => { const t = el.dataset.t, idea = el.dataset.tipo === "Ideas"; regAbierto = {c: "contenido", id: null, preset: {estado: "Idea", pilar: el.dataset.p, titulo: t, gancho: idea ? "" : t}}; },
  pagado: el => { const c = porId(col("colabs"), el.dataset.id); c.pago = "Pagado"; c.estado = "Pagada"; c.fechaPago ||= hoy(); fiesta(); },
  toma: el => { const d = (db.tomas ||= {})[hoy()] ||= {}; d[el.dataset.id] = !d[el.dataset.id]; if (d[el.dataset.id]) fiesta(25); },
  maleta: el => { const m = (db.maleta ||= {})[el.dataset.v] ||= {}; m[el.dataset.id] = !m[el.dataset.id]; },
  foco: () => { document.body.classList.toggle("foco"); return false; },
  "mood-borrar": el => { db.moodboard = (db.moodboard || []).filter(m => m.id !== el.dataset.id); },
  mas: () => { masAbierto = true; }
});
for (const k of ["accion-check", "hito-check", "lista-check"]) { const f0 = ACT[k]; ACT[k] = el => { const r = f0(el); if (el.checked) fiesta(30); return r; }; }
{ const f0 = ACT["hab-dia"]; ACT["hab-dia"] = el => { const r = f0(el); if (porId(db.habitos, el.dataset.id)?.dias[el.dataset.d]) fiesta(30); return r; }; }

Object.assign(FORM, {
  reg: (d, f) => {
    const c = f.dataset.c, def = DEF[c], l = col(c); let r = f.dataset.id ? porId(l, f.dataset.id) : null;
    const antes = r && def.estado ? r[def.estado] : null, nuevo = {};
    def.campos.forEach(k => { let v = d[k.n]; if (k.t === "num") v = v === "" || v == null ? "" : +v; else if (k.t === "check") v = !!v; else if (k.t === "stars") v = +v || 0; else v = String(v ?? "").trim(); nuevo[k.n] = v; });
    if (r) Object.assign(r, nuevo); else { r = {id: uid(), creado: hoy(), ...nuevo}; l.push(r); }
    regAbierto = null; $modal.hidden = true; aviso("Guardado ✓");
    if (c === "libros" && r.estado === "Leído" && !r.fin && antes !== "Leído") r.fin = hoy();
    if (def.fin && r[def.estado] === def.fin && antes !== def.fin) fiesta();
  },
  "redes-meta": d => { db.redesMeta = {seguidores: +d.s || 100000, vistas: +d.v || 1000000}; aviso("Metas guardadas"); },
  propuesta: d => { db.propuesta = {...d}; aviso("Propuesta actualizada"); },
  "agencia-info": d => { db.agenciaInfo = {...d}; aviso("Plan guardado"); },
  "libro-info": d => { Object.assign(db.libro, d, {meta: +d.meta || 50000}); aviso("Guardado"); },
  "salud-info": d => { db.saludInfo = {...d}; aviso("Guardado"); },
  "meta-lectura": d => { db.metaLectura = +d.m || 12; aviso("Meta guardada"); }
});

/* --- escritura del libro, búsquedas, notas del moodboard --- */
let tGuardar, tBuscar;
const guardarLuego = () => { clearTimeout(tGuardar); tGuardar = setTimeout(guardar, 400); };
function buscar(id, fn) { clearTimeout(tBuscar); tBuscar = setTimeout(() => { fn(); pintar(); const i = document.getElementById(id); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 250); }
document.addEventListener("input", e => {
  const t = e.target;
  if (t.dataset.libro) {
    const c = porId(col("capitulos"), t.dataset.libro); if (!c) return;
    const antes = palabras(c.texto), ahora = palabras(t.value); c.texto = t.value;
    const L = db.libro ||= {sesiones: {}}; L.sesiones ||= {}; if (ahora > antes) L.sesiones[hoy()] = (L.sesiones[hoy()] || 0) + (ahora - antes);
    document.querySelectorAll(".cont-pal").forEach(a => a.textContent = num(ahora) + " palabras"); document.querySelectorAll(".pal-hoy").forEach(b => b.textContent = num(L.sesiones[hoy()] || 0));
    guardarLuego();
  }
  if (t.dataset.mood) { const m = porId(db.moodboard || [], t.dataset.mood); if (m) { m.nota = t.value; guardarLuego(); } }
  if (t.id === "banco-q") buscar("banco-q", () => { ui.banco.q = t.value; ui.banco.n = 60; });
  if (t.id === "curso-q") buscar("curso-q", () => { ui.filtro.cursoQ = t.value; });
});
document.addEventListener("change", e => {
  const t = e.target;
  if (t.dataset.act === "cap-sel") { ui.cap = t.value; pintar(); }
  if (t.dataset.diario && actual === "diario") setTimeout(() => { if (document.activeElement?.dataset?.diario || actual !== "diario") return; const y = scrollY; pintar(); scrollTo(0, y); }, 0);
  if (t.dataset.hmeta) { const h = porId(db.habitos, t.dataset.hmeta); if (h) { h.meta = +t.value; h.frec = h.meta >= 7 ? "diario" : "veces"; guardar(); pintar(); } }
  if (t.dataset.act === "mood-subir" && t.files.length) {
    Promise.all([...t.files].map(f => new Promise(ok => {
      const img = new Image(), url = URL.createObjectURL(f);
      img.onload = () => { const k = Math.min(1, 520 / Math.max(img.width, img.height)), cv = document.createElement("canvas");
        cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k); cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
        URL.revokeObjectURL(url); ok(cv.toDataURL("image/jpeg", .72)); };
      img.onerror = () => ok(null); img.src = url;
    }))).then(srcs => { (db.moodboard ||= []).push(...srcs.filter(Boolean).map(src => ({id: uid(), src, nota: ""}))); guardar(); pintar(); });
  }
});
document.addEventListener("keydown", e => { if (e.key === "Escape") document.body.classList.remove("foco"); });

/* --- montajes después de pintar: gráficos, arrastrar, contadores --- */
function graf(id, cfg) { const c = document.getElementById(id); if (c && window.Chart) charts.push(new Chart(c, cfg)); }
const ultMeses = n => { const d = new Date(), r = []; for (let i = n - 1; i >= 0; i--) r.push(iso(new Date(d.getFullYear(), d.getMonth() - i, 1)).slice(0, 7)); return r; };
const etMes = k => fecha(k + "-01").toLocaleDateString("es", {month: "short"});
function postRender() {
  if (window.Chart) {
    const ms = [...col("metricas")].sort((a, b) => a.fecha.localeCompare(b.fecha)), fechas = [...new Set(ms.map(m => m.fecha))];
    graf("ch-seg", {type: "line", data: {labels: fechas.map(fCorta), datasets: REDES.filter(r => ms.some(m => m.red === r)).map(r => ({label: r, data: fechas.map(f => +ms.find(m => m.red === r && m.fecha === f)?.seguidores || null), borderColor: r === "LinkedIn" ? "#C9A800" : RED_COL[r], backgroundColor: RED_COL[r], borderWidth: 3, tension: .35, spanGaps: true, pointRadius: 4}))},
      options: {maintainAspectRatio: false, scales: {y: {ticks: {callback: v => corto(v)}}}}});
    const u = ultimas();
    graf("ch-eng", {type: "bar", data: {labels: REDES, datasets: [{label: "Engagement", data: REDES.map(r => engagement(u[r])), backgroundColor: REDES.map(r => RED_COL[r]), borderColor: PAL.ma, borderWidth: 2, borderRadius: 8}]},
      options: {maintainAspectRatio: false, plugins: {legend: {display: false}, tooltip: {callbacks: {label: c => c.raw + "%"}}}, scales: {y: {beginAtZero: true, ticks: {callback: v => v + "%"}}}}});
    const meses = ultMeses(6), vs = col("ventas");
    graf("ch-ventas", {type: "bar", data: {labels: meses.map(etMes), datasets: [{label: "Ventas", data: meses.map(k => vs.filter(v => v.fecha?.startsWith(k)).reduce((s, v) => s + iBase(v), 0)), backgroundColor: PAL.vi, borderColor: PAL.ma, borderWidth: 2, borderRadius: 8}]},
      options: {maintainAspectRatio: false, plugins: {legend: {display: false}}, scales: {y: {beginAtZero: true, ticks: {callback: v => dinero(v)}}}}});
    const can = {}; vs.forEach(v => can[v.canal] = (can[v.canal] || 0) + iBase(v));
    graf("ch-canal", {type: "doughnut", data: {labels: Object.keys(can), datasets: [{data: Object.values(can), backgroundColor: COLS_G, borderColor: PAL.ma, borderWidth: 2}]}, options: {maintainAspectRatio: false, cutout: "58%", plugins: {legend: {position: "right"}}}});
    const cs = col("colabs");
    graf("ch-colabs", {type: "bar", data: {labels: meses.map(etMes), datasets: [{label: "Cobrado", data: meses.map(k => cs.filter(c => c.pago === "Pagado" && (c.fechaPago || c.entrega || "").startsWith(k)).reduce((s, c) => s + tBase(c), 0)), backgroundColor: PAL.ro, borderColor: PAL.ma, borderWidth: 2, borderRadius: 8}]},
      options: {maintainAspectRatio: false, plugins: {legend: {display: false}}, scales: {y: {beginAtZero: true, ticks: {callback: v => dinero(v)}}}}});
    const dias = []; for (let i = 29; i >= 0; i--) dias.push(masDias(hoy(), -i)); const ses = db.libro?.sesiones || {};
    graf("ch-libro", {type: "bar", data: {labels: dias.map(d => fecha(d).getDate()), datasets: [{label: "Palabras", data: dias.map(d => ses[d] || 0), backgroundColor: PAL.am, borderColor: PAL.ma, borderWidth: 1.5, borderRadius: 5}]},
      options: {maintainAspectRatio: false, plugins: {legend: {display: false}}, scales: {y: {beginAtZero: true}}}});
    const rs = col("registros"), tipo = ["Peso", "Sueño (horas)", "Energía (1-10)", "Glucosa", "Agua (vasos)"].find(t => rs.filter(r => r.tipo === t && !isNaN(parseFloat(r.valor))).length >= 2);
    const cSal = document.getElementById("ch-salud");
    if (cSal && !tipo) cSal.parentElement.remove();
    else if (tipo) { const d = rs.filter(r => r.tipo === tipo && !isNaN(parseFloat(r.valor))).sort((a, b) => a.fecha.localeCompare(b.fecha));
      graf("ch-salud", {type: "line", data: {labels: d.map(r => fCorta(r.fecha)), datasets: [{label: tipo, data: d.map(r => parseFloat(r.valor)), borderColor: PAL.vi, backgroundColor: PAL.ro, borderWidth: 3, tension: .3, pointRadius: 5}]}, options: {maintainAspectRatio: false}}); }
  }
  if (window.Sortable) {
    document.querySelectorAll(".zona-x").forEach(z => Sortable.create(z, {
      group: "z-" + z.dataset.c, animation: 170, forceFallback: true, fallbackOnBody: true, ghostClass: "fantasma", delay: 150, delayOnTouchOnly: true,
      onEnd: ev => {
        const c = z.dataset.c, def = DEF[c], l = col(c), r = porId(l, ev.item.dataset.id), nuevo = ev.to.dataset.v;
        if (!r) return; const antes = r[def.estado]; r[def.estado] = nuevo; if (c === "libros" && nuevo === "Leído" && !r.fin) r.fin = hoy();
        const ids = [...document.querySelectorAll(`.zona-x[data-c="${c}"] [data-id]`)].map(x => x.dataset.id);
        l.sort((a, b) => (ids.indexOf(a.id) + 1 || 1e6) - (ids.indexOf(b.id) + 1 || 1e6));
        guardar(); if (nuevo === def.fin && antes !== def.fin) fiesta(); pintar();
      }}));
    document.querySelectorAll("[data-sortc]").forEach(ol => Sortable.create(ol, {handle: ".asa", animation: 170, ghostClass: "fantasma",
      onEnd: () => { ordenarSortable(ol, col(ol.dataset.sortc)); guardar(); }}));
  }
  contar(animar);
}

/* =========================================================
   SINCRONIZACIÓN ENTRE DISPOSITIVOS (Supabase)
   ========================================================= */
const SYNC_K = "hub:sync", CONF_K = "hub:conf";
const sync = {cli: null, user: null, estado: "apagada", msg: "", t: null, ocupado: false};
const metaSync = () => { try { return JSON.parse(localStorage.getItem(SYNC_K) || "{}"); } catch { return {}; } };
const ponMeta = m => { try { localStorage.setItem(SYNC_K, JSON.stringify({...metaSync(), ...m})); } catch {} };
const confSync = () => { let c = {}; try { c = JSON.parse(localStorage.getItem(CONF_K) || "{}"); } catch {} const g = window.HUB_CONFIG || {};
  return {url: c.url || g.supabaseUrl || "", key: c.key || g.supabaseKey || ""}; };
function marcarCambio() { ponMeta({sucio: true}); if (sync.user) { clearTimeout(sync.t); sync.t = setTimeout(() => sincronizar(), 2500); } }
function fusionar(rem, loc) {
  const conId = a => a.every(x => x && typeof x === "object" && "id" in x);
  if (Array.isArray(rem) && Array.isArray(loc)) { if (conId(rem) && conId(loc)) { const m = new Map(rem.map(x => [x.id, x])); loc.forEach(x => m.set(x.id, x)); return [...m.values()]; } return loc; }
  if (rem && loc && typeof rem === "object" && typeof loc === "object" && !Array.isArray(rem) && !Array.isArray(loc)) { const o = {...rem}; for (const k in loc) o[k] = k in rem ? fusionar(rem[k], loc[k]) : loc[k]; return o; }
  return loc ?? rem;
}
function cargarLib() {
  if (window.supabase) return Promise.resolve();
  return new Promise((ok, mal) => { const s = document.createElement("script"); s.src = "lib/supabase.js"; s.onload = ok; s.onerror = mal; document.head.append(s); });
}
async function iniciarSync() {
  const {url, key} = confSync(); if (!url || !key) { sync.estado = "sin-config"; return; }
  try {
    await cargarLib();
    sync.cli = supabase.createClient(url, key, {auth: {persistSession: true, autoRefreshToken: true, storageKey: "hub-auth"}});
    const {data} = await sync.cli.auth.getSession(); sync.user = data.session?.user || null;
    sync.cli.auth.onAuthStateChange((_e, s) => { const antes = sync.user; sync.user = s?.user || null; if (sync.user && !antes) sincronizar(); if (actual === "ajustes") pintar(); });
    sync.estado = sync.user ? "lista" : "sin-sesion";
    if (sync.user) sincronizar();
  } catch (e) { sync.estado = "error"; sync.msg = "No se pudo conectar con Supabase"; console.warn(e); }
  if (actual === "ajustes") pintar();
}
async function sincronizar(manual) {
  if (!sync.cli || !sync.user || sync.ocupado || !navigator.onLine) return;
  if (!manual && escribiendo()) { clearTimeout(sync.t); sync.t = setTimeout(() => sincronizar(), 3000); return; } // no traer cambios mientras escribe
  sync.ocupado = true; const previo = sync.estado; sync.estado = "sincronizando"; pintarSync();
  try {
    const m = metaSync();
    const {data: fila, error} = await sync.cli.from("hub_datos").select("datos, actualizado").eq("user_id", sync.user.id).maybeSingle();
    if (error) throw error;
    let subir = !!m.sucio || !fila;
    if (fila && fila.actualizado !== m.rev) {
      const remoto = fila.datos || {};
      if (m.sucio) { db = Object.assign(VACIO(), fusionar(remoto, db)); subir = true; }
      else { db = Object.assign(VACIO(), remoto); try { localStorage.setItem(CLAVE, JSON.stringify(db)); } catch {} ponMeta({rev: fila.actualizado}); }
      if ($modal.hidden) pintar();
    }
    if (subir) {
      const ahora = new Date().toISOString();
      const {error: e2} = await sync.cli.from("hub_datos").upsert({user_id: sync.user.id, datos: db, actualizado: ahora});
      if (e2) throw e2;
      try { localStorage.setItem(CLAVE, JSON.stringify(db)); } catch {}
      ponMeta({rev: ahora, sucio: false});
    }
    ponMeta({ultima: new Date().toISOString()}); sync.estado = "lista"; sync.msg = "";
    if (actual === "inicio" && previo !== "lista" && $modal.hidden) pintar();
    if (manual) aviso("Sincronizado ✓");
  } catch (e) { sync.estado = "error"; sync.msg = traducir(e.message || e.code || "Error al sincronizar"); console.warn(e); }
  sync.ocupado = false; pintarSync();
}
function traducir(m = "") {
  if (/Invalid login/i.test(m)) return "Email o contraseña incorrectos";
  if (/not confirmed/i.test(m)) return "Tu email aún no está confirmado. Pega en Supabase el arreglo que te pasé (supabase-arreglo.sql) o desactiva «Confirm email».";
  if (/already registered|already been registered/i.test(m)) return "Ese email ya tiene cuenta: toca Entrar";
  if (/permission denied|42501/i.test(m)) return "Falta un permiso en Supabase. Pega el archivo supabase-arreglo.sql en el SQL Editor.";
  if (/Failed to fetch|NetworkError|Load failed/i.test(m)) return "Sin conexión. Se sincronizará cuando vuelva internet.";
  return m;
}
function bannerSync() {
  if (sync.estado === "lista" || sync.estado === "sincronizando") return "";
  const txt = sync.estado === "error" ? "⚠️ No se pudo sincronizar: " + esc(sync.msg) : "☁️ Este dispositivo no está sincronizado. Entra con tu cuenta para ver tus datos en PC, iPad e iPhone.";
  return `<section class="t s12 vi banner-sync"><p>${txt}</p><button class="btn mini" data-act="ir" data-id="ajustes">Activar</button></section>`;
}
function pintarSync() {
  const el = document.getElementById("sync-punto");
  if (el) { el.dataset.e = sync.estado; el.title = {lista: "Sincronizado", sincronizando: "Sincronizando…", error: "Error de sincronización", "sin-sesion": "Sin iniciar sesión", "sin-config": "Sincronización no configurada"}[sync.estado] || ""; }
  if (actual === "ajustes" && !document.activeElement?.closest?.("[data-form]")) { const c = document.getElementById("sync-card"); if (c) c.outerHTML = tarjetaSync(); }
}
function tarjetaSync() {
  const {url, key} = confSync(), m = metaSync();
  if (!url || !key) return `<section class="t s12 ma" id="sync-card"><h2>Sincronizar PC, iPad e iPhone</h2>
    <p>Pega aquí los datos de tu proyecto de Supabase (Project Settings → API Keys). Solo hace falta una vez en cada dispositivo, o ninguna si ya están en config.js.</p>
    <form class="f fg" data-form="sync-conf"><label class="campo">Project URL<input name="url" placeholder="https://xxxx.supabase.co" required></label><label class="campo">Publishable key (o anon key)<input name="key" placeholder="sb_publishable_…" required></label><button class="btn" style="align-self:end">Conectar</button></form></section>`;
  if (!sync.user) return `<section class="t s12 ma" id="sync-card"><h2>Sincronizar PC, iPad e iPhone</h2>
    <p>Entra con tu cuenta y tus datos estarán iguales en todos tus dispositivos. Usa el mismo email y contraseña en cada uno.</p>
    ${sync.msg ? `<p class="chip vi">${esc(sync.msg)}</p>` : ""}
    <form class="f fg" data-form="sync-login"><label class="campo">Email<input name="email" type="email" autocomplete="email" required></label>
      <label class="campo">Contraseña<input name="pass" type="password" autocomplete="current-password" minlength="6" required></label>
      <div class="fila-btn full"><button class="btn am" name="modo" value="entrar">Entrar</button><button class="btn cl" name="modo" value="crear">Crear cuenta</button></div></form>
    <button class="btn cl mini" style="margin-top:10px" data-act="sync-olvidar">Cambiar proyecto de Supabase</button></section>`;
  return `<section class="t s12 ma" id="sync-card"><h2>Sincronización <span class="chip ${sync.estado === "error" ? "vi" : "am"}">${{lista: "✓ Al día", sincronizando: "Sincronizando…", error: "Error"}[sync.estado] || sync.estado}</span></h2>
    <p>Conectada como <b>${esc(sync.user.email)}</b>. ${m.ultima ? "Última sincronización: " + new Date(m.ultima).toLocaleString("es", {day: "numeric", month: "short", hour: "2-digit", minute: "2-digit"}) : ""}</p>
    ${sync.msg ? `<p class="sub">${esc(sync.msg)}</p>` : ""}
    <div class="fila-btn" style="margin-top:12px"><button class="btn am" data-act="sync-ya">Sincronizar ahora</button><button class="btn cl" data-act="sync-salir">Cerrar sesión</button></div></section>`;
}
const _vInicioS = VISTAS.inicio; VISTAS.inicio = () => bannerSync() + _vInicioS();
const _vAjustes = VISTAS.ajustes; VISTAS.ajustes = () => tarjetaSync() + _vAjustes();
Object.assign(ACT, {
  "sync-ya": () => { sincronizar(true); return false; },
  "sync-salir": () => { sync.cli?.auth.signOut().then(() => { sync.user = null; sync.estado = "sin-sesion"; pintar(); }); return false; },
  "sync-olvidar": () => { localStorage.removeItem(CONF_K); sync.cli = null; sync.estado = "sin-config"; }
});
Object.assign(FORM, {
  "sync-conf": d => { localStorage.setItem(CONF_K, JSON.stringify({url: d.url.trim().replace(/\/$/, ""), key: d.key.trim()})); iniciarSync(); },
  "sync-login": async (d, f) => {
    if (!sync.cli) return; const modo = f.dataset.modo || "entrar";
    sync.msg = "";
    const r = modo === "crear" ? await sync.cli.auth.signUp({email: d.email.trim(), password: d.pass}) : await sync.cli.auth.signInWithPassword({email: d.email.trim(), password: d.pass});
    let res = r;
    if (!r.error && modo === "crear" && !r.data.session) res = await sync.cli.auth.signInWithPassword({email: d.email.trim(), password: d.pass});
    if (res.error) sync.msg = traducir(res.error.message);
    else if (!res.data.session) sync.msg = "Tu cuenta necesita confirmar el email. Abre el correo de Supabase, o desactiva «Confirm email» en Supabase.";
    else { sync.user = res.data.user; sync.estado = "lista"; ponMeta({sucio: true}); sincronizar(true); }
    pintar();
  }
});
document.addEventListener("click", e => { const b = e.target.closest("[data-form=sync-login] button[name=modo]"); if (b) b.form.dataset.modo = b.value; }, true);
addEventListener("online", () => sincronizar());
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") sincronizar(); });
setInterval(() => { if (document.visibilityState === "visible") sincronizar(); }, 30000);
addEventListener("pageshow", () => sincronizar());
addEventListener("focus", () => sincronizar());

/* =========================================================
   CICLO: periodo, predicción, fases, síntomas, análisis, reporte
   ========================================================= */
const FLUJOS = ["Nada", "Manchado", "Ligero", "Medio", "Abundante"];
const DOLORES = [["colicos", "Cólicos"], ["cabeza", "Cabeza"], ["espalda", "Espalda"], ["senos", "Senos"]];
const NIV = ["Nada", "Leve", "Medio", "Fuerte"];
const MOCOS = ["Seco", "Pegajoso", "Cremoso", "Clara de huevo", "Acuoso"];
const ENERG = ["🪫", "😴", "🙂", "⚡", "🚀"];
const TOGGLES = [["antojos", "Antojos"], ["retencion", "Retención de líquidos"], ["hinchazon", "Hinchazón"], ["acne", "Acné"], ["grasa", "Piel grasa"], ["seca", "Piel seca"]];
const FASES = {
  men: ["Menstrual", "🩸", "Tu cuerpo se renueva: descanso, calor y mucha agua."],
  fol: ["Folicular", "🌱", "Suele subir la energía y la creatividad: buen momento para empezar cosas."],
  fer: ["Ventana fértil", "🌼", "Días con más probabilidad de embarazo (estimación)."],
  ovu: ["Ovulación estimada", "✨", "Día estimado de ovulación (estimación)."],
  lut: ["Lútea", "🌙", "Puede bajar la energía y aparecer el SPM: sé amable contigo."]
};
const FASES4 = [["men", "Menstrual"], ["fol", "Folicular"], ["fer", "Fértil"], ["lut", "Lútea"]];
const fase4 = f => f === "ovu" ? "fer" : f;
const media_ = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : null;
const r1 = n => n == null ? "–" : (Math.round(n * 10) / 10).toLocaleString("es");
const plural = (n, s) => `${n} ${s}${n === 1 ? "" : "s"}`;

function cic() {
  const c = db.ciclo ||= {};
  c.periodos ||= []; c.dias ||= {}; c.duracion ||= 28; c.regla ||= 5;
  c.aviso ??= 2; c.compra ??= 4; c.pastilla ||= {on: false, hora: "21:00", nombre: ""};
  if (c.inicios?.length) { c.inicios.forEach(d => { if (!c.periodos.some(p => p.ini === d)) c.periodos.push({id: uid(), ini: d, fin: masDias(d, c.regla - 1)}); }); c.inicios = []; }
  return c;
}
const pers = () => [...cic().periodos].filter(p => p.ini).sort((a, b) => a.ini.localeCompare(b.ini));
function finEf(p, per) { return p.fin || masDias(p.ini, Math.max(per, Math.min(difDias(p.ini, hoy()) + 1, 10)) - 1); }

function cicS() {
  const c = cic(), ps = pers();
  const lens = ps.slice(1).map((p, i) => ({ini: ps[i].ini, len: difDias(ps[i].ini, p.ini), p: ps[i]}));
  const val = lens.filter(x => x.len >= 18 && x.len <= 60).slice(-6);
  let media = c.duracion;
  if (val.length) { let s = 0, w = 0; val.forEach((x, i) => { s += x.len * (i + 1); w += i + 1; }); media = Math.round(s / w); }
  const durs = ps.filter(p => p.fin).slice(-6).map(p => difDias(p.ini, p.fin) + 1).filter(n => n > 0 && n < 15);
  const per = durs.length ? Math.round(media_(durs)) : c.regla;
  const ls = val.map(x => x.len), m = media_(ls);
  const sd = ls.length > 1 ? Math.sqrt(media_(ls.map(x => (x - m) ** 2))) : null;
  const rango = ls.length ? Math.max(...ls) - Math.min(...ls) : null;
  const regular = ls.length < 3 ? "Faltan datos" : rango <= 7 ? "Regular" : "Irregular";
  const ult = ps[ps.length - 1];
  const prox = ult ? masDias(ult.ini, media) : null;
  const retraso = prox && hoy() > prox ? difDias(prox, hoy()) : 0;
  const base = prox ? (retraso ? masDias(hoy(), 1) : prox) : null;
  return {c, ps, lens, val, media, per, sd, rango, regular, ult, prox, retraso, base};
}

function faseDe(x, S) {
  const ps = S.ps; let i = -1;
  for (let k = 0; k < ps.length; k++) if (ps[k].ini <= x) i = k;
  if (i < 0) return null;
  let s = ps[i].ini, real = true, len;
  const sig = ps[i + 1];
  if (sig) len = difDias(s, sig.ini);
  else if (x >= S.base) { const k = Math.floor(difDias(S.base, x) / S.media); s = masDias(S.base, k * S.media); real = false; len = S.media; }
  else len = difDias(s, S.base);
  const perLen = real ? difDias(ps[i].ini, finEf(ps[i], S.per)) + 1 : S.per;
  const n = difDias(s, x) + 1, ovDay = Math.max(perLen + 2, len - 13);
  const f = n <= perLen ? "men" : n === ovDay ? "ovu" : n >= ovDay - 5 && n <= ovDay + 1 ? "fer" : n < ovDay ? "fol" : "lut";
  return {f, n, len, ovDay, ini: s, real, pred: !real || x > hoy()};
}

function cicAvisos(S) {
  const a = []; if (!S.ult) return a;
  const c = S.c, F = faseDe(hoy(), S), dias = difDias(hoy(), S.base);
  if (S.retraso) a.push(["⏳", `Tu periodo lleva ${plural(S.retraso, "día")} de retraso`]);
  else if (F && F.f !== "men") {
    if (dias >= 0 && dias <= c.aviso) a.push(["🌸", dias === 0 ? "Tu periodo podría empezar hoy" : dias === 1 ? "Tu periodo empieza mañana" : `Tu periodo empieza en ${dias} días`]);
    if (dias > 0 && dias <= c.compra) a.push(["🛍️", "Revisa si tienes toallas, tampones o tu copa"]);
    const fm = faseDe(masDias(hoy(), 1), S);
    if (F.f !== "fer" && fm && (fm.f === "fer" || fm.f === "ovu")) a.push(["🌼", "Mañana empieza tu ventana fértil (estimada)"]);
  }
  if (c.pastilla.on && !c.dias[hoy()]?.pastilla) a.push(["💊", `Toma tu ${c.pastilla.nombre || "pastilla"} (${c.pastilla.hora})`]);
  return a;
}

function cicCal(S) {
  const mes = ui.cmes ||= hoy().slice(0, 7), [y, m] = mes.split("-").map(Number);
  const diasMes = new Date(y, m, 0).getDate(), primero = (new Date(y, m - 1, 1).getDay() + 6) % 7;
  const nombre = new Date(y, m - 1, 1).toLocaleDateString("es", {month: "long", year: "numeric"});
  const sel = ui.cdia ||= hoy();
  const celdas = Array.from({length: diasMes}, (_, i) => {
    const k = `${mes}-${String(i + 1).padStart(2, "0")}`, F = S.ult ? faseDe(k, S) : null, d = S.c.dias[k] || {};
    const marcas = (d.flujo ? "<i class='gota'></i>" : "") + (F?.f === "ovu" ? "<i class='estrella'>★</i>" : "") + (Object.keys(d).some(x => !["flujo", "sexo", "mast"].includes(x) && d[x] != null && d[x] !== "") ? "<i class='punto'></i>" : "") + (d.sexo || d.mast ? `<i class='int'>${d.sexo ? "❤️" : ""}${d.mast ? "💜" : ""}</i>` : "");
    return `<button class="${F ? "f-" + F.f : ""} ${F?.pred ? "pred" : ""} ${d.flujo >= 2 ? "sangra" : ""} ${k === sel ? "sel" : ""} ${k === hoy() ? "hoy" : ""}" data-act="cdia" data-id="${k}" aria-label="${fLarga(k)}${F ? ", " + FASES[F.f][0] : ""}">${i + 1}${marcas}</button>`;
  }).join("");
  return `<div class="cal-nav"><button class="btn cl mini" data-act="cmes" data-id="-1" aria-label="Mes anterior">‹</button><b>${nombre}</b><button class="btn cl mini" data-act="cmes" data-id="1" aria-label="Mes siguiente">›</button></div>
    <div class="mes-g cal-ciclo">${["L", "M", "X", "J", "V", "S", "D"].map(x => `<b>${x}</b>`).join("")}${"<i></i>".repeat(primero)}${celdas}</div>
    <div class="leyenda"><span><i class="f-men"></i>Menstrual</span><span><i class="f-fol"></i>Folicular</span><span><i class="f-fer"></i>Fértil</span><span><i class="f-ovu"></i>Ovulación</span><span><i class="f-lut"></i>Lútea</span><span><i class="f-men pred"></i>Previsto</span><span>❤️ Relaciones</span><span>💜 Masturbación</span></div>`;
}

function cicDia(S) {
  const k = ui.cdia ||= hoy(), d = S.c.dias[k] || {}, F = S.ult ? faseDe(k, S) : null;
  const opc = (key, lista, val, cls = "") => `<div class="opc ${cls}">${lista.map((t, i) => `<button class="${val === i ? "on" : ""}" data-act="cset" data-k="${key}" data-v="${i}">${t}</button>`).join("")}</div>`;
  const opcT = (key, lista, val) => `<div class="opc">${lista.map(t => `<button class="${val === t ? "on" : ""}" data-act="cset" data-k="${key}" data-v="${esc(t)}">${t}</button>`).join("")}</div>`;
  const dol = d.dolor || {};
  return `<h2>${k === hoy() ? "Hoy" : fCorta(k)} <span class="chip ${F ? "" : "am"}">${F ? FASES[F.f][1] + " " + FASES[F.f][0] + " · día " + F.n : "Sin fase aún"}</span></h2>
    <h3>Flujo</h3>${opc("flujo", FLUJOS, d.flujo ?? 0, "flujo")}
    <h3>Dolor</h3><div class="dolor">${DOLORES.map(([kk, t]) => `<div><span>${t}</span>${opc("dolor." + kk, NIV, dol[kk] ?? 0, "niv")}</div>`).join("")}</div>
    <h3>Ánimo y energía</h3><div class="animos">${ANIMOS.map((a, i) => `<button class="${d.animo === i ? "on" : ""}" data-act="cset" data-k="animo" data-v="${i}" aria-label="Ánimo ${i + 1}">${a}</button>`).join("")}</div>
    <div class="animos" style="margin-top:6px">${ENERG.map((a, i) => `<button class="${d.energia === i ? "on" : ""}" data-act="cset" data-k="energia" data-v="${i}" aria-label="Energía ${i + 1}">${a}</button>`).join("")}</div>
    <h3>Flujo vaginal / moco cervical</h3>${opcT("moco", MOCOS, d.moco)}
    <h3>Sueño y apetito</h3><div class="f" style="margin-top:0"><label class="campo">Horas de sueño<input type="number" min="0" max="16" step="0.5" data-cin="sueno" value="${esc(d.sueno ?? "")}"></label></div>
    ${opcT("dormir", ["Dormí mal", "Regular", "Dormí bien"], d.dormir)}${opcT("apetito", ["Poco apetito", "Normal", "Mucho apetito"], d.apetito)}
    <h3>Cuerpo y piel</h3><div class="opc">${TOGGLES.map(([kk, t]) => `<button class="${d[kk] ? "on" : ""}" data-act="cset" data-k="${kk}" data-v="1">${t}</button>`).join("")}</div>
    <h3>Vida íntima <span class="sub">(opcional, solo tú lo ves)</span></h3><div class="opc intima">${["Con protección", "Sin protección"].map(t => `<button class="${d.sexo === t ? "on" : ""}" data-act="cset" data-k="sexo" data-v="${t}">❤️ Relaciones · ${t.toLowerCase()}</button>`).join("")}<button class="${d.mast ? "on" : ""}" data-act="cset" data-k="mast" data-v="1">💜 Masturbación</button></div>
    <h3>Medicamentos</h3>
    ${S.c.pastilla.on ? `<div class="opc"><button class="${d.pastilla ? "on" : ""}" data-act="cset" data-k="pastilla" data-v="1">💊 Tomé mi ${esc(S.c.pastilla.nombre || "pastilla")}</button></div>` : ""}
    <input data-cin="meds" value="${esc(d.meds || "")}" placeholder="Ej: ibuprofeno 400 mg" style="width:100%;margin-top:6px">
    <h3>Notas</h3><textarea data-cin="notas" placeholder="¿Algo más que quieras recordar?">${esc(d.notas || "")}</textarea>
    <p class="sub">Se guarda solo. Toca otra vez una opción para quitarla.</p>`;
}

/* --- análisis --- */
function cicDatos(S) {
  return Object.entries(S.c.dias).map(([k, d]) => ({k, d, F: faseDe(k, S)})).filter(x => x.F && x.k <= hoy());
}
const dolorMax = d => Math.max(0, ...Object.values(d.dolor || {}).map(Number).filter(n => !isNaN(n)));
function cicPorFase(S) {
  const xs = cicDatos(S), r = {};
  FASES4.forEach(([f]) => {
    const ds = xs.filter(x => fase4(x.F.f) === f).map(x => x.d);
    r[f] = {n: ds.length, animo: media_(ds.filter(d => d.animo != null).map(d => d.animo + 1)), energia: media_(ds.filter(d => d.energia != null).map(d => d.energia + 1)),
      dolor: media_(ds.filter(d => d.dolor).map(dolorMax)), tog: Object.fromEntries(TOGGLES.map(([k]) => [k, ds.filter(d => d[k]).length]))};
  });
  return r;
}
function cicPatronesSint(S) {
  const xs = cicDatos(S), out = [], ini = S.ps.map(p => p.ini);
  const antes = x => { const sig = ini.find(i => i > x.k); return sig ? difDias(x.k, sig) : null; };
  [["animo", "ánimo"], ["energia", "energía"]].forEach(([k, t]) => {
    const pre = xs.filter(x => x.d[k] != null && antes(x) >= 1 && antes(x) <= 3).map(x => x.d[k]), resto = xs.filter(x => x.d[k] != null && !(antes(x) >= 1 && antes(x) <= 3)).map(x => x.d[k]);
    if (pre.length >= 2 && resto.length >= 3 && media_(pre) <= media_(resto) - 0.5) out.push(`Tu ${t} suele bajar en los 3 días antes del periodo.`);
  });
  const pf = cicPorFase(S), nom = Object.fromEntries(FASES4);
  const top = (fn, min) => { const c = FASES4.map(([f]) => [f, fn(pf[f])]).filter(([, v]) => v != null && v >= min).sort((a, b) => b[1] - a[1]); return c[0]?.[0]; };
  const fd = top(p => p.n >= 2 ? p.dolor : null, 0.8); if (fd) out.push(`El dolor se concentra en tu fase ${nom[fd].toLowerCase()}.`);
  const fe = top(p => p.n >= 2 ? p.energia : null, 3.5); if (fe) out.push(`Tienes más energía en tu fase ${nom[fe].toLowerCase()}: aprovéchala para grabar y crear.`);
  TOGGLES.forEach(([k, t]) => { const f = top(p => p.n >= 2 && p.tog[k] >= 2 ? p.tog[k] / p.n : null, 0.3); if (f) out.push(`${t} aparece más en tu fase ${nom[f].toLowerCase()}.`); });
  return out;
}
function cicAlertas(S) {
  const a = [], ps = S.ps;
  S.lens.slice(-12).forEach(x => {
    if (x.len < 21) a.push(`Ciclo corto de ${x.len} días (desde el ${fCorta(x.ini)}).`);
    else if (x.len > 60) a.push(`Posible ciclo saltado: ${x.len} días entre periodos (desde el ${fCorta(x.ini)}).`);
    else if (x.len > 35) a.push(`Ciclo largo de ${x.len} días (desde el ${fCorta(x.ini)}).`);
  });
  if (S.retraso > 7) a.push(`Tu periodo lleva ${S.retraso} días de retraso.`);
  if (S.val.length >= 4 && S.rango > 7) a.push(`Tus ciclos varían ${S.rango} días entre sí: se consideran irregulares.`);
  ps.slice(-6).forEach(p => {
    const fin = finEf(p, S.per), dur = difDias(p.ini, fin) + 1;
    if (p.fin && dur > 7) a.push(`Periodo de ${dur} días (desde el ${fCorta(p.ini)}).`);
    let ab = 0, fuerte = 0; for (let k = p.ini; k <= fin; k = masDias(k, 1)) { const d = S.c.dias[k]; if (d?.flujo === 4) ab++; if (d?.dolor?.colicos === 3) fuerte++; }
    if (ab >= 3) a.push(`${ab} días de flujo abundante en el periodo del ${fCorta(p.ini)}.`);
    if (fuerte >= 3) a.push(`Cólicos fuertes durante ${fuerte} días en el periodo del ${fCorta(p.ini)}.`);
  });
  return a;
}

function vCiclo() {
  const S = cicS(), c = S.c, F = S.ult ? faseDe(hoy(), S) : null, av = cicAvisos(S);
  let ov = null, fertil = null;
  if (F) {
    let ini = F.ini, len = F.len; ov = masDias(ini, F.ovDay - 1);
    if (ov < hoy() && masDias(ov, 1) < hoy()) { ini = masDias(ini, len); const G = faseDe(ini, S); ov = masDias(ini, (G?.ovDay || S.media - 13) - 1); }
    fertil = [masDias(ov, -5), masDias(ov, 1)];
  }
  const enRegla = S.ult && !S.ult.fin && difDias(S.ult.ini, hoy()) < 12;
  const pat = cicPatronesSint(S), al = cicAlertas(S);
  return `
  <section class="hero hero-ciclo"><div>
    ${F ? `<div class="ciclo-dia"><div class="anillo" style="--p:${Math.min(100, pct(F.n, F.len))}"><span>${F.n}<small>de ${F.len}</small></span></div>
      <div><h2>${FASES[F.f][1]} ${FASES[F.f][0]}</h2><p>${FASES[F.f][2]}</p></div></div>`
      : `<h2>Mi ciclo 🌸</h2><p>Registra el primer día de tu último periodo para ver tus fases y predicciones.</p>`}
    ${av.length ? `<div class="avisos-c">${av.map(([i, t]) => `<span>${i} ${t}</span>`).join("")}</div>` : ""}
    <form class="f" data-form="ciclo-ini">
      ${enRegla ? `<button type="button" class="btn am" data-act="ciclo-fin">Terminó mi periodo hoy</button>` : `<input type="date" name="d" value="${hoy()}" aria-label="Inicio del periodo"><button class="btn ro">Empezó mi periodo</button>`}
    </form>
  </div>
  <div class="stats">
    <div class="stat"><span class="num">${S.ult ? (S.retraso ? "+" + S.retraso : difDias(hoy(), S.base)) : "–"}</span><small>${S.retraso ? "días de retraso" : "días para tu periodo"}${S.ult ? " · " + fCorta(S.base) : ""}</small></div>
    <div class="stat"><span class="num">${ov ? fCorta(ov) : "–"}</span><small>ovulación estimada</small></div>
    <div class="stat"><span class="num">${fertil ? (fertil[0].slice(0, 7) === fertil[1].slice(0, 7) ? fCorta(fertil[0]).replace(/ .*/, "") : fCorta(fertil[0])) + "–" + fCorta(fertil[1]) : "–"}</span><small>ventana fértil estimada</small></div>
    <div class="stat"><span class="num">${S.media} d</span><small>ciclo promedio · regla ${S.per} d</small></div>
  </div>
  <p class="nota-medica">ⓘ Las fechas fértiles y de ovulación son estimaciones a partir de tus registros. <b>No son un método anticonceptivo</b> ni un diagnóstico.</p></section>

  <section class="t s6"><h2>Calendario de fases</h2>${cicCal(S)}</section>
  <section class="t s6 cr registro-dia">${cicDia(S)}</section>

  <section class="t s6 am"><h2>Mi ciclo en números</h2>
    <div class="stats">
      <div class="stat"><span class="num">${S.val.length ? r1(media_(S.val.map(x => x.len))) : "–"}</span><small>días de ciclo (promedio)</small></div>
      <div class="stat"><span class="num">${S.sd != null ? "± " + r1(S.sd) : "–"}</span><small>variabilidad (días)</small></div>
      <div class="stat"><span class="num">${S.regular}</span><small>${S.val.length ? `entre ${Math.min(...S.val.map(x => x.len))} y ${Math.max(...S.val.map(x => x.len))} días` : "necesito 3 ciclos"}</small></div>
      <div class="stat"><span class="num">${S.ps.length}</span><small>periodos registrados</small></div>
    </div>
    <h3>Lo que dicen tus síntomas</h3>
    ${pat.length ? `<ul class="g-lista">${pat.map(t => `<li>${t}</li>`).join("")}</ul>` : `<p class="vacio">Registra tus síntomas varios días y aquí aparecerán tus patrones (por ejemplo, si tu ánimo baja antes del periodo).</p>`}
  </section>
  <section class="t s6 ${al.length ? "ro" : ""}"><h2>${al.length ? "⚠️ Cosas para revisar" : "✓ Todo dentro de lo habitual"}</h2>
    ${al.length ? `<ul class="g-lista">${al.map(t => `<li>${t}</li>`).join("")}</ul><p class="sub" style="margin-top:8px">Vale la pena comentarlo con tu ginecóloga o médico. Lleva tu reporte a la cita.</p>`
      : `<p>No veo ciclos muy cortos (&lt;21 días), muy largos (&gt;35), saltados ni periodos de más de 7 días.</p>`}
    <p class="sub" style="margin-top:8px">Esto es orientativo y no reemplaza una consulta médica.</p>
    <button class="btn" data-act="ciclo-reporte" style="margin-top:12px">📄 Reporte PDF para mi cita</button>
  </section>

  <section class="t s6"><h2>Duración de mis ciclos</h2><div class="fig"><canvas id="ch-ciclos"></canvas></div>${S.lens.length ? "" : `<p class="vacio">Aparece cuando tengas 2 periodos registrados.</p>`}</section>
  <section class="t s6"><h2>Síntomas por fase</h2><div class="fig"><canvas id="ch-fases"></canvas></div></section>
  <section class="t s12"><h2>Ánimo, energía y dolor según el día del ciclo</h2><div class="fig"><canvas id="ch-dias"></canvas></div></section>

  <section class="t s6"><h2>Historial de ciclos</h2>
    ${S.ps.length ? `<div class="scroll"><table class="tabla"><tr><th>Inicio</th><th>Fin</th><th class="n">Regla</th><th class="n">Ciclo</th><th class="n">vs. prom.</th><th></th></tr>
      ${[...S.ps].reverse().map(p => { const L = S.lens.find(x => x.p === p), dur = difDias(p.ini, finEf(p, S.per)) + 1, dif = L ? L.len - S.media : null;
        return `<tr><td><input type="date" data-cper="${p.id}" data-k="ini" value="${p.ini}"></td><td><input type="date" data-cper="${p.id}" data-k="fin" value="${p.fin || ""}"></td><td class="n">${dur} d</td><td class="n">${L ? L.len + " d" : "en curso"}</td><td class="n">${dif == null ? "" : dif === 0 ? "=" : (dif > 0 ? "+" : "") + dif}</td><td><button class="x" data-act="ciclo-borrar" data-id="${p.id}" aria-label="Borrar">✕</button></td></tr>`; }).join("")}</table></div>`
      : `<p class="vacio">Sin registros todavía.</p>`}
  </section>
  <section class="t s6 vi"><h2>Recordatorios y ajustes</h2>
    <form class="f" data-form="ciclo-ajustes">
      <label class="campo">Avisarme del periodo (días antes)<input type="number" name="aviso" min="0" max="10" value="${c.aviso}"></label>
      <label class="campo">Comprar productos (días antes)<input type="number" name="compra" min="0" max="15" value="${c.compra}"></label>
      <label class="campo">Ciclo habitual (si aún no hay datos)<input type="number" name="dur" min="20" max="45" value="${c.duracion}"></label>
      <label class="campo">Días de regla habituales<input type="number" name="reg" min="2" max="10" value="${c.regla}"></label>
      <label class="check"><input type="checkbox" name="pon" ${c.pastilla.on ? "checked" : ""}> Recordatorio de pastilla / anticonceptivo</label>
      <label class="campo">¿Cuál?<input name="pnom" value="${esc(c.pastilla.nombre)}" placeholder="Ej: anticonceptivo"></label>
      <label class="campo">Hora<input type="time" name="phora" value="${c.pastilla.hora}"></label>
      <button class="btn am" style="align-self:end">Guardar</button>
    </form>
    <h3>Que me avise aunque la app esté cerrada</h3>
    <p>Añade los recordatorios al calendario de tu iPhone, iPad o PC: periodo, compra de productos y pastilla diaria, con alarma.</p>
    <div class="f" style="margin-top:8px"><button class="btn am" data-act="ciclo-ics">📅 Añadir a mi calendario</button>${"Notification" in window && Notification.permission !== "granted" ? `<button class="btn cl" data-act="ciclo-notif">🔔 Avisos al abrir la app</button>` : ""}</div>
  </section>`;
}

function cicloInicio() {
  const S = cicS(); if (!S.ult) return "";
  const F = faseDe(hoy(), S), av = cicAvisos(S);
  return `<section class="t s12 cr c-inicio"><h2>${FASES[F.f][1]} ${FASES[F.f][0]} · día ${F.n} de ${F.len} <button class="btn mini" data-act="ir" data-id="ciclo">Registrar</button></h2>
    ${av.length ? `<div class="avisos-c">${av.map(([i, t]) => `<span>${i} ${t}</span>`).join("")}</div>` : `<p class="sub">${S.retraso ? "" : "Próximo periodo: " + fCorta(S.base)}</p>`}</section>`;
}

/* --- acciones --- */
function ajustarPeriodo(x, fl) {
  const c = cic(); if (!(fl >= 2)) return;
  const ps = pers(), S = cicS();
  if (ps.some(p => p.ini <= x && x <= finEf(p, S.per))) return;
  const antes = ps.filter(p => p.ini < x).pop(), despues = ps.find(p => p.ini > x);
  if (antes && difDias(antes.ini, x) < 12 && difDias(finEf(antes, S.per), x) <= 3) { antes.fin = x; return; }
  if (despues && difDias(x, despues.ini) <= 3) { despues.ini = x; return; }
  c.periodos.push({id: uid(), ini: x, fin: null});
}
function cerrarAnterior(x) {
  const S = cicS(); S.ps.filter(p => !p.fin && p.ini < x).forEach(p => p.fin = masDias(p.ini, Math.min(S.per, difDias(p.ini, x)) - 1));
}
function descargar(nombre, texto, tipo) {
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([texto], {type: tipo})); a.download = nombre;
  document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
}
function icsCiclo() {
  const S = cicS(), c = S.c; if (!S.ult && !c.pastilla.on) { aviso("Primero registra un periodo"); return; }
  const f = d => d.replace(/-/g, ""), st = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const trig = n => n > 0 ? `-P${n - 1 ? n - 1 + "D" : ""}T15H` : "PT9H";
  const alarma = (t, n) => ["BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${t}`, `TRIGGER:${trig(n)}`, "END:VALARM"];
  const L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Hub de Vida//Ciclo//ES", "CALSCALE:GREGORIAN", "X-WR-CALNAME:Mi ciclo"];
  if (S.ult) for (let k = 0; k < 6; k++) {
    const d = masDias(S.base, k * S.media);
    L.push("BEGIN:VEVENT", `UID:periodo-${f(d)}@hubdevida`, `DTSTAMP:${st}`, `DTSTART;VALUE=DATE:${f(d)}`, `DTEND;VALUE=DATE:${f(masDias(d, 1))}`,
      "SUMMARY:🌸 Periodo estimado", "DESCRIPTION:Estimación de Hub de Vida. No es un método anticonceptivo.", "TRANSP:TRANSPARENT",
      ...alarma(c.aviso ? `Tu periodo empieza en ${c.aviso} días` : "Tu periodo podría empezar hoy", c.aviso),
      ...(c.compra && c.compra !== c.aviso ? alarma("Compra toallas, tampones o revisa tu copa", c.compra) : []), "END:VEVENT");
  }
  if (c.pastilla.on) {
    const [h, m] = (c.pastilla.hora || "21:00").split(":");
    L.push("BEGIN:VEVENT", "UID:pastilla@hubdevida", `DTSTAMP:${st}`, `DTSTART:${f(hoy())}T${h}${m}00`, "DURATION:PT5M", "RRULE:FREQ=DAILY",
      `SUMMARY:💊 ${c.pastilla.nombre || "Pastilla"}`, "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Hora de tu pastilla", "TRIGGER:PT0M", "END:VALARM", "END:VEVENT");
  }
  L.push("END:VCALENDAR");
  descargar("mi-ciclo.ics", L.join("\r\n"), "text/calendar");
  aviso("Abre el archivo para añadirlo a tu calendario");
}
function notificarCiclo() {
  try {
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    const S = cicS(), K = "hub:avisos:" + hoy(), ya = JSON.parse(localStorage.getItem(K) || "[]");
    cicAvisos(S).forEach(([i, t]) => { if (ya.includes(t)) return; ya.push(t);
      navigator.serviceWorker?.ready.then(r => r.showNotification("Hub de Vida", {body: `${i} ${t}`, icon: "icons/icon-192.png", tag: t})).catch(() => {}); });
    localStorage.setItem(K, JSON.stringify(ya));
  } catch {}
}

function reporteCiclo() {
  const S = cicS(), c = S.c, pf = cicPorFase(S), al = cicAlertas(S), pat = cicPatronesSint(S);
  const desde = S.ps[0]?.ini, img = document.getElementById("ch-ciclos")?.toDataURL("image/png");
  const meds = {}; Object.values(c.dias).forEach(d => d.meds && (meds[d.meds.trim()] = (meds[d.meds.trim()] || 0) + 1));
  const notas = Object.entries(c.dias).filter(([k, d]) => d.notas && k >= masDias(hoy(), -120)).sort((a, b) => b[0].localeCompare(a[0])).slice(0, 15);
  const flujoMax = p => { let m = 0; for (let k = p.ini; k <= finEf(p, S.per); k = masDias(k, 1)) m = Math.max(m, c.dias[k]?.flujo || 0); return m ? FLUJOS[m] : "–"; };
  const dolorP = p => { let m = 0; for (let k = p.ini; k <= finEf(p, S.per); k = masDias(k, 1)) m = Math.max(m, c.dias[k] ? dolorMax(c.dias[k]) : 0); return NIV[m]; };
  const html = `<div class="rep-barra"><button class="btn" onclick="print()">🖨️ Imprimir o guardar PDF</button><button class="btn cl" data-act="rep-cerrar">Cerrar</button></div>
  <article class="rep">
    <h1>Reporte de ciclo menstrual</h1>
    <p>${db.ajustes.nombre ? esc(db.ajustes.nombre) + " · " : ""}Generado el ${fecha(hoy()).toLocaleDateString("es", {day: "numeric", month: "long", year: "numeric"})}${desde ? ` · Registros desde el ${fecha(desde).toLocaleDateString("es", {day: "numeric", month: "long", year: "numeric"})}` : ""}</p>
    <h2>Resumen</h2>
    <table><tr><td>Duración media del ciclo</td><td><b>${S.val.length ? r1(media_(S.val.map(x => x.len))) + " días" : "sin datos suficientes"}</b> (ponderada: ${S.media} días)</td></tr>
      <tr><td>Rango y variabilidad</td><td>${S.val.length ? `${Math.min(...S.val.map(x => x.len))}–${Math.max(...S.val.map(x => x.len))} días · DE ± ${r1(S.sd)} · ${S.regular}` : "–"}</td></tr>
      <tr><td>Duración media del sangrado</td><td>${S.per} días</td></tr>
      <tr><td>Último periodo</td><td>${S.ult ? fCorta(S.ult.ini) + (S.ult.fin ? " al " + fCorta(S.ult.fin) : " (en curso)") : "–"}</td></tr>
      <tr><td>Próximo periodo estimado</td><td>${S.ult ? (S.retraso ? `retraso de ${S.retraso} días` : fCorta(S.base)) : "–"}</td></tr>
      ${c.pastilla.on ? `<tr><td>Anticonceptivo / pastilla</td><td>${esc(c.pastilla.nombre || "sí")}</td></tr>` : ""}</table>
    <h2>Ciclos registrados</h2>
    <table><tr><th>Inicio</th><th>Fin</th><th>Sangrado</th><th>Ciclo</th><th>Flujo máx.</th><th>Dolor máx.</th></tr>
      ${[...S.ps].reverse().slice(0, 12).map(p => { const L = S.lens.find(x => x.p === p); return `<tr><td>${fCorta(p.ini)} ${p.ini.slice(0, 4)}</td><td>${p.fin ? fCorta(p.fin) : "en curso"}</td><td>${difDias(p.ini, finEf(p, S.per)) + 1} d</td><td>${L ? L.len + " d" : "–"}</td><td>${flujoMax(p)}</td><td>${dolorP(p)}</td></tr>`; }).join("")}</table>
    ${img && S.lens.length ? `<img src="${img}" alt="Duración de los ciclos">` : ""}
    <h2>Síntomas por fase</h2>
    <table><tr><th>Fase</th><th>Días registrados</th><th>Ánimo (1–5)</th><th>Energía (1–5)</th><th>Dolor (0–3)</th><th>Frecuentes</th></tr>
      ${FASES4.map(([f, n]) => { const p = pf[f]; return `<tr><td>${n}</td><td>${p.n}</td><td>${r1(p.animo)}</td><td>${r1(p.energia)}</td><td>${r1(p.dolor)}</td><td>${TOGGLES.filter(([k]) => p.tog[k]).map(([k, t]) => `${t} (${p.tog[k]})`).join(", ") || "–"}</td></tr>`; }).join("")}</table>
    ${pat.length ? `<h2>Patrones observados</h2><ul>${pat.map(t => `<li>${t}</li>`).join("")}</ul>` : ""}
    <h2>Puntos a revisar</h2>${al.length ? `<ul>${al.map(t => `<li>${t}</li>`).join("")}</ul>` : "<p>Sin hallazgos fuera de lo habitual en los registros.</p>"}
    ${Object.keys(meds).length ? `<h2>Medicamentos registrados</h2><ul>${Object.entries(meds).map(([m, n]) => `<li>${esc(m)} (${plural(n, "día")})</li>`).join("")}</ul>` : ""}
    ${notas.length ? `<h2>Notas recientes</h2><ul>${notas.map(([k, d]) => `<li><b>${fCorta(k)}:</b> ${esc(d.notas)}</li>`).join("")}</ul>` : ""}
    <p class="rep-pie">Datos registrados por la paciente en Hub de Vida. Las fechas de ovulación y ventana fértil son estimaciones y no constituyen diagnóstico ni método anticonceptivo.</p>
  </article>`;
  let r = document.getElementById("reporte"); if (!r) { r = document.createElement("div"); r.id = "reporte"; document.body.append(r); }
  r.innerHTML = html; r.hidden = false; document.body.classList.add("con-reporte"); scrollTo(0, 0);
}

Object.assign(ACT, {
  cdia: el => { ui.cdia = el.dataset.id; },
  cmes: el => { const [y, m] = (ui.cmes || hoy().slice(0, 7)).split("-").map(Number); ui.cmes = iso(new Date(y, m - 1 + +el.dataset.id, 1)).slice(0, 7); },
  cset: el => {
    const c = cic(), d = c.dias[ui.cdia ||= hoy()] ||= {}, k = el.dataset.k; let v = el.dataset.v; v = v !== "" && !isNaN(v) ? +v : v;
    if (k.includes(".")) { const [a, b] = k.split("."); const o = d[a] ||= {}; if (o[b] === v || v === 0) delete o[b]; else o[b] = v; if (!Object.keys(o).length) delete d[a]; }
    else if (d[k] === v || (k === "flujo" && v === 0)) delete d[k]; else d[k] = v;
    if (k === "flujo") ajustarPeriodo(ui.cdia, d.flujo);
    if (!Object.keys(d).length) delete c.dias[ui.cdia];
  },
  "ciclo-fin": () => { const S = cicS(); if (S.ult) S.ult.fin = hoy() < S.ult.ini ? S.ult.ini : hoy(); aviso("Periodo cerrado 💛"); },
  "ciclo-borrar": el => doble(el, "¿Borrar?", () => { const c = cic(); c.periodos = c.periodos.filter(p => p.id !== el.dataset.id); guardar(); pintar(); }),
  "ciclo-ics": () => { icsCiclo(); return false; },
  "ciclo-notif": () => { Notification.requestPermission().then(p => { if (p === "granted") { aviso("Te avisaré al abrir la app"); notificarCiclo(); } pintar(); }); return false; },
  "ciclo-reporte": () => { reporteCiclo(); return false; },
  "rep-cerrar": () => { document.getElementById("reporte").hidden = true; document.body.classList.remove("con-reporte"); return false; }
});
Object.assign(FORM, {
  "ciclo-ini": d => {
    const c = cic(); if (!d.d) return;
    if (pers().some(p => p.ini <= d.d && d.d <= finEf(p, cicS().per) && p.ini !== d.d)) { aviso("Ese día ya está dentro de un periodo"); return; }
    cerrarAnterior(d.d);
    if (!c.periodos.some(p => p.ini === d.d)) c.periodos.push({id: uid(), ini: d.d, fin: null});
    (c.dias[d.d] ||= {}).flujo ??= 3; ui.cdia = d.d; ui.cmes = d.d.slice(0, 7);
  },
  "ciclo-ajustes": d => {
    const c = cic(); c.duracion = +d.dur || 28; c.regla = +d.reg || 5; c.aviso = Math.max(0, +d.aviso || 0); c.compra = Math.max(0, +d.compra || 0);
    c.pastilla = {on: !!d.pon, nombre: (d.pnom || "").trim(), hora: d.phora || "21:00"}; aviso("Guardado");
  }
});
document.addEventListener("input", e => {
  const t = e.target; if (!t.dataset.cin) return;
  const c = cic(), d = c.dias[ui.cdia ||= hoy()] ||= {};
  if (t.value === "") delete d[t.dataset.cin]; else d[t.dataset.cin] = t.dataset.cin === "sueno" ? +t.value : t.value;
  guardarLuego();
});
document.addEventListener("change", e => {
  const t = e.target; if (!t.dataset.cper) return;
  const p = cic().periodos.find(x => x.id === t.dataset.cper); if (!p) return;
  if (t.dataset.k === "fin") p.fin = t.value && t.value >= p.ini ? t.value : null; else if (t.value) p.ini = t.value;
  guardar(); pintar();
});
MONTAR.ciclo = () => {
  if (!window.Chart) return;
  const S = cicS(), L = S.lens.slice(-12);
  if (L.length) graf("ch-ciclos", {type: "bar", data: {labels: L.map(x => fCorta(x.ini)), datasets: [
    {label: "Días de ciclo", data: L.map(x => x.len), backgroundColor: L.map(x => x.len < 21 || x.len > 35 ? PAL.vi : PAL.ro), borderColor: PAL.ma, borderWidth: 2, borderRadius: 8},
    {type: "line", label: "Promedio", data: L.map(() => S.media), borderColor: PAL.ma, borderDash: [6, 5], borderWidth: 2, pointRadius: 0}]},
    options: {maintainAspectRatio: false, scales: {y: {beginAtZero: false, suggestedMin: 18, suggestedMax: 40}}}});
  const pf = cicPorFase(S);
  graf("ch-fases", {type: "bar", data: {labels: FASES4.map(x => x[1]), datasets: [
    {label: "Ánimo (1–5)", data: FASES4.map(([f]) => pf[f].animo), backgroundColor: PAL.am, borderColor: PAL.ma, borderWidth: 2, borderRadius: 6},
    {label: "Energía (1–5)", data: FASES4.map(([f]) => pf[f].energia), backgroundColor: PAL.ro, borderColor: PAL.ma, borderWidth: 2, borderRadius: 6},
    {label: "Dolor (0–3)", data: FASES4.map(([f]) => pf[f].dolor), backgroundColor: PAL.vi, borderColor: PAL.ma, borderWidth: 2, borderRadius: 6}]},
    options: {maintainAspectRatio: false, scales: {y: {beginAtZero: true, max: 5}}}});
  const xs = cicDatos(S), n = Math.max(S.media, ...xs.map(x => x.F.n).filter(v => v <= 45)), dias = Array.from({length: n}, (_, i) => i + 1);
  const serie = fn => dias.map(dd => { const v = xs.filter(x => x.F.n === dd).map(x => fn(x.d)).filter(v => v != null); return v.length ? media_(v) : null; });
  graf("ch-dias", {type: "line", data: {labels: dias.map(d => "Día " + d), datasets: [
    {label: "Ánimo", data: serie(d => d.animo != null ? d.animo + 1 : null), borderColor: "#C9A800", backgroundColor: PAL.am, borderWidth: 3, tension: .35, spanGaps: true},
    {label: "Energía", data: serie(d => d.energia != null ? d.energia + 1 : null), borderColor: PAL.ro, backgroundColor: PAL.ro, borderWidth: 3, tension: .35, spanGaps: true},
    {label: "Dolor", data: serie(d => d.dolor ? dolorMax(d) : null), borderColor: PAL.vi, backgroundColor: PAL.vi, borderWidth: 3, tension: .35, spanGaps: true}]},
    options: {maintainAspectRatio: false, scales: {y: {beginAtZero: true, max: 5}}}});
};
setTimeout(notificarCiclo, 1500);

/* =========================================================
   v6: imágenes, pantalla completa, personajes, mundo, estantería
   ========================================================= */
function reducirImg(f, max = 720, q = .75) {
  return new Promise(ok => {
    const img = new Image(), url = URL.createObjectURL(f);
    img.onload = () => { const k = Math.min(1, max / Math.max(img.width, img.height)), cv = document.createElement("canvas");
      cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k); cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
      URL.revokeObjectURL(url); ok(cv.toDataURL("image/jpeg", q)); };
    img.onerror = () => ok(null); img.src = url;
  });
}
document.addEventListener("change", e => {
  const t = e.target; if (!t.matches?.("[data-img-campo]") || !t.files[0]) return;
  const caja = t.closest(".campo-img");
  reducirImg(t.files[0]).then(src => { if (!src) return aviso("No pude leer esa imagen");
    caja.querySelector("input[type=hidden]").value = src;
    caja.querySelector(".img-prev").innerHTML = `<img src="${src}" alt="">`; aviso("Imagen lista: recuerda Guardar"); });
});

const ICON_MUNDO = {"Lugar": "🏰", "Objeto": "🗝️", "Criatura": "🐉", "Cultura": "🎭", "Magia y reglas": "✨", "Mapa": "🗺️", "Vestuario": "👗", "Comida": "🍷", "Música y ambiente": "🎻", "Investigación": "🔎", "Idea suelta": "💭"};
const avatarPj = r => r.foto ? `<img src="${esc(r.foto)}" alt="">` : `<span class="ini">${esc((r.nombre || "?").trim()[0]?.toUpperCase() || "?")}</span>`;
const ORDEN_ROL = ["Protagonista", "Antagonista", "Interés amoroso", "Mentor", "Secundario", "Otro"];

function vPersonajes() {
  const ps = [...col("personajes")].sort((a, b) => ORDEN_ROL.indexOf(a.rol) - ORDEN_ROL.indexOf(b.rol));
  return `<section class="t s12"><h2>Mis personajes ${btnNuevo("personajes", "+ Personaje")}</h2>
    <p class="sub">Toca un personaje para verlo en grande. Sube su foto o ilustración desde «Editar».</p>
    ${ps.length ? `<div class="elenco">${ps.map((r, i) => `<button class="pj c${i % 4}" data-act="pantalla" data-modo="ficha" data-c="personajes" data-id="${r.id}">
      <div class="pj-foto">${avatarPj(r)}</div><b>${esc(r.nombre)}</b><span class="chips">${chip(r.rol, r.rol === "Protagonista" ? "vi" : r.rol === "Antagonista" ? "ma" : "ro")}${r.edad ? chip(r.edad + " años") : ""}</span>
      ${r.frase ? `<i>“${esc(r.frase)}”</i>` : r.motivacion ? `<small>${esc(r.motivacion.slice(0, 80))}</small>` : ""}</button>`).join("")}</div>`
      : `<p class="vacio">Crea la ficha de tu protagonista: nombre, foto, personalidad, qué quiere y qué teme.</p>`}</section>`;
}
function vMundo() {
  const f = ui.filtro.mundo || "Todo", todos = col("mundo"), ms = f === "Todo" ? todos : todos.filter(r => (r.tipo || "Lugar") === f);
  const tipos = ["Todo", ...DEF.mundo.campos.find(k => k.n === "tipo").o.filter(t => todos.some(r => (r.tipo || "Lugar") === t))];
  return `<section class="t s12"><h2>Mi mundo ${btnNuevo("mundo", "+ Elemento")}</h2>
    <p class="sub">Lugares, objetos, criaturas, vestuario, mapas… con la imagen de cómo te los imaginas.</p>
    ${todos.length ? `<div class="chips filtro-mundo">${tipos.map(t => `<button class="chip ${t === f ? "vi" : ""}" data-act="mundo-f" data-id="${esc(t)}">${t === "Todo" ? "Todo" : (ICON_MUNDO[t] || "") + " " + t}</button>`).join("")}</div>` : ""}
    ${ms.length ? `<div class="galeria-mundo">${ms.map((r, i) => `<button class="mundo-card c${i % 4}" data-act="pantalla" data-modo="ficha" data-c="mundo" data-id="${r.id}">
      ${r.imagen ? `<img src="${esc(r.imagen)}" alt="">` : `<div class="mundo-ph">${ICON_MUNDO[r.tipo] || "✨"}</div>`}
      <div class="mundo-txt"><b>${esc(r.nombre)}</b>${chip(r.tipo || "Lugar", "am")}${r.descripcion ? `<small>${esc(r.descripcion.slice(0, 100))}</small>` : ""}</div></button>`).join("")}</div>`
      : `<p class="vacio">Añade el primer lugar u objeto de tu historia.</p>`}</section>`;
}

/* --- pantalla completa: escribir, leer, fichas, moodboard --- */
let pantalla = null;
const HOJA_K = "hub:hoja";
const hojaPref = () => { try { return JSON.parse(localStorage.getItem(HOJA_K) || "{}"); } catch { return {}; } };
const TEMAS_HOJA = [["papel", "☀️", "Claro"], ["rosa", "🌸", "Rosa"], ["noche", "🌙", "Oscuro"]];
const capsOrden = () => [...col("capitulos")].sort((a, b) => (+a.orden || 99) - (+b.orden || 99));
function parrafos(t) { const ps = String(t || "").split(/\n+/).map(x => x.trim()).filter(Boolean); return ps.length ? ps.map(p => `<p>${esc(p)}</p>`).join("") : `<p class="vacio">Este capítulo todavía está en blanco.</p>`; }
function pantallaHTML() {
  const p = pantalla, pref = hojaPref(), tam = pref.tam || 20, tema = pref.tema || "papel";
  const cerrar = `<button class="btn cl mini" data-act="pantalla-cerrar">✕ Salir</button>`;
  if (p.modo === "escribir" || p.modo === "leer") {
    const caps = capsOrden(), c = porId(caps, ui.cap) || caps[0]; if (!c) return "";
    ui.cap = c.id; const i = caps.indexOf(c), L = db.libro || {}, ses = L.sesiones || {};
    const barra = `<div class="pt-barra">${cerrar}
      <select data-act="cap-sel" aria-label="Capítulo">${caps.map((x, j) => `<option value="${x.id}" ${x.id === c.id ? "selected" : ""}>${x.orden || j + 1}. ${esc(x.titulo)}</option>`).join("")}</select>
      <div class="seg"><button class="${p.modo === "escribir" ? "on" : ""}" data-act="pantalla" data-modo="escribir">✍ Escribir</button><button class="${p.modo === "leer" ? "on" : ""}" data-act="pantalla" data-modo="leer">📖 Leer</button></div>
      <span class="chip am cont-pal">${num(palabras(c.texto))} palabras</span><span class="chip">Hoy: <b class="pal-hoy">${num(ses[hoy()] || 0)}</b></span>
      <button class="btn cl mini" data-act="sin-abrir">🔎 Sinónimos</button><span class="sp"></span><button class="btn cl mini" data-act="hoja-tam" data-id="-2" aria-label="Letra más pequeña">A−</button><button class="btn cl mini" data-act="hoja-tam" data-id="2" aria-label="Letra más grande">A+</button>
      <span class="seg temas-seg">${TEMAS_HOJA.map(([t, ic, n]) => `<button class="${t === tema ? "on" : ""}" data-act="hoja-tema" data-id="${t}" aria-label="Modo ${n}">${ic}<span class="tema-lbl"> ${n}</span></button>`).join("")}</span></div>`;
    const cab = `<header class="pt-cap"><small>Capítulo ${c.orden || i + 1}</small><h1>${esc(c.titulo)}</h1>${c.pov ? `<p class="sub">Narra: ${esc(c.pov)}</p>` : ""}</header>`;
    const cuerpo = p.modo === "escribir" ? `<textarea class="pt-texto" data-libro="${c.id}" placeholder="Érase una vez…">${esc(c.texto || "")}</textarea><p class="sub pt-pie">Se guarda solo mientras escribes.</p>`
      : `<div class="pt-lectura">${parrafos(c.texto)}</div><nav class="pt-nav">${caps[i - 1] ? `<button class="btn cl" data-act="cap-ir" data-id="${caps[i - 1].id}">‹ ${esc(caps[i - 1].titulo)}</button>` : "<span></span>"}${caps[i + 1] ? `<button class="btn" data-act="cap-ir" data-id="${caps[i + 1].id}">${esc(caps[i + 1].titulo)} ›</button>` : "<span>Fin por ahora ✨</span>"}</nav>`;
    return `<div class="pantalla tema-${tema}" style="--tam:${tam}px">${barra}<article class="pt-hoja ${p.modo}">${cab}${cuerpo}</article></div>`;
  }
  if (p.modo === "ficha") {
    const def = DEF[p.c], l = p.c === "personajes" ? [...col(p.c)].sort((a, b) => ORDEN_ROL.indexOf(a.rol) - ORDEN_ROL.indexOf(b.rol)) : col(p.c), r = porId(l, p.id); if (!r) return "";
    const i = l.indexOf(r), img = r.foto || r.imagen, ant = l[i - 1], sig = l[i + 1];
    const nav = (x, t) => x ? `<button class="btn cl mini" data-act="pantalla" data-modo="ficha" data-c="${p.c}" data-id="${x.id}" aria-label="${t}">${t === "Anterior" ? "‹" : "›"}</button>` : "";
    const textos = def.campos.filter(k => ["text", "area"].includes(k.t) && k.n !== def.tit && k.n !== "frase" && r[k.n]);
    return `<div class="pantalla tema-${tema}"><div class="pt-barra">${cerrar}<span class="sp"></span>${nav(ant, "Anterior")}<span class="chip">${i + 1} de ${l.length}</span>${nav(sig, "Siguiente")}<button class="btn am mini" data-act="pt-editar">✎ Editar</button></div>
      <article class="pt-ficha"><div class="pt-img ${img ? "" : "vacia"}">${img ? `<img src="${esc(img)}" alt="">` : p.c === "personajes" ? avatarPj(r) : `<span>${ICON_MUNDO[r.tipo] || "✨"}</span>`}</div>
      <div class="pt-datos"><small>${def.uno}</small><h1>${esc(r[def.tit])}</h1><div class="chips">${def.campos.filter(k => k.t === "sel" && r[k.n]).map(k => chip(r[k.n], "ro")).join("")}${r.edad ? chip(r.edad + " años") : ""}</div>
      ${r.frase ? `<blockquote>“${esc(r.frase)}”</blockquote>` : ""}
      ${textos.map(k => `<h3>${k.l}</h3><p>${esc(r[k.n])}</p>`).join("") || `<p class="vacio">Toca «Editar» para completar esta ficha.</p>`}</div></article></div>`;
  }
  if (p.modo === "rev") { const r = ui.rev ||= {tipo: "semana", off: 0}; return `<div class="pantalla tema-${tema === "noche" ? "noche" : "papel"}"><div class="pt-barra">${cerrar}<span class="sp"></span><button class="btn cl mini" data-act="ir" data-id="revision">Abrir en la app</button></div><article class="pt-revision revision">${revisionHTML(r.tipo, r.off)}</article></div>`; }
  if (p.modo === "mood") {
    const mb = db.moodboard || [], i = Math.max(0, Math.min(mb.length - 1, +p.id || 0)), m = mb[i]; if (!m) return "";
    return `<div class="pantalla tema-noche pt-mood"><div class="pt-barra">${cerrar}<span class="sp"></span>${i > 0 ? `<button class="btn cl mini" data-act="pantalla" data-modo="mood" data-id="${i - 1}">‹</button>` : ""}<span class="chip">${i + 1} de ${mb.length}</span>${i < mb.length - 1 ? `<button class="btn cl mini" data-act="pantalla" data-modo="mood" data-id="${i + 1}">›</button>` : ""}</div>
      <figure><img src="${esc(m.src)}" alt="">${m.nota ? `<figcaption>${esc(m.nota)}</figcaption>` : ""}</figure></div>`;
  }
  return "";
}
function crecer(t) { if (t) { t.style.height = "auto"; t.style.height = Math.max(t.scrollHeight, innerHeight * .6) + "px"; } }
function pintarPantalla() {
  let el = document.getElementById("pantalla"); if (!el) { el = document.createElement("div"); el.id = "pantalla"; el.hidden = true; document.body.append(el); }
  if (!pantalla) { if (!el.hidden) { el.hidden = true; el.innerHTML = ""; } document.body.classList.remove("en-pantalla"); return; }
  const escribiendo = document.activeElement?.classList?.contains("pt-texto");
  if (escribiendo && !pantalla.forzar && !el.hidden) return;
  pantalla.forzar = false;
  const html = pantallaHTML(); if (!html) { pantalla = null; return pintarPantalla(); }
  el.innerHTML = html; el.hidden = false; document.body.classList.add("en-pantalla");
  crecer(el.querySelector(".pt-texto"));
}
const pantallaFull = on => { try { if (on && !document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {}); else if (!on && document.fullscreenElement) document.exitFullscreen?.().catch(() => {}); } catch {} };
document.addEventListener("input", e => { if (e.target.classList?.contains("pt-texto")) crecer(e.target); });
document.addEventListener("keydown", e => { if (e.key === "Escape" && pantalla) { pantalla = null; pantallaFull(false); pintar(); } });

/* --- estantería de lecturas --- */
const COL_LOMO = ["Rosa", "Amarillo", "Marino", "Vino", "Crema"];
const lomoCol = r => { const i = COL_LOMO.indexOf(r.color); if (i >= 0) return i; let h = 0; for (const ch of String(r.titulo || "")) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h % 5; };
function seccionSagas(ls) {
  const g = {}; ls.filter(l => l.serie && l.serie !== "Libro único").forEach(l => { const k = (l.serieN || l.serie).trim(); (g[k] ||= {tipo: l.serie, ls: []}).ls.push(l); });
  const ks = Object.keys(g); if (!ks.length) return "";
  return `<section class="t s12 sagas"><h2>📚 Mis sagas y series</h2><div class="sagas-g">${ks.map(k => { const s = g[k], tot = SAGA_TOT[s.tipo] || Math.max(...s.ls.map(l => +l.serieI || 0), s.ls.length), leidos = s.ls.filter(l => l.estado === "Leído").length;
    return `<div class="saga"><b>${esc(k)}</b> <small>${s.tipo}</small><div class="barra-p"><div style="width:${pct(leidos, tot)}%"></div></div><small>${leidos} de ${tot} leídos</small>
      <ol>${[...s.ls].sort((a, b) => (+a.serieI || 99) - (+b.serieI || 99)).map(l => `<li><button class="enlace-b" data-act="reg-abrir" data-c="libros" data-id="${l.id}">${l.serieI ? l.serieI + ". " : ""}${esc(l.titulo)}</button> <span class="sub">${l.estado === "Leído" ? "✓" : l.estado === "Leyendo" ? "📖" : "·"}${l.lectura === "Relectura" ? " 🔁" : ""}</span></li>`).join("")}</ol></div>`; }).join("")}</div></section>`;
}
function lomo(r) {
  const pg = +r.paginas || 280, h = Math.round(Math.max(160, Math.min(250, 150 + pg / 6))), w = Math.round(Math.max(30, Math.min(60, 24 + pg / 18)));
  return `<button class="lomo lc${lomoCol(r)} d${(r.titulo || "").length % 3}" style="--h:${h}px;--w:${w}px" data-act="reg-abrir" data-c="libros" data-id="${r.id}" title="${esc(r.titulo)}${r.autor ? " · " + esc(r.autor) : ""}">
    ${r.lectura === "Relectura" ? `<i class="lomo-r" title="Relectura">🔁</i>` : ""}<span class="lomo-t">${esc(r.titulo)}</span>${r.serie && r.serie !== "Libro único" && r.serieI ? `<i class="lomo-n" title="${esc(sagaTxt(r))}">${r.serieI}</i>` : ""}${r.estrellas ? `<i class="lomo-e">${"★".repeat(Math.floor(r.estrellas))}${r.estrellas % 1 ? "½" : ""}</i>` : ""}</button>`;
}
function portada(r) {
  const p = r.paginas ? pct(+r.pagina || 0, +r.paginas) : 0;
  return `<button class="portada" data-act="reg-abrir" data-c="libros" data-id="${r.id}">
    ${r.portada ? `<img src="${esc(r.portada)}" alt="">` : `<div class="portada-ph lc${lomoCol(r)}"><b>${esc(r.titulo)}</b><small>${esc(r.autor || "")}</small></div>`}
    <div class="barra-p"><div style="width:${p}%"></div></div><small>${r.paginas ? `${p}% · pág. ${+r.pagina || 0} de ${r.paginas}` : "Añade las páginas para ver tu avance"}</small></button>`;
}
const estante = (titulo, libros, vacio, estado) => `<div class="estante"><h3>${titulo} <span class="chip">${libros.length}</span></h3>
  <div class="fila-libros">${libros.map(lomo).join("")}<button class="lomo nuevo" data-act="reg-nuevo" data-c="libros" data-k="estado" data-v="${estado}" aria-label="Añadir libro">+</button>${libros.length ? "" : `<span class="vacio">${vacio}</span>`}</div></div>`;
function vEstanteria() {
  const ls = col("libros"), año = hoy().slice(0, 4), meta = db.metaLectura || 12;
  const leyendo = ls.filter(l => l.estado === "Leyendo"), quiero = ls.filter(l => (l.estado || "Quiero leer") === "Quiero leer"), leidos = ls.filter(l => l.estado === "Leído").sort((a, b) => (b.fin || "").localeCompare(a.fin || ""));
  const esteAño = leidos.filter(l => (l.fin || l.creado || año).startsWith(año)).length, faltan = Math.max(0, meta - esteAño);
  const sug = quiero[new Date().getDate() % Math.max(1, quiero.length)];
  return `<section class="t s12 biblioteca"><h2>Mi estantería 📚</h2>
    <p class="animo-lectura">${faltan ? `Te faltan <b>${faltan}</b> libro${faltan > 1 ? "s" : ""} para tu meta de ${meta} en ${año}.` : `¡Cumpliste tu meta de ${meta} libros en ${año}! 🎉`}
      ${!leyendo.length && sug ? ` ¿Y si empiezas <b>«${esc(sug.titulo)}»</b>? <button class="btn ro mini" data-act="libro-empezar" data-id="${sug.id}">Empezar a leerlo</button>` : ""}</p>
    ${leyendo.length ? `<div class="estante frente"><h3>Leyendo ahora</h3><div class="fila-portadas">${leyendo.map(portada).join("")}</div></div>` : ""}
    ${estante("Quiero leer", quiero, "Añade los libros que te gustaría leer", "Quiero leer")}
    ${estante("Leídos", leidos, "Aquí irán los libros que termines", "Leído")}
  </section>${seccionSagas(ls)}`;
}

Object.assign(ACT, {
  pantalla: el => { const m = el.dataset.modo, antes = pantalla?.modo; if ((m === "escribir" || m === "leer") && el.dataset.id) ui.cap = el.dataset.id;
    pantalla = {modo: m, c: el.dataset.c || pantalla?.c, id: el.dataset.id, forzar: true};
    if (!antes && (m === "escribir" || m === "leer")) pantallaFull(true);
    pintarPantalla(); const pt = document.querySelector("#pantalla .pantalla"); if (pt && antes !== m) pt.scrollTop = 0;
    if (m === "escribir") document.querySelector(".pt-texto")?.focus({preventScroll: true}); return false; },
  "pantalla-cerrar": () => { pantalla = null; pantallaFull(false); pintar(); return false; },
  "pt-editar": () => { const {c, id} = pantalla; pantalla = null; regAbierto = {c, id}; },
  "cap-ir": el => { ui.cap = el.dataset.id; pantalla.forzar = true; pintarPantalla(); document.querySelector("#pantalla .pantalla").scrollTop = 0; return false; },
  "hoja-tam": el => { const p = hojaPref(); p.tam = Math.max(14, Math.min(30, (p.tam || 20) + +el.dataset.id)); localStorage.setItem(HOJA_K, JSON.stringify(p)); pantalla.forzar = true; pintarPantalla(); return false; },
  "hoja-tema": el => { const p = hojaPref(); p.tema = el.dataset.id; localStorage.setItem(HOJA_K, JSON.stringify(p)); if (!pantalla) return; pantalla.forzar = true; pintarPantalla(); return false; },
  "img-quitar": el => { const caja = el.closest(".campo-img"); caja.querySelector("input[type=hidden]").value = ""; caja.querySelector(".img-prev").innerHTML = `<span class="img-vacia">🖼️</span>`; el.remove(); return false; },
  "mundo-f": el => { ui.filtro.mundo = el.dataset.id; },
  "libro-empezar": el => { const r = porId(col("libros"), el.dataset.id); if (r) { r.estado = "Leyendo"; r.inicio ||= hoy(); aviso("¡A leer! 📖"); } }
});

/* =========================================================
   v6: Universidad (materias, evaluaciones, horario) y Casa (intercambio)
   ========================================================= */
const UNI_COL = {Rosa: PAL.ro, Amarillo: PAL.am, Marino: PAL.ma, Vino: PAL.vi, Lila: "#C8A2D6", Verde: "#9CCFA8"};
const ESTUDIO_DEF = {Examen: 7, Parcial: 7, Final: 14, Quiz: 3, Tarea: 2, Proyecto: 10, "Exposición": 5, Lectura: 3, Laboratorio: 3};
const DIAS_K = {dom: 0, lun: 1, mar: 2, mie: 3, mié: 3, jue: 4, vie: 5, sab: 6, sáb: 6};
const DIAS_N = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
Object.assign(DEF, {
  materias: {uno: "materia", tit: "nombre", campos: [
    F("nombre", "Materia", "text", {req: 1, full: 1}), F("profesor", "Profesor/a"), F("creditos", "Créditos", "num"),
    F("dias", "Días de clase", "text", {ph: "Lun, Mié"}), F("hora", "De", "time"), F("horaFin", "A", "time"), F("aula", "Salón / aula"),
    F("meta", "Mi meta de nota", "num"), F("color", "Color", "sel", {o: Object.keys(UNI_COL)}),
    F("homologa", "Homologa en mi universidad por…", "text", {full: 1}), F("nota", "Notas, criterios de evaluación, links", "area", {rows: 3})]},
  evals: {uno: "examen o tarea", tit: "titulo", campos: [
    F("titulo", "Qué es", "text", {req: 1, full: 1, ph: "Parcial 1, Ensayo, Proyecto final…"}), F("materia", "Materia", "sel", {o: () => [...col("materias").map(m => m.nombre), "General"]}),
    F("tipo", "Tipo", "sel", {o: Object.keys(ESTUDIO_DEF)}), F("fecha", "Fecha", "date", {req: 1}), F("hora", "Hora", "time"),
    F("peso", "Vale (% de la nota)", "num"), F("estudiar", "Empezar a prepararlo (días antes)", "num", {ph: "automático según el tipo"}),
    F("estado", "Estado", "sel", {o: ["Pendiente", "Preparando", "Entregado", "Calificado"]}), F("nota", "Nota obtenida", "num"),
    F("temas", "Temas / qué entra", "area", {rows: 3}), F("apuntes", "Notas", "area", {rows: 2})]}
});
const uniConf = () => db.uni ||= {universidad: "", ciudad: "", inicio: "", fin: "", escala: 10, minimo: 6};
const matDe = n => col("materias").find(m => m.nombre === n);
const colMat = n => UNI_COL[matDe(n)?.color] || PAL.ro;
const diasEst = e => e.estudiar !== "" && e.estudiar != null ? +e.estudiar : ESTUDIO_DEF[e.tipo] ?? 5;
const hecha = e => e.estado === "Entregado" || e.estado === "Calificado" || (e.nota !== "" && e.nota != null);
const diasClase = m => String(m.dias || "").toLowerCase().split(/[^a-záéíóúü]+/i).filter(x => x && x !== "y").map(x => DIAS_K[x.slice(0, 3)] ?? DIAS_K[x.slice(0, 3).normalize("NFD").replace(/[̀-ͯ]/g, "")]).filter(x => x != null);
const fmtNota = n => n == null || isNaN(n) ? "–" : (Math.round(n * 100) / 100).toLocaleString("es");
function notaMat(m) {
  const es = col("evals").filter(e => e.materia === m.nombre && e.nota !== "" && e.nota != null);
  const conPeso = es.filter(e => +e.peso > 0), pesoH = conPeso.reduce((s, e) => s + +e.peso, 0);
  const prom = conPeso.length ? conPeso.reduce((s, e) => s + +e.nota * +e.peso, 0) / pesoH : es.length ? es.reduce((s, e) => s + +e.nota, 0) / es.length : null;
  let necesito = null;
  if (m.meta !== "" && m.meta != null && conPeso.length && pesoH < 100) necesito = (+m.meta * 100 - conPeso.reduce((s, e) => s + +e.nota * +e.peso, 0)) / (100 - pesoH);
  return {prom, pesoH, necesito, n: es.length};
}
function estudiarHoy() {
  return col("evals").filter(e => !hecha(e) && e.fecha >= hoy() && difDias(hoy(), e.fecha) <= diasEst(e)).sort((a, b) => a.fecha.localeCompare(b.fecha));
}
const cuandoTxt = d => { const n = difDias(hoy(), d); return n === 0 ? "hoy" : n === 1 ? "mañana" : n < 0 ? `hace ${-n} días` : `en ${n} días`; };
function filaEval(e, conEstudio) {
  const n = difDias(hoy(), e.fecha), tot = diasEst(e), dia = Math.min(tot, tot - n + 1);
  return `<li class="ev-u ${hecha(e) ? "hecha" : ""}" style="--mc:${colMat(e.materia)}"><span class="chip ${n <= 1 && !hecha(e) ? "vi" : ""}">${fCorta(e.fecha)}${e.hora ? " · " + e.hora : ""}</span>
    <span class="txt"><b>${esc(e.tipo || "")}: ${esc(e.titulo)}</b><br><span class="sub">${esc(e.materia || "")} · ${cuandoTxt(e.fecha)}${e.peso ? ` · vale ${e.peso}%` : ""}${e.nota !== "" && e.nota != null ? ` · nota ${fmtNota(+e.nota)}` : ""}</span>
    ${conEstudio ? `<div class="barra-p"><div style="width:${pct(dia, tot)}%"></div></div><span class="sub">Día ${dia} de ${tot} de preparación</span>` : ""}</span>
    ${hecha(e) ? "" : `<button class="btn cl mini" data-act="eval-hecha" data-id="${e.id}" title="Marcar como entregado">✓</button>`}<button class="x" data-act="reg-abrir" data-c="evals" data-id="${e.id}" aria-label="Editar">✎</button></li>`;
}
function vUni() {
  const U = uniConf(), ms = col("materias"), es = col("evals"), est = estudiarHoy();
  const prox = es.filter(e => !hecha(e) && e.fecha >= hoy()).sort((a, b) => (a.fecha + (a.hora || "")).localeCompare(b.fecha + (b.hora || ""))).slice(0, 12);
  const notas = ms.map(m => ({m, ...notaMat(m)})), conNota = notas.filter(x => x.prom != null);
  const cred = conNota.reduce((s, x) => s + (+x.m.creditos || 1), 0), general = conNota.length ? conNota.reduce((s, x) => s + x.prom * (+x.m.creditos || 1), 0) / cred : null;
  const semana = U.inicio && hoy() >= U.inicio ? Math.floor(difDias(U.inicio, hoy()) / 7) + 1 : null, faltaIni = U.inicio && hoy() < U.inicio ? difDias(hoy(), U.inicio) : null;
  const horario = [1, 2, 3, 4, 5, 6].map(d => ({d, cl: ms.filter(m => diasClase(m).includes(d)).sort((a, b) => (a.hora || "99").localeCompare(b.hora || "99"))})).filter((x, i) => i < 5 || x.cl.length);
  return `
  <section class="hero hero-uni"><div>
    <h2>${esc(U.universidad || "Mi intercambio académico")} 🎓</h2><p>${esc(U.ciudad || "Configura tu universidad abajo")}${semana ? ` · Semana ${semana} del semestre` : faltaIni != null ? ` · Empiezas en ${faltaIni} días` : ""}</p>
    <div class="fila-btn" style="margin-top:14px">${btnNuevo("evals", "+ Examen o tarea", "am")}${btnNuevo("materias", "+ Materia", "ro")}</div></div>
    <div class="stats">
      <div class="stat"><span class="num">${fmtNota(general)}</span><small>promedio general (de ${U.escala})</small></div>
      <div class="stat"><span class="num">${ms.length}</span><small>materias</small></div>
      <div class="stat"><span class="num">${est.length}</span><small>para preparar hoy</small></div>
      <div class="stat"><span class="num">${prox.filter(e => difDias(hoy(), e.fecha) <= 7).length}</span><small>entregas esta semana</small></div>
    </div></section>
  <section class="t s6 am"><h2>📚 Hoy toca estudiar</h2>
    ${est.length ? `<ul class="lista">${est.map(e => filaEval(e, true)).join("")}</ul>` : `<p class="vacio">Nada que preparar hoy. Cuando agregues un examen o tarea, te aviso desde los días que elijas antes.</p>`}</section>
  <section class="t s6"><h2>Próximas fechas</h2>
    ${prox.length ? `<ul class="lista">${prox.map(e => filaEval(e)).join("")}</ul>` : `<p class="vacio">Sin exámenes ni tareas próximas.</p>`}</section>
  <section class="t s12"><h2>Mis materias ${btnNuevo("materias", "+ Materia", "mini")}</h2>
    ${ms.length ? `<div class="materias">${notas.map(({m, prom, necesito, pesoH}) => { const meta = +m.meta || null, ok = prom != null && meta && prom >= meta;
      return `<div class="materia" style="--mc:${UNI_COL[m.color] || PAL.ro}"><button class="materia-cab" data-act="reg-abrir" data-c="materias" data-id="${m.id}"><b>${esc(m.nombre)}</b><small>${esc([m.profesor, m.dias && (m.dias + (m.hora ? " " + m.hora + (m.horaFin ? "–" + m.horaFin : "") : "")), m.aula].filter(Boolean).join(" · "))}</small></button>
        <div class="materia-nota"><span class="num">${fmtNota(prom)}</span><small>${meta ? `meta ${fmtNota(meta)}` : "sin meta"}${pesoH ? ` · ${pesoH}% evaluado` : ""}</small></div>
        ${meta ? `<div class="barra-p"><div style="width:${Math.min(100, pct(prom || 0, meta))}%"></div></div>` : ""}
        <p class="sub">${prom == null ? "Aún sin notas." : ok ? "✓ Vas cumpliendo tu meta" : necesito != null ? (necesito > U.escala ? "La meta ya no es alcanzable: ajústala" : `Necesitas ${fmtNota(necesito)} en lo que falta para tu meta`) : ""}${prom != null && prom < U.minimo ? " · ⚠️ por debajo del mínimo" : ""}</p>
        <button class="btn cl mini" data-act="reg-nuevo" data-c="evals" data-k="materia" data-v="${esc(m.nombre)}">+ Examen o tarea</button></div>`; }).join("")}</div>`
      : `<p class="vacio">Añade las materias que vas a ver en el intercambio, con su horario y la nota que quieres sacar.</p>`}</section>
  <section class="t s6"><h2>Horario semanal</h2>
    <div class="horario">${horario.map(({d, cl}) => `<div class="h-dia ${new Date().getDay() === d ? "hoy" : ""}"><b>${DIAS_N[d]}</b>${cl.map(m => `<span class="h-clase" style="--mc:${UNI_COL[m.color] || PAL.ro};color:${["Marino", "Vino"].includes(m.color) ? PAL.cr : PAL.ma}"><small>${m.hora || ""}${m.horaFin ? "–" + m.horaFin : ""}</small>${esc(m.nombre)}${m.aula ? `<small>${esc(m.aula)}</small>` : ""}</span>`).join("") || `<span class="sub">—</span>`}</div>`).join("")}</div>
    <p class="sub" style="margin-top:8px">Escribe los días en cada materia, por ejemplo «Lun, Mié». Las clases, exámenes y tareas también salen en tu Agenda.</p></section>
  <section class="t s6 vi"><h2>Ajustes del semestre</h2>
    <form class="f fg" data-form="uni-conf">
      <label class="campo full">Universidad<input name="universidad" value="${esc(U.universidad)}" placeholder="Ej: BUAP"></label>
      <label class="campo full">Ciudad<input name="ciudad" value="${esc(U.ciudad)}" placeholder="Puebla, México"></label>
      <label class="campo">Inicio de clases<input type="date" name="inicio" value="${U.inicio}"></label><label class="campo">Fin del semestre<input type="date" name="fin" value="${U.fin}"></label>
      <label class="campo">Escala de notas<select name="escala">${[5, 10, 100].map(n => `<option value="${n}" ${+U.escala === n ? "selected" : ""}>0 a ${n}</option>`).join("")}</select></label>
      <label class="campo">Nota mínima para aprobar<input type="number" step="any" name="minimo" value="${U.minimo}"></label>
      <div class="fila-btn full"><button class="btn am">Guardar</button></div></form></section>
  <section class="t s12"><h2>Mis notas</h2>
    ${es.some(e => e.nota !== "" && e.nota != null) ? `<div class="scroll"><table class="tabla"><tr><th>Fecha</th><th>Materia</th><th>Evaluación</th><th class="n">Vale</th><th class="n">Nota</th></tr>
      ${es.filter(e => e.nota !== "" && e.nota != null).sort((a, b) => b.fecha.localeCompare(a.fecha)).map(e => `<tr><td>${fCorta(e.fecha)}</td><td>${esc(e.materia)}</td><td>${esc(e.titulo)}</td><td class="n">${e.peso ? e.peso + "%" : "–"}</td><td class="n"><b class="${+e.nota < +uniConf().minimo ? "nota-baja" : ""}">${fmtNota(+e.nota)}</b></td></tr>`).join("")}</table></div>`
      : `<p class="vacio">Cuando registres la nota de un examen o tarea, aparecerá aquí y se calculará tu promedio.</p>`}</section>`;
}
function eventosUni() {
  const ev = [], U = uniConf(), claro = bg => [PAL.am, PAL.ro, "#C8A2D6", "#9CCFA8"].includes(bg) ? PAL.ma : PAL.cr;
  col("evals").forEach(e => { if (!e.fecha) return; const bg = colMat(e.materia), ini = e.hora ? new Date(`${e.fecha}T${e.hora}`) : fecha(e.fecha), fin = new Date(ini);
    if (e.hora) fin.setHours(fin.getHours() + 1); else fin.setDate(fin.getDate() + 1);
    ev.push({id: `x|evals|${e.id}|fecha`, title: `📝 ${e.tipo ? e.tipo + ": " : ""}${e.titulo}`, start: ini, end: fin, allDay: !e.hora, backgroundColor: bg, textColor: claro(bg)});
    if (!hecha(e)) { const d = masDias(e.fecha, -diasEst(e)), f2 = fecha(d); f2.setDate(f2.getDate() + 1);
      ev.push({id: `x|evals|${e.id}|estudio`, title: `📚 Empieza a preparar: ${e.titulo}`, start: fecha(d), end: f2, allDay: true, backgroundColor: PAL.cr, textColor: PAL.ma}); } });
  if (U.inicio && U.fin && U.fin >= U.inicio && difDias(U.inicio, U.fin) < 400) col("materias").forEach(m => {
    const ds = diasClase(m); if (!ds.length || !m.hora) return; const bg = UNI_COL[m.color] || PAL.ro;
    for (let d = U.inicio; d <= U.fin; d = masDias(d, 1)) if (ds.includes(fecha(d).getDay())) {
      const ini = new Date(`${d}T${m.hora}`), fin = m.horaFin && m.horaFin > m.hora ? new Date(`${d}T${m.horaFin}`) : new Date(ini.getTime() + 36e5 * 1.5);
      ev.push({id: `x|materias|${m.id}|${d}`, title: `🎓 ${m.nombre}${m.aula ? " · " + m.aula : ""}`, start: ini, end: fin, allDay: false, backgroundColor: bg, textColor: claro(bg)}); }
  });
  return ev;
}
function uniInicio() {
  const est = estudiarHoy(); if (!est.length) return "";
  return `<section class="t s12 am"><h2>🎓 Para preparar <button class="btn mini" data-act="ir" data-id="uni">Universidad</button></h2><ul class="lista">${est.slice(0, 4).map(e => filaEval(e, true)).join("")}</ul></section>`;
}

/* --- Casa: todo lo que necesito para el intercambio --- */
const CASA_CATS = [
  ["Documentos", "📄", 1, "Pasaporte vigente|Visa o permiso de estudiante (si aplica)|Carta de aceptación de la universidad|Seguro médico internacional|Copias impresas y digitales de mis documentos|Fotos tipo pasaporte|Certificado de notas|Tiquetes de avión|Comprobante de alojamiento|Documento de identidad|Contactos de emergencia y del consulado"],
  ["Universidad y trámites", "🎓", 1, "Inscripción de materias (learning agreement)|Homologación de materias firmada|Cita con la oficina de intercambio|Credencial de estudiante|Correo y plataforma de la universidad|Cuenta de biblioteca"],
  ["Dinero", "💳", 1, "Tarjeta débito internacional|Tarjeta de crédito de respaldo|Avisar al banco del viaje|Efectivo en pesos mexicanos para llegar|App para enviar y recibir dinero|Presupuesto mensual definido"],
  ["Salud", "🩺", 0, "Botiquín básico|Medicamentos personales (con fórmula)|Copia de la fórmula médica|Vacunas al día|Gafas o lentes de repuesto|Protector solar|Repelente|Toallas, tampones o copa menstrual"],
  ["Tecnología", "💻", 0, "Portátil y cargador|Celular y cargador|Adaptador de enchufe|Power bank|Audífonos|Respaldo en la nube o disco duro|SIM o eSIM mexicana|Trípode y luz para contenido|Micrófono"],
  ["Ropa", "👕", 0, "Chaqueta abrigada (mañanas frías)|Sacos o suéteres|Jeans y pantalones|Camisetas y blusas|Ropa interior y medias|Pijama|Ropa deportiva|Tenis cómodos|Zapatos casuales|Sandalias|Impermeable o sombrilla|Outfit formal|Vestido de baño"],
  ["Aseo personal", "🧴", 0, "Shampoo y acondicionador|Jabón|Cepillo y crema dental|Desodorante|Maquillaje|Skincare|Secador o plancha de pelo|Cortaúñas y pinzas|Toalla de baño|Toalla de manos"],
  ["Habitación", "🛏️", 0, "Sábanas|Almohada|Cobija o edredón|Ganchos para ropa|Lámpara de escritorio|Organizadores|Extensión eléctrica|Candado|Algo que me haga sentir en casa"],
  ["Cocina", "🍳", 0, "Plato, vaso y cubiertos|Olla y sartén|Taza para café|Recipientes para llevar comida|Termo de agua|Despensa básica"],
  ["Limpieza y lavado", "🧽", 0, "Detergente|Bolsa para ropa sucia|Productos de limpieza|Esponjas y trapos|Papel higiénico"],
  ["Estudio", "✏️", 0, "Cuadernos|Agenda o planner|Bolígrafos y resaltadores|Mochila|Carpeta para documentos"],
  ["Viaje y maleta", "🧳", 0, "Maleta grande|Equipaje de mano|Candado para maleta|Bolsas de vacío|Etiquetas para la maleta|Pesa de maleta|Almohada de viaje|Kit de primera noche en el equipaje de mano"],
  ["Al llegar", "🏁", 1, "Registrarme en la universidad|Activar la SIM local|Comprar despensa|Conocer la ruta a la universidad|Registrarme en el consulado|Compartir mi dirección con mi familia"]
];
const COMPRAR_ALLA = ["Cocina", "Limpieza y lavado"];
const casaConf = () => { const c = db.casaX ||= {destino: "Puebla, México", viaje: "", items: []}; if (!c.plantilla) { c.plantilla = true;
  CASA_CATS.forEach(([cat, , , its], ci) => its.split("|").forEach((t, ti) => c.items.push({id: `p${ci}-${ti}`, cat, t, est: 0, donde: COMPRAR_ALLA.includes(cat) ? "alla" : "llevo", cant: "", precio: ""}))); } return c; };
function dedupCasa() {
  const c = db.casaX; if (!c?.items) return false; const vistos = new Map(), peso = it => (+it.est || 0) * 10 + (it.cant ? 1 : 0) + (it.precio ? 1 : 0) + (it.nota ? 1 : 0);
  c.items.forEach(it => { const k = it.cat + "|" + it.t, o = vistos.get(k); if (!o || peso(it) > peso(o)) vistos.set(k, it); });
  if (vistos.size === c.items.length) return false; c.items = c.items.filter(it => vistos.get(it.cat + "|" + it.t) === it); return true;
}
function dedupOrgs() {
  const os = db.c?.volorgs; if (!os) return false; const v = new Map(); os.forEach(o => { if (!v.has(o.nombre) || (o.rol && !v.get(o.nombre).rol)) v.set(o.nombre, o); });
  if (v.size === os.length) return false; db.c.volorgs = os.filter(o => v.get(o.nombre) === o); return true;
}
const esTramite = cat => CASA_CATS.find(x => x[0] === cat)?.[2] === 1;
const EST_OBJ = ["Falta", "Lo tengo", "En la maleta"], EST_TRA = ["Pendiente", "Listo"];
const listo = it => esTramite(it.cat) ? it.est >= 1 : it.est >= 1;
function filaCasa(it) {
  const tr = esTramite(it.cat), labs = tr ? EST_TRA : EST_OBJ, abierta = ui.casaEd === it.id;
  return `<li class="ci e${Math.min(it.est, labs.length - 1)} ${tr ? "tr" : ""}"><button class="ci-est" data-act="casa-est" data-id="${it.id}">${["○", "✓", "🧳"][it.est] || "○"} ${labs[it.est] || labs[0]}</button>
    <button class="ci-t" data-act="casa-ed" data-id="${it.id}">${esc(it.t)}${it.cant ? ` <small>×${esc(it.cant)}</small>` : ""}${it.precio ? ` <small>· ${dinero(+it.precio * (+it.cant || 1))}</small>` : ""}</button>
    ${tr ? "" : `<button class="chip ${it.donde === "alla" ? "am" : ""}" data-act="casa-donde" data-id="${it.id}" title="¿Lo llevo o lo compro allá?">${it.donde === "alla" ? "🛒 Allá" : "✈ Llevo"}</button>`}
    ${abierta ? `<div class="ci-ed"><label>Cantidad<input type="number" min="0" data-casa="${it.id}" data-k="cant" value="${esc(it.cant)}"></label><label>Precio aprox.<input type="number" min="0" data-casa="${it.id}" data-k="precio" value="${esc(it.precio)}"></label><label class="full">Nota<input data-casa="${it.id}" data-k="nota" value="${esc(it.nota || "")}"></label><button class="btn peligro mini" data-act="casa-borrar" data-id="${it.id}">Quitar</button></div>` : it.nota ? `<small class="ci-nota">${esc(it.nota)}</small>` : ""}</li>`;
}
function vIntercambio() {
  const C = casaConf(), f = ui.casaF || "Todo", its = C.items;
  const filtra = it => f === "Todo" || (f === "Falta" && !listo(it)) || (f === "Comprar allá" && it.donde === "alla" && !esTramite(it.cat) && !listo(it)) || (f === "En la maleta" && it.est === 2);
  const hechos = its.filter(listo).length, total = its.length, faltan = total - hechos;
  const pres = its.filter(it => !listo(it)).reduce((s, it) => s + (+it.precio || 0) * (+it.cant || 1), 0), dias = C.viaje && C.viaje >= hoy() ? difDias(hoy(), C.viaje) : null;
  const cats = [...new Set([...CASA_CATS.map(x => x[0]), ...its.map(x => x.cat)])];
  return `
  <section class="hero hero-casa"><div>
    <h2>Todo para mi intercambio ✈️</h2><p>${esc(C.destino)}${dias != null ? ` · faltan <b>${dias}</b> días para viajar` : ""}</p>
    <form class="f" data-form="casa-conf" style="margin-top:12px"><input name="destino" value="${esc(C.destino)}" aria-label="Destino" placeholder="Destino"><input type="date" name="viaje" value="${C.viaje}" aria-label="Fecha del viaje"><button class="btn am">Guardar</button></form></div>
    <div class="ciclo-dia"><div class="anillo" style="--p:${pct(hechos, total)}"><span>${pct(hechos, total)}%<small>listo</small></span></div>
      <div class="stats" style="flex:1"><div class="stat"><span class="num">${faltan}</span><small>cosas por conseguir</small></div><div class="stat"><span class="num">${its.filter(i => i.est === 2).length}</span><small>en la maleta</small></div>
      <div class="stat"><span class="num">${its.filter(i => i.donde === "alla" && !esTramite(i.cat) && !listo(i)).length}</span><small>para comprar allá</small></div><div class="stat"><span class="num">${pres ? dinero(pres) : "–"}</span><small>presupuesto pendiente</small></div></div></div></section>
  <div class="chips filtro-casa">${["Todo", "Falta", "Comprar allá", "En la maleta"].map(x => `<button class="chip ${x === f ? "vi" : ""}" data-act="casa-f" data-id="${x}">${x}</button>`).join("")}<span class="sub">Toca el estado para cambiarlo y el nombre para añadir cantidad, precio o nota.</span></div>
  <div class="casa-cats">${cats.map(cat => { const de = its.filter(i => i.cat === cat), vis = de.filter(filtra), ok = de.filter(listo).length, ic = CASA_CATS.find(x => x[0] === cat)?.[1] || "📦";
    if (f !== "Todo" && !vis.length) return "";
    return `<section class="t casa-cat ${de.length && ok === de.length ? "completa" : ""}"><h2><span>${ic} ${esc(cat)}</span><span class="chip">${ok}/${de.length}</span></h2>
      <div class="barra-p"><div style="width:${pct(ok, de.length)}%"></div></div>
      <ul class="ci-lista">${vis.map(filaCasa).join("")}</ul>
      <form class="f ci-add" data-form="casa-add" data-cat="${esc(cat)}"><input name="t" placeholder="Añadir a ${esc(cat.toLowerCase())}…" required autocomplete="off"><button class="btn mini">+</button></form></section>`; }).join("")}</div>
  <form class="f" data-form="casa-cat" style="grid-column:1/-1"><input name="cat" placeholder="Crear otra categoría (ej: Regalos para llevar)" required><button class="btn ro">+ Categoría</button></form>`;
}
const vCasaAnt = vCasa;
function vCasa2() {
  const S = ["Lo que necesito", "Mi hogar"], s = subDe("casa", S);
  return subtabs("casa", S) + (s === "Mi hogar" ? vCasaAnt() : vIntercambio());
}

Object.assign(ACT, {
  "eval-hecha": el => { const e = porId(col("evals"), el.dataset.id); if (e) { e.estado = "Entregado"; fiesta(50); } },
  "casa-est": el => { const it = porId(casaConf().items, el.dataset.id); if (it) { const n = esTramite(it.cat) ? 2 : 3; it.est = ((+it.est || 0) + 1) % n; if (it.est === n - 1 && casaConf().items.every(listo)) fiesta(); } },
  "casa-donde": el => { const it = porId(casaConf().items, el.dataset.id); if (it) it.donde = it.donde === "alla" ? "llevo" : "alla"; },
  "casa-ed": el => { ui.casaEd = ui.casaEd === el.dataset.id ? null : el.dataset.id; },
  "casa-borrar": el => { const C = casaConf(); C.items = C.items.filter(i => i.id !== el.dataset.id); ui.casaEd = null; },
  "casa-f": el => { ui.casaF = el.dataset.id; }
});
Object.assign(FORM, {
  "uni-conf": d => { Object.assign(uniConf(), {universidad: d.universidad.trim(), ciudad: d.ciudad.trim(), inicio: d.inicio, fin: d.fin, escala: +d.escala || 10, minimo: d.minimo === "" ? 6 : +d.minimo}); aviso("Guardado"); },
  "casa-conf": d => { const C = casaConf(); C.destino = d.destino.trim(); C.viaje = d.viaje; aviso("Guardado"); },
  "casa-add": (d, f) => { if (d.t.trim()) casaConf().items.push({id: uid(), cat: f.dataset.cat, t: d.t.trim(), est: 0, donde: COMPRAR_ALLA.includes(f.dataset.cat) ? "alla" : "llevo", cant: "", precio: ""}); },
  "casa-cat": d => { const cat = d.cat.trim(); if (cat) { casaConf().items.push({id: uid(), cat, t: "Primera cosa", est: 0, donde: "llevo", cant: "", precio: ""}); ui.casaF = "Todo"; } }
});
document.addEventListener("input", e => { const t = e.target; if (!t.dataset.casa) return; const it = porId(casaConf().items, t.dataset.casa); if (it) { it[t.dataset.k] = t.value; guardarLuego(); } });
document.addEventListener("change", e => { if (e.target.dataset.casa && actual === "casa") { const y = scrollY; pintar(); scrollTo(0, y); } });

Object.assign(VISTAS, {uni: vUni, casa: vCasa2});

/* =========================================================
   v7: monedas, sinónimos, revisiones
   ========================================================= */
const MONEDAS = [["COP", "🇨🇴"], ["USD", "🇺🇸"], ["EUR", "🇪🇺"], ["MXN", "🇲🇽"]];
const TASAS_DEF = {USD: 1, COP: 3528.28, MXN: 19.77, EUR: 0.924};
const TASAS_K = "hub:tasas";
const monBase = () => db.ajustes.moneda || "COP";
const monOpc = () => [monBase(), ...MONEDAS.map(m => m[0]).filter(m => m !== monBase())];
function tasas() { try { const t = JSON.parse(localStorage.getItem(TASAS_K) || "null"); if (t?.rates) return t; } catch {} return {rates: TASAS_DEF, fecha: null}; }
const conv = (n, de, a = monBase()) => { const r = tasas().rates; de ||= monBase(); if (de === a) return +n || 0; return (+n || 0) / (r[de] || TASAS_DEF[de] || 1) * (r[a] || TASAS_DEF[a] || 1); };
const mBase = x => conv(x.m, x.mon);
const tBase = c => conv(+c.tarifa || 0, c.moneda);
const iBase = v => conv(+v.importe || 0, v.moneda);
async function actualizarTasas(forzar) {
  const t = tasas(); if (!forzar && t.fecha && Date.now() - t.leido < 12 * 36e5) return;
  try {
    const r = await fetch("https://open.er-api.com/v6/latest/USD").then(r => r.json());
    if (r.result !== "success") throw 0;
    const rates = {}; MONEDAS.forEach(([m]) => rates[m] = r.rates[m]);
    localStorage.setItem(TASAS_K, JSON.stringify({rates, fecha: r.time_last_update_utc, leido: Date.now()}));
    if (actual === "finanzas") pintar(); if (forzar) aviso("Tasas actualizadas ✓");
  } catch { if (forzar) aviso("Sin conexión: uso las últimas tasas guardadas"); }
}
function monedasPanel(mm) {
  const t = tasas(), base = monBase(), ing = sumar(mm, "ingreso"), gas = sumar(mm, "gasto");
  const usadas = [...new Set(mm.map(x => x.mon || base))];
  const porMon = usadas.map(m => { const xs = mm.filter(x => (x.mon || base) === m), i = xs.filter(x => x.tipo === "ingreso").reduce((s, x) => s + x.m, 0), g = xs.filter(x => x.tipo === "gasto").reduce((s, x) => s + x.m, 0); return {m, i, g}; });
  return `<section class="t s12 monedas"><h2>💱 Mis monedas <span class="sub">Moneda principal: <b>${base}</b></span></h2>
    <div class="mon-grid">${MONEDAS.map(([m, f]) => `<div class="mon ${m === base ? "base" : ""}"><span class="band">${f}</span><b>${m}</b><span class="num">${dinero(conv(ing - gas, base, m), m)}</span><small>balance del mes</small>
      ${m === base ? `<small class="tasa">moneda principal</small>` : `<small class="tasa">1 ${m} = ${dinero(conv(1, m, base), base)}</small><button class="btn cl mini" data-act="mon-base" data-id="${m}">Hacer principal</button>`}</div>`).join("")}</div>
    ${porMon.length > 1 || (porMon[0] && porMon[0].m !== base) ? `<h3>Lo que se movió en cada moneda</h3><div class="scroll"><table class="tabla"><tr><th>Moneda</th><th class="n">Entró</th><th class="n">Salió</th><th class="n">Neto</th></tr>${porMon.map(({m, i, g}) => `<tr><td>${MONEDAS.find(x => x[0] === m)?.[1] || ""} ${m}</td><td class="n">${dinero(i, m)}</td><td class="n">${dinero(g, m)}</td><td class="n"><b>${dinero(i - g, m)}</b></td></tr>`).join("")}</table></div>` : ""}
    <p class="sub" style="margin-top:8px">Todo se suma convertido a ${base}. Tasas ${t.fecha ? "del " + new Date(t.fecha).toLocaleDateString("es", {day: "numeric", month: "short"}) : "aproximadas"} · <button class="enlace" data-act="tasas">actualizar</button></p></section>`;
}

/* --- sinónimos (tesauro incluido, funciona sin internet) --- */
let TES = null, TES_REV = null, tesCargando = null, ultTexto = null;
function cargarTes() {
  if (TES) return Promise.resolve();
  return tesCargando ||= fetch("lib/sinonimos.txt").then(r => r.text()).then(txt => {
    TES = new Map(); TES_REV = new Map();
    txt.split("\n").forEach(l => { const [w, ...s] = l.split("|"); if (!w) return; TES.set(w, s); s.slice(0, 12).forEach(x => { const k = x.toLowerCase(); if (!TES_REV.has(k)) TES_REV.set(k, []); const a = TES_REV.get(k); if (a.length < 20) a.push(w); }); });
  });
}
const sinAcento = s => s.normalize("NFD").replace(/[̀-ͯ]/g, "");
function formas(w) {
  const f = [w], add = x => x && !f.includes(x) && f.push(x);
  if (w.endsWith("mente")) { const b = w.slice(0, -5); add(b); add(b.replace(/a$/, "o")); }
  if (w.endsWith("es")) add(w.slice(0, -2)); if (w.endsWith("s")) add(w.slice(0, -1));
  const s1 = f[f.length - 1]; add(s1.replace(/a$/, "o")); add(w.replace(/as$/, "o")); add(w.replace(/os$/, "o"));
  [["ando", "ar"], ["iendo", "er"], ["iendo", "ir"], ["ado", "ar"], ["ada", "ar"], ["ido", "er"], ["ido", "ir"], ["aba", "ar"], ["aban", "ar"], ["ó", "ar"], ["ió", "er"], ["ió", "ir"], ["an", "ar"], ["en", "er"], ["o", "ar"], ["a", "ar"], ["e", "er"], ["ía", "er"], ["ían", "er"], ["aron", "ar"], ["ieron", "er"]]
    .forEach(([a, b]) => { if (w.endsWith(a) && w.length > a.length + 2) add(w.slice(0, -a.length) + b); });
  return f;
}
function buscarSin(q) {
  const w = q.trim().toLowerCase(); if (!w || !TES) return {w, grupos: []};
  for (const fm of formas(w)) {
    const s = TES.get(fm) || TES.get(sinAcento(fm)) || [...TES.keys()].find(k => sinAcento(k) === sinAcento(fm)) && TES.get([...TES.keys()].find(k => sinAcento(k) === sinAcento(fm)));
    if (s?.length) return {w: fm, grupos: s, rel: TES_REV.get(fm) || []};
  }
  const rel = TES_REV.get(w) || formas(w).map(x => TES_REV.get(x)).find(Boolean);
  return rel ? {w, grupos: [], rel} : {w, grupos: []};
}
const capitaliza = (orig, nuevo) => orig && orig[0] === orig[0].toUpperCase() && orig[0] !== orig[0].toLowerCase() ? nuevo[0].toUpperCase() + nuevo.slice(1) : nuevo;
function palabraSel(t) {
  if (!t) return ""; let a = t.selectionStart, b = t.selectionEnd; const v = t.value;
  while (a > 0 && /[\p{L}]/u.test(v[a - 1])) a--; while (b < v.length && /[\p{L}]/u.test(v[b])) b++;
  while (a < b && !/[\p{L}]/u.test(v[a])) a++; while (b > a && !/[\p{L}]/u.test(v[b - 1])) b--;
  t._rango = [a, b]; return v.slice(a, b).trim();
}
function panelSin(q) {
  let el = document.getElementById("sinon"); if (!el) { el = document.createElement("div"); el.id = "sinon"; document.body.append(el); }
  el.hidden = false;
  el.innerHTML = `<div class="sin-cab"><b>🔎 Sinónimos</b><button class="x" data-act="sin-cerrar" aria-label="Cerrar">✕</button></div>
    <form data-form-sin><input id="sin-q" value="${esc(q || "")}" placeholder="Escribe o selecciona una palabra" autocomplete="off" autocapitalize="off"></form>
    <div id="sin-res"><p class="sub">${TES ? "Escribe una palabra." : "Cargando diccionario…"}</p></div>`;
  cargarTes().then(() => resSin(document.getElementById("sin-q")?.value || "")).catch(() => { document.getElementById("sin-res").innerHTML = `<p class="sub">No pude cargar el diccionario.</p>`; });
  if (!q) document.getElementById("sin-q").focus();
}
function resSin(q) {
  const box = document.getElementById("sin-res"); if (!box) return;
  if (!q.trim()) { box.innerHTML = `<p class="sub">Selecciona una palabra en tu texto y toca «Sinónimos», o escríbela aquí.</p>`; return; }
  const r = buscarSin(q), puede = ultTexto && document.body.contains(ultTexto) && ultTexto._rango;
  const chips = xs => xs.map(s => `<button class="chip" data-act="sin-usar" data-id="${esc(s)}">${esc(s)}</button>`).join("");
  box.innerHTML = (r.grupos.length ? `<p class="sub">${r.w !== q.trim().toLowerCase() ? `Para «${esc(r.w)}»: ` : ""}${puede ? "toca uno para reemplazar la palabra en tu texto" : "toca uno para copiarlo"}</p><div class="chips">${chips(r.grupos)}</div>` : `<p class="sub">No encontré sinónimos de «${esc(q)}».</p>`)
    + (r.rel?.length ? `<p class="sub" style="margin-top:8px">Palabras relacionadas:</p><div class="chips">${chips(r.rel)}</div>` : "")
    + `<a class="enlace" href="https://dle.rae.es/${encodeURIComponent(q.trim())}" target="_blank" rel="noopener">Ver en el diccionario de la RAE ↗</a>`;
}
document.addEventListener("focusin", e => { if (e.target.dataset?.libro) ultTexto = e.target; });
document.addEventListener("input", e => { if (e.target.id === "sin-q") { clearTimeout(resSin.t); resSin.t = setTimeout(() => resSin(e.target.value), 150); } });
document.addEventListener("submit", e => { if (e.target.matches("[data-form-sin]")) { e.preventDefault(); resSin(document.getElementById("sin-q").value); } }, true);
document.addEventListener("keydown", e => { if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "s" && e.target.dataset?.libro) { e.preventDefault(); ultTexto = e.target; panelSin(palabraSel(e.target)); } });

/* --- revisiones semanal, mensual y anual --- */
const nombreYo = () => (db.ajustes.nombre || "Saray").split(" ")[0];
function rangoRev(tipo, off = 0) {
  const h = hoy();
  if (tipo === "semana") { const l = masDias(lunes(h), off * 7); return [l, masDias(l, 6), `Semana del ${fCorta(l)} al ${fCorta(masDias(l, 6))}`]; }
  if (tipo === "mes") { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + off); const ini = iso(d), fin = iso(new Date(d.getFullYear(), d.getMonth() + 1, 0)); return [ini, fin, d.toLocaleDateString("es", {month: "long", year: "numeric"})]; }
  const y = new Date().getFullYear() + off; return [`${y}-01-01`, `${y}-12-31`, `Año ${y}`];
}
const enR = (d, a, b) => d && d >= a && d <= b;
function revision(tipo, off = 0) {
  const [a, b, titulo] = rangoRev(tipo, off), finR = b < hoy() ? b : hoy(), dias = difDias(a, finR) + 1, yo = nombreYo();
  const bien = [], falta = [], act = [], cifras = [];
  // hábitos
  const sem = Math.max(1, dias / 7);
  const hs = db.habitos.map(h => { let n = 0; for (let d = a; d <= finR; d = masDias(d, 1)) if (h.dias[d]) n++; const meta = Math.round(metaH(h) * sem); return {h, n, meta}; });
  if (hs.length) {
    const ok = hs.filter(x => x.n >= x.meta), tot = hs.reduce((s, x) => s + x.n, 0), totMeta = hs.reduce((s, x) => s + x.meta, 0);
    cifras.push([pct(tot, totMeta) + "%", "de tus hábitos"]);
    if (ok.length) bien.push(`✅ Cumpliste ${ok.length === hs.length ? "todos tus hábitos" : `${ok.length} de ${hs.length} hábitos`}: ${ok.map(x => esc(x.h.t)).join(", ")}.`);
    hs.filter(x => x.n < x.meta).forEach(x => falta.push(`🔁 ${esc(x.h.t)}: ${x.n} de ${x.meta} días${x.n === 0 ? ", no lo hiciste ninguna vez" : ""}.`));
  } else act.push("✔ Crea tus hábitos para que pueda medir tu constancia.");
  // gratitud
  let g = 0; for (let d = a; d <= finR; d = masDias(d, 1)) if (tieneGratitud(db.diario[d])) g++;
  if (g) bien.push(`🙏 Escribiste tu agradecimiento ${g} de ${dias} días.`); else falta.push("🙏 No escribiste tu agradecimiento en este periodo.");
  // prioridades y metas
  if (tipo === "semana" && off === 0 && db.prioridades.length) { const p = db.prioridades.filter(x => x.hecha).length; (p === db.prioridades.length ? bien : falta).push(`🎯 Prioridades de la semana: ${p} de ${db.prioridades.length} hechas.`); }
  const hitos = db.metas.flatMap(m => m.hitos.map(h => ({h, m}))), hitosR = hitos.filter(x => enR(x.h.f, a, b));
  hitosR.filter(x => x.h.hecha).forEach(x => bien.push(`🏁 Lograste el hito «${esc(x.h.t)}» (${esc(x.m.t)}).`));
  hitosR.filter(x => !x.h.hecha && x.h.f < hoy()).forEach(x => falta.push(`⏰ El hito «${esc(x.h.t)}» de ${esc(x.m.t)} venció el ${fCorta(x.h.f)}.`));
  const metasQuietas = db.metas.filter(m => progMeta(m) === 0 && (m.acciones.length + m.hitos.length));
  if (metasQuietas.length && tipo !== "semana") act.push(`🎯 Actualiza el avance de: ${metasQuietas.slice(0, 3).map(m => esc(m.t)).join(", ")}.`);
  if (db.metas.length) cifras.push([Math.round(db.metas.reduce((s, m) => s + progMeta(m), 0) / db.metas.length) + "%", "avance de tus metas"]);
  // finanzas
  const mv = db.movs.filter(x => enR(x.d, a, b)), ing = sumar(mv, "ingreso"), gas = sumar(mv, "gasto");
  if (mv.length) { cifras.push([dinero(ing - gas), "balance"]); (ing >= gas ? bien : falta).push(`💶 Entraron ${dinero(ing)} y salieron ${dinero(gas)}: ${ing >= gas ? `ahorraste ${dinero(ing - gas)}` : `gastaste ${dinero(gas - ing)} más de lo que entró`}.`);
    if (tipo === "mes") { const por = {}; mv.filter(x => x.tipo === "gasto").forEach(x => por[x.cat] = (por[x.cat] || 0) + mBase(x)); Object.entries(db.presupuestos).filter(([c, l]) => l > 0 && (por[c] || 0) > l).forEach(([c, l]) => falta.push(`⚠️ Te pasaste del presupuesto de ${esc(c)}: ${dinero(por[c])} de ${dinero(l)}.`)); }
  } else act.push("💶 Registra tus ingresos y gastos de este periodo en Finanzas.");
  // redes y marca
  const pub = col("contenido").filter(c => c.estado === "Publicado" && enR(c.fecha, a, b));
  if (pub.length) bien.push(`📱 Publicaste ${pub.length} contenido${pub.length > 1 ? "s" : ""}${pub.some(p => p.vistas) ? ` con ${corto(pub.reduce((s, p) => s + (+p.vistas || 0), 0))} visualizaciones` : ""}.`);
  else falta.push("📱 No publicaste contenido en este periodo.");
  const progr = col("contenido").filter(c => c.estado !== "Publicado" && c.fecha && c.fecha < hoy() && enR(c.fecha, a, b));
  if (progr.length) act.push(`📱 Tienes ${progr.length} publicación${progr.length > 1 ? "es" : ""} con fecha pasada sin marcar como «Publicado».`);
  const ultM = col("metricas").map(m => m.fecha).sort().pop();
  if (!ultM || difDias(ultM, hoy()) > 7) act.push(`📊 Actualiza tus métricas de redes${ultM ? ` (la última es del ${fCorta(ultM)})` : ""}.`);
  // colaboraciones
  const cobr = col("colabs").filter(c => c.pago === "Pagado" && enR(c.fechaPago || c.entrega, a, b));
  if (cobr.length) bien.push(`🤝 Cobraste ${cobr.length} colaboración${cobr.length > 1 ? "es" : ""} por ${dinero(cobr.reduce((s, c) => s + tBase(c), 0))}.`);
  const atras = col("colabs").filter(c => c.entrega && c.entrega < hoy() && !["Entregada", "Pagada"].includes(c.estado));
  atras.forEach(c => falta.push(`📦 La entrega de ${esc(c.marca)} está atrasada (era el ${fCorta(c.entrega)}).`));
  const sinCobrar = col("colabs").filter(c => c.estado === "Entregada" && c.pago !== "Pagado");
  if (sinCobrar.length) act.push(`💸 ¿Ya te pagaron? ${sinCobrar.map(c => esc(c.marca)).join(", ")} ${sinCobrar.length > 1 ? "están entregadas" : "está entregada"} y sin marcar como pagada.`);
  // libro y lecturas
  const ses = db.libro?.sesiones || {}; let pal = 0; for (const d in ses) if (enR(d, a, b)) pal += ses[d];
  if (pal) { bien.push(`✍ Escribiste ${num(pal)} palabras de tu libro.`); cifras.push([num(pal), "palabras escritas"]); } else if (col("capitulos").length) falta.push("✍ No avanzaste en tu libro.");
  const leidos = col("libros").filter(l => l.estado === "Leído" && enR(l.fin || l.creado, a, b));
  if (leidos.length) bien.push(`📚 Terminaste ${leidos.map(l => `«${esc(l.titulo)}»`).join(", ")}.`);
  col("libros").filter(l => l.estado === "Leyendo").slice(0, 2).forEach(l => act.push(`📖 ¿En qué página vas de «${esc(l.titulo)}»?`));
  // universidad
  const ev = col("evals"), evR = ev.filter(e => enR(e.fecha, a, b));
  const ent = evR.filter(hecha); if (ent.length) bien.push(`🎓 Entregaste o presentaste ${ent.length} evaluación${ent.length > 1 ? "es" : ""}.`);
  evR.filter(e => !hecha(e) && e.fecha < hoy()).forEach(e => falta.push(`🎓 ${esc(e.titulo)} (${esc(e.materia)}) pasó el ${fCorta(e.fecha)} sin marcarse como entregado.`));
  ev.filter(e => e.fecha < hoy() && e.estado === "Entregado" && (e.nota === "" || e.nota == null)).slice(0, 3).forEach(e => act.push(`🎓 Registra la nota de ${esc(e.titulo)} (${esc(e.materia)}).`));
  if (tipo === "semana" && off === 0) { const prox = ev.filter(e => !hecha(e) && enR(e.fecha, hoy(), masDias(hoy(), 7))); if (prox.length) act.push(`📅 Esta semana viene: ${prox.map(e => `${esc(e.titulo)} (${fCorta(e.fecha)})`).join(", ")}.`); }
  // casa / intercambio
  if (db.casaX?.items?.length) { const its = db.casaX.items, ok = its.filter(listo).length; cifras.push([pct(ok, its.length) + "%", "listo para el intercambio"]); if (ok < its.length && db.casaX.viaje && db.casaX.viaje >= hoy()) act.push(`🧳 Te faltan ${its.length - ok} cosas para el intercambio y viajas en ${difDias(hoy(), db.casaX.viaje)} días.`); }
  // voluntariados
  const vtH = col("voltareas").filter(t => t.hecha && enR(t.hechaEl, a, b)); if (vtH.length) bien.push(`🌍 Completaste ${vtH.length} tarea${vtH.length > 1 ? "s" : ""} de voluntariado.`);
  col("voltareas").filter(t => !t.hecha && t.fecha && t.fecha < hoy() && enR(t.fecha, a, b)).forEach(t => falta.push(`🌍 «${esc(t.t)}» (${esc(t.org)}) venció el ${fCorta(t.fecha)}.`));
  const hv = col("volhoras").filter(h => enR(h.fecha, a, b)).reduce((s, h) => s + (+h.horas || 0), 0); if (hv) bien.push(`⏱ Dedicaste ${num(hv)} h a tus voluntariados.`);
  if (tipo !== "semana") col("volproy").filter(p => p.estado === "En curso" && avanceProy(p) === 0).slice(0, 3).forEach(p => act.push(`🚀 Actualiza el avance de «${esc(p.nombre)}» (${esc(p.org)}).`));
  // salud y agenda
  const citas = col("citas").filter(c => enR(c.fecha, a, b)); if (citas.length) bien.push(`🩺 Fuiste a ${citas.length} cita${citas.length > 1 ? "s" : ""} médica${citas.length > 1 ? "s" : ""}.`);
  const evs = db.eventos.filter(e => enR(e.d, a, b)).length; if (evs) cifras.push([evs, "eventos en tu agenda"]);
  const tasa = hs.length ? pct(hs.reduce((s, x) => s + x.n, 0), hs.reduce((s, x) => s + x.meta, 0)) : null;
  const frase = tasa == null ? "Cada registro te acerca a ver tu progreso con claridad." : tasa >= 85 ? "Vas increíble. Celebra lo que lograste 🎉" : tasa >= 60 ? "Vas por buen camino: un pequeño empujón más y lo logras 💪" : tasa >= 30 ? "No pasa nada: elige 1 o 2 cosas para enfocarte en el próximo periodo 🌱" : "Empieza de nuevo sin culpa: un hábito pequeño cada día basta 💛";
  const saludo = {semana: off === 0 ? "así va tu semana" : "así fue tu semana", mes: off === 0 ? "así va tu mes" : "así fue tu mes", año: off === 0 ? "así va tu año" : "así fue tu año"}[tipo];
  return {titulo, saludo: `${yo}, ${saludo}`, bien, falta, act, cifras, frase};
}
function revisionHTML(tipo, off) {
  const r = revision(tipo, off), sec = (t, xs, cls, vacio) => `<div class="rev-bloque ${cls}"><h3>${t}</h3>${xs.length ? `<ul>${xs.map(x => `<li>${x}</li>`).join("")}</ul>` : `<p class="vacio">${vacio}</p>`}</div>`;
  return `<div class="rev-tabs">${[["semana", "Semana"], ["mes", "Mes"], ["año", "Año"]].map(([k, t]) => `<button class="${k === tipo ? "on" : ""}" data-act="rev" data-id="${k}">${t}</button>`).join("")}</div>
    <div class="rev-nav"><button class="btn cl mini" data-act="rev-off" data-id="-1" aria-label="Anterior">‹</button><b>${r.titulo}</b>${off < 0 ? `<button class="btn cl mini" data-act="rev-off" data-id="1" aria-label="Siguiente">›</button>` : "<span></span>"}</div>
    <h1 class="rev-hola">${esc(r.saludo)}</h1>
    ${r.cifras.length ? `<div class="rev-cifras">${r.cifras.map(([n, t]) => `<div><span class="num">${n}</span><small>${t}</small></div>`).join("")}</div>` : ""}
    ${sec("Lo que lograste", r.bien, "bien", "Aún no hay logros registrados en este periodo.")}
    ${sec("Lo que no cumpliste", r.falta, "falta", "¡Nada pendiente! 🎉")}
    ${sec("Falta actualizar", r.act, "act", "Todo está al día.")}
    <p class="rev-frase">${r.frase}</p>`;
}
const REV_K = "hub:rev-vista";
function revPendiente() {
  const h = new Date(), dia = h.getDay(), d = h.getDate(), visto = JSON.parse(localStorage.getItem(REV_K) || "{}");
  if (h.getMonth() === 0 && d <= 7 && !visto["año" + (h.getFullYear() - 1)]) return ["año", -1, "año" + (h.getFullYear() - 1)];
  if (d <= 5) { const k = "mes" + iso(new Date(h.getFullYear(), h.getMonth() - 1, 1)).slice(0, 7); if (!visto[k]) return ["mes", -1, k]; }
  if (dia === 0) { const k = "sem" + lunes(hoy()); if (!visto[k]) return ["semana", 0, k]; }
  if (dia >= 1 && dia <= 3) { const k = "sem" + masDias(lunes(hoy()), -7); if (!visto[k]) return ["semana", -1, k]; }
  return null;
}
function revInicio() {
  const r = revision("semana", 0), p = revPendiente();
  return `<section class="t s12 rev-ini"><h2>📊 ${esc(r.saludo)} <button class="btn ${p ? "am" : "cl"} mini" data-act="rev-abrir" data-id="semana">${p ? "Ver mi revisión" : "Revisión completa"}</button></h2>
    <ul>${[...r.bien.slice(0, 2), ...r.falta.slice(0, 1), ...r.act.slice(0, 1)].map(x => `<li>${x}</li>`).join("") || `<li>Empieza a registrar tu semana y aquí verás cómo vas.</li>`}</ul></section>`;
}
function vRevision() {
  const s = ui.rev ||= {tipo: "semana", off: 0};
  return `<section class="t s12 revision">${revisionHTML(s.tipo, s.off)}</section>`;
}
Object.assign(ACT, {
  "mon-base": el => { db.ajustes.moneda = el.dataset.id; aviso("Ahora todo se suma en " + el.dataset.id); },
  tasas: () => { actualizarTasas(true); return false; },
  "sin-abrir": () => { const t = ultTexto && document.body.contains(ultTexto) ? ultTexto : document.querySelector("#pantalla .pt-texto, .hoja-escritura"); if (t) ultTexto = t; panelSin(palabraSel(t)); return false; },
  "sin-cerrar": () => { document.getElementById("sinon").hidden = true; return false; },
  "sin-usar": el => {
    const s = el.dataset.id, t = ultTexto;
    if (t && document.body.contains(t) && t._rango) { const [x, y] = t._rango, orig = t.value.slice(x, y), nuevo = capitaliza(orig, s);
      t.value = t.value.slice(0, x) + nuevo + t.value.slice(y); t._rango = [x, x + nuevo.length]; t.dispatchEvent(new Event("input", {bubbles: true})); t.focus({preventScroll: true}); t.setSelectionRange(x + nuevo.length, x + nuevo.length); aviso(`Cambiado por «${nuevo}»`); }
    else { navigator.clipboard?.writeText(s).then(() => aviso(`«${s}» copiado`)).catch(() => aviso(s)); }
    return false; },
  rev: el => { (ui.rev ||= {tipo: "semana", off: 0}).tipo = el.dataset.id; ui.rev.off = 0; if (pantalla?.modo === "rev") { pantalla.forzar = true; pintarPantalla(); return false; } },
  "rev-off": el => { const r = ui.rev ||= {tipo: "semana", off: 0}; r.off = Math.min(0, r.off + +el.dataset.id); if (pantalla?.modo === "rev") { pantalla.forzar = true; pintarPantalla(); return false; } },
  "rev-abrir": el => { ui.rev = {tipo: el.dataset.id || "semana", off: +(el.dataset.off || 0)}; const p = revPendiente(); if (p) { ui.rev = {tipo: p[0], off: p[1]}; const v = JSON.parse(localStorage.getItem(REV_K) || "{}"); v[p[2]] = 1; localStorage.setItem(REV_K, JSON.stringify(v)); }
    pantalla = {modo: "rev", forzar: true}; pintarPantalla(); return false; }
});

Object.assign(VISTAS, {revision: vRevision});
try { const b0 = db.ajustes.moneda || "COP"; db.movs.forEach(x => { x.mon ||= b0; }); col("colabs").forEach(c => { if (c.tarifa) c.moneda ||= b0; }); col("ventas").forEach(v => { v.moneda ||= b0; }); } catch {}
setTimeout(() => actualizarTasas(), 2500);
setTimeout(() => { try { if (!window.__sinRevision && revPendiente() && !pantalla && $modal.hidden) ACT["rev-abrir"]({dataset: {}}); } catch (err) { console.warn(err); } }, 1200);

/* =========================================================
   v8: Voluntariados (organizaciones, proyectos, tareas, horas)
   ========================================================= */
const VOL_COL = {get Rosa() { return PAL.ro; }, get Amarillo() { return PAL.am; }, get Marino() { return PAL.ma; }, get Vino() { return PAL.vi; }, Lila: "#C8A2D6", Verde: "#9CCFA8", Azul: "#8EC5FF"};
const volOrgs = () => col("volorgs");
const orgDe = n => volOrgs().find(o => o.nombre === n);
const colOrg = n => VOL_COL[orgDe(n)?.color] || PAL.ro;
const oscuro = c => { const m = /^#?([0-9a-f]{6})$/i.exec(String(c || "").trim()); if (!m) return [PAL.ma, PAL.vi].includes(c); const v = parseInt(m[1], 16), r = v >> 16, g = (v >> 8) & 255, b = v & 255; return (0.299 * r + 0.587 * g + 0.114 * b) < 150; };
Object.assign(DEF, {
  volorgs: {uno: "organización", tit: "nombre", campos: [
    F("nombre", "Organización o grupo", "text", {req: 1, full: 1}), F("estado", "Estado", "sel", {o: ["Activo", "Activo · sin tareas ahora", "En pausa", "Terminado"]}), F("rol", "Mi cargo o rol"), F("area", "Área o comité"),
    F("desde", "Desde", "date"), F("color", "Color", "sel", {o: Object.keys(VOL_COL)}), F("horasMeta", "Meta de horas al mes", "num"),
    F("link", "Enlace (web, Drive, Slack…)", "url", {full: 1}), F("contacto", "Contactos clave", "area", {rows: 2}), F("nota", "Notas", "area", {rows: 3})]},
  volproy: {uno: "proyecto", tit: "nombre", estado: "estado", fin: "Terminado", campos: [
    F("nombre", "Proyecto", "text", {req: 1, full: 1}), F("org", "Organización", "sel", {o: () => volOrgs().map(o => o.nombre)}),
    F("estado", "Estado", "sel", {o: ["Idea", "Planeando", "En curso", "En pausa", "Terminado"]}), F("rol", "Mi rol en el proyecto"),
    F("inicio", "Inicio", "date"), F("fin", "Fecha de entrega", "date"), F("avance", "Avance (%)", "num", {ph: "vacío = se calcula con las tareas"}),
    F("objetivo", "Objetivo", "area", {rows: 2}), F("equipo", "Equipo", "area", {rows: 2}), F("link", "Enlace", "url", {full: 1}), F("nota", "Notas y logros", "area", {rows: 3})],
    ficha: r => `<div class="chips">${chip(r.org, "am")}${r.fin ? chip("📅 " + fCorta(r.fin), r.fin < hoy() && r.estado !== "Terminado" ? "vi" : "") : ""}</div><div class="barra-p" style="margin-top:6px"><div style="width:${avanceProy(r)}%"></div></div><small>${avanceProy(r)}% · ${tareasDe(r).filter(t => t.hecha).length}/${tareasDe(r).length} tareas</small>`},
  voltareas: {uno: "tarea de voluntariado", tit: "t", campos: [F("t", "Tarea", "text", {req: 1, full: 1}), F("org", "Organización", "sel", {o: () => volOrgs().map(o => o.nombre)}),
    F("fecha", "Fecha límite", "date"), F("prio", "Prioridad", "sel", {o: ["Normal", "Alta"]}), F("hecha", "Hecha", "check"), F("nota", "Notas", "area", {rows: 2})]},
  volhoras: {uno: "registro de horas", tit: "que", campos: [
    F("fecha", "Fecha", "date", {def: hoy}), F("org", "Organización", "sel", {o: () => volOrgs().map(o => o.nombre)}), F("horas", "Horas", "num", {req: 1}),
    F("proyecto", "Proyecto", "sel", {o: () => ["—", ...col("volproy").map(p => p.nombre)]}), F("que", "Qué hice", "text", {full: 1})]}
});
const tareasDe = p => col("voltareas").filter(t => t.proy === p.id);
const avanceProy = p => p.avance !== "" && p.avance != null ? Math.max(0, Math.min(100, +p.avance)) : p.estado === "Terminado" ? 100 : tareasDe(p).length ? pct(tareasDe(p).filter(t => t.hecha).length, tareasDe(p).length) : 0;
function volSemilla() {
  if (db.volSemilla) return; db.volSemilla = true;
  [["RAS Col", "Vino", "IEEE Robotics and Automation Society, Colombia"], ["Space Generation", "Marino", "Space Generation Advisory Council"], ["IEEE México", "Rosa", "IEEE Sección México"]]
    .forEach(([nombre, color, nota], i) => { if (!orgDe(nombre)) col("volorgs").push({id: "org-" + i, creado: hoy(), nombre, color, nota, rol: "", area: "", desde: "", horasMeta: "", link: "", contacto: ""}); });
}
function volSemilla2() {
  if (db.volSemilla2) return false; db.volSemilla2 = true; volSemilla();
  const org = (id, nombre, color, extra = {}) => { let o = orgDe(nombre); if (!o) { o = {id, creado: hoy(), nombre, color, rol: "", area: "", desde: "", horasMeta: "", link: "", contacto: "", nota: ""}; col("volorgs").push(o); } Object.keys(extra).forEach(k => { if (!o[k]) o[k] = extra[k]; }); return o; };
  org("org-0", "RAS Col", "Vino", {estado: "Activo"}); org("org-1", "Space Generation", "Marino", {estado: "Activo · sin tareas ahora"}); org("org-2", "IEEE México", "Rosa", {estado: "Activo · sin tareas ahora"});
  org("org-3", "Proyectos académicos", "Verde", {estado: "Activo", nota: "Proyectos académicos y personales, como el rover aeroespacial."});
  const proy = (id, d) => { if (!porId(col("volproy"), id) && !col("volproy").some(p => p.nombre === d.nombre)) col("volproy").push({id, creado: hoy(), inicio: "", fin: "", avance: "", equipo: "", link: "", nota: "", ...d}); };
  proy("vp-nextgen", {nombre: "NextGen Robotics", org: "RAS Col", estado: "Planeando", rol: "Organizadora principal", inicio: "2027-01-01",
    objetivo: "Bootcamp para futuros estudiantes y jóvenes ingenieros que quieran aprender y conocer la industria de la robótica. Virtual, con un cierre presencial.",
    equipo: "Por convocar: patrocinios, marketing, industria y más."});
  proy("vp-mkt", {nombre: "Marketing del comité", org: "RAS Col", estado: "En curso", rol: "Marketing y contenido", objetivo: "Posts, videos y más de lo que se vive y se hace en el equipo."});
  proy("vp-roscon", {nombre: "ROSCon Latinoamérica", org: "RAS Col", estado: "Planeando", rol: "Apoyo y participación", inicio: "2027-01-01", objetivo: "Primera versión de ROSCon Latinoamérica en 2027, de la mano de RAS Col."});
  proy("vp-rover", {nombre: "Rover aeroespacial", org: "Proyectos académicos", estado: "Planeando", rol: "Co-creadora", objetivo: "Crear un rover junto a un compañero, de la mano del mundo aeroespacial.", equipo: "Saray y un compañero"});
  [["vt-ng1", "Convocar al equipo de patrocinios"], ["vt-ng2", "Convocar al equipo de marketing"], ["vt-ng3", "Convocar al equipo de industria"], ["vt-ng4", "Definir el formato: fases virtuales y cierre presencial"]]
    .forEach(([id, t]) => { if (!porId(col("voltareas"), id)) col("voltareas").push({id, t, org: "RAS Col", proy: "vp-nextgen", fecha: "", prio: "Normal", hecha: false, creado: hoy()}); });
  return true;
}
function filaTarea(t) {
  const p = porId(col("volproy"), t.proy), venc = t.fecha && t.fecha < hoy() && !t.hecha;
  return `<li class="vt ${t.hecha ? "hecha" : ""}" style="--mc:${colOrg(t.org)}">${check("vt-check", t.id, t.hecha)}
    <span class="txt">${esc(t.t)}<br><span class="sub">${esc(t.org || "")}${p ? " · " + esc(p.nombre) : ""}${t.fecha ? ` · <b class="${venc ? "nota-baja" : ""}">${venc ? "venció " : ""}${fCorta(t.fecha)}</b>` : ""}${t.prio === "Alta" ? " · 🔥" : ""}</span></span>
    <button class="x" data-act="vt-borrar" data-id="${t.id}" aria-label="Borrar">✕</button></li>`;
}
function vVol() {
  volSemilla(); volSemilla2();
  const f = ui.volOrg || "Todas", orgs = volOrgs(), enF = x => f === "Todas" || x.org === f || x.nombre === f;
  const ps = col("volproy").filter(enF), ts = col("voltareas").filter(enF), hs = col("volhoras").filter(enF), mes = hoy().slice(0, 7);
  const pend = ts.filter(t => !t.hecha).sort((a, b) => (a.fecha || "9999").localeCompare(b.fecha || "9999")), hechas = ts.filter(t => t.hecha);
  const activos = ps.filter(p => ["En curso", "Planeando"].includes(p.estado || "Idea"));
  const horasMes = hs.filter(h => (h.fecha || "").startsWith(mes)).reduce((s, h) => s + (+h.horas || 0), 0);
  const avProm = activos.length ? Math.round(activos.reduce((s, p) => s + avanceProy(p), 0) / activos.length) : 0;
  const org = f !== "Todas" ? orgDe(f) : null;
  return `
  <section class="hero hero-vol"><div>
    <h2>${org ? esc(org.nombre) : "Mis voluntariados"} 🌍</h2><p>${org ? esc([org.rol, org.area].filter(Boolean).join(" · ") || "Toca «Editar» para poner tu cargo") : "Tus organizaciones y proyectos: suma los que quieras con «+ Organización»"}</p>
    <div class="fila-btn" style="margin-top:14px">${btnNuevo("volproy", "+ Proyecto", "am")}<button class="btn ro" data-act="reg-nuevo" data-c="volhoras" ${org ? `data-k="org" data-v="${esc(org.nombre)}"` : ""}>+ Horas</button>${org ? `<button class="btn cl" data-act="reg-abrir" data-c="volorgs" data-id="${org.id}">✎ Editar</button>${org.link ? `<a class="btn cl" href="${esc(org.link)}" target="_blank" rel="noopener">Abrir enlace ↗</a>` : ""}` : ""}</div></div>
    <div class="stats">
      <div class="stat"><span class="num">${activos.length}</span><small>proyectos activos</small></div>
      <div class="stat"><span class="num">${avProm}%</span><small>avance promedio</small></div>
      <div class="stat"><span class="num">${pend.length}</span><small>tareas pendientes${pend.filter(t => t.fecha && t.fecha < hoy()).length ? ` · ${pend.filter(t => t.fecha && t.fecha < hoy()).length} vencidas` : ""}</small></div>
      <div class="stat"><span class="num">${num(horasMes)} h</span><small>horas este mes${org?.horasMeta ? ` de ${org.horasMeta}` : ""}</small></div>
    </div></section>
  <div class="chips filtro-casa">${["Todas", ...orgs.map(o => o.nombre)].map(n => `<button class="chip ${n === f ? "vi" : ""}" data-act="vol-f" data-id="${esc(n)}">${n}</button>`).join("")}<button class="chip" data-act="reg-nuevo" data-c="volorgs">+ Organización</button></div>
  ${f === "Todas" ? `<div class="vol-orgs">${orgs.map(o => { const op = col("volproy").filter(p => p.org === o.nombre), ot = col("voltareas").filter(t => t.org === o.nombre && !t.hecha), act = op.filter(p => p.estado !== "Terminado"), c = VOL_COL[o.color] || PAL.ro;
      const av = act.length ? Math.round(act.reduce((s, p) => s + avanceProy(p), 0) / act.length) : 0;
      return `<button class="vol-org ${o.estado === "En pausa" ? "pausa" : ""}" style="--mc:${c};--mt:${oscuro(c) ? "#FFFEF7" : "#14213D"}" data-act="vol-f" data-id="${esc(o.nombre)}"><div class="vo-cab"><b>${esc(o.nombre)}${o.estado && o.estado !== "Activo" ? ` <span class="chip">${esc(o.estado)}</span>` : ""}</b><small>${esc(o.rol || (o.estado === "En pausa" ? "En pausa por ahora" : "Sin cargo aún"))}</small></div>
        <div class="vo-cuerpo"><div class="anillo" style="--p:${av}"><span>${av}%</span></div><div><p><b>${act.length}</b> proyecto${act.length === 1 ? "" : "s"} activo${act.length === 1 ? "" : "s"}</p><p><b>${ot.length}</b> tarea${ot.length === 1 ? "" : "s"} pendiente${ot.length === 1 ? "" : "s"}</p>${ot[0] ? `<p class="sub">Próxima: ${esc(ot.sort((a, b) => (a.fecha || "9999").localeCompare(b.fecha || "9999"))[0].t)}</p>` : ""}</div></div></button>`; }).join("")}</div>` : ""}
  <section class="t s6 am"><h2>✅ Mis tareas</h2>
    <form class="f" data-form="vt-add"><input name="t" placeholder="Nueva tarea" required autocomplete="off">
      <select name="org" aria-label="Organización">${orgs.map(o => `<option ${o.nombre === f ? "selected" : ""}>${esc(o.nombre)}</option>`).join("")}</select>
      <select name="proy" aria-label="Proyecto"><option value="">Sin proyecto</option>${col("volproy").filter(p => p.estado !== "Terminado" && enF(p)).map(p => `<option value="${p.id}">${esc(p.nombre)}</option>`).join("")}</select>
      <input type="date" name="fecha" aria-label="Fecha límite"><select name="prio" aria-label="Prioridad"><option>Normal</option><option>Alta</option></select><button class="btn">+</button></form>
    <ul class="lista">${pend.map(filaTarea).join("") || `<li class="vacio">Sin tareas pendientes 🎉</li>`}</ul>
    ${hechas.length ? `<details style="margin-top:10px"><summary><b>Hechas (${hechas.length})</b></summary><ul class="lista">${hechas.slice(-15).reverse().map(filaTarea).join("")}</ul></details>` : ""}</section>
  <section class="t s6"><h2>📈 Avance de mis proyectos</h2>
    ${ps.filter(p => p.estado !== "Terminado").length ? ps.filter(p => p.estado !== "Terminado").sort((a, b) => (a.fin || "9999").localeCompare(b.fin || "9999")).map(p => `<button class="vp" data-act="reg-abrir" data-c="volproy" data-id="${p.id}" style="--mc:${colOrg(p.org)}">
      <div class="top"><b>${esc(p.nombre)}</b><span>${avanceProy(p)}%</span></div><div class="barra-p"><div style="width:${avanceProy(p)}%"></div></div>
      <small>${esc(p.org || "")} · ${esc(p.estado || "Idea")}${p.rol ? " · " + esc(p.rol) : ""}${p.fin ? ` · entrega ${fCorta(p.fin)}` : ""} · ${tareasDe(p).filter(t => !t.hecha).length} tareas pendientes</small></button>`).join("")
      : `<p class="vacio">Añade los proyectos en los que estás trabajando.</p>`}</section>
  <div class="s12x">${tablero("volproy", ps)}</div>
  <section class="t s6"><h2>⏱ Horas de voluntariado</h2><div class="fig" style="min-height:220px"><canvas id="ch-vol"></canvas></div></section>
  <section class="t s6"><h2>Registro de horas ${btnNuevo("volhoras", "+ Horas", "mini")}</h2>
    <ul class="lista">${[...hs].sort((a, b) => (b.fecha || "").localeCompare(a.fecha || "")).slice(0, 10).map(h => `<li><span class="chip">${fCorta(h.fecha)}</span><span class="txt">${esc(h.que || "Voluntariado")}<br><span class="sub">${esc(h.org || "")}${h.proyecto && h.proyecto !== "—" ? " · " + esc(h.proyecto) : ""}</span></span><span class="der">${h.horas} h</span><button class="x" data-act="reg-abrir" data-c="volhoras" data-id="${h.id}">✎</button></li>`).join("") || `<li class="vacio">Registra tus horas: sirven para certificados y tu CV.</li>`}</ul>
    <p class="sub">Total: <b>${num(hs.reduce((s, h) => s + (+h.horas || 0), 0))} h</b></p></section>`;
}
function eventosVol() {
  const ev = [];
  col("voltareas").forEach(t => { if (!t.fecha || t.hecha) return; const bg = colOrg(t.org), f2 = fecha(t.fecha); f2.setDate(f2.getDate() + 1);
    ev.push({id: `x|voltareas|${t.id}`, title: `🌍 ${t.t}`, start: fecha(t.fecha), end: f2, allDay: true, backgroundColor: bg, textColor: oscuro(bg) ? PAL.cr : PAL.ma}); });
  col("volproy").forEach(p => { if (!p.fin || p.estado === "Terminado") return; const bg = colOrg(p.org), f2 = fecha(p.fin); f2.setDate(f2.getDate() + 1);
    ev.push({id: `x|volproy|${p.id}|fin`, title: `🚀 Entrega: ${p.nombre}`, start: fecha(p.fin), end: f2, allDay: true, backgroundColor: bg, textColor: oscuro(bg) ? PAL.cr : PAL.ma}); });
  return ev;
}
function volInicio() {
  const ts = col("voltareas").filter(t => !t.hecha && t.fecha && t.fecha <= masDias(hoy(), 3)).sort((a, b) => a.fecha.localeCompare(b.fecha));
  return ts.length ? `<section class="t s12"><h2>🌍 Voluntariados <button class="btn mini" data-act="ir" data-id="vol">Ver todo</button></h2><ul class="lista">${ts.slice(0, 4).map(filaTarea).join("")}</ul></section>` : "";
}
Object.assign(ACT, {
  "vol-f": el => { ui.volOrg = el.dataset.id; scrollTo(0, 0); },
  "vt-check": el => { const t = porId(col("voltareas"), el.dataset.id); if (t) { t.hecha = !t.hecha; t.hechaEl = t.hecha ? hoy() : ""; if (t.hecha) { const p = porId(col("volproy"), t.proy); if (p && tareasDe(p).every(x => x.hecha)) fiesta(); else aviso("¡Tarea hecha! ✓"); } } },
  "vt-borrar": el => doble(el, "¿Borrar?", () => { db.c.voltareas = col("voltareas").filter(t => t.id !== el.dataset.id); guardar(); pintar(); })
});
Object.assign(FORM, {
  "vt-add": d => { if (d.t.trim()) col("voltareas").push({id: uid(), t: d.t.trim(), org: d.org, proy: d.proy, fecha: d.fecha, prio: d.prio, hecha: false, creado: hoy()}); }
});
MONTAR.vol = () => {
  const meses = ultMeses(6), hs = col("volhoras");
  graf("ch-vol", {type: "bar", data: {labels: meses.map(etMes), datasets: volOrgs().map(o => ({label: o.nombre, data: meses.map(k => hs.filter(h => h.org === o.nombre && (h.fecha || "").startsWith(k)).reduce((s, h) => s + (+h.horas || 0), 0)), backgroundColor: VOL_COL[o.color] || PAL.ro, borderColor: PAL.ma, borderWidth: 1.5, borderRadius: 6}))},
    options: {maintainAspectRatio: false, scales: {x: {stacked: true}, y: {stacked: true, beginAtZero: true, ticks: {callback: v => v + " h"}}}}});
};
Object.assign(VISTAS, {vol: vVol});
{ const subOrig = ACT.sub; ACT.sub = el => { const r = subOrig(el); if (el.dataset.s === "libro" && el.dataset.id === "Escribir" && col("capitulos").length) setTimeout(() => ACT.pantalla({dataset: {modo: "escribir"}}), 0); return r; }; }
try { if (volSemilla2()) guardar(); } catch (err) { console.warn(err); }

/* =========================================================
   v9: VIAJES (mapa, lugares, rutas GPS, gastos, reservas, diario, fotos, maletas, estadísticas)
   ========================================================= */
const CAT_L = {Comida: ["🍽", PAL.ro], Museo: ["🏛", PAL.vi], Naturaleza: ["🌿", "#5FAE73"], Hospedaje: ["🛏", PAL.ma], Compras: ["🛍", "#E0B800"], Cultura: ["🎭", "#9B6FB5"], Transporte: ["🚉", "#3B82C4"], Otro: ["📍", "#888"]};
const MODOS = {"A pie": ["🚶", 0], "Bici": ["🚲", 0], "Moto": ["🏍", .11], "Carro": ["🚗", .17], "Bus": ["🚌", .03], "Tren": ["🚆", .035], "Avión": ["✈️", .15], "Barco": ["⛴", .12]};
const CAT_G = ["Transporte", "Hospedaje", "Comida", "Actividades", "Compras", "Otros"];
const T_RES = {Vuelo: "✈️", Hotel: "🏨", Seguro: "🛡", Tren: "🚆", Bus: "🚌", Auto: "🚗", Tour: "🎟", Otro: "📄"};
const MALETAS_DEF = {
  "Ciudad": "Documentos y billetera|Cargador y power bank|Ropa cómoda (1 por día)|Zapatos para caminar|Chaqueta ligera|Kit de aseo|Medicamentos|Gafas de sol|Bolso pequeño",
  "Playa": "Vestido de baño|Protector solar|Gafas de sol|Sombrero|Sandalias|Toalla de playa|Ropa ligera|After sun|Bolsa impermeable",
  "Montaña": "Chaqueta abrigada|Impermeable|Botas de caminata|Linterna|Botella de agua|Snacks|Botiquín|Bloqueador|Gorro y guantes",
  "Trabajo o evento": "Portátil y cargador|Outfit formal|Tarjetas o QR de contacto|Agenda|Adaptador|Plancha de viaje|Kit de maquillaje",
  "Contenido UGC": "Trípode|Luz LED|Micrófono|Celular extra o cámara|Baterías y memorias|Outfits para grabar|Props de marcas|Power bank"
};
const viajeA = () => porId(col("viajes"), ui.viaje);
const deV = (c, v) => col(c).filter(x => x.viaje === v.id);
const haversine = (a, b) => { const R = 6371, r = x => x * Math.PI / 180, dLa = r(b[0] - a[0]), dLo = r(b[1] - a[1]); const h = Math.sin(dLa / 2) ** 2 + Math.cos(r(a[0])) * Math.cos(r(b[0])) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
const kmTxt = n => n >= 100 ? num(Math.round(n)) + " km" : (Math.round(n * 10) / 10).toLocaleString("es") + " km";
const durTxt = s => { s = Math.round(s / 60); return s >= 60 ? `${Math.floor(s / 60)} h ${s % 60} min` : `${s} min`; };
const diasViaje = v => v.inicio ? difDias(v.inicio, v.fin || v.inicio) + 1 : 0;
const nombreV = v => v.destino || "Viaje";
Object.assign(DEF, {
  vlugares: {uno: "lugar", tit: "nombre", campos: [F("foto", "Foto", "img"), F("nombre", "Lugar", "text", {req: 1, full: 1}), F("cat", "Categoría", "sel", {o: Object.keys(CAT_L)}),
    F("dia", "Día del itinerario", "date"), F("hora", "Hora", "time"), F("visitado", "Ya fui", "check"), F("nota", "Notas, recuerdos o recomendación", "area", {rows: 3})]},
  vreservas: {uno: "reserva", tit: "titulo", campos: [F("tipo", "Tipo", "sel", {o: Object.keys(T_RES)}), F("titulo", "Qué es", "text", {req: 1, ph: "Vuelo BGA–MEX, Hotel Centro…"}),
    F("fecha", "Fecha", "date"), F("hora", "Hora (local del lugar)", "time"), F("hasta", "Hasta (check-out, regreso)", "date"), F("codigo", "Código de confirmación"),
    F("direccion", "Dirección o terminal", "text", {full: 1}), F("precio", "Precio", "num"), F("moneda", "Moneda", "sel", {o: () => monOpc()}), F("nota", "Notas", "area", {rows: 2})]},
  vgastos: {uno: "gasto del viaje", tit: "c", campos: [F("c", "Concepto", "text", {req: 1}), F("m", "Monto", "num", {req: 1}), F("mon", "Moneda", "sel", {o: () => monOpc()}),
    F("cat", "Categoría", "sel", {o: CAT_G}), F("fecha", "Fecha", "date")]},
  vtracks: {uno: "ruta", tit: "nombre", campos: [F("nombre", "Nombre", "text", {req: 1}), F("modo", "Transporte", "sel", {o: Object.keys(MODOS)}), F("nota", "Notas", "area", {rows: 2})]}
});
{ const d = DEF.viajes; if (!d.campos.some(k => k.n === "portada")) {
  d.campos.unshift(F("portada", "Portada o foto principal", "img"));
  d.campos.find(k => k.n === "destino").l = "Nombre del viaje o destino";
  d.campos.splice(d.campos.findIndex(k => k.n === "pais") + 1, 0, F("destinos", "Destinos (ciudades separadas por comas)", "text", {full: 1}), F("tipo", "Tipo de viaje", "sel", {o: Object.keys(MALETAS_DEF)}),
    F("modo", "Transporte principal", "sel", {o: Object.keys(MODOS)}), F("km", "Distancia aprox. ida y vuelta (km)", "num", {ph: "vacío = la calculo"}));
  d.campos = d.campos.filter(k => !["gastado", "maleta"].includes(k.n));
  const p = d.campos.find(k => k.n === "presupuesto"); if (p) p.l = "Presupuesto (en tu moneda principal)";
} }

/* --- mapas --- */
let mapaV = null;
function cargarLeaflet() {
  if (window.L) return Promise.resolve();
  return cargarLeaflet.p ||= new Promise((ok, mal) => { const c = document.createElement("link"); c.rel = "stylesheet"; c.href = "lib/leaflet/leaflet.css"; document.head.append(c);
    const s = document.createElement("script"); s.src = "lib/leaflet/leaflet.js"; s.onload = ok; s.onerror = mal; document.head.append(s); });
}
function nuevoMapa(id, clave) {
  const el = document.getElementById(id); if (!el || !window.L) return null;
  if (mapaV) { try { mapaV.remove(); } catch {} mapaV = null; }
  const m = L.map(el, {zoomControl: true, worldCopyJump: true}).setView([12, -75], 3);
  L.tileLayer("https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png", {subdomains: "abcd", maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> © <a href="https://carto.com/attributions">CARTO</a>'}).addTo(m);
  m.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>'); m._clave = clave; m.on("moveend", () => { ui.vistaMapa = {clave, c: m.getCenter(), z: m.getZoom()}; });
  return mapaV = m;
}
const icono = (color, txt = "") => L.divIcon({className: "pin-hub", html: `<span style="--c:${color}"><i>${txt}</i></span>`, iconSize: [32, 32], iconAnchor: [16, 32], popupAnchor: [0, -30]});
const iconoFoto = src => L.divIcon({className: "pin-foto", html: `<img src="${src}" alt="">`, iconSize: [44, 44], iconAnchor: [22, 22]});
function encuadrar(m, pts, clave) {
  if (ui.vistaMapa?.clave === clave) return m.setView(ui.vistaMapa.c, ui.vistaMapa.z);
  if (pts.length === 1) m.setView(pts[0], 11); else if (pts.length) m.fitBounds(L.latLngBounds(pts), {padding: [30, 30], maxZoom: 14});
}
function dibujar(m, {viajes = [], lugares = [], tracks = [], fotos = [], calor = false, alClick}) {
  const pts = [];
  viajes.forEach(v => { if (!v.geo) return; const c = v.estado === "Hecho" ? PAL.vi : v.estado === "Soñando" ? "#E0B800" : PAL.ro;
    L.marker([v.geo.lat, v.geo.lng], {icon: icono(c, "✈")}).addTo(m).bindPopup(`${v.portada ? `<img class="pop-img" src="${v.portada}">` : ""}<b>${esc(nombreV(v))}</b><br>${v.inicio ? fCorta(v.inicio) + (v.fin ? " – " + fCorta(v.fin) : "") : esc(v.estado || "")}<br><button class="btn mini" data-act="v-abrir" data-id="${v.id}">Abrir viaje</button>`); pts.push([v.geo.lat, v.geo.lng]); });
  lugares.forEach(l => { if (l.lat == null) return; const [ic, c] = CAT_L[l.cat] || CAT_L.Otro;
    L.marker([l.lat, l.lng], {icon: icono(c, ic), opacity: l.visitado ? 1 : .85}).addTo(m).bindPopup(`${l.foto ? `<img class="pop-img" src="${l.foto}">` : ""}<b>${esc(l.nombre)}</b><br>${esc(l.cat || "")}${l.dia ? " · " + fCorta(l.dia) : ""}${l.hora ? " " + l.hora : ""}${l.nota ? `<br><small>${esc(l.nota.slice(0, 140))}</small>` : ""}<br><button class="btn mini" data-act="reg-abrir" data-c="vlugares" data-id="${l.id}">Editar</button>`); pts.push([l.lat, l.lng]); });
  tracks.forEach(t => { (t.segs || []).forEach(sg => { if (sg.length < 2) return; L.polyline(sg.map(p => [p[0], p[1]]), {color: PAL.vi, weight: 5, opacity: .85}).addTo(m).bindPopup(`<b>${esc(t.nombre)}</b><br>${MODOS[t.modo]?.[0] || ""} ${kmTxt(t.dist || 0)} · ${durTxt(t.dur || 0)}`); sg.forEach((p, i) => i % 10 === 0 && pts.push([p[0], p[1]])); }); });
  fotos.forEach(f => { if (f.lat == null) return; L.marker([f.lat, f.lng], {icon: iconoFoto(f.src)}).addTo(m).bindPopup(`<img class="pop-img grande" src="${f.src}"><br>${f.fecha ? fCorta(f.fecha) : ""} ${esc(f.nota || "")}`); pts.push([f.lat, f.lng]); });
  if (calor) pts.forEach(p => L.circleMarker(p, {radius: 26, stroke: false, fillColor: PAL.vi, fillOpacity: .12, interactive: false}).addTo(m));
  if (alClick) m.on("click", e => alClick(e.latlng));
  return pts;
}

/* --- búsqueda de lugares (OpenStreetMap Nominatim, gratis) --- */
async function geocodificar(q, n = 5) {
  const r = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&accept-language=es&limit=${n}&q=${encodeURIComponent(q)}`);
  if (!r.ok) throw 0; return (await r.json()).map(x => ({nombre: x.name || x.display_name.split(",")[0], dir: x.display_name, lat: +x.lat, lng: +x.lon, cc: x.address?.country_code?.toUpperCase(), pais: x.address?.country, ciudad: x.address?.city || x.address?.town || x.address?.village || x.address?.state, tipo: x.type}));
}
let colaGeo = Promise.resolve();
function ubicarViaje(v) {
  if (v.geo || v._buscando || !navigator.onLine) return; v._buscando = true;
  colaGeo = colaGeo.then(() => geocodificar([v.destinos?.split(",")[0], v.destino, v.pais].filter(Boolean).join(", "), 1)).then(r => { delete v._buscando; if (r[0]) { v.geo = r[0]; if (!v.pais && r[0].pais) v.pais = r[0].pais; guardar(); if (actual === "viajes") pintar(); } })
    .catch(() => { delete v._buscando; }).then(() => new Promise(ok => setTimeout(ok, 1100)));
}

/* --- GPS --- */
const GRAB_K = "hub:grabacion";
let grab = null; try { grab = JSON.parse(localStorage.getItem(GRAB_K) || "null"); if (grab) grab.estado = "pausa"; } catch {}
const MUESTREO = {alta: {txt: "Alta precisión (cada ~5 m)", d: 5, acc: 35, hi: true}, normal: {txt: "Normal (cada ~15 m)", d: 15, acc: 50, hi: true}, ahorro: {txt: "Ahorro de batería (cada ~40 m)", d: 40, acc: 120, hi: false}};
function statsTrack(segs) {
  let dist = 0, dur = 0, sube = 0, maxEle = null, minEle = null;
  segs.forEach(sg => { for (let i = 1; i < sg.length; i++) dist += haversine(sg[i - 1], sg[i]);
    if (sg.length > 1 && sg[0][3] && sg[sg.length - 1][3]) dur += (sg[sg.length - 1][3] - sg[0][3]) / 1000;
    let ref = null; sg.forEach(p => { if (p[2] == null) return; maxEle = Math.max(maxEle ?? p[2], p[2]); minEle = Math.min(minEle ?? p[2], p[2]); if (ref == null) ref = p[2]; else if (p[2] - ref > 3) { sube += p[2] - ref; ref = p[2]; } else if (ref - p[2] > 3) ref = p[2]; }); });
  return {dist, dur, sube: Math.round(sube), maxEle: maxEle == null ? null : Math.round(maxEle), minEle: minEle == null ? null : Math.round(minEle), vel: dur ? dist / (dur / 3600) : 0};
}
const guardarGrab = () => { try { localStorage.setItem(GRAB_K, JSON.stringify({...grab, wid: null, wake: null})); } catch {} };
async function grabIniciar() {
  if (!("geolocation" in navigator)) return aviso("Este dispositivo no tiene GPS disponible");
  const v = viajeA(); grab ||= {viaje: v?.id, modo: ui.grabModo || "A pie", muestreo: ui.grabMuestreo || "normal", segs: [], inicio: Date.now()};
  grab.segs.push([]); grab.estado = "grabando";
  const M = MUESTREO[grab.muestreo] || MUESTREO.normal;
  grab.wid = navigator.geolocation.watchPosition(pos => {
    if (grab?.estado !== "grabando") return; const c = pos.coords; if (c.accuracy > M.acc) return;
    const p = [c.latitude, c.longitude, c.altitude != null ? Math.round(c.altitude) : null, pos.timestamp], sg = grab.segs[grab.segs.length - 1], u = sg[sg.length - 1];
    if (u && haversine(u, p) * 1000 < M.d) return; sg.push(p); guardarGrab(); grabPintar();
  }, err => aviso(err.code === 1 ? "Permite el acceso a tu ubicación para grabar la ruta" : "No pude leer el GPS"), {enableHighAccuracy: M.hi, maximumAge: M.hi ? 0 : 30000, timeout: 30000});
  try { grab.wake = await navigator.wakeLock?.request("screen"); } catch {}
  guardarGrab(); pintar();
}
function grabPausar() { if (!grab) return; if (grab.wid != null) navigator.geolocation.clearWatch(grab.wid); grab.wid = null; grab.estado = "pausa"; try { grab.wake?.release(); } catch {} guardarGrab(); }
function grabTerminar() {
  if (!grab) return; grabPausar(); const segs = grab.segs.filter(s => s.length > 1);
  if (segs.length) { const st = statsTrack(segs); col("vtracks").push({id: uid(), creado: hoy(), viaje: grab.viaje || ui.viaje || "", nombre: `Ruta ${grab.modo.toLowerCase()} ${fCorta(hoy())}`, modo: grab.modo, segs, ...st, fecha: hoy()}); aviso(`Ruta guardada: ${kmTxt(st.dist)}`); }
  else aviso("No se registraron suficientes puntos");
  grab = null; localStorage.removeItem(GRAB_K);
}
function grabPintar() {
  const el = document.getElementById("grab-stats"); if (!el || !grab) return; const st = statsTrack(grab.segs), u = grab.segs.flat().slice(-1)[0];
  el.innerHTML = `<div><b>${kmTxt(st.dist)}</b><small>distancia</small></div><div><b>${durTxt(st.dur)}</b><small>en movimiento</small></div><div><b>${st.vel ? (Math.round(st.vel * 10) / 10).toLocaleString("es") : 0} km/h</b><small>vel. media</small></div><div><b>${st.sube} m</b><small>desnivel +</small></div><div><b>${u?.[2] != null ? u[2] + " m" : "–"}</b><small>altitud</small></div>`;
  if (mapaV && u) { const ll = grab.segs.filter(s => s.length).map(s => s.map(p => [p[0], p[1]])); if (mapaV._vivo) mapaV._vivo.setLatLngs(ll); else mapaV._vivo = L.polyline(ll, {color: PAL.ro, weight: 6}).addTo(mapaV); mapaV.panTo([u[0], u[1]]); }
}
document.addEventListener("visibilitychange", async () => { if (document.visibilityState === "visible" && grab?.estado === "grabando") { try { grab.wake = await navigator.wakeLock?.request("screen"); } catch {} } });

/* --- GPX / KML --- */
function leerRutas(txt, nombreArchivo) {
  const x = new DOMParser().parseFromString(txt, "application/xml"), out = {tracks: [], puntos: []};
  if (/\.kml$/i.test(nombreArchivo) || x.querySelector("kml")) {
    x.querySelectorAll("Placemark").forEach(pm => { const nom = pm.querySelector("name")?.textContent || "Ruta importada";
      pm.querySelectorAll("LineString coordinates").forEach(c => out.tracks.push({nombre: nom, segs: [c.textContent.trim().split(/\s+/).map(s => { const [lng, lat, ele] = s.split(",").map(Number); return [lat, lng, isNaN(ele) ? null : ele, null]; })]}));
      const pt = pm.querySelector("Point coordinates"); if (pt) { const [lng, lat] = pt.textContent.trim().split(",").map(Number); out.puntos.push({nombre: nom, lat, lng}); } });
  } else {
    const pt = p => [+p.getAttribute("lat"), +p.getAttribute("lon"), p.querySelector("ele") ? +p.querySelector("ele").textContent : null, p.querySelector("time") ? Date.parse(p.querySelector("time").textContent) : null];
    x.querySelectorAll("trk").forEach(t => out.tracks.push({nombre: t.querySelector("name")?.textContent || "Ruta importada", segs: [...t.querySelectorAll("trkseg")].map(s => [...s.querySelectorAll("trkpt")].map(pt))}));
    x.querySelectorAll("rte").forEach(t => out.tracks.push({nombre: t.querySelector("name")?.textContent || "Ruta importada", segs: [[...t.querySelectorAll("rtept")].map(pt)]}));
    x.querySelectorAll("wpt").forEach(w => out.puntos.push({nombre: w.querySelector("name")?.textContent || "Punto", lat: +w.getAttribute("lat"), lng: +w.getAttribute("lon")}));
  }
  return out;
}
function gpxDe(v) {
  const e = s => esc(s || ""), t = ms => ms ? `<time>${new Date(ms).toISOString()}</time>` : "";
  const trks = deV("vtracks", v).map(tr => `<trk><name>${e(tr.nombre)}</name>${(tr.segs || []).map(sg => `<trkseg>${sg.map(p => `<trkpt lat="${p[0]}" lon="${p[1]}">${p[2] != null ? `<ele>${p[2]}</ele>` : ""}${t(p[3])}</trkpt>`).join("")}</trkseg>`).join("")}</trk>`).join("\n");
  const wpts = deV("vlugares", v).filter(l => l.lat != null).map(l => `<wpt lat="${l.lat}" lon="${l.lng}"><name>${e(l.nombre)}</name><type>${e(l.cat)}</type></wpt>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Hub de Vida" xmlns="http://www.topografix.com/GPX/1/1"><metadata><name>${e(nombreV(v))}</name></metadata>\n${wpts}\n${trks}\n</gpx>`;
}

/* --- EXIF (ubicación y fecha de las fotos) --- */
function exifDe(buf) {
  try {
    const dv = new DataView(buf); if (dv.getUint16(0) !== 0xFFD8) return {};
    let o = 2; while (o + 4 < dv.byteLength) { const m = dv.getUint16(o); if (m === 0xFFE1 && dv.getUint32(o + 4) === 0x45786966) return tiff(dv, o + 10); if ((m & 0xFF00) !== 0xFF00) break; o += 2 + dv.getUint16(o + 2); }
  } catch {} return {};
  function tiff(dv, t) {
    const le = dv.getUint16(t) === 0x4949, u16 = p => dv.getUint16(p, le), u32 = p => dv.getUint32(p, le);
    const ifd = p => { const n = u16(p), r = {}; for (let i = 0; i < n; i++) { const e = p + 2 + i * 12; r[u16(e)] = {type: u16(e + 2), count: u32(e + 4), off: e + 8}; } return r; };
    const val = ({type, count, off}) => { const sz = ({1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8}[type] || 1) * count, p = sz > 4 ? t + u32(off) : off;
      if (type === 2) { let s = ""; for (let i = 0; i < count - 1; i++) s += String.fromCharCode(dv.getUint8(p + i)); return s; }
      if (type === 5) return Array.from({length: count}, (_, i) => u32(p + i * 8) / u32(p + i * 8 + 4));
      if (type === 3) return u16(p); if (type === 4) return u32(p); return dv.getUint8(p); };
    const i0 = ifd(t + u32(t + 4)), r = {};
    if (i0[0x8769]) { const ex = ifd(t + val(i0[0x8769])); if (ex[0x9003]) r.fecha = val(ex[0x9003]); }
    if (!r.fecha && i0[0x0132]) r.fecha = val(i0[0x0132]);
    if (r.fecha) r.fecha = r.fecha.slice(0, 10).replace(/:/g, "-");
    if (i0[0x8825]) { const g = ifd(t + val(i0[0x8825]));
      if (g[2] && g[4]) { const la = val(g[2]), lo = val(g[4]); let lat = la[0] + la[1] / 60 + la[2] / 3600, lng = lo[0] + lo[1] / 60 + lo[2] / 3600;
        if (g[1] && val(g[1]) === "S") lat = -lat; if (g[3] && val(g[3]) === "W") lng = -lng; if (lat || lng) { r.lat = lat; r.lng = lng; } }
      if (g[6]) r.ele = Math.round(val(g[6])[0]); }
    return r;
  }
}
async function subirFotos(files, v) {
  let con = 0, n = 0;
  for (const f of files) { const [ex, src] = await Promise.all([f.arrayBuffer().then(exifDe).catch(() => ({})), reducirImg(f, 900, .72)]); if (!src) continue;
    col("vfotos").push({id: uid(), viaje: v.id, src, fecha: ex.fecha || "", lat: ex.lat ?? null, lng: ex.lng ?? null, nota: ""}); n++; if (ex.lat != null) con++; }
  guardar(); pintar(); aviso(`${n} foto${n === 1 ? "" : "s"} añadida${n === 1 ? "" : "s"}${n ? ` · ${con} con ubicación` : ""}`);
}

/* --- reproducción animada --- */
function reproducir(v, trackId) {
  if (!mapaV) return; const tr = trackId ? [porId(col("vtracks"), trackId)] : deV("vtracks", v);
  const pts = tr.filter(Boolean).flatMap(t => (t.segs || []).flat()).map(p => [p[0], p[1]]); if (pts.length < 2) return aviso("Este viaje no tiene rutas para reproducir");
  const fotos = deV("vfotos", v).filter(f => f.lat != null), vistas = new Set();
  mapaV.fitBounds(L.latLngBounds(pts), {padding: [40, 40]});
  const linea = L.polyline([pts[0]], {color: PAL.ro, weight: 7}).addTo(mapaV), mk = L.marker(pts[0], {icon: icono(PAL.ma, "★")}).addTo(mapaV);
  const total = pts.length, dur = Math.min(25000, Math.max(8000, total * 15)), t0 = performance.now();
  const paso = now => { const k = Math.min(1, (now - t0) / dur), i = Math.floor(k * (total - 1)); linea.setLatLngs(pts.slice(0, i + 1)); mk.setLatLng(pts[i]);
    fotos.forEach(f => { if (!vistas.has(f.id) && haversine(pts[i], [f.lat, f.lng]) < .2) { vistas.add(f.id); L.popup({autoClose: false, closeButton: false, className: "pop-anim"}).setLatLng([f.lat, f.lng]).setContent(`<img class="pop-img" src="${f.src}">`).openOn(mapaV); } });
    if (k < 1 && mapaV) requestAnimationFrame(paso); else setTimeout(() => { try { linea.remove(); mk.remove(); } catch {} }, 4000); };
  requestAnimationFrame(paso);
}

/* --- estadísticas --- */
function statsViajes(año) {
  const vs = col("viajes").filter(v => !año || (v.inicio || "").startsWith(año)), ids = new Set(vs.map(v => v.id)), enV = c => col(c).filter(x => !año || ids.has(x.viaje));
  const base = db.viajeBase || {lat: 7.1193, lng: -73.1227, nombre: "Bucaramanga"};
  const kmV = v => +v.km || (v.geo && v.estado === "Hecho" ? haversine([base.lat, base.lng], [v.geo.lat, v.geo.lng]) * 2 : 0);
  const hechos = vs.filter(v => v.estado === "Hecho" || (v.fin && v.fin < hoy())), tr = enV("vtracks");
  const kmTr = tr.reduce((s, t) => s + (t.dist || 0), 0), kmViaje = hechos.reduce((s, v) => s + kmV(v), 0);
  const paises = new Set([...hechos.map(v => v.geo?.pais || v.pais).filter(Boolean), ...enV("vlugares").filter(l => l.visitado && l.pais).map(l => l.pais)]);
  const ciudades = new Set([...hechos.flatMap(v => (v.destinos || v.geo?.ciudad || "").split(",").map(x => x.trim())).filter(Boolean), ...enV("vlugares").filter(l => l.visitado && l.ciudad).map(l => l.ciudad)]);
  const dias = hechos.reduce((s, v) => s + diasViaje(v), 0);
  const co2 = hechos.reduce((s, v) => s + kmV(v) * (MODOS[v.modo]?.[1] ?? .15), 0) + tr.reduce((s, t) => s + (t.dist || 0) * (MODOS[t.modo]?.[1] || 0), 0);
  const largoV = [...hechos].sort((a, b) => diasViaje(b) - diasViaje(a))[0], largaR = [...tr].sort((a, b) => (b.dist || 0) - (a.dist || 0))[0], alta = [...tr].filter(t => t.maxEle != null).sort((a, b) => b.maxEle - a.maxEle)[0];
  const lejos = [...hechos].filter(v => v.geo).sort((a, b) => haversine([base.lat, base.lng], [b.geo.lat, b.geo.lng]) - haversine([base.lat, base.lng], [a.geo.lat, a.geo.lng]))[0];
  return {vs, hechos, km: kmTr + kmViaje, kmTr, paises, ciudades, dias, co2, largoV, largaR, alta, lejos, fotos: enV("vfotos").length, lugares: enV("vlugares").filter(l => l.visitado).length, base};
}

/* --- vistas --- */
function tarjetaViaje(v) {
  const n = diasViaje(v), falta = v.inicio && v.inicio > hoy() ? difDias(hoy(), v.inicio) : null, enCurso = v.inicio && v.inicio <= hoy() && (v.fin || v.inicio) >= hoy();
  return `<button class="tv" data-act="v-abrir" data-id="${v.id}">${v.portada ? `<img src="${esc(v.portada)}" alt="">` : `<div class="tv-ph">${MODOS[v.modo]?.[0] || "✈️"}</div>`}
    <div class="tv-txt"><b>${esc(nombreV(v))}</b><small>${v.inicio ? fCorta(v.inicio) + (v.fin && v.fin !== v.inicio ? " – " + fCorta(v.fin) : "") + ` · ${n} día${n === 1 ? "" : "s"}` : "Sin fechas"}</small>
    <span class="chips">${chip(enCurso ? "En curso" : v.estado || "Soñando", enCurso ? "vi" : v.estado === "Hecho" ? "ma" : "ro")}${v.pais || v.geo?.pais ? chip(v.pais || v.geo.pais) : ""}${falta != null ? chip(`en ${falta} días`, "am") : ""}</span></div></button>`;
}
function vViajes() {
  col("viajes").forEach(ubicarViaje);
  if (ui.viaje && viajeA()) return vViajeDetalle(viajeA());
  ui.viaje = null;
  const S = ["Mapa", "Mis viajes", "Estadísticas", "Documentos y maletas"], s = subDe("viajes", S), vs = col("viajes");
  const prox = vs.filter(v => v.inicio && (v.fin || v.inicio) >= hoy()).sort((a, b) => a.inicio.localeCompare(b.inicio))[0];
  const hero = `<section class="hero hero-viaje" ${prox?.portada ? `style="--img:url('${prox.portada}')"` : ""}><div>
    ${prox ? `<h2>${prox.inicio <= hoy() ? "Estás de viaje: " : "Próximo viaje: "}${esc(nombreV(prox))}</h2><p>${fLarga(prox.inicio)}${prox.fin ? " → " + fLarga(prox.fin) : ""}</p>
      ${prox.inicio > hoy() ? `<p class="cuenta-atras">${cuenta(difDias(hoy(), prox.inicio))} días</p>` : `<p class="cuenta-atras">Día ${difDias(prox.inicio, hoy()) + 1}</p>`}` : `<h2>Mis viajes ✈️</h2><p>Planea, registra y recuerda cada viaje.</p>`}
    <div class="fila-btn" style="margin-top:12px">${prox ? `<button class="btn am" data-act="v-abrir" data-id="${prox.id}">Abrir viaje</button>` : ""}${btnNuevo("viajes", "+ Nuevo viaje", prox ? "ro" : "am")}</div></div>
    ${viajesAvisos().length ? `<div class="avisos-c">${viajesAvisos().map(([i, t]) => `<span>${i} ${t}</span>`).join("")}</div>` : ""}</section>`;
  let cuerpo = "";
  if (s === "Mapa") cuerpo = `<section class="t s12 mapa-t"><h2>Mi mapa de viajes</h2>
      <div class="chips capas">${[["viajes", "✈ Viajes"], ["lugares", "📍 Lugares"], ["rutas", "〰 Rutas"], ["fotos", "📷 Fotos"], ["calor", "🔥 Mapa de calor"]].map(([k, t]) => `<button class="chip ${(ui.capas ||= {viajes: 1, lugares: 1, rutas: 1, fotos: 1})[k] ? "vi" : ""}" data-act="v-capa" data-id="${k}">${t}</button>`).join("")}</div>
      <div id="mapa-v" class="mapa grande"></div><p class="sub">Toca un pin para ver el viaje o el lugar. Los mapas que ya viste quedan guardados para usarlos sin datos.</p></section>`;
  else if (s === "Mis viajes") { const orden = [...vs].sort((a, b) => (b.inicio || "9999").localeCompare(a.inicio || "9999")), años = [...new Set(orden.map(v => (v.inicio || "Sin fecha").slice(0, 4)))];
    cuerpo = `<section class="t s12"><h2>Línea de tiempo ${btnNuevo("viajes", "+ Viaje", "mini")}</h2>${orden.length ? años.map(a => `<div class="tl-año"><h3>${a === "Sin " ? "Sin fecha" : a}</h3><div class="tl-viajes">${orden.filter(v => (v.inicio || "Sin fecha").slice(0, 4) === a).map(tarjetaViaje).join("")}</div></div>`).join("") : `<p class="vacio">Crea tu primer viaje: el intercambio a Puebla puede ser el primero 🇲🇽</p>`}</section>`; }
  else if (s === "Estadísticas") cuerpo = vViajesStats();
  else cuerpo = vViajesDocs();
  return hero + subtabs("viajes", S) + cuerpo;
}
function vViajesStats() {
  const años = [...new Set(col("viajes").map(v => (v.inicio || "").slice(0, 4)).filter(Boolean))].sort().reverse(), a = ui.vAño || "";
  const st = statsViajes(a), r = st;
  return `<div class="chips filtro-casa">${["", ...años].map(x => `<button class="chip ${x === a ? "vi" : ""}" data-act="v-año" data-id="${x}">${x || "Siempre"}</button>`).join("")}</div>
  <section class="t s12 am"><h2>${a ? `Tu ${a} en viajes ✨` : "Tus viajes en números"}</h2>
    <div class="rev-cifras">${[[kmTxt(st.km), "recorridos"], [st.paises.size, "países"], [st.ciudades.size, "ciudades"], [st.dias, "días de viaje"], [st.hechos.length, "viajes"], [st.fotos, "fotos"]].map(([n, t]) => `<div><span class="num">${n}</span><small>${t}</small></div>`).join("")}</div>
    ${st.hechos.length ? `<p class="rev-frase" style="text-align:left">${a ? `En ${a} ` : ""}visitaste ${[...st.paises].join(", ") || "nuevos lugares"}${st.lugares ? `, conociste ${st.lugares} lugares` : ""} y pasaste ${st.dias} días viajando. ${st.largoV ? `Tu viaje más largo fue ${esc(nombreV(st.largoV))} (${diasViaje(st.largoV)} días).` : ""}</p>` : `<p class="vacio">Marca tus viajes como «Hecho» para ver aquí tu resumen.</p>`}</section>
  <section class="t s6"><h2>🏆 Récords personales</h2><ul class="lista">
    <li><span class="txt">Viaje más largo</span><span class="der">${r.largoV ? `${esc(nombreV(r.largoV))} · ${diasViaje(r.largoV)} días` : "–"}</span></li>
    <li><span class="txt">Ruta más larga</span><span class="der">${r.largaR ? `${esc(r.largaR.nombre)} · ${kmTxt(r.largaR.dist)}` : "–"}</span></li>
    <li><span class="txt">Mayor altitud</span><span class="der">${r.alta ? `${num(r.alta.maxEle)} m · ${esc(r.alta.nombre)}` : "–"}</span></li>
    <li><span class="txt">Más lejos de ${esc(r.base.nombre)}</span><span class="der">${r.lejos ? `${esc(nombreV(r.lejos))} · ${kmTxt(haversine([r.base.lat, r.base.lng], [r.lejos.geo.lat, r.lejos.geo.lng]))}` : "–"}</span></li>
    <li><span class="txt">Distancia en rutas grabadas</span><span class="der">${kmTxt(r.kmTr)}</span></li></ul></section>
  <section class="t s6 ro"><h2>🌱 Huella de carbono estimada</h2><p class="num" style="font-family:Fredoka;font-size:2.2rem;margin:4px 0">${num(Math.round(st.co2))} kg CO₂</p>
    <p class="sub">Estimación por tipo de transporte: avión ${MODOS["Avión"][1]}, carro ${MODOS.Carro[1]}, bus ${MODOS.Bus[1]} y tren ${MODOS.Tren[1]} kg por km. Caminar o ir en bici: 0. Equivale a unos ${num(Math.round(st.co2 / 21))} árboles absorbiendo CO₂ durante un año.</p></section>
  <section class="t s12"><h2>Días de viaje por año</h2><div class="fig" style="min-height:220px"><canvas id="ch-viajes"></canvas></div></section>`;
}
function vViajesDocs() {
  const D = db.viajeDocs ||= {pasaporte: "", pasaportePais: "", visas: [], vacunas: []}, B = db.viajeBase || {nombre: "Bucaramanga"};
  const mal = db.maletasPl ||= Object.fromEntries(Object.entries(MALETAS_DEF).map(([k, v]) => [k, v.split("|")]));
  return `<section class="t s6"><h2>🛂 Mis documentos</h2>
    <form class="f fg" data-form="v-docs"><label class="campo">Mi pasaporte vence<input type="date" name="pasaporte" value="${D.pasaporte}"></label><label class="campo">País del pasaporte<input name="pasaportePais" value="${esc(D.pasaportePais)}" placeholder="Colombia"></label>
      <label class="campo full">Mi ciudad de origen (para calcular distancias)<input name="base" value="${esc(B.nombre)}"></label><div class="fila-btn full"><button class="btn">Guardar</button></div></form>
    <h3>Visas</h3><ul class="lista">${D.visas.map(x => `<li><span class="txt">${esc(x.pais)}</span><span class="chip ${x.vence && x.vence < masDias(hoy(), 60) ? "vi" : ""}">vence ${x.vence ? fCorta(x.vence) + " " + x.vence.slice(0, 4) : "–"}</span><button class="x" data-act="v-docx" data-k="visas" data-id="${x.id}">✕</button></li>`).join("") || `<li class="vacio">Sin visas registradas</li>`}</ul>
    <form class="f" data-form="v-visa"><input name="pais" placeholder="País de la visa" required><input type="date" name="vence" aria-label="Vence"><button class="btn mini">+</button></form>
    <h3>Vacunas</h3><ul class="lista">${D.vacunas.map(x => `<li><span class="txt">${esc(x.nombre)}${x.fecha ? ` <span class="sub">· ${fCorta(x.fecha)} ${x.fecha.slice(0, 4)}</span>` : ""}</span>${x.refuerzo ? `<span class="chip ${x.refuerzo < masDias(hoy(), 60) ? "vi" : ""}">refuerzo ${fCorta(x.refuerzo)} ${x.refuerzo.slice(0, 4)}</span>` : ""}<button class="x" data-act="v-docx" data-k="vacunas" data-id="${x.id}">✕</button></li>`).join("") || `<li class="vacio">Sin vacunas registradas</li>`}</ul>
    <form class="f" data-form="v-vacuna"><input name="nombre" placeholder="Vacuna" required><input type="date" name="fecha" aria-label="Fecha"><input type="date" name="refuerzo" aria-label="Refuerzo"><button class="btn mini">+</button></form></section>
  <section class="t s6 am"><h2>🧳 Plantillas de maleta</h2><p class="sub">Se cargan en cada viaje según su tipo. Edítalas a tu gusto.</p>
    ${Object.entries(mal).map(([k, its]) => `<details><summary><b>${esc(k)}</b> <span class="sub">(${its.length})</span></summary><textarea data-maleta-pl="${esc(k)}" rows="5">${esc(its.join("\n"))}</textarea></details>`).join("")}
    <form class="f" data-form="v-maleta-pl"><input name="n" placeholder="Nueva plantilla (ej: Intercambio)" required><button class="btn mini">+</button></form></section>`;
}
function viajesAvisos() {
  const a = [], D = db.viajeDocs || {}, prox = col("viajes").filter(v => v.inicio && v.inicio >= hoy()).sort((x, y) => x.inicio.localeCompare(y.inicio));
  if (D.pasaporte) { const fin = prox[0]?.fin || prox[0]?.inicio; if (D.pasaporte < hoy()) a.push(["🛂", "Tu pasaporte está vencido"]); else if (fin && difDias(fin, D.pasaporte) < 183) a.push(["🛂", `Tu pasaporte vence el ${fCorta(D.pasaporte)}: muchos países piden 6 meses de vigencia`]); else if (difDias(hoy(), D.pasaporte) < 240) a.push(["🛂", `Tu pasaporte vence en ${difDias(hoy(), D.pasaporte)} días`]); }
  (D.visas || []).forEach(x => { if (x.vence && x.vence >= hoy() && difDias(hoy(), x.vence) <= 60) a.push(["📑", `La visa de ${x.pais} vence el ${fCorta(x.vence)}`]); });
  (D.vacunas || []).forEach(x => { if (x.refuerzo && x.refuerzo >= hoy() && difDias(hoy(), x.refuerzo) <= 45) a.push(["💉", `Refuerzo de ${x.nombre} el ${fCorta(x.refuerzo)}`]); });
  col("vreservas").filter(r => r.tipo === "Vuelo" && r.fecha && r.fecha >= hoy() && difDias(hoy(), r.fecha) <= 2).forEach(r => a.push(["✈️", `Check-in de ${r.titulo}: ${r.fecha === hoy() ? "hoy" : "ya está abierto o abre pronto"}`]));
  return a;
}
function viajesInicio() {
  const prox = col("viajes").filter(v => v.inicio && (v.fin || v.inicio) >= hoy() && difDias(hoy(), v.inicio) <= 45).sort((a, b) => a.inicio.localeCompare(b.inicio))[0], av = viajesAvisos();
  if (!prox && !av.length) return "";
  return `<section class="t s12 v-inicio"><h2>✈️ ${prox ? (prox.inicio <= hoy() ? `De viaje en ${esc(nombreV(prox))} · día ${difDias(prox.inicio, hoy()) + 1}` : `${esc(nombreV(prox))} en ${difDias(hoy(), prox.inicio)} días`) : "Viajes"} <button class="btn mini" data-act="v-abrir" data-id="${prox?.id || ""}">${prox ? "Abrir" : "Ver"}</button></h2>${av.length ? `<div class="avisos-c">${av.map(([i, t]) => `<span>${i} ${t}</span>`).join("")}</div>` : ""}</section>`;
}

function vViajeDetalle(v) {
  const T = ["Resumen", "Itinerario", "Lugares", "Rutas", "Gastos", "Reservas", "Diario", "Fotos", "Maleta"], t = ui.vTab && T.includes(ui.vTab) ? ui.vTab : "Resumen";
  const n = diasViaje(v), gastos = deV("vgastos", v), total = gastos.reduce((s, g) => s + conv(g.m, g.mon), 0), lug = deV("vlugares", v), tr = deV("vtracks", v), fotos = deV("vfotos", v);
  const enCurso = v.inicio && v.inicio <= hoy() && (v.fin || v.inicio) >= hoy();
  const cab = `<div class="v-cab" ${v.portada ? `style="--img:url('${v.portada}')"` : ""}><button class="btn cl mini" data-act="v-cerrar">‹ Mis viajes</button>
    <div><h2>${esc(nombreV(v))}</h2><p>${v.inicio ? `${fLarga(v.inicio)}${v.fin ? " → " + fLarga(v.fin) : ""} · ${n} día${n === 1 ? "" : "s"}` : "Ponle fechas a tu viaje"}${v.destinos ? " · " + esc(v.destinos) : ""}</p>
    <div class="chips">${chip(enCurso ? `En curso · día ${difDias(v.inicio, hoy()) + 1}` : v.estado || "Soñando", "am")}${v.inicio > hoy() ? chip(`faltan ${difDias(hoy(), v.inicio)} días`, "ro") : ""}${v.modo ? chip(MODOS[v.modo]?.[0] + " " + v.modo) : ""}</div></div>
    <button class="btn am mini" data-act="reg-abrir" data-c="viajes" data-id="${v.id}">✎ Editar</button></div>
    <nav class="subtabs v-tabs">${T.map(x => `<button class="${x === t ? "on" : ""}" data-act="v-tab" data-id="${x}">${x}</button>`).join("")}</nav>`;
  const mapa = (alto = "") => `<div id="mapa-viaje" class="mapa ${alto}"></div>`;
  let c = "";
  if (t === "Resumen") c = `<section class="t s8">${mapa()}<div class="fila-btn" style="margin-top:10px">${tr.length ? `<button class="btn ro mini" data-act="v-play">▶ Reproducir la ruta</button>` : ""}<button class="btn cl mini" data-act="v-pdf">📄 PDF del viaje</button>${tr.length || lug.length ? `<button class="btn cl mini" data-act="v-gpx">⬇ Exportar GPX</button>` : ""}<button class="btn cl mini" data-act="v-ubicar">📍 Ubicar destino</button></div></section>
    <section class="t s4 am"><div class="stats v-stats">
      <div class="stat"><span class="num">${dinero(total)}</span><small>${v.presupuesto ? `de ${dinero(+v.presupuesto)} de presupuesto` : "gastado"}</small></div>
      <div class="stat"><span class="num">${lug.filter(l => l.visitado).length}/${lug.length}</span><small>lugares visitados</small></div>
      <div class="stat"><span class="num">${kmTxt(tr.reduce((s, x) => s + (x.dist || 0), 0))}</span><small>en rutas</small></div>
      <div class="stat"><span class="num">${fotos.length}</span><small>fotos</small></div></div>
      ${v.presupuesto ? `<div class="barra-p ${total > +v.presupuesto ? "pasado" : ""}" style="margin-top:12px"><div style="width:${Math.min(100, pct(total, +v.presupuesto))}%"></div></div>` : ""}
      ${lineas(v.ruta).length ? `<h3>Ruta</h3><ol class="ruta">${lineas(v.ruta).map(p => `<li>${esc(p)}</li>`).join("")}</ol>` : ""}${v.nota ? `<h3>Notas</h3><p>${esc(v.nota)}</p>` : ""}</section>
    ${fotos.length ? `<section class="t s12"><h2>Recuerdos</h2><div class="v-fotos mini">${fotos.slice(0, 12).map(f => `<img src="${f.src}" alt="">`).join("")}</div></section>` : ""}`;
  else if (t === "Itinerario") {
    const dias = v.inicio ? Array.from({length: Math.min(n, 120)}, (_, i) => masDias(v.inicio, i)) : [], res = deV("vreservas", v);
    c = dias.length ? `<section class="t s12"><h2>Día por día</h2><p class="sub">Arrastra los lugares para ordenar las paradas. Asigna lugares a un día desde «Lugares».</p><div class="itin">${dias.map((d, i) => { const ls = lug.filter(l => l.dia === d).sort((a, b) => (a.orden ?? 99) - (b.orden ?? 99) || (a.hora || "99").localeCompare(b.hora || "99")), rs = res.filter(r => r.fecha === d);
      return `<div class="itin-dia ${d === hoy() ? "hoy" : ""}"><h3>Día ${i + 1} <span class="sub">${fecha(d).toLocaleDateString("es", {weekday: "long", day: "numeric", month: "short"})}</span></h3>
        ${rs.map(r => `<div class="itin-res">${T_RES[r.tipo] || "📄"} ${r.hora ? `<b>${r.hora}</b> ` : ""}${esc(r.titulo)}</div>`).join("")}
        <ol class="itin-l" data-sortv="${d}">${ls.map(l => `<li data-id="${l.id}"><span class="asa">⋮⋮</span><span class="pin-mini" style="--c:${(CAT_L[l.cat] || CAT_L.Otro)[1]}">${(CAT_L[l.cat] || CAT_L.Otro)[0]}</span><button class="txt enlace-n" data-act="reg-abrir" data-c="vlugares" data-id="${l.id}">${l.hora ? `<b>${l.hora}</b> ` : ""}${esc(l.nombre)}</button>${check("v-visitado", l.id, l.visitado)}</li>`).join("")}</ol>
        ${lug.filter(l => !l.dia).length ? `<select data-v-asignar="${d}" aria-label="Añadir lugar a este día"><option value="">+ Añadir lugar de mi lista…</option>${lug.filter(l => !l.dia).map(l => `<option value="${l.id}">${esc(l.nombre)}</option>`).join("")}</select>` : ""}
        ${(v.diario || {})[d] ? `<p class="sub">📝 ${esc(v.diario[d].slice(0, 120))}</p>` : ""}</div>`; }).join("")}</div></section>` : `<section class="t s12"><p class="vacio">Ponle fechas al viaje para armar el itinerario día por día.</p></section>`;
  }
  else if (t === "Lugares") { const f = ui.vCat || "Todos", ls = lug.filter(l => f === "Todos" || l.cat === f);
    c = `<section class="t s7">${mapa()}<p class="sub">Toca el mapa para marcar un lugar, o búscalo por nombre.</p></section>
    <section class="t s5"><h2>Lugares por visitar</h2>
      <form class="f" data-form="v-buscar"><input name="q" placeholder="Buscar: Museo Amparo, Cholula…" value="${esc(ui.vBusq || "")}" required><button class="btn mini">Buscar</button></form>
      ${ui.vRes ? `<ul class="lista v-res">${ui.vRes.map((r, i) => `<li><span class="txt"><b>${esc(r.nombre)}</b><br><span class="sub">${esc(r.dir.slice(0, 80))}</span></span><button class="btn mini" data-act="v-res-add" data-id="${i}">+</button></li>`).join("") || `<li class="vacio">Sin resultados</li>`}</ul>` : ""}
      ${ui.vPin ? `<form class="f nuevo-pin" data-form="v-pin"><b>📍 Nuevo lugar en el mapa</b><input name="nombre" placeholder="Nombre del lugar" required><select name="cat">${Object.entries(CAT_L).map(([k, [ic]]) => `<option value="${k}">${ic} ${k}</option>`).join("")}</select><button class="btn mini">Guardar</button><button type="button" class="btn cl mini" data-act="v-pin-x">Cancelar</button></form>` : ""}
      <div class="chips" style="margin:10px 0">${["Todos", ...Object.keys(CAT_L)].map(k => `<button class="chip ${k === f ? "vi" : ""}" data-act="v-cat" data-id="${k}">${k === "Todos" ? "Todos" : CAT_L[k][0] + " " + k}</button>`).join("")}</div>
      <ul class="lista">${ls.map(l => `<li><span class="pin-mini" style="--c:${(CAT_L[l.cat] || CAT_L.Otro)[1]}">${(CAT_L[l.cat] || CAT_L.Otro)[0]}</span><button class="txt enlace-n" data-act="v-centrar" data-id="${l.id}">${esc(l.nombre)}${l.dia ? `<br><span class="sub">${fCorta(l.dia)}${l.hora ? " " + l.hora : ""}</span>` : ""}</button>${check("v-visitado", l.id, l.visitado)}<button class="x" data-act="reg-abrir" data-c="vlugares" data-id="${l.id}" aria-label="Editar">✎</button></li>`).join("") || `<li class="vacio">Tu lista de deseos está vacía</li>`}</ul></section>`; }
  else if (t === "Rutas") { const g = grab && (grab.viaje === v.id || !grab.viaje);
    c = `<section class="t s7">${mapa()}</section>
    <section class="t s5 grabador"><h2>🎙 Grabar ruta con GPS</h2>
      ${g ? `<div id="grab-stats" class="grab-stats"></div><p class="sub">${grab.estado === "grabando" ? "● Grabando… deja la app abierta y la pantalla encendida." : "⏸ En pausa"}</p>
        <div class="fila-btn">${grab.estado === "grabando" ? `<button class="btn am" data-act="g-pausa">⏸ Pausar</button>` : `<button class="btn ro" data-act="g-seguir">▶ Reanudar</button>`}<button class="btn" data-act="g-fin">■ Terminar y guardar</button><button class="btn cl mini" data-act="g-descartar">Descartar</button></div>`
      : `<div class="f"><label class="campo">Transporte<select data-g="modo">${Object.entries(MODOS).map(([k, [ic]]) => `<option value="${k}" ${k === (ui.grabModo || "A pie") ? "selected" : ""}>${ic} ${k}</option>`).join("")}</select></label>
        <label class="campo">Frecuencia del GPS<select data-g="muestreo">${Object.entries(MUESTREO).map(([k, m]) => `<option value="${k}" ${k === (ui.grabMuestreo || "normal") ? "selected" : ""}>${m.txt}</option>`).join("")}</select></label></div>
        <button class="btn ro" data-act="g-inicio" style="margin-top:8px">● Empezar a grabar</button>
        <p class="sub" style="margin-top:8px">En iPhone el GPS solo graba con la app abierta: mantén la pantalla encendida (la app evita que se apague). Si sales, al volver puedes reanudar.</p>`}
      <h3>Importar o exportar</h3><div class="fila-btn"><label class="btn cl mini">⬆ Importar GPX o KML<input type="file" accept=".gpx,.kml,application/gpx+xml,application/vnd.google-earth.kml+xml,text/xml" data-v-import hidden></label>${tr.length || lug.length ? `<button class="btn cl mini" data-act="v-gpx">⬇ Exportar GPX</button>` : ""}</div>
      <h3>Mis rutas</h3><ul class="lista">${tr.map(x => `<li><span class="txt"><b>${MODOS[x.modo]?.[0] || ""} ${esc(x.nombre)}</b><br><span class="sub">${kmTxt(x.dist || 0)} · ${durTxt(x.dur || 0)}${x.vel ? ` · ${(Math.round(x.vel * 10) / 10).toLocaleString("es")} km/h` : ""}${x.sube ? ` · ↗ ${x.sube} m` : ""}${x.maxEle != null ? ` · máx ${x.maxEle} m` : ""}</span></span><button class="btn cl mini" data-act="v-play" data-id="${x.id}">▶</button><button class="x" data-act="reg-abrir" data-c="vtracks" data-id="${x.id}">✎</button></li>`).join("") || `<li class="vacio">Graba o importa tu primera ruta</li>`}</ul></section>`; }
  else if (t === "Gastos") { const por = {}; gastos.forEach(g => por[g.cat || "Otros"] = (por[g.cat || "Otros"] || 0) + conv(g.m, g.mon)); const porDia = {}; gastos.forEach(g => porDia[g.fecha || "—"] = (porDia[g.fecha || "—"] || 0) + conv(g.m, g.mon));
    c = `<section class="t s6"><h2>Nuevo gasto</h2><form class="f" data-form="v-gasto"><input name="c" placeholder="Concepto" required><input name="m" type="number" step="0.01" min="0" inputmode="decimal" placeholder="Monto" required>
      <select name="mon">${MONEDAS.map(([m, f]) => `<option value="${m}" ${m === (ui.monUlt || (v.pais === "México" ? "MXN" : monBase())) ? "selected" : ""}>${f} ${m}</option>`).join("")}</select><select name="cat">${CAT_G.map(x => `<option>${x}</option>`).join("")}</select>
      <input type="date" name="fecha" value="${enCurso ? hoy() : v.inicio || hoy()}"><button class="btn">Añadir</button></form>
      <label class="check-l"><input type="checkbox" class="check" data-act="v-afinanzas" ${v.aFinanzas !== false ? "checked" : ""}> Pasar estos gastos a Finanzas automáticamente</label>
      <div class="cifras" style="margin-top:12px"><div class="cifra"><small><b>Gastado</b></small><span class="num">${dinero(total)}</span></div><div class="cifra"><small><b>Presupuesto</b></small><span class="num">${v.presupuesto ? dinero(+v.presupuesto) : "–"}</span></div><div class="cifra"><small><b>${v.presupuesto ? (total > +v.presupuesto ? "Te pasaste" : "Te queda") : "Por día"}</b></small><span class="num">${v.presupuesto ? dinero(Math.abs(+v.presupuesto - total)) : dinero(n ? total / n : total)}</span></div></div></section>
    <section class="t s6 am"><h2>Por categoría</h2>${Object.keys(por).length ? Object.entries(por).sort((a, b) => b[1] - a[1]).map(([k, m]) => `<div class="cat-fila"><div class="top"><span>${k}</span><span>${dinero(m)}</span></div><div class="barra-p"><div style="width:${pct(m, total)}%"></div></div></div>`).join("") : `<p class="vacio">Sin gastos aún</p>`}
      <h3>Por día</h3><ul class="lista">${Object.entries(porDia).sort().map(([d, m]) => `<li><span class="txt">${d === "—" ? "Sin fecha" : fLarga(d)}</span><span class="der">${dinero(m)}</span></li>`).join("") || `<li class="vacio">—</li>`}</ul></section>
    <section class="t s12"><h2>Todos los gastos</h2><ul class="lista mov">${[...gastos].sort((a, b) => (b.fecha || "").localeCompare(a.fecha || "")).map(g => `<li><span class="chip">${g.fecha ? fCorta(g.fecha) : "—"}</span><span class="txt">${esc(g.c)} <span class="sub">· ${esc(g.cat || "")}</span></span><span class="der neg">−${dinero(g.m, g.mon)}${(g.mon || monBase()) !== monBase() ? `<small class="conv">≈ ${dinero(conv(g.m, g.mon))}</small>` : ""}</span><button class="x" data-act="reg-abrir" data-c="vgastos" data-id="${g.id}">✎</button></li>`).join("") || `<li class="vacio">Sin gastos</li>`}</ul></section>`; }
  else if (t === "Reservas") { const rs = deV("vreservas", v).sort((a, b) => ((a.fecha || "9") + (a.hora || "")).localeCompare((b.fecha || "9") + (b.hora || "")));
    c = `<section class="t s12"><h2>Reservas y documentos <button class="btn mini" data-act="reg-nuevo" data-c="vreservas" data-k="viaje" data-v="${v.id}">+ Reserva</button></h2>
      <div class="reservas">${rs.map(r => `<div class="reserva"><div class="r-ic">${T_RES[r.tipo] || "📄"}</div><div class="r-txt"><b>${esc(r.titulo)}</b><small>${esc(r.tipo || "")}${r.fecha ? ` · ${fLarga(r.fecha)}${r.hora ? " " + r.hora : ""}` : ""}${r.hasta ? ` → ${fCorta(r.hasta)}` : ""}</small>
        ${r.codigo ? `<span class="codigo">${esc(r.codigo)}</span>` : ""}${r.direccion ? `<small>📍 ${esc(r.direccion)}</small>` : ""}${r.precio ? `<small>${dinero(+r.precio, r.moneda)}</small>` : ""}
        ${r.tipo === "Vuelo" && r.fecha && r.fecha >= hoy() ? `<small class="aviso-r">Check-in en línea: suele abrir 24 a 48 h antes (${fCorta(masDias(r.fecha, -2))}–${fCorta(masDias(r.fecha, -1))})</small>` : ""}</div>
        <div class="r-acc">${r.adj ? `<button class="btn cl mini" data-act="v-adj-ver" data-id="${r.id}">📎 Ver</button>` : ""}<label class="btn cl mini">📎 ${r.adj ? "Cambiar" : "Adjuntar"}<input type="file" accept="image/*,application/pdf" data-v-adj="${r.id}" hidden></label><button class="btn mini" data-act="reg-abrir" data-c="vreservas" data-id="${r.id}">✎</button></div></div>`).join("") || `<p class="vacio">Añade vuelos, hoteles, seguros… con su código de confirmación y el PDF o la captura.</p>`}</div>
      <p class="sub">Las horas se guardan en la hora local del lugar, como en tu tiquete: así no se descuadran al cruzar zonas horarias.</p></section>`; }
  else if (t === "Diario") { const dias = v.inicio ? Array.from({length: Math.min(n, 120)}, (_, i) => masDias(v.inicio, i)) : [hoy()];
    c = `<section class="t s12 diario-v"><h2>Diario de viaje</h2>${dias.map((d, i) => `<label class="dv-dia ${d === hoy() ? "hoy" : ""}"><b>Día ${i + 1} · ${fecha(d).toLocaleDateString("es", {weekday: "long", day: "numeric", month: "long"})}</b>
      ${lug.filter(l => l.dia === d).length ? `<span class="sub">${lug.filter(l => l.dia === d).map(l => esc(l.nombre)).join(" · ")}</span>` : ""}<textarea data-vdiario="${d}" placeholder="¿Qué viviste hoy? ¿Qué te sorprendió?">${esc((v.diario || {})[d] || "")}</textarea></label>`).join("")}
      <p class="sub">Para notas de un lugar concreto, ábrelo en «Lugares» y escribe en sus notas.</p></section>`; }
  else if (t === "Fotos") c = `<section class="t s7">${mapa()}</section><section class="t s5"><h2>Fotos del viaje</h2>
      <label class="btn ro">📷 Subir fotos<input type="file" accept="image/jpeg,image/*" multiple data-v-fotos hidden></label>
      <p class="sub" style="margin-top:6px">Leo la ubicación y la fecha de cada foto para ponerla sola en el mapa. En iPhone, al elegirlas toca «Opciones» y activa «Ubicación» para que la incluya.</p>
      <div class="v-fotos">${fotos.map(f => `<figure><img src="${f.src}" alt="" data-act="pantalla" data-modo="vfoto" data-id="${f.id}"><figcaption>${f.lat != null ? "📍" : `<button class="enlace" data-act="v-foto-ubicar" data-id="${f.id}">ubicar</button>`} ${f.fecha ? fCorta(f.fecha) : ""}<button class="enlace" data-act="v-portada" data-id="${f.id}">portada</button><button class="x" data-act="v-foto-x" data-id="${f.id}">✕</button></figcaption></figure>`).join("") || `<p class="vacio">Sin fotos todavía</p>`}</div></section>`;
  else { if (!v.maleta2) { v.maleta2 = lineas(v.maleta).map((t, i) => ({id: uid(), t, ok: !!(db.maleta?.[v.id] || {})[i]})); }
    const its = v.maleta2, ok = its.filter(x => x.ok).length, pl = db.maletasPl || Object.fromEntries(Object.entries(MALETAS_DEF).map(([k, x]) => [k, x.split("|")]));
    c = `<section class="t s8 ro"><h2>Mi maleta <span class="chip">${ok}/${its.length}</span></h2><div class="barra-p"><div style="width:${pct(ok, its.length)}%"></div></div>
      <ul class="lista maleta">${its.map(x => `<li class="${x.ok ? "hecha" : ""}">${check("v-mal", x.id, x.ok)}<span class="txt">${esc(x.t)}</span><button class="x" data-act="v-mal-x" data-id="${x.id}">✕</button></li>`).join("") || `<li class="vacio">Carga una plantilla o añade cosas</li>`}</ul>
      <form class="f" data-form="v-mal"><input name="t" placeholder="Añadir a la maleta" required><button class="btn">+</button></form></section>
    <section class="t s4"><h2>Plantillas</h2><p class="sub">Carga una lista reutilizable según el tipo de viaje.</p>${Object.keys(pl).map(k => `<button class="btn ${k === v.tipo ? "am" : "cl"} mini" style="margin:4px 4px 0 0" data-act="v-mal-pl" data-id="${esc(k)}">+ ${esc(k)}</button>`).join("")}
      <button class="btn cl mini" style="margin-top:12px" data-act="v-mal-guardar">💾 Guardar esta maleta como plantilla</button></section>`; }
  return cab + c;
}

/* --- montaje de mapas y gráficas --- */
MONTAR.viajes = () => {
  const v = viajeA(), sub = subDe("viajes", ["Mapa", "Mis viajes", "Estadísticas", "Documentos y maletas"]);
  if (!v && sub === "Estadísticas" && window.Chart) { const años = [...new Set(col("viajes").map(x => (x.inicio || "").slice(0, 4)).filter(Boolean))].sort();
    graf("ch-viajes", {type: "bar", data: {labels: años, datasets: [{label: "Días de viaje", data: años.map(a => col("viajes").filter(x => (x.inicio || "").startsWith(a) && (x.estado === "Hecho" || (x.fin && x.fin < hoy()))).reduce((s, x) => s + diasViaje(x), 0)), backgroundColor: PAL.ro, borderColor: PAL.ma, borderWidth: 2, borderRadius: 8}]}, options: {maintainAspectRatio: false, plugins: {legend: {display: false}}}}); }
  const id = v ? "mapa-viaje" : sub === "Mapa" ? "mapa-v" : null; if (!id || !document.getElementById(id)) { if (mapaV) { try { mapaV.remove(); } catch {} mapaV = null; } return; }
  cargarLeaflet().then(() => {
    const clave = v ? v.id + "|" + ui.vTab : "global", m = nuevoMapa(id, clave); if (!m) return;
    const cap = ui.capas || {viajes: 1, lugares: 1, rutas: 1, fotos: 1};
    const pts = v ? dibujar(m, {viajes: [v], lugares: deV("vlugares", v), tracks: deV("vtracks", v), fotos: deV("vfotos", v),
        alClick: ui.vTab === "Lugares" ? ll => { ui.vPin = {lat: ll.lat, lng: ll.lng}; pintar(); setTimeout(() => document.querySelector("[data-form=v-pin] input")?.focus(), 50); } : null})
      : dibujar(m, {viajes: cap.viajes ? col("viajes") : [], lugares: cap.lugares ? col("vlugares") : [], tracks: cap.rutas ? col("vtracks") : [], fotos: cap.fotos ? col("vfotos") : [], calor: cap.calor});
    if (ui.vPin && v) L.marker([ui.vPin.lat, ui.vPin.lng], {icon: icono(PAL.ma, "+")}).addTo(m);
    encuadrar(m, pts, clave); if (grab) grabPintar();
    setTimeout(() => m.invalidateSize(), 120);
  }).catch(() => { const el = document.getElementById(id); if (el) el.innerHTML = `<p class="vacio" style="padding:20px">No pude cargar el mapa.</p>`; });
};

/* --- acciones --- */
const archivoA64 = f => new Promise((ok, mal) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = mal; r.readAsDataURL(f); });
function pdfViaje(v) {
  const lug = deV("vlugares", v), gas = deV("vgastos", v), res = deV("vreservas", v), tr = deV("vtracks", v), fotos = deV("vfotos", v), n = diasViaje(v), dias = v.inicio ? Array.from({length: Math.min(n, 120)}, (_, i) => masDias(v.inicio, i)) : [];
  const total = gas.reduce((s, g) => s + conv(g.m, g.mon), 0);
  const html = `<div class="rep-barra"><button class="btn" onclick="print()">🖨️ Imprimir o guardar PDF</button><button class="btn cl" data-act="rep-cerrar">Cerrar</button></div>
  <article class="rep">${v.portada ? `<img src="${v.portada}" style="max-height:260px;width:100%;object-fit:cover;border-radius:8px">` : ""}
    <h1>${esc(nombreV(v))}</h1><p>${v.inicio ? `${fLarga(v.inicio)}${v.fin ? " → " + fLarga(v.fin) : ""} · ${n} días` : ""}${v.destinos ? " · " + esc(v.destinos) : ""}</p>
    ${res.length ? `<h2>Reservas</h2><table>${res.map(r => `<tr><td>${T_RES[r.tipo] || ""} ${esc(r.titulo)}</td><td>${r.fecha ? fCorta(r.fecha) + (r.hora ? " " + r.hora : "") : ""}</td><td>${esc(r.codigo || "")}</td></tr>`).join("")}</table>` : ""}
    ${dias.length ? `<h2>Itinerario</h2>${dias.map((d, i) => { const ls = lug.filter(l => l.dia === d).sort((a, b) => (a.orden ?? 99) - (b.orden ?? 99)); const dd = (v.diario || {})[d]; return ls.length || dd ? `<p><b>Día ${i + 1} · ${fLarga(d)}</b><br>${ls.map(l => `${l.hora ? l.hora + " " : ""}${esc(l.nombre)}`).join(" → ")}${dd ? `<br><i>${esc(dd)}</i>` : ""}</p>` : ""; }).join("")}` : ""}
    ${lug.filter(l => !l.dia).length ? `<h2>Lugares por visitar</h2><ul>${lug.filter(l => !l.dia).map(l => `<li>${esc(l.nombre)} (${esc(l.cat || "")})</li>`).join("")}</ul>` : ""}
    ${tr.length ? `<h2>Rutas</h2><table>${tr.map(x => `<tr><td>${esc(x.nombre)}</td><td>${kmTxt(x.dist || 0)}</td><td>${durTxt(x.dur || 0)}</td><td>${x.sube ? "↗ " + x.sube + " m" : ""}</td></tr>`).join("")}</table>` : ""}
    ${gas.length ? `<h2>Gastos: ${dinero(total)}${v.presupuesto ? ` de ${dinero(+v.presupuesto)}` : ""}</h2><table>${CAT_G.map(cg => { const m = gas.filter(g => (g.cat || "Otros") === cg).reduce((s, g) => s + conv(g.m, g.mon), 0); return m ? `<tr><td>${cg}</td><td>${dinero(m)}</td></tr>` : ""; }).join("")}</table>` : ""}
    ${fotos.length ? `<h2>Fotos</h2><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px">${fotos.slice(0, 24).map(f => `<img src="${f.src}" style="width:100%;aspect-ratio:1;object-fit:cover;border-radius:4px">`).join("")}</div>` : ""}
    <p class="rep-pie">Generado con Hub de Vida.</p></article>`;
  let r = document.getElementById("reporte"); if (!r) { r = document.createElement("div"); r.id = "reporte"; document.body.append(r); }
  r.innerHTML = html; r.hidden = false; document.body.classList.add("con-reporte"); scrollTo(0, 0);
}
Object.assign(ACT, {
  "v-abrir": el => { if (!el.dataset.id) { ir("viajes"); return false; } ui.viaje = el.dataset.id; ui.vTab = "Resumen"; ui.vRes = null; ui.vPin = null; if (actual !== "viajes") { ir("viajes"); return false; } scrollTo(0, 0); },
  "v-cerrar": () => { ui.viaje = null; },
  "v-tab": el => { ui.vTab = el.dataset.id; ui.vPin = null; },
  "v-capa": el => { const c = ui.capas ||= {}; c[el.dataset.id] = !c[el.dataset.id]; ui.vistaMapa = mapaV ? {clave: "global", c: mapaV.getCenter(), z: mapaV.getZoom()} : null; },
  "v-año": el => { ui.vAño = el.dataset.id; },
  "v-cat": el => { ui.vCat = el.dataset.id; },
  "v-ubicar": () => { const v = viajeA(); if (v) { delete v.geo; ubicarViaje(v); aviso("Buscando el destino en el mapa…"); } return false; },
  "v-res-add": el => { const r = ui.vRes?.[+el.dataset.id], v = viajeA(); if (!r || !v) return; col("vlugares").push({id: uid(), viaje: v.id, nombre: r.nombre, lat: r.lat, lng: r.lng, cat: /museum|gallery/.test(r.tipo) ? "Museo" : /restaurant|cafe|bar|food/.test(r.tipo) ? "Comida" : /hotel|hostel/.test(r.tipo) ? "Hospedaje" : /park|peak|beach|nature|water/.test(r.tipo) ? "Naturaleza" : "Otro", pais: r.pais, ciudad: r.ciudad, dia: "", hora: "", visitado: false, nota: ""}); ui.vRes = null; ui.vistaMapa = null; aviso("Añadido a tu lista ✓"); },
  "v-pin-x": () => { ui.vPin = null; },
  "v-visitado": el => { const l = porId(col("vlugares"), el.dataset.id); if (l) l.visitado = !l.visitado; },
  "v-centrar": el => { const l = porId(col("vlugares"), el.dataset.id); if (l?.lat != null && mapaV) { mapaV.setView([l.lat, l.lng], 16); scrollTo({top: 0, behavior: "smooth"}); } return false; },
  "v-play": el => { const v = viajeA(); if (v) { if (ui.vTab !== "Resumen" && ui.vTab !== "Rutas") { ui.vTab = "Resumen"; pintar(); } setTimeout(() => reproducir(v, el.dataset.id), 700); } return false; },
  "v-gpx": () => { const v = viajeA(); if (v) descargar(`${nombreV(v).replace(/[^\p{L}\d]+/gu, "-")}.gpx`, gpxDe(v), "application/gpx+xml"); return false; },
  "v-pdf": () => { const v = viajeA(); if (v) pdfViaje(v); return false; },
  "v-afinanzas": el => { const v = viajeA(); if (v) v.aFinanzas = v.aFinanzas === false; },
  "v-portada": el => { const f = porId(col("vfotos"), el.dataset.id), v = viajeA(); if (f && v) { v.portada = f.src; aviso("Portada actualizada"); } },
  "v-foto-x": el => doble(el, "¿Quitar?", () => { db.c.vfotos = col("vfotos").filter(f => f.id !== el.dataset.id); guardar(); pintar(); }),
  "v-foto-ubicar": el => { ui.fotoUbicar = el.dataset.id; aviso("Toca en el mapa dónde tomaste la foto"); if (mapaV) mapaV.once("click", e => { const f = porId(col("vfotos"), ui.fotoUbicar); if (f) { f.lat = e.latlng.lat; f.lng = e.latlng.lng; guardar(); pintar(); } }); return false; },
  "v-adj-ver": el => { const r = porId(col("vreservas"), el.dataset.id); if (!r?.adj) return false; fetch(r.adj).then(x => x.blob()).then(b => { const u = URL.createObjectURL(b); window.open(u, "_blank") || (location.href = u); }); return false; },
  "v-mal": el => { const v = viajeA(), x = v && (v.maleta2 || []).find(i => i.id === el.dataset.id); if (x) x.ok = !x.ok; },
  "v-mal-x": el => { const v = viajeA(); if (v) v.maleta2 = (v.maleta2 || []).filter(i => i.id !== el.dataset.id); },
  "v-mal-pl": el => { const v = viajeA(), pl = (db.maletasPl || {})[el.dataset.id] || (MALETAS_DEF[el.dataset.id] || "").split("|"); if (!v) return; const ya = new Set((v.maleta2 ||= []).map(i => i.t.toLowerCase())); pl.filter(t => t && !ya.has(t.toLowerCase())).forEach(t => v.maleta2.push({id: uid(), t, ok: false})); aviso("Plantilla cargada"); },
  "v-mal-guardar": () => { const v = viajeA(); if (!v) return; const k = v.tipo || nombreV(v); (db.maletasPl ||= {})[k] = (v.maleta2 || []).map(i => i.t); aviso(`Guardada como plantilla «${k}»`); },
  "v-docx": el => { const D = db.viajeDocs; D[el.dataset.k] = D[el.dataset.k].filter(x => x.id !== el.dataset.id); },
  "g-inicio": () => { grabIniciar(); return false; },
  "g-pausa": () => { grabPausar(); },
  "g-seguir": () => { grabIniciar(); return false; },
  "g-fin": () => { grabTerminar(); },
  "g-descartar": el => doble(el, "¿Seguro?", () => { grabPausar(); grab = null; localStorage.removeItem(GRAB_K); pintar(); })
});
Object.assign(FORM, {
  "v-buscar": d => { ui.vBusq = d.q; geocodificar(d.q).then(r => { ui.vRes = r; pintar(); }).catch(() => { aviso("Sin conexión para buscar lugares"); }); },
  "v-pin": d => { const v = viajeA(); if (!v || !ui.vPin) return; col("vlugares").push({id: uid(), viaje: v.id, nombre: d.nombre.trim(), cat: d.cat, lat: ui.vPin.lat, lng: ui.vPin.lng, dia: "", hora: "", visitado: false, nota: ""}); ui.vPin = null; aviso("Lugar guardado 📍"); },
  "v-gasto": d => { const v = viajeA(), m = parseFloat(String(d.m).replace(",", ".")); if (!v || !(m > 0)) return; ui.monUlt = d.mon; col("vgastos").push({id: uid(), viaje: v.id, c: d.c.trim(), m, mon: d.mon, cat: d.cat, fecha: d.fecha}); },
  "v-mal": d => { const v = viajeA(); if (v && d.t.trim()) (v.maleta2 ||= []).push({id: uid(), t: d.t.trim(), ok: false}); },
  "v-docs": d => { const D = db.viajeDocs ||= {visas: [], vacunas: []}; D.pasaporte = d.pasaporte; D.pasaportePais = d.pasaportePais.trim();
    const nb = d.base.trim(); if (nb && nb !== (db.viajeBase?.nombre)) geocodificar(nb, 1).then(r => { if (r[0]) { db.viajeBase = {nombre: nb, lat: r[0].lat, lng: r[0].lng}; guardar(); aviso("Ciudad de origen guardada"); } }).catch(() => {}); aviso("Guardado"); },
  "v-visa": d => { (db.viajeDocs.visas ||= []).push({id: uid(), pais: d.pais.trim(), vence: d.vence}); },
  "v-vacuna": d => { (db.viajeDocs.vacunas ||= []).push({id: uid(), nombre: d.nombre.trim(), fecha: d.fecha, refuerzo: d.refuerzo}); },
  "v-maleta-pl": d => { (db.maletasPl ||= {})[d.n.trim()] = []; }
});
document.addEventListener("change", async e => {
  const t = e.target;
  if (t.dataset.g) { if (t.dataset.g === "modo") ui.grabModo = t.value; else ui.grabMuestreo = t.value; }
  if (t.dataset.vAsignar && t.value) { const l = porId(col("vlugares"), t.value); if (l) { l.dia = t.dataset.vAsignar; l.orden = 99; guardar(); pintar(); } }
  if (t.matches?.("[data-v-fotos]") && t.files.length) { const v = viajeA(); if (v) { aviso("Procesando fotos…"); await subirFotos([...t.files], v); } }
  if (t.matches?.("[data-v-import]") && t.files[0]) { const v = viajeA(), f = t.files[0]; try { const r = leerRutas(await f.text(), f.name);
      r.tracks.forEach(x => { const segs = x.segs.filter(s => s.length > 1); if (segs.length) col("vtracks").push({id: uid(), viaje: v.id, nombre: x.nombre, modo: "A pie", segs, ...statsTrack(segs), fecha: hoy()}); });
      r.puntos.forEach(p => col("vlugares").push({id: uid(), viaje: v.id, nombre: p.nombre, lat: p.lat, lng: p.lng, cat: "Otro", dia: "", hora: "", visitado: false, nota: ""}));
      guardar(); ui.vistaMapa = null; pintar(); aviso(`Importado: ${r.tracks.length} ruta(s) y ${r.puntos.length} punto(s)`); } catch { aviso("No pude leer ese archivo"); } }
  if (t.dataset.vAdj && t.files[0]) { const r = porId(col("vreservas"), t.dataset.vAdj), f = t.files[0]; if (!r) return;
    if (f.type.startsWith("image/")) r.adj = await reducirImg(f, 1600, .8); else if (f.size > 1.5e6) return aviso("El PDF pesa más de 1,5 MB: mejor sube una captura"); else r.adj = await archivoA64(f);
    guardar(); pintar(); aviso("Adjunto guardado 📎"); }
  if (t.dataset.maletaPl) { (db.maletasPl ||= {})[t.dataset.maletaPl] = lineas(t.value); guardar(); }
});
document.addEventListener("input", e => { const t = e.target; if (t.dataset.vdiario) { const v = viajeA(); if (v) { (v.diario ||= {})[t.dataset.vdiario] = t.value; guardarLuego(); } } });
function montarItinerario() {
  if (!window.Sortable) return;
  document.querySelectorAll("ol[data-sortv]").forEach(ol => Sortable.create(ol, {animation: 160, handle: ".asa", group: "itin", ghostClass: "fantasma",
    onEnd: ev => { document.querySelectorAll("ol[data-sortv]").forEach(o => [...o.children].forEach((li, i) => { const l = porId(col("vlugares"), li.dataset.id); if (l) { l.dia = o.dataset.sortv; l.orden = i; } })); guardar(); }}));
}
{ const m0 = MONTAR.viajes; MONTAR.viajes = () => { m0(); montarItinerario(); }; }
function eventosViajes() {
  const ev = [];
  col("vreservas").forEach(r => { if (!r.fecha) return; const ini = r.hora ? new Date(`${r.fecha}T${r.hora}`) : fecha(r.fecha), fin = new Date(ini); if (r.hora) fin.setHours(fin.getHours() + 1); else fin.setDate(fin.getDate() + 1);
    ev.push({id: `x|vreservas|${r.id}`, title: `${T_RES[r.tipo] || "📄"} ${r.titulo}`, start: ini, end: fin, allDay: !r.hora, backgroundColor: PAL.ma, textColor: PAL.cr});
    if (r.tipo === "Vuelo") { const d = masDias(r.fecha, -1), f2 = fecha(d); f2.setDate(f2.getDate() + 1); ev.push({id: `x|vreservas|${r.id}|ci`, title: `✈️ Check-in: ${r.titulo}`, start: fecha(d), end: f2, allDay: true, backgroundColor: PAL.am, textColor: PAL.ma}); } });
  col("vlugares").forEach(l => { if (!l.dia) return; const ini = l.hora ? new Date(`${l.dia}T${l.hora}`) : fecha(l.dia), fin = new Date(ini); if (l.hora) fin.setHours(fin.getHours() + 1); else fin.setDate(fin.getDate() + 1);
    ev.push({id: `x|vlugares|${l.id}`, title: `${(CAT_L[l.cat] || CAT_L.Otro)[0]} ${l.nombre}`, start: ini, end: fin, allDay: !l.hora, backgroundColor: PAL.cr, textColor: PAL.ma}); });
  const D = db.viajeDocs || {}; if (D.pasaporte) { const f2 = fecha(D.pasaporte); f2.setDate(f2.getDate() + 1); ev.push({id: "x|viajes||pasaporte", title: "🛂 Vence mi pasaporte", start: fecha(D.pasaporte), end: f2, allDay: true, backgroundColor: PAL.vi, textColor: PAL.cr}); }
  return ev;
}
VISTAS.viajes = vViajes;
{ let ch = false; col("viajes").forEach(v => { if (+v.gastado > 0 && !v._migG) { col("vgastos").push({id: "mig-" + v.id, viaje: v.id, c: "Gastos registrados antes", m: +v.gastado, mon: monBase(), cat: "Otros", fecha: v.inicio || ""}); v._migG = 1; ch = true; } }); if (ch) guardar(); }
{ const ph = pantallaHTML; pantallaHTML = () => { const p = pantalla;
  if (p?.modo !== "vfoto") return ph();
  const f0 = porId(col("vfotos"), p.id); if (!f0) return ""; const l = col("vfotos").filter(f => f.viaje === f0.viaje), i = l.indexOf(f0), ant = l[i - 1], sig = l[i + 1];
  return `<div class="pantalla tema-noche pt-mood"><div class="pt-barra"><button class="btn cl mini" data-act="pantalla-cerrar">✕ Salir</button><span class="sp"></span>${ant ? `<button class="btn cl mini" data-act="pantalla" data-modo="vfoto" data-id="${ant.id}">‹</button>` : ""}<span class="chip">${i + 1} de ${l.length}</span>${sig ? `<button class="btn cl mini" data-act="pantalla" data-modo="vfoto" data-id="${sig.id}">›</button>` : ""}</div>
    <figure><img src="${esc(f0.src)}" alt="">${f0.fecha || f0.nota ? `<figcaption>${f0.fecha ? fLarga(f0.fecha) : ""} ${esc(f0.nota || "")}</figcaption>` : ""}</figure></div>`; }; }
{ const r0 = FORM.reg; FORM.reg = (d, f) => { const pre = !f.dataset.id && regAbierto?.preset, l = col(f.dataset.c), n = l.length; const out = r0(d, f);
  if (pre && l.length > n) { const nombres = new Set(DEF[f.dataset.c].campos.map(k => k.n)), r = l[l.length - 1]; Object.entries(pre).forEach(([k, v]) => { if (!nombres.has(k) && r[k] == null) r[k] = v; }); }
  return out; }; }
if (!CATS_G.includes("Viajes")) CATS_G.splice(CATS_G.length - 1, 0, "Viajes");
function finanzasViajes(quiero) {
  col("vgastos").forEach(g => { const v = porId(col("viajes"), g.viaje); if (!v || v.aFinanzas === false || !(+g.m > 0)) return;
    quiero.set("viaje:" + g.id, {tipo: "gasto", c: `${nombreV(v)}: ${g.c}`, m: +g.m, mon: g.mon || monBase(), cat: "Viajes", d: g.fecha || v.inicio || hoy()}); });
}

/* =========================================================
   v10: GIMNASIO EN CASA (rutinas por zona, equipo y tiempo)
   ========================================================= */
const EQUIPO = {silla: "🪑 Silla o sofá", pared: "🧱 Pared", toalla: "🧻 Toalla", peso: "🎒 Botellas o mochila con libros", mancuernas: "🏋 Mancuernas", banda: "➰ Banda elástica", mat: "🧘 Tapete o colchoneta", escalon: "🪜 Escalón o escalera"};
const ZONAS = {gluteos: "🍑 Glúteos", piernas: "🦵 Piernas", core: "🔥 Abdomen y core", espalda: "🧍 Espalda y postura", pecho: "💪 Pecho", brazos: "💪 Brazos", hombros: "🤸 Hombros", cardio: "❤️ Cardio", movilidad: "🧘 Movilidad"};
// [id, nombre, zonas, equipo (o ""), nivel 1-3, cómo hacerlo, unilateral]
const EJ = [
  ["sentadilla", "Sentadilla", "piernas gluteos", "", 1, "Pies al ancho de caderas, baja como si te sentaras atrás, rodillas en línea con los pies, pecho arriba. ~12-15 reps."],
  ["sent-sumo", "Sentadilla sumo", "gluteos piernas", "", 1, "Pies más abiertos y puntas hacia fuera. Baja recto y aprieta glúteos al subir."],
  ["sent-pulso", "Sentadilla con pulsos", "piernas gluteos", "", 2, "Quédate abajo en sentadilla y haz rebotes cortos sin subir del todo."],
  ["sent-salto", "Sentadilla con salto", "piernas cardio gluteos", "", 3, "Sentadilla y salta explosivo; aterriza suave con rodillas flexionadas."],
  ["sent-peso", "Sentadilla goblet con peso", "piernas gluteos", "peso", 2, "Sostén la botella o mochila pegada al pecho y haz sentadillas controladas."],
  ["sent-silla", "Sentarse y levantarse de la silla", "piernas gluteos", "silla", 1, "Siéntate apenas tocando la silla y levántate empujando con talones. Ideal para empezar."],
  ["zancada", "Zancada atrás alternada", "piernas gluteos", "", 1, "Da un paso atrás y baja la rodilla casi al piso; vuelve y cambia de pierna.", 0],
  ["zancada-lat", "Zancada lateral", "piernas gluteos", "", 2, "Paso amplio al lado, flexiona esa rodilla y lleva la cadera atrás. Alterna."],
  ["bulgara", "Sentadilla búlgara", "gluteos piernas", "silla", 2, "Pie de atrás sobre la silla; baja recto con el peso en la pierna de adelante.", 1],
  ["puente", "Puente de glúteo", "gluteos core", "", 1, "Boca arriba, rodillas dobladas; sube la cadera apretando glúteos 1 segundo arriba."],
  ["puente-1", "Puente a una pierna", "gluteos core", "", 2, "Como el puente, pero con una pierna estirada al aire.", 1],
  ["hip-thrust", "Hip thrust en el sofá", "gluteos", "silla", 2, "Espalda alta apoyada en el borde del sofá; sube la cadera hasta quedar recta. Con peso en la cadera si puedes."],
  ["patada", "Patada de glúteo en cuadrupedia", "gluteos", "", 1, "En cuatro apoyos, lleva una pierna doblada hacia el techo sin arquear la espalda.", 1],
  ["fire", "Abducción en cuadrupedia (fire hydrant)", "gluteos", "", 1, "En cuatro apoyos, abre la rodilla hacia el lado manteniéndola doblada.", 1],
  ["clam", "Almeja (clamshell)", "gluteos", "", 1, "De lado, rodillas dobladas; abre la rodilla de arriba sin mover la cadera. Con banda, mejor.", 1],
  ["abd-lat", "Elevación lateral de pierna", "gluteos piernas", "", 1, "Acostada de lado, sube la pierna de arriba recta y baja lento.", 1],
  ["banda-camina", "Caminata lateral con banda", "gluteos", "banda", 1, "Banda sobre las rodillas o tobillos; semisentadilla y pasos laterales sin juntar pies."],
  ["peso-muerto", "Peso muerto rumano", "gluteos piernas espalda", "peso", 2, "Rodillas suaves, lleva la cadera atrás bajando el peso por las piernas con la espalda recta."],
  ["pm-1", "Peso muerto a una pierna", "gluteos piernas core", "", 2, "Inclina el torso mientras una pierna va atrás recta, como una T. Equilibrio y glúteo.", 1],
  ["step-up", "Subir al escalón", "piernas gluteos cardio", "escalon", 1, "Sube con un pie empujando con el talón y baja controlado. Alterna."],
  ["gemelos", "Elevación de talones", "piernas", "", 1, "De pie (si puedes, en el borde de un escalón), sube en puntas y baja lento."],
  ["pared-sent", "Sentadilla isométrica en la pared", "piernas gluteos", "pared", 1, "Espalda en la pared, rodillas a 90°. Aguanta."],
  ["plancha", "Plancha", "core hombros", "", 1, "Antebrazos bajo los hombros, cuerpo recto, aprieta abdomen y glúteos."],
  ["plancha-lat", "Plancha lateral", "core", "", 2, "Sobre un antebrazo, cadera arriba en línea. Cambia de lado a la mitad.", 1],
  ["plancha-toque", "Plancha con toque de hombro", "core hombros", "", 2, "En plancha alta, toca el hombro contrario sin balancear la cadera."],
  ["escalador", "Escaladores", "core cardio", "", 2, "En plancha alta, lleva rodillas al pecho alternando rápido."],
  ["dead-bug", "Bicho muerto (dead bug)", "core", "", 1, "Boca arriba, brazos y rodillas arriba; estira brazo y pierna contrarios sin despegar la espalda baja."],
  ["crunch", "Crunch abdominal", "core", "", 1, "Rodillas dobladas, despega hombros del piso exhalando. Cuello relajado."],
  ["bici", "Bicicleta abdominal", "core", "", 2, "Codo hacia la rodilla contraria alternando, lento y controlado."],
  ["piernas-elev", "Elevación de piernas", "core", "", 2, "Boca arriba, piernas rectas; súbelas y bájalas sin tocar el piso. Manos bajo la cadera."],
  ["hollow", "Hollow hold", "core", "", 3, "Boca arriba, espalda baja pegada, hombros y piernas despegados. Aguanta."],
  ["superman", "Superman", "espalda gluteos", "", 1, "Boca abajo, sube brazos y piernas a la vez, aguanta 2 segundos y baja."],
  ["ytw", "Y-T-W boca abajo", "espalda hombros", "", 1, "Boca abajo, sube los brazos formando Y, luego T, luego W apretando omóplatos."],
  ["bird-dog", "Bird dog", "core espalda", "", 1, "En cuatro apoyos, estira brazo y pierna contrarios; alterna sin mover la cadera."],
  ["remo-toalla", "Remo con toalla en la puerta", "espalda brazos", "toalla", 1, "Toalla alrededor de la manija de una puerta firme; inclínate atrás y tira llevando codos atrás."],
  ["remo-peso", "Remo inclinada con peso", "espalda brazos", "peso", 1, "Torso inclinado y espalda recta; sube las botellas o mochila hacia la cadera."],
  ["remo-banda", "Remo con banda", "espalda brazos", "banda", 1, "Banda anclada o en los pies; tira llevando los codos atrás y abre el pecho."],
  ["face-pull", "Apertura con banda (pull apart)", "espalda hombros", "banda", 1, "Banda frente al pecho con brazos rectos; ábrela juntando omóplatos."],
  ["angel", "Ángeles en la pared", "espalda hombros movilidad", "pared", 1, "Espalda en la pared, brazos en W; súbelos y bájalos sin despegar."],
  ["flexion-pared", "Flexiones en la pared", "pecho brazos", "pared", 1, "Manos en la pared, cuerpo recto; acerca el pecho y empuja."],
  ["flexion-rod", "Flexiones con rodillas", "pecho brazos core", "", 1, "Rodillas apoyadas, cuerpo recto de rodillas a cabeza; baja el pecho."],
  ["flexion", "Flexiones", "pecho brazos core", "", 3, "Plancha alta, codos a 45°, baja el pecho casi al piso."],
  ["flexion-inc", "Flexiones inclinadas en la silla", "pecho brazos", "silla", 1, "Manos en el borde de la silla o sofá firme; baja el pecho."],
  ["fondos", "Fondos de tríceps en la silla", "brazos", "silla", 1, "Manos en el borde, baja doblando codos hacia atrás y sube."],
  ["biceps-peso", "Curl de bíceps", "brazos", "peso", 1, "Codos pegados al cuerpo, sube las botellas o mancuernas y baja lento."],
  ["biceps-banda", "Curl de bíceps con banda", "brazos", "banda", 1, "Pisa la banda y sube las manos sin mover los codos."],
  ["press-hombro", "Press de hombros", "hombros brazos", "peso", 1, "Botellas a la altura de los hombros; empuja arriba sin arquear la espalda."],
  ["elev-lat", "Elevaciones laterales", "hombros", "peso", 1, "Brazos a los lados con codos suaves; sube hasta la altura de los hombros."],
  ["pike", "Flexión pica", "hombros brazos", "", 3, "Cadera arriba en V invertida, dobla codos llevando la cabeza al piso."],
  ["circulos", "Círculos de brazos", "hombros movilidad", "", 1, "Brazos estirados a los lados, círculos pequeños hacia adelante y luego atrás."],
  ["triceps-ext", "Extensión de tríceps", "brazos", "peso", 1, "Una botella con ambas manos detrás de la cabeza; estira los brazos arriba."],
  ["jacks", "Jumping jacks", "cardio", "", 1, "Salta abriendo piernas y brazos; versión suave: paso lateral sin saltar."],
  ["rodillas", "Rodillas al pecho", "cardio core", "", 2, "Corre en el sitio subiendo rodillas a la altura de la cadera."],
  ["talones", "Talones al glúteo", "cardio piernas", "", 1, "Trota en el sitio llevando talones a los glúteos."],
  ["burpee", "Burpee", "cardio piernas pecho", "", 3, "Baja, pies atrás a plancha, vuelve y salta. Versión suave: sin salto y caminando los pies."],
  ["skater", "Saltos de patinador", "cardio piernas gluteos", "", 2, "Salta de lado a lado aterrizando en una pierna."],
  ["boxeo", "Golpes de boxeo", "cardio hombros core", "", 1, "Postura de guardia, golpes rápidos al frente girando el torso."],
  ["gato", "Gato-vaca", "movilidad espalda", "", 1, "En cuatro apoyos, arquea y redondea la espalda con la respiración."],
  ["cadera-circ", "Círculos de cadera", "movilidad", "", 1, "De pie, manos en la cintura, círculos amplios en ambos sentidos."],
  ["mundo", "El estiramiento más grande del mundo", "movilidad piernas", "", 1, "Zancada adelante, mano al piso por dentro del pie y gira el torso abriendo el brazo al techo.", 1],
  ["perro", "Perro boca abajo", "movilidad piernas hombros", "", 1, "Cadera arriba en V invertida, talones hacia el piso, pedalea suave."],
  ["cobra", "Cobra", "movilidad espalda core", "", 1, "Boca abajo, empuja el pecho arriba con las manos, hombros lejos de las orejas."],
  ["nino", "Postura del niño", "movilidad espalda", "", 1, "Rodillas abiertas, glúteos a los talones y brazos largos al frente. Respira."],
  ["isquio", "Estiramiento de isquiotibiales", "movilidad piernas", "", 1, "Sentada con una pierna estirada, inclínate desde la cadera hacia el pie.", 1],
  ["paloma", "Paloma (glúteo)", "movilidad gluteos", "", 1, "Una pierna doblada al frente y la otra estirada atrás; inclínate suave.", 1],
  ["cuadriceps", "Estiramiento de cuádriceps", "movilidad piernas", "", 1, "De pie, lleva el talón al glúteo sosteniendo el pie.", 1],
  ["pecho-est", "Estiramiento de pecho en la pared", "movilidad pecho hombros", "pared", 1, "Antebrazo en la pared y gira el cuerpo hacia el lado contrario.", 1],
  ["torsion", "Torsión acostada", "movilidad espalda", "", 1, "Boca arriba, rodillas a un lado y mirada al otro.", 1],
  ["cuello", "Movilidad de cuello y hombros", "movilidad hombros", "", 1, "Inclina la cabeza a cada lado y haz círculos de hombros hacia atrás."]
].map(([id, n, z, eq, niv, como, uni]) => ({id, n, z: z.split(" "), eq, niv, como, uni: !!uni}));
const EJ_ID = Object.fromEntries(EJ.map(e => [e.id, e]));
const FOCOS = {"Glúteos y piernas": {gluteos: 4, piernas: 3, core: 1}, "Abdomen y core": {core: 5, gluteos: 1, cardio: 1}, "Espalda y postura": {espalda: 5, hombros: 2, core: 2},
  "Brazos y hombros": {brazos: 4, hombros: 4, pecho: 2}, "Pecho y brazos": {pecho: 4, brazos: 4, core: 1}, "Cuerpo completo": {piernas: 2, gluteos: 2, core: 2, espalda: 2, pecho: 1, brazos: 1, hombros: 1, cardio: 1},
  "Cardio y resistencia": {cardio: 5, piernas: 1, core: 1}, "Movilidad y estiramiento": {movilidad: 6}};
const NIVELES = {Principiante: {w: 30, r: 20, niv: 1}, Intermedio: {w: 40, r: 20, niv: 2}, Avanzada: {w: 45, r: 15, niv: 3}};
// Rutinas clave (curadas)
const RUTINAS = [
  {id: "r-gluteo", n: "Glúteos de acero sin equipo", min: 20, foco: "Glúteos y piernas", ej: ["puente", "sentadilla", "patada", "fire", "zancada", "sent-sumo", "puente-1", "abd-lat"]},
  {id: "r-gluteo-sofa", n: "Glúteo con sofá", min: 25, foco: "Glúteos y piernas", ej: ["hip-thrust", "bulgara", "sent-silla", "clam", "puente-1", "zancada-lat"]},
  {id: "r-abs10", n: "Abdomen exprés", min: 10, foco: "Abdomen y core", ej: ["dead-bug", "crunch", "plancha", "bici", "plancha-lat"]},
  {id: "r-core", n: "Core fuerte y cintura", min: 20, foco: "Abdomen y core", ej: ["plancha", "dead-bug", "bici", "plancha-lat", "escalador", "piernas-elev", "bird-dog", "hollow"]},
  {id: "r-postura", n: "Postura para días de estudio", min: 15, foco: "Espalda y postura", ej: ["gato", "ytw", "superman", "bird-dog", "angel", "remo-toalla", "cobra"]},
  {id: "r-brazos", n: "Brazos y hombros con botellas", min: 20, foco: "Brazos y hombros", ej: ["press-hombro", "biceps-peso", "fondos", "elev-lat", "remo-peso", "triceps-ext", "flexion-inc"]},
  {id: "r-hiit", n: "Cardio quema en 15", min: 15, foco: "Cardio y resistencia", ej: ["jacks", "sentadilla", "escalador", "skater", "rodillas", "boxeo"]},
  {id: "r-full", n: "Cuerpo completo 30", min: 30, foco: "Cuerpo completo", ej: ["sentadilla", "flexion-rod", "puente", "remo-toalla", "zancada", "plancha", "superman", "jacks"]},
  {id: "r-dormir", n: "Estiramiento para dormir", min: 10, foco: "Movilidad y estiramiento", ej: ["nino", "gato", "torsion", "paloma", "isquio", "cuello"], suave: 1},
  {id: "r-periodo", n: "Suave para días de periodo", min: 15, foco: "Movilidad y estiramiento", ej: ["cadera-circ", "gato", "puente", "bird-dog", "nino", "paloma", "torsion"], suave: 1},
  {id: "r-viaje", n: "Rutina de hotel o viaje", min: 15, foco: "Cuerpo completo", ej: ["sentadilla", "flexion-rod", "zancada", "plancha", "puente", "jacks"]}
];
const gymC = () => db.gym ||= {foco: ["Glúteos y piernas", "Abdomen y core"], equipo: ["silla", "pared", "toalla", "peso", "mat"], min: 20, nivel: "Principiante", dias: [1, 3, 5], ciclo: true, variante: 0};
Object.assign(DEF, {entrenos: {uno: "entreno", tit: "nombre", campos: [F("nombre", "Rutina", "text", {req: 1}), F("fecha", "Fecha", "date", {def: hoy}), F("min", "Minutos", "num"),
  F("foco", "Enfoque", "sel", {o: Object.keys(FOCOS)}), F("sensacion", "¿Cómo te sentiste?", "sel", {o: ["😫 Muy duro", "😮‍💨 Duro", "🙂 Bien", "😄 Genial", "🔥 Me sobró energía"]}), F("nota", "Notas", "area", {rows: 2})]}});
const azar = s => { let h = 1779033703 ^ s.length; for (let i = 0; i < s.length; i++) { h = Math.imul(h ^ s.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; } return () => { h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; };
const puedo = (e, G) => !e.eq || G.equipo.includes(e.eq) || (e.eq === "peso" && G.equipo.includes("mancuernas"));
function faseGym() {
  const G = gymC(); if (!G.ciclo || typeof cicS !== "function") return null;
  try { const S = cicS(); if (!S.ps?.length) return null; const F0 = faseDe(hoy(), S); if (!F0) return null;
    return {men: ["🌸", "Estás en tu periodo: hoy mejor algo suave, movilidad o fuerza ligera. Escucha a tu cuerpo.", -1], fol: ["🌱", "Fase folicular: buena energía para subir intensidad y probar algo nuevo.", 1], ovu: ["⚡", "Ovulación: sueles tener más fuerza; buen día para un reto, cuidando las rodillas.", 1], fer: ["⚡", "Energía alta por estos días: aprovecha para entrenar fuerte.", 1], lut: ["🍂", "Fase lútea: fuerza moderada y más descanso entre series; es normal sentirte más cansada.", 0]}[F0.f] || null; } catch { return null; }
}
function focoDeHoy(d = hoy()) {
  const G = gymC(), dow = fecha(d).getDay(), dias = [...G.dias].sort(), i = dias.indexOf(dow);
  if (i < 0) return null; const ciclo = [...G.foco, ...(G.foco.length < 3 ? ["Cuerpo completo"] : [])]; return ciclo[i % ciclo.length] || "Cuerpo completo";
}
function generar(foco, min, variante = 0) {
  const G = gymC(), base = NIVELES[G.nivel] || NIVELES.Principiante, fz = faseGym(), ajuste = fz ? fz[2] : 0;
  const niv = Math.max(1, Math.min(3, base.niv + (ajuste < 0 ? -1 : 0))), w = base.w + (ajuste < 0 ? -5 : 0), r = base.r + (ajuste < 0 ? 10 : ajuste === 0 && fz ? 5 : 0);
  const rnd = azar(`${hoy()}|${foco}|${min}|${variante}|${G.nivel}`), pesos = FOCOS[foco] || FOCOS["Cuerpo completo"];
  const ok = EJ.filter(e => puedo(e, G) && e.niv <= niv);
  const elegir = (lista, n, peso) => { const pool = lista.map(e => ({e, p: peso(e) * (0.5 + rnd())})).filter(x => x.p > 0).sort((a, b) => b.p - a.p), out = [], prim = {};
    for (const {e} of pool) { if (out.length >= n) break; if ((prim[e.z[0]] || 0) >= Math.ceil(n / 2)) continue; out.push(e); prim[e.z[0]] = (prim[e.z[0]] || 0) + 1; } return out; };
  const esMov = foco === "Movilidad y estiramiento";
  const cal = elegir(ok.filter(e => e.z.includes("movilidad") || (e.z.includes("cardio") && e.niv === 1)), min <= 10 ? 2 : 3, e => 1 + (e.z.includes("cardio") ? 1 : 0));
  const nEj = esMov ? Math.min(10, Math.max(5, Math.round(min / 1.5))) : min <= 10 ? 4 : min <= 20 ? 5 : min < 45 ? 6 : 8;
  const princ = elegir(ok.filter(e => esMov ? e.z.includes("movilidad") : !e.z.every(z => z === "movilidad") && !cal.includes(e)), nEj, e => e.z.reduce((s, z, i) => s + (pesos[z] || 0) / (i + 1), 0));
  const vc = elegir(ok.filter(e => e.z.includes("movilidad") && !cal.includes(e) && !princ.includes(e)), esMov ? 0 : min <= 10 ? 2 : 3, e => e.z.some(z => pesos[z]) ? 2 : 1);
  return armar({nombre: `${foco} · ${min} min`, foco, cal, princ, vc, min, w: esMov ? Math.max(40, Math.min(90, Math.round(((min * 60 - cal.length * 40) / (princ.length * 2) - 5) / 5) * 5)) : w, r: esMov ? 5 : r, fz});
}
function armar({nombre, foco, cal, princ, vc, min, w, r, fz, id}) {
  const calSeg = cal.length * 40, vcSeg = vc.length * 40, bloque = princ.length * (w + r), resto = Math.max(bloque, min * 60 - calSeg - vcSeg);
  const rondas = Math.max(1, Math.min(foco === "Movilidad y estiramiento" ? 2 : 6, Math.round((resto + 45) / (bloque + 45))));
  const pasos = [];
  cal.forEach(e => pasos.push({e: e.id, seg: 40, bloque: "Calentamiento"}));
  for (let k = 0; k < rondas; k++) { princ.forEach((e, i) => { pasos.push({e: e.id, seg: w, bloque: `Ronda ${k + 1} de ${rondas}`}); if (r && !(i === princ.length - 1)) pasos.push({descanso: 1, seg: r, bloque: `Ronda ${k + 1} de ${rondas}`}); });
    if (k < rondas - 1) pasos.push({descanso: 1, seg: 45, bloque: "Descanso entre rondas"}); }
  vc.forEach(e => pasos.push({e: e.id, seg: 40, bloque: "Vuelta a la calma"}));
  const total = Math.round(pasos.reduce((s, p) => s + p.seg, 0) / 60);
  return {id, nombre, foco, cal, princ, vc, rondas, w, r, pasos, total, fz};
}
function rutinaClave(R) {
  const G = gymC(), base = NIVELES[G.nivel] || NIVELES.Principiante, es = R.ej.map(i => EJ_ID[i]).filter(Boolean), falta = es.filter(e => !puedo(e, G));
  const sust = es.map(e => puedo(e, G) ? e : EJ.find(x => x !== e && puedo(x, G) && x.z[0] === e.z[0] && !R.ej.includes(x.id)) || null).filter(Boolean);
  return {...armar({id: R.id, nombre: R.n, foco: R.foco, cal: R.suave ? [] : [EJ_ID["cadera-circ"], EJ_ID.circulos, EJ_ID.jacks], princ: sust, vc: R.suave ? [] : [EJ_ID.nino, EJ_ID.isquio], min: R.min, w: R.suave ? 45 : base.w, r: R.suave ? 5 : base.r}), falta};
}
const listaEj = (titulo, es, extra = "") => es.length ? `<h3>${titulo}${extra}</h3><ol class="ej-lista">${es.map(e => `<li><button class="enlace-n ej-fila" data-act="gym-ej" data-id="${e.id}">${svgEj(e.id)}<span><b>${esc(e.n)}</b>${e.uni ? ` <span class="sub">(cada lado)</span>` : ""}<small class="sub ver-v">▶ ver cómo se hace</small></span></button><span class="chips">${e.z.slice(0, 2).map(z => `<span class="chip mini-c">${ZONAS[z].split(" ")[0]}</span>`).join("")}</span></li>`).join("")}</ol>` : "";
function tarjetaRutina(R, {principal = false} = {}) {
  return `<div class="rutina ${principal ? "principal" : ""}">
    ${R.fz ? `<p class="aviso-ciclo">${R.fz[0]} ${R.fz[1]}</p>` : ""}
    <div class="rut-meta">${chip(`⏱ ${R.total} min`, "am")}${chip(`${R.rondas} ronda${R.rondas > 1 ? "s" : ""}`, "ro")}${chip(`${R.w}" trabajo · ${R.r}" descanso`)}</div>
    ${listaEj("Calentamiento", R.cal)}${listaEj("Circuito", R.princ, R.rondas > 1 ? ` <span class="sub">× ${R.rondas}</span>` : "")}${listaEj("Vuelta a la calma", R.vc)}
    ${R.falta?.length ? `<p class="sub">Cambié ${R.falta.map(e => esc(e.n)).join(", ")} por ejercicios con tu equipo.</p>` : ""}
    <div class="fila-btn" style="margin-top:12px"><button class="btn ro" data-act="gym-play" data-id="${R.id || ""}">▶ Empezar con temporizador</button>
      ${principal ? `<button class="btn cl mini" data-act="gym-otra">🔀 Otra opción</button>` : ""}<button class="btn cl mini" data-act="gym-hecho" data-id="${R.id || ""}">✓ Ya la hice</button></div></div>`;
}
let rutinaActual = null;
function vGym() {
  const G = gymC(), S = ["Hoy", "Rutinas clave", "Mi progreso", "Ejercicios", "Configurar"], s = subDe("gym", S), log = col("entrenos");
  const lun = masDias(hoy(), -((fecha(hoy()).getDay() + 6) % 7)), semana = log.filter(x => x.fecha >= lun).length, meta = G.dias.length || 3;
  let racha = 0; for (let k = 1; k < 60; k++) { const a = masDias(lun, -7 * k), b = masDias(lun, -7 * (k - 1)); if (log.filter(x => x.fecha >= a && x.fecha < b).length >= meta) racha++; else break; } if (semana >= meta) racha++;
  const hero = `<section class="hero hero-gym"><div><h2>Gimnasio en casa 💪</h2><p>${semana}/${meta} entrenos esta semana${racha ? ` · racha de ${racha} semana${racha > 1 ? "s" : ""} 🔥` : ""}</p>
    <div class="barra-p" style="margin-top:10px"><div style="width:${Math.min(100, pct(semana, meta))}%"></div></div></div>
    <div class="semana-gym">${[1, 2, 3, 4, 5, 6, 0].map(d => { const f = masDias(lun, (d + 6) % 7), hecho = log.some(x => x.fecha === f), plan = G.dias.includes(d); return `<span class="${hecho ? "hecho" : plan ? "plan" : ""} ${f === hoy() ? "hoy" : ""}" title="${focoDeHoy(f) || "Descanso"}">${"DLMXJVS"[d]}</span>`; }).join("")}</div></section>`;
  let c = "";
  if (s === "Hoy") {
    const fh = focoDeHoy(), foco = ui.gymFoco || fh || G.foco[0] || "Cuerpo completo", min = ui.gymMin || G.min;
    rutinaActual = generar(foco, min, G.variante || 0);
    c = `<section class="t s8"><h2>${fh ? "Hoy toca" : "Hoy es día de descanso, pero si quieres:"} ${esc(foco)}</h2>
      <div class="chips" style="margin-bottom:8px">${Object.keys(FOCOS).map(f => `<button class="chip ${f === foco ? "vi" : ""}" data-act="gym-foco" data-id="${f}">${f}</button>`).join("")}</div>
      <div class="chips" style="margin-bottom:12px">${[10, 15, 20, 30, 45].map(m => `<button class="chip ${m === min ? "ro" : ""}" data-act="gym-min" data-id="${m}">⏱ ${m} min</button>`).join("")}</div>
      ${tarjetaRutina(rutinaActual, {principal: true})}</section>
    <section class="t s4 am"><h2>Tu semana</h2><ul class="lista">${[1, 2, 3, 4, 5, 6, 0].map(d => { const f = masDias(lun, (d + 6) % 7), fo = focoDeHoy(f), h = log.filter(x => x.fecha === f); return `<li class="${f === hoy() ? "hoy-l" : ""}"><span class="chip">${fecha(f).toLocaleDateString("es", {weekday: "short"})}</span><span class="txt">${h.length ? "✓ " + esc(h[0].nombre) : fo ? esc(fo) : `<span class="sub">Descanso</span>`}</span></li>`; }).join("")}</ul>
      <p class="sub">Tus días y enfoques se cambian en «Configurar».</p></section>`;
  } else if (s === "Rutinas clave") {
    c = `<section class="t s12"><h2>Rutinas clave</h2><p class="sub">Adaptadas a tu equipo (${G.equipo.map(k => EQUIPO[k]?.split(" ")[0]).join(" ") || "solo tu cuerpo"}) y a tu nivel ${G.nivel.toLowerCase()}.</p>
      <div class="rutinas-g">${RUTINAS.map(R => { const x = rutinaClave(R); return `<details class="rut-card"><summary><b>${esc(R.n)}</b><span class="chips">${chip(`${x.total} min`, "am")}${chip(R.foco.split(" ")[0])}</span></summary>${tarjetaRutina(x)}</details>`; }).join("")}</div></section>`;
  } else if (s === "Mi progreso") {
    const zonas = {}; log.forEach(x => Object.keys(FOCOS[x.foco] || {}).forEach(z => zonas[z] = (zonas[z] || 0) + 1));
    const minTot = log.reduce((s2, x) => s2 + (+x.min || 0), 0);
    c = `<section class="t s12 am"><div class="rev-cifras">${[[log.length, "entrenos"], [minTot, "minutos"], [racha, "semanas de racha"], [log.filter(x => x.fecha.startsWith(hoy().slice(0, 7))).length, "este mes"]].map(([n, t]) => `<div><span class="num">${num(n)}</span><small>${t}</small></div>`).join("")}</div></section>
      <section class="t s7"><h2>Minutos por semana</h2><div class="fig" style="min-height:220px"><canvas id="ch-gym"></canvas></div></section>
      <section class="t s5"><h2>Zonas que más trabajas</h2>${Object.keys(zonas).length ? Object.entries(zonas).sort((a, b) => b[1] - a[1]).map(([z, n]) => `<div class="cat-fila"><div class="top"><span>${ZONAS[z]}</span><span>${n}</span></div><div class="barra-p"><div style="width:${pct(n, log.length)}%"></div></div></div>`).join("") : `<p class="vacio">Cuando completes rutinas verás aquí tu equilibrio.</p>`}</section>
      <section class="t s12"><h2>Historial ${btnNuevo("entrenos", "+ Registrar", "mini")}</h2><ul class="lista">${[...log].sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 40).map(x => `<li><span class="chip">${fCorta(x.fecha)}</span><span class="txt"><b>${esc(x.nombre)}</b> <span class="sub">· ${x.min || "?"} min${x.sensacion ? " · " + esc(x.sensacion) : ""}</span></span><button class="x" data-act="reg-abrir" data-c="entrenos" data-id="${x.id}">✎</button></li>`).join("") || `<li class="vacio">Aún no hay entrenos</li>`}</ul></section>`;
  } else if (s === "Ejercicios") {
    const z = ui.gymZona || "Todas", es = EJ.filter(e => z === "Todas" || e.z.includes(z));
    c = `<section class="t s12"><h2>Biblioteca de ejercicios <span class="sub">(${EJ.length})</span></h2>
      <div class="chips" style="margin-bottom:10px">${["Todas", ...Object.keys(ZONAS)].map(k => `<button class="chip ${k === z ? "vi" : ""}" data-act="gym-zona" data-id="${k}">${k === "Todas" ? "Todas" : ZONAS[k]}</button>`).join("")}</div>
      <div class="ej-grid">${es.map(e => `<div class="ej-card ${puedo(e, G) ? "" : "no"}">${svgEj(e.id)}<b>${esc(e.n)}</b><span class="chips">${e.z.map(x => `<span class="chip mini-c">${ZONAS[x]}</span>`).join("")}${chip(["", "Fácil", "Media", "Difícil"][e.niv], e.niv === 3 ? "vi" : e.niv === 2 ? "ro" : "am")}${e.eq ? chip(EQUIPO[e.eq]) : ""}</span><p>${esc(e.como)}</p>
        <div class="fila-btn"><button class="btn am mini" data-act="gym-ej" data-id="${e.id}">👀 Paso a paso</button><a class="enlace" href="https://www.youtube.com/results?search_query=${encodeURIComponent("cómo hacer " + e.n + " ejercicio")}" target="_blank" rel="noopener">Video ↗</a></div></div>`).join("")}</div></section>`;
  } else {
    c = `<section class="t s12"><h2>Configura tus rutinas</h2><form class="f fg" data-form="gym-conf">
      <fieldset class="full"><legend>¿Qué quieres fortalecer? (elige las que quieras)</legend><div class="chips-check">${Object.keys(FOCOS).map(f => `<label><input type="checkbox" name="foco" value="${f}" ${G.foco.includes(f) ? "checked" : ""}> ${f}</label>`).join("")}</div></fieldset>
      <fieldset class="full"><legend>¿Qué tienes en casa?</legend><div class="chips-check">${Object.entries(EQUIPO).map(([k, t]) => `<label><input type="checkbox" name="equipo" value="${k}" ${G.equipo.includes(k) ? "checked" : ""}> ${t}</label>`).join("")}</div><p class="sub">Sin nada también funciona: hay ${EJ.filter(e => !e.eq).length} ejercicios solo con tu cuerpo.</p></fieldset>
      <fieldset class="full"><legend>¿Qué días entrenas?</legend><div class="chips-check">${[1, 2, 3, 4, 5, 6, 0].map(d => `<label><input type="checkbox" name="dias" value="${d}" ${G.dias.includes(d) ? "checked" : ""}> ${["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"][d]}</label>`).join("")}</div></fieldset>
      <label class="campo">Tiempo habitual<select name="min">${[10, 15, 20, 30, 45, 60].map(m => `<option value="${m}" ${m === G.min ? "selected" : ""}>${m} minutos</option>`).join("")}</select></label>
      <label class="campo">Nivel<select name="nivel">${Object.keys(NIVELES).map(n => `<option ${n === G.nivel ? "selected" : ""}>${n}</option>`).join("")}</select></label>
      <label class="check-l full"><input type="checkbox" name="ciclo" ${G.ciclo ? "checked" : ""}> Adaptar la intensidad a la fase de mi ciclo</label>
      <div class="fila-btn full"><button class="btn am">Guardar</button></div></form></section>`;
  }
  return hero + subtabs("gym", S) + c;
}
function gymInicio() {
  const fh = focoDeHoy(), hecho = col("entrenos").some(x => x.fecha === hoy());
  if (!fh && !hecho) return "";
  return `<section class="t s12 gym-ini"><h2>💪 ${hecho ? "¡Entreno de hoy completado!" : `Hoy toca: ${esc(fh)} · ${gymC().min} min`} ${hecho ? "" : `<button class="btn ro mini" data-act="ir" data-id="gym">Entrenar</button>`}</h2></section>`;
}

/* --- reproductor con temporizador --- */
let gymRun = null, gymInt = null, gymAudio = null;
const pitido = (f = 880, d = .12) => { try { gymAudio ||= new (window.AudioContext || window.webkitAudioContext)(); const o = gymAudio.createOscillator(), g = gymAudio.createGain(); o.frequency.value = f; g.gain.value = .15; o.connect(g); g.connect(gymAudio.destination); o.start(); o.stop(gymAudio.currentTime + d); } catch {} };
function gymPaso() {
  const R = gymRun; if (!R) return; const p = R.r.pasos[R.i]; if (!p) return gymFin();
  const quedan = Math.ceil(R.resta), el = document.getElementById("gym-t"); if (!el) return;
  el.textContent = quedan; document.getElementById("gym-barra").style.width = `${100 - 100 * R.resta / p.seg}%`;
}
function gymTick() {
  const R = gymRun; if (!R || R.pausa) return; R.resta -= .25;
  if (R.resta <= 3 && R.resta > 0 && Math.abs(R.resta - Math.round(R.resta)) < .01) pitido(660);
  if (R.resta <= 0) { R.i++; pitido(990, .25); navigator.vibrate?.(200); if (R.i >= R.r.pasos.length) return gymFin(); R.resta = R.r.pasos[R.i].seg; pintarPantalla(); return; }
  gymPaso();
}
function gymFin() {
  clearInterval(gymInt); gymInt = null; const R = gymRun; if (!R) return; R.fin = true; try { R.wake?.release(); } catch {}
  col("entrenos").push({id: uid(), creado: hoy(), nombre: R.r.nombre, fecha: hoy(), min: R.r.total, foco: R.r.foco, sensacion: "", nota: ""}); R.log = col("entrenos").slice(-1)[0].id; guardar(); fiesta?.(); pintarPantalla();
}
{ const ph = pantallaHTML; pantallaHTML = () => { const p = pantalla; if (p?.modo !== "gym") return ph(); const R = gymRun; if (!R) return "";
  const cerrar = `<button class="btn cl mini" data-act="gym-salir">✕ Salir</button>`;
  if (R.fin) return `<div class="pantalla tema-noche pt-gym"><div class="pt-barra">${cerrar}</div><div class="gym-fin"><h1>¡Lo lograste! 🎉</h1><p>${esc(R.r.nombre)} · ${R.r.total} min</p><p>¿Cómo te sentiste?</p>
    <div class="fila-btn" style="justify-content:center">${DEF.entrenos.campos.find(k => k.n === "sensacion").o.map(x => `<button class="btn cl" data-act="gym-sens" data-id="${x}">${x}</button>`).join("")}</div></div></div>`;
  const pas = R.r.pasos, x = pas[R.i], e = x.e && EJ_ID[x.e], sig = pas.slice(R.i + 1).find(q => q.e), sigE = sig && EJ_ID[sig.e];
  return `<div class="pantalla tema-noche pt-gym ${x.descanso ? "descanso" : ""}"><div class="pt-barra">${cerrar}<span class="sp"></span><span class="chip">${esc(x.bloque)}</span><span class="chip">${R.i + 1}/${pas.length}</span></div>
    <div class="gym-cuerpo"><small>${x.descanso ? "Descansa y respira" : "Ahora"}</small><h1>${x.descanso ? "Descanso" : esc(e.n)}</h1>${e?.uni ? `<p class="sub">Cambia de lado a la mitad</p>` : ""}${e ? svgEj(e.id, true) : sigE ? `<p class="sub">Prepárate para:</p>${svgEj(sigE.id)}` : ""}
      <div class="gym-reloj"><span id="gym-t">${Math.ceil(R.resta)}</span><small>seg</small></div><div class="barra-p gym-b"><div id="gym-barra" style="width:${100 - 100 * R.resta / x.seg}%"></div></div>
      ${e ? `<p class="gym-como">${esc(e.como)}</p>` : ""}${sigE ? `<p class="gym-sig">Después: <b>${esc(sigE.n)}</b></p>` : ""}
      <div class="fila-btn gym-ctrl"><button class="btn cl" data-act="gym-ant">⏮</button><button class="btn am grande" data-act="gym-pausa">${R.pausa ? "▶ Seguir" : "⏸ Pausa"}</button><button class="btn cl" data-act="gym-sig">⏭</button></div></div></div>`; }; }
Object.assign(ACT, {
  "gym-foco": el => { ui.gymFoco = el.dataset.id; },
  "gym-min": el => { ui.gymMin = +el.dataset.id; },
  "gym-zona": el => { ui.gymZona = el.dataset.id; },
  "gym-otra": () => { gymC().variante = (gymC().variante || 0) + 1; },
  "gym-ej": el => { const e = EJ_ID[el.dataset.id]; if (e) aviso(`${e.n}: ${e.como}`); return false; },
  "gym-play": el => { const R = el.dataset.id ? rutinaClave(RUTINAS.find(x => x.id === el.dataset.id)) : rutinaActual; if (!R) return false;
    gymRun = {r: R, i: 0, resta: R.pasos[0].seg, pausa: false}; navigator.wakeLock?.request("screen").then(w => gymRun && (gymRun.wake = w)).catch(() => {});
    pitido(990, .2); clearInterval(gymInt); gymInt = setInterval(gymTick, 250); pantalla = {modo: "gym", forzar: true}; pintarPantalla(); return false; },
  "gym-pausa": () => { if (gymRun) gymRun.pausa = !gymRun.pausa; pantalla.forzar = true; pintarPantalla(); return false; },
  "gym-sig": () => { if (!gymRun) return false; gymRun.i++; if (gymRun.i >= gymRun.r.pasos.length) gymFin(); else { gymRun.resta = gymRun.r.pasos[gymRun.i].seg; pintarPantalla(); } return false; },
  "gym-ant": () => { if (!gymRun) return false; gymRun.i = Math.max(0, gymRun.i - 1); gymRun.resta = gymRun.r.pasos[gymRun.i].seg; pintarPantalla(); return false; },
  "gym-salir": () => { clearInterval(gymInt); gymInt = null; try { gymRun?.wake?.release(); } catch {} gymRun = null; pantalla = null; pantallaFull(false); pintar(); return false; },
  "gym-sens": el => { const x = gymRun && porId(col("entrenos"), gymRun.log); if (x) x.sensacion = el.dataset.id; gymRun = null; pantalla = null; aviso("Entreno guardado 💪"); },
  "gym-hecho": el => { const R = el.dataset.id ? rutinaClave(RUTINAS.find(x => x.id === el.dataset.id)) : rutinaActual; if (!R) return; col("entrenos").push({id: uid(), creado: hoy(), nombre: R.nombre, fecha: hoy(), min: R.total, foco: R.foco, sensacion: "", nota: ""}); aviso("Entreno registrado 💪"); fiesta?.(); }
});
FORM["gym-conf"] = (d, f) => { const G = gymC(), fd = new FormData(f);
  G.foco = fd.getAll("foco"); if (!G.foco.length) G.foco = ["Cuerpo completo"]; G.equipo = fd.getAll("equipo"); G.dias = fd.getAll("dias").map(Number); G.min = +d.min || 20; G.nivel = d.nivel; G.ciclo = !!d.ciclo; aviso("Rutinas actualizadas ✓"); };
MONTAR.gym = () => { if (subDe("gym", ["Hoy", "Rutinas clave", "Mi progreso", "Ejercicios", "Configurar"]) !== "Mi progreso" || !window.Chart) return;
  const lun = masDias(hoy(), -((fecha(hoy()).getDay() + 6) % 7)), sem = Array.from({length: 8}, (_, i) => masDias(lun, -7 * (7 - i)));
  graf("ch-gym", {type: "bar", data: {labels: sem.map(s => fCorta(s)), datasets: [{label: "Minutos", data: sem.map(s => col("entrenos").filter(x => x.fecha >= s && x.fecha < masDias(s, 7)).reduce((t, x) => t + (+x.min || 0), 0)), backgroundColor: PAL.ro, borderColor: PAL.ma, borderWidth: 2, borderRadius: 8}]}, options: {maintainAspectRatio: false, plugins: {legend: {display: false}}}}); };
VISTAS.gym = vGym;

/* =========================================================
   v11: COMIDAS (recomendaciones de desayuno, almuerzo y cena)
   ========================================================= */
// [id, comida (d/a/c, varias), nombre, minutos, etiquetas, ingredientes (separados por ;), cómo]
// etiquetas: veg (vegetariano), prot (alta proteína), ligero, eco (económico), co (colombiano), mx (mexicano), hierro, dulce, meal (prep para varios días)
const PLATOS = [
  ["d-arepa-huevo", "d", "Arepa con huevos pericos", 15, "co prot eco", "arepas;huevos;tomate;cebolla larga;queso", "Sofríe tomate y cebolla, agrega los huevos batidos y revuelve. Sirve con la arepa asada y queso."],
  ["d-calentado", "d", "Calentado con huevo frito", 15, "co prot eco", "arroz;fríjoles;huevos;cebolla;arepa", "Saltea el arroz con los fríjoles del día anterior y la cebolla; corona con huevo frito."],
  ["d-avena-noche", "d", "Avena de la noche (overnight oats)", 5, "veg dulce meal eco", "avena en hojuelas;leche o yogur;chía;banano;canela", "Mezcla avena, leche, chía y canela en un frasco; refrigera toda la noche y agrega fruta al servir."],
  ["d-tostada-aguacate", "d", "Tostadas con aguacate y huevo", 10, "prot veg", "pan integral;aguacate;huevos;limón;sal y pimienta", "Tuesta el pan, unta aguacate con limón y sal, y pon encima un huevo pochado o frito."],
  ["d-chilaquiles", "d", "Chilaquiles verdes", 20, "mx veg", "totopos o tortillas;salsa verde;crema;queso fresco;cebolla", "Calienta la salsa, mezcla los totopos un minuto y sirve con crema, queso y cebolla."],
  ["d-molletes", "d", "Molletes", 15, "mx veg eco", "bolillo o pan;fríjoles refritos;queso;pico de gallo", "Unta los fríjoles en el pan, cubre con queso y gratina. Sirve con pico de gallo."],
  ["d-huevos-ranch", "d", "Huevos rancheros", 15, "mx prot", "tortillas;huevos;salsa roja;fríjoles", "Fríe los huevos, ponlos sobre tortillas calientes y baña con salsa roja."],
  ["d-yogur-bowl", "d", "Bowl de yogur con granola y fruta", 5, "veg dulce ligero", "yogur griego;granola;fresas;miel", "Sirve el yogur y añade granola, fruta picada y un hilo de miel."],
  ["d-smoothie", "d", "Batido de proteína con banano y avena", 5, "prot veg dulce", "banano;avena;leche;mantequilla de maní;proteína en polvo (opcional)", "Licúa todo con hielo. Perfecto después del gimnasio."],
  ["d-pancakes", "d", "Pancakes de banano y avena (sin harina)", 15, "veg dulce eco", "banano;huevos;avena", "Licúa 1 banano, 2 huevos y ½ taza de avena; cocina en sartén a fuego medio."],
  ["d-omelette", "d", "Omelette de espinaca y queso", 10, "prot ligero veg hierro", "huevos;espinaca;queso;tomate", "Bate los huevos, viértelos en sartén y rellena con espinaca y queso antes de doblar."],
  ["d-changua", "d", "Changua", 15, "co prot eco ligero", "leche;huevos;cebolla larga;cilantro;pan", "Hierve leche con agua y cebolla, escalfa los huevos dentro y sirve con cilantro y pan."],
  ["d-arepa-queso", "d", "Arepa de queso con chocolate", 10, "co veg dulce eco", "arepas;queso;chocolate de mesa;leche", "Asa la arepa con queso y acompaña con chocolate caliente."],
  ["d-tamal", "d", "Tamal con chocolate (fin de semana)", 5, "co", "tamal;chocolate;pan", "Calienta el tamal al vapor y acompáñalo con chocolate."],
  ["d-sandwich-pavo", "d", "Sándwich de pavo y queso", 7, "prot eco", "pan integral;pavo;queso;tomate;lechuga", "Arma el sándwich y caliéntalo en sartén para que el queso se derrita."],
  ["d-tostada-mantequilla", "d", "Tostadas con mantequilla de maní y banano", 5, "veg dulce eco", "pan integral;mantequilla de maní;banano;canela", "Unta mantequilla de maní, agrega banano en rodajas y canela."],
  ["d-burrito-desayuno", "d", "Burrito de desayuno", 15, "mx prot meal", "tortillas de harina;huevos;fríjoles;queso;aguacate", "Revuelve los huevos, rellena las tortillas con todo y enrolla. Se pueden congelar."],
  ["d-chia", "d", "Pudín de chía con mango", 5, "veg dulce ligero meal", "chía;leche de coco o leche;mango;vainilla", "Mezcla 3 cdas de chía con 1 taza de leche y vainilla; refrigera y sirve con mango."],
  ["a-bandeja-light", "a", "Bandeja ligera: arroz, fríjoles, carne molida y aguacate", 35, "co prot", "arroz;fríjoles;carne molida;aguacate;plátano maduro", "Cocina la carne con hogao, sirve con arroz, fríjoles, plátano y aguacate."],
  ["a-pollo-plancha", "a c", "Pollo a la plancha con ensalada y papa", 25, "prot ligero eco", "pechuga de pollo;papa;lechuga;tomate;limón", "Adoba el pollo con ajo, sal y limón; ásalo. Sirve con papa cocida y ensalada."],
  ["a-ajiaco", "a", "Ajiaco express", 45, "co prot meal", "pechuga de pollo;papa criolla;papa pastusa;mazorca;guascas;crema;alcaparras", "Cocina el pollo con las papas y mazorca 35 min, desmecha y añade guascas. Sirve con crema y alcaparras."],
  ["a-sancocho", "a", "Sancocho de pollo", 60, "co prot meal", "pollo;yuca;papa;plátano verde;mazorca;cilantro", "Hierve todo con cebolla y ajo hasta que ablande; termina con cilantro."],
  ["a-lentejas", "a", "Lentejas con arroz y plátano", 35, "veg hierro eco meal", "lentejas;arroz;tomate;cebolla;zanahoria;plátano maduro", "Cocina las lentejas con hogao y zanahoria. Sirve con arroz y plátano. Rico en hierro."],
  ["a-pasta-atun", "a c", "Pasta con atún y tomate", 20, "prot eco", "pasta;atún en lata;tomate;ajo;cebolla", "Cocina la pasta; sofríe ajo, cebolla y tomate, agrega el atún y mezcla."],
  ["a-pasta-pesto", "a c", "Pasta al pesto con pollo", 20, "prot", "pasta;pesto;pechuga de pollo;queso parmesano", "Saltea el pollo en cubos, mezcla con la pasta y el pesto, termina con queso."],
  ["a-bowl-burrito", "a", "Burrito bowl", 25, "mx prot meal", "arroz;fríjoles negros;pollo o carne;maíz;pico de gallo;aguacate", "Sirve arroz, fríjoles, proteína, maíz, pico de gallo y aguacate en un bowl."],
  ["a-tacos-pollo", "a c", "Tacos de pollo al pastor casero", 25, "mx prot", "tortillas de maíz;pollo;piña;achiote o adobo;cebolla;cilantro", "Adoba el pollo con achiote, ásalo con piña y sirve en tortillas con cebolla y cilantro."],
  ["a-mole", "a", "Pollo con mole poblano", 40, "mx prot", "pollo;pasta de mole;caldo;arroz;ajonjolí", "Disuelve la pasta de mole en caldo, agrega el pollo cocido y sirve con arroz y ajonjolí. ¡Típico de Puebla!"],
  ["a-chiles-rellenos", "a", "Chiles rellenos de queso", 40, "mx veg", "chiles poblanos;queso oaxaca;huevos;salsa de tomate", "Asa y pela los chiles, rellena con queso, capea con huevo y fríe; sirve en salsa."],
  ["a-pozole", "a", "Pozole rojo", 60, "mx prot meal", "maíz pozolero;cerdo o pollo;chile guajillo;lechuga;rábano;orégano", "Cuece el maíz con la carne, agrega el chile licuado y sirve con lechuga, rábano y orégano."],
  ["a-arroz-pollo", "a", "Arroz con pollo", 40, "co prot eco meal", "arroz;pollo;zanahoria;arveja;pimentón;caldo", "Sofríe verduras, agrega pollo desmechado, arroz y caldo; cocina tapado."],
  ["a-salmon", "a c", "Salmón al horno con verduras", 25, "prot ligero hierro", "salmón;brócoli;zanahoria;limón;aceite de oliva", "Hornea el salmón y las verduras con aceite, sal y limón a 200 °C por 15-18 min."],
  ["a-carne-asada", "a", "Carne asada con arepa y ensalada", 25, "co prot hierro", "carne de res;arepa;tomate;cebolla;aguacate", "Asa la carne adobada con sal y comino; sirve con arepa y ensalada de tomate y cebolla."],
  ["a-garbanzos", "a c", "Garbanzos guisados con espinaca", 25, "veg hierro eco meal", "garbanzos;espinaca;tomate;cebolla;comino;pimentón", "Sofríe cebolla y tomate con especias, agrega garbanzos cocidos y espinaca."],
  ["a-quinoa-bowl", "a", "Bowl de quinoa, pollo y verduras", 25, "prot ligero meal", "quinoa;pechuga de pollo;pepino;tomate cherry;aguacate;limón", "Cocina la quinoa, añade pollo a la plancha y verduras picadas con limón."],
  ["a-wrap", "a c", "Wrap de pollo y verduras", 15, "prot ligero", "tortillas de harina;pollo;lechuga;tomate;yogur o salsa", "Rellena la tortilla con pollo, verduras y salsa de yogur; enrolla."],
  ["a-patacon", "a", "Patacón con hogao y carne desmechada", 35, "co prot", "plátano verde;carne desmechada;tomate;cebolla larga;queso", "Fríe y aplasta los patacones; cúbrelos con carne, hogao y queso."],
  ["a-crema-ahuyama", "a c", "Crema de ahuyama con pollo", 30, "ligero eco veg", "ahuyama;cebolla;ajo;caldo;crema", "Cocina la ahuyama con cebolla y ajo, licúa con caldo y termina con crema."],
  ["a-enfrijoladas", "a c", "Enfrijoladas", 20, "mx veg eco", "tortillas;fríjoles;queso fresco;crema;cebolla", "Licúa los fríjoles, pasa las tortillas por la salsa, dóblalas y cubre con queso y crema."],
  ["a-stir-fry", "a c", "Salteado de pollo y verduras con arroz", 20, "prot ligero", "pollo;pimentón;brócoli;zanahoria;salsa soya;arroz", "Saltea pollo a fuego alto, agrega verduras y soya; sirve con arroz."],
  ["a-hamburguesa", "a c", "Hamburguesa casera con ensalada", 25, "prot", "carne molida;pan de hamburguesa;lechuga;tomate;queso", "Forma la carne con sal y pimienta, ásala y arma la hamburguesa."],
  ["a-tinga", "a c", "Tostadas de tinga de pollo", 30, "mx prot meal", "pollo;tomate;cebolla;chipotle;tostadas;crema;lechuga", "Desmecha el pollo y guísalo con tomate, cebolla y chipotle. Sirve sobre tostadas."],
  ["a-lasagna", "a", "Lasaña de verduras (para varios días)", 60, "veg meal", "láminas de lasaña;espinaca;champiñones;salsa de tomate;queso", "Alterna láminas, salsa, verduras y queso; hornea 35 min a 180 °C."],
  ["c-tortilla-esp", "c", "Tortilla de papa y cebolla", 30, "veg prot eco", "papas;huevos;cebolla", "Fríe la papa y la cebolla, mezcla con huevo y cuaja en sartén por ambos lados."],
  ["c-ensalada-cesar", "c", "Ensalada César con pollo", 15, "prot ligero", "lechuga;pechuga de pollo;crutones;queso parmesano;aderezo césar", "Asa el pollo, córtalo y mezcla con lechuga, crutones, queso y aderezo."],
  ["c-quesadillas", "c", "Quesadillas con champiñones", 10, "mx veg eco", "tortillas;queso oaxaca;champiñones;epazote o cilantro", "Saltea los champiñones, rellena las tortillas con queso y dóralas."],
  ["c-sopa-tortilla", "c", "Sopa de tortilla", 30, "mx veg", "tortillas;tomate;caldo;aguacate;queso;chile pasilla", "Licúa tomate con ajo y cebolla, hierve con caldo y sirve sobre tiras de tortilla frita."],
  ["c-huevos-verduras", "c", "Revuelto de huevos con verduras", 10, "prot ligero veg eco", "huevos;calabacín;pimentón;cebolla;tomate", "Saltea las verduras y agrega los huevos; revuelve a fuego bajo."],
  ["c-atun-aguacate", "c", "Aguacate relleno de atún", 10, "prot ligero", "aguacate;atún;tomate;cebolla morada;limón", "Mezcla atún con tomate, cebolla y limón; rellena las mitades de aguacate."],
  ["c-pizza-arepa", "c", "Pizza de arepa", 15, "co veg eco", "arepas;salsa de tomate;queso mozzarella;orégano;champiñones", "Cubre la arepa con salsa, queso y toppings; gratina en sartén tapada."],
  ["c-crema-tomate", "c", "Crema de tomate con sándwich de queso", 25, "veg eco", "tomate;cebolla;ajo;pan;queso", "Cocina y licúa los tomates con cebolla y ajo; acompaña con sándwich de queso gratinado."],
  ["c-calabacin", "c", "Calabacines rellenos", 30, "prot ligero", "calabacín;carne molida o lentejas;tomate;queso", "Vacía los calabacines, rellénalos con el guiso, cubre con queso y hornea 20 min."],
  ["c-tacos-pescado", "c", "Tacos de pescado", 20, "mx prot ligero", "filete de pescado blanco;tortillas;repollo;limón;salsa de yogur", "Sazona y asa el pescado, sirve en tortillas con repollo y salsa de yogur con limón."],
  ["c-caldo-costilla", "c d", "Caldo de costilla", 45, "co prot", "costilla de res;papa;cebolla larga;cilantro", "Hierve la costilla con papa y cebolla hasta ablandar; sirve con cilantro."],
  ["c-crepes", "c", "Crepes salados de pollo y champiñones", 25, "prot", "harina;huevos;leche;pollo;champiñones;queso", "Haz crepes finos y rellénalos con pollo y champiñones salteados con queso."],
  ["c-bowl-atun", "c", "Poke bowl casero", 20, "prot ligero", "arroz;atún o salmón;pepino;aguacate;mango;salsa soya;ajonjolí", "Sirve arroz y encima todos los ingredientes picados con soya y ajonjolí."],
  ["c-tofu", "c a", "Salteado de tofu con verduras", 20, "veg prot ligero", "tofu;brócoli;pimentón;salsa soya;jengibre;arroz", "Dora el tofu en cubos, saltea las verduras con jengibre y soya."],
  ["c-sopa-lentejas", "c", "Sopa de lentejas rojas", 25, "veg hierro eco meal", "lentejas rojas;zanahoria;cebolla;comino;limón", "Cocina todo 20 min, licúa a medias y termina con limón."]
].map(([id, cuando, n, min, tags, ing, como]) => ({id, cuando: cuando.split(" "), n, min, tags: tags.split(" "), ing: ing.split(";"), como}));
const COMIDAS3 = [["d", "Desayuno", "🌅"], ["a", "Almuerzo", "☀️"], ["c", "Cena", "🌙"]];
const ETIQ = {veg: "🌱 Vegetariano", prot: "💪 Alta proteína", ligero: "🥗 Ligero", eco: "💸 Económico", co: "🇨🇴 Colombiano", mx: "🇲🇽 Mexicano", hierro: "🩸 Rico en hierro", dulce: "🍯 Dulce", meal: "📦 Para varios días"};
const comC = () => db.comidas ||= {max: 30, prefs: [], evitar: "", fav: [], no: [], comi: {}, plan: {}, var: {}};
Object.assign(DEF, {recetas: {uno: "receta", tit: "n", campos: [F("n", "Nombre del plato", "text", {req: 1}), F("cuando", "Para", "sel", {o: ["Desayuno", "Almuerzo", "Cena", "Almuerzo o cena"]}), F("min", "Minutos", "num"),
  F("ing", "Ingredientes (uno por línea)", "area", {rows: 4}), F("como", "Preparación", "area", {rows: 4}), F("foto", "Foto", "img")]}});
const misPlatos = () => col("recetas").map(r => ({id: "u-" + r.id, uid: r.id, n: r.n, min: +r.min || 20, cuando: {Desayuno: ["d"], Almuerzo: ["a"], Cena: ["c"]}[r.cuando] || ["a", "c"], tags: ["mio"], ing: lineas(r.ing), como: r.como || "", foto: r.foto}));
const todosPlatos = () => [...PLATOS, ...misPlatos()];
const platoId = id => todosPlatos().find(p => p.id === id);
function platosPara(k, extra = {}) {
  const C = comC(), ev = C.evitar.toLowerCase().split(/[,;\n]/).map(x => x.trim()).filter(Boolean);
  return todosPlatos().filter(p => p.cuando.includes(k) && p.min <= (extra.max || C.max || 999) && !C.no.includes(p.id) && !ev.some(e => p.ing.some(i => i.toLowerCase().includes(e)) || p.n.toLowerCase().includes(e))
    && C.prefs.every(t => p.tags.includes(t) || p.tags.includes("mio")));
}
function recomendar(k, d = hoy(), salto = 0) {
  const C = comC(), l = platosPara(k); if (!l.length) return null;
  const fz = typeof faseGym === "function" ? faseGym() : null, recientes = new Set(Object.entries(C.comi).filter(([f]) => f >= masDias(d, -4) && f < d).flatMap(([, v]) => Object.values(v)));
  const rnd = azar(`${d}|${k}|${salto}`);
  const p = l.map(x => ({x, s: rnd() + (C.fav.includes(x.id) ? .35 : 0) + (x.tags.includes("mio") ? .2 : 0) - (recientes.has(x.id) ? .8 : 0) + (fz && fz[2] < 0 && x.tags.includes("hierro") ? .4 : 0)})).sort((a, b) => b.s - a.s);
  return p[0].x;
}
const hoyPlato = (k, d = hoy()) => { const C = comC(), fijo = C.plan[d]?.[k]; return fijo ? platoId(fijo) || recomendar(k, d, C.var[d + k] || 0) : recomendar(k, d, C.var[d + k] || 0); };
function tarjetaPlato(p, k, d = hoy(), compacto = false) {
  const C = comC(), comido = C.comi[d]?.[k] === p?.id;
  if (!p) return `<div class="plato vacio">No encontré platos con tus filtros. Ajusta las preferencias.</div>`;
  return `<div class="plato ${comido ? "comido" : ""}">${p.foto ? `<img src="${p.foto}" alt="">` : ""}<div class="plato-t"><b>${esc(p.n)}</b><span class="chips">${chip(`⏱ ${p.min} min`, "am")}${p.tags.filter(t => ETIQ[t]).slice(0, 3).map(t => `<span class="chip mini-c">${ETIQ[t]}</span>`).join("")}${p.tags.includes("mio") ? chip("Mi receta", "ro") : ""}</span></div>
    ${compacto ? "" : `<details><summary>Ingredientes y preparación</summary><ul class="ing">${p.ing.map(i => `<li>${esc(i)}</li>`).join("")}</ul><p>${esc(p.como)}</p></details>`}
    <div class="fila-btn">${compacto ? "" : `<button class="btn cl mini" data-act="com-otra" data-k="${k}" data-d="${d}">🔀 Otra</button>`}<button class="btn ${comido ? "am" : "cl"} mini" data-act="com-comi" data-k="${k}" data-d="${d}" data-id="${p.id}">${comido ? "✓ Comido" : "Lo comí"}</button>
      <button class="btn cl mini" data-act="com-fav" data-id="${p.id}" aria-label="Favorito">${C.fav.includes(p.id) ? "❤️" : "🤍"}</button>${compacto ? "" : `<button class="btn cl mini" data-act="com-no" data-id="${p.id}" title="No volver a recomendar">🚫</button>`}</div></div>`;
}
function vComidas() {
  const C = comC(), S = ["Hoy", "Plan de la semana", "Con lo que tengo", "Favoritos y mis recetas", "Preferencias"], s = S.includes(ui.comSub) ? ui.comSub : S[0];
  let c = "";
  if (s === "Hoy") { const fz = typeof faseGym === "function" ? faseGym() : null;
    c = `${fz && fz[2] < 0 ? `<section class="t s12"><p class="aviso-ciclo">🌸 Estás en tu periodo: te sugiero platos con hierro (lentejas, espinaca, carne, garbanzos) y algo calentito.</p></section>` : ""}
      ${COMIDAS3.map(([k, t, ic]) => `<section class="t s4 ${k === "d" ? "am" : k === "a" ? "ro" : ""}"><h2>${ic} ${t}</h2>${tarjetaPlato(hoyPlato(k), k)}</section>`).join("")}`; }
  else if (s === "Plan de la semana") { const lun = masDias(hoy(), -((fecha(hoy()).getDay() + 6) % 7) + 7 * (ui.comSem || 0)), dias = Array.from({length: 7}, (_, i) => masDias(lun, i));
    c = `<section class="t s12"><h2>Plan de comidas <span class="fila-btn" style="display:inline-flex"><button class="btn cl mini" data-act="com-sem" data-id="-1">‹</button><span class="chip">${fCorta(dias[0])} – ${fCorta(dias[6])}</span><button class="btn cl mini" data-act="com-sem" data-id="1">›</button></span></h2>
      <div class="fila-btn" style="margin-bottom:10px"><button class="btn am mini" data-act="com-fijar">📌 Fijar este plan</button><button class="btn ro mini" data-act="com-compras">🛒 Pasar ingredientes a la lista de compras</button></div>
      <div class="plan-sem">${dias.map(d => `<div class="plan-dia ${d === hoy() ? "hoy" : ""}"><h3>${fecha(d).toLocaleDateString("es", {weekday: "long", day: "numeric"})}</h3>${COMIDAS3.map(([k, t, ic]) => { const p = hoyPlato(k, d); return `<div class="plan-c"><small>${ic} ${t}${C.plan[d]?.[k] ? " 📌" : ""}</small>${p ? `<b>${esc(p.n)}</b>` : "—"}<button class="enlace" data-act="com-otra" data-k="${k}" data-d="${d}">cambiar</button></div>`; }).join("")}</div>`).join("")}</div>
      <p class="sub">Toca «cambiar» para otra opción. «Fijar» guarda el plan para que no cambie y lo pasa a tu menú semanal de «Mi hogar».</p></section>`; }
  else if (s === "Con lo que tengo") { const q = (ui.comTengo || "").toLowerCase().split(/[,;\n]/).map(x => x.trim()).filter(Boolean);
    const res = q.length ? todosPlatos().map(p => ({p, n: p.ing.filter(i => q.some(x => i.toLowerCase().includes(x) || x.includes(i.toLowerCase().split(" ")[0]))).length})).filter(x => x.n).sort((a, b) => b.n / b.p.ing.length - a.n / a.p.ing.length).slice(0, 12) : [];
    c = `<section class="t s12"><h2>¿Qué tienes en la nevera?</h2><form class="f" data-form="com-tengo"><input name="q" placeholder="Ej: huevos, tomate, arroz, pollo" value="${esc(ui.comTengo || "")}"><button class="btn">Buscar platos</button></form>
      <div class="platos-g">${res.map(({p, n}) => `<div class="plato"><div class="plato-t"><b>${esc(p.n)}</b><span class="chips">${chip(`tienes ${n} de ${p.ing.length}`, n === p.ing.length ? "vi" : "am")}${chip(`⏱ ${p.min} min`)}</span></div><p class="sub">Te falta: ${esc(p.ing.filter(i => !q.some(x => i.toLowerCase().includes(x))).join(", ") || "nada 🎉")}</p><details><summary>Preparación</summary><p>${esc(p.como)}</p></details></div>`).join("") || (q.length ? `<p class="vacio">Nada coincide. Prueba con otros ingredientes.</p>` : "")}</div></section>`; }
  else if (s === "Favoritos y mis recetas") { const fav = C.fav.map(platoId).filter(Boolean);
    c = `<section class="t s6"><h2>❤️ Favoritos</h2><div class="platos-g uno">${fav.map(p => tarjetaPlato(p, p.cuando[0], hoy(), true)).join("") || `<p class="vacio">Toca 🤍 en un plato para guardarlo aquí.</p>`}</div></section>
      <section class="t s6 am"><h2>📖 Mis recetas ${btnNuevo("recetas", "+ Receta", "mini")}</h2><p class="sub">Tus recetas entran también en las recomendaciones.</p><div class="rejilla">${col("recetas").map(r => ficha("recetas", r)).join("") || `<p class="vacio">Añade las recetas de tu familia o las que descubras en México.</p>`}</div>
      ${C.no.length ? `<h3>Platos que no quieres ver</h3><ul class="lista">${C.no.map(id => platoId(id)).filter(Boolean).map(p => `<li><span class="txt">${esc(p.n)}</span><button class="btn cl mini" data-act="com-no" data-id="${p.id}">Volver a mostrar</button></li>`).join("")}</ul>` : ""}</section>`; }
  else c = `<section class="t s12"><h2>Preferencias</h2><form class="f fg" data-form="com-pref">
      <fieldset class="full"><legend>Quiero platos…</legend><div class="chips-check">${Object.entries(ETIQ).map(([k, t]) => `<label><input type="checkbox" name="prefs" value="${k}" ${C.prefs.includes(k) ? "checked" : ""}> ${t}</label>`).join("")}</div><p class="sub">Si marcas varias, solo verás platos que cumplan todas.</p></fieldset>
      <label class="campo">Tiempo máximo de preparación<select name="max">${[10, 15, 20, 30, 45, 60, 999].map(m => `<option value="${m}" ${m === C.max ? "selected" : ""}>${m === 999 ? "Sin límite" : m + " minutos"}</option>`).join("")}</select></label>
      <label class="campo full">No me gusta o no como (separado por comas)<input name="evitar" value="${esc(C.evitar)}" placeholder="Ej: champiñones, cerdo, picante"></label>
      <div class="fila-btn full"><button class="btn am">Guardar</button></div></form><p class="sub">Hay ${PLATOS.length} platos en el recetario, con opciones colombianas y mexicanas para tu intercambio en Puebla.</p></section>`;
  return `<nav class="subtabs sub2">${S.map(x => `<button class="${x === s ? "on" : ""}" data-act="com-sub" data-id="${x}">${x}</button>`).join("")}</nav>` + c;
}
function comidasInicio() {
  const ps = COMIDAS3.map(([k, t, ic]) => [ic, t, hoyPlato(k)]).filter(x => x[2]); if (!ps.length) return "";
  return `<section class="t s12 com-ini"><h2>🍽 Hoy podrías comer <button class="btn cl mini" data-act="com-ir">Ver recetas</button></h2><div class="com-ini-g">${ps.map(([ic, t, p]) => `<div><small>${ic} ${t}</small><b>${esc(p.n)}</b></div>`).join("")}</div></section>`;
}
Object.assign(ACT, {
  "com-sub": el => { ui.comSub = el.dataset.id; },
  "com-otra": el => { const C = comC(), k = el.dataset.k, d = el.dataset.d; C.var[d + k] = (C.var[d + k] || 0) + 1; if (C.plan[d]) delete C.plan[d][k]; },
  "com-comi": el => { const C = comC(), d = el.dataset.d, k = el.dataset.k; C.comi[d] ||= {}; if (C.comi[d][k] === el.dataset.id) delete C.comi[d][k]; else C.comi[d][k] = el.dataset.id; },
  "com-fav": el => { const C = comC(), id = el.dataset.id; C.fav = C.fav.includes(id) ? C.fav.filter(x => x !== id) : [...C.fav, id]; },
  "com-no": el => { const C = comC(), id = el.dataset.id; if (C.no.includes(id)) C.no = C.no.filter(x => x !== id); else { C.no.push(id); aviso("No te lo volveré a recomendar"); } },
  "com-sem": el => { ui.comSem = (ui.comSem || 0) + +el.dataset.id; },
  "com-ir": () => { ui.sub.casa = "Comidas"; ir("casa"); return false; },
  "com-fijar": () => { const C = comC(), lun = masDias(hoy(), -((fecha(hoy()).getDay() + 6) % 7) + 7 * (ui.comSem || 0)), N = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
    for (let i = 0; i < 7; i++) { const d = masDias(lun, i); C.plan[d] = Object.fromEntries(COMIDAS3.map(([k]) => [k, hoyPlato(k, d)?.id]).filter(x => x[1]));
      if (!ui.comSem) db.menu[N[i]] = COMIDAS3.map(([k, t]) => `${t}: ${hoyPlato(k, d)?.n || "—"}`).join(" · "); }
    aviso("Plan fijado 📌"); },
  "com-compras": () => { const lun = masDias(hoy(), -((fecha(hoy()).getDay() + 6) % 7) + 7 * (ui.comSem || 0)), ya = new Set(db.listas.compras.filter(x => !x.hecha).map(x => x.t.toLowerCase())), nuevos = new Set();
    for (let i = 0; i < 7; i++) COMIDAS3.forEach(([k]) => (hoyPlato(k, masDias(lun, i))?.ing || []).forEach(x => { if (!ya.has(x.toLowerCase())) nuevos.add(x); }));
    nuevos.forEach(t => db.listas.compras.push({id: uid(), t, hecha: false})); aviso(`${nuevos.size} ingredientes añadidos a la lista de compras 🛒`); }
});
Object.assign(FORM, {
  "com-tengo": d => { ui.comTengo = d.q; },
  "com-pref": (d, f) => { const C = comC(); C.prefs = new FormData(f).getAll("prefs"); C.max = +d.max || 30; C.evitar = d.evitar.trim(); Object.keys(C.plan).forEach(k => { if (k >= hoy()) delete C.plan[k]; }); aviso("Preferencias guardadas ✓"); }
});
function vCasa3() {
  const S = ["Lo que necesito", "Comidas", "Mi hogar"], s = subDe("casa", S);
  return subtabs("casa", S) + (s === "Mi hogar" ? vCasaAnt() : s === "Comidas" ? vComidas() : vIntercambio());
}
VISTAS.casa = vCasa3;

/* =========================================================
   v12: ALMA STUDIO (agencia de marketing)
   ========================================================= */
const ALMA_ETAPAS = ["Lead", "Contactado", "Propuesta", "Activo", "En pausa", "Terminado"];
const ALMA_FUENTES = ["Instagram", "TikTok", "LinkedIn", "Referido", "Networking o evento", "Web", "Otro"];
const ALMA_PLANES = [
  {id: "pl-semilla", n: "Semilla", lema: "Presencia esencial", precio: 250, mon: "USD", tipo: "Mensual", incluye: "1 red social (Instagram o TikTok)\n12 publicaciones al mes (8 diseños y 4 reels)\nCopywriting y hashtags\nCalendario de contenido mensual\nReporte de resultados mensual", ideal: "Emprendimientos que están empezando en redes"},
  {id: "pl-florece", n: "Florece", lema: "Crecimiento constante", precio: 550, mon: "USD", tipo: "Mensual", incluye: "2 redes sociales\n16 publicaciones y 8 reels al mes\nHistorias 3 veces por semana\nCommunity management básico (respuestas y comentarios)\nEstrategia mensual y reunión de resultados\nReporte con métricas e insights", ideal: "Marcas que ya venden y quieren crecer y vender más", top: 1},
  {id: "pl-alma", n: "Alma 360", lema: "Marketing completo con IA", precio: 1100, mon: "USD", tipo: "Mensual", incluye: "3 redes sociales\n20 publicaciones y 12 reels al mes\n2 videos UGC al mes\nGestión de publicidad en Meta y TikTok (presupuesto de pauta aparte)\nAutomatización con IA: respuestas y chatbot de Instagram o WhatsApp\nReunión quincenal y estrategia trimestral\nReporte avanzado con recomendaciones", ideal: "Pymes que quieren delegar todo su marketing digital"},
  {id: "ex-branding", n: "Branding", lema: "Identidad de marca", precio: 400, mon: "USD", tipo: "Único", incluye: "Logo y variaciones\nPaleta de color y tipografías\nManual de marca básico\nPlantillas para redes", ideal: "Marcas nuevas o que se quieren renovar"},
  {id: "ex-web", n: "Landing page", lema: "Tu web que vende", precio: 500, mon: "USD", tipo: "Único", incluye: "Página de una sección optimizada para celular\nTextos persuasivos\nFormulario o botón de WhatsApp\nConexión con analítica", ideal: "Lanzamientos o servicios"},
  {id: "ex-ugc", n: "Pack UGC", lema: "Contenido que convierte", precio: 300, mon: "USD", tipo: "Único", incluye: "4 videos UGC de 15 a 60 segundos\nGuion y ganchos\n1 ronda de cambios\nDerechos de uso orgánico por 3 meses", ideal: "Marcas que quieren anuncios auténticos"},
  {id: "ex-auditoria", n: "Auditoría de redes", lema: "Diagnóstico claro", precio: 120, mon: "USD", tipo: "Único", incluye: "Análisis de perfil y competencia\nQué funciona y qué no\nPlan de acción de 30 días\nSesión de 45 minutos", ideal: "Primer paso para conocer a un cliente"},
  {id: "ex-ia", n: "Automatización con IA", lema: "Responde 24/7", precio: 350, mon: "USD", tipo: "Único", incluye: "Chatbot para Instagram o WhatsApp\nRespuestas frecuentes y captura de datos\nCapacitación de uso", ideal: "Negocios con muchos mensajes repetidos"},
  {id: "ex-ads", n: "Gestión de publicidad", lema: "Pauta rentable", precio: 200, mon: "USD", tipo: "Mensual", incluye: "Configuración de campañas en Meta o TikTok\nSegmentación y pruebas A/B\nOptimización semanal\nReporte de retorno (ROAS)\n+ presupuesto de pauta que paga el cliente", ideal: "Marcas listas para invertir en anuncios"},
  {id: "ex-consultoria", n: "Consultoría", lema: "Estrategia 1 a 1", precio: 60, mon: "USD", tipo: "Por hora", incluye: "Sesión de estrategia por videollamada\nResumen con próximos pasos", ideal: "Emprendedoras que hacen su propio marketing"}
];
const ALMA_MARCA = {
  eslogan: "Marcas con alma, resultados con datos.",
  mision: "Ayudar a emprendimientos y marcas de Latinoamérica a crecer en redes con contenido auténtico, estrategia clara y herramientas de inteligencia artificial, sin perder su esencia.",
  vision: "Ser en 2030 la agencia boutique de referencia en Latinoamérica para marcas que unen lo humano y la tecnología.",
  valores: "Autenticidad: cada marca tiene su propia voz\nCreatividad con datos: decidimos con métricas\nCercanía: trato humano y comunicación constante\nInnovación: usamos IA para trabajar mejor, no para sonar igual a todos\nResultados: todo se mide y se reporta",
  cliente: "Emprendimientos y pymes de moda, belleza, bienestar, comida y apps o tecnología en Colombia y México, que venden en línea y no tienen equipo de marketing propio.",
  diferencial: "Creadora UGC que entiende cámara y audiencia + formación en tecnología para automatizar con IA: contenido humano con procesos inteligentes.",
  tono: "Cálido, cercano y experto sin tecnicismos. Hablamos de tú, con energía positiva y ejemplos claros.",
  redes: "Instagram (principal), TikTok, LinkedIn para clientes B2B",
  colores: "Crema #FFFEF7, rosa #FF8FB8, vino #7B1E3A, marino #14213D y amarillo #FFE98A",
  contacto: ""
};
const ALMA_LANZ = [
  ["Fundamentos", ["Aprobar misión, visión, valores y cliente ideal", "Definir planes y precios finales", "Diseñar logo y manual de marca de Alma Studio", "Registrar dominio y correo profesional", "Crear Instagram, TikTok y LinkedIn de la agencia", "Armar portafolio con tus casos UGC y de marca", "Plantilla de propuesta comercial", "Plantilla de contrato de servicios", "Formulario de brief para clientes nuevos"]],
  ["Legal y dinero", ["Asesoría con contador: RUT, régimen y facturación", "Cuenta para cobros internacionales (PayPal, Wise o similar)", "Definir políticas de pago (anticipo, fechas, mora)", "Separar finanzas de la agencia y personales"]],
  ["Primeros clientes", ["Lista de 30 prospectos ideales", "Ofrecer 3 cupos piloto con precio de lanzamiento", "Conseguir 3 testimonios", "Publicar el primer caso de éxito", "Pedir referidos a cada cliente feliz"]],
  ["Crecer", ["Publicar contenido de la agencia 3 veces por semana", "Alianzas con fotógrafos, diseñadores y desarrolladores", "Documentar procesos para delegar", "Sumar un freelancer o practicante", "Llegar a la meta de ingreso mensual"]]
];
const ALMA_ONB = ["Contrato firmado", "Anticipo o primer pago recibido", "Brief completado", "Accesos a redes y Meta Business", "Reunión de arranque", "Auditoría inicial", "Estrategia y calendario del primer mes aprobados", "Grupo de comunicación creado"];
const almaC = () => { const A = db.alma ||= {}; A.marca ||= {...ALMA_MARCA}; A.planes ||= ALMA_PLANES.map(p => ({...p})); A.lanz ||= {}; A.meta ||= {mrr: 3000, mon: "USD", clientes: 6}; return A; };
const planDe = id => almaC().planes.find(p => p.id === id);
{ const d = DEF.agencia; d.uno = "cliente"; d.estado = "estado";
  d.campos.find(k => k.n === "estado").o = ALMA_ETAPAS; d.campos.find(k => k.n === "cliente").l = "Cliente o marca";
  const iS = d.campos.findIndex(k => k.n === "servicio"); d.campos.splice(iS, 1, F("plan", "Plan contratado", "sel", {o: () => ["", ...almaC().planes.filter(p => p.tipo === "Mensual").map(p => p.n)]}), F("extras", "Servicios extra", "text", {ph: "Branding, Pack UGC…"}));
  const iF = d.campos.findIndex(k => k.n === "fee"); d.campos[iF].l = "Fee mensual acordado"; d.campos.splice(iF + 1, 0, F("mon", "Moneda", "sel", {o: () => monOpc()}));
  const iC = d.campos.findIndex(k => k.n === "contacto"); d.campos.splice(iC + 1, 0, F("email", "Correo o WhatsApp"), F("ig", "Instagram de la marca"), F("nicho", "Nicho", "sel", {o: ["Moda", "Belleza", "Bienestar", "Comida", "Apps y tecnología", "Mascotas", "Educación", "Servicios", "Otro"]}), F("fuente", "¿Cómo llegó?", "sel", {o: ALMA_FUENTES}),
    F("siguiente", "Siguiente paso", "text", {full: 1, ph: "Enviar propuesta, llamar, seguimiento…"}), F("seguimiento", "Fecha del siguiente paso", "date"));
  d.campos = d.campos.filter(k => k.n !== "tareas");
  d.ficha = r => `<div class="chips">${r.plan ? chip(r.plan, "ro") : ""}${r.fee ? chip(dinero(+r.fee, r.mon) + "/mes", "am") : ""}${r.nicho ? chip(r.nicho) : ""}</div>${r.siguiente ? `<small>→ ${esc(r.siguiente)}${r.seguimiento ? " · " + fCorta(r.seguimiento) : ""}</small>` : ""}`;
}
Object.assign(DEF, {
  almatareas: {uno: "tarea", tit: "t", campos: [F("t", "Tarea", "text", {req: 1, full: 1}), F("cliente", "Cliente", "sel", {o: () => ["", ...col("agencia").map(c => c.cliente)]}), F("fecha", "Para cuándo", "date"), F("hora", "Hora", "time"),
    F("tipo", "Tipo", "sel", {o: ["Contenido", "Diseño", "Reunión", "Reporte", "Publicidad", "Administrativo", "Ventas", "Otro"]}), F("hecha", "Hecha", "check")]},
  almapagos: {uno: "cobro", tit: "concepto", campos: [F("concepto", "Concepto", "text", {req: 1, full: 1}), F("cliente", "Cliente", "sel", {o: () => ["", ...col("agencia").map(c => c.cliente)]}), F("m", "Monto", "num", {req: 1}),
    F("mon", "Moneda", "sel", {o: () => monOpc()}), F("fecha", "Fecha de cobro", "date"), F("estado", "Estado", "sel", {o: ["Pendiente", "Pagado"]})]},
  almaherr: {uno: "herramienta", tit: "n", campos: [F("n", "Herramienta", "text", {req: 1}), F("m", "Costo", "num"), F("mon", "Moneda", "sel", {o: () => monOpc()}), F("ciclo", "Cada", "sel", {o: ["Mes", "Año"]}), F("para", "Para qué la uso", "text", {full: 1})]}
});
const cliDe = n => col("agencia").find(c => c.cliente === n);
const feeBase = c => conv(+c.fee || (planDe(almaC().planes.find(p => p.n === c.plan)?.id)?.precio || 0), +c.fee ? c.mon : almaC().planes.find(p => p.n === c.plan)?.mon);
function almaStats() {
  const cs = col("agencia"), act = cs.filter(c => c.estado === "Activo"), mrr = act.reduce((s, c) => s + feeBase(c), 0), A = almaC();
  const pipe = cs.filter(c => ["Lead", "Contactado", "Propuesta"].includes(c.estado)).reduce((s, c) => s + feeBase(c), 0);
  const pagos = col("almapagos"), pend = pagos.filter(p => p.estado !== "Pagado"), venc = pend.filter(p => p.fecha && p.fecha < hoy());
  const herr = col("almaherr").reduce((s, h) => s + conv(+h.m || 0, h.mon) / (h.ciclo === "Año" ? 12 : 1), 0);
  const mes = hoy().slice(0, 7), cobradoMes = pagos.filter(p => p.estado === "Pagado" && (p.fecha || "").startsWith(mes)).reduce((s, p) => s + conv(p.m, p.mon), 0);
  const lz = ALMA_LANZ.flatMap(([f, ts]) => ts.map((t, i) => `${f}|${i}`)), lzOk = lz.filter(k => A.lanz[k]).length;
  return {cs, act, mrr, pipe, pend, venc, herr, cobradoMes, lz: lz.length, lzOk, metaMrr: conv(A.meta.mrr, A.meta.mon)};
}
function vAlma() {
  const S = ["Resumen", "Clientes", "Tareas", "Planes y precios", "Cobros", "Marca", "Lanzamiento"], s = subDe("agencia", S), A = almaC(), st = almaStats();
  if (ui.almaCli && porId(col("agencia"), ui.almaCli)) return vAlmaCliente(porId(col("agencia"), ui.almaCli));
  ui.almaCli = null;
  const hero = `<section class="hero hero-alma"><div><small class="alma-k">AGENCIA DE MARKETING</small><h2>Alma Studio ✨</h2><p>${esc(A.marca.eslogan || "")}</p>
    <div class="barra-p" style="margin-top:12px"><div style="width:${Math.min(100, pct(st.mrr, st.metaMrr))}%"></div></div><p class="sub" style="color:var(--am2)">${dinero(st.mrr)} de ${dinero(st.metaMrr)} de meta mensual · ${st.act.length}/${A.meta.clientes} clientes</p></div>
    <div class="cifras alma-cifras"><div class="cifra"><small><b>Ingreso mensual recurrente</b></small><span class="num">${dinero(st.mrr)}</span></div><div class="cifra"><small><b>En negociación</b></small><span class="num">${dinero(st.pipe)}</span></div><div class="cifra"><small><b>Cobrado este mes</b></small><span class="num">${dinero(st.cobradoMes)}</span></div></div></section>`;
  let c = "";
  if (s === "Resumen") {
    const tareas = col("almatareas").filter(t => !t.hecha).sort((a, b) => (a.fecha || "9").localeCompare(b.fecha || "9")).slice(0, 8);
    const seg = st.cs.filter(x => x.seguimiento && !["Terminado"].includes(x.estado) && x.seguimiento <= masDias(hoy(), 3)).sort((a, b) => a.seguimiento.localeCompare(b.seguimiento));
    c = `<section class="t s4 am"><h2>🚀 Lanzamiento</h2><p class="num" style="font-family:Fredoka;font-size:2.2rem">${pct(st.lzOk, st.lz)}%</p><div class="barra-p"><div style="width:${pct(st.lzOk, st.lz)}%"></div></div><p class="sub">${st.lzOk} de ${st.lz} pasos. Siguiente: ${esc(ALMA_LANZ.flatMap(([f, ts]) => ts.map((t, i) => [f + "|" + i, t])).find(([k]) => !A.lanz[k])?.[1] || "¡todo listo! 🎉")}</p><button class="btn mini" data-act="sub" data-s="agencia" data-id="Lanzamiento">Ver hoja de ruta</button></section>
      <section class="t s4 ro"><h2>📞 Seguimientos</h2><ul class="lista">${seg.map(x => `<li><span class="chip ${x.seguimiento < hoy() ? "vi" : ""}">${x.seguimiento < hoy() ? "Atrasado" : fCorta(x.seguimiento)}</span><button class="txt enlace-n" data-act="alma-cli" data-id="${x.id}"><b>${esc(x.cliente)}</b><br><span class="sub">${esc(x.siguiente || x.estado)}</span></button></li>`).join("") || `<li class="vacio">Sin seguimientos para estos días</li>`}</ul></section>
      <section class="t s4"><h2>💸 Cobros pendientes</h2><ul class="lista">${st.pend.slice(0, 6).map(p => `<li><span class="chip ${p.fecha && p.fecha < hoy() ? "vi" : ""}">${p.fecha ? fCorta(p.fecha) : "—"}</span><span class="txt">${esc(p.concepto)}<br><span class="sub">${esc(p.cliente || "")}</span></span><span class="der">${dinero(p.m, p.mon)}</span>${check("alma-pagado", p.id, false)}</li>`).join("") || `<li class="vacio">Nada pendiente</li>`}</ul></section>
      <section class="t s7"><h2>✅ Próximas tareas ${btnNuevo("almatareas", "+ Tarea", "mini")}</h2><ul class="lista">${tareas.map(filaAlmaT).join("") || `<li class="vacio">Sin tareas pendientes</li>`}</ul></section>
      <section class="t s5"><h2>Embudo de clientes</h2>${ALMA_ETAPAS.map(e => { const n = st.cs.filter(x => x.estado === e).length; return `<div class="cat-fila"><div class="top"><span>${e}</span><span>${n}</span></div><div class="barra-p"><div style="width:${pct(n, st.cs.length || 1)}%"></div></div></div>`; }).join("")}
        <p class="sub" style="margin-top:8px">Tasa de cierre: ${pct(st.cs.filter(x => ["Activo", "En pausa", "Terminado"].includes(x.estado)).length, st.cs.length)}% · Costos de herramientas: ${dinero(st.herr)}/mes · Margen estimado: ${dinero(st.mrr - st.herr)}/mes</p></section>
      <section class="t s12"><h2>Ingresos de la agencia</h2><div class="fig" style="min-height:220px"><canvas id="ch-alma"></canvas></div></section>`;
  } else if (s === "Clientes") {
    c = `<section class="t s12"><h2>Clientes y prospectos ${btnNuevo("agencia", "+ Cliente o lead", "mini")}</h2><p class="sub">Arrastra las tarjetas entre etapas. Toca una para ver su ficha completa.</p>
      <div class="alma-kanban">${ALMA_ETAPAS.map(e => `<div class="ak-col"><h3>${e} <span class="chip">${st.cs.filter(x => x.estado === e).length}</span></h3><div class="ak-lista" data-alma-etapa="${e}">${st.cs.filter(x => x.estado === e).map(x => `<div class="ak-card" data-id="${x.id}" data-act="alma-cli"><b>${esc(x.cliente)}</b>${DEF.agencia.ficha(x)}${x.onb && x.estado === "Activo" ? `<small>Onboarding ${pct(ALMA_ONB.filter((_, i) => x.onb[i]).length, ALMA_ONB.length)}%</small>` : ""}</div>`).join("")}</div></div>`).join("")}</div></section>`;
  } else if (s === "Tareas") { const f = ui.almaTF || "Pendientes", ts = col("almatareas").filter(t => f === "Todas" || (f === "Hechas" ? t.hecha : !t.hecha)).sort((a, b) => (a.fecha || "9").localeCompare(b.fecha || "9"));
    c = `<section class="t s12"><h2>Tareas de la agencia ${btnNuevo("almatareas", "+ Tarea", "mini")}</h2><div class="chips" style="margin-bottom:10px">${["Pendientes", "Hechas", "Todas"].map(x => `<button class="chip ${x === f ? "vi" : ""}" data-act="alma-tf" data-id="${x}">${x}</button>`).join("")}</div>
      <form class="f" data-form="alma-t"><input name="t" placeholder="Nueva tarea rápida" required><select name="cliente"><option value="">Sin cliente</option>${col("agencia").map(x => `<option>${esc(x.cliente)}</option>`).join("")}</select><input type="date" name="fecha"><button class="btn">+</button></form>
      <ul class="lista">${ts.map(filaAlmaT).join("") || `<li class="vacio">Nada por aquí</li>`}</ul><p class="sub">Las tareas con fecha aparecen en tu Agenda.</p></section>`; }
  else if (s === "Planes y precios") { const mens = A.planes.filter(p => p.tipo === "Mensual" && p.id.startsWith("pl-")), otros = A.planes.filter(p => !mens.includes(p));
    c = `<section class="t s12"><h2>Planes mensuales</h2><p class="sub">Es una propuesta inicial de precios en dólares para clientes de Colombia y México. Toca ✎ para ajustar nombre, precio o lo que incluye.</p>
      <div class="planes">${mens.map(p => tarjetaPlan(p)).join("")}</div></section>
      <section class="t s12"><h2>Servicios extra y únicos ${`<button class="btn mini" data-act="alma-plan-nuevo">+ Servicio</button>`}</h2><div class="planes extras">${otros.map(p => tarjetaPlan(p)).join("")}</div>
      <p class="sub">Consejo: ofrece la Auditoría como puerta de entrada; si el cliente contrata un plan en 30 días, descuéntala del primer mes.</p></section>
      ${ui.almaPlanEd ? modalPlan() : ""}`; }
  else if (s === "Cobros") { const ps = [...col("almapagos")].sort((a, b) => (b.fecha || "").localeCompare(a.fecha || ""));
    c = `<section class="t s7"><h2>Cobros ${btnNuevo("almapagos", "+ Cobro", "mini")}</h2><div class="fila-btn" style="margin-bottom:8px"><button class="btn cl mini" data-act="alma-cobros-mes">⚡ Crear cobros de este mes a clientes activos</button></div>
      <ul class="lista">${ps.map(p => `<li class="${p.estado === "Pagado" ? "hecha" : ""}">${check("alma-pagado", p.id, p.estado === "Pagado")}<span class="chip ${p.estado !== "Pagado" && p.fecha && p.fecha < hoy() ? "vi" : ""}">${p.fecha ? fCorta(p.fecha) : "—"}</span><span class="txt">${esc(p.concepto)}<br><span class="sub">${esc(p.cliente || "")}</span></span><span class="der">${dinero(p.m, p.mon)}</span><button class="x" data-act="reg-abrir" data-c="almapagos" data-id="${p.id}">✎</button></li>`).join("") || `<li class="vacio">Sin cobros registrados</li>`}</ul>
      <p class="sub">Al marcar un cobro como pagado pasa solo a Finanzas como ingreso de «Agencia».</p></section>
      <section class="t s5 am"><h2>Herramientas y costos ${btnNuevo("almaherr", "+", "mini")}</h2><ul class="lista">${col("almaherr").map(h => `<li><span class="txt">${esc(h.n)}<br><span class="sub">${esc(h.para || "")}</span></span><span class="der">${dinero(+h.m || 0, h.mon)}/${(h.ciclo || "Mes").toLowerCase()}</span><button class="x" data-act="reg-abrir" data-c="almaherr" data-id="${h.id}">✎</button></li>`).join("") || `<li class="vacio">Canva, CapCut, Meta Business, herramientas de IA…</li>`}</ul>
      <form class="f fg" data-form="alma-meta" style="margin-top:12px"><label class="campo">Meta de ingreso mensual<input type="number" name="mrr" value="${A.meta.mrr}"></label><label class="campo">Moneda<select name="mon">${monOpc().map(m => `<option ${m === A.meta.mon ? "selected" : ""}>${m}</option>`).join("")}</select></label><label class="campo">Meta de clientes activos<input type="number" name="clientes" value="${A.meta.clientes}"></label><div class="fila-btn full"><button class="btn mini">Guardar metas</button></div></form></section>`; }
  else if (s === "Marca") { const M = A.marca, campos = [["eslogan", "Eslogan", 1], ["mision", "Misión", 3], ["vision", "Visión", 2], ["valores", "Valores (uno por línea)", 5], ["cliente", "Cliente ideal", 3], ["diferencial", "Lo que nos hace diferentes", 3], ["tono", "Tono de comunicación", 2], ["redes", "Redes de la agencia", 1], ["colores", "Colores de marca", 1], ["contacto", "Contacto para propuestas (correo, WhatsApp, web)", 1]];
    c = `<section class="t s12 cr"><h2>Identidad de Alma Studio</h2><p class="sub">Te dejé una propuesta basada en tu perfil (UGC, marketing digital, IA y tecnología). Edítala hasta que te represente.</p>
      <form class="f fg" data-form="alma-marca">${campos.map(([k, l, r]) => `<label class="campo ${r > 1 ? "full" : ""}">${l}${r > 1 ? `<textarea name="${k}" rows="${r}">${esc(M[k] || "")}</textarea>` : `<input name="${k}" value="${esc(M[k] || "")}">`}</label>`).join("")}
      <div class="fila-btn full"><button class="btn am">Guardar</button><button type="button" class="btn cl" data-act="alma-propuesta" data-id="">📄 Ver presentación de la agencia</button></div></form></section>`; }
  else c = `<section class="t s12"><h2>Hoja de ruta para lanzar Alma Studio</h2><div class="lanz">${ALMA_LANZ.map(([f, ts]) => { const ok = ts.filter((_, i) => A.lanz[f + "|" + i]).length; return `<div class="lanz-f"><h3>${f} <span class="chip ${ok === ts.length ? "vi" : "am"}">${ok}/${ts.length}</span></h3><ul class="lista">${ts.map((t, i) => `<li class="${A.lanz[f + "|" + i] ? "hecha" : ""}">${check("alma-lanz", f + "|" + i, A.lanz[f + "|" + i])}<span class="txt">${esc(t)}</span></li>`).join("")}</ul></div>`; }).join("")}</div>
      <p class="sub">Para temas legales y tributarios consulta con un contador: depende de si facturas desde Colombia o México.</p></section>`;
  return hero + subtabs("agencia", S) + c;
}
const filaAlmaT = t => `<li class="${t.hecha ? "hecha" : ""}">${check("alma-t", t.id, t.hecha)}<span class="txt">${esc(t.t)}<br><span class="sub">${[t.cliente, t.tipo, t.fecha ? (t.fecha < hoy() && !t.hecha ? "⚠ " : "") + fCorta(t.fecha) + (t.hora ? " " + t.hora : "") : ""].filter(Boolean).map(esc).join(" · ")}</span></span><button class="x" data-act="reg-abrir" data-c="almatareas" data-id="${t.id}">✎</button></li>`;
const tarjetaPlan = p => `<div class="plan ${p.top ? "top" : ""}">${p.top ? `<span class="plan-top">Más elegido</span>` : ""}<h3>${esc(p.n)}</h3><small>${esc(p.lema || "")}</small>
  <p class="plan-precio">${dinero(+p.precio, p.mon)}<small>${p.tipo === "Mensual" ? "/mes" : p.tipo === "Por hora" ? "/hora" : " pago único"}</small></p>${(p.mon || "USD") !== monBase() ? `<small class="conv">≈ ${dinero(conv(+p.precio, p.mon))}</small>` : ""}
  <ul>${lineas(p.incluye).map(x => `<li>${esc(x)}</li>`).join("")}</ul>${p.ideal ? `<p class="sub">Ideal para: ${esc(p.ideal)}</p>` : ""}<button class="btn cl mini" data-act="alma-plan-ed" data-id="${p.id}">✎ Editar</button></div>`;
function modalPlan() { const p = ui.almaPlanEd === "nuevo" ? {id: "", n: "", lema: "", precio: "", mon: "USD", tipo: "Único", incluye: "", ideal: ""} : planDe(ui.almaPlanEd); if (!p) return "";
  return `<section class="t s12 am"><h2>${p.id ? "Editar " + esc(p.n) : "Nuevo servicio"}</h2><form class="f fg" data-form="alma-plan" data-id="${p.id}"><label class="campo">Nombre<input name="n" value="${esc(p.n)}" required></label><label class="campo">Frase corta<input name="lema" value="${esc(p.lema || "")}"></label>
    <label class="campo">Precio<input type="number" name="precio" value="${p.precio}"></label><label class="campo">Moneda<select name="mon">${monOpc().map(m => `<option ${m === p.mon ? "selected" : ""}>${m}</option>`).join("")}</select></label><label class="campo">Cobro<select name="tipo">${["Mensual", "Único", "Por hora"].map(t => `<option ${t === p.tipo ? "selected" : ""}>${t}</option>`).join("")}</select></label>
    <label class="campo full">Qué incluye (uno por línea)<textarea name="incluye" rows="6">${esc(p.incluye || "")}</textarea></label><label class="campo full">Ideal para<input name="ideal" value="${esc(p.ideal || "")}"></label>
    <div class="fila-btn full" style="justify-content:space-between">${p.id ? `<button type="button" class="btn peligro mini" data-act="alma-plan-x" data-id="${p.id}">Borrar</button>` : "<span></span>"}<span><button type="button" class="btn cl" data-act="alma-plan-cerrar">Cancelar</button> <button class="btn am">Guardar</button></span></div></form></section>`; }
function vAlmaCliente(x) {
  x.onb ||= {}; const ts = col("almatareas").filter(t => t.cliente === x.cliente), ps = col("almapagos").filter(p => p.cliente === x.cliente), onbOk = ALMA_ONB.filter((_, i) => x.onb[i]).length;
  const pagado = ps.filter(p => p.estado === "Pagado").reduce((s, p) => s + conv(p.m, p.mon), 0);
  return `<div class="v-cab alma-cab"><button class="btn cl mini" data-act="alma-cli-x">‹ Alma Studio</button><div><h2>${esc(x.cliente)}</h2><p>${[x.nicho, x.ig, x.contacto, x.email].filter(Boolean).map(esc).join(" · ")}</p><div class="chips">${chip(x.estado || "Lead", "am")}${x.plan ? chip(x.plan, "ro") : ""}${x.fee ? chip(dinero(+x.fee, x.mon) + "/mes") : ""}${x.fuente ? chip("vía " + x.fuente) : ""}</div></div>
    <div class="fila-btn"><button class="btn am mini" data-act="reg-abrir" data-c="agencia" data-id="${x.id}">✎ Editar</button><button class="btn ro mini" data-act="alma-propuesta" data-id="${x.id}">📄 Propuesta</button></div></div>
    <section class="t s4 am"><h2>Etapa</h2><div class="chips">${ALMA_ETAPAS.map(e => `<button class="chip ${e === x.estado ? "vi" : ""}" data-act="alma-etapa" data-id="${e}">${e}</button>`).join("")}</div>
      ${x.siguiente ? `<p style="margin-top:10px"><b>Siguiente paso:</b> ${esc(x.siguiente)}${x.seguimiento ? ` · ${fLarga(x.seguimiento)}` : ""}</p>` : ""}
      <div class="stats v-stats" style="margin-top:10px"><div class="stat"><span class="num">${dinero(pagado)}</span><small>cobrado en total</small></div><div class="stat"><span class="num">${x.inicio ? Math.max(0, Math.floor(difDias(x.inicio, hoy()) / 30)) : 0}</span><small>meses juntos</small></div></div></section>
    <section class="t s4 ro"><h2>Onboarding <span class="chip">${onbOk}/${ALMA_ONB.length}</span></h2><div class="barra-p"><div style="width:${pct(onbOk, ALMA_ONB.length)}%"></div></div><ul class="lista">${ALMA_ONB.map((t, i) => `<li class="${x.onb[i] ? "hecha" : ""}">${check("alma-onb", i, x.onb[i])}<span class="txt">${t}</span></li>`).join("")}</ul></section>
    <section class="t s4"><h2>Tareas</h2><form class="f" data-form="alma-t"><input type="hidden" name="cliente" value="${esc(x.cliente)}"><input name="t" placeholder="Nueva tarea" required><input type="date" name="fecha"><button class="btn mini">+</button></form><ul class="lista">${ts.sort((a, b) => (a.hecha - b.hecha) || (a.fecha || "9").localeCompare(b.fecha || "9")).map(filaAlmaT).join("") || `<li class="vacio">Sin tareas</li>`}</ul></section>
    <section class="t s6"><h2>Cobros <button class="btn mini" data-act="reg-nuevo" data-c="almapagos" data-k="cliente" data-v="${esc(x.cliente)}">+ Cobro</button></h2><ul class="lista">${ps.map(p => `<li class="${p.estado === "Pagado" ? "hecha" : ""}">${check("alma-pagado", p.id, p.estado === "Pagado")}<span class="chip">${p.fecha ? fCorta(p.fecha) : "—"}</span><span class="txt">${esc(p.concepto)}</span><span class="der">${dinero(p.m, p.mon)}</span></li>`).join("") || `<li class="vacio">Sin cobros</li>`}</ul></section>
    <section class="t s6 cr"><h2>Entregables y notas</h2>${x.entregables ? `<h3>Entregables</h3><ul>${lineas(x.entregables).map(e => `<li>${esc(e)}</li>`).join("")}</ul>` : ""}${x.nota ? `<h3>Notas</h3><p>${esc(x.nota)}</p>` : ""}${!x.entregables && !x.nota ? `<p class="vacio">Toca «Editar» para agregar entregables y notas.</p>` : ""}</section>`;
}
function propuestaAlma(x) {
  const A = almaC(), M = A.marca, mens = A.planes.filter(p => p.tipo === "Mensual" && p.id.startsWith("pl-")), extras = A.planes.filter(p => !mens.includes(p));
  const html = `<div class="rep-barra"><button class="btn" onclick="print()">🖨️ Imprimir o guardar PDF</button><button class="btn cl" data-act="rep-cerrar">Cerrar</button></div>
  <article class="rep alma-rep"><header class="alma-portada"><small>PROPUESTA COMERCIAL</small><h1>Alma Studio</h1><p>${esc(M.eslogan)}</p>${x ? `<p class="para">Preparada para <b>${esc(x.cliente)}</b> · ${fLarga(hoy())}</p>` : ""}</header>
    <h2>Quiénes somos</h2><p>${esc(M.mision)}</p><p><b>Lo que nos hace diferentes:</b> ${esc(M.diferencial)}</p>
    <h2>Nuestros valores</h2><ul>${lineas(M.valores).map(v => `<li>${esc(v)}</li>`).join("")}</ul>
    <h2>Planes mensuales</h2><div class="rep-planes">${mens.map(p => `<div class="${x?.plan === p.n ? "elegido" : ""}"><h3>${esc(p.n)}</h3><b>${dinero(+p.precio, p.mon)}/mes</b><ul>${lineas(p.incluye).map(i => `<li>${esc(i)}</li>`).join("")}</ul></div>`).join("")}</div>
    <h2>Servicios adicionales</h2><table>${extras.map(p => `<tr><td><b>${esc(p.n)}</b><br><small>${esc(lineas(p.incluye).slice(0, 2).join(" · "))}</small></td><td>${dinero(+p.precio, p.mon)}${p.tipo === "Mensual" ? "/mes" : p.tipo === "Por hora" ? "/hora" : ""}</td></tr>`).join("")}</table>
    <h2>Cómo trabajamos</h2><ol><li>Reunión de diagnóstico y brief</li><li>Estrategia y calendario del primer mes</li><li>Producción y publicación</li><li>Reporte mensual con resultados y mejoras</li></ol>
    <p><b>Condiciones:</b> pago mensual por anticipado, contrato mínimo de 3 meses en planes mensuales. Propuesta válida por 15 días.</p>
    ${M.contacto ? `<p><b>Contacto:</b> ${esc(M.contacto)}</p>` : ""}<p class="rep-pie">Alma Studio · ${esc(M.redes || "")}</p></article>`;
  let r = document.getElementById("reporte"); if (!r) { r = document.createElement("div"); r.id = "reporte"; document.body.append(r); }
  r.innerHTML = html; r.hidden = false; document.body.classList.add("con-reporte"); scrollTo(0, 0);
}
function eventosAlma() {
  const ev = [];
  col("almatareas").forEach(t => { if (!t.fecha || t.hecha) return; const ini = t.hora ? new Date(`${t.fecha}T${t.hora}`) : fecha(t.fecha), fin = new Date(ini); if (t.hora) fin.setHours(fin.getHours() + 1); else fin.setDate(fin.getDate() + 1);
    ev.push({id: `x|almatareas|${t.id}|fecha`, title: `✨ ${t.t}${t.cliente ? " · " + t.cliente : ""}`, start: ini, end: fin, allDay: !t.hora, backgroundColor: PAL.vi, textColor: PAL.cr}); });
  col("agencia").forEach(c => { if (!c.seguimiento || c.estado === "Terminado") return; const f2 = fecha(c.seguimiento); f2.setDate(f2.getDate() + 1); ev.push({id: `x|agencia|${c.id}|seguimiento`, title: `📞 ${c.cliente}: ${c.siguiente || "seguimiento"}`, start: fecha(c.seguimiento), end: f2, allDay: true, backgroundColor: PAL.ro, textColor: PAL.ma}); });
  return ev;
}
function finanzasAlma(quiero) { col("almapagos").forEach(p => { if (p.estado === "Pagado" && +p.m > 0) quiero.set("alma:" + p.id, {tipo: "ingreso", c: `Alma Studio: ${p.concepto}${p.cliente ? " (" + p.cliente + ")" : ""}`, m: +p.m, mon: p.mon || monBase(), cat: "Agencia", d: p.fecha || hoy()}); }); }
Object.assign(ACT, {
  "alma-cli": el => { ui.almaCli = el.dataset.id; scrollTo(0, 0); },
  "alma-cli-x": () => { ui.almaCli = null; },
  "alma-etapa": el => { const x = porId(col("agencia"), ui.almaCli); if (x) { const antes = x.estado; x.estado = el.dataset.id; if (x.estado === "Activo" && antes !== "Activo") { x.inicio ||= hoy(); fiesta(); } } },
  "alma-onb": el => { const x = porId(col("agencia"), ui.almaCli); if (x) { x.onb ||= {}; x.onb[el.dataset.id] = !x.onb[el.dataset.id]; } },
  "alma-t": el => { const t = porId(col("almatareas"), el.dataset.id); if (t) t.hecha = !t.hecha; },
  "alma-tf": el => { ui.almaTF = el.dataset.id; },
  "alma-pagado": el => { const p = porId(col("almapagos"), el.dataset.id); if (p) { p.estado = p.estado === "Pagado" ? "Pendiente" : "Pagado"; if (p.estado === "Pagado") { p.fecha ||= hoy(); aviso("¡Cobrado! Pasó a Finanzas 💸"); } } },
  "alma-lanz": el => { const A = almaC(); A.lanz[el.dataset.id] = !A.lanz[el.dataset.id]; if (A.lanz[el.dataset.id]) fiesta(30); },
  "alma-plan-ed": el => { ui.almaPlanEd = el.dataset.id; setTimeout(() => document.querySelector("[data-form=alma-plan]")?.scrollIntoView({behavior: "smooth"}), 50); },
  "alma-plan-nuevo": () => { ui.almaPlanEd = "nuevo"; setTimeout(() => document.querySelector("[data-form=alma-plan]")?.scrollIntoView({behavior: "smooth"}), 50); },
  "alma-plan-cerrar": () => { ui.almaPlanEd = null; },
  "alma-plan-x": el => doble(el, "¿Seguro?", () => { const A = almaC(); A.planes = A.planes.filter(p => p.id !== el.dataset.id); ui.almaPlanEd = null; guardar(); pintar(); }),
  "alma-propuesta": el => { propuestaAlma(el.dataset.id ? porId(col("agencia"), el.dataset.id) : null); return false; },
  "alma-cobros-mes": () => { const mes = hoy().slice(0, 7); let n = 0; col("agencia").filter(c => c.estado === "Activo").forEach(c => { const m = +c.fee || planDe(almaC().planes.find(p => p.n === c.plan)?.id)?.precio; if (!m) return;
      if (col("almapagos").some(p => p.cliente === c.cliente && (p.fecha || "").startsWith(mes) && p.concepto.startsWith("Mensualidad"))) return;
      col("almapagos").push({id: uid(), concepto: `Mensualidad ${fecha(hoy()).toLocaleDateString("es", {month: "long"})}`, cliente: c.cliente, m, mon: +c.fee ? c.mon || monBase() : almaC().planes.find(p => p.n === c.plan)?.mon, fecha: `${mes}-05`, estado: "Pendiente"}); n++; });
    aviso(n ? `${n} cobro${n > 1 ? "s" : ""} creado${n > 1 ? "s" : ""}` : "No hay clientes activos con fee o ya están creados"); }
});
Object.assign(FORM, {
  "alma-marca": d => { Object.assign(almaC().marca, d); aviso("Identidad guardada ✨"); },
  "alma-meta": d => { almaC().meta = {mrr: +d.mrr || 0, mon: d.mon, clientes: +d.clientes || 0}; aviso("Metas guardadas"); },
  "alma-plan": (d, f) => { const A = almaC(), id = f.dataset.id, v = {n: d.n.trim(), lema: d.lema.trim(), precio: +d.precio || 0, mon: d.mon, tipo: d.tipo, incluye: d.incluye, ideal: d.ideal.trim()};
    if (id) Object.assign(planDe(id), v); else A.planes.push({id: "ex-" + uid(), ...v}); ui.almaPlanEd = null; aviso("Guardado ✓"); },
  "alma-t": d => { col("almatareas").push({id: uid(), creado: hoy(), t: d.t.trim(), cliente: d.cliente || "", fecha: d.fecha || "", hora: "", tipo: "", hecha: false}); }
});
MONTAR.agencia = () => {
  if (window.Sortable) document.querySelectorAll("[data-alma-etapa]").forEach(l => Sortable.create(l, {group: "alma", animation: 160, ghostClass: "fantasma", delay: 120, delayOnTouchOnly: true,
    onEnd: ev => { const x = porId(col("agencia"), ev.item.dataset.id), e = ev.to.dataset.almaEtapa; if (x && x.estado !== e) { const antes = x.estado; x.estado = e; if (e === "Activo" && antes !== "Activo") { x.inicio ||= hoy(); fiesta(); } guardar(); pintar(); } }}));
  if (document.getElementById("ch-alma") && window.Chart) { const ms = Array.from({length: 6}, (_, i) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 5 + i); return d.toISOString().slice(0, 7); });
    graf("ch-alma", {type: "bar", data: {labels: ms.map(m => fecha(m + "-01").toLocaleDateString("es", {month: "short"})), datasets: [{label: "Cobrado", data: ms.map(m => col("almapagos").filter(p => p.estado === "Pagado" && (p.fecha || "").startsWith(m)).reduce((s, p) => s + conv(p.m, p.mon), 0)), backgroundColor: PAL.ro, borderColor: PAL.ma, borderWidth: 2, borderRadius: 8}]}, options: {maintainAspectRatio: false, plugins: {legend: {display: false}}}}); }
};
{ let ch = false; col("agencia").forEach(c => { if (c.estado === "Prospecto") { c.estado = "Lead"; ch = true; } if (c.tareas && !c._migT) { lineas(c.tareas).forEach(t => col("almatareas").push({id: uid(), t, cliente: c.cliente, fecha: "", hora: "", tipo: "", hecha: false})); c._migT = 1; ch = true; } });
  (db.listas.agencia || []).forEach(x => { if (!x.hecha && !x._mig) { col("almatareas").push({id: uid(), t: x.t, cliente: "", fecha: "", hora: "", tipo: "", hecha: false}); x._mig = 1; ch = true; } });
  if (!db.alma) { almaC(); ch = true; } if (ch) guardar(); }
if (!CATS_G.includes("Agencia")) CATS_G.splice(CATS_G.length - 1, 0, "Agencia");
VISTAS.agencia = vAlma;
SECC.find(s => s[0] === "agencia")[1] = "Alma Studio";

/* ===== v13: Agradecimiento con 3 preguntas nuevas cada día ===== */
const PG = [
  ["¿Qué momento de hoy te hizo sonreír?", "¿Qué pequeño detalle disfrutaste hoy?", "¿Qué comida agradeces hoy?", "¿Qué lugar te hizo sentir bien hoy?", "¿Qué salió mejor de lo que esperabas?", "¿Qué te dio calma hoy?",
   "¿Qué aprendiste hoy?", "¿Qué sonido, olor o paisaje disfrutaste?", "¿Qué te hizo reír hoy?", "¿Qué oportunidad tienes hoy que antes no tenías?", "¿Qué cosa sencilla das por hecho y hoy agradeces?",
   "¿Qué herramienta o tecnología te facilitó el día?", "¿Qué de tu hogar agradeces hoy?", "¿Qué canción, libro o video te alegró?", "¿Qué problema se resolvió hoy?", "¿Qué te sorprendió hoy?",
   "¿Qué avance tuviste en tus metas?", "¿Qué momento quieres recordar de hoy?", "¿Qué te inspiró hoy?", "¿Qué te emociona de mañana?", "¿Qué de tu ciudad (o de México) disfrutaste hoy?"],
  ["¿Qué persona te hizo el día más bonito?", "¿A quién te gustaría darle las gracias hoy?", "¿Qué amabilidad recibiste hoy?", "¿Qué conversación te alegró?", "¿Qué amiga o amigo agradeces tener?",
   "¿Qué agradeces de tu familia hoy?", "¿Quién te enseñó algo valioso?", "¿Qué cliente, marca o seguidor te alegró?", "¿Quién creyó en ti?", "¿Qué compañero de la universidad o del voluntariado agradeces?",
   "¿A quién ayudaste hoy y cómo te sentiste?", "¿Quién te hace sentir en casa?", "¿Qué mensaje bonito recibiste?", "¿Qué persona admiras y por qué la agradeces?", "¿Qué maestra, profe o mentor agradeces?",
   "¿Quién te cuidó hoy, aunque fuera un poquito?", "¿Qué desconocido fue amable contigo?", "¿Con quién compartiste algo especial?"],
  ["¿Qué hiciste hoy de lo que te sientes orgullosa?", "¿Qué parte de tu cuerpo te sostuvo hoy?", "¿Qué cualidad tuya agradeces hoy?", "¿Qué decisión pasada agradeces hoy?", "¿Qué hábito te está cambiando la vida?",
   "¿Qué dificultad te hizo más fuerte?", "¿Qué te gusta de la persona que estás siendo?", "¿Qué hiciste hoy para cuidarte?", "¿Qué miedo enfrentaste?", "¿Qué talento usaste hoy?",
   "¿Qué límite sano pusiste?", "¿Qué meta está más cerca que hace un mes?", "¿Qué error te enseñó algo?", "¿Qué parte de tu rutina disfrutas más?", "¿Qué de tu salud agradeces hoy?",
   "¿En qué fuiste paciente contigo?", "¿Qué hiciste hoy que tu yo de hace un año admiraría?", "¿Qué sueño sigue vivo en ti?"]
];
ACT["g-mas"] = () => { ui.gMas = true; };
function pregGratitud(d, i) { const n = Math.floor(fecha(d).getTime() / 864e5), l = PG[i - 1]; return l[((n * 7 + i * 3) % l.length + l.length) % l.length]; }

/* ===== v13: Hábitos para empezar y para dejar, con estrategia ===== */
const HITOS = [1, 3, 7, 14, 21, 30, 45, 66, 90, 180, 365];
const TIPS = [
  ["🪪", "Vota por tu identidad", "Cada vez que cumples, es un voto por la persona que quieres ser. No necesitas ser perfecta, solo sumar más votos que ayer."],
  ["⏱", "La regla de los 2 minutos", "¿Sin ganas? Haz solo la versión mínima. Lo importante es no romper la cadena: empezar es el 80%."],
  ["🔗", "Ancla tu hábito", "«Después de [algo que ya haces], voy a [nuevo hábito]». Un ancla clara vale más que la motivación."],
  ["🚫", "Nunca falles dos veces", "Fallar un día es humano. Fallar dos es el inicio de otro hábito. Si ayer no pudiste, hoy haz la versión mínima."],
  ["🧱", "Hazlo difícil", "Para dejar un hábito, añade fricción: aleja el celular, no compres lo que te tienta, cierra sesión."],
  ["👀", "Hazlo visible", "Deja a la vista lo que te ayuda (los tenis, el libro, la botella de agua) y esconde lo que no."],
  ["🎁", "Prémiate al instante", "Los hábitos buenos premian tarde. Dale un premio pequeño e inmediato: tu canción favorita, un té rico, tachar en la app."],
  ["🔄", "Reemplaza, no elimines", "Un hábito que quieres dejar cumple una necesidad. Busca otra forma de cubrirla (aburrimiento, ansiedad, cansancio)."],
  ["🗺", "Si… entonces…", "Planea el obstáculo: «Si llego cansada, entonces hago 5 minutos». Decidir antes te quita la pelea del momento."],
  ["🤝", "Rodéate de quien ya lo hace", "Los hábitos se contagian. Busca personas o comunidades donde tu hábito sea lo normal."]
];
const dejarL = () => db.dejar ||= [];
const diasLimpio = h => { const ult = Object.keys(h.caidas || {}).sort().pop(), desde = ult && ult >= (h.inicio || hoy()) ? masDias(ult, 1) : h.inicio || hoy(); return Math.max(0, difDias(desde, hoy())); };
const mejorRacha = h => { let ini = h.inicio || hoy(), m = 0; Object.keys(h.caidas || {}).sort().forEach(c => { m = Math.max(m, difDias(ini, c)); ini = masDias(c, 1); }); return Math.max(m, difDias(ini, hoy())); };
const rachaDias = h => { let n = 0, d = hoy(), k = 0; if (!h.dias[d]) d = masDias(d, -1); while (k++ < 800) { if (h.dias[d]) n++; else if (tocaH(h, d)) break; d = masDias(d, -1); } return n; };
function votos() { return db.habitos.reduce((s, h) => s + Object.values(h.dias).filter(Boolean).length, 0) + dejarL().reduce((s, h) => s + diasLimpio(h), 0); }
const nivelDe = v => { const n = Math.floor(Math.sqrt(v / 4)) + 1, ini = 4 * (n - 1) ** 2, sig = 4 * n ** 2; return {n, pct: pct(v - ini, sig - ini), falta: sig - v}; };
const NOMBRES_NIV = ["Semilla", "Brote", "Raíz", "Tallo", "Hoja", "Flor", "Jardín", "Bosque", "Selva", "Leyenda"];
function tarjetaCrear(h) {
  const hecho = h.dias[hoy()], min = h.minimo && h.dias[hoy()] === "min", racha = rachaDias(h), ayer = h.dias[masDias(hoy(), -1)], n = hechosSemana(h), m = metaH(h);
  const ed = ui.habEd === h.id;
  return `<div class="hab-card ${hecho ? "hecho" : ""}" style="--hc:${h.color || PAL.ro}"><div class="hab-top"><div><b>${esc(h.t)}</b>${h.identidad ? `<small class="hab-id">🪪 ${esc(h.identidad)}</small>` : ""}</div><span class="chip ${n >= m ? "am" : ""}">${n}/${m} sem</span></div>
    ${h.cuando ? `<p class="hab-ancla">🔗 ${esc(h.cuando)}</p>` : ""}
    ${!hecho && !ayer && Object.keys(h.dias).length ? `<p class="hab-alerta">🚫 Ayer no lo hiciste: hoy no falles dos veces${h.minimo ? ` (basta con: ${esc(h.minimo)})` : ""}</p>` : ""}
    <div class="fila-btn"><button class="btn ${hecho && !min ? "am" : "ro"}" data-act="hab-hoy" data-id="${h.id}">${hecho && !min ? "✓ ¡Hecho hoy!" : "Lo hice hoy"}</button>${h.minimo ? `<button class="btn ${min ? "am" : "cl"} mini" data-act="hab-min" data-id="${h.id}" title="${esc(h.minimo)}">${min ? "✓ " : ""}Versión mínima</button>` : ""}<span class="hab-racha">🔥 ${racha} día${racha === 1 ? "" : "s"}</span></div>
    <div class="hab-puntos">${Array.from({length: 14}, (_, i) => masDias(hoy(), i - 13)).map(d => `<i class="${h.dias[d] ? "si" : ""} ${d === hoy() ? "hoy" : ""}" title="${fCorta(d)}"></i>`).join("")}</div>
    <details ${ed ? "open" : ""}><summary>Mi estrategia</summary>${formEstrategia(h, "crear")}</details></div>`;
}
function tarjetaDejar(h) {
  const n = diasLimpio(h), sig = HITOS.find(x => x > n) || n + 30, ant = [...HITOS].reverse().find(x => x <= n) || 0, cay = (h.caidas || {})[hoy()] != null;
  return `<div class="hab-card dejar ${cay ? "caida" : ""}"><div class="hab-top"><div><b>Dejar: ${esc(h.t)}</b>${h.identidad ? `<small class="hab-id">🪪 ${esc(h.identidad)}</small>` : ""}</div>${h.costo ? `<span class="chip am">ahorrado ${dinero(n * +h.costo)}</span>` : ""}</div>
    <div class="dejar-n"><span class="num">${n}</span><small>día${n === 1 ? "" : "s"} libre${n === 1 ? "" : "s"}<br>mejor racha: ${mejorRacha(h)}</small></div>
    <div class="barra-p"><div style="width:${pct(n - ant, sig - ant)}%"></div></div><p class="sub">Próximo logro: ${sig} días ${ant ? `· ya lograste ${ant} 🏅` : ""}</p>
    ${h.reemplazo ? `<p class="hab-ancla">🔄 Cuando sienta ganas: ${esc(h.reemplazo)}</p>` : ""}
    ${cay ? `<p class="hab-alerta">Está bien, mañana empiezas de nuevo. ${h.caidas[hoy()] ? `Anotaste: «${esc(h.caidas[hoy()])}»` : ""}</p>` : `<form class="f caida-f" data-form="hab-caida" data-id="${h.id}"><input name="nota" placeholder="¿Caíste? ¿Qué lo detonó? (opcional)"><button class="btn cl mini">Caí hoy</button></form>`}
    <details ${ui.habEd === h.id ? "open" : ""}><summary>Mi estrategia</summary>${formEstrategia(h, "dejar")}
      ${Object.keys(h.caidas || {}).length ? `<h3>Mis detonantes</h3><ul class="lista">${Object.entries(h.caidas).sort().reverse().slice(0, 8).map(([d, t]) => `<li><span class="chip">${fCorta(d)}</span><span class="txt">${esc(t || "—")}</span></li>`).join("")}</ul>` : ""}</details></div>`;
}
function formEstrategia(h, tipo) {
  const C = tipo === "crear" ? [["identidad", "¿Quién quiero ser? (identidad)", "Soy una persona que se cuida y lee cada día"], ["porque", "¿Por qué es importante para mí?", "Quiero tener más energía para mis proyectos"], ["cuando", "Cuándo y dónde (ancla)", "Después de lavarme los dientes, leo 10 páginas en la cama"], ["minimo", "Versión mínima (2 minutos)", "Leer 1 página"], ["obstaculo", "Si… entonces… (plan para el obstáculo)", "Si llego tarde, entonces leo 1 página"], ["recompensa", "Mi recompensa inmediata", "Un té rico mientras leo"]]
    : [["identidad", "¿Quién quiero ser? (identidad)", "Soy una persona que controla su tiempo"], ["porque", "¿Por qué lo quiero dejar?", "Me roba horas de sueño y concentración"], ["disparador", "¿Qué lo detona?", "Aburrimiento, ansiedad, tener el celular en la cama"], ["reemplazo", "¿Qué haré en su lugar?", "Respirar 1 minuto, tomar agua o salir a caminar"], ["friccion", "¿Cómo lo hago más difícil?", "Dejar el celular cargando fuera del cuarto"], ["recompensa", "Mi premio por cada semana libre", "Una salida o algo que me guste"], ["costo", "¿Cuánto dinero te cuesta por día? (opcional)", "0"]];
  return `<form class="f fg hab-est" data-form="hab-est" data-id="${h.id}" data-tipo="${tipo}">${C.map(([k, l, ph]) => `<label class="campo full">${l}<input name="${k}" value="${esc(h[k] || "")}" placeholder="${ph}" ${k === "costo" ? 'type="number" min="0"' : ""}></label>`).join("")}
    <div class="fila-btn full" style="justify-content:space-between"><button type="button" class="btn peligro mini" data-act="hab2-borrar" data-id="${h.id}" data-tipo="${tipo}">Borrar</button><button class="btn am mini">Guardar estrategia</button></div></form>`;
}
function vHabitos2() {
  const S = ["Hoy", "Semana", "Gráficas", "Estrategias"], s = subDe("habitos", S), v = votos(), nv = nivelDe(v), tip = TIPS[Math.floor(fecha(hoy()).getTime() / 864e5) % TIPS.length];
  const hechos = db.habitos.filter(h => h.dias[hoy()]).length;
  const hero = `<section class="hero hero-hab"><div><small class="alma-k">NIVEL ${nv.n} · ${NOMBRES_NIV[Math.min(nv.n - 1, NOMBRES_NIV.length - 1)].toUpperCase()}</small><h2>${hechos}/${db.habitos.length} hábitos hoy ${hechos && hechos === db.habitos.length ? "🎉" : "🌱"}</h2>
      <p>Llevas <b>${num(v)}</b> votos por la persona que quieres ser. Te faltan ${nv.falta} para el siguiente nivel.</p><div class="barra-p" style="margin-top:10px"><div style="width:${nv.pct}%"></div></div></div>
    <div class="tip-hab"><b>${tip[0]} ${tip[1]}</b><p>${tip[2]}</p></div></section>`;
  let c = "";
  if (s === "Hoy") c = `<section class="t s12 hab-impl"><h2>🌱 Quiero implementar</h2><div class="hab-cards">${db.habitos.map(tarjetaCrear).join("") || `<p class="vacio">Añade el primer hábito que quieres empezar.</p>`}</div>
      ${plantillasH()}<form class="f" data-form="hab2" data-tipo="crear"><input name="t" placeholder="Nuevo hábito: leer, tomar agua, entrenar…" required><button class="btn">+</button></form></section>
    <section class="t s12 vi-s"><h2>🚫 Quiero dejar</h2><div class="hab-cards">${dejarL().map(tarjetaDejar).join("") || `<p class="vacio">¿Qué quieres soltar? Redes antes de dormir, comer a deshoras, procrastinar…</p>`}</div>
      <form class="f" data-form="hab2" data-tipo="dejar"><input name="t" placeholder="Hábito que quiero dejar" required><button class="btn">+</button></form></section>`;
  else if (s === "Semana") c = vHabitos();
  else if (s === "Gráficas") c = habGraficas();
  else c = `<section class="t s12"><h2>Estrategias que funcionan</h2><div class="tips-g">${TIPS.map(([i, t, d]) => `<div class="tip"><b>${i} ${t}</b><p>${d}</p></div>`).join("")}</div>
      <p class="sub" style="margin-top:10px">Al crear un hábito, abre «Mi estrategia» y llena tu identidad, tu ancla y tu versión mínima: así la app te recuerda el plan justo cuando lo necesitas.</p></section>`;
  return hero + subtabs("habitos", S) + c;
}
function dejarInicio() { const l = dejarL(); if (!l.length) return ""; return `<section class="t s12"><h2>🚫 Soltando hábitos</h2><div class="chips">${l.map(h => chip(`${esc(h.t)}: ${diasLimpio(h)} días libre`, "vi")).join("")}</div></section>`; }
Object.assign(ACT, {
  "hab-hoy": el => { const h = porId(db.habitos, el.dataset.id); if (!h) return; if (h.dias[hoy()] === true) delete h.dias[hoy()]; else { h.dias[hoy()] = true; const r = rachaDias(h); fiesta(30); aviso(HITOS.includes(r) ? `🏅 ¡${r} días seguidos!` : ["¡Un voto más por tu mejor versión!", "¡Bien hecho! 💪", "¡Sigue así! ✨", "Eso es constancia 🔥"][r % 4]); } },
  "hab-min": el => { const h = porId(db.habitos, el.dataset.id); if (!h) return; if (h.dias[hoy()] === "min") delete h.dias[hoy()]; else { h.dias[hoy()] = "min"; aviso("Versión mínima cuenta. ¡No rompiste la cadena! 🔗"); } },
  "hab2-borrar": el => doble(el, "¿Seguro?", () => { if (el.dataset.tipo === "dejar") db.dejar = dejarL().filter(h => h.id !== el.dataset.id); else db.habitos = db.habitos.filter(h => h.id !== el.dataset.id); guardar(); pintar(); })
});
Object.assign(FORM, {
  hab2: (d, f) => { const t = d.t.trim(); if (!t) return; const id = uid(); if (f.dataset.tipo === "dejar") dejarL().push({id, t, inicio: hoy(), caidas: {}}); else db.habitos.push({id, t, meta: 7, frec: "diario", color: HCOL[db.habitos.length % HCOL.length], dias: {}}); ui.habEd = id; aviso("Ahora define tu estrategia 👇"); },
  "hab-est": (d, f) => { const h = porId(f.dataset.tipo === "dejar" ? dejarL() : db.habitos, f.dataset.id); if (!h) return; Object.entries(d).forEach(([k, v]) => h[k] = String(v).trim()); ui.habEd = null; aviso("Estrategia guardada ✓"); },
  "hab-caida": (d, f) => { const h = porId(dejarL(), f.dataset.id); if (!h) return; (h.caidas ||= {})[hoy()] = d.nota.trim(); aviso("Gracias por ser honesta. Mañana empiezas de nuevo 💛"); }
});
VISTAS.habitos = vHabitos2;

/* =========================================================
   v14: MI CEREBRO (pensamientos y aprendizajes conectados con hilos)
   ========================================================= */
const TIPOS_N = {"Aprendizaje": ["💡", "#E0B800"], "Pensamiento": ["💭", "#FF8FB8"], "Algo que vi": ["👀", "#3B82C4"], "Idea": ["✨", "#7B1E3A"], "Pregunta": ["❓", "#9B6FB5"], "Cita": ["❝", "#5FAE73"]};
const FUENTES_N = ["Clase", "Libro", "Video o pódcast", "Conversación", "Redes", "Curso", "Experiencia propia", "Evento", "Otro"];
Object.assign(DEF, {notas: {uno: "nota", tit: "titulo", campos: [F("tipo", "Tipo", "sel", {o: Object.keys(TIPOS_N)}), F("titulo", "En una frase", "text", {req: 1, full: 1, ph: "Ej: Los hooks de 3 segundos retienen más"}),
  F("texto", "Desarróllalo (qué aprendiste, qué pensaste, qué viste)", "area", {rows: 6}), F("temas", "Temas (separados por comas)", "text", {full: 1, ph: "marketing, IA, robótica"}),
  F("fuente", "¿Dónde lo aprendiste o viste?", "sel", {o: FUENTES_N}), F("ref", "Referencia (libro, link, persona)", "text", {full: 1}), F("fecha", "Fecha", "date", {def: hoy}), F("foto", "Imagen", "img")]}});
const temasDe = n => String(n.temas || "").split(",").map(t => t.trim().toLowerCase()).filter(Boolean);
const hilos = () => db.hilos ||= [];
const vecinos = id => hilos().filter(h => h.a === id || h.b === id).map(h => h.a === id ? h.b : h.a);
function sugerencias(n) {
  const pal = s => new Set(String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").split(/[^a-zñ0-9]+/).filter(w => w.length > 4));
  const mias = pal(n.titulo + " " + n.texto), ts = temasDe(n), ya = new Set([n.id, ...vecinos(n.id)]);
  return col("notas").filter(x => !ya.has(x.id)).map(x => { const otras = pal(x.titulo + " " + x.texto); let s = 0; otras.forEach(w => { if (mias.has(w)) s++; }); s += 3 * temasDe(x).filter(t => ts.includes(t)).length; return {x, s}; }).filter(o => o.s >= 2).sort((a, b) => b.s - a.s).slice(0, 4).map(o => o.x);
}
/* --- grafo --- */
let grafo = null;
function datosGrafo() {
  const f = ui.cerFiltro || "", ns = col("notas").filter(n => !f || n.tipo === f || temasDe(n).includes(f)), conTemas = ui.cerTemas !== false;
  const nodos = ns.map(n => ({id: n.id, n, r: 9 + Math.min(10, 2 * (vecinos(n.id).length + temasDe(n).length)), c: (TIPOS_N[n.tipo] || TIPOS_N.Pensamiento)[1], txt: n.titulo}));
  const ids = new Set(nodos.map(x => x.id)), aristas = hilos().filter(h => ids.has(h.a) && ids.has(h.b)).map(h => ({a: h.a, b: h.b, hilo: 1}));
  if (conTemas) { const cuenta = {}; ns.forEach(n => temasDe(n).forEach(t => cuenta[t] = (cuenta[t] || 0) + 1));
    Object.entries(cuenta).forEach(([t, k]) => { nodos.push({id: "t:" + t, tema: t, r: 7 + Math.min(14, k * 2), c: PAL.ma, txt: "#" + t}); ns.filter(n => temasDe(n).includes(t)).forEach(n => aristas.push({a: n.id, b: "t:" + t})); }); }
  return {nodos, aristas};
}
function montarGrafo() {
  const el = document.getElementById("grafo"); if (!el) { grafo = null; return; }
  const {nodos, aristas} = datosGrafo(), W = el.clientWidth || 800, H = el.clientHeight || 560, prev = grafo?.pos || {};
  const idx = {}; nodos.forEach((n, i) => { idx[n.id] = i; const p = prev[n.id]; n.x = p ? p.x : W / 2 + (Math.random() - .5) * W * .6; n.y = p ? p.y : H / 2 + (Math.random() - .5) * H * .6; n.vx = 0; n.vy = 0; });
  const A = aristas.map(e => [idx[e.a], idx[e.b], e.hilo]).filter(e => e[0] != null && e[1] != null);
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet"><g class="gz"><g class="ga">${A.map(([a, b, h]) => `<line class="${h ? "hilo" : "tema-l"}"/>`).join("")}</g><g class="gn">${nodos.map(n => `<g class="nodo ${n.tema ? "tema" : ""} ${ui.cerSel === n.id ? "sel" : ""}" data-i="${idx[n.id]}"><circle r="${n.r}" fill="${n.tema ? PAL.cr : n.c}" stroke="${n.tema ? PAL.ma : PAL.ma}"/>${n.tema ? "" : `<text class="ic" dy="4">${(TIPOS_N[n.n.tipo] || TIPOS_N.Pensamiento)[0]}</text>`}<text class="lb" dy="${n.r + 13}">${esc(n.txt.length > 26 ? n.txt.slice(0, 25) + "…" : n.txt)}</text></g>`).join("")}</g></g></svg>`;
  const svg = el.querySelector("svg"), gz = svg.querySelector(".gz"), lines = [...svg.querySelectorAll(".ga line")], gs = [...svg.querySelectorAll(".nodo")];
  const vista = grafo?.vista || {x: 0, y: 0, k: 1}; let calor = prev && Object.keys(prev).length ? .4 : 1, arr = null, raf = 0;
  const aplicarVista = () => gz.setAttribute("transform", `translate(${vista.x} ${vista.y}) scale(${vista.k})`);
  const dibujar = () => { A.forEach(([a, b], i) => { const l = lines[i]; l.setAttribute("x1", nodos[a].x); l.setAttribute("y1", nodos[a].y); l.setAttribute("x2", nodos[b].x); l.setAttribute("y2", nodos[b].y); });
    gs.forEach((g, i) => g.setAttribute("transform", `translate(${nodos[i].x} ${nodos[i].y})`)); };
  const paso = () => {
    const N = nodos.length;
    for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) { const a = nodos[i], b = nodos[j]; let dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy || 1; const d = Math.sqrt(d2), f = 2200 / d2; dx /= d; dy /= d; a.vx -= dx * f; a.vy -= dy * f; b.vx += dx * f; b.vy += dy * f; }
    A.forEach(([i, j, h]) => { const a = nodos[i], b = nodos[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.sqrt(dx * dx + dy * dy) || 1, L = h ? 90 : 70, f = (d - L) * .04; a.vx += dx / d * f; a.vy += dy / d * f; b.vx -= dx / d * f; b.vy -= dy / d * f; });
    nodos.forEach(n => { n.vx += (W / 2 - n.x) * .004; n.vy += (H / 2 - n.y) * .004; if (n === arr?.n) return; n.vx *= .82; n.vy *= .82; n.x += Math.max(-20, Math.min(20, n.vx * calor)); n.y += Math.max(-20, Math.min(20, n.vy * calor)); });
    calor *= .985;
  };
  const anim = () => { for (let k = 0; k < 2; k++) paso(); dibujar(); if (calor > .02 || arr) raf = requestAnimationFrame(anim); else { raf = 0; guardarPos(); } };
  const guardarPos = () => { grafo.pos = Object.fromEntries(nodos.map(n => [n.id, {x: n.x, y: n.y}])); };
  const despertar = () => { calor = Math.max(calor, .5); if (!raf) raf = requestAnimationFrame(anim); };
  const aSvg = e => { const r = svg.getBoundingClientRect(), s = Math.min(r.width / W, r.height / H), ox = (r.width - W * s) / 2, oy = (r.height - H * s) / 2; return {x: ((e.clientX - r.left - ox) / s - vista.x) / vista.k, y: ((e.clientY - r.top - oy) / s - vista.y) / vista.k, s}; };
  let pan = null, movio = false;
  svg.addEventListener("pointerdown", e => { movio = false; const g = e.target.closest(".nodo"); svg.setPointerCapture(e.pointerId);
    if (g) { const n = nodos[+g.dataset.i], p = aSvg(e); arr = {n, dx: n.x - p.x, dy: n.y - p.y}; despertar(); } else pan = {x: e.clientX, y: e.clientY, vx: vista.x, vy: vista.y, s: aSvg(e).s}; });
  svg.addEventListener("pointermove", e => { if (arr) { const p = aSvg(e); arr.n.x = p.x + arr.dx; arr.n.y = p.y + arr.dy; arr.n.vx = arr.n.vy = 0; movio = true; }
    else if (pan) { vista.x = pan.vx + (e.clientX - pan.x) / pan.s; vista.y = pan.vy + (e.clientY - pan.y) / pan.s; movio = true; aplicarVista(); } });
  svg.addEventListener("pointerup", e => { const g = e.target.closest(".nodo"); if (arr && !movio && g) { const n = nodos[+g.dataset.i]; ui.cerSel = n.id; guardarPos(); pintar(); } arr = null; pan = null; });
  svg.addEventListener("wheel", e => { e.preventDefault(); const p = aSvg(e), k2 = Math.max(.3, Math.min(3, vista.k * (e.deltaY < 0 ? 1.12 : .89))); vista.x -= p.x * (k2 - vista.k); vista.y -= p.y * (k2 - vista.k); vista.k = k2; aplicarVista(); }, {passive: false});
  grafo = {pos: prev, vista, zoom: f => { vista.k = Math.max(.3, Math.min(3, vista.k * f)); vista.x = W / 2 * (1 - vista.k); vista.y = H / 2 * (1 - vista.k); aplicarVista(); }, centrar: () => { vista.x = 0; vista.y = 0; vista.k = 1; aplicarVista(); }};
  aplicarVista(); dibujar(); raf = requestAnimationFrame(anim);
}
/* --- vista --- */
const PREG_CER = ["¿Qué aprendiste hoy que no sabías ayer?", "¿Qué viste hoy que te hizo pensar?", "¿Qué idea no te deja de dar vueltas?", "¿Qué conecta lo que viste en clase con tu marca o tus proyectos?", "¿Qué frase te marcó esta semana?", "¿Qué pregunta te gustaría responder este mes?", "¿Qué aprendiste de un error reciente?"];
function vCerebro() {
  const S = ["Mapa", "Notas", "Temas"], s = subDe("ideas", S), ns = col("notas"), sel = porId(ns, ui.cerSel), temaSel = ui.cerSel?.startsWith("t:") ? ui.cerSel.slice(2) : null;
  const total = ns.length, mes = ns.filter(n => (n.fecha || n.creado || "").startsWith(hoy().slice(0, 7))).length, todosT = [...new Set(ns.flatMap(temasDe))];
  const preg = PREG_CER[Math.floor(fecha(hoy()).getTime() / 864e5) % PREG_CER.length];
  const hero = `<section class="hero hero-cerebro"><div><h2>Mi cerebro 🧠</h2><p>${preg}</p>
      <form class="f captura" data-form="cer-rapida"><select name="tipo">${Object.entries(TIPOS_N).map(([k, [i]]) => `<option value="${k}">${i} ${k}</option>`).join("")}</select><input name="titulo" placeholder="Escríbelo en una frase…" required><input name="temas" placeholder="temas, separados, por comas"><button class="btn am">Guardar</button></form></div>
    <div class="stats"><div class="stat"><span class="num">${total}</span><small>notas</small></div><div class="stat"><span class="num">${hilos().length}</span><small>hilos</small></div><div class="stat"><span class="num">${todosT.length}</span><small>temas</small></div><div class="stat"><span class="num">${mes}</span><small>este mes</small></div></div></section>`;
  let c = "";
  const panel = sel ? panelNota(sel) : temaSel ? panelTema(temaSel) : `<p class="vacio">Toca una nota del mapa para verla y conectarla con otras. Arrastra para moverlas; usa la rueda o los botones para acercar.</p>`;
  if (s === "Mapa") c = `<section class="t s8 grafo-t"><div class="chips">${["", ...Object.keys(TIPOS_N)].map(k => `<button class="chip ${(ui.cerFiltro || "") === k ? "vi" : ""}" data-act="cer-filtro" data-id="${k}">${k ? TIPOS_N[k][0] + " " + k : "Todo"}</button>`).join("")}<button class="chip ${ui.cerTemas !== false ? "am" : ""}" data-act="cer-temas"># Temas</button></div>
      <div id="grafo" class="grafo">${ns.length ? "" : `<p class="vacio" style="padding:30px">Tu mapa aparecerá aquí cuando guardes tus primeras notas.</p>`}</div>
      <div class="fila-btn grafo-ctrl"><button class="btn cl mini" data-act="cer-zoom" data-id="1.25">＋</button><button class="btn cl mini" data-act="cer-zoom" data-id="0.8">－</button><button class="btn cl mini" data-act="cer-zoom" data-id="0">Centrar</button></div></section>
    <section class="t s4 panel-n">${panel}</section>`;
  else if (s === "Notas") { const q = (ui.cerQ || "").toLowerCase(), l = [...ns].filter(n => !q || (n.titulo + " " + n.texto + " " + n.temas).toLowerCase().includes(q)).sort((a, b) => (b.fecha || "").localeCompare(a.fecha || ""));
    c = `<section class="t s8"><h2>Todas mis notas ${btnNuevo("notas", "+ Nota larga", "mini")}</h2><input class="buscar" data-cer-q placeholder="Buscar en mis notas…" value="${esc(ui.cerQ || "")}">
      <div class="notas-l">${l.map(n => `<button class="nota-c" data-act="cer-sel" data-id="${n.id}" style="--c:${(TIPOS_N[n.tipo] || TIPOS_N.Pensamiento)[1]}"><small>${(TIPOS_N[n.tipo] || TIPOS_N.Pensamiento)[0]} ${esc(n.tipo || "")} · ${n.fecha ? fCorta(n.fecha) : ""} · 🧵 ${vecinos(n.id).length}</small><b>${esc(n.titulo)}</b>${n.texto ? `<span>${esc(n.texto.slice(0, 120))}</span>` : ""}<span class="chips">${temasDe(n).map(t => `<span class="chip mini-c">#${esc(t)}</span>`).join("")}</span></button>`).join("") || `<p class="vacio">Sin notas todavía</p>`}</div></section>
    <section class="t s4 panel-n">${panel}</section>`; }
  else { const cuenta = {}; ns.forEach(n => temasDe(n).forEach(t => cuenta[t] = (cuenta[t] || 0) + 1));
    c = `<section class="t s12"><h2>Mis temas</h2><div class="nube">${Object.entries(cuenta).sort((a, b) => b[1] - a[1]).map(([t, k]) => `<button class="tema-b" style="font-size:${Math.min(2.2, .9 + k * .15)}rem" data-act="cer-sel" data-id="t:${esc(t)}">#${esc(t)} <small>${k}</small></button>`).join("") || `<p class="vacio">Añade temas a tus notas para ver qué te interesa más.</p>`}</div></section>
      ${temaSel ? `<section class="t s12 panel-n">${panelTema(temaSel)}</section>` : ""}`; }
  return hero + subtabs("ideas", S) + c;
}
function panelNota(n) {
  const [ic, col_] = TIPOS_N[n.tipo] || TIPOS_N.Pensamiento, vs = vecinos(n.id).map(id => porId(col("notas"), id)).filter(Boolean), sug = sugerencias(n);
  return `<div class="pn-cab" style="--c:${col_}"><small>${ic} ${esc(n.tipo || "")}${n.fecha ? " · " + fLarga(n.fecha) : ""}</small><h2>${esc(n.titulo)}</h2></div>
    ${n.foto ? `<img class="pn-img" src="${n.foto}" alt="">` : ""}${n.texto ? `<p class="pn-txt">${esc(n.texto)}</p>` : ""}
    <div class="chips">${temasDe(n).map(t => `<button class="chip" data-act="cer-sel" data-id="t:${esc(t)}">#${esc(t)}</button>`).join("")}${n.fuente ? chip(n.fuente, "am") : ""}</div>${n.ref ? `<p class="sub">📎 ${/^https?:/.test(n.ref) ? `<a href="${esc(n.ref)}" target="_blank" rel="noopener">${esc(n.ref)}</a>` : esc(n.ref)}</p>` : ""}
    <h3>🧵 Hilos (${vs.length})</h3><ul class="lista">${vs.map(v => `<li><button class="txt enlace-n" data-act="cer-sel" data-id="${v.id}">${(TIPOS_N[v.tipo] || TIPOS_N.Pensamiento)[0]} ${esc(v.titulo)}</button><button class="x" data-act="cer-desconectar" data-id="${v.id}" aria-label="Cortar hilo">✂</button></li>`).join("") || `<li class="vacio">Aún no está conectada</li>`}</ul>
    ${col("notas").length > 1 ? `<select data-cer-conectar="${n.id}"><option value="">+ Conectar con…</option>${col("notas").filter(x => x.id !== n.id && !vs.includes(x)).map(x => `<option value="${x.id}">${esc(x.titulo.slice(0, 60))}</option>`).join("")}</select>` : ""}
    ${sug.length ? `<h3>¿Se relaciona con…?</h3><ul class="lista">${sug.map(x => `<li><span class="txt">${esc(x.titulo)}</span><button class="btn mini" data-act="cer-conectar" data-id="${x.id}">🧵 Unir</button></li>`).join("")}</ul>` : ""}
    <div class="fila-btn" style="margin-top:10px"><button class="btn am mini" data-act="reg-abrir" data-c="notas" data-id="${n.id}">✎ Editar o ampliar</button><button class="btn cl mini" data-act="cer-cerrar">Cerrar</button></div>`;
}
function panelTema(t) { const ns = col("notas").filter(n => temasDe(n).includes(t));
  return `<div class="pn-cab" style="--c:${PAL.ma}"><small>Tema</small><h2>#${esc(t)}</h2></div><p class="sub">${ns.length} nota${ns.length === 1 ? "" : "s"} sobre este tema</p><ul class="lista">${ns.map(n => `<li><button class="txt enlace-n" data-act="cer-sel" data-id="${n.id}">${(TIPOS_N[n.tipo] || TIPOS_N.Pensamiento)[0]} ${esc(n.titulo)}</button></li>`).join("")}</ul><button class="btn cl mini" data-act="cer-cerrar">Cerrar</button>`; }
function cerebroInicio() { const ult = [...col("notas")].sort((a, b) => (b.fecha || "").localeCompare(a.fecha || ""))[0];
  return `<section class="t s12 cer-ini"><h2>🧠 ${PREG_CER[Math.floor(fecha(hoy()).getTime() / 864e5) % PREG_CER.length]} <button class="btn mini" data-act="ir" data-id="ideas">Anotar</button></h2>${ult ? `<p class="sub">Tu última nota: «${esc(ult.titulo)}»</p>` : ""}</section>`; }
const unir = (a, b) => { if (!a || !b || a === b || hilos().some(h => (h.a === a && h.b === b) || (h.a === b && h.b === a))) return false; hilos().push({id: uid(), a, b}); return true; };
Object.assign(ACT, {
  "cer-sel": el => { ui.cerSel = el.dataset.id; if (innerWidth < 900) setTimeout(() => document.querySelector(".panel-n")?.scrollIntoView({behavior: "smooth"}), 60); },
  "cer-cerrar": () => { ui.cerSel = null; },
  "cer-filtro": el => { ui.cerFiltro = el.dataset.id; },
  "cer-temas": () => { ui.cerTemas = ui.cerTemas === false; },
  "cer-zoom": el => { const f = +el.dataset.id; if (grafo) f ? grafo.zoom(f) : grafo.centrar(); return false; },
  "cer-conectar": el => { if (unir(ui.cerSel, el.dataset.id)) aviso("Hilo creado 🧵"); },
  "cer-desconectar": el => { const a = ui.cerSel, b = el.dataset.id; db.hilos = hilos().filter(h => !((h.a === a && h.b === b) || (h.a === b && h.b === a))); }
});
FORM["cer-rapida"] = d => { const n = {id: uid(), creado: hoy(), tipo: d.tipo, titulo: d.titulo.trim(), texto: "", temas: d.temas.trim(), fuente: "", ref: "", fecha: hoy()}; col("notas").push(n); ui.cerSel = n.id; aviso(`${TIPOS_N[d.tipo][0]} Guardado`); };
document.addEventListener("change", e => { const t = e.target; if (t.dataset.cerConectar && t.value) { if (unir(t.dataset.cerConectar, t.value)) { guardar(); pintar(); aviso("Hilo creado 🧵"); } } });
document.addEventListener("input", e => { const t = e.target; if (t.matches?.("[data-cer-q]")) { ui.cerQ = t.value; clearTimeout(t._t); t._t = setTimeout(() => { pintar(); const i = document.querySelector("[data-cer-q]"); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 300); } });
MONTAR.ideas = () => montarGrafo();
VISTAS.ideas = vCerebro;

/* =========================================================
   v15: MINI VIDEOS (animaciones propias) DE CADA EJERCICIO
   ========================================================= */
const MOV = (() => {
  const T = 50, M1 = 40, M2 = 40, B1 = 27, B2 = 25, SUELO = 190;
  const dir = a => [Math.sin(a * Math.PI / 180), Math.cos(a * Math.PI / 180)];
  const mas = (p, a, l) => { const d = dir(a); return [p[0] + d[0] * l, p[1] + d[1] * l]; };
  // normaliza una pose: calcula la cadera si viene anclada al pie
  const norm = q => { const p = {t: 180, l1: [0, 0], a1: [0, 0], cab: 0, rot: 0, ...q}; p.l2 ||= p.v === "f" ? [...p.l1] : [...p.l1]; p.a2 ||= [...p.a1];
    if (!p.h) { const pie = [p.pie ?? 110, p.pieY ?? SUELO], rod = mas(pie, p.l1[1] + 180, M2); p.h = mas(rod, p.l1[0] + 180, M1); } return p; };
  const mezcla = (a, b, k) => { const L = (x, y) => x + (y - x) * k, V = (x, y) => [L(x[0], y[0]), L(x[1], y[1])];
    return {v: a.v, h: V(a.h, b.h), t: L(a.t, b.t), l1: V(a.l1, b.l1), l2: V(a.l2, b.l2), a1: V(a.a1, b.a1), a2: V(a.a2, b.a2), cab: L(a.cab, b.cab), rot: L(a.rot, b.rot)}; };
  const seg = (p, q, c, w) => `<line x1="${p[0].toFixed(1)}" y1="${p[1].toFixed(1)}" x2="${q[0].toFixed(1)}" y2="${q[1].toFixed(1)}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
  function dibujar(p, props = []) {
    const fr = p.v === "f", H = p.h, Sx = mas(H, p.t, T), cab = mas(Sx, p.t + p.cab, 13);
    const lado = (s, base) => fr ? [base[0] + s * (base === H ? 7 : 13), base[1]] : base;
    const ang = (a, s) => fr && s < 0 ? [-a[0], -a[1]] : a;
    const pierna = (l, s, c) => { const c0 = lado(s, H), r = mas(c0, ang(l, s)[0], M1), pi = mas(r, ang(l, s)[1], M2); return seg(c0, r, c, 9) + seg(r, pi, c, 8) + `<circle cx="${pi[0]}" cy="${pi[1]}" r="4.5" fill="${c}"/>`; };
    const brazo = (a, s, c) => { const c0 = lado(s, Sx), co = mas(c0, ang(a, s)[0], B1), ma = mas(co, ang(a, s)[1], B2);
      return seg(c0, co, c, 7) + seg(co, ma, c, 6) + (props.includes("pesas") ? `<rect x="${ma[0] - 7}" y="${ma[1] - 3.5}" width="14" height="7" rx="3" fill="${PAL.ma}"/>` : "") + `<circle cx="${ma[0]}" cy="${ma[1]}" r="3.5" fill="${c}"/>`; };
    const lejos = "#C2788F", cerca = PAL.vi, piel = "#F2B8A0";
    const cuerpo = (fr ? pierna(p.l2, -1, cerca) + brazo(p.a2, -1, cerca) : pierna(p.l2, 1, lejos) + brazo(p.a2, 1, lejos))
      + `<line x1="${H[0]}" y1="${H[1]}" x2="${Sx[0]}" y2="${Sx[1]}" stroke="${PAL.ro}" stroke-width="${fr ? 22 : 15}" stroke-linecap="round"/>`
      + pierna(p.l1, 1, cerca) + brazo(p.a1, 1, cerca)
      + `<circle cx="${cab[0]}" cy="${cab[1]}" r="10" fill="${piel}" stroke="${PAL.ma}" stroke-width="2"/><path d="M${cab[0] - 10} ${cab[1] - 2} a10 10 0 0 1 20 0 z" fill="${PAL.ma}" transform="rotate(${180 - p.t - p.cab} ${cab[0]} ${cab[1]})"/>`;
    return p.rot ? `<g transform="rotate(${p.rot} ${H[0]} ${H[1]})">${cuerpo}</g>` : cuerpo;
  }
  const PROPS = {
    silla: `<g fill="#C9A27A" stroke="${PAL.ma}" stroke-width="2"><rect x="18" y="146" width="52" height="9" rx="2"/><rect x="20" y="155" width="6" height="35"/><rect x="62" y="155" width="6" height="35"/><rect x="18" y="104" width="6" height="44"/></g>`,
    sofa: `<g fill="#9DB4D8" stroke="${PAL.ma}" stroke-width="2"><rect x="8" y="140" width="62" height="50" rx="8"/><rect x="4" y="110" width="18" height="80" rx="8"/></g>`,
    pared: `<rect x="34" y="20" width="12" height="170" fill="#E7EAF1" stroke="${PAL.ma}" stroke-width="2"/>`,
    paredD: `<rect x="196" y="20" width="12" height="170" fill="#E7EAF1" stroke="${PAL.ma}" stroke-width="2"/>`,
    puerta: `<g stroke="${PAL.ma}" stroke-width="2"><rect x="200" y="20" width="30" height="170" fill="#D9B48A"/><circle cx="204" cy="110" r="4" fill="${PAL.am}"/></g>`,
    escalon: `<rect x="100" y="165" width="70" height="25" fill="#C9A27A" stroke="${PAL.ma}" stroke-width="2"/>`,
    mat: `<rect x="10" y="188" width="220" height="5" rx="2" fill="${PAL.ro}" opacity=".55"/>`,
    banda: ""
  };
  // ---- poses base ----
  const DE_PIE = {h: [110, 110], t: 180, l1: [0, 0], a1: [0, 0]};
  const F = (o = {}) => ({v: "f", h: [120, 110], t: 180, l1: [0, 0], a1: [8, 0], ...o});
  const BOCA_ARRIBA = {h: [125, 182], t: -91, l1: [140, 20], a1: [88, 88]};
  const CUADRU = {h: [85, 150], t: 98, l1: [0, -90], a1: [0, 0]};
  const PLANCHA = {h: [95, 161], t: 95, l1: [-71, -71], a1: [0, 90]};
  const ALTA = {h: [88, 150], t: 100, l1: [-62, -62], a1: [0, 0]};
  const BAJA = {h: [88, 172], t: 95, l1: [-76, -76], a1: [-60, 60]};
  const BOCA_ABAJO = {h: [95, 184], t: 90, l1: [-91, -91], a1: [92, 92]};
  const SENT = {pie: 115, t: 145, l1: [75, -25], a1: [95, 95]};
  const A = (kf, props = [], dur = 1.8) => ({kf: kf.map(norm), props, dur});
  const anims = {
    sentadilla: A([DE_PIE, SENT]),
    "sent-sumo": A([F({l1: [14, 0], a1: [10, 0]}), F({h: [120, 140], l1: [58, -8], a1: [60, 140]})]),
    "sent-pulso": A([{...SENT, l1: [70, -22]}, SENT], [], .6),
    "sent-salto": A([SENT, DE_PIE, {...DE_PIE, h: [110, 88], a1: [170, 175], l1: [-10, -10]}, DE_PIE, SENT], [], 2.4),
    "sent-peso": A([{...DE_PIE, a1: [10, 165]}, {...SENT, a1: [30, 160]}], ["pesas"]),
    "sent-silla": A([{...DE_PIE, h: [95, 110]}, {pie: 120, t: 150, l1: [85, -20], a1: [90, 90]}], ["silla"]),
    zancada: A([DE_PIE, {h: [86, 143], t: 180, l1: [80, 0], l2: [-20, -80], a1: [5, 0]}]),
    "zancada-lat": A([F(), F({h: [140, 128], l1: [55, -12], l2: [58, 58], a1: [80, 160]})]),
    bulgara: A([{h: [86, 120], t: 180, l1: [25, -10], l2: [-15, -120], a1: [5, 0]}, {h: [86, 143], t: 175, l1: [80, 0], l2: [-10, -110], a1: [5, 0]}], ["silla"]),
    puente: A([BOCA_ARRIBA, {h: [118, 150], t: -55, l1: [95, 15], a1: [88, 88]}], ["mat"]),
    "puente-1": A([{...BOCA_ARRIBA, l2: [120, 120]}, {h: [118, 150], t: -55, l1: [95, 15], l2: [97, 97], a1: [88, 88]}], ["mat"]),
    "hip-thrust": A([{h: [110, 180], t: -124, l1: [133, 22], a1: [60, 120]}, {h: [115, 145], t: -84, l1: [95, 10], a1: [60, 120]}], ["sofa"]),
    patada: A([CUADRU, {...CUADRU, l1: [-105, -175]}], ["mat"]),
    fire: A([CUADRU, {...CUADRU, l1: [-35, -100]}], ["mat"]),
    clam: A([F({rot: -90, h: [125, 172], l1: [35, -30], a1: [175, 175]}), F({rot: -90, h: [125, 172], l1: [35, -30], l2: [-10, -30], a1: [175, 175]})], ["mat"]),
    "abd-lat": A([F({rot: -90, h: [125, 172], l1: [0, 0], a1: [175, 175]}), F({rot: -90, h: [125, 172], l1: [0, 0], l2: [-40, -40], a1: [175, 175]})], ["mat"]),
    "banda-camina": A([F({h: [110, 128], l1: [30, -15], a1: [20, 80]}), F({h: [130, 128], l1: [30, -15], l2: [10, -10], a1: [20, 80]})]),
    "peso-muerto": A([{...DE_PIE, a1: [0, 0]}, {pie: 110, t: 100, l1: [-15, -5], a1: [0, 0]}], ["pesas"]),
    "pm-1": A([{...DE_PIE, a1: [5, 0]}, {pie: 120, t: 95, l1: [-8, -4], l2: [-95, -95], a1: [0, 0]}]),
    "step-up": A([{pie: 130, pieY: 165, t: 175, l1: [70, -20], l2: [0, 0], a1: [20, 10]}, {pie: 130, pieY: 165, t: 180, l1: [0, 0], l2: [-15, -40], a1: [-20, -10]}], ["escalon"]),
    gemelos: A([DE_PIE, {...DE_PIE, h: [110, 100]}], [], 1.2),
    "pared-sent": A([{h: [60, 150], t: 180, l1: [90, 0], a1: [0, 0]}, {h: [60, 150], t: 180, l1: [90, 0], a1: [10, 0]}], ["pared"], 2.5),
    plancha: A([PLANCHA, {...PLANCHA, h: [95, 159]}], ["mat"], 2.5),
    "plancha-lat": A([F({rot: -72, h: [140, 170], l1: [2, 0], a1: [-80, -90]}), F({rot: -76, h: [140, 164], l1: [2, 0], a1: [-80, -90]})], ["mat"], 2.4),
    "plancha-toque": A([ALTA, {...ALTA, a2: [100, 160]}], ["mat"], 1.2),
    escalador: A([{...ALTA, l1: [60, -60]}, {...ALTA, l1: [-62, -62], l2: [60, -60]}], ["mat"], .7),
    "dead-bug": A([{h: [125, 182], t: -91, l1: [180, 90], a1: [180, 180]}, {h: [125, 182], t: -91, l1: [100, 100], l2: [180, 90], a1: [-125, -125], a2: [180, 180]}], ["mat"]),
    crunch: A([BOCA_ARRIBA, {...BOCA_ARRIBA, t: -122, a1: [100, 100]}], ["mat"], 1.4),
    bici: A([{...BOCA_ARRIBA, t: -112, l1: [150, 60], l2: [100, 100], a1: [-160, -20]}, {...BOCA_ARRIBA, t: -112, l1: [100, 100], l2: [150, 60], a1: [-160, -20]}], ["mat"], 1.2),
    "piernas-elev": A([{h: [125, 182], t: -91, l1: [98, 98], a1: [88, 88]}, {h: [125, 182], t: -91, l1: [168, 168], a1: [88, 88]}], ["mat"], 2),
    hollow: A([{h: [125, 182], t: -110, l1: [110, 110], a1: [-120, -120]}, {h: [125, 184], t: -104, l1: [104, 104], a1: [-115, -115]}], ["mat"], 2),
    superman: A([BOCA_ABAJO, {...BOCA_ABAJO, t: 102, l1: [-102, -102], a1: [108, 108]}], ["mat"]),
    ytw: A([{...BOCA_ABAJO, t: 98, a1: [-86, -86]}, {...BOCA_ABAJO, t: 98, a1: [-112, -112]}, {...BOCA_ABAJO, t: 100, a1: [110, 110]}], ["mat"], 2.4),
    "bird-dog": A([CUADRU, {...CUADRU, l1: [-95, -95], a2: [100, 100]}], ["mat"], 2),
    "remo-toalla": A([{pie: 150, t: 205, l1: [25, 25], a1: [70, 70]}, {pie: 150, t: 200, l1: [22, 22], a1: [10, 150]}], ["puerta"]),
    "remo-peso": A([{pie: 115, t: 125, l1: [20, -10], a1: [0, 0]}, {pie: 115, t: 125, l1: [20, -10], a1: [-70, 20]}], ["pesas"]),
    "remo-banda": A([{pie: 115, t: 125, l1: [20, -10], a1: [0, 0]}, {pie: 115, t: 125, l1: [20, -10], a1: [-70, 20]}]),
    "face-pull": A([F({a1: [60, 10]}), F({a1: [90, 90]})]),
    angel: A([F({a1: [90, 180]}), F({a1: [155, 175]})], [], 2),
    "flexion-pared": A([{pie: 45, t: 150, l1: [-30, -30], a1: [95, 95]}, {pie: 45, t: 140, l1: [-40, -40], a1: [60, 160]}], ["paredD"]),
    "flexion-rod": A([{h: [95, 155], t: 100, l1: [-47, -120], a1: [0, 0]}, {h: [95, 172], t: 95, l1: [-70, -125], a1: [-60, 60]}], ["mat"]),
    flexion: A([ALTA, BAJA], ["mat"]),
    "flexion-inc": A([{h: [95, 140], t: 108, l1: [-62, -62], a1: [-5, -5]}, {h: [95, 155], t: 104, l1: [-70, -70], a1: [-60, 50]}]),
    fondos: A([{h: [78, 146], t: 175, l1: [72, 10], a1: [-12, -12]}, {h: [78, 172], t: 175, l1: [85, 5], a1: [-90, 30]}], ["silla"]),
    "biceps-peso": A([{...DE_PIE, a1: [0, 0]}, {...DE_PIE, a1: [5, 165]}], ["pesas"], 1.4),
    "biceps-banda": A([{...DE_PIE, a1: [0, 0]}, {...DE_PIE, a1: [5, 165]}], [], 1.4),
    "press-hombro": A([{...DE_PIE, a1: [40, 170]}, {...DE_PIE, a1: [178, 180]}], ["pesas"]),
    "elev-lat": A([F({a1: [10, 8]}), F({a1: [88, 88]})], ["pesas"]),
    pike: A([{h: [100, 115], t: 50, l1: [-35, -35], a1: [18, 18]}, {h: [100, 120], t: 62, l1: [-33, -33], a1: [-50, 60]}], ["mat"]),
    circulos: A([F({a1: [85, 85]}), F({a1: [95, 105]}), F({a1: [85, 85]}), F({a1: [75, 65]})], [], 1),
    "triceps-ext": A([{...DE_PIE, a1: [172, 20]}, {...DE_PIE, a1: [175, 178]}], ["pesas"], 1.6),
    jacks: A([F({a1: [8, 0]}), F({h: [120, 106], l1: [18, 18], a1: [150, 165]})], [], .9),
    rodillas: A([{...DE_PIE, l1: [95, 0], l2: [0, 0], a1: [-30, 80], a2: [40, 100]}, {...DE_PIE, l1: [0, 0], l2: [95, 0], a1: [40, 100], a2: [-30, 80]}], [], .6),
    talones: A([{...DE_PIE, l1: [-5, -160], l2: [0, 0], a1: [20, 90]}, {...DE_PIE, l1: [0, 0], l2: [-5, -160], a1: [20, 90]}], [], .6),
    burpee: A([DE_PIE, SENT, ALTA, SENT, {...DE_PIE, h: [110, 90], a1: [170, 175]}], [], 3),
    skater: A([F({h: [90, 120], l1: [8, -8], l2: [-20, -60], a1: [40, 40]}), F({h: [150, 120], l1: [-20, -60], l2: [8, -8], a1: [-40, -40]})], [], 1),
    boxeo: A([{...DE_PIE, l1: [10, 0], l2: [-10, 0], a1: [90, 90], a2: [40, 150]}, {...DE_PIE, l1: [10, 0], l2: [-10, 0], a1: [40, 150], a2: [90, 90]}], [], .7),
    gato: A([{...CUADRU, t: 92, cab: -30}, {...CUADRU, t: 104, cab: 30}], ["mat"], 2.6),
    "cadera-circ": A([F({h: [112, 110], a1: [25, 140]}), F({h: [120, 106], a1: [25, 140]}), F({h: [128, 110], a1: [25, 140]}), F({h: [120, 114], a1: [25, 140]}), F({h: [112, 110], a1: [25, 140]})], [], 2.4),
    mundo: A([{h: [86, 160], t: 150, l1: [95, -5], l2: [-25, -85], a1: [10, 10], a2: [10, 10]}, {h: [86, 160], t: 150, l1: [95, -5], l2: [-25, -85], a1: [10, 10], a2: [190, 190]}], ["mat"], 2.6),
    perro: A([{h: [100, 115], t: 50, l1: [-35, -35], a1: [18, 18]}, {h: [100, 115], t: 50, l1: [-35, -35], l2: [-30, -45], a1: [18, 18]}], ["mat"], 2.4),
    cobra: A([BOCA_ABAJO, {h: [85, 186], t: 118, l1: [-91, -91], a1: [60, -60]}], ["mat"], 2.6),
    nino: A([{h: [70, 168], t: 84, l1: [60, -90], a1: [90, 90]}, {h: [70, 168], t: 80, l1: [60, -90], a1: [92, 92]}], ["mat"], 2.8),
    isquio: A([{h: [80, 182], t: 160, l1: [89, 89], l2: [40, -40], a1: [100, 100]}, {h: [80, 182], t: 122, l1: [89, 89], l2: [40, -40], a1: [95, 95]}], ["mat"], 2.6),
    paloma: A([{h: [95, 172], t: 170, l1: [75, -95], l2: [-90, -92], a1: [0, 0]}, {h: [95, 172], t: 110, l1: [75, -95], l2: [-90, -92], a1: [85, 85]}], ["mat"], 2.8),
    cuadriceps: A([{...DE_PIE, l2: [-5, -165], a2: [-25, -10], a1: [60, 60]}, {...DE_PIE, l2: [-10, -168], a2: [-28, -12], a1: [65, 60]}], [], 2.6),
    "pecho-est": A([{h: [140, 110], t: 180, a1: [-90, -175], cab: 0}, {h: [140, 110], t: 186, a1: [-92, -178], cab: 8}], ["pared"], 2.6),
    torsion: A([{h: [125, 182], t: -91, l1: [140, 20], a1: [88, 88]}, {h: [125, 182], t: -91, l1: [110, 40], a1: [88, 88]}], ["mat"], 2.8),
    cuello: A([F({cab: 18, a1: [6, 0]}), F({cab: -18, a1: [6, 0]})], [], 2.4)
  };
  return {anims, dibujar, mezcla, PROPS};
})();
function svgEj(id, grande = false) {
  if (!MOV.anims[id]) return "";
  return `<div class="anim-ej ${grande ? "grande" : ""}" data-anim="${id}"><svg viewBox="0 0 240 200" aria-label="Animación del ejercicio"><rect x="0" y="0" width="240" height="200" fill="none"/><line x1="0" y1="190" x2="240" y2="190" stroke="${PAL.ma}" stroke-width="2" opacity=".35"/><g class="props">${MOV.anims[id].props.map(p => MOV.PROPS[p] || "").join("")}</g><g class="fig"></g></svg></div>`;
}
const animVis = new Set();
const animObs = "IntersectionObserver" in window ? new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? animVis.add(e.target) : animVis.delete(e.target))) : null;
let animRaf = 0;
function animTick(now) {
  animRaf = 0;
  document.querySelectorAll(".anim-ej").forEach(el => { if (!el._obs) { el._obs = 1; animObs ? animObs.observe(el) : animVis.add(el); } });
  animVis.forEach(el => { if (!el.isConnected) { animVis.delete(el); return; } const A = MOV.anims[el.dataset.anim]; if (!A) return;
    const n = A.kf.length, ciclo = A.dur * 1000 * (n === 2 ? 2 : n - 1), t = (now % ciclo) / ciclo;
    let k, a, b; if (n === 2) { k = t < .5 ? t * 2 : 2 - t * 2; a = A.kf[0]; b = A.kf[1]; } else { const x = t * (n - 1), i = Math.floor(x); a = A.kf[i]; b = A.kf[Math.min(n - 1, i + 1)]; k = x - i; }
    k = k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
    el.querySelector(".fig").innerHTML = MOV.dibujar(MOV.mezcla(a, b, k), A.props); });
  if (document.querySelector(".anim-ej")) animRaf = requestAnimationFrame(animTick);
}
const animArrancar = () => { if (!animRaf && document.querySelector(".anim-ej")) animRaf = requestAnimationFrame(animTick); };
new MutationObserver(animArrancar).observe(document.body, {childList: true, subtree: true});
window.__MOV = MOV;
{ const ph = pantallaHTML; pantallaHTML = () => { const p = pantalla; if (p?.modo !== "ejercicio") return ph(); const e = EJ_ID[p.id]; if (!e) return "";
  return `<div class="pantalla tema-noche pt-gym"><div class="pt-barra"><button class="btn cl mini" data-act="pantalla-cerrar">✕ Cerrar</button><span class="sp"></span>${e.z.map(z => `<span class="chip">${ZONAS[z]}</span>`).join("")}</div>
    <div class="gym-cuerpo"><h1>${esc(e.n)}</h1>${svgEj(e.id, true)}<p class="gym-como">${esc(e.como)}</p>${e.uni ? `<p class="sub">Hazlo con un lado y luego con el otro.</p>` : ""}
    <a class="btn cl mini" href="https://www.youtube.com/results?search_query=${encodeURIComponent("cómo hacer " + e.n + " ejercicio")}" target="_blank" rel="noopener">Ver un video real en YouTube ↗</a></div></div>`; }; }
ACT["gym-ej"] = el => { pantalla = {modo: "ejercicio", id: el.dataset.id, forzar: true}; pintarPantalla(); return false; };

/* ===== v16: Quiero hacer hoy (lo pendiente pasa al día siguiente) ===== */
const porHacer = () => db.porHacer ||= [];
function pasarPendientes() { let n = 0; porHacer().forEach(x => { if (!x.hecha && x.d < hoy()) { x.pasadas = (x.pasadas || 0) + difDias(x.d, hoy()); x.d = hoy(); n++; } }); if (n) guardar(); return n; }
function porHacerHTML(d = ui.dia, inicio = false) {
  pasarPendientes();
  const l = porHacer().filter(x => x.d === d).sort((a, b) => (a.hecha - b.hecha) || ((a.orden ?? 99) - (b.orden ?? 99))), ok = l.filter(x => x.hecha).length, esHoy = d === hoy();
  const fila = x => `<li data-id="${x.id}" class="${x.hecha ? "hecha" : ""}">${inicio ? "" : `<span class="asa">⋮⋮</span>`}${check("ph-check", x.id, x.hecha)}<span class="txt">${esc(x.t)}${!x.hecha && x.pasadas ? ` <span class="chip mini-c ${x.pasadas >= 3 ? "vi" : "am"}">↪ ${x.pasadas === 1 ? "viene de ayer" : `pasó ${x.pasadas} días`}</span>` : ""}
    ${!x.hecha && x.pasadas >= 3 && !inicio ? `<br><span class="sub">¿Hacerla más pequeña, </span><button class="enlace" data-act="ph-agendar" data-id="${x.id}">agendarla</button><span class="sub"> o </span><button class="enlace" data-act="ph-x" data-id="${x.id}">soltarla</button><span class="sub">?</span>` : ""}</span>${inicio || x.hecha ? "" : `<label class="ph-mover" title="Pasar a otro día">📅<input type="date" data-ph-mover="${x.id}" value="${x.d}" min="${hoy()}" aria-label="Pasar a otro día"></label>`}${inicio ? "" : `<button class="x" data-act="ph-x" data-id="${x.id}" aria-label="Quitar">✕</button>`}</li>`;
  return `<div class="por-hacer"><h3>✅ ${esHoy ? "Quiero hacer hoy" : d > hoy() ? "Quiero hacer ese día" : "Lo que quería hacer"} <span class="chip ${l.length && ok === l.length ? "vi" : "am"}">${ok}/${l.length}</span></h3>
    ${l.length ? `<div class="barra-p"><div style="width:${pct(ok, l.length)}%"></div></div>` : ""}
    <ul class="lista" data-ph="${d}">${l.map(fila).join("") || `<li class="vacio">${esHoy ? "¿Qué quieres lograr hoy?" : "Nada para este día"}</li>`}</ul>
    ${inicio || d < hoy() ? "" : `<form class="f ph-form" data-form="ph-add" data-d="${d}"><input name="t" placeholder="Algo que quiero hacer${esHoy ? " hoy" : ""}" required autocomplete="off"><label class="ph-cuando">¿Para cuándo?<input type="date" name="f" value="${d}" min="${hoy()}"></label><div class="chips ph-rapido">${[["Hoy", hoy()], ["Mañana", masDias(hoy(), 1)], ["Este domingo", masDias(hoy(), (7 - fecha(hoy()).getDay()) % 7 || 7)]].map(([t, f]) => `<button type="button" class="chip" data-act="ph-dia" data-id="${f}">${t}</button>`).join("")}</div><button class="btn">+</button></form><p class="sub">Si no eliges fecha queda para ${esHoy ? "hoy" : "ese día"}. Lo que no termines pasa solo al día siguiente; con 📅 lo mueves al día que quieras.</p>`}
    ${esHoy && !inicio ? proximosPH() : ""}</div>`;
}
function proximosPH() { const l = porHacer().filter(x => !x.hecha && x.d > hoy()).sort((a, b) => a.d.localeCompare(b.d)); if (!l.length) return "";
  const dias = [...new Set(l.map(x => x.d))];
  return `<h3 style="margin-top:12px">🗓 Próximamente</h3><ul class="lista ph-prox">${dias.map(d => `<li><span class="chip">${fecha(d).toLocaleDateString("es", {weekday: "short", day: "numeric", month: "short"})}</span><span class="txt">${l.filter(x => x.d === d).map(x => esc(x.t)).join(" · ")}</span></li>`).join("")}</ul>`; }
function porHacerInicio() { const l = porHacer().filter(x => x.d === hoy()); if (!l.length) return "";
  return `<section class="t s12 ph-ini">${porHacerHTML(hoy(), true)}<button class="btn cl mini" data-act="ir" data-id="agenda">Abrir agenda</button></section>`; }
Object.assign(ACT, {
  "ph-check": el => { const x = porId(porHacer(), el.dataset.id); if (!x) return; x.hecha = !x.hecha; x.hechaEn = x.hecha ? hoy() : null; if (x.hecha) { const l = porHacer().filter(y => y.d === x.d); if (l.every(y => y.hecha)) { fiesta(); aviso("¡Completaste todo lo de hoy! 🎉"); } } if (actual === "agenda") { guardar(); refrescarPH(); return false; } },
  "ph-x": el => { db.porHacer = porHacer().filter(x => x.id !== el.dataset.id); if (actual === "agenda") { guardar(); refrescarPH(); return false; } },
  "ph-dia": el => { const i = el.closest("form")?.querySelector("[name=f]"); if (i) i.value = el.dataset.id; el.closest(".chips").querySelectorAll(".chip").forEach(c => c.classList.toggle("vi", c === el)); return false; },
  "ph-agendar": el => { const x = porId(porHacer(), el.dataset.id); if (!x) return false; ui.pre = {d: hoy()}; const i = document.getElementById("ev-titulo"); if (i) { i.value = x.t; i.focus(); i.scrollIntoView({behavior: "smooth", block: "center"}); } db.porHacer = porHacer().filter(y => y !== x); guardar(); aviso("Ponle fecha y hora, y toca Añadir"); return false; }
});
FORM["ph-add"] = (d, f) => { const t = d.t.trim(); if (!t) return; const fd = d.f && d.f >= hoy() ? d.f : f.dataset.d || hoy(); if (fd !== (f.dataset.d || hoy())) aviso(`Guardado para el ${fLarga(fd)} 📅`); porHacer().push({id: uid(), t, d: fd, hecha: false, pasadas: 0, creado: hoy()}); };
function refrescarPH() { const el = document.querySelector("#lado-agenda .por-hacer"); if (el) { el.outerHTML = porHacerHTML(); montarPH(); } }
function montarPH() { const ul = document.querySelector("#lado-agenda [data-ph]"); if (ul && window.Sortable && !ul._s) { ul._s = 1; Sortable.create(ul, {handle: ".asa", animation: 150, onEnd: () => { [...ul.children].forEach((li, i) => { const x = porId(porHacer(), li.dataset.id); if (x) x.orden = i; }); guardar(); }}); } }
{ const la = ladoAgenda; ladoAgenda = () => la().replace(`<section class="t am" id="lado-agenda"><h2 class="cap">${fLarga(ui.dia)}</h2>`, `<section class="t am" id="lado-agenda"><h2 class="cap">${fLarga(ui.dia)}</h2>${porHacerHTML()}<h3 style="margin-top:14px">📅 Eventos</h3>`); }
new MutationObserver(montarPH).observe(document.body, {childList: true, subtree: true});
document.addEventListener("change", e => { const t = e.target; if (t.dataset?.phMover && t.value) { const x = porId(porHacer(), t.dataset.phMover); if (x && t.value !== x.d) { x.d = t.value < hoy() ? hoy() : t.value; x.pasadas = 0; guardar(); aviso(`Movida al ${fLarga(x.d)} 📅`); actual === "agenda" ? refrescarPH() : pintar(); } } });
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && pasarPendientes() && ["agenda", "inicio"].includes(actual)) pintar(); });
pasarPendientes();

/* =========================================================
   v17: GRAMOS, MACROS, RECETARIO Y REGISTRO DE COMIDAS
   ========================================================= */
// Valores aproximados por 100 g: [kcal, proteína, carbohidratos, grasa] (referencia general tipo USDA, alimentos cocidos cuando aplica)
const NUT = {"huevos": [143, 12.6, .7, 9.5], "arepas": [220, 4.5, 40, 4.5], "arepa": [220, 4.5, 40, 4.5], "tomate": [18, .9, 3.9, .2], "tomate cherry": [18, .9, 3.9, .2], "cebolla": [40, 1.1, 9.3, .1], "cebolla larga": [32, 1.8, 7.3, .2], "cebolla morada": [40, 1.1, 9.3, .1],
  "queso": [290, 19, 3, 22], "queso fresco": [290, 19, 3, 22], "queso oaxaca": [300, 22, 3, 22], "queso mozzarella": [280, 28, 3, 17], "queso parmesano": [431, 38, 4, 29], "arroz": [130, 2.7, 28, .3], "fríjoles": [127, 8.7, 22.8, .5], "fríjoles negros": [132, 8.9, 23.7, .5], "fríjoles refritos": [120, 6, 17, 3],
  "avena": [389, 16.9, 66, 6.9], "avena en hojuelas": [389, 16.9, 66, 6.9], "leche": [61, 3.2, 4.8, 3.3], "leche o yogur": [61, 3.5, 4.7, 3.3], "leche de coco o leche": [80, 1, 3, 7], "chía": [486, 16.5, 42, 30.7], "banano": [89, 1.1, 22.8, .3], "canela": [247, 4, 81, 1.2],
  "pan integral": [247, 13, 41, 3.4], "pan": [265, 9, 49, 3.2], "bolillo o pan": [270, 9, 52, 3], "pan de hamburguesa": [280, 9, 50, 4.5], "aguacate": [160, 2, 8.5, 14.7], "limón": [29, 1.1, 9.3, .3], "sal y pimienta": [0, 0, 0, 0],
  "totopos o tortillas": [350, 6.5, 55, 12], "tortillas": [218, 5.7, 44.6, 2.9], "tortillas de maíz": [218, 5.7, 44.6, 2.9], "tortillas de harina": [310, 8, 52, 8], "tostadas": [450, 7, 63, 19], "salsa verde": [30, 1, 6, .5], "salsa roja": [30, 1.2, 6, .5], "salsa de tomate": [30, 1.3, 7, .2],
  "crema": [200, 2.5, 4, 20], "pico de gallo": [20, .8, 4.5, .1], "yogur griego": [97, 9, 4, 5], "granola": [471, 10, 64, 20], "fresas": [32, .7, 7.7, .3], "miel": [304, .3, 82, 0], "mantequilla de maní": [588, 25, 20, 50], "proteína en polvo (opcional)": [400, 80, 8, 6],
  "espinaca": [23, 2.9, 3.6, .4], "cilantro": [23, 2.1, 3.7, .5], "epazote o cilantro": [23, 2.1, 3.7, .5], "chocolate de mesa": [450, 5, 65, 20], "chocolate": [450, 5, 65, 20], "tamal": [180, 7, 18, 9], "pavo": [104, 17, 4, 2], "lechuga": [15, 1.4, 2.9, .2],
  "mango": [60, .8, 15, .4], "vainilla": [0, 0, 0, 0], "carne molida": [250, 26, 0, 15], "plátano maduro": [122, 1.3, 32, .4], "plátano verde": [122, 1.3, 32, .4], "pechuga de pollo": [165, 31, 0, 3.6], "pollo": [190, 27, 0, 8.5], "pollo o carne": [200, 28, 0, 9],
  "papa": [87, 1.9, 20, .1], "papas": [87, 1.9, 20, .1], "papa criolla": [87, 1.9, 20, .1], "papa pastusa": [87, 1.9, 20, .1], "mazorca": [96, 3.4, 21, 1.5], "maíz": [96, 3.4, 21, 1.5], "guascas": [40, 3, 7, .5], "alcaparras": [23, 2.4, 4.9, .9], "yuca": [160, 1.4, 38, .3],
  "lentejas": [116, 9, 20, .4], "lentejas rojas": [116, 9, 20, .4], "zanahoria": [41, .9, 9.6, .2], "pasta": [158, 5.8, 31, .9], "láminas de lasaña": [158, 5.8, 31, .9], "atún en lata": [116, 26, 0, 1], "atún": [116, 26, 0, 1], "atún o salmón": [160, 24, 0, 6], "ajo": [149, 6.4, 33, .5],
  "pesto": [450, 5, 6, 45], "piña": [50, .5, 13, .1], "achiote o adobo": [100, 2, 15, 4], "pasta de mole": [470, 8, 45, 30], "caldo": [5, .5, .5, .2], "ajonjolí": [573, 17.7, 23, 49.7], "chiles poblanos": [20, .9, 4.6, .2], "maíz pozolero": [72, 1.5, 14, .9],
  "cerdo o pollo": [210, 27, 0, 11], "chile guajillo": [280, 11, 50, 6], "chile pasilla": [300, 12, 50, 8], "rábano": [16, .7, 3.4, .1], "orégano": [265, 9, 69, 4], "arveja": [81, 5.4, 14.5, .4], "pimentón": [26, 1, 6, .3], "salmón": [208, 20, 0, 13], "brócoli": [34, 2.8, 7, .4],
  "aceite de oliva": [884, 0, 0, 100], "carne de res": [217, 26, 0, 12], "comino": [375, 18, 44, 22], "garbanzos": [164, 8.9, 27, 2.6], "quinoa": [120, 4.4, 21.3, 1.9], "pepino": [15, .7, 3.6, .1], "yogur o salsa": [80, 4, 6, 4], "salsa de yogur": [70, 4, 5, 4],
  "carne desmechada": [220, 30, 0, 11], "ahuyama": [26, 1, 6.5, .1], "salsa soya": [53, 8, 4.9, .6], "chipotle": [70, 2, 10, 3], "champiñones": [22, 3.1, 3.3, .3], "crutones": [410, 12, 74, 8], "aderezo césar": [480, 2, 4, 50], "calabacín": [17, 1.2, 3.1, .3],
  "filete de pescado blanco": [128, 26, 0, 2.7], "repollo": [25, 1.3, 5.8, .1], "costilla de res": [290, 25, 0, 21], "harina": [364, 10, 76, 1], "tofu": [144, 15.8, 3, 8.7], "jengibre": [80, 1.8, 18, .8], "carne molida o lentejas": [180, 17, 10, 8]};
// gramos por porción, en el mismo orden que los ingredientes de cada plato
const GRAMOS = {"d-arepa-huevo": [80, 100, 40, 15, 30], "d-calentado": [120, 100, 50, 20, 60], "d-avena-noche": [50, 200, 12, 100, 1], "d-tostada-aguacate": [60, 70, 100, 5, 0], "d-chilaquiles": [70, 120, 20, 30, 15],
  "d-molletes": [80, 80, 40, 50], "d-huevos-ranch": [60, 100, 80, 80], "d-yogur-bowl": [200, 40, 80, 10], "d-smoothie": [100, 30, 250, 16, 30], "d-pancakes": [100, 100, 40], "d-omelette": [150, 40, 30, 40], "d-changua": [250, 100, 15, 5, 50],
  "d-arepa-queso": [80, 40, 20, 200], "d-tamal": [250, 20, 40], "d-sandwich-pavo": [60, 50, 30, 30, 15], "d-tostada-mantequilla": [60, 32, 100, 1], "d-burrito-desayuno": [60, 100, 60, 30, 40], "d-chia": [30, 200, 100, 2],
  "a-bandeja-light": [150, 150, 120, 60, 80], "a-pollo-plancha": [150, 200, 50, 60, 5], "a-ajiaco": [120, 120, 120, 80, 2, 30, 10], "a-sancocho": [150, 120, 100, 80, 80, 5], "a-lentejas": [200, 120, 40, 20, 40, 80], "a-pasta-atun": [200, 100, 100, 5, 30],
  "a-pasta-pesto": [200, 30, 120, 15], "a-bowl-burrito": [150, 120, 120, 50, 60, 50], "a-tacos-pollo": [90, 130, 40, 10, 20, 5], "a-mole": [150, 40, 150, 150, 5], "a-chiles-rellenos": [150, 80, 50, 120], "a-pozole": [200, 130, 10, 30, 20, 1],
  "a-arroz-pollo": [200, 120, 40, 40, 30, 100], "a-salmon": [150, 120, 80, 5, 10], "a-carne-asada": [150, 80, 60, 30, 60], "a-garbanzos": [200, 60, 80, 30, 1, 30], "a-quinoa-bowl": [150, 120, 60, 60, 50, 5], "a-wrap": [70, 120, 30, 40, 30],
  "a-patacon": [150, 100, 50, 20, 30], "a-crema-ahuyama": [300, 40, 5, 200, 30], "a-enfrijoladas": [90, 150, 40, 20, 20], "a-stir-fry": [150, 60, 80, 50, 15, 150], "a-hamburguesa": [130, 70, 20, 30, 25], "a-tinga": [120, 100, 40, 15, 40, 20, 30],
  "a-lasagna": [120, 60, 60, 120, 60], "c-tortilla-esp": [150, 100, 40], "c-ensalada-cesar": [100, 120, 20, 15, 20], "c-quesadillas": [90, 60, 60, 3], "c-sopa-tortilla": [40, 150, 250, 40, 30, 5], "c-huevos-verduras": [150, 80, 40, 30, 40],
  "c-atun-aguacate": [100, 100, 40, 15, 5], "c-pizza-arepa": [100, 30, 50, 1, 30], "c-crema-tomate": [250, 40, 5, 60, 40], "c-calabacin": [250, 120, 60, 30], "c-tacos-pescado": [150, 90, 50, 5, 30], "c-caldo-costilla": [150, 150, 20, 5],
  "c-crepes": [40, 50, 100, 100, 50, 30], "c-bowl-atun": [150, 120, 50, 50, 60, 10, 5], "c-tofu": [150, 80, 50, 15, 3, 150], "c-sopa-lentejas": [200, 60, 40, 1, 5]};
const ACEITE = {"d-calentado": 5, "a-patacon": 10, "c-tortilla-esp": 10, "c-quesadillas": 5, "d-huevos-ranch": 5, "a-chiles-rellenos": 10, "a-carne-asada": 5, "a-stir-fry": 5, "c-huevos-verduras": 5, "d-arepa-huevo": 5, "d-omelette": 5, "a-pollo-plancha": 5};
const FUERA = [["🍔", "Hamburguesa con papas", 1000, 40, 90, 50], ["🍕", "Pizza (2 porciones)", 570, 24, 70, 21], ["🌮", "Tacos (3)", 450, 25, 40, 20], ["🍣", "Sushi (8 piezas)", 350, 14, 60, 6],
  ["🥗", "Ensalada con pollo", 400, 30, 20, 22], ["🍛", "Corrientazo o menú del día", 900, 40, 120, 25], ["🍗", "Pollo frito (2 presas y papas)", 850, 40, 60, 48], ["🌯", "Burrito grande", 900, 40, 100, 35],
  ["🥟", "Empanadas (2)", 500, 12, 50, 28], ["🫓", "Arepa rellena", 550, 22, 55, 26], ["🍝", "Pasta de restaurante", 750, 25, 95, 28], ["🥩", "Carne asada con acompañantes", 800, 50, 60, 38],
  ["🍰", "Postre o pastel (porción)", 400, 5, 55, 18], ["☕", "Café con leche y pan", 300, 9, 45, 9], ["🥤", "Jugo o bebida azucarada", 200, 0, 50, 0], ["🍟", "Snack o paquete", 250, 3, 30, 13]];
const UNID = {"huevos": [50, "huevo", "huevos"], "arepas": [80, "arepa", "arepas"], "arepa": [80, "arepa", "arepas"], "tortillas": [30, "tortilla", "tortillas"], "tortillas de maíz": [30, "tortilla", "tortillas"], "tortillas de harina": [45, "tortilla", "tortillas"], "pan integral": [30, "tajada", "tajadas"], "banano": [120, "banano", "bananos"], "tamal": [250, "tamal", "tamales"], "bolillo o pan": [80, "pan", "panes"], "pan de hamburguesa": [70, "pan", "panes"], "chiles poblanos": [120, "chile", "chiles"]};
const cant = (ing, g) => { if (!g) return "al gusto"; const ml = /leche|caldo|salsa|aceite|crema/.test(ing), u = UNID[ing], txt = Math.round(g) + (ml ? " ml" : " g"); if (!u) return txt; const n = Math.round(g / u[0] * 2) / 2; return n >= .5 ? `${txt} <small>(${String(n).replace(".", ",")} ${n > 1 ? u[2] : u[1]})</small>` : txt; };
const TAM = {"Pequeña": .7, "Normal": 1, "Grande": 1.4};
const MOMENTOS = [["d", "Desayuno", "🌅"], ["a", "Almuerzo", "☀️"], ["c", "Cena", "🌙"], ["s", "Snack", "🍎"]];
{ const R = DEF.recetas; if (!R.campos.some(k => k.n === "video")) R.campos.push(F("porciones", "Porciones que rinde", "num"), F("kcal", "Calorías por porción (opcional)", "num"), F("p", "Proteína g por porción", "num"), F("cg", "Carbohidratos g por porción", "num"), F("g", "Grasa g por porción", "num"), F("video", "Link del video (YouTube, TikTok…)", "url", {full: 1}));
  const i = R.campos.find(k => k.n === "ing"); if (i) i.l = "Ingredientes (uno por línea; si pones los gramos al inicio, ej. «120 g pollo», calculo los macros)"; }
const r1m = n => Math.round(n * 10) / 10;
function macros(p, por = 1) {
  if (!p) return null;
  if (p.uid) { const r = porId(col("recetas"), p.uid); if (r && (+r.kcal || +r.p)) return {kcal: (+r.kcal || 0) * por, p: (+r.p || 0) * por, c: (+r.cg || 0) * por, g: (+r.g || 0) * por, est: false};
    let t = [0, 0, 0, 0], hay = false; p.ing.forEach(l => { const m = l.match(/^(\d+(?:[.,]\d+)?)\s*(g|gr|gramos|ml)\s+(?:de\s+)?(.+)$/i); if (!m) return; const n = NUT[m[3].trim().toLowerCase()] || Object.entries(NUT).find(([k]) => m[3].toLowerCase().includes(k))?.[1]; if (!n) return; hay = true; const g = parseFloat(m[1].replace(",", ".")); t = t.map((v, i) => v + n[i] * g / 100); });
    const div = +r?.porciones || 1; return hay ? {kcal: t[0] / div * por, p: t[1] / div * por, c: t[2] / div * por, g: t[3] / div * por, est: true} : null; }
  const gs = GRAMOS[p.id]; if (!gs) return null; let t = [0, 0, 0, 0];
  p.ing.forEach((ing, i) => { const n = NUT[ing], g = gs[i] || 0; if (n) t = t.map((v, j) => v + n[j] * g / 100); });
  if (ACEITE[p.id]) t = t.map((v, j) => v + NUT["aceite de oliva"][j] * ACEITE[p.id] / 100);
  return {kcal: t[0] * por, p: t[1] * por, c: t[2] * por, g: t[3] * por, est: true};
}
const macroChips = m => m ? `<span class="macros"><b>${Math.round(m.kcal)} kcal</b><span class="mp">P ${Math.round(m.p)} g</span><span class="mc">C ${Math.round(m.c)} g</span><span class="mg">G ${Math.round(m.g)} g</span></span>` : `<span class="sub">Sin macros</span>`;
const regC = () => comC().reg ||= [];
const metasM = () => comC().metas ||= null;
function totalesDia(d) { return regC().filter(x => x.d === d).reduce((t, x) => ({kcal: t.kcal + (+x.kcal || 0), p: t.p + (+x.p || 0), c: t.c + (+x.c || 0), g: t.g + (+x.g || 0)}), {kcal: 0, p: 0, c: 0, g: 0}); }
function anillo(v, meta, txt, color) { const k = meta ? Math.min(1, v / meta) : 0, R = 34, L = 2 * Math.PI * R;
  return `<div class="anillo"><svg viewBox="0 0 84 84"><circle cx="42" cy="42" r="${R}" fill="none" stroke="var(--ma2)" stroke-width="9"/><circle cx="42" cy="42" r="${R}" fill="none" stroke="${color}" stroke-width="9" stroke-linecap="round" stroke-dasharray="${(L * k).toFixed(1)} ${L.toFixed(1)}" transform="rotate(-90 42 42)"/></svg><div><b>${Math.round(v)}</b><small>${meta ? "/ " + Math.round(meta) : ""} ${txt}</small></div></div>`; }
function panelMacros(d = hoy()) {
  const t = totalesDia(d), M = metasM();
  return `<div class="panel-macros"><div class="anillos">${anillo(t.kcal, M?.kcal, "kcal", PAL.vi)}${anillo(t.p, M?.p, "g prot.", "#3B82C4")}${anillo(t.c, M?.c, "g carbs", "#E0B800")}${anillo(t.g, M?.g, "g grasa", PAL.ro)}</div>
    ${M ? `<p class="sub">${t.kcal > M.kcal * 1.05 ? `Te pasaste ${Math.round(t.kcal - M.kcal)} kcal de tu meta.` : `Te quedan ${Math.max(0, Math.round(M.kcal - t.kcal))} kcal y ${Math.max(0, Math.round(M.p - t.p))} g de proteína.`}</p>` : `<p class="sub">Define tus metas de macros en «Mis metas» para ver cuánto te falta.</p>`}</div>`;
}
function listaReg(d, editable = true) { const l = regC().filter(x => x.d === d);
  return `<ul class="lista reg-l">${MOMENTOS.map(([k, t, ic]) => l.filter(x => x.m === k).map(x => `<li><span class="chip">${ic} ${t}</span><span class="txt"><b>${esc(x.n)}</b>${x.por && x.por !== 1 ? ` × ${x.por}` : ""}${x.tipo === "fuera" ? ` <span class="chip mini-c">comí fuera</span>` : ""}<br>${macroChips(x)}</span>${editable ? `<button class="x" data-act="reg-x" data-id="${x.id}">✕</button>` : ""}</li>`).join("")).join("") || `<li class="vacio">Aún no registras comidas este día</li>`}</ul>`; }
function agregarReg(o) { if (o.id && regC().some(x => x.id === o.id)) return; regC().push({id: uid(), d: hoy(), m: "a", por: 1, ...o, kcal: r1m(o.kcal || 0), p: r1m(o.p || 0), c: r1m(o.c || 0), g: r1m(o.g || 0)}); }
function fichaPlato(p) {
  const C = comC(), por = ui.recPor || 1, gs = GRAMOS[p.id], m = macros(p, por), r = p.uid ? porId(col("recetas"), p.uid) : null, vid = r?.video;
  return `<div class="pantalla tema-papel pt-receta"><div class="pt-barra"><button class="btn cl mini" data-act="pantalla-cerrar">✕ Cerrar</button><span class="sp"></span><button class="btn cl mini" data-act="com-fav" data-id="${p.id}">${C.fav.includes(p.id) ? "❤️" : "🤍"}</button>${p.uid ? `<button class="btn am mini" data-act="rec-editar" data-id="${p.uid}">✎ Editar</button>` : ""}</div>
    <article class="receta">${p.foto ? `<img class="rec-foto" src="${p.foto}" alt="">` : ""}<small>${p.cuando.map(k => MOMENTOS.find(x => x[0] === k)?.[1]).join(" · ")} · ⏱ ${p.min} min</small><h1>${esc(p.n)}</h1>
      <div class="chips">${p.tags.filter(t => ETIQ[t]).map(t => `<span class="chip">${ETIQ[t]}</span>`).join("")}</div>
      <div class="rec-macros"><div class="porc">Porciones <button class="btn cl mini" data-act="rec-por" data-id="-0.5">−</button><b>${por}</b><button class="btn cl mini" data-act="rec-por" data-id="0.5">+</button></div>${macroChips(m)}</div>
      <h2>Ingredientes</h2><ul class="ing-g">${p.ing.map((i, k) => `<li><span>${esc(i)}</span>${gs ? `<b>${cant(i, gs[k] * por)}</b>` : ""}</li>`).join("")}${ACEITE[p.id] ? `<li><span>aceite</span><b>${Math.round(ACEITE[p.id] * por)} ml</b></li>` : ""}</ul>
      <h2>Preparación</h2><p class="rec-como">${esc(p.como)}</p>
      <div class="fila-btn">${vid ? `<a class="btn ro" href="${esc(vid)}" target="_blank" rel="noopener">▶ Ver mi video</a>` : ""}<a class="btn ${vid ? "cl" : "ro"}" href="https://www.youtube.com/results?search_query=${encodeURIComponent("receta " + p.n)}" target="_blank" rel="noopener">▶ Ver cómo se hace en YouTube</a></div>
      <h2>¿La hiciste? Regístrala en…</h2><div class="fila-btn">${MOMENTOS.map(([k, t, ic]) => `<button class="btn cl mini" data-act="rec-comi" data-id="${p.id}" data-k="${k}">${ic} ${t}</button>`).join("")}</div>
      <p class="sub" style="margin-top:12px">Gramos y macros aproximados por porción, calculados con tablas nutricionales generales. Pueden variar según marcas y cantidades reales.</p></article></div>`;
}
{ const ph = pantallaHTML; pantallaHTML = () => { const p = pantalla; if (p?.modo !== "receta") return ph(); const pl = platoId(p.id); return pl ? fichaPlato(pl) : ""; }; }
function vRecetario() {
  const C = comC(), f = ui.recF || "Todos", q = (ui.recQ || "").toLowerCase();
  const filtros = ["Todos", "Desayuno", "Almuerzo", "Cena", "❤️ Favoritos", "📖 Mis recetas", ...Object.values(ETIQ)];
  const l = todosPlatos().filter(p => (f === "Todos" || (f === "Desayuno" && p.cuando.includes("d")) || (f === "Almuerzo" && p.cuando.includes("a")) || (f === "Cena" && p.cuando.includes("c")) || (f === "❤️ Favoritos" && C.fav.includes(p.id)) || (f === "📖 Mis recetas" && p.uid) || Object.entries(ETIQ).some(([k, v]) => v === f && p.tags.includes(k))) && (!q || (p.n + " " + p.ing.join(" ")).toLowerCase().includes(q)));
  const veces = id => regC().filter(x => x.ref === id).length;
  return `<section class="t s12"><h2>Recetario <span class="sub">(${l.length})</span> ${btnNuevo("recetas", "+ Mi receta", "mini")}</h2><input class="buscar" data-rec-q placeholder="Buscar plato o ingrediente…" value="${esc(ui.recQ || "")}">
    <div class="chips" style="margin:10px 0">${filtros.map(x => `<button class="chip ${x === f ? "vi" : ""}" data-act="rec-f" data-id="${esc(x)}">${x}</button>`).join("")}</div>
    <div class="rec-grid">${l.map(p => { const m = macros(p); return `<button class="rec-card" data-act="rec-abrir" data-id="${p.id}">${p.foto ? `<img src="${p.foto}" alt="">` : `<span class="rec-ic">${p.cuando.includes("d") ? "🌅" : p.cuando.includes("a") ? "☀️" : "🌙"}</span>`}<b>${esc(p.n)}</b><small>⏱ ${p.min} min${C.fav.includes(p.id) ? " · ❤️" : ""}${veces(p.id) ? ` · la hiciste ${veces(p.id)} ${veces(p.id) === 1 ? "vez" : "veces"}` : ""}</small>${macroChips(m)}</button>`; }).join("") || `<p class="vacio">Nada coincide con tu búsqueda</p>`}</div></section>`;
}
function vRegistro() {
  const d = ui.regDia || hoy(), dias = Array.from({length: 14}, (_, i) => masDias(hoy(), i - 13));
  return `<section class="t s6"><h2>Mi día de comidas</h2><div class="fila-btn" style="margin-bottom:8px"><button class="btn cl mini" data-act="reg-dia" data-id="-1">‹</button><b class="cap">${fLarga(d)}</b><button class="btn cl mini" data-act="reg-dia" data-id="1" ${d >= hoy() ? "disabled" : ""}>›</button></div>${panelMacros(d)}${listaReg(d)}</section>
    <section class="t s6"><h2>Últimos 14 días</h2><div class="fig" style="min-height:240px"><canvas id="ch-macros"></canvas></div>
      <p class="sub">Promedio: ${Math.round(dias.reduce((s, x) => s + totalesDia(x).kcal, 0) / Math.max(1, dias.filter(x => totalesDia(x).kcal).length))} kcal y ${Math.round(dias.reduce((s, x) => s + totalesDia(x).p, 0) / Math.max(1, dias.filter(x => totalesDia(x).kcal).length))} g de proteína en los días que registraste. ${(n => n ? `Comiste fuera ${n} ${n === 1 ? "vez" : "veces"}.` : "No comiste fuera en estos días.")(regC().filter(x => x.tipo === "fuera" && x.d >= dias[0]).length)}</p></section>`;
}
function formAgregar() {
  const t = ui.addTipo || "fuera", hr = new Date().getHours(), mAhora = hr < 11 ? "d" : hr < 16 ? "a" : hr < 19 ? "s" : "c", optM = MOMENTOS.map(([k, x, ic]) => `<option value="${k}" ${k === mAhora ? "selected" : ""}>${ic} ${x}</option>`).join("");
  return `<section class="t s12 agregar-c"><h2>➕ Registrar una comida</h2><div class="chips" style="margin-bottom:10px">${[["fuera", "🍽 Comí fuera"], ["receta", "📖 Del recetario"], ["manual", "✍️ Otra cosa"]].map(([k, x]) => `<button class="chip ${k === t ? "vi" : ""}" data-act="add-tipo" data-id="${k}">${x}</button>`).join("")}</div>
    ${t === "fuera" ? `<form class="f fg" data-form="reg-fuera"><label class="campo">¿Qué comiste?<select name="i">${FUERA.map((x, i) => `<option value="${i}">${x[0]} ${x[1]} (~${x[2]} kcal)</option>`).join("")}</select></label><label class="campo">Tamaño<select name="tam">${Object.keys(TAM).map(k => `<option ${k === "Normal" ? "selected" : ""}>${k}</option>`).join("")}</select></label><label class="campo">Momento<select name="m">${optM}</select></label><label class="campo">Dónde o nota<input name="nota" placeholder="Restaurante, con quién…"></label><div class="fila-btn full"><button class="btn">Registrar</button></div></form>`
    : t === "receta" ? `<form class="f fg" data-form="reg-receta"><label class="campo">Plato<select name="id">${todosPlatos().map(p => `<option value="${p.id}">${esc(p.n)}</option>`).join("")}</select></label><label class="campo">Porciones<input type="number" name="por" value="1" step="0.5" min="0.5"></label><label class="campo">Momento<select name="m">${optM}</select></label><div class="fila-btn full"><button class="btn">Registrar</button></div></form>`
    : `<form class="f fg" data-form="reg-manual"><label class="campo full">¿Qué comiste?<input name="n" required placeholder="Ej: manzana y yogur"></label><label class="campo">Calorías<input type="number" name="kcal" placeholder="si las sabes"></label><label class="campo">Proteína g<input type="number" name="p"></label><label class="campo">Carbohidratos g<input type="number" name="c"></label><label class="campo">Grasa g<input type="number" name="g"></label><label class="campo">Momento<select name="m">${optM}</select></label><div class="fila-btn full"><button class="btn">Registrar</button></div></form>`}
    <p class="sub">Los valores de comida de fuera son estimaciones promedio.</p></section>`;
}
function vMetasMacros() { const M = metasM() || {}, P = comC().perfil || {};
  return `<section class="t s6"><h2>Calculadora rápida</h2><form class="f fg" data-form="macro-calc"><label class="campo">Peso (kg)<input type="number" name="peso" value="${P.peso || ""}" step="0.1" required></label><label class="campo">Objetivo<select name="obj">${["Mantener", "Bajar grasa", "Ganar músculo"].map(o => `<option ${o === P.obj ? "selected" : ""}>${o}</option>`).join("")}</select></label>
      <label class="campo">Actividad<select name="act">${[["1.3", "Poco movimiento"], ["1.5", "Entreno 2 a 3 veces por semana"], ["1.7", "Entreno 4 o más veces por semana"]].map(([v, t]) => `<option value="${v}" ${v === P.act ? "selected" : ""}>${t}</option>`).join("")}</select></label><div class="fila-btn full"><button class="btn am">Calcular mis metas</button></div></form>
      <p class="sub">Es una estimación general (proteína de 1,6 a 2 g por kg, grasa alrededor del 25 % de las calorías). Para un plan a tu medida consulta a un nutricionista.</p></section>
    <section class="t s6 am"><h2>Mis metas diarias</h2><form class="f fg" data-form="macro-metas"><label class="campo">Calorías<input type="number" name="kcal" value="${M.kcal || ""}"></label><label class="campo">Proteína g<input type="number" name="p" value="${M.p || ""}"></label><label class="campo">Carbohidratos g<input type="number" name="c" value="${M.c || ""}"></label><label class="campo">Grasa g<input type="number" name="g" value="${M.g || ""}"></label><div class="fila-btn full"><button class="btn">Guardar metas</button></div></form></section>`; }
function tarjetaPlato2(p, k, d = hoy()) {
  const C = comC(); if (!p) return `<div class="plato vacio">No encontré platos con tus filtros.</div>`; const comido = regC().some(x => x.d === d && x.m === k && x.ref === p.id);
  return `<div class="plato ${comido ? "comido" : ""}">${p.foto ? `<img src="${p.foto}" alt="">` : ""}<div class="plato-t"><b>${esc(p.n)}</b><span class="chips">${chip(`⏱ ${p.min} min`, "am")}${p.tags.filter(t => ETIQ[t]).slice(0, 2).map(t => `<span class="chip mini-c">${ETIQ[t]}</span>`).join("")}</span>${macroChips(macros(p))}</div>
    <div class="fila-btn"><button class="btn cl mini" data-act="rec-abrir" data-id="${p.id}">📖 Receta y gramos</button><button class="btn cl mini" data-act="com-otra" data-k="${k}" data-d="${d}">🔀 Otra</button><button class="btn ${comido ? "am" : "ro"} mini" data-act="rec-comi" data-id="${p.id}" data-k="${k}" data-d="${d}">${comido ? "✓ Comido" : "Lo comí"}</button><button class="btn cl mini" data-act="com-fav" data-id="${p.id}">${C.fav.includes(p.id) ? "❤️" : "🤍"}</button><button class="btn cl mini" data-act="com-no" data-id="${p.id}" title="No me lo recomiendes">🚫</button></div></div>`;
}
function vComidasN() {
  const C = comC(), S = ["Hoy", "Recetario", "Mi registro", "Plan de la semana", "Con lo que tengo", "Mis metas", "Preferencias"], s = S.includes(ui.comSub) ? ui.comSub : S[0];
  let c;
  if (s === "Hoy") { const fz = typeof faseGym === "function" ? faseGym() : null;
    c = `<section class="t s12 hoy-macros"><h2>Mis macros de hoy</h2>${panelMacros()}</section>${fz && fz[2] < 0 ? `<section class="t s12"><p class="aviso-ciclo">🌸 Estás en tu periodo: te sugiero platos con hierro (lentejas, espinaca, carne, garbanzos) y algo calentito.</p></section>` : ""}
      ${COMIDAS3.map(([k, t, ic]) => `<section class="t s4 ${k === "d" ? "am" : k === "a" ? "ro" : ""}"><h2>${ic} ${t}</h2>${tarjetaPlato2(hoyPlato(k), k)}</section>`).join("")}${formAgregar()}<section class="t s12"><h2>Lo que comí hoy</h2>${listaReg(hoy())}</section>`; }
  else if (s === "Recetario") c = vRecetario();
  else if (s === "Mi registro") c = formAgregar() + vRegistro();
  else if (s === "Mis metas") c = vMetasMacros();
  else { const viejo = ui.comSub; ui.comSub = s === "Preferencias" ? "Preferencias" : s; const h = vComidasV(); ui.comSub = viejo; c = h.replace(/^<nav class="subtabs sub2">[\s\S]*?<\/nav>/, "");
    if (s === "Preferencias" && C.no.length) c += `<section class="t s12"><h2>Platos que no quieres ver</h2><ul class="lista">${C.no.map(platoId).filter(Boolean).map(p => `<li><span class="txt">${esc(p.n)}</span><button class="btn cl mini" data-act="com-no" data-id="${p.id}">Volver a mostrar</button></li>`).join("")}</ul></section>`; }
  return `<nav class="subtabs sub2">${S.map(x => `<button class="${x === s ? "on" : ""}" data-act="com-sub" data-id="${x}">${x}</button>`).join("")}</nav>` + c;
}
const vComidasV = vComidas; vComidas = vComidasN;
{ const t0 = tarjetaPlato; tarjetaPlato = (p, k, d, compacto) => compacto ? t0(p, k, d, compacto) : tarjetaPlato2(p, k, d); }
Object.assign(ACT, {
  "rec-abrir": el => { ui.recPor = 1; pantalla = {modo: "receta", id: el.dataset.id, forzar: true}; pintarPantalla(); return false; },
  "rec-por": el => { ui.recPor = Math.max(.5, (ui.recPor || 1) + +el.dataset.id); pantalla.forzar = true; pintarPantalla(); return false; },
  "rec-editar": el => { pantalla = null; pintarPantalla(); regAbierto = {c: "recetas", id: el.dataset.id}; },
  "rec-f": el => { ui.recF = el.dataset.id; },
  "rec-comi": el => { const p = platoId(el.dataset.id), d = el.dataset.d || hoy(), k = el.dataset.k, ya = regC().find(x => x.d === d && x.m === k && x.ref === p?.id); if (!p) return;
    if (ya) { comC().reg = regC().filter(x => x !== ya); aviso("Quitado del registro"); } else { const por = pantalla?.modo === "receta" ? ui.recPor || 1 : 1, m = macros(p, por) || {}; agregarReg({d, m: k, tipo: "receta", ref: p.id, n: p.n, por, ...m}); aviso(`Registrado: ${Math.round(m.kcal || 0)} kcal ✓`); }
    if (pantalla?.modo === "receta") { pantalla = null; } },
  "reg-x": el => { comC().reg = regC().filter(x => x.id !== el.dataset.id); },
  "reg-dia": el => { const d = masDias(ui.regDia || hoy(), +el.dataset.id); ui.regDia = d > hoy() ? hoy() : d; },
  "add-tipo": el => { ui.addTipo = el.dataset.id; }
});
Object.assign(FORM, {
  "reg-fuera": d => { const x = FUERA[+d.i], k = TAM[d.tam] || 1; agregarReg({m: d.m, tipo: "fuera", n: `${x[1]}${d.tam !== "Normal" ? ` (${d.tam.toLowerCase()})` : ""}${d.nota ? " · " + d.nota.trim() : ""}`, kcal: x[2] * k, p: x[3] * k, c: x[4] * k, g: x[5] * k}); aviso("Comida de fuera registrada 🍽"); },
  "reg-receta": d => { const p = platoId(d.id), por = +d.por || 1; if (!p) return; agregarReg({m: d.m, tipo: "receta", ref: p.id, n: p.n, por, ...(macros(p, por) || {})}); aviso("Registrado ✓"); },
  "reg-manual": d => { agregarReg({m: d.m, tipo: "manual", n: d.n.trim(), kcal: +d.kcal || (+d.p || 0) * 4 + (+d.c || 0) * 4 + (+d.g || 0) * 9, p: +d.p, c: +d.c, g: +d.g}); aviso("Registrado ✓"); },
  "macro-calc": d => { const peso = +d.peso, act = +d.act || 1.5; if (!(peso > 0)) return; comC().perfil = {peso, obj: d.obj, act: d.act};
    let kcal = peso * 22 * act; kcal = d.obj === "Bajar grasa" ? kcal * .85 : d.obj === "Ganar músculo" ? kcal * 1.1 : kcal;
    const p = Math.round(peso * (d.obj === "Mantener" ? 1.6 : 2)), g = Math.round(kcal * .25 / 9), c = Math.round((kcal - p * 4 - g * 9) / 4);
    comC().metas = {kcal: Math.round(kcal / 10) * 10, p, c, g}; aviso("Metas calculadas ✓ Ajústalas si quieres"); },
  "macro-metas": d => { comC().metas = {kcal: +d.kcal || 0, p: +d.p || 0, c: +d.c || 0, g: +d.g || 0}; aviso("Metas guardadas"); }
});
document.addEventListener("input", e => { const t = e.target; if (t.matches?.("[data-rec-q]")) { ui.recQ = t.value; clearTimeout(t._t); t._t = setTimeout(() => { pintar(); const i = document.querySelector("[data-rec-q]"); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 300); } });
{ const m0 = MONTAR.casa; MONTAR.casa = () => { m0?.(); if (ui.sub.casa !== "Comidas" || ui.comSub !== "Mi registro" || !window.Chart || !document.getElementById("ch-macros")) return;
  const dias = Array.from({length: 14}, (_, i) => masDias(hoy(), i - 13)), M = metasM();
  graf("ch-macros", {type: "bar", data: {labels: dias.map(fCorta), datasets: [{label: "Calorías", data: dias.map(d => Math.round(totalesDia(d).kcal)), backgroundColor: PAL.ro, borderColor: PAL.ma, borderWidth: 2, borderRadius: 6, yAxisID: "y"}, {type: "line", label: "Proteína (g)", data: dias.map(d => Math.round(totalesDia(d).p)), borderColor: "#3B82C4", backgroundColor: "#3B82C4", yAxisID: "y2", tension: .3}, ...(M?.kcal ? [{type: "line", label: "Meta kcal", data: dias.map(() => M.kcal), borderColor: PAL.vi, borderDash: [6, 4], pointRadius: 0, yAxisID: "y"}] : [])]},
    options: {maintainAspectRatio: false, scales: {y: {beginAtZero: true, title: {display: true, text: "kcal"}}, y2: {beginAtZero: true, position: "right", grid: {display: false}, title: {display: true, text: "proteína g"}}}}}); }; }
// los «Lo comí» anteriores pasan al registro
{ const C = comC(); if (!C._migReg) { Object.entries(C.comi || {}).forEach(([d, v]) => Object.entries(v).forEach(([k, id]) => { const p = platoId(id); if (p) agregarReg({id: `comi-${d}-${k}`, d, m: k, tipo: "receta", ref: id, n: p.n, ...(macros(p) || {})}); })); C._migReg = 1; guardar(); } }
{ const ci = comidasInicio; comidasInicio = () => { const h = ci(); if (!h) return h; const t = totalesDia(hoy()), M = metasM();
  return h.replace("</section>", `<p class="sub com-ini-m">Hoy llevas <b>${Math.round(t.kcal)}${M?.kcal ? " de " + M.kcal : ""} kcal</b> y <b>${Math.round(t.p)}${M?.p ? " de " + M.p : ""} g de proteína</b>.</p></section>`); }; }

/* =========================================================
   v18: FINANZAS INTELIGENTES (clasificación, recibos, resumen, inversiones)
   ========================================================= */
["Suscripciones", "Educación", "Belleza"].forEach(c => { if (!CATS_G.includes(c)) CATS_G.splice(CATS_G.indexOf("Otros"), 0, c); });
// palabras clave → categoría (Colombia y México)
const REGLAS_G = {
  Comida: "restaurante almuerzo cena desayuno comida mercado supermercado super exito éxito d1 ara olimpica olímpica carulla jumbo makro oxxo walmart soriana chedraui bodega aurrera aurrerá costco rappi didi food uber eats ubereats ifood domicilio pizza hamburguesa burger mcdonald kfc subway starbucks juan valdez tostao café cafe panaderia panadería frutas verduras carne pollo tacos taqueria taquería sushi corrientazo helado heladeria snack mecato bebida jugo gaseosa cerveza licor 7-eleven",
  Transporte: "uber didi cabify indriver taxi bus metro metrolínea metrolinea transmilenio mio sitp gasolina gasolinera terpel primax esso texaco pemex peaje parqueadero parking estacionamiento vuelo avianca latam viva aerobus volaris vivaaerobus ado estrella roja pasaje tiquete boleto moto llanta mecanico mecánico soat",
  Casa: "arriendo renta alquiler luz agua gas internet claro movistar tigo etb telmex izzi totalplay telcel att administracion administración aseo limpieza detergente homecenter home depot ikea mueble ferreteria ferretería lavanderia lavandería servicios",
  Salud: "farmacia drogueria droguería cruz verde farmatodo similares guadalajara del ahorro benavides medico médico doctor cita consulta laboratorio examen eps medicina medicamento odontologo odontólogo dentista psicologo psicólogo terapia hospital clinica clínica seguro gym gimnasio smartfit smart fit bodytech",
  Suscripciones: "netflix spotify disney hbo max prime amazon prime youtube premium apple icloud google one canva chatgpt openai claude anthropic notion adobe capcut suscripcion suscripción membresia membresía mensualidad",
  Educación: "universidad matricula matrícula curso libro libros platzi coursera udemy domestika semestre colegiatura fotocopias papeleria papelería cuaderno",
  Belleza: "peluqueria peluquería salon salón uñas manicure pedicure pestañas cejas maquillaje sephora skincare crema cosmeticos cosméticos depilacion depilación spa barberia",
  Personal: "ropa zara h&m shein falabella liverpool zapatos tenis regalo amazon mercado libre mercadolibre temu aliexpress celular audifonos audífonos",
  Ocio: "cine cinemark cinepolis cinépolis cinecolombia concierto teatro bar discoteca fiesta tiquetera boletas evento museo juego videojuego steam playstation",
  Negocio: "hosting dominio publicidad meta ads facebook ads anuncios tiktok ads equipo camara cámara microfono micrófono tripode trípode luz led ugc agencia freelancer",
  Ahorro: "ahorro cdt inversion inversión fondo tyba trii cetes gbm bolsillo cajita",
  Viajes: "hotel hostal airbnb booking tour excursion excursión maleta"
};
const REGLAS_I = {UGC: "ugc", Colaboraciones: "colab colaboracion colaboración marca canje", Infoproductos: "hotmart gumroad curso ebook infoproducto", Agencia: "alma studio agencia cliente", Sueldo: "sueldo salario nomina nómina quincena beca", Ventas: "venta vendi vendí"};
const sinTilde = s => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const palabras2 = s => sinTilde(s).split(/[^a-z0-9&]+/).filter(w => w.length > 2 && !/^\d+$/.test(w));
const finIA = () => db.finIA ||= {aprendido: {}};
function clasificar(txt, tipo = "gasto") {
  const t = " " + sinTilde(txt) + " ", ap = finIA().aprendido, votos = {};
  palabras2(txt).forEach(w => { const c = ap[(tipo === "ingreso" ? "i:" : "") + w]; if (c) votos[c] = (votos[c] || 0) + 3; });
  Object.entries(tipo === "ingreso" ? REGLAS_I : REGLAS_G).forEach(([cat, ls]) => ls.split(" ").forEach(k => { const kk = sinTilde(k); if (kk.length > 1 && (t.includes(" " + kk + " ") || (kk.length > 4 && t.includes(kk)))) votos[cat] = (votos[cat] || 0) + (kk.length > 4 ? 2 : 1); }));
  const mejor = Object.entries(votos).sort((a, b) => b[1] - a[1])[0];
  return mejor ? mejor[0] : null;
}
function aprender(txt, cat, tipo = "gasto") { const ap = finIA().aprendido; palabras2(txt).forEach(w => { ap[(tipo === "ingreso" ? "i:" : "") + w] = cat; }); }
{ const m0 = FORM.mov; FORM.mov = (d, f) => { m0(d, f); if (d.c) aprender(d.c, d.cat, d.tipo); delete ui.recibo; }; }
document.addEventListener("input", e => {
  const f = e.target.closest?.("[data-form=mov]"); if (!f) return;
  if (e.target.name === "cat") { f.dataset.manual = "1"; return; }
  if (!["c", "tipo"].includes(e.target.name) || f.dataset.manual) return;
  const tipo = f.tipo.value, c = clasificar(f.c.value, tipo), h = f.querySelector(".cat-sug");
  if (c) { f.cat.value = c; if (h) h.textContent = `🪄 ${c}`; } else if (h) h.textContent = "";
});
document.addEventListener("change", e => { if (e.target.name === "cat" && e.target.closest?.("[data-form=mov]")) e.target.closest("form").dataset.manual = "1"; });
/* ---------- Recibos con foto: OCR en el dispositivo (Tesseract.js, gratis, sin enviar la foto a ningún servidor) ---------- */
let tessW = null;
async function ocrWorker(prog) {
  if (tessW) return tessW;
  if (!window.Tesseract) await new Promise((ok, mal) => { const s = document.createElement("script"); s.src = "lib/tesseract/tesseract.min.js"; s.onload = ok; s.onerror = mal; document.head.appendChild(s); });
  const base = new URL("lib/tesseract/", location.href).href;
  tessW = await Tesseract.createWorker("spa", 1, {workerPath: base + "worker.min.js", corePath: base + "core", langPath: base + "lang", gzip: true, workerBlobURL: false, logger: m => prog?.(m)});
  return tessW;
}
function prepararImg(file) { return new Promise((ok, mal) => { const img = new Image(); img.onload = () => { const k = Math.min(1, 1800 / Math.max(img.width, img.height)), c = document.createElement("canvas"); c.width = img.width * k; c.height = img.height * k;
  const x = c.getContext("2d"); x.filter = "grayscale(1) contrast(1.4)"; x.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(img.src); ok(c); }; img.onerror = mal; img.src = URL.createObjectURL(file); }); }
function numRecibo(s) { // "45.900" "45,900" "1.234,56" "12.50" "$ 8 500"
  s = s.replace(/[^\d.,]/g, ""); if (!s) return NaN;
  const ud = Math.max(s.lastIndexOf("."), s.lastIndexOf(","));
  if (ud >= 0 && s.length - ud - 1 === 2) return parseFloat(s.slice(0, ud).replace(/[.,]/g, "") + "." + s.slice(ud + 1));
  return parseFloat(s.replace(/[.,]/g, ""));
}
function leerRecibo(txt) {
  const ls = txt.split("\n").map(l => l.trim()).filter(Boolean), r = {};
  const montos = l => (l.match(/\$?\s?\d{1,3}(?:[.,\s]\d{3})+(?:[.,]\d{2})?|\$?\s?\d+[.,]\d{2}\b|\$\s?\d+/g) || []).map(numRecibo).filter(n => n > 0);
  const tot = ls.filter(l => /total|a pagar|importe|valor\s+pagado|efectivo|tarjeta/i.test(sinTilde(l)) && !/sub\s?total|iva|impuesto|propina|cambio|descuento/i.test(sinTilde(l))).flatMap(montos);
  const todos = ls.flatMap(montos).filter(n => n < 1e9);
  r.m = tot.length ? Math.max(...tot) : todos.length ? Math.max(...todos) : null;
  const f = txt.match(/\b(\d{1,2})[\/\-.](\d{1,2})[\/\-.](20\d{2}|\d{2})\b/) || null, f2 = txt.match(/\b(20\d{2})[\/\-.](\d{1,2})[\/\-.](\d{1,2})\b/);
  if (f2) r.d = `${f2[1]}-${f2[2].padStart(2, "0")}-${f2[3].padStart(2, "0")}`;
  else if (f) { const y = f[3].length === 2 ? "20" + f[3] : f[3]; if (+f[2] <= 12) r.d = `${y}-${f[2].padStart(2, "0")}-${f[1].padStart(2, "0")}`; }
  if (r.d && (r.d > hoy() || r.d < masDias(hoy(), -400))) delete r.d;
  r.c = (ls.find(l => /[a-záéíóúñ]{3,}/i.test(l) && !/factura|nit|rfc|ticket|recibo|fecha|hora|direcci|tel|www|http/i.test(sinTilde(l))) || "").replace(/[^\p{L}\d &.'-]/gu, "").trim().slice(0, 40).toLowerCase().replace(/(^|\s)\p{L}/gu, x => x.toUpperCase());
  r.cat = clasificar(txt) || clasificar(r.c) || "Otros";
  return r;
}
async function procesarRecibo(file) {
  const est = t => { ui.recibo = {...(ui.recibo || {}), estado: t}; const e = document.querySelector(".recibo-estado"); if (e) e.textContent = t; };
  ui.recibo = {estado: "Preparando la foto…"}; pintar();
  try {
    const c = await prepararImg(file);
    const w = await ocrWorker(m => { if (m.status === "recognizing text") est(`Leyendo el recibo… ${Math.round(m.progress * 100)} %`); else if (/load/.test(m.status)) est("Cargando el lector (solo la primera vez)…"); });
    const {data} = await w.recognize(c); const r = leerRecibo(data.text || "");
    ui.recibo = {...r, texto: data.text, estado: r.m ? "✓ Leído. Revisa los datos y toca Añadir." : "No encontré el total. Escríbelo tú y revisa lo demás."};
  } catch (err) { console.warn(err); ui.recibo = {estado: "No pude leer la foto. Prueba con más luz y el recibo derecho."}; }
  pintar();
}
document.addEventListener("change", e => { if (e.target.matches?.("[data-recibo]") && e.target.files[0]) { procesarRecibo(e.target.files[0]); e.target.value = ""; } });
/* ---------- Resumen del mes en palabras ---------- */
const mesAnt = m => { const [y, mm] = m.split("-").map(Number); return iso(new Date(y, mm - 2, 1)).slice(0, 7); };
const nomMes = m => fecha(m + "-01").toLocaleDateString("es", {month: "long"});
const porCat = (ls, tipo = "gasto") => { const o = {}; ls.filter(x => x.tipo === tipo).forEach(x => o[x.cat] = (o[x.cat] || 0) + mBase(x)); return o; };
function resumenMes(m = ui.fmes) {
  const mm = movsMes(m), pm = mesAnt(m), ant = movsMes(pm), esteMes = m === hoy().slice(0, 7);
  const gas = mm.filter(x => x.tipo === "gasto" && x.cat !== "Ahorro").reduce((s, x) => s + mBase(x), 0), gasA = ant.filter(x => x.tipo === "gasto" && x.cat !== "Ahorro").reduce((s, x) => s + mBase(x), 0);
  const ing = mm.filter(x => x.tipo === "ingreso").reduce((s, x) => s + mBase(x), 0), ingA = ant.filter(x => x.tipo === "ingreso").reduce((s, x) => s + mBase(x), 0);
  const ah = mm.filter(x => x.tipo === "gasto" && x.cat === "Ahorro").reduce((s, x) => s + mBase(x), 0);
  const pc = porCat(mm), pa = porCat(ant), fr = [], var_ = (a, b) => b ? Math.round((a - b) / b * 100) : null;
  if (!mm.length) return [`Aún no hay movimientos en ${nomMes(m)}. Registra tus gastos (o toma foto a los recibos) y aquí te contaré cómo vas.`];
  const vg = var_(gas, gasA);
  fr.push(`${esteMes ? "Este mes llevas" : `En ${nomMes(m)} gastaste`} <b>${dinero(gas)}</b>${vg != null && gasA ? `, ${vg === 0 ? "lo mismo que" : `un <b>${Math.abs(vg)} % ${vg > 0 ? "más" : "menos"}</b> que`} en ${nomMes(pm)}${esteMes ? " completo" : ""}` : ""}.`);
  const top = Object.entries(pc).filter(([c]) => c !== "Ahorro").sort((a, b) => b[1] - a[1]);
  if (top[0]) fr.push(`Donde más se fue tu dinero: <b>${top[0][0].toLowerCase()}</b> (${dinero(top[0][1])}, ${pct(top[0][1], gas)} % del total)${top[1] ? `, seguido de ${top[1][0].toLowerCase()} (${dinero(top[1][1])})` : ""}.`);
  const cambios = Object.keys({...pc, ...pa}).filter(c => c !== "Ahorro" && (pa[c] || 0) > 0).map(c => [c, var_(pc[c] || 0, pa[c]), (pc[c] || 0) - pa[c]]).filter(x => Math.abs(x[1]) >= 20 && Math.abs(x[2]) > gas * .03).sort((a, b) => Math.abs(b[2]) - Math.abs(a[2]));
  if (!esteMes) cambios.slice(0, 2).forEach(([c, v]) => fr.push(`Gastaste <b>${Math.abs(v)} % ${v > 0 ? "más" : "menos"} en ${c.toLowerCase()}</b> que el mes anterior.`));
  else { const dia = +hoy().slice(8), dm = new Date(+m.slice(0, 4), +m.slice(5), 0).getDate(), fijos = mm.filter(x => x.tipo === "gasto" && ["Casa", "Suscripciones", "Educación"].includes(x.cat)).reduce((s, x) => s + mBase(x), 0), proy = fijos + (gas - fijos) / dia * dm;
    cambios.filter(x => x[1] > 0).slice(0, 1).forEach(([c]) => { const vv = var_(pc[c], pa[c]); fr.push(`Ojo: en <b>${c.toLowerCase()}</b> ya vas ${vv} % por encima de todo ${nomMes(pm)}.`); });
    if (dia >= 5 && dia < dm) fr.push(`A este ritmo cerrarías el mes en unos <b>${dinero(proy)}</b> de gastos.`); }
  const pas = Object.entries(db.presupuestos || {}).filter(([c, b]) => b > 0 && (pc[c] || 0) > b);
  if (pas.length) fr.push(`Te pasaste del presupuesto en ${pas.map(([c, b]) => `<b>${c.toLowerCase()}</b> (${dinero(pc[c] - b)} de más)`).join(" y ")}.`);
  const cerca = Object.entries(db.presupuestos || {}).filter(([c, b]) => b > 0 && (pc[c] || 0) <= b && (pc[c] || 0) >= b * .8);
  if (cerca.length && esteMes) fr.push(`Vas cerca del límite en ${cerca.map(([c]) => c.toLowerCase()).join(", ")}.`);
  if (ing) { const tasa = Math.round((ing - gas) / ing * 100); fr.push(`Entraron <b>${dinero(ing)}</b>${ingA ? ` (${var_(ing, ingA) >= 0 ? "+" : ""}${var_(ing, ingA)} % vs. ${nomMes(pm)})` : ""}. ${tasa >= 0 ? `Te queda el <b>${tasa} %</b> de lo que ganaste${tasa >= 20 ? ", ¡muy bien! 🎉" : "."}` : `Gastaste más de lo que entró: ${dinero(gas - ing)} de diferencia.`}`); }
  if (ah) fr.push(`Separaste <b>${dinero(ah)}</b> para ahorro o inversión. 💛`);
  const subs = mm.filter(x => x.tipo === "gasto" && x.cat === "Suscripciones"); if (subs.length) fr.push(`Pagas ${subs.length} ${subs.length === 1 ? "suscripción" : "suscripciones"} por ${dinero(subs.reduce((s, x) => s + mBase(x), 0))} al mes. ¿Las usas todas?`);
  const fuera = (db.comidas?.reg || []).filter(x => x.tipo === "fuera" && x.d.startsWith(m)).length; if (fuera) fr.push(`Registraste ${fuera} ${fuera === 1 ? "comida" : "comidas"} fuera de casa en Comidas.`);
  const diasG = new Set(mm.filter(x => x.tipo === "gasto").map(x => x.d)).size, diasM = esteMes ? +hoy().slice(8) : new Date(+m.slice(0, 4), +m.slice(5), 0).getDate();
  if (diasM - diasG > 2) fr.push(`Tuviste <b>${diasM - diasG} días sin gastos</b>.`);
  return fr;
}
/* ---------- Inversiones ---------- */
Object.assign(DEF, {
  inversiones: {uno: "inversión", tit: "n", campos: [F("n", "Nombre", "text", {req: 1, full: 1}), F("tipo", "Tipo", "sel", {o: ["CDT o plazo fijo", "Cuenta de ahorro con rendimiento", "Fondo de inversión", "Acciones o ETF", "Bonos o CETES", "Cripto", "Fondo de emergencia", "Bienes raíces", "Mi negocio", "Otro"]}),
    F("plat", "Plataforma o banco"), F("aporte", "Lo que he puesto", "num", {req: 1}), F("valor", "Valor actual", "num"), F("mon", "Moneda", "sel", {o: () => monOpc()}), F("desde", "Desde", "date"), F("vence", "Vence (si aplica)", "date"), F("tasa", "Tasa anual prometida %", "num"), F("nota", "Notas", "area", {full: 1})],
    ficha: r => `<span class="sub">${esc(r.tipo || "")}${r.plat ? " · " + esc(r.plat) : ""}</span>`},
  metasahorro: {uno: "meta de ahorro", tit: "n", campos: [F("n", "¿Para qué?", "text", {req: 1, full: 1}), F("meta", "Cuánto necesito", "num", {req: 1}), F("llevo", "Cuánto llevo", "num"), F("mon", "Moneda", "sel", {o: () => monOpc()}), F("fecha", "Para cuándo", "date")]}
});
const APPS_INV = [
  ["🇨🇴", "trii", "Compra y venta de acciones de la Bolsa de Colombia y de EE. UU. desde el celular, sin monto mínimo alto.", "https://www.trii.co"],
  ["🇨🇴", "tyba", "Fondos de inversión colectiva con distintos perfiles de riesgo; se empieza con poco.", "https://www.tyba.com.co"],
  ["🇨🇴", "CDT digital (bancos)", "Depósito a plazo fijo: sabes desde el inicio cuánto ganarás. Lo ofrecen casi todos los bancos y neobancos.", ""],
  ["🇨🇴", "Cuentas que pagan rendimiento", "Neobancos como Nu o Lulo pagan intereses por el dinero guardado y puedes sacarlo cuando quieras.", ""],
  ["🇲🇽", "Cetesdirecto", "Plataforma del Gobierno de México para comprar CETES y bonos gubernamentales desde 100 pesos.", "https://www.cetesdirecto.com"],
  ["🇲🇽", "GBM", "Casa de bolsa: acciones, ETF y fondos de México y EE. UU.", "https://gbm.com"],
  ["🇲🇽", "Cuentas con rendimiento", "Apps como Nu, Mercado Pago o Hey Banco pagan rendimiento diario por el saldo.", ""],
  ["🌎", "Fondo de emergencia", "No es una app: es el primer paso. Guarda de 3 a 6 meses de tus gastos en algo seguro y fácil de sacar.", ""]
];
const APRENDE = [["🛟", "Primero, tu colchón", "Antes de invertir en algo que sube y baja, ten un fondo de emergencia de 3 a 6 meses de gastos."],
  ["⏳", "Tiempo y riesgo", "Lo que necesitas pronto, guárdalo en algo estable. Lo que no tocarás en 5 años o más puede ir a cosas con más variación."],
  ["🧺", "No todo en una canasta", "Repartir entre varios tipos de inversión reduce el golpe si uno cae."],
  ["🔍", "Revisa que esté vigilada", "En Colombia búscala en la Superintendencia Financiera; en México en la CNBV o el SIPRES de Condusef."],
  ["🚩", "Desconfía de lo «seguro y rápido»", "Si prometen ganancias altas, fijas y rápidas, o te piden traer más personas, es una señal de estafa."],
  ["💸", "Mira las comisiones", "Una comisión de 1 o 2 % al año parece poco, pero en años se come una buena parte de lo que ganas."]];
function vInversiones() {
  const L = col("inversiones"), ap = L.reduce((s, x) => s + conv(x.aporte, x.mon), 0), va = L.reduce((s, x) => s + conv(+x.valor || +x.aporte, x.mon), 0), gan = va - ap;
  const mes3 = [1, 2, 3].map(i => { let m = hoy().slice(0, 7); for (let k = 0; k < i; k++) m = mesAnt(m); return movsMes(m).filter(x => x.tipo === "gasto" && x.cat !== "Ahorro").reduce((s, x) => s + mBase(x), 0); }).filter(Boolean);
  const gProm = mes3.length ? mes3.reduce((a, b) => a + b, 0) / mes3.length : 0, emer = L.filter(x => /emergencia|ahorro/i.test(x.tipo)).reduce((s, x) => s + conv(+x.valor || +x.aporte, x.mon), 0), cubre = gProm ? emer / gProm : 0;
  const cal = ui.calc ||= {ini: 500000, mes: 100000, tasa: 10, anos: 5}, n = cal.anos * 12, r = cal.tasa / 100 / 12;
  const fin = r ? cal.ini * (1 + r) ** n + cal.mes * ((1 + r) ** n - 1) / r : cal.ini + cal.mes * n, puesto = cal.ini + cal.mes * n;
  const proxV = L.filter(x => x.vence && x.vence >= hoy()).sort((a, b) => a.vence.localeCompare(b.vence))[0];
  return `<div class="cifras"><div class="cifra"><small><b>He puesto</b></small><span class="num">${dinero(ap)}</span></div><div class="cifra"><small><b>Vale hoy</b></small><span class="num">${dinero(va)}</span></div><div class="cifra"><small><b>Ganancia</b></small><span class="num ${gan < 0 ? "neg" : ""}">${gan >= 0 ? "+" : ""}${dinero(gan)} <small>${ap ? (gan / ap * 100).toFixed(1) + " %" : ""}</small></span></div></div>
  <section class="t s8"><h2>Mis inversiones ${btnNuevo("inversiones", "+ Inversión", "mini")}</h2>${proxV ? `<p class="aviso-ciclo">📅 «${esc(proxV.n)}» vence el ${fLarga(proxV.vence)}.</p>` : ""}
    <ul class="lista inv-l">${L.map(x => { const v = +x.valor || +x.aporte, g = v - x.aporte; return `<li><button class="txt enlace-b" data-act="reg-abrir" data-c="inversiones" data-id="${x.id}"><b>${esc(x.n)}</b><br><span class="sub">${esc(x.tipo || "")}${x.plat ? " · " + esc(x.plat) : ""}${x.tasa ? ` · ${x.tasa} % anual` : ""}</span></button><span class="der">${dinero(v, x.mon)}<small class="${g < 0 ? "neg" : "pos"}">${g >= 0 ? "+" : ""}${x.aporte ? (g / x.aporte * 100).toFixed(1) : 0} %</small></span></li>`; }).join("") || `<li class="vacio">Anota aquí tus CDT, fondos, CETES, acciones o tu fondo de emergencia para ver todo junto.</li>`}</ul>
    ${L.length > 1 ? `<div class="fig" style="min-height:220px;margin-top:10px"><canvas id="ch-inv"></canvas></div>` : ""}</section>
  <section class="t s4 am"><h2>🛟 Fondo de emergencia</h2>${gProm ? `<p>Gastas en promedio <b>${dinero(gProm)}</b> al mes.</p><div class="barra-p"><div style="width:${Math.min(100, cubre / 6 * 100)}%"></div></div><p class="sub">Tu fondo cubre <b>${cubre.toFixed(1).replace(".", ",")} meses</b> de 6 recomendados${cubre < 3 ? `. Te faltan ${dinero(gProm * 3 - emer)} para llegar a 3 meses.` : "."}</p>` : `<p class="sub">Cuando registres gastos de unos meses te diré cuántos meses cubre tu fondo. Anótalo como inversión tipo «Fondo de emergencia».</p>`}
    <h3 style="margin-top:14px">Metas de ahorro ${btnNuevo("metasahorro", "+", "mini")}</h3>${col("metasahorro").map(x => `<button class="meta-ah" data-act="reg-abrir" data-c="metasahorro" data-id="${x.id}"><span><b>${esc(x.n)}</b>${x.fecha ? ` <small>· ${fCorta(x.fecha)}</small>` : ""}</span><div class="barra-p"><div style="width:${pct(+x.llevo || 0, x.meta)}%"></div></div><small>${dinero(x.llevo || 0, x.mon)} de ${dinero(x.meta, x.mon)}${x.fecha && x.meta > (x.llevo || 0) ? ` · ${dinero((x.meta - (x.llevo || 0)) / Math.max(1, Math.ceil(difDias(hoy(), x.fecha) / 30)), x.mon)} al mes` : ""}</small></button>`).join("") || `<p class="sub">Viaje, computador, intercambio…</p>`}</section>
  <section class="t s6"><h2>📈 Simulador de interés compuesto</h2><form class="f fg" data-form="inv-calc"><label class="campo">Empiezo con<input type="number" name="ini" value="${cal.ini}" min="0"></label><label class="campo">Aporto cada mes<input type="number" name="mes" value="${cal.mes}" min="0"></label><label class="campo">Rendimiento anual %<input type="number" name="tasa" value="${cal.tasa}" step="0.1"></label><label class="campo">Años<input type="number" name="anos" value="${cal.anos}" min="1" max="50"></label><div class="fila-btn full"><button class="btn am">Calcular</button></div></form>
    <p class="calc-res">En ${cal.anos} ${cal.anos === 1 ? "año" : "años"} tendrías <b>${dinero(fin)}</b>. Tú pones ${dinero(puesto)} y los intereses suman <b>${dinero(fin - puesto)}</b>.</p><p class="sub">Es una simulación con un rendimiento fijo; en la vida real varía y no está garantizado.</p></section>
  <section class="t s6 ro"><h2>Antes de invertir</h2><div class="aprende">${APRENDE.map(([ic, t, d]) => `<div><span>${ic}</span><b>${t}</b><p>${d}</p></div>`).join("")}</div></section>
  <section class="t s12"><h2>Apps y opciones para conocer</h2><p class="sub">Es una lista informativa para que investigues, no una recomendación personal: no soy asesora financiera. Antes de poner dinero, revisa que esté vigilada (Superfinanciera en Colombia, CNBV o Condusef en México), qué comisiones cobra y qué riesgo tiene.</p>
    <div class="apps-inv">${APPS_INV.map(([b, n, d, u]) => `<div class="app-inv"><b>${b} ${n}</b><p>${d}</p>${u ? `<a href="${u}" target="_blank" rel="noopener">Ver sitio ↗</a>` : ""}</div>`).join("")}</div></section>`;
}
function vFinanzas2() {
  const S = ["Mi dinero", "Inversiones"], s = S.includes(ui.finSub) ? ui.finSub : S[0];
  const nav = `<nav class="subtabs fin-sub">${S.map(x => `<button class="${x === s ? "on" : ""}" data-act="fin-sub" data-id="${x}">${x === "Mi dinero" ? "💶 " : "📈 "}${x}</button>`).join("")}</nav>`;
  if (s === "Inversiones") return nav + vInversiones();
  const R = ui.recibo, otros = db.movs.filter(x => x.tipo === "gasto" && x.cat === "Otros" && clasificar(x.c));
  let h = vFinanzas();
  // formulario: sugerencia de categoría + botón de recibo + datos leídos
  h = h.replace('<section class="t s6"><h2>Nuevo movimiento</h2>', `<section class="t s6"><h2>Nuevo movimiento <label class="btn ro mini recibo-btn">📷 Leer recibo<input type="file" accept="image/*" data-recibo hidden></label></h2>${R ? `<p class="recibo-estado">${esc(R.estado || "")}</p>` : ""}`);
  if (R && (R.m || R.c)) {
    h = h.replace('<input name="c" placeholder="Concepto" required>', `<input name="c" placeholder="Concepto" required value="${esc(R.c || "")}">`)
      .replace('placeholder="Importe" required>', `placeholder="Importe" required value="${R.m || ""}">`);
    if (R.d) h = h.replace(/(<form class="f" data-form="mov">[\s\S]*?<input name="d" type="date" value=")[^"]*"/, `$1${R.d}"`);
    h = h.replace(/(<form class="f" data-form="mov">[\s\S]*?<select name="cat" aria-label="Categoría">)([\s\S]*?)(<\/select>)/, (_, a, b, c) => a + b.replace(`<option>${R.cat}</option>`, `<option selected>${R.cat}</option>`) + c);
  }
  h = h.replace('<button class="btn">Añadir</button>\n    </form>', `<span class="cat-sug">${R?.cat && R.m ? "🪄 " + R.cat : ""}</span><button class="btn">Añadir</button>\n    </form>${R?.texto ? `<details class="recibo-txt"><summary>Texto que leí del recibo</summary><pre>${esc(R.texto)}</pre></details>` : ""}<p class="sub">🪄 Escribe el concepto y elijo la categoría sola. Si la cambias, aprendo para la próxima.</p>${otros.length ? `<button class="btn cl mini" data-act="fin-reclas">🪄 Clasificar ${otros.length} ${otros.length === 1 ? "gasto" : "gastos"} que están en «Otros»</button>` : ""}`);
  const fr = resumenMes();
  return nav + `<section class="t s12 resumen-mes"><h2>🗣 Tu mes en palabras</h2><ul>${fr.map(f => `<li>${f}</li>`).join("")}</ul></section>` + h;
}
VISTAS.finanzas = vFinanzas2;
{ const m0 = MONTAR.finanzas; MONTAR.finanzas = () => { if (ui.finSub !== "Inversiones") return m0?.(); const c = document.getElementById("ch-inv"); if (!c || !window.Chart) return;
  const por = {}; col("inversiones").forEach(x => por[x.tipo || "Otro"] = (por[x.tipo || "Otro"] || 0) + conv(+x.valor || +x.aporte, x.mon));
  graf("ch-inv", {type: "doughnut", data: {labels: Object.keys(por), datasets: [{data: Object.values(por), backgroundColor: COLS_G, borderColor: PAL.ma, borderWidth: 2}]}, options: {maintainAspectRatio: false, cutout: "58%", plugins: {legend: {position: "right"}, tooltip: {callbacks: {label: c => `${c.label}: ${dinero(c.raw)}`}}}}}); }; }
Object.assign(ACT, {
  "fin-sub": el => { ui.finSub = el.dataset.id; },
  "fin-reclas": () => { let n = 0; db.movs.forEach(x => { if (x.tipo === "gasto" && x.cat === "Otros" && !x.origen) { const c = clasificar(x.c); if (c) { x.cat = c; n++; } } }); aviso(`${n} gastos clasificados 🪄`); }
});
Object.assign(FORM, { "inv-calc": d => { ui.calc = {ini: +d.ini || 0, mes: +d.mes || 0, tasa: +d.tasa || 0, anos: Math.max(1, Math.min(50, +d.anos || 1))}; } });
// Inicio: una frase del resumen en la tarjeta de dinero
{ const vi = VISTAS.inicio; VISTAS.inicio = (...a) => { const h = vi(...a); try { const f = resumenMes(hoy().slice(0, 7))[0]; return h.replace(/(<section class="t s6 cr"><h2>Este mes[\s\S]*?<\/h2>)/, `$1<p class="fin-frase">${f}</p>`); } catch { return h; } }; }

document.addEventListener("change", e => { const i = e.target; if (i.closest?.(".estrellas-in")) { const o = i.closest(".estrellas-in").querySelector(".est-val"); if (o) o.textContent = String(+i.value).replace(".", ","); } });
/* =========================================================
   v20: TODO CONECTADO (Finanzas y Agenda), BUSCADOR GLOBAL, COPIAS AUTOMÁTICAS
   ========================================================= */
// --- campos de costo donde faltaban ---
if (!DEF.citas.campos.some(k => k.n === "costo")) DEF.citas.campos.push(F("costo", "Costo de la cita", "num"), F("moneda", "Moneda", "sel", {o: () => monOpc()}));
if (!DEF.cursos.campos.some(k => k.n === "moneda")) { const i = DEF.cursos.campos.findIndex(k => k.n === "precio"); DEF.cursos.campos.splice(i + 1, 0, F("moneda", "Moneda", "sel", {o: () => monOpc()})); }
// --- más orígenes automáticos para Finanzas (se recalculan cada vez que algo cambia) ---
const mesesEntre = (a, b) => { const r = []; let [y, m] = a.split("-").map(Number); const [y2, m2] = b.split("-").map(Number); while ((y < y2 || (y === y2 && m <= m2)) && r.length < 120) { r.push(`${y}-${String(m).padStart(2, "0")}`); m++; if (m > 12) { m = 1; y++; } } return r; };
function finanzasExtra(quiero) {
  const set = (k, o) => { if (+o.m > 0 && !(o.d > hoy())) quiero.set(k, {mon: monBase(), d: hoy(), ...o, m: +o.m}); };
  col("cursos").forEach(c => { if (c.estado !== "Quiero hacer") set("curso:" + c.id, {tipo: "gasto", c: `Curso: ${c.nombre}`, m: c.precio, mon: c.moneda || monBase(), cat: "Educación", d: c.inicio || c.creado || hoy()}); });
  col("citas").forEach(c => set("cita:" + c.id, {tipo: "gasto", c: `Cita: ${c.especialidad}${c.doctor ? " · " + c.doctor : ""}`, m: c.costo, mon: c.moneda || monBase(), cat: "Salud", d: c.fecha || c.creado || hoy()}));
  col("vreservas").forEach(r => { const v = porId(col("viajes"), r.viaje); if (v?.aFinanzas === false) return; set("reserva:" + r.id, {tipo: "gasto", c: `${v ? nombreV(v) + ": " : ""}${r.titulo}`, m: r.precio, mon: r.moneda || monBase(), cat: "Viajes", d: r.creado || r.fecha || hoy()}); });
  col("inversiones").forEach(x => set("inv:" + x.id, {tipo: "gasto", c: `Inversión: ${x.n}`, m: x.aporte, mon: x.mon || monBase(), cat: "Ahorro", d: x.desde || x.creado || hoy()}));
  col("almaherr").forEach(h => { if (!(+h.m > 0)) return; const ini = (h.fecha || h.creado || hoy()).slice(0, 7);
    mesesEntre(ini, hoy().slice(0, 7)).forEach((mes, i) => { if (h.ciclo === "Año" && i % 12) return; set(`herr:${h.id}:${mes}`, {tipo: "gasto", c: `Alma Studio · ${h.n}`, m: h.m, mon: h.mon || monBase(), cat: "Negocio", d: mes === ini ? (h.fecha || h.creado || mes + "-01") : mes + "-" + ((h.fecha || h.creado || "-01").slice(8, 10) || "01")}); }); });
  (db.comidas?.reg || []).forEach(x => { if (x.tipo === "fuera" && +x.pago > 0) set("comida:" + x.id, {tipo: "gasto", c: `Comí fuera: ${x.n}`, m: x.pago, mon: x.mon || monBase(), cat: "Comida", d: x.d}); });
}
{ const fa = finanzasAlma; finanzasAlma = q => { fa(q); try { finanzasExtra(q); } catch (err) { console.warn(err); } }; }
const ORIGEN_SEC = {colab: "colabs", venta: "redes", viaje: "viajes", alma: "agencia", herr: "agencia", curso: "cursos", cita: "salud", reserva: "viajes", inv: "finanzas", comida: "casa"};
// «Comí fuera» con lo que pagué
{ const ff = FORM["reg-fuera"]; FORM["reg-fuera"] = d => { ff(d); const r = regC()[regC().length - 1]; if (r && +d.pago > 0) { r.pago = +d.pago; r.mon = d.mon || monBase(); aviso("Registrado en Comidas y en Finanzas 🍽"); } }; }
{ const fa = formAgregar; formAgregar = () => fa().replace('<label class="campo">Dónde o nota', `<label class="campo">¿Cuánto pagaste? (opcional)<input type="number" name="pago" min="0" step="0.01" placeholder="Pasa solo a Finanzas"></label><label class="campo">Moneda<select name="mon">${MONEDAS.map(([m, f]) => `<option value="${m}" ${m === monBase() ? "selected" : ""}>${f} ${m}</option>`).join("")}</select></label><label class="campo">Dónde o nota`); }
// --- Tareas de todas las secciones en la Agenda ---
function tareasTodas() {
  const t = [], add = (o) => t.push(o);
  col("almatareas").forEach(x => add({c: "almatareas", id: x.id, t: x.t + (x.cliente ? " · " + x.cliente : ""), d: x.fecha, h: x.hora, hecha: !!x.hecha, sec: "agencia", ic: "✨", de: "Alma Studio"}));
  col("voltareas").forEach(x => add({c: "voltareas", id: x.id, t: x.t, d: x.fecha, hecha: !!x.hecha, sec: "vol", ic: "🌍", de: "Voluntariado"}));
  col("evals").forEach(x => add({c: "evals", id: x.id, t: `${x.tipo ? x.tipo + ": " : ""}${x.titulo}${x.materia ? " · " + x.materia : ""}`, d: x.fecha, h: x.hora, hecha: hecha(x), sec: "uni", ic: "📝", de: "Universidad"}));
  db.tablero.forEach(x => add({c: "tablero", id: x.id, t: x.t, d: x.f, hecha: x.col === 2, sec: "negocio", ic: "💼", de: "Negocio"}));
  col("contenido").forEach(x => x.fecha && add({c: "contenido", id: x.id, t: `Publicar: ${x.titulo}`, d: x.fecha, h: x.hora, hecha: x.estado === "Publicado", sec: "redes", ic: "📱", de: "Redes"}));
  col("colabs").forEach(x => x.entrega && add({c: "colabs", id: x.id, t: `Entrega para ${x.marca}`, d: x.entrega, hecha: ["Entregada", "Pagada"].includes(x.estado), sec: "colabs", ic: "📦", de: "UGC"}));
  col("citas").forEach(x => x.fecha && add({c: "citas", id: x.id, t: x.especialidad + (x.doctor ? " · " + x.doctor : ""), d: x.fecha, h: x.hora, hecha: x.fecha < hoy(), sec: "salud", ic: "🩺", de: "Salud"}));
  col("volproy").forEach(x => x.fin && add({c: "volproy", id: x.id, t: `Entrega: ${x.nombre}`, d: x.fin, hecha: x.estado === "Terminado", sec: "vol", ic: "🚀", de: "Voluntariado"}));
  return t;
}
function tareasPanel(d = ui.dia) {
  const T = tareasTodas(), delDia = T.filter(x => x.d === d), atras = d === hoy() ? T.filter(x => x.d && x.d < d && !x.hecha) : [], sin = d === hoy() ? T.filter(x => !x.d && !x.hecha && ["almatareas", "voltareas", "tablero"].includes(x.c)) : [];
  if (!delDia.length && !atras.length && !sin.length) return `<div class="tx-panel"><h3>📋 Tareas de tus secciones</h3><p class="sub">Nada de otras secciones para este día.</p></div>`;
  const li = x => `<li class="${x.hecha ? "hecha" : ""}"><button class="tx-check ${x.hecha ? "on" : ""}" data-act="tx-hecha" data-c="${x.c}" data-id="${x.id}" aria-label="Hecha">${x.hecha ? "✓" : ""}</button><span class="txt"><b>${x.ic} ${esc(x.t)}</b><br><small>${x.de}${x.h ? " · " + x.h : ""}${x.d && x.d !== d ? " · " + fCorta(x.d) : ""}</small></span><button class="chip mini-c" data-act="ir" data-id="${x.sec}">Ir</button></li>`;
  return `<div class="tx-panel"><h3>📋 Tareas de tus secciones</h3>${atras.length ? `<p class="tx-sub atras">Atrasadas (${atras.length})</p><ul class="lista tx-l">${atras.sort((a, b) => a.d.localeCompare(b.d)).map(li).join("")}</ul>` : ""}
    ${delDia.length ? `<ul class="lista tx-l">${delDia.sort((a, b) => (a.h || "99").localeCompare(b.h || "99")).map(li).join("")}</ul>` : ""}
    ${sin.length ? `<details><summary class="tx-sub">Sin fecha (${sin.length})</summary><ul class="lista tx-l">${sin.map(li).join("")}</ul></details>` : ""}</div>`;
}
{ const la = ladoAgenda; ladoAgenda = () => { const h = la(), m = '<h3 style="margin-top:14px">📅 Eventos</h3>'; if (h.includes(m)) return h.replace(m, tareasPanel() + m); const i = h.lastIndexOf("</section>"); return i < 0 ? h + tareasPanel() : h.slice(0, i) + tareasPanel() + h.slice(i); }; }
{ const ee = eventosExtra; eventosExtra = () => { const ev = ee(); db.tablero.forEach(x => { if (!x.f || x.col === 2) return; const f2 = fecha(x.f); f2.setDate(f2.getDate() + 1); ev.push({id: `x|tablero|${x.id}|f`, title: `💼 ${x.t}`, start: fecha(x.f), end: f2, allDay: true, backgroundColor: PAL.am, textColor: PAL.ma}); }); return ev; }; }
Object.assign(ACT, {
  "tx-hecha": el => { const c = el.dataset.c, id = el.dataset.id;
    if (c === "tablero") { const x = porId(db.tablero, id); if (x) x.col = x.col === 2 ? 0 : 2; }
    else { const x = porId(col(c), id); if (!x) return;
      if (c === "almatareas" || c === "voltareas") x.hecha = !x.hecha;
      else if (c === "evals") x.estado = hecha(x) ? "Pendiente" : "Entregado";
      else if (c === "contenido") x.estado = x.estado === "Publicado" ? "Programado" : "Publicado";
      else if (c === "colabs") x.estado = ["Entregada", "Pagada"].includes(x.estado) ? "En producción" : "Entregado";
      else if (c === "volproy") x.estado = x.estado === "Terminado" ? "En curso" : "Terminado";
      else { regAbierto = {c, id}; return; } }
    if (actual === "agenda") { guardar(); const l = document.getElementById("lado-agenda"); if (l) l.outerHTML = ladoAgenda(); try { ec?.setOption("events", [...evVis(masDias(ui.dia, -120), masDias(ui.dia, 400)).map(aEc), ...eventosExtra()]); } catch {} return false; } }
});
// --- Buscador global ---
const COL_SEC = {contenido: "redes", metricas: "redes", productos: "redes", ventas: "redes", banco: "redes", colabs: "colabs", tarifas: "colabs", agencia: "agencia", servicios: "agencia", almatareas: "agencia", almapagos: "agencia", almaherr: "agencia",
  capitulos: "libro", personajes: "libro", linea: "libro", mundo: "libro", libros: "lecturas", citas: "salud", medicamentos: "salud", registros: "salud", contactos: "salud", cursos: "cursos", viajes: "viajes", vlugares: "viajes", vreservas: "viajes", vgastos: "viajes", vfotos: "viajes", vtracks: "viajes",
  materias: "uni", evals: "uni", volorgs: "vol", volproy: "vol", voltareas: "vol", volhoras: "vol", recetas: "casa", notas: "ideas", entrenos: "gym", inversiones: "finanzas", metasahorro: "finanzas"};
const SEC_N = Object.fromEntries(SECC.map(s => [s[0], s[2] + " " + s[1]]));
function indiceBusqueda() {
  const r = [], txt = o => Object.values(o).filter(v => typeof v === "string" && !v.startsWith("data:")).join(" ");
  Object.keys(DEF).forEach(c => { let l; try { l = col(c); } catch { return; } (l || []).forEach(x => r.push({t: x[DEF[c].tit] || "(sin título)", q: txt(x), de: DEF[c].uno, sec: COL_SEC[c] || null, abrir: {c, id: x.id}})); });
  db.eventos.forEach(e => r.push({t: e.t, q: `${e.t} ${e.nota || ""}`, de: `evento · ${fCorta(e.d)}`, sec: "agenda", dia: e.d}));
  (db.porHacer || []).forEach(e => r.push({t: e.t, q: e.t, de: `quiero hacer · ${fCorta(e.d)}`, sec: "agenda", dia: e.d}));
  db.metas.forEach(m => r.push({t: m.t, q: `${m.t} ${m.porque || ""} ${(m.acciones || []).map(a => a.t || a).join(" ")}`, de: "meta", sec: "metas", meta: m.id}));
  db.movs.forEach(m => r.push({t: m.c, q: `${m.c} ${m.cat}`, de: `${m.tipo} · ${dinero(m.m, m.mon)} · ${fCorta(m.d)}`, sec: "finanzas", mes: m.d.slice(0, 7)}));
  db.tablero.forEach(x => r.push({t: x.t, q: x.t, de: "tarea de negocio", sec: "negocio"}));
  db.habitos.forEach(h => r.push({t: h.t, q: h.t, de: "hábito", sec: "habitos"}));
  (db.dejar || []).forEach(h => r.push({t: h.t, q: h.t, de: "hábito por dejar", sec: "habitos"}));
  Object.entries(db.listas || {}).forEach(([k, ls]) => (ls || []).forEach(x => r.push({t: x.t, q: x.t, de: `lista ${k}`, sec: "casa"})));
  (db.casaX?.items || []).forEach(x => r.push({t: x.t, q: `${x.t} ${x.nota || ""}`, de: `intercambio · ${x.cat}`, sec: "casa"}));
  Object.entries(db.diario || {}).forEach(([d, e]) => { const q = txt(e); if (q.trim()) r.push({t: `Agradecimiento del ${fCorta(d)}`, q, de: "diario", sec: "diario", ddia: d}); });
  try { PLATOS.forEach(p => r.push({t: p.n, q: `${p.n} ${p.ing.join(" ")}`, de: "receta", sec: "casa", plato: p.id})); } catch {}
  return r;
}
function buscarHTML() {
  const q = sinTilde((ui.bq || "").trim()), ws = q.split(/\s+/).filter(Boolean);
  const res = ws.length ? indiceBusqueda().map(x => { const s = sinTilde(x.q + " " + x.t), tt = sinTilde(x.t); if (!ws.every(w => s.includes(w))) return null; return {...x, p: (tt.startsWith(ws[0]) ? 3 : 0) + (ws.every(w => tt.includes(w)) ? 2 : 0)}; }).filter(Boolean).sort((a, b) => b.p - a.p).slice(0, 60) : [];
  ui.bres = res;
  return `<div class="buscador" role="dialog" aria-label="Buscar en toda la app"><div class="bq-caja"><span>🔎</span><input id="bq" data-bq placeholder="Busca lo que sea: una tarea, un libro, un gasto, una marca…" value="${esc(ui.bq || "")}" autocomplete="off"><button class="btn cl mini" data-act="buscar-cerrar">Esc</button></div>
    <ul class="bq-res">${res.map((x, i) => `<li><button data-act="buscar-ir" data-id="${i}"><b>${esc(x.t)}</b><small>${esc(x.de)}${x.sec ? " · " + (SEC_N[x.sec] || x.sec) : ""}</small></button></li>`).join("") || (ws.length ? `<li class="vacio">No encontré nada con «${esc(ui.bq)}»</li>` : `<li class="vacio">Escribe para buscar en todas tus secciones. Atajo: Ctrl + K</li>`)}</ul></div>`;
}
function abrirBuscador() { let b = document.getElementById("buscador"); if (!b) { b = document.createElement("div"); b.id = "buscador"; b.className = "buscador-fondo"; document.body.appendChild(b); b.addEventListener("click", e => { if (e.target === b) cerrarBuscador(); }); }
  b.hidden = false; b.innerHTML = buscarHTML(); const i = b.querySelector("#bq"); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }
function cerrarBuscador() { const b = document.getElementById("buscador"); if (b) b.hidden = true; }
document.addEventListener("input", e => { if (e.target.matches?.("[data-bq]")) { ui.bq = e.target.value; const ul = document.querySelector(".bq-res"); const tmp = document.createElement("div"); tmp.innerHTML = buscarHTML(); ul.replaceWith(tmp.querySelector(".bq-res")); } });
document.addEventListener("keydown", e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); abrirBuscador(); }
  else if (e.key === "Escape" && !document.getElementById("buscador")?.hidden) cerrarBuscador();
  else if (e.key === "Enter" && e.target.matches?.("[data-bq]")) document.querySelector(".bq-res button")?.click();
});
Object.assign(ACT, {
  "buscar": () => { abrirBuscador(); return false; },
  "buscar-cerrar": () => { cerrarBuscador(); return false; },
  "buscar-ir": el => { const x = ui.bres?.[+el.dataset.id]; if (!x) return false; cerrarBuscador();
    if (x.dia) ui.dia = x.dia; if (x.mes) ui.fmes = x.mes; if (x.ddia) ui.ddia = x.ddia;
    if (x.plato) { ui.sub.casa = "Comidas"; ui.comSub = "Recetario"; }
    if (x.abrir?.c === "recetas" || x.abrir?.c === "notas") { ui.sub.casa = "Comidas"; ui.comSub = "Recetario"; }
    if (x.abrir?.c === "inversiones" || x.abrir?.c === "metasahorro") ui.finSub = "Inversiones";
    if (x.sec) ir(x.sec);
    if (x.abrir) { regAbierto = x.abrir; }
    if (x.meta) { metaAbierta = x.meta; }
    if (x.plato) { ui.recPor = 1; pantalla = {modo: "receta", id: x.plato, forzar: true}; }
    pintar(); return false; }
});
{ const cab = document.querySelector(".cabecera > .btn-icono"); if (cab && !document.querySelector("[data-act=buscar]")) cab.insertAdjacentHTML("beforebegin", `<button class="btn-icono btn-buscar" data-act="buscar" aria-label="Buscar en toda la app" title="Buscar (Ctrl + K)">🔎</button>`); }
// --- Copias de seguridad automáticas (en este dispositivo, una por día, se guardan 14) ---
const COPIAS_DB = "hub-copias";
function idbCopias() { return new Promise((ok, mal) => { const r = indexedDB.open(COPIAS_DB, 1); r.onupgradeneeded = () => r.result.createObjectStore("copias", {keyPath: "d"}); r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error); }); }
async function copiasLista() { const b = await idbCopias(); return new Promise(ok => { const q = b.transaction("copias").objectStore("copias").getAll(); q.onsuccess = () => ok((q.result || []).sort((a, b) => b.d.localeCompare(a.d))); q.onerror = () => ok([]); }); }
async function hacerCopia(forzar = false) {
  try { const b = await idbCopias(), d = hoy(), ls = await copiasLista(); if (!forzar && ls[0]?.d === d) return false;
    const json = JSON.stringify(db), st = b.transaction("copias", "readwrite").objectStore("copias");
    st.put({d, t: new Date().toISOString(), json, kb: Math.round(json.length / 1024)});
    ls.filter(x => x.d !== d).slice(13).forEach(x => st.delete(x.d)); localStorage.setItem("hub:ultCopia", new Date().toISOString()); return true; } catch (err) { console.warn(err); return false; }
}
async function restaurarCopia(d) { const ls = await copiasLista(), c = ls.find(x => x.d === d); if (!c) return;
  await hacerCopia(true); db = Object.assign(VACIO(), JSON.parse(c.json)); guardar(); aviso(`Restaurada la copia del ${fCorta(d)} ✓`); pintar(); }
function descargarCopiaJSON(json, nombre) { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([json], {type: "application/json"})); a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }
setTimeout(() => hacerCopia(), 4000); setInterval(() => hacerCopia(), 60 * 60 * 1000);
async function pintarCopias() { const el = document.getElementById("copias-l"); if (!el) return; const ls = await copiasLista();
  el.innerHTML = ls.length ? ls.map(c => `<li><span class="txt"><b>${fLarga(c.d)}</b><br><small>${new Date(c.t).toLocaleTimeString("es", {hour: "2-digit", minute: "2-digit"})} · ${c.kb} KB</small></span><button class="btn cl mini" data-act="copia-bajar" data-id="${c.d}">⬇ Descargar</button><button class="btn am mini" data-act="copia-restaurar" data-id="${c.d}">↺ Restaurar</button></li>`).join("") : `<li class="vacio">Aún no hay copias. Se hace la primera en unos segundos.</li>`; }
{ const va = VISTAS.ajustes; VISTAS.ajustes = (...a) => `<section class="t s12 copias"><h2>🛟 Copias de seguridad automáticas</h2><p class="sub">Cada día la app guarda sola una copia de todo en este dispositivo y conserva las últimas 14. Si algo se borra o la sincronización falla, puedes volver a una copia anterior. Antes de restaurar, guardo una copia de cómo está todo ahora, por si te arrepientes.</p>
  <div class="fila-btn" style="margin:8px 0"><button class="btn mini" data-act="copia-ya">Hacer una copia ahora</button></div><ul class="lista" id="copias-l"><li class="vacio">Cargando…</li></ul></section>` + va(...a); }
{ const m0 = MONTAR.ajustes; MONTAR.ajustes = () => { m0?.(); pintarCopias(); }; }
Object.assign(ACT, {
  "copia-ya": () => { hacerCopia(true).then(ok => { aviso(ok ? "Copia guardada ✓" : "No se pudo guardar la copia"); pintarCopias(); }); return false; },
  "copia-bajar": el => { copiasLista().then(ls => { const c = ls.find(x => x.d === el.dataset.id); if (c) descargarCopiaJSON(c.json, `hub-de-vida-${c.d}.json`); }); return false; },
  "copia-restaurar": el => { const d = el.dataset.id; if (el.dataset.ok !== "1") { el.dataset.ok = "1"; el.textContent = "¿Seguro? Toca otra vez"; setTimeout(() => { el.dataset.ok = ""; el.textContent = "↺ Restaurar"; }, 4000); return false; } restaurarCopia(d); return false; }
});

// Frases de uso real: "frase|traducción"; por tema
const FRASES = {
en: {
  "☕ Día a día": ["What are you up to?|¿Qué estás haciendo? / ¿En qué andas?", "I'm running late.|Voy tarde.", "Can you give me a hand?|¿Me echas una mano?", "I'll get back to you.|Te respondo luego.", "No worries.|Tranquilo, no pasa nada.", "It's up to you.|Tú decides.", "I'm on my way.|Voy en camino.", "Let me think about it.|Déjame pensarlo.", "That makes sense.|Tiene sentido.", "I didn't catch that.|No te entendí (no lo capté).", "Could you say that again?|¿Puedes repetirlo?", "Sounds good to me.|Me parece bien.", "I'm about to leave.|Estoy a punto de salir.", "Never mind.|Olvídalo / No importa."],
  "✈️ Viajes": ["Where is the boarding gate?|¿Dónde está la puerta de embarque?", "I'd like to check in, please.|Quisiera hacer el check-in, por favor.", "Is breakfast included?|¿El desayuno está incluido?", "How do I get to the city center?|¿Cómo llego al centro?", "Could you call me a taxi?|¿Me puede pedir un taxi?", "My flight was delayed.|Mi vuelo se retrasó.", "I lost my luggage.|Perdí mi equipaje.", "Is it within walking distance?|¿Se puede ir caminando?", "Can I pay by card?|¿Puedo pagar con tarjeta?", "What time is check-out?|¿A qué hora es la salida del hotel?", "Do you have any rooms available?|¿Tiene habitaciones disponibles?", "Could you take a picture of us?|¿Nos podría tomar una foto?"],
  "🍽 Restaurante": ["Can I see the menu, please?|¿Me trae la carta, por favor?", "I'd like to order.|Quisiera pedir.", "What do you recommend?|¿Qué me recomienda?", "Could we get the check, please?|¿Nos trae la cuenta, por favor?", "I'm allergic to nuts.|Soy alérgica a los frutos secos.", "Is this spicy?|¿Esto es picante?", "Can I get this to go?|¿Me lo puede empacar para llevar?", "A table for two, please.|Una mesa para dos, por favor.", "Keep the change.|Quédese con el cambio.", "It was delicious!|¡Estuvo delicioso!"],
  "💼 Trabajo y marketing": ["Let's touch base next week.|Hablemos la próxima semana.", "Could you send me a quick update?|¿Me envías una actualización rápida?", "What's the deadline?|¿Cuál es la fecha de entrega?", "I'll send you the proposal by Friday.|Te envío la propuesta antes del viernes.", "Our engagement rate went up.|Nuestra tasa de interacción subió.", "Let's brainstorm some ideas.|Hagamos una lluvia de ideas.", "We need to reach a wider audience.|Necesitamos llegar a más público.", "Can we schedule a call?|¿Podemos agendar una llamada?", "I'm looking forward to working with you.|Tengo muchas ganas de trabajar contigo.", "That's out of scope.|Eso está fuera del alcance acordado.", "What's your budget for this campaign?|¿Cuál es tu presupuesto para esta campaña?", "Let me walk you through the results.|Déjame explicarte los resultados paso a paso.", "Please find attached the invoice.|Adjunto la factura.", "We're on track.|Vamos según lo planeado."],
  "📱 Redes y contenido": ["Link in bio!|¡Enlace en la biografía!", "Drop a comment below.|Déjame un comentario abajo.", "Save this for later.|Guarda esto para después.", "This went viral.|Esto se hizo viral.", "Swipe to see more.|Desliza para ver más.", "Here's a quick tip.|Aquí va un tip rápido.", "Stay tuned!|¡Atentos a lo que viene!", "Behind the scenes.|Detrás de cámaras.", "Tag a friend who needs this.|Etiqueta a alguien que necesite esto.", "Let me know in the comments.|Cuéntame en los comentarios."],
  "🎓 Universidad": ["When is the assignment due?|¿Cuándo hay que entregar la tarea?", "Could you explain that again?|¿Podría explicarlo otra vez?", "I'm working on my thesis.|Estoy trabajando en mi tesis.", "Can I join your study group?|¿Puedo unirme a tu grupo de estudio?", "I have an exam tomorrow.|Tengo un examen mañana.", "What are the office hours?|¿Cuál es el horario de atención del profesor?", "I'm an exchange student.|Soy estudiante de intercambio.", "I'll take notes.|Yo tomo apuntes."],
  "💬 Conversación": ["How's it going?|¿Cómo va todo?", "Long time no see!|¡Cuánto tiempo sin vernos!", "What do you do for a living?|¿A qué te dedicas?", "Nice to meet you.|Mucho gusto.", "I totally agree.|Estoy totalmente de acuerdo.", "I'm not sure about that.|No estoy segura de eso.", "What do you mean?|¿A qué te refieres?", "By the way…|Por cierto…", "To be honest…|Para ser sincera…", "That's a good point.|Buen punto.", "Let's keep in touch.|Sigamos en contacto.", "Catch you later!|¡Nos vemos luego!"],
  "💛 Emociones": ["I'm so excited!|¡Estoy muy emocionada!", "I'm a bit overwhelmed.|Estoy un poco abrumada.", "I'm proud of you.|Estoy orgullosa de ti.", "That's so annoying.|Eso es muy molesto.", "I'm feeling homesick.|Extraño mi casa.", "I'm over the moon.|Estoy feliz de la vida.", "I can't wait!|¡No puedo esperar!", "It's not a big deal.|No es para tanto."],
  "🧠 Expresiones": ["Break a leg!|¡Mucha suerte! (antes de presentarse)", "It's a piece of cake.|Es pan comido.", "Let's call it a day.|Dejémoslo por hoy.", "I'm all ears.|Soy toda oídos.", "Better late than never.|Más vale tarde que nunca.", "It's raining cats and dogs.|Está lloviendo a cántaros.", "Hit the books.|Ponerse a estudiar.", "Once in a blue moon.|De vez en cuando (casi nunca).", "Cost an arm and a leg.|Costar un ojo de la cara.", "Spill the tea.|Cuéntame el chisme."]
},
it: {
  "☕ Giorno per giorno": ["Come stai?|¿Cómo estás?", "Tutto bene, grazie.|Todo bien, gracias.", "Che fai?|¿Qué haces?", "Sono in ritardo.|Voy tarde.", "Mi dai una mano?|¿Me echas una mano?", "Non ti preoccupare.|No te preocupes.", "Dipende da te.|Depende de ti.", "Sto arrivando.|Ya voy llegando.", "Ci penso.|Lo pienso.", "Non ho capito.|No entendí.", "Puoi ripetere, per favore?|¿Puedes repetir, por favor?", "Va bene.|Está bien / De acuerdo.", "Lascia stare.|Déjalo así / Olvídalo.", "Che bello!|¡Qué lindo!"],
  "✈️ Viaggi": ["Dov'è la stazione?|¿Dónde está la estación?", "Un biglietto per Roma, per favore.|Un boleto para Roma, por favor.", "A che ora parte il treno?|¿A qué hora sale el tren?", "La colazione è inclusa?|¿El desayuno está incluido?", "Come arrivo al centro?|¿Cómo llego al centro?", "Posso pagare con la carta?|¿Puedo pagar con tarjeta?", "Ho perso la valigia.|Perdí la maleta.", "È lontano da qui?|¿Está lejos de aquí?", "Mi può chiamare un taxi?|¿Me puede pedir un taxi?", "Avete una camera libera?|¿Tienen una habitación libre?", "Ci può fare una foto?|¿Nos puede tomar una foto?", "Scusi, mi sono perso.|Disculpe, me perdí."],
  "🍝 Al ristorante": ["Un tavolo per due, per favore.|Una mesa para dos, por favor.", "Posso vedere il menù?|¿Puedo ver la carta?", "Cosa mi consiglia?|¿Qué me recomienda?", "Vorrei ordinare.|Quisiera pedir.", "Il conto, per favore.|La cuenta, por favor.", "Sono allergica alle noci.|Soy alérgica a las nueces.", "È piccante?|¿Es picante?", "Un caffè, per favore.|Un café, por favor.", "Era buonissimo!|¡Estaba buenísimo!", "Acqua frizzante o naturale?|¿Agua con gas o sin gas?"],
  "💼 Lavoro": ["Ci sentiamo la settimana prossima.|Hablamos la próxima semana.", "Qual è la scadenza?|¿Cuál es la fecha límite?", "Ti mando la proposta entro venerdì.|Te mando la propuesta antes del viernes.", "Possiamo fissare una chiamata?|¿Podemos agendar una llamada?", "Non vedo l'ora di lavorare con te.|Tengo muchas ganas de trabajar contigo.", "Facciamo un brainstorming.|Hagamos una lluvia de ideas.", "In allegato trovi la fattura.|Adjunta encuentras la factura.", "Siamo in linea con i tempi.|Vamos a tiempo.", "Qual è il budget?|¿Cuál es el presupuesto?", "Ti aggiorno appena posso.|Te actualizo apenas pueda."],
  "📱 Social": ["Link in bio!|¡Enlace en la biografía!", "Lasciami un commento.|Déjame un comentario.", "Salva questo post.|Guarda esta publicación.", "Scorri per vedere di più.|Desliza para ver más.", "Tagga un'amica.|Etiqueta a una amiga.", "Dietro le quinte.|Detrás de cámaras.", "Restate sintonizzati!|¡Atentos a lo que viene!", "Ditemi nei commenti.|Cuéntenme en los comentarios."],
  "🎓 Università": ["Quando bisogna consegnare il compito?|¿Cuándo hay que entregar la tarea?", "Può spiegarlo di nuovo?|¿Puede explicarlo de nuevo?", "Domani ho un esame.|Mañana tengo un examen.", "Sono una studentessa Erasmus.|Soy estudiante de intercambio.", "Posso unirmi al vostro gruppo di studio?|¿Puedo unirme a su grupo de estudio?", "Prendo appunti io.|Yo tomo apuntes.", "Sto scrivendo la tesi.|Estoy escribiendo la tesis."],
  "💬 Conversazione": ["Piacere!|¡Mucho gusto!", "Quanto tempo!|¡Cuánto tiempo!", "Di cosa ti occupi?|¿A qué te dedicas?", "Sono d'accordo.|Estoy de acuerdo.", "Non ne sono sicura.|No estoy segura.", "Cosa intendi?|¿Qué quieres decir?", "A proposito…|A propósito… / Por cierto…", "Ad essere sincera…|Para ser sincera…", "Hai ragione.|Tienes razón.", "Restiamo in contatto.|Sigamos en contacto.", "Ci vediamo dopo!|¡Nos vemos luego!", "Magari!|¡Ojalá!"],
  "💛 Emozioni": ["Sono emozionatissima!|¡Estoy emocionadísima!", "Sono un po' stanca.|Estoy un poco cansada.", "Sono fiera di te.|Estoy orgullosa de ti.", "Che noia!|¡Qué aburrido!", "Mi manca casa.|Extraño mi casa.", "Non vedo l'ora!|¡No veo la hora!", "Non è niente di grave.|No es nada grave.", "Che peccato!|¡Qué lástima!"],
  "🧠 Espressioni": ["In bocca al lupo! — Crepi!|¡Mucha suerte! — ¡Gracias! (respuesta típica)", "Costa un occhio della testa.|Cuesta un ojo de la cara.", "Piove a catinelle.|Llueve a cántaros.", "Meglio tardi che mai.|Más vale tarde que nunca.", "Non tutte le ciambelle riescono col buco.|No siempre todo sale perfecto.", "Chi dorme non piglia pesci.|Camarón que se duerme se lo lleva la corriente.", "Avere le mani in pasta.|Estar metida en muchas cosas.", "Essere al settimo cielo.|Estar en el séptimo cielo (felicísima)."]
}};
/* =========================================================
   v21: IDIOMAS (inglés e italiano) — 10 minutos al día, repaso espaciado
   ========================================================= */
const LENGUAS = {en: {n: "Inglés", f: "🇬🇧", tts: "en-US"}, it: {n: "Italiano", f: "🇮🇹", tts: "it-IT"}};
Object.assign(DEF, {frases: {uno: "frase", tit: "frase", campos: [F("idioma", "Idioma", "sel", {o: ["Inglés", "Italiano"]}), F("frase", "Frase", "text", {req: 1, full: 1}), F("trad", "Qué significa", "text", {req: 1, full: 1}), F("nota", "Nota (dónde la escuché, cuándo usarla)", "area", {rows: 2, full: 1})]}});
const hashS = s => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h.toString(36); };
let CORPUS = {}, cargandoCorpus = {};
const NIVELES_C = ["🌱 Nivel 1 · Básico", "🌿 Nivel 2 · Fácil", "🌳 Nivel 3 · Intermedio", "🏔️ Nivel 4 · Avanzado"];
function cargarCorpus(l) { if (CORPUS[l] || cargandoCorpus[l]) return; cargandoCorpus[l] = 1;
  fetch(`lib/frases/${l}.json`).then(r => r.ok ? r.json() : Promise.reject()).then(a => { CORPUS[l] = a; _mazo = {}; if (actual === "idiomas" && !ui.idiS) pintar(); }).catch(() => { cargandoCorpus[l] = 0; }); }
let _mazo = {};
function mazo(l) {
  const k = l + "|" + (CORPUS[l]?.length || 0) + "|" + col("frases").length + "|" + col("frases").map(x => x.frase).join("").length; if (_mazo[l]?.k === k) return _mazo[l].r;
  const r = []; Object.entries(FRASES[l] || {}).forEach(([tema, ls]) => ls.forEach(x => { const [f, t] = x.split("|"); r.push({id: l + "-" + hashS(f), f, t, tema}); }));
  col("frases").filter(x => (x.idioma === "Italiano" ? "it" : "en") === l).forEach(x => r.push({id: "u-" + x.id, f: x.frase, t: x.trad, tema: "⭐ Mis frases", nota: x.nota, propia: 1}));
  const ya = new Set(r.map(x => x.f)); (CORPUS[l] || []).forEach(([f, t, lv]) => { if (!ya.has(f)) r.push({id: l + "-c" + hashS(f), f, t, tema: NIVELES_C[lv], corpus: 1}); });
  _mazo[l] = {k, r}; return r;
}
const idC = () => { const I = db.idiomas ||= {activo: "en", meta: 10, nuevas: 6, cards: {}, dias: {}}; I.cards ||= {}; I.dias ||= {}; return I; };
const minHoy = (d = hoy()) => Math.round((idC().dias[d]?.seg || 0) / 60);
function rachaIdi() { let n = 0, d = hoy(); const ok = x => (idC().dias[x]?.seg || 0) >= 300 || (idC().dias[x]?.n || 0) >= 10; if (!ok(d)) d = masDias(d, -1); while (ok(d)) { n++; d = masDias(d, -1); } return n; }
function hablar(txt, l = idC().activo) { try { const s = window.speechSynthesis; if (!s) return aviso("Tu navegador no tiene voz"); s.cancel(); const u = new SpeechSynthesisUtterance(txt); u.lang = LENGUAS[l].tts; u.rate = ui.lento ? .7 : .95;
  const v = s.getVoices().filter(v => v.lang.replace("_", "-").startsWith(l)); u.voice = v.find(v => /Google|Samantha|Alice|Federica|Enhanced|Premium/i.test(v.name)) || v[0] || null; s.speak(u); } catch {} }
function armarSesion(extraNuevas = 0) {
  const I = idC(), l = I.activo, M = mazo(l), hoyD = hoy(); cargarCorpus(l);
  const due = M.filter(c => I.cards[c.id] && I.cards[c.id].due <= hoyD).sort((a, b) => I.cards[a.id].due.localeCompare(I.cards[b.id].due)).slice(0, 40);
  const nuevasHoy = Object.values(I.cards).filter(c => c.ini === hoyD && c.l === l).length;
  const temas = ui.idiTema && ui.idiTema !== "Todos" ? [ui.idiTema] : null;
  const libres = M.filter(c => !I.cards[c.id] && (!temas || temas.includes(c.tema)));
  let cupo = extraNuevas || Math.max(0, I.nuevas - nuevasHoy);
  if (!extraNuevas && !cupo && due.length < 8) cupo = 5; // nunca te quedas sin práctica
  const nuevas = libres.slice(0, cupo);
  const cola = [], esNueva = new Set(nuevas.map(c => c.id));
  const TIPOS = ["opcion", "escucha", "completa", "flash", "ordenar", "dictado"];
  const tipoDe = (c, i) => { let t = TIPOS[(i + (I.cards[c.id]?.n || 0)) % TIPOS.length]; const n = c.f.split(/\s+/).length; if (t === "ordenar" && (n < 3 || n > 10)) t = "completa"; if (t === "completa" && n < 3) t = "opcion"; if (t === "dictado" && n > 9) t = "escucha"; return t; };
  const lista = [...due, ...nuevas];
  if (lista.length < 18) { // práctica libre con lo que ya aprendiste
    const vistas = M.filter(c => I.cards[c.id] && !due.includes(c)).sort((a, b) => (I.cards[b.id].fallos || 0) - (I.cards[a.id].fallos || 0) || I.cards[a.id].due.localeCompare(I.cards[b.id].due));
    lista.push(...vistas.slice(0, 18 - lista.length));
  }
  if (lista.length < 15) { const mas = libres.filter(c => !nuevas.includes(c)).slice(0, 15 - lista.length); mas.forEach(c => { esNueva.add(c.id); lista.push(c); }); }
  const orden = [...lista.filter(c => !esNueva.has(c.id))], nv = lista.filter(c => esNueva.has(c.id)), pend = []; let k = 0;
  nv.forEach((c, i) => { cola.push({c, tipo: "nueva"}); pend.push(c); if (pend.length >= 2) cola.push({c: pend.shift(), tipo: tipoDe(c, k++)}); if (orden.length && i % 2) cola.push({c: orden.shift(), tipo: tipoDe(c, k++)}); });
  pend.forEach(c => cola.push({c, tipo: tipoDe(c, k++)})); orden.forEach(c => cola.push({c, tipo: tipoDe(c, k++)}));
  return {l, cola, i: 0, ok: 0, mal: 0, combo: 0, ini: Date.now(), seg0: I.dias[hoyD]?.seg || 0};
}
function calificar(id, q) { // SM-2 simplificado (q 1..5)
  const I = idC(), c = I.cards[id] ||= {n: 0, ef: 2.5, int: 0, due: hoy(), ini: hoy(), l: I.activo, fallos: 0};
  if (q < 3) { c.n = 0; c.int = 1; c.fallos++; } else { c.int = c.n === 0 ? 1 : c.n === 1 ? 3 : Math.round(c.int * c.ef); c.n++; if (q === 5) c.int = Math.round(c.int * 1.3) || 2; }
  c.ef = Math.max(1.3, c.ef + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))); c.due = masDias(hoy(), c.int);
  const d = I.dias[hoy()] ||= {seg: 0, n: 0, xp: 0}; d.n++; if (q >= 3) d.xp += q === 5 ? 12 : 10;
}
function opciones(c, campo, M) { const otras = M.filter(x => x.id !== c.id && x[campo] !== c[campo]); const r = [c]; while (r.length < 4 && otras.length) r.push(otras.splice(Math.floor(Math.random() * otras.length), 1)[0]); return r.sort(() => Math.random() - .5); }
const normal = s => sinTilde(s).replace(/[^a-z0-9' ]/g, "").replace(/\s+/g, " ").trim();
function tarjetaEjercicio(S) {
  const it = S.cola[S.i], M = mazo(S.l); if (!it) return "";
  const {c, tipo} = it, L = LENGUAS[S.l], bAudio = `<button class="btn cl mini" data-act="idi-oir" data-id="${esc(c.f)}">🔊 Escuchar</button>`;
  if (tipo === "nueva") return `<div class="idi-card nueva"><small>✨ Frase nueva · ${esc(c.tema)}</small><h2 class="idi-f">${esc(c.f)}</h2><p class="idi-t">${esc(c.t)}</p>${c.nota ? `<p class="sub">${esc(c.nota)}</p>` : ""}
    <div class="fila-btn">${bAudio}<button class="btn cl mini" data-act="idi-lento">${ui.lento ? "🐢 Lento: sí" : "🐢 Lento"}</button>${puedeOir() ? `<button class="btn cl mini" data-act="idi-hablar">🎤 Dilo tú</button>` : ""}</div><p class="idi-res" id="idi-res"></p>
    <button class="btn am grande" data-act="idi-sig">¡La tengo! →</button></div>`;
  if (tipo === "flash") return `<div class="idi-card"><small>🃏 ¿Cómo se dice en ${L.n.toLowerCase()}?</small><h2 class="idi-t2">${esc(c.t)}</h2>
    ${S.ver ? `<h2 class="idi-f">${esc(c.f)}</h2><div class="fila-btn">${bAudio}${puedeOir() ? `<button class="btn cl mini" data-act="idi-hablar">🎤 Dilo tú</button>` : ""}</div><p class="idi-res" id="idi-res"></p><p class="sub">¿Qué tal te fue?</p><div class="idi-notas">${[[1, "😵 No la sabía"], [3, "😅 Me costó"], [4, "🙂 Bien"], [5, "😎 Fácil"]].map(([q, t]) => `<button class="btn ${q < 3 ? "ro" : q === 5 ? "am" : "cl"}" data-act="idi-q" data-id="${q}">${t}</button>`).join("")}</div>`
      : `<p class="sub">Dila en voz alta o en tu mente y luego revisa.</p><button class="btn grande" data-act="idi-ver">Ver respuesta</button>`}</div>`;
  if (tipo === "opcion") { const ops = S.ops ||= opciones(c, "t", M); return `<div class="idi-card"><small>🎯 ¿Qué significa?</small><h2 class="idi-f">${esc(c.f)}</h2>${bAudio}
    <div class="idi-ops">${ops.map(o => `<button class="idi-op ${S.resp ? (o.id === c.id ? "bien" : o.id === S.resp ? "mal" : "") : ""}" data-act="idi-op" data-id="${o.id}" ${S.resp ? "disabled" : ""}>${esc(o.t)}</button>`).join("")}</div>${S.resp ? `<button class="btn grande" data-act="idi-sig">Siguiente →</button>` : ""}</div>`; }
  if (tipo === "escucha") { const ops = S.ops ||= opciones(c, "f", M); if (!S.resp && !S.sonó) { S.sonó = 1; setTimeout(() => hablar(c.f, S.l), 350); }
    return `<div class="idi-card"><small>👂 Escucha y elige lo que oíste</small><button class="btn ro grande" data-act="idi-oir" data-id="${esc(c.f)}">🔊 Escuchar otra vez</button>
    <div class="idi-ops">${ops.map(o => `<button class="idi-op ${S.resp ? (o.id === c.id ? "bien" : o.id === S.resp ? "mal" : "") : ""}" data-act="idi-op" data-id="${o.id}" ${S.resp ? "disabled" : ""}>${esc(o.f)}</button>`).join("")}</div>${S.resp ? `<p class="sub">${esc(c.t)}</p><button class="btn grande" data-act="idi-sig">Siguiente →</button>` : ""}</div>`; }
  // ordenar
  const pal = S.pal ||= c.f.split(/\s+/).map((w, i) => ({w, i})).sort(() => Math.random() - .5), usadas = S.usadas ||= [];
  const hecho = usadas.length === pal.length, frase = usadas.map(i => pal[i].w).join(" "), bien = hecho && normal(frase) === normal(c.f);
  return `<div class="idi-card"><small>🧩 Ordena la frase</small><h2 class="idi-t2">${esc(c.t)}</h2><div class="idi-armada ${hecho ? (bien ? "bien" : "mal") : ""}">${usadas.map((i, k) => `<button class="pal" data-act="idi-quita" data-id="${k}" ${hecho ? "disabled" : ""}>${esc(pal[i].w)}</button>`).join("") || `<span class="sub">Toca las palabras en orden…</span>`}</div>
    <div class="idi-banco">${pal.map((p, i) => usadas.includes(i) ? `<span class="pal vacia">${esc(p.w)}</span>` : `<button class="pal" data-act="idi-pon" data-id="${i}">${esc(p.w)}</button>`).join("")}</div>
    ${hecho ? `${bien ? `<p class="idi-ok">¡Perfecto! 🎉</p>` : `<p class="idi-mal">Era: <b>${esc(c.f)}</b></p>`}${bAudio}<button class="btn grande" data-act="idi-sig">Siguiente →</button>` : ""}</div>`;
}
const puedeOir = () => !!(window.SpeechRecognition || window.webkitSpeechRecognition);
function escucharVoz(objetivo) { const R = window.SpeechRecognition || window.webkitSpeechRecognition; if (!R) return; const r = new R(), out = document.getElementById("idi-res"); r.lang = LENGUAS[idC().activo].tts; r.interimResults = false;
  if (out) out.textContent = "🎤 Te escucho…"; r.onresult = e => { const t = e.results[0][0].transcript, a = normal(t).split(" "), b = normal(objetivo).split(" "), ok = b.filter(w => a.includes(w)).length / b.length;
    if (out) out.innerHTML = `${ok > .8 ? "🌟 ¡Excelente pronunciación!" : ok > .5 ? "👍 Casi, inténtalo otra vez" : "🔁 Repite despacio"}<br><small>Entendí: «${esc(t)}»</small>`; };
  r.onerror = () => { if (out) out.textContent = "No pude escucharte. Revisa el permiso del micrófono."; }; try { r.start(); } catch {} }
function vSesionIdi() {
  const S = ui.idiS, I = idC(), seg = Math.round((Date.now() - S.ini) / 1000) + S.seg0, meta = I.meta * 60, it = S.cola[S.i];
  const barra = `<div class="idi-barra"><button class="btn cl mini" data-act="idi-salir">✕</button><div class="barra-p"><div style="width:${Math.min(100, seg / meta * 100)}%"></div></div><span class="chip am">⏱ ${Math.floor(seg / 60)}:${String(seg % 60).padStart(2, "0")}</span>${S.combo >= 3 ? `<span class="chip vi">🔥 x${S.combo}</span>` : ""}</div>`;
  if (!it) { const nd = I.dias[hoy()] || {}; return `<section class="t s12 idi-sesion">${barra}<div class="idi-card fin"><div class="idi-big">🎉</div><h2>¡Sesión terminada!</h2><p>${S.ok} bien · ${S.mal} a repasar · ${nd.xp || 0} XP hoy</p><p class="sub">${seg >= meta ? "Cumpliste tus " + I.meta + " minutos de hoy 💛" : "Llevas " + Math.floor(seg / 60) + " de " + I.meta + " minutos. ¿Otra ronda?"}</p><div class="fila-btn" style="justify-content:center"><button class="btn am" data-act="idi-empezar">Otra ronda</button><button class="btn cl" data-act="idi-salir">Volver</button></div></div></section>`; }
  return `<section class="t s12 idi-sesion">${barra}<p class="sub" style="text-align:center">${S.i + 1} de ${S.cola.length}</p>${tarjetaEjercicio(S)}</section>`;
}
function vIdiomas() {
  if (ui.idiS) return vSesionIdi();
  const I = idC(), l = I.activo, L = LENGUAS[l], M = mazo(l), C = I.cards, vistas = M.filter(c => C[c.id]), dom = vistas.filter(c => C[c.id].int >= 21), due = vistas.filter(c => C[c.id].due <= hoy()).length;
  const temas = [...new Set(M.map(c => c.tema))], d7 = Array.from({length: 7}, (_, i) => masDias(hoy(), i - 6)), mh = minHoy(), dia = M[Math.floor(difDias("2026-01-01", hoy())) % M.length];
  return `<nav class="subtabs">${Object.entries(LENGUAS).map(([k, x]) => `<button class="${k === l ? "on" : ""}" data-act="idi-lengua" data-id="${k}">${x.f} ${x.n}</button>`).join("")}</nav>
  <section class="t s8 idi-hero"><h2>${L.f} Tus ${I.meta} minutos de ${L.n.toLowerCase()}</h2><div class="idi-ring">${anillo(Math.min(mh, I.meta), I.meta, "min hoy", PAL.ro)}</div>
    <p>${due ? `Tienes <b>${due}</b> ${due === 1 ? "frase" : "frases"} para repasar y ` : ""}<b>${Math.max(0, I.nuevas - Object.values(C).filter(c => c.ini === hoy() && c.l === l).length)}</b> nuevas esperándote.</p>
    <label class="campo">Tema de las frases nuevas<select data-act="idi-tema">${["Todos", ...temas].map(t => `<option ${t === (ui.idiTema || "Todos") ? "selected" : ""}>${t}</option>`).join("")}</select></label>
    <button class="btn am grande" data-act="idi-empezar">▶ Empezar sesión</button><p class="sub">Mezcla tarjetas, escuchar, elegir y ordenar frases. Las que te cuestan vuelven antes; las que dominas, cada vez más espaciadas.</p></section>
  <section class="t s4 ro"><h2>🔥 Racha</h2><p class="num" style="font-size:2.4rem">${rachaIdi()} ${rachaIdi() === 1 ? "día" : "días"}</p><div class="semana-idi">${d7.map(d => `<span class="${(I.dias[d]?.seg || 0) >= 300 || (I.dias[d]?.n || 0) >= 10 ? "on" : ""}" title="${fCorta(d)}">${fecha(d).toLocaleDateString("es", {weekday: "narrow"})}</span>`).join("")}</div>
    <div class="cifras-mini"><div><b>${vistas.length}</b><small>aprendidas</small></div><div><b>${dom.length}</b><small>dominadas</small></div><div><b>${Object.values(I.dias).reduce((s, x) => s + (x.xp || 0), 0)}</b><small>XP total</small></div></div></section>
  ${dia ? `<section class="t s6 am"><h2>💬 Frase del día</h2><p class="idi-f">${esc(dia.f)}</p><p>${esc(dia.t)}</p><button class="btn cl mini" data-act="idi-oir" data-id="${esc(dia.f)}">🔊 Escuchar</button></section>` : ""}
  <section class="t s6"><h2>⚙️ Mi ritmo</h2><form class="f fg" data-form="idi-conf"><label class="campo">Minutos al día<select name="meta">${[5, 10, 15, 20].map(m => `<option ${m === I.meta ? "selected" : ""}>${m}</option>`).join("")}</select></label><label class="campo">Frases nuevas por día<select name="nuevas">${[3, 5, 6, 8, 10, 15, 20, 30].map(m => `<option ${m === I.nuevas ? "selected" : ""}>${m}</option>`).join("")}</select></label><div class="fila-btn full"><button class="btn">Guardar</button></div></form>
    <p class="sub">Consejo: 10 minutos todos los días rinden más que una hora el fin de semana.</p></section>
  <section class="t s12"><h2>📚 Mis frases por tema ${btnNuevo("frases", "+ Mi frase", "mini")}</h2><p class="sub">Agrega frases que escuches en series, canciones o en Puebla: entran solas a tus repasos.</p>
    <div class="idi-temas">${temas.map(t => { const ls = M.filter(c => c.tema === t), v = ls.filter(c => C[c.id]).length; return `<details><summary><b>${t}</b> <span class="chip">${v}/${ls.length}</span></summary><ul class="lista idi-l">${ls.slice(0, 60).map(c => `<li><button class="ib" data-act="idi-oir" data-id="${esc(c.f)}">🔊</button><span class="txt"><b>${esc(c.f)}</b><br><small>${esc(c.t)}</small></span>${C[c.id] ? `<span class="chip ${C[c.id].int >= 21 ? "vi" : "am"}">${C[c.id].int >= 21 ? "dominada" : "en repaso"}</span>` : ""}${c.propia ? `<button class="chip" data-act="reg-abrir" data-c="frases" data-id="${c.id.slice(2)}">✎</button>` : ""}</li>`).join("")}${ls.length > 60 ? `<li class="vacio">Y ${ls.length - 60} más: búscalas arriba o aparecerán en tus sesiones.</li>` : ""}</ul></details>`; }).join("")}</div></section>`;
}
function tickIdi() { const S = ui.idiS; if (!S) return; const I = idC(), d = I.dias[hoy()] ||= {seg: 0, n: 0, xp: 0}; d.seg = S.seg0 + Math.round((Date.now() - S.ini) / 1000); }
setInterval(() => { if (ui.idiS && actual === "idiomas" && !document.hidden) { tickIdi(); const b = document.querySelector(".idi-barra .chip.am"); if (b) { const s = idC().dias[hoy()].seg; b.textContent = `⏱ ${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; const p = document.querySelector(".idi-barra .barra-p div"); if (p) p.style.width = Math.min(100, s / (idC().meta * 60) * 100) + "%";
  if (s === idC().meta * 60) { aviso(`¡${idC().meta} minutos cumplidos! 🎉`); fiesta(); } } } }, 1000);
function sigIdi(q) { const S = ui.idiS, it = S.cola[S.i]; if (q != null) { calificar(it.c.id, q); if (q >= 3) { S.ok++; S.combo++; } else { S.mal++; S.combo = 0; S.cola.push({c: it.c, tipo: "flash"}); } }
  tickIdi(); S.i++; S.ver = S.ops = S.resp = S.pal = S.usadas = S.sonó = null; guardar(); if (S.i >= S.cola.length) fiesta(60); }
Object.assign(ACT, {
  "idi-lengua": el => { idC().activo = el.dataset.id; ui.idiTema = "Todos"; },
  "idi-empezar": () => { ui.idiS = armarSesion(); if (!ui.idiS.cola.length) { ui.idiS = null; aviso("¡Todo al día! Sube las frases nuevas por día o agrega tus frases."); } },
  "idi-salir": () => { tickIdi(); ui.idiS = null; },
  "idi-oir": el => { hablar(el.dataset.id); return false; },
  "idi-lento": () => { ui.lento = !ui.lento; },
  "idi-hablar": () => { const S = ui.idiS; escucharVoz(S.cola[S.i].c.f); return false; },
  "idi-ver": () => { ui.idiS.ver = 1; hablar(ui.idiS.cola[ui.idiS.i].c.f); },
  "idi-q": el => { sigIdi(+el.dataset.id); },
  "idi-sig": () => { const S = ui.idiS, it = S.cola[S.i];
    if (it.tipo === "nueva") { S.i++; S.ver = S.ops = S.resp = S.pal = S.usadas = S.sonó = null; return; }
    if (it.tipo === "ordenar") { const f = S.usadas.map(i => S.pal[i].w).join(" "); sigIdi(normal(f) === normal(it.c.f) ? 4 : 1); return; }
    sigIdi(S.resp === it.c.id ? 4 : 1); },
  "idi-op": el => { const S = ui.idiS, it = S.cola[S.i]; S.resp = el.dataset.id; if (S.resp === it.c.id) { if (it.tipo === "opcion") hablar(it.c.f); } },
  "idi-pon": el => { const S = ui.idiS; S.usadas.push(+el.dataset.id); if (S.usadas.length === S.pal.length) hablar(S.cola[S.i].c.f); },
  "idi-quita": el => { ui.idiS.usadas.splice(+el.dataset.id, 1); }
});
document.addEventListener("change", e => { if (e.target.matches?.("select[data-act=idi-tema]")) { ui.idiTema = e.target.value; pintar(); } });
Object.assign(FORM, {"idi-conf": d => { const I = idC(); I.meta = +d.meta || 10; I.nuevas = +d.nuevas || 6; aviso("Listo ✓"); }});
VISTAS.idiomas = vIdiomas;
function idiomasInicio() { const I = db.idiomas; if (!I) return ""; const mh = minHoy(), l = LENGUAS[I.activo];
  return `<section class="t s6 idi-ini"><h2>${l.f} ${l.n} hoy <button class="btn cl mini" data-act="ir" data-id="idiomas">${mh >= I.meta ? "Practicar más" : "Practicar"}</button></h2><div class="barra-p"><div style="width:${Math.min(100, mh / I.meta * 100)}%"></div></div><p class="sub">${mh} de ${I.meta} minutos · 🔥 ${rachaIdi()} días</p></section>`; }

// Ejercicios de mate generados y verificados con chess.js (mate único)
const PUZ_LOCAL = {"m1": [["rnbq1bBr/p1p1k1pp/1p1p4/5p1Q/8/8/PPPP1KPP/R1B3NR w - - 2 9", "h5f7"], ["rn2kbnr/1p2ppp1/7p/pp1N4/4pP1P/4P3/PPP2NP1/R1BQK3 w Qkq - 0 11", "d5c7"], ["7r/r2p2bp/1p3n2/p4p2/P2R1N1P/2P1k3/8/4K2R w K - 1 29", "h1h3"], ["1q2kb1r/rP1ppp2/pp4p1/2p5/1P1P3P/P4PQ1/3BP2P/RN2KBNR w KQ - 0 16", "g3b8"], ["5k2/3p4/P2P1N2/2pBK3/4P3/8/6P1/2B5 w - - 3 41", "c1h6"], ["5k1r/5p1p/K4P2/1P2P3/N7/6p1/P6b/3R4 w - - 1 41", "d1d8"], ["8/8/p7/8/4p2k/4P1p1/5p2/7K b - - 1 64", "f2f1q"], ["rnk2bnr/pbp2ppp/8/1P6/5p2/P2P2qP/1PQ1B1P1/1RB2KNR b - - 3 14", "b7g2"], ["5knr/2p3pp/2p1qp2/P6P/P1b5/2Pp2p1/4Q3/2R1KR2 b - - 3 23", "e6e2"], ["8/4n1p1/p7/1kP4p/7P/1PK1P3/3r4/B2r4 b - - 6 38", "e7d5"], ["5k2/p6R/2P1pr1p/4P2P/P4P2/1R6/8/3K4 w - - 9 49", "b3b8"], ["8/6Q1/6p1/2p5/7k/p4K2/8/8 w - - 4 66", "g7h6"], ["7r/8/1p5P/5p2/1P3k1K/3p4/8/1R6 b - - 2 40", "h8h6"], ["r4b2/p1p2k1r/1pP1pn2/6KP/7P/5P2/PP1P4/R1BN3R b - - 1 21", "f8h6"], ["4kr2/p5R1/P7/3p1p1p/1K1P1p1P/3P4/5P2/2R5 w - - 1 52", "c1c8"], ["2k5/5p2/P4P2/P7/8/3P1p2/2p2P2/4K3 b - - 1 46", "c2c1q"], ["r1bq2nr/1ppp1kp1/p1n4p/4p3/PP4P1/2P1P3/1B1PP3/RN1QKBN1 b Q - 0 14", "d8h4"], ["rnb1kbr1/pp1ppp2/7p/3P4/1P2PK2/2Q5/P4P1R/RNBq2N1 w q - 3 17", "c3c8"], ["4Q3/6b1/4p3/8/p4K2/8/1P3k2/7q b - - 1 53", "h1h4"], ["1B1k1b2/4pPp1/4B3/p2p4/6R1/Rp2pP1p/3p4/1N3K2 b - - 1 42", "d2d1q"], ["1n1k4/3p4/rr5p/3P1p2/p6P/P3p3/P3P1N1/4KB2 b - - 0 38", "b6b1"], ["3r4/1b4r1/p2k4/2p2K2/P1P4p/8/1P6/N7 b - - 13 43", "d8f8"], ["rnb1k3/p3Pp2/2p4r/6p1/P1p1P2p/8/P1P1N1PP/1RBQK2R w Kq - 0 17", "d1d8"], ["1r6/pp3k2/6pp/4Kp1n/7P/2Pq4/p7/R1B2R2 b - - 4 31", "b8e8"], ["1nb1k3/r2p3r/p1p4P/P4p1P/p1p5/7P/3PP2b/R1BQKB2 b Q - 1 19", "h2g3"], ["2b4k/1P1p3p/8/1P6/2pp4/5K2/3P4/6R1 w - - 0 53", "b7c8r"], ["2q1kbnr/1Ppppppp/n7/p2P4/8/N5P1/PP2PP1P/R1BQKBNR w KQk - 1 9", "b7c8r"]], "m2": [["1r2qb2/3bpk1p/p3p2p/1pr5/P5P1/P2P4/1K3P2/RN3BNR b - - 2 23", "b5a4"], ["1Q4R1/1b1k4/4pp1p/3p4/r2P3N/2P4p/P3PP1P/3K4 w - - 0 25", "b8b7"], ["1Q4R1/1b1k4/4pp1p/8/r2Pp2N/2P4p/P4P1P/3K4 w - - 0 26", "b8b7"], ["1Q4R1/1b1k4/4pp1p/8/r2Pp3/2P5/P4PpP/3K4 w - - 0 27", "b8b7"], ["3r4/4n1p1/p7/1kP4p/7P/1P2P3/1K6/B2r4 b - - 4 37", "d8d2"], ["r2q1bnr/3p2p1/p3p3/1pPb3p/3PP2k/8/1PPBPKPP/RN3BR1 w - - 0 17", "g2g3"], ["1r1r3k/5P1p/pp2P3/7P/P1P5/N7/P2P4/2B1K1NR w K - 1 28", "c1b2"], ["7Q/8/3n4/rp6/1k2p1p1/p1p3P1/P1PB1K2/8 w - - 0 42", "h8c3"], ["8/1bp2r2/2p3R1/p3kp2/8/NPP5/5PPP/3R3K w - - 5 32", "a3c4"], ["8/1bp2r2/2p3R1/4kp2/p7/NPP5/3R1PPP/7K w - - 0 33", "a3c4"], ["b7/2p2r2/2p3R1/4kp2/P7/N1P5/3R1PPP/7K w - - 1 34", "a3c4"], ["rnb1kb1r/1p2p1pp/2P2p1n/p7/5PPP/4K3/PPP5/RNBq2NR b - - 1 13", "h6g4"], ["N4bnr/p2np1pk/q3p3/2p3PP/6p1/3PP3/pPP3B1/2B2KNR w - - 2 23", "g5g6"], ["3q4/3pn1bp/1P1kpp2/8/5p1P/P1pb1P2/5KPR/2R5 b - - 1 25", "d8b6"], ["rnbn3r/p1pp1k2/p4P2/5p1p/1P6/6P1/RPPKQ2P/2B3NR w - - 3 15", "e2e7"], ["rnbn4/p1pp1k2/p4P1r/5p1p/1P6/4Q1P1/RPPK3P/2B3NR w - - 5 16", "e3e7"], ["2bk2n1/8/1rB1p3/pp6/5P1p/Bp5P/3PPR2/Q3K1N1 w - - 4 30", "a1d4"], ["2bk4/8/1rB1p2n/pp6/5P1p/Bp5P/3PPR2/1Q2K1N1 w - - 6 31", "b1d3"]]};
/* =========================================================
   v21: AJEDREZ — ejercicios, jugar contra la app, aperturas, partidas
   ========================================================= */
let ChessL = null; const cargarChess = async () => ChessL ||= (await import("./lib/chess/chess.js")).Chess;
const azC = () => { const A = db.ajedrez ||= {elo: 1000, hechos: {}, dias: {}, nivel: 2, color: "w", aperturas: {}, usuario: ""}; A.hechos ||= {}; A.dias ||= {}; A.aperturas ||= {}; return A; };
const azDia = (d = hoy()) => azC().dias[d] ||= {ej: 0, ok: 0, ap: 0, pj: 0};
Object.assign(DEF, {partidas: {uno: "partida", tit: "rival", campos: [F("rival", "Rival", "text", {req: 1}), F("fecha", "Fecha", "date", {def: hoy}), F("plataforma", "Dónde", "sel", {o: ["Lichess", "Chess.com", "Presencial", "En la app", "Otro"]}),
  F("color", "Jugué con", "sel", {o: ["Blancas", "Negras"]}), F("resultado", "Resultado", "sel", {o: ["Gané", "Perdí", "Tablas"]}), F("ritmo", "Ritmo", "sel", {o: ["Bala (1–2 min)", "Blitz (3–5 min)", "Rápida (10–15 min)", "Clásica (30+ min)", "Por correspondencia"]}),
  F("rating", "Mi rating después", "num"), F("apertura", "Apertura"), F("aprendi", "¿Qué aprendí? ¿Dónde me equivoqué?", "area", {rows: 3, full: 1}), F("link", "Enlace a la partida", "url", {full: 1})]}});
const GLIFO = {k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟"}, GLIFO_B = {k: "♔", q: "♕", r: "♖", b: "♗", n: "♘", p: "♙"};
function tableroHTML(ch, o = {}) {
  const b = ch.board(), flip = o.orient === "b", sel = o.sel, dest = o.dest || [], last = o.last || [], jaque = ch.inCheck() ? (() => { for (const r of b) for (const x of r) if (x && x.type === "k" && x.color === ch.turn()) return x.square; })() : null;
  let h = ""; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const r = flip ? 7 - i : i, c = flip ? 7 - j : j, x = b[r][c], sq = "abcdefgh"[c] + (8 - r), osc = (r + c) % 2;
    h += `<button class="sq ${osc ? "osc" : "cla"} ${sq === sel ? "sel" : ""} ${last.includes(sq) ? "ult" : ""} ${sq === jaque ? "jaque" : ""} ${o.pista === sq ? "pista" : ""}" data-act="az-sq" data-id="${sq}" aria-label="${sq}">${x ? (x.color === "w" ? `<span class="pz pw"><b>${GLIFO[x.type]}&#xFE0E;</b><em>${GLIFO_B[x.type]}&#xFE0E;</em></span>` : `<span class="pz pb">${GLIFO[x.type]}&#xFE0E;</span>`) : ""}${dest.includes(sq) ? `<i class="${x ? "cap" : "pt"}"></i>` : ""}${j === 0 ? `<small class="cr">${8 - r}</small>` : ""}${i === 7 ? `<small class="cf">${"abcdefgh"[c]}</small>` : ""}</button>`; }
  return `<div class="tablero-az ${o.cls || ""}">${h}</div>`;
}
// ---------- motor sencillo (alfa-beta con tablas de posición) ----------
const VAL = {p: 100, n: 320, b: 330, r: 500, q: 900, k: 0};
const PST = {p: [0,0,0,0,0,0,0,0,50,50,50,50,50,50,50,50,10,10,20,30,30,20,10,10,5,5,10,25,25,10,5,5,0,0,0,20,20,0,0,0,5,-5,-10,0,0,-10,-5,5,5,10,10,-20,-20,10,10,5,0,0,0,0,0,0,0,0],
  n: [-50,-40,-30,-30,-30,-30,-40,-50,-40,-20,0,0,0,0,-20,-40,-30,0,10,15,15,10,0,-30,-30,5,15,20,20,15,5,-30,-30,0,15,20,20,15,0,-30,-30,5,10,15,15,10,5,-30,-40,-20,0,5,5,0,-20,-40,-50,-40,-30,-30,-30,-30,-40,-50],
  b: [-20,-10,-10,-10,-10,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,10,10,5,0,-10,-10,5,5,10,10,5,5,-10,-10,0,10,10,10,10,0,-10,-10,10,10,10,10,10,10,-10,-10,5,0,0,0,0,5,-10,-20,-10,-10,-10,-10,-10,-10,-20],
  r: [0,0,0,0,0,0,0,0,5,10,10,10,10,10,10,5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,0,0,0,5,5,0,0,0],
  q: [-20,-10,-10,-5,-5,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,5,5,5,0,-10,-5,0,5,5,5,5,0,-5,0,0,5,5,5,5,0,-5,-10,5,5,5,5,5,0,-10,-10,0,5,0,0,0,0,-10,-20,-10,-10,-5,-5,-10,-10,-20],
  k: [-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-20,-30,-30,-40,-40,-30,-30,-20,-10,-20,-20,-20,-20,-20,-20,-10,20,20,0,0,0,0,20,20,20,30,10,0,0,10,30,20]};
function evaluar(ch) { let s = 0; const b = ch.board(); for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { const x = b[r][c]; if (!x) continue; const i = x.color === "w" ? r * 8 + c : (7 - r) * 8 + c; s += (x.color === "w" ? 1 : -1) * (VAL[x.type] + PST[x.type][i]); } return ch.turn() === "w" ? s : -s; }
const ordenar = ms => ms.sort((a, b) => ((b.captured ? VAL[b.captured] * 10 - VAL[b.piece] : 0) + (b.promotion ? 800 : 0)) - ((a.captured ? VAL[a.captured] * 10 - VAL[a.piece] : 0) + (a.promotion ? 800 : 0)));
function quies(ch, a, b, d, T) { const e = evaluar(ch); if (e >= b) return b; if (e > a) a = e; if (d <= 0 || Date.now() > T) return a;
  for (const m of ordenar(ch.moves({verbose: true}).filter(m => m.captured))) { ch.move(m); const v = -quies(ch, -b, -a, d - 1, T); ch.undo(); if (v >= b) return b; if (v > a) a = v; } return a; }
function negamax(ch, d, a, b, T, ply) { const ms = ch.moves({verbose: true}); if (!ms.length) return ch.inCheck() ? -100000 + ply : 0; if (ch.isDraw()) return 0; if (d === 0) return quies(ch, a, b, 3, T);
  for (const m of ordenar(ms)) { ch.move(m); const v = -negamax(ch, d - 1, -b, -a, T, ply + 1); ch.undo(); if (v >= b) return b; if (v > a) a = v; if (Date.now() > T) break; } return a; }
function mejorJugada(ch, nivel) {
  const ms = ch.moves({verbose: true}); if (!ms.length) return null;
  if (nivel <= 1) { const mate = ms.find(m => m.san.includes("#")); if (mate) return mate; if (Math.random() < .5) return ms[Math.floor(Math.random() * ms.length)]; }
  const prof = {1: 1, 2: 1, 3: 2, 4: 3}[nivel] || 2, T = Date.now() + (nivel >= 4 ? 2500 : 1200), ruido = {1: 120, 2: 45, 3: 12, 4: 0}[nivel] || 0;
  let mejor = ms[0], mv = -1e9;
  for (let d = 1; d <= prof; d++) { let bm = null, bv = -1e9; for (const m of ordenar([...ms])) { ch.move(m); const v = -negamax(ch, d - 1, -1e9, 1e9, T, 1) + (ruido ? (Math.random() - .5) * ruido : 0); ch.undo(); if (v > bv) { bv = v; bm = m; } if (Date.now() > T && d > 1) break; } if (Date.now() > T && d > 1) break; mejor = bm; mv = bv; }
  return mejor;
}
// ---------- ejercicios ----------
const TEMAS_AZ = {mateIn1: "Mate en 1", mateIn2: "Mate en 2", mateIn3: "Mate en 3", mate: "Mate", fork: "Horquilla", pin: "Clavada", skewer: "Ensartada", discoveredAttack: "Ataque descubierto", doubleCheck: "Jaque doble", hangingPiece: "Pieza colgada", sacrifice: "Sacrificio", endgame: "Final", middlegame: "Medio juego", opening: "Apertura",
  short: "Corto", long: "Largo", crushing: "Gana mucho", advantage: "Ventaja", backRankMate: "Mate del pasillo", deflection: "Desviación", attraction: "Atracción", trappedPiece: "Pieza atrapada", promotion: "Coronación", kingsideAttack: "Ataque al rey", defensiveMove: "Defensa", quietMove: "Jugada tranquila", zugzwang: "Zugzwang", intermezzo: "Jugada intermedia", oneMove: "Una jugada", master: "Partida de maestro", rookEndgame: "Final de torres", pawnEndgame: "Final de peones", equality: "Igualar", exposedKing: "Rey expuesto", smotheredMate: "Mate de la coz", hookMate: "Mate del gancho", clearance: "Despeje", interference: "Interferencia", xRayAttack: "Rayos X", capturingDefender: "Eliminar al defensor", queensideAttack: "Ataque en el flanco de dama", veryLong: "Muy largo", superGM: "Partida de súper GM", castling: "Enroque", enPassant: "Al paso", underPromotion: "Subpromoción", knightEndgame: "Final de caballos", bishopEndgame: "Final de alfiles", queenEndgame: "Final de damas"};
const cacheAz = () => { try { return JSON.parse(localStorage.getItem("hub:azp") || "[]"); } catch { return []; } };
async function traerPuzzles(n = 6) { const out = cacheAz(); if (!navigator.onLine || out.length >= 12) return;
  for (let i = 0; i < n; i++) { try { const r = await fetch("https://lichess.org/api/puzzle/next?difficulty=" + (azC().dif || "normal"), {headers: {Accept: "application/json"}}); if (!r.ok) break; const j = await r.json(); if (!out.some(p => p.id === j.puzzle.id) && !azC().hechos["li-" + j.puzzle.id])
    out.push({id: "li-" + j.puzzle.id, pgn: j.game.pgn, ply: j.puzzle.initialPly, sol: j.puzzle.solution, temas: j.puzzle.themes, rating: j.puzzle.rating, url: "https://lichess.org/training/" + j.puzzle.id}); } catch { break; } }
  localStorage.setItem("hub:azp", JSON.stringify(out.slice(-40))); }
function siguientePuzzle() { const A = azC(), c = cacheAz().filter(p => !A.hechos[p.id]); if (c.length) return c[0];
  const pref = A.elo < 1050 ? ["m1", "m2"] : ["m2", "m1"]; for (const k of pref) { const i = PUZ_LOCAL[k].findIndex((_, j) => !A.hechos[`${k}-${j}`]); if (i >= 0) return {id: `${k}-${i}`, fen: PUZ_LOCAL[k][i][0], sol: [PUZ_LOCAL[k][i][1]], m2: k === "m2", temas: [k === "m1" ? "mateIn1" : "mateIn2"], rating: k === "m1" ? 800 : 1250}; }
  const k = Math.random() < .5 ? "m1" : "m2", i = Math.floor(Math.random() * PUZ_LOCAL[k].length); return {id: `${k}-${i}`, fen: PUZ_LOCAL[k][i][0], sol: [PUZ_LOCAL[k][i][1]], m2: k === "m2", temas: [k === "m1" ? "mateIn1" : "mateIn2"], rating: k === "m1" ? 800 : 1250, repaso: 1}; }
async function iniciarPuzzle() { const Ch = await cargarChess(), p = siguientePuzzle(), ch = new Ch(); let ok = true;
  if (p.fen) ch.load(p.fen); else { try { ch.loadPgn(p.pgn); } catch { ok = false; } const leg = () => ch.moves({verbose: true}).some(m => m.from + m.to + (m.promotion || "") === p.sol[0]); let k = 0; while (ok && !leg() && k++ < 3) ch.undo(); if (!leg()) ok = false; }
  if (!ok) { const c = cacheAz().filter(x => x.id !== p.id); localStorage.setItem("hub:azp", JSON.stringify(c)); return iniciarPuzzle(); }
  ui.az = {modo: "puzzle", p, ch, paso: 0, orient: ch.turn(), estado: "jugando", fallos: 0, last: []}; pintarAz(); }
function terminarPuzzle(bien) { const Z = ui.az, A = azC(), d = azDia(); if (Z.estado !== "jugando") return; Z.estado = bien ? "bien" : "mal";
  if (!Z.p.repaso) { A.hechos[Z.p.id] = bien ? 1 : 2; const E = 1 / (1 + 10 ** ((Z.p.rating - A.elo) / 400)); A.elo = Math.round(A.elo + 24 * ((bien ? 1 : 0) - E)); }
  d.ej++; if (bien) { d.ok++; fiesta(50); } guardar(); traerPuzzles(3); }
async function jugadaPuzzle(m) { const Z = ui.az, ch = Z.ch, u = m.from + m.to + (m.promotion || ""), esperado = Z.p.sol[Z.paso];
  const correcta = u === esperado || (ch.move(m) && (ch.isCheckmate() ? (ch.undo(), true) : (ch.undo(), false)));
  if (!correcta) { Z.fallos++; Z.msg = "❌ No es esa. Inténtalo otra vez."; if (Z.fallos >= 3) { terminarPuzzle(false); Z.msg = "Te muestro la solución 👇"; } return; }
  ch.move(m); Z.last = [m.from, m.to]; Z.paso++; Z.msg = "✓ ¡Bien!";
  if (ch.isCheckmate() || Z.paso >= Z.p.sol.length && !Z.p.m2) { terminarPuzzle(Z.fallos === 0); Z.msg = ch.isCheckmate() ? "♚ ¡Jaque mate! 🎉" : "🎉 ¡Resuelto!"; return; }
  // respuesta del rival
  setTimeout(() => { if (ui.az !== Z) return; let r = Z.p.sol[Z.paso]; let mv = r ? ch.moves({verbose: true}).find(x => x.from + x.to + (x.promotion || "") === r) : null; if (!mv) mv = mejorJugada(ch, 3);
    if (mv) { ch.move(mv); Z.last = [mv.from, mv.to]; Z.paso++; Z.msg = "Tu turno: sigue la combinación"; } pintarAz(); }, 450); }
// ---------- aperturas ----------
const APERTURAS = [
  ["italiana", "Italiana", "w", "e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 exd4 cxd4 Bb4+", "El alfil apunta a f7, el punto débil de las negras. Con c3 y d4 ganas el centro."],
  ["espanola", "Española (Ruy López)", "w", "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6", "Presionas al caballo que defiende e5. Una de las aperturas más jugadas de la historia."],
  ["gambitodama", "Gambito de Dama", "w", "d4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3 h6", "Ofreces el peón de c4 para quitarle el centro a las negras. Sólida y clásica."],
  ["londres", "Sistema Londres", "w", "d4 d5 Bf4 Nf6 e3 e6 Nf3 c5 c3 Nc6 Nbd2 Bd6", "Una estructura fácil de recordar: d4, Af4, e3, c3. Funciona contra casi todo."],
  ["siciliana", "Siciliana Najdorf", "b", "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6", "La defensa más combativa contra 1.e4: desequilibras la partida desde el inicio."],
  ["carokann", "Caro-Kann", "b", "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 h4 h6", "Muy sólida: sacas el alfil de casillas blancas antes de cerrar con e6."],
  ["francesa", "Francesa", "b", "e4 e6 d4 d5 Nc3 Nf6 Bg5 Be7 e5 Nfd7 Bxe7 Qxe7", "Atacas el centro con d5 desde una posición firme. Paciencia y contraataque."],
  ["escandinava", "Escandinava", "b", "e4 d5 exd5 Qxd5 Nc3 Qa5 d4 Nf6 Nf3 c6", "Respondes a e4 con d5 de inmediato. Fácil de aprender y directa."],
  ["indiarey", "India de Rey", "b", "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5", "Dejas que las blancas ocupen el centro y luego lo atacas. Ideal si te gusta atacar al rey."],
  ["eslava", "Eslava", "b", "d4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5", "Defiendes d5 con c6 manteniendo libre tu alfil. Muy segura contra 1.d4."]];
async function iniciarApertura(id) { const Ch = await cargarChess(), ap = APERTURAS.find(a => a[0] === id), ch = new Ch(); ui.az = {modo: "apertura", ap, ch, i: 0, orient: ap[2], last: [], fallos: 0, estado: "jugando", msg: ""}; if (ap[2] === "b") setTimeout(autoApertura, 400); pintarAz(); }
function autoApertura() { const Z = ui.az; if (Z?.modo !== "apertura") return; const ms = Z.ap[3].split(" "); if (Z.i >= ms.length) return finApertura(); if ((Z.i % 2 === 0 ? "w" : "b") === Z.ap[2]) return;
  const m = Z.ch.move(ms[Z.i]); Z.last = [m.from, m.to]; Z.i++; if (Z.i >= ms.length) finApertura(); pintarAz(); }
function finApertura() { const Z = ui.az, A = azC(), r = A.aperturas[Z.ap[0]] ||= {veces: 0, fallos: 0}; if (Z.estado !== "jugando") return; Z.estado = "bien"; r.veces++; r.fallos += Z.fallos; r.ult = hoy(); azDia().ap++; Z.msg = `🎉 ¡Línea completa${Z.fallos ? "" : " sin errores"}! Ya la hiciste ${r.veces} ${r.veces === 1 ? "vez" : "veces"}.`; guardar(); fiesta(40); }
// ---------- jugar ----------
async function nuevaPartida(color, nivel) { const Ch = await cargarChess(), ch = new Ch(), A = azC(); A.color = color === "r" ? (Math.random() < .5 ? "w" : "b") : color; A.nivel = nivel; ui.az = {modo: "jugar", ch, orient: A.color, last: [], estado: "jugando", msg: ""}; A.partida = {pgn: "", color: A.color, nivel}; guardar(); if (A.color === "b") setTimeout(turnoIA, 300); pintarAz(); }
async function reanudar() { const A = azC(); if (!A.partida) return false; const Ch = await cargarChess(), ch = new Ch(); try { if (A.partida.pgn) ch.loadPgn(A.partida.pgn); } catch { return false; } ui.az = {modo: "jugar", ch, orient: A.partida.color, last: [], estado: ch.isGameOver() ? "fin" : "jugando", msg: ""}; return true; }
function turnoIA() { const Z = ui.az; if (Z?.modo !== "jugar" || Z.estado !== "jugando" || Z.ch.turn() === Z.orient) return; Z.piensa = 1; pintarAz();
  setTimeout(() => { const m = mejorJugada(Z.ch, azC().partida?.nivel || azC().nivel); Z.piensa = 0; if (m) { Z.ch.move(m); Z.last = [m.from, m.to]; } guardarPartida(); revisarFin(); pintarAz(); }, 60); }
function guardarPartida() { const A = azC(), Z = ui.az; if (A.partida && Z?.modo === "jugar") { A.partida.pgn = Z.ch.pgn(); guardar(); } }
function revisarFin() { const Z = ui.az, ch = Z.ch; if (!ch.isGameOver() || Z.estado !== "jugando") return; Z.estado = "fin"; const yo = Z.orient;
  const res = ch.isCheckmate() ? (ch.turn() === yo ? "Perdí" : "Gané") : "Tablas"; Z.msg = res === "Gané" ? "🏆 ¡Ganaste! Jaque mate." : res === "Perdí" ? "♚ Jaque mate. ¡La próxima es tuya!" : "🤝 Tablas.";
  const N = {1: "Principiante", 2: "Fácil", 3: "Medio", 4: "Difícil"}; col("partidas").push({id: uid(), creado: hoy(), rival: `La app (${N[azC().partida?.nivel || 2]})`, fecha: hoy(), plataforma: "En la app", color: yo === "w" ? "Blancas" : "Negras", resultado: res, ritmo: "", rating: "", apertura: "", aprendi: "", link: ""});
  azDia().pj++; azC().partida = null; if (res === "Gané") fiesta(); guardar(); }
// ---------- clics en el tablero ----------
async function clicCasilla(sq) { const Z = ui.az; if (!Z || Z.estado !== "jugando" || Z.piensa) return; const ch = Z.ch; if (ch.turn() !== Z.orient) return;
  const ms = ch.moves({verbose: true}); if (Z.sel) { const m = ms.find(x => x.from === Z.sel && x.to === sq && (!x.promotion || x.promotion === "q")); if (m) { Z.sel = null; Z.pista = null; await hacer(m); return; } }
  const p = ch.get(sq); Z.sel = p && p.color === ch.turn() && Z.sel !== sq ? sq : null; pintarAz(); }
async function hacer(m) { const Z = ui.az;
  if (Z.modo === "puzzle") await jugadaPuzzle(m);
  else if (Z.modo === "apertura") { const ms = Z.ap[3].split(" "), esp = ms[Z.i]; const t = new (await cargarChess())(Z.ch.fen()); const mm = t.move(esp);
    if (m.from === mm.from && m.to === mm.to) { Z.ch.move(m); Z.last = [m.from, m.to]; Z.i++; Z.msg = "✓"; if (Z.i >= ms.length) finApertura(); else setTimeout(autoApertura, 450); }
    else { Z.fallos++; Z.msg = `Esa no es la jugada de la ${Z.ap[1]}. ${Z.fallos >= 2 ? "Mira la pista 👀" : "Prueba otra."}`; if (Z.fallos >= 2) Z.pista = mm.from; } }
  else { Z.ch.move(m); Z.last = [m.from, m.to]; Z.msg = ""; guardarPartida(); revisarFin(); if (Z.estado === "jugando") setTimeout(turnoIA, 250); }
  pintarAz(); }
// ---------- vistas ----------
function zonaTablero() { const Z = ui.az, ch = Z.ch, dest = Z.sel ? ch.moves({verbose: true}).filter(m => m.from === Z.sel).map(m => m.to) : [];
  const turno = ch.turn() === "w" ? "blancas" : "negras";
  let cab = "", pie = "";
  if (Z.modo === "puzzle") { const P = Z.p; cab = `<h2>🧩 Ejercicio ${P.rating ? `<span class="chip">${P.rating}</span>` : ""}</h2><div class="chips">${(P.temas || []).filter(t => TEMAS_AZ[t]).slice(0, 4).map(t => `<span class="chip mini-c">${TEMAS_AZ[t]}</span>`).join("")}</div><p class="az-turno">Juegan las <b>${Z.orient === "w" ? "blancas" : "negras"}</b>${P.m2 ? ": mate en 2" : (P.temas || []).includes("mateIn1") ? ": mate en 1" : ": encuentra la mejor jugada"}</p>`;
    pie = Z.estado === "jugando" ? `<div class="fila-btn"><button class="btn cl mini" data-act="az-pista">💡 Pista</button><button class="btn cl mini" data-act="az-rendir-p">Ver solución</button></div>` : `<div class="fila-btn"><button class="btn am" data-act="az-puzzle">Siguiente ejercicio →</button>${P.url ? `<a class="btn cl mini" href="${P.url}" target="_blank" rel="noopener">Ver en Lichess ↗</a>` : ""}</div>`; }
  else if (Z.modo === "apertura") { cab = `<h2>📖 ${Z.ap[1]}</h2><p class="sub">${Z.ap[4]}</p><p class="az-turno">Juegas con <b>${Z.ap[2] === "w" ? "blancas" : "negras"}</b> · jugada ${Math.min(Z.i + 1, Z.ap[3].split(" ").length)} de ${Z.ap[3].split(" ").length}</p>`;
    pie = `<p class="az-linea">${Z.ap[3].split(" ").map((m, i) => `${i % 2 === 0 ? `<b>${i / 2 + 1}.</b> ` : ""}<span class="${i < Z.i ? "ya" : "falta"}">${i < Z.i || Z.estado !== "jugando" ? m : "…"}</span>`).join(" ")}</p><div class="fila-btn">${Z.estado === "jugando" ? `<button class="btn cl mini" data-act="az-pista-ap">💡 Pista</button>` : ""}<button class="btn am mini" data-act="az-ap" data-id="${Z.ap[0]}">↺ Repetir</button><button class="btn cl mini" data-act="az-salir">Otras aperturas</button></div>`; }
  else { const N = {1: "Principiante", 2: "Fácil", 3: "Medio", 4: "Difícil"}; cab = `<h2>♟ Partida contra la app <span class="chip">${N[azC().partida?.nivel || azC().nivel]}</span></h2><p class="az-turno">${Z.estado !== "jugando" ? "" : Z.piensa ? "🤔 La app está pensando…" : ch.turn() === Z.orient ? `Te toca (${turno})${ch.inCheck() ? " · ¡Jaque!" : ""}` : "Turno de la app"}</p>`;
    const h = ch.history(); pie = `<div class="az-hist">${h.map((m, i) => `${i % 2 === 0 ? `<b>${i / 2 + 1}.</b>` : ""}${m}`).join(" ") || "<span class='sub'>Aún no hay jugadas</span>"}</div><div class="fila-btn">${Z.estado === "jugando" ? `<button class="btn cl mini" data-act="az-deshacer">↶ Deshacer</button><button class="btn cl mini" data-act="az-pista-j">💡 Pista</button><button class="btn cl mini" data-act="az-rendirse">🏳 Rendirme</button>` : `<button class="btn am" data-act="az-jugar-menu">Nueva partida</button>`}</div>`; }
  return `<section class="t s12 az-zona"><button class="btn cl mini az-volver" data-act="az-salir">← Volver</button><div class="az-grid"><div>${tableroHTML(ch, {orient: Z.orient, sel: Z.sel, dest, last: Z.last, pista: Z.pista, cls: Z.estado === "bien" ? "ok" : Z.estado === "mal" ? "mal" : ""})}</div><div class="az-info">${cab}${Z.msg ? `<p class="az-msg">${Z.msg}</p>` : ""}${pie}</div></div></section>`; }
function vAjedrez() {
  if (ui.az && ui.az.modo !== "menu") return zonaTablero();
  const A = azC(), S = ["Hoy", "Ejercicios", "Jugar", "Aperturas", "Aprende", "Mis partidas"], s = S.includes(ui.azSub) ? ui.azSub : S[0], d = azDia(), P = col("partidas");
  const nav = `<nav class="subtabs">${S.map(x => `<button class="${x === s ? "on" : ""}" data-act="az-sub" data-id="${x}">${x}</button>`).join("")}</nav>`;
  const racha = (() => { let n = 0, x = hoy(); const ok = k => { const v = A.dias[k]; return v && (v.ej >= 3 || v.ap || v.pj); }; if (!ok(x)) x = masDias(x, -1); while (ok(x)) { n++; x = masDias(x, -1); } return n; })();
  let c = "";
  if (s === "Hoy") c = `<section class="t s8 az-hoy"><h2>♟ Tu entrenamiento de hoy</h2><ul class="lista az-plan">
      <li class="${d.ej >= 5 ? "hecha" : ""}"><span class="txt"><b>🧩 5 ejercicios tácticos</b><br><small>${d.ej} de 5 · ${d.ok} resueltos a la primera</small></span><button class="btn am mini" data-act="az-puzzle">Resolver</button></li>
      <li class="${d.ap ? "hecha" : ""}"><span class="txt"><b>📖 Repasar una apertura</b><br><small>${d.ap ? "Hecho ✓" : "La que más te falta: " + (APERTURAS.slice().sort((a, b) => (A.aperturas[a[0]]?.veces || 0) - (A.aperturas[b[0]]?.veces || 0))[0][1])}</small></span><button class="btn cl mini" data-act="az-ap" data-id="${APERTURAS.slice().sort((a, b) => (A.aperturas[a[0]]?.veces || 0) - (A.aperturas[b[0]]?.veces || 0))[0][0]}">Practicar</button></li>
      <li class="${d.pj ? "hecha" : ""}"><span class="txt"><b>♟ Una partida</b><br><small>Contra la app o en Lichess/Chess.com (regístrala en «Mis partidas»)</small></span><button class="btn cl mini" data-act="az-jugar-menu">Jugar</button></li></ul></section>
    <section class="t s4 ro"><h2>🔥 Racha</h2><p class="num" style="font-size:2.4rem">${racha} ${racha === 1 ? "día" : "días"}</p><div class="cifras-mini"><div><b>${A.elo}</b><small>rating de ejercicios</small></div><div><b>${Object.values(A.hechos).filter(v => v === 1).length}</b><small>resueltos</small></div><div><b>${P.filter(p => p.resultado === "Gané").length}</b><small>victorias</small></div></div></section>`;
  else if (s === "Ejercicios") c = `<section class="t s6"><h2>🧩 Ejercicios tácticos</h2><p>Tu rating de ejercicios: <b>${A.elo}</b></p><label class="campo">Dificultad (ejercicios de Lichess)<select data-act="az-dif">${[["easiest", "Muy fácil"], ["easier", "Fácil"], ["normal", "Normal"], ["harder", "Difícil"], ["hardest", "Muy difícil"]].map(([k, t]) => `<option value="${k}" ${k === (A.dif || "normal") ? "selected" : ""}>${t}</option>`).join("")}</select></label><button class="btn am grande" data-act="az-puzzle">▶ Empezar</button>
      <p class="sub">Con internet, los ejercicios vienen de la base gratuita de Lichess (partidas reales) y se guardan para usarlos sin conexión. Sin internet tienes ${PUZ_LOCAL.m1.length + PUZ_LOCAL.m2.length} ejercicios de mate incluidos en la app.</p></section>
    <section class="t s6 am"><h2>📈 Tu progreso</h2><div class="cifras-mini"><div><b>${Object.keys(A.hechos).length}</b><small>intentados</small></div><div><b>${pct(Object.values(A.hechos).filter(v => v === 1).length, Object.keys(A.hechos).length)}%</b><small>acierto</small></div><div><b>${cacheAz().filter(p => !A.hechos[p.id]).length}</b><small>guardados sin conexión</small></div></div></section>`;
  else if (s === "Jugar") c = `<section class="t s6"><h2>♟ Jugar contra la app</h2>${A.partida ? `<p>Tienes una partida a medias.</p><button class="btn am" data-act="az-reanudar">Continuar partida</button>` : ""}<form class="f fg" data-form="az-nueva"><label class="campo">Juego con<select name="color"><option value="w">Blancas</option><option value="b">Negras</option><option value="r">Al azar</option></select></label><label class="campo">Nivel<select name="nivel">${[[1, "Principiante"], [2, "Fácil"], [3, "Medio"], [4, "Difícil"]].map(([v, t]) => `<option value="${v}" ${v === A.nivel ? "selected" : ""}>${t}</option>`).join("")}</select></label><div class="fila-btn full"><button class="btn am">Nueva partida</button></div></form>
      <p class="sub">La app juega en tu dispositivo, sin internet. Para rivales humanos: Lichess es gratis y sin anuncios.</p><div class="fila-btn"><a class="btn cl mini" href="https://lichess.org" target="_blank" rel="noopener">Lichess ↗</a><a class="btn cl mini" href="https://www.chess.com" target="_blank" rel="noopener">Chess.com ↗</a></div></section>
    <section class="t s6 am"><h2>Contra la app</h2>${(() => { const ap = P.filter(p => p.plataforma === "En la app"); return `<div class="cifras-mini"><div><b>${ap.filter(p => p.resultado === "Gané").length}</b><small>ganadas</small></div><div><b>${ap.filter(p => p.resultado === "Tablas").length}</b><small>tablas</small></div><div><b>${ap.filter(p => p.resultado === "Perdí").length}</b><small>perdidas</small></div></div><p class="sub">Cuando le ganes varias veces seguidas, sube de nivel 💪</p>`; })()}</section>`;
  else if (s === "Aperturas") c = `<section class="t s12"><h2>📖 Aperturas para practicar</h2><p class="sub">La app juega las jugadas del rival y tú las tuyas. Repite cada una hasta hacerla sin errores varias veces.</p><div class="az-aps">${APERTURAS.map(([id, n, col_, m, idea]) => { const r = A.aperturas[id]; return `<button class="az-ap" data-act="az-ap" data-id="${id}"><b>${n}</b><small>${col_ === "w" ? "⚪ Con blancas" : "⚫ Con negras"} · ${m.split(" ").slice(0, 4).join(" ")}…</small><span class="sub">${idea}</span>${r ? `<span class="chip ${r.veces >= 5 ? "vi" : "am"}">${r.veces >= 5 ? "Dominada" : r.veces + " " + (r.veces === 1 ? "vez" : "veces")}</span>` : ""}</button>`; }).join("")}</div></section>`;
  else if (s === "Aprende") c = `<section class="t s12 az-aprende"><h2>📚 Aprende y mejora</h2>${LECC_AZ.map(([t, x]) => `<details><summary><b>${t}</b></summary><div>${x}</div></details>`).join("")}</section>`;
  else { const conR = P.filter(p => +p.rating).sort((a, b) => (a.fecha || "").localeCompare(b.fecha || ""));
    c = `<section class="t s8"><h2>🗂 Mis partidas ${btnNuevo("partidas", "+ Partida", "mini")}</h2><ul class="lista">${[...P].sort((a, b) => (b.fecha || "").localeCompare(a.fecha || "")).slice(0, 40).map(p => `<li><span class="chip ${p.resultado === "Gané" ? "am" : p.resultado === "Perdí" ? "" : "vi"}">${p.resultado === "Gané" ? "🏆" : p.resultado === "Perdí" ? "✗" : "½"} ${fCorta(p.fecha || p.creado)}</span><button class="txt enlace-b" data-act="reg-abrir" data-c="partidas" data-id="${p.id}"><b>${esc(p.rival)}</b><br><small>${esc(p.plataforma || "")}${p.color ? " · " + p.color : ""}${p.apertura ? " · " + esc(p.apertura) : ""}${p.rating ? " · " + p.rating : ""}</small></button></li>`).join("") || `<li class="vacio">Registra tus partidas de Lichess, Chess.com o en persona, y anota qué aprendiste.</li>`}</ul></section>
    <section class="t s4 am"><h2>Lichess</h2><form class="f" data-form="az-user"><input name="u" placeholder="Tu usuario de Lichess" value="${esc(A.usuario || "")}"><button class="btn mini">Guardar</button></form><div id="az-lichess" class="sub">${A.usuario ? "Cargando tus ratings…" : "Pon tu usuario para ver tus ratings aquí."}</div></section>
    ${conR.length > 1 ? `<section class="t s12"><h2>📈 Mi rating</h2><div class="fig" style="min-height:220px"><canvas id="ch-az"></canvas></div></section>` : ""}`; }
  return nav + c;
}
const LECC_AZ = [
  ["♟ Cómo se mueve cada pieza", "<p><b>Peón:</b> avanza 1 (o 2 desde su casilla inicial) y captura en diagonal. <b>Caballo:</b> en «L», puede saltar. <b>Alfil:</b> diagonales. <b>Torre:</b> filas y columnas. <b>Dama:</b> como torre + alfil. <b>Rey:</b> una casilla en cualquier dirección.</p><p><b>Especiales:</b> enroque (rey 2 casillas hacia la torre, si no se han movido y no hay jaque en el camino), captura al paso y coronación (el peón que llega al final se convierte en otra pieza).</p>"],
  ["🏁 Principios de apertura", "<ol><li>Controla el centro (e4, d4, e5, d5).</li><li>Desarrolla caballos y alfiles antes de mover la dama.</li><li>Enroca pronto para proteger al rey.</li><li>No muevas la misma pieza dos veces sin motivo.</li><li>Conecta las torres.</li></ol>"],
  ["⚔️ Temas tácticos", "<p><b>Horquilla:</b> una pieza ataca dos a la vez (el caballo es experto). <b>Clavada:</b> una pieza no puede moverse sin dejar expuesta otra más valiosa. <b>Ensartada (rayos X):</b> como la clavada pero al revés: atacas la valiosa y al moverse cae la de atrás. <b>Ataque descubierto:</b> mueves una pieza y se revela el ataque de otra. <b>Mate del pasillo:</b> el rey queda encerrado por sus propios peones en la última fila.</p>"],
  ["🧠 Antes de cada jugada", "<p>Hazte 3 preguntas: ¿qué amenaza mi rival con su última jugada? ¿Tengo jaques, capturas o amenazas? ¿Mi jugada deja alguna pieza sin defensa? Este hábito solo ya te hace ganar muchas partidas.</p>"],
  ["👑 Finales básicos", "<p>Aprende a dar mate con <b>dama y rey</b> (empuja al rey rival al borde), con <b>torre y rey</b> (la técnica de la «caja»), y la regla del cuadrado en finales de peones. En el final, el rey se vuelve una pieza de ataque: ¡úsalo!</p>"],
  ["📅 Plan para mejorar (15 min al día)", "<ul><li>5 ejercicios tácticos todos los días (la táctica decide la mayoría de partidas).</li><li>1 apertura repasada, siempre las mismas 1–2 con blancas y 1–2 con negras.</li><li>1 partida de ritmo rápido (10 min) y después revisa dónde te equivocaste.</li><li>Anota en «Mis partidas» lo que aprendiste.</li></ul>"],
  ["🌐 Recursos gratis", "<p><a href='https://lichess.org/learn' target='_blank' rel='noopener'>Lichess · Aprende</a> (desde cero), <a href='https://lichess.org/practice' target='_blank' rel='noopener'>Lichess · Práctica</a> (finales y técnicas), <a href='https://lichess.org/training' target='_blank' rel='noopener'>Lichess · Ejercicios</a> y <a href='https://lichess.org/study' target='_blank' rel='noopener'>Estudios</a>.</p>"]];
async function cargarLichessUser() { const el = document.getElementById("az-lichess"), u = azC().usuario; if (!el || !u) return;
  try { const r = await fetch("https://lichess.org/api/user/" + encodeURIComponent(u)); if (!r.ok) throw 0; const j = await r.json(), p = j.perfs || {};
    el.innerHTML = `<div class="cifras-mini">${[["blitz", "Blitz"], ["rapid", "Rápida"], ["classical", "Clásica"], ["puzzle", "Ejercicios"]].filter(([k]) => p[k]).map(([k, t]) => `<div><b>${p[k].rating}</b><small>${t}</small></div>`).join("")}</div><a href="https://lichess.org/@/${encodeURIComponent(u)}" target="_blank" rel="noopener">Ver perfil ↗</a>`; } catch { el.textContent = "No pude cargar tus datos de Lichess (revisa el usuario o la conexión)."; } }
MONTAR.ajedrez = () => { if (!ui.az && ui.azSub === "Mis partidas") { cargarLichessUser(); const c = col("partidas").filter(p => +p.rating).sort((a, b) => (a.fecha || "").localeCompare(b.fecha || ""));
    if (c.length > 1 && window.Chart) graf("ch-az", {type: "line", data: {labels: c.map(p => fCorta(p.fecha)), datasets: [{label: "Rating", data: c.map(p => +p.rating), borderColor: PAL.vi, backgroundColor: PAL.ro, tension: .3}]}, options: {maintainAspectRatio: false}}); }
  if (navigator.onLine && !ui.az) traerPuzzles(4); };
VISTAS.ajedrez = vAjedrez;
Object.assign(ACT, {
  "az-sub": el => { ui.azSub = el.dataset.id; },
  "az-sq": el => { clicCasilla(el.dataset.id); return false; },
  "az-puzzle": () => { iniciarPuzzle(); return false; },
  "az-ap": el => { iniciarApertura(el.dataset.id); return false; },
  "az-salir": () => { const Z = ui.az; ui.az = null; if (Z?.modo === "apertura") ui.azSub = "Aperturas"; else if (Z?.modo === "puzzle") ui.azSub = ui.azSub === "Hoy" ? "Hoy" : "Ejercicios"; },
  "az-jugar-menu": () => { ui.az = null; ui.azSub = "Jugar"; },
  "az-reanudar": () => { reanudar().then(ok => { if (ok) { pintar(); turnoIA(); } }); return false; },
  "az-pista": () => { const Z = ui.az; const u = Z.p.sol[Z.paso]; if (u) Z.pista = u.slice(0, 2); else { const m = mejorJugada(Z.ch, 4); Z.pista = m?.from; } Z.fallos++; },
  "az-pista-ap": () => { const Z = ui.az; cargarChess().then(Ch => { const t = new Ch(Z.ch.fen()), m = t.move(Z.ap[3].split(" ")[Z.i]); Z.pista = m.from; Z.fallos++; pintar(); }); return false; },
  "az-pista-j": () => { const Z = ui.az; Z.msg = "🤔 Buscando una buena jugada…"; pintar(); setTimeout(() => { const m = mejorJugada(Z.ch, 3); if (m) { Z.pista = m.from; Z.msg = `💡 Mira la pieza en ${m.from}`; } pintar(); }, 50); return false; },
  "az-rendir-p": () => { const Z = ui.az; terminarPuzzle(false); const u = Z.p.sol[Z.paso]; if (u) { const m = Z.ch.moves({verbose: true}).find(x => x.from + x.to + (x.promotion || "") === u); if (m) { Z.ch.move(m); Z.last = [m.from, m.to]; } } Z.msg = "Esta era la jugada 👆"; },
  "az-deshacer": () => { const Z = ui.az; Z.ch.undo(); if (Z.ch.turn() !== Z.orient) Z.ch.undo(); Z.last = []; Z.sel = null; guardarPartida(); },
  "az-rendirse": () => { const Z = ui.az; Z.estado = "fin"; Z.msg = "🏳 Te rendiste. ¡A la próxima!"; col("partidas").push({id: uid(), creado: hoy(), rival: "La app", fecha: hoy(), plataforma: "En la app", color: Z.orient === "w" ? "Blancas" : "Negras", resultado: "Perdí", ritmo: "", rating: "", apertura: "", aprendi: "", link: ""}); azDia().pj++; azC().partida = null; }
});
document.addEventListener("change", e => { if (e.target.matches?.("select[data-act=az-dif]")) { azC().dif = e.target.value; localStorage.setItem("hub:azp", "[]"); guardar(); traerPuzzles(4); } });
Object.assign(FORM, {
  "az-nueva": d => { nuevaPartida(d.color, +d.nivel || 2); },
  "az-user": d => { azC().usuario = d.u.trim(); }
});
function ajedrezInicio() { const A = db.ajedrez; if (!A) return ""; const d = azDia(); return `<section class="t s6 az-ini"><h2>♟ Ajedrez hoy <button class="btn cl mini" data-act="ir" data-id="ajedrez">Entrenar</button></h2><p class="sub">🧩 ${d.ej}/5 ejercicios · ${d.ap ? "📖 ✓" : "📖 apertura pendiente"} · ${d.pj ? "♟ ✓" : "♟ partida pendiente"}</p></section>`; }

/* ===================== v23: metas visuales, calendario "Mi mes" y planeador de contenido dentro del Hub ===================== */
const AÑO_M = Math.max(2027, +hoy().slice(0, 4));
const TONOS_M = {Rosa: ["#FF8FB8", "#FFE3EE"], Amarillo: ["#FFE98A", "#FFF6CC"], Vino: ["#7B1E3A", "#F4E4E9"], Marino: ["#14213D", "#E7EAF1"], Crema: ["#FFFEF7", "#FFF6CC"]};
const AREA_M = {Personal: ["🌸", "Rosa"], Negocio: ["💼", "Vino"], Salud: ["💪", "Amarillo"], Dinero: ["💰", "Marino"], Aprendizaje: ["📚", "Amarillo"], Relaciones: ["💞", "Rosa"], Hogar: ["🏡", "Crema"]};
const EMOJIS_M = ["🌸", "✨", "🚀", "💼", "💪", "💰", "📚", "💞", "🏡", "✈️", "🎓", "📱", "🎬", "🤖", "🧠", "🏆", "🌍", "❤️", "🧘‍♀️", "📖", "🎯", "🌱", "💎", "🦋"];
const emM = m => m.em || AREA_M[m.area]?.[0] || "✨";
const tonoM = m => TONOS_M[m.tono] || TONOS_M[AREA_M[m.area]?.[1]] || TONOS_M.Rosa;
const vision = () => { const v = db.vision ||= {}; v.fotos ||= []; v.palabra ??= ""; v.frase ??= ""; return v; };
const diasA = f => difDias(hoy(), f);
function cuentaM(m) {
  if (progMeta(m) === 100 && (m.hitos.length || m.acciones.length)) return `<span class="vc-c ok">✓ ¡Lograda!</span>`;
  const n = diasA(m.f); return n < 0 ? `<span class="vc-c tarde">Venció hace ${-n} d</span>` : n === 0 ? `<span class="vc-c">¡Es hoy!</span>` : `<span class="vc-c">⏳ ${n} ${n === 1 ? "día" : "días"}</span>`;
}
const anilloM = (p, tam = 54) => `<span class="vring" style="--p:${p};--t:${tam}px"><b>${p}%</b></span>`;

function tarjetaVision(m) {
  const [c1, c2] = tonoM(m), p = progMeta(m), sig = m.hitos.filter(h => !h.hecha).sort((a, b) => a.f.localeCompare(b.f))[0];
  const oscuro = ["#7B1E3A", "#14213D"].includes(c1);
  return `<button class="vcard ${m.img ? "con-img" : ""} ${oscuro && !m.img ? "osc" : ""}" data-act="meta-abrir" data-id="${m.id}" style="--c1:${c1};--c2:${c2}">
    <div class="vc-cover">${m.img ? `<img src="${esc(m.img)}" alt="" loading="lazy">` : `<span class="vc-em">${emM(m)}</span>`}${anilloM(p)}</div>
    <div class="vc-txt"><span class="vc-area">${m.img ? emM(m) + " " : ""}${esc(m.area)}</span><b>${esc(m.t)}</b>
      ${sig ? `<small>Próximo: ${esc(sig.t)} · ${fCorta(sig.f)}</small>` : `<small>${m.acciones.filter(a => !a.hecha).length} acciones pendientes</small>`}
      <div class="vc-pie">${cuentaM(m)}<span class="vc-c">📅 ${fCorta(m.f)}</span></div></div></button>`;
}
function metasVision() {
  const V = vision(), todas = db.metas, ms = todas.filter(m => ui.area === "Todas" || m.area === ui.area).sort((a, b) => a.p - b.p || a.f.localeCompare(b.f));
  const total = todas.length ? pct(todas.reduce((s, m) => s + progMeta(m), 0), todas.length * 100) : 0;
  const hitos = todas.flatMap(m => m.hitos), acc = todas.flatMap(m => m.acciones), logradas = todas.filter(m => progMeta(m) === 100 && (m.hitos.length || m.acciones.length)).length;
  const ini = `${AÑO_M}-01-01`, falta = difDias(hoy(), ini), quedan = difDias(hoy(), `${AÑO_M}-12-31`);
  const cards = []; let fi = 0;
  ms.forEach((m, i) => { cards.push(tarjetaVision(m)); if (i % 2 === 1 && V.fotos[fi]) { const f = V.fotos[fi++]; cards.push(fotoVision(f)); } });
  while (fi < V.fotos.length) cards.push(fotoVision(V.fotos[fi++]));
  const pend = todas.flatMap(m => m.acciones.filter(a => !a.hecha).map(a => ({a, m}))).sort((x, y) => x.m.p - y.m.p).slice(0, 6);
  const prox = todas.flatMap(m => m.hitos.filter(h => !h.hecha).map(h => ({h, m}))).sort((x, y) => x.h.f.localeCompare(y.h.f)).slice(0, 6);
  return `
  <section class="t s12 vis-hero">
    <div class="vh-izq"><p class="vh-pre">Mi visión ${AÑO_M}</p>
      <h2 class="vh-pal">${V.palabra ? esc(V.palabra) : "Tu palabra del año"}</h2>
      <p class="vh-frase">${V.frase ? `“${esc(V.frase)}”` : "Escribe la frase que resume quién quieres ser este año."}</p>
      <div class="vh-stats"><span><b>${todas.length}</b> metas</span><span><b>${logradas}</b> logradas</span><span><b>${hitos.filter(h => h.hecha).length}/${hitos.length}</b> hitos</span><span><b>${acc.filter(a => a.hecha).length}/${acc.length}</b> acciones</span></div>
      <details class="vh-edit"><summary>✏️ Editar palabra y frase</summary>
        <form class="f" data-form="vision"><input name="palabra" placeholder="Palabra del año (ej. Expansión)" value="${esc(V.palabra)}" maxlength="24"><input name="frase" placeholder="Mi frase / afirmación" value="${esc(V.frase)}"><button class="btn am">Guardar</button></form></details>
    </div>
    <div class="vh-der">${anilloM(total, 150)}<p>${falta > 0 ? `Faltan <b>${falta}</b> días para empezar ${AÑO_M}` : quedan >= 0 ? `Quedan <b>${quedan}</b> días de ${AÑO_M}` : `¡${AÑO_M} terminó!`}</p></div>
  </section>
  <div class="filtros s12x">${["Todas", ...AREAS].map(a => `<button class="${ui.area === a ? "on" : ""}" data-act="area" data-id="${a}">${a === "Todas" ? a : (AREA_M[a]?.[0] || "") + " " + a}</button>`).join("")}</div>
  <div class="vboard s12x">${cards.join("")}
    <div class="vcard vadd"><button class="btn" data-act="meta-nueva">+ Nueva meta</button><label class="btn ro">🖼️ Foto de inspiración<input type="file" accept="image/*" data-vis-foto hidden></label><small>Toca una meta para ponerle portada, emoji y color.</small></div>
  </div>
  <section class="t s6 am"><h2>Lo siguiente para mis metas</h2>
    ${pend.length ? `<ul class="lista">${pend.map(({a, m}) => `<li>${check("accion-check", a.id, false, `data-m="${m.id}"`)}<span class="txt">${esc(a.t)}<br><span class="sub">${emM(m)} ${esc(m.t)}</span></span></li>`).join("")}</ul>` : `<p class="vacio">Añade acciones concretas dentro de cada meta.</p>`}</section>
  <section class="t s6 ro"><h2>Hitos en camino</h2>
    ${prox.length ? `<ul class="lista">${prox.map(({h, m}) => { const n = diasA(h.f); return `<li><span class="chip">${fCorta(h.f)}</span><span class="txt">${esc(h.t)}<br><span class="sub">${emM(m)} ${esc(m.t)}</span></span><span class="der">${n < 0 ? "atrasado" : n === 0 ? "hoy" : "en " + n + " d"}</span></li>`; }).join("")}</ul>` : `<p class="vacio">Ponle hitos con fecha a tus metas.</p>`}</section>`;
}
const fotoVision = f => `<figure class="vcard vfoto"><img src="${esc(f.src)}" alt="" loading="lazy">${f.t ? `<figcaption>${esc(f.t)}</figcaption>` : ""}<button class="x" data-act="vis-foto-borrar" data-id="${f.id}" aria-label="Quitar foto">✕</button></figure>`;

function metasLinea() {
  const Y = AÑO_M, i0 = `${Y}-01-01`, dias = difDias(i0, `${Y}-12-31`) + 1;
  const pos = f => Math.max(0, Math.min(100, difDias(i0, f) / dias * 100));
  const ms = db.metas.filter(m => ui.area === "Todas" || m.area === ui.area).sort((a, b) => (a.ini || i0).localeCompare(b.ini || i0) || a.f.localeCompare(b.f));
  const MESES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
  const hoyP = hoy().slice(0, 4) === String(Y) ? pos(hoy()) : null;
  const filas = ms.map(m => { const [c1, c2] = tonoM(m), a = pos(m.ini && m.ini > i0 ? m.ini : i0), b = Math.max(a + 2, pos(m.f)), p = progMeta(m);
    return `<div class="tl-fila"><button class="tl-nom" data-act="meta-abrir" data-id="${m.id}">${emM(m)} <span>${esc(m.t)}</span></button>
      <div class="tl-pista"><button class="tl-barra" data-act="meta-abrir" data-id="${m.id}" style="left:${a}%;width:${b - a}%;--c1:${c1};--c2:${c2}"><i style="width:${p}%"></i><span>${p}%</span></button>
      ${m.hitos.filter(h => h.f && h.f.startsWith(String(Y))).map(h => `<span class="tl-hito ${h.hecha ? "ok" : ""}" style="left:${pos(h.f)}%" title="${esc(h.t)} · ${fCorta(h.f)}"></span>`).join("")}</div></div>`; }).join("");
  const porMes = MESES.map((n, i) => { const mm = `${Y}-${String(i + 1).padStart(2, "0")}`;
    const it = [...db.metas.flatMap(m => m.hitos.filter(h => h.f?.startsWith(mm)).map(h => ({f: h.f, t: h.t, m, ok: h.hecha, ic: h.hecha ? "✅" : "🏁"}))),
      ...db.metas.filter(m => m.f?.startsWith(mm)).map(m => ({f: m.f, t: "Fecha límite: " + m.t, m, ok: progMeta(m) === 100, ic: "🎯"}))].sort((a, b) => a.f.localeCompare(b.f));
    return it.length ? `<div class="tl-mes"><h3>${n}</h3><ul>${it.map(x => `<li class="${x.ok ? "ok" : ""}" data-act="meta-abrir" data-id="${x.m.id}"><span class="tl-dot" style="background:${tonoM(x.m)[0]}"></span><b>${fCorta(x.f)}</b> ${x.ic} ${esc(x.t)}</li>`).join("")}</ul></div>` : ""; }).join("");
  return `<div class="filtros s12x">${["Todas", ...AREAS].map(a => `<button class="${ui.area === a ? "on" : ""}" data-act="area" data-id="${a}">${a}</button>`).join("")}</div>
  <section class="t s12 tl-t"><h2>Mi ${Y} en una línea <span class="sub">Cada barra va de cuando empiezas a la fecha límite · los rombos son hitos</span></h2>
    <div class="tl-scroll"><div class="tl">
      <div class="tl-fila tl-cab"><span></span><div class="tl-pista">${["T1", "T2", "T3", "T4"].map((t, i) => `<span class="tl-q" style="left:${i * 25}%">${t}</span>`).join("")}${MESES.map((n, i) => `<span class="tl-m" style="left:${pos(`${Y}-${String(i + 1).padStart(2, "0")}-01`)}%">${n}</span>`).join("")}</div></div>
      ${filas || `<p class="vacio">Crea tu primera meta en "Mi visión".</p>`}
      ${hoyP !== null ? `<div class="tl-hoy" style="--x:${hoyP}"><span>Hoy</span></div>` : ""}
    </div></div></section>
  <section class="t s12"><h2>Mes a mes</h2>${porMes ? `<div class="tl-meses">${porMes}</div>` : `<p class="vacio">Aquí verás tus hitos y fechas límite ordenados por mes.</p>`}</section>`;
}
{ const vm = vMetas; vMetas = () => { const S = ["Mi visión", "Línea de tiempo", "Plan y mapa"], s = subDe("metas", S);
    return subtabs("metas", S) + (s === "Mi visión" ? metasVision() : s === "Línea de tiempo" ? metasLinea() : vm()); }; VISTAS.metas = vMetas; }
{ const mm = modalMeta; modalMeta = m => mm(m).replace(`<button class="btn" style="align-self:end">Guardar cambios</button>`, `
    <label class="campo">Empiezo el<input type="date" name="ini" value="${m.ini || ""}"></label>
    <label class="campo">Emoji<select name="em">${["", ...EMOJIS_M].map(e => `<option value="${e}" ${e === (m.em || "") ? "selected" : ""}>${e || "Según el área"}</option>`).join("")}</select></label>
    <label class="campo">Color<select name="tono">${["", ...Object.keys(TONOS_M)].map(t => `<option value="${t}" ${t === (m.tono || "") ? "selected" : ""}>${t || "Según el área"}</option>`).join("")}</select></label>
    <div class="campo campo-img full">Portada para mi tablero de visión<div class="img-in"><div class="img-prev">${m.img ? `<img src="${esc(m.img)}" alt="">` : `<span class="img-vacia">🖼️</span>`}</div><div class="fila-btn"><label class="btn ro mini">${m.img ? "Cambiar imagen" : "Subir imagen"}<input type="file" accept="image/*" data-img-campo hidden></label>${m.img ? `<button type="button" class="btn cl mini" data-act="img-quitar">Quitar</button>` : ""}</div></div><input type="hidden" name="img" value="${esc(m.img || "")}"></div>
    <button class="btn" style="align-self:end">Guardar cambios</button>`); }
{ const fe = FORM["meta-editar"]; FORM["meta-editar"] = (d, f) => { fe(d, f); const m = porId(db.metas, f.dataset.id); if (!m) return; m.ini = d.ini || ""; m.em = d.em || ""; m.tono = d.tono || ""; if ("img" in d) m.img = d.img || ""; }; }
FORM.vision = d => { const V = vision(); V.palabra = (d.palabra || "").trim(); V.frase = (d.frase || "").trim(); aviso("Visión guardada ✨"); };
ACT["vis-foto-borrar"] = el => doble(el, "¿Quitar? Toca otra vez", () => { const V = vision(); V.fotos = V.fotos.filter(f => f.id !== el.dataset.id); guardar(); pintar(); });
document.addEventListener("change", e => {
  const t = e.target; if (!t.matches?.("[data-vis-foto]") || !t.files[0]) return;
  reducirImg(t.files[0], 900, .78).then(src => { if (!src) return aviso("No pude leer esa imagen"); vision().fotos.push({id: uid(), src, t: ""}); guardar(); pintar(); aviso("Foto añadida a tu tablero ✨"); });
});

/* ---------- Planeador de contenido (misma web: comparte localStorage "contenido1") ---------- */
const planDB = () => { try { return JSON.parse(localStorage.getItem("contenido1") || "null"); } catch { return null; } };
const postsPlan = () => (planDB()?.posts || []).filter(p => p && p.id);
const EST_PLAN = {idea: "Idea", guion: "Guion", grabar: "Por grabar", editar: "Editando", listo: "Programado", publicado: "Publicado"};
const PLAT_N = {ig: "IG", tt: "TikTok", yt: "YouTube", li: "LinkedIn", fb: "Facebook", pin: "Pinterest", x: "X"};
const hubSinPasar = () => col("contenido").filter(r => !r.migrado);
function migrarContenido() {
  const P = planDB() || {posts: []}; P.posts ||= [];
  const EST = {Idea: "idea", Guion: "guion", "Grabación": "grabar", "Edición": "editar", Programado: "listo", Publicado: "publicado"};
  const PL = {Instagram: "ig", TikTok: "tt", YouTube: "yt", LinkedIn: "li"};
  const FMT = {"Video largo": "Video YouTube", Post: "Post foto", Historia: "Stories", "Artículo": "Blog / newsletter"};
  const pils = P.pilares || [{id: "p-mkt", n: "Marketing digital"}, {id: "p-ia", n: "IA y tecnología"}, {id: "p-ugc", n: "UGC y colaboraciones"}];
  const pil = n => (pils.find(p => p.n === n) || pils.find(p => n && p.n.toLowerCase().includes(n.split(" ")[0].toLowerCase())) || (/UGC|marca/i.test(n || "") && pils.find(p => /UGC/.test(p.n))) || pils[0] || {}).id || "";
  let n = 0;
  hubSinPasar().forEach(r => { const id = "hub-" + r.id;
    if (!P.posts.some(p => p.id === id)) { n++;
      P.posts.push({id, titulo: r.titulo || "", pilar: pil(r.pilar), formato: FMT[r.formato] || r.formato || "Reel", estado: EST[r.estado] || "idea", fecha: r.fecha || "", hora: r.hora || "",
        plats: [PL[r.red] || "ig"], gancho: r.gancho || "", plantilla: "", partes: [], guion: r.guion || "", caption: "", hashtags: r.hashtags || "", cta: r.cta || "", audio: "", portada: "",
        notas: [r.nota, r.link].filter(Boolean).join("\n"), check: {}, met: r.vistas ? {vistas: +r.vistas} : {}, creado: Date.now(), mod: Date.now()}); }
    r.migrado = id; });
  try { localStorage.setItem("contenido1", JSON.stringify(P)); const s = JSON.parse(localStorage.getItem("contenido:sync") || "{}"); s.sucio = true; localStorage.setItem("contenido:sync", JSON.stringify(s)); } catch { aviso("No hay espacio para copiar"); return 0; }
  return n;
}
ACT["cont-migrar"] = () => { const n = migrarContenido(); guardar(); aviso(n ? `Pasé ${n} ${n === 1 ? "pieza" : "piezas"} al planeador ✓` : "Ya estaba todo en el planeador"); };
ACT["cont-recargar"] = () => { const f = document.getElementById("cont-frame"); if (f) f.src = f.src; return false; };
function vContenidoHub() {
  const ps = postsPlan(), l = lunesDe(hoy()), sem = ps.filter(p => p.fecha >= l && p.fecha <= masDias(l, 6)), porPub = ps.filter(p => p.estado !== "publicado" && p.fecha && p.fecha >= hoy()).length, sp = hubSinPasar().length;
  return `<section class="t s12 cont-bar"><div><h2>🎬 Mi planeador de contenido</h2><p class="sub">Calendario, feed, guiones, ganchos y métricas. Todo lo que tenga fecha aparece también en tu Agenda → Mi mes.</p></div>
    <div class="chips"><span class="chip ro">${sem.length} esta semana</span><span class="chip am">${porPub} por publicar</span><span class="chip">${ps.filter(p => p.estado === "publicado").length} publicados</span></div>
    <div class="fila-btn">${sp ? `<button class="btn am" data-act="cont-migrar">Pasar ${sp} ${sp === 1 ? "pieza" : "piezas"} de Redes al planeador</button>` : ""}<button class="btn cl mini" data-act="cont-recargar">↻ Recargar</button><a class="btn ro mini" href="contenido/" target="_blank" rel="noopener">Abrir en pantalla completa ↗</a></div></section>
  <section class="t s12 cont-marco"><iframe id="cont-frame" src="contenido/" title="Planeador de contenido" class="cont-frame"></iframe></section>`;
}
const lunesDe = d => { const x = fecha(d), w = (x.getDay() + 6) % 7; return masDias(d, -w); };
SECC.push(["contenido", "Planeador de contenido", "🎬"]);
{ const g = GRUPOS.find(([n]) => n === "Mi marca"); if (g && !g[1].includes("contenido")) g[1].splice(g[1].indexOf("redes") + 1, 0, "contenido"); }
VISTAS.contenido = vContenidoHub;

/* ---------- Mi mundo 3D · Mi equipo IA (sub-app en mundo/) ---------- */
SECC.push(["equipo", "Mi equipo IA", "🤖"]);
{ const g = GRUPOS.find(([n]) => n === "Mi día"); if (g && !g[1].includes("equipo")) g[1].splice(1, 0, "equipo"); }
function vEquipo() {
  const E = db.equipo || {}, ags = (E.agentes || []).filter(a => !a.fuera), pend = (E.encargos || []).filter(x => !x.fuera && !x.hecha).length;
  return `<section class="t s12 cont-bar"><div><h2>🌍 Mi mundo 3D · Mi equipo IA</h2><p class="sub">Tus agentes de Claude viven en tu isla y ven lo que tienes en tu Hub. Toca a uno para pasarle un encargo o abrir su chat.</p></div>
    <div class="chips"><span class="chip ro">${ags.length || 5} agentes</span><span class="chip am">${pend} ${pend === 1 ? "encargo pendiente" : "encargos pendientes"}</span></div>
    <div class="fila-btn"><a class="btn cl mini" href="mundo/" target="_blank" rel="noopener">Abrir en pantalla completa ↗</a></div></section>
  <section class="t s12 cont-marco"><iframe src="mundo/" title="Mi mundo 3D con mi equipo IA" class="cont-frame" allow="clipboard-write; fullscreen"></iframe></section>`;
}
VISTAS.equipo = vEquipo;
addEventListener("message", e => {
  if (e.origin !== location.origin || !e.data || typeof e.data !== "object") return;
  if (e.data.tipo === "hub-equipo" && e.data.equipo && typeof e.data.equipo === "object") { db.equipo = e.data.equipo; guardar(); }
  if (e.data.tipo === "hub-ir" && typeof e.data.id === "string" && e.data.id in VISTAS) ir(e.data.id);
});
{ const rc = redesContenido; redesContenido = () => { const sp = hubSinPasar().length;
    return `<section class="t s12 cont-aviso"><h2>🎬 Tu calendario de contenido ahora vive en el Planeador</h2><p>Ahí tienes feed, guiones virales, ganchos, audios y métricas. ${sp ? `Tienes ${sp} ${sp === 1 ? "pieza" : "piezas"} aquí que puedes pasar con un toque.` : "Las piezas de aquí ya están copiadas allá."}</p>
      <div class="fila-btn">${sp ? `<button class="btn am" data-act="cont-migrar">Pasar al planeador</button>` : ""}<button class="btn" data-act="ir" data-id="contenido">Abrir el planeador</button></div></section>` + rc(); }; }
/* las piezas ya pasadas no se duplican en calendario ni tareas; las del planeador se suman */
{ const ee = eventosExtra; eventosExtra = () => { const ev = ee().filter(e => { const [, c, id] = e.id.split("|"); return c !== "contenido" || !porId(col("contenido"), id)?.migrado; });
    postsPlan().forEach(p => { if (!p.fecha) return; const ini = p.hora ? new Date(`${p.fecha}T${p.hora}`) : fecha(p.fecha), fin = new Date(ini); if (p.hora) fin.setHours(fin.getHours() + 1); else fin.setDate(fin.getDate() + 1);
      ev.push({id: `x|planeador|${p.id}|fecha`, title: `🎬 ${p.titulo || "Contenido"}`, start: ini, end: fin, allDay: !p.hora, backgroundColor: p.estado === "publicado" ? PAL.ma : PAL.ro, textColor: p.estado === "publicado" ? PAL.cr : PAL.ma, startEditable: false, durationEditable: false, editable: false}); });
    return ev; }; }
{ const tt = tareasTodas; tareasTodas = () => { const t = tt().filter(x => x.c !== "contenido" || !porId(col("contenido"), x.id)?.migrado);
    postsPlan().forEach(p => p.fecha && t.push({c: "planeador", id: p.id, t: `Publicar: ${p.titulo || "contenido"}`, d: p.fecha, h: p.hora, hecha: p.estado === "publicado", sec: "contenido", ic: "🎬", de: "Planeador", solo: 1}));
    return t; }; }
{ const mr = modalReg; modalReg = o => { if (o?.c !== "planeador") return mr(o); const p = postsPlan().find(x => x.id === o.id); if (!p) return "";
    return `<h2><span>🎬 ${esc(p.titulo || "Contenido")}</span><button class="x" data-act="cerrar" aria-label="Cerrar">✕</button></h2>
    <div class="chips"><span class="chip ro">${EST_PLAN[p.estado] || p.estado}</span>${p.formato ? `<span class="chip">${esc(p.formato)}</span>` : ""}${p.fecha ? `<span class="chip">📅 ${fCorta(p.fecha)}${p.hora ? " · " + p.hora : ""}</span>` : ""}${(p.plats || []).map(x => `<span class="chip am">${PLAT_N[x] || x}</span>`).join("")}</div>
    ${p.gancho ? `<p style="margin-top:12px"><b>Gancho:</b> ${esc(p.gancho)}</p>` : ""}${p.guion ? `<p class="sub" style="white-space:pre-wrap">${esc(p.guion.slice(0, 400))}</p>` : ""}
    <div class="fila-btn" style="margin-top:14px"><button class="btn" data-act="ir" data-id="contenido">Abrir en el planeador</button></div>`; }; }
{ const th = ACT["tx-hecha"]; if (th) ACT["tx-hecha"] = el => { if (el.dataset.c === "planeador") { aviso("Márcalo como publicado en el planeador 🎬"); return false; } return th(el); }; }

/* ---------- Agenda: vista "Mi mes" con todo ---------- */
const TIPOS_CAL = {Eventos: ["📅", "#14213D", "#FFFEF7"], Tareas: ["✅", "#FFE98A", "#14213D"], Contenido: ["🎬", "#FF8FB8", "#14213D"], Marca: ["🤝", "#7B1E3A", "#FFFEF7"],
  Metas: ["🎯", "#F4E4E9", "#7B1E3A"], Estudio: ["🎓", "#E7EAF1", "#14213D"], Salud: ["🩺", "#FFF6CC", "#14213D"], Ciclo: ["🌸", "#FFE3EE", "#7B1E3A"],
  Viajes: ["✈️", "#3B4C7A", "#FFFEF7"], Voluntariado: ["🌍", "#B5527A", "#FFFEF7"]};
const C_TIPO = {contenido: "Contenido", planeador: "Contenido", colabs: "Marca", agencia: "Marca", almatareas: "Marca", citas: "Salud", viajes: "Viajes", vlugares: "Viajes", vreservas: "Viajes",
  evals: "Estudio", materias: "Estudio", voltareas: "Voluntariado", volproy: "Voluntariado", tablero: "Tareas"};
const calOff = () => db.calOff ||= [];
const agVista = () => ui.agVista || (() => { try { return localStorage.getItem("hub:agVista2"); } catch {} })() || "cal";
function itemsCal(desde, hasta) {
  const it = [], add = (d, o) => { if (d && d >= desde && d <= hasta) it.push({d, ...o}); };
  evVis(desde, hasta).forEach(e => add(e.d, {h: e.h, t: e.t, tipo: "Eventos", act: `data-act="ev-abrir" data-id="${e.base || e.id}"`, dot: CATS_EV[e.cat], col: CATS_EV[e.cat]}));
  let extra = []; try { extra = eventosExtra(); } catch (err) { console.warn(err); }
  extra.forEach(e => { const [, c, id] = e.id.split("|"), tipo = C_TIPO[c] || "Eventos";
    const act = c === "tablero" ? `data-act="ir" data-id="negocio"` : `data-act="reg-abrir" data-c="${c}" data-id="${id}"`;
    let d = iso(e.start); const fin = e.allDay ? iso(new Date(e.end.getTime() - 864e5)) : d;
    for (let k = 0; k < 45 && d <= fin; k++, d = masDias(d, 1)) add(d, {h: !e.allDay ? hora(e.start) : "", t: e.title.replace(/^\S+\s/, ""), tipo, act, multi: fin !== iso(e.start)}); });
  porHacer().forEach(x => add(x.d, {t: x.t, tipo: "Tareas", hecha: x.hecha, act: `data-act="ir" data-id="agenda"`}));
  db.metas.forEach(m => { add(m.f, {t: "Fecha límite: " + m.t, tipo: "Metas", act: `data-act="meta-abrir" data-id="${m.id}"`});
    m.hitos.forEach(h => add(h.f, {t: h.t, tipo: "Metas", hecha: h.hecha, act: `data-act="meta-abrir" data-id="${m.id}"`})); });
  try { const S = cicS();
    S.ps.forEach(p => { const f = finEf(p, S.per); for (let d = p.ini, k = 0; d <= f && k < 12; d = masDias(d, 1), k++) add(d, {t: "Periodo", tipo: "Ciclo", act: `data-act="ir" data-id="ciclo"`}); });
    if (S.base) for (let c = 0; c < 3; c++) { const b = masDias(S.base, c * S.media); for (let k = 0; k < S.per; k++) add(masDias(b, k), {t: "Periodo (estimado)", tipo: "Ciclo", est: 1, act: `data-act="ir" data-id="ciclo"`}); }
  } catch {}
  return it.sort((a, b) => (a.h || "99").localeCompare(b.h || "99"));
}
function vMiMes() {
  const ym = ui.mes || ui.dia.slice(0, 7), [Y, M] = ym.split("-").map(Number), p1 = `${ym}-01`, ult = iso(new Date(Y, M, 0));
  const ini = lunesDe(p1), fin = masDias(lunesDe(ult), 6), off = calOff();
  const todos = itemsCal(ini, fin), vis = todos.filter(x => !off.includes(x.tipo)), porDia = {};
  vis.forEach(x => (porDia[x.d] ||= []).push(x));
  const delMes = todos.filter(x => x.d >= p1 && x.d <= ult), cuenta = t => delMes.filter(x => x.tipo === t).length;
  const titulo = new Date(Y, M - 1, 1).toLocaleDateString("es", {month: "long", year: "numeric"});
  const celdas = []; for (let d = ini; d <= fin; d = masDias(d, 1)) celdas.push(d);
  const pill = x => { let [ic, bg, tx] = TIPOS_CAL[x.tipo]; if (x.col) { bg = x.col; tx = oscuro(x.col) ? "#fff" : PAL.ma; ic = ""; } return `<span class="mm-p ${x.hecha ? "hecha" : ""} ${x.est ? "est" : ""}" style="--bg:${bg};--tx:${tx}">${ic} ${esc(x.t)}</span>`; };
  return `<section class="t s8 mimes">
    <div class="mm-cab"><button class="btn cl mini" data-act="cal-mes" data-n="-1" aria-label="Mes anterior">‹</button><h2 class="cap">${titulo}</h2><button class="btn cl mini" data-act="cal-mes" data-n="1" aria-label="Mes siguiente">›</button><button class="btn mini" data-act="cal-mes" data-n="0">Hoy</button></div>
    <div class="mm-filtros">${Object.entries(TIPOS_CAL).map(([t, [ic, bg, tx]]) => `<button class="mm-f ${off.includes(t) ? "off" : ""}" data-act="cal-filtro" data-id="${t}" style="--bg:${bg};--tx:${tx}">${ic} ${t}${cuenta(t) ? ` <b>${cuenta(t)}</b>` : ""}</button>`).join("")}</div>
    <div class="mm-grid">${["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map(d => `<span class="mm-dn">${d}</span>`).join("")}
      ${celdas.map(d => { const xs = porDia[d] || [], fuera = d.slice(0, 7) !== ym, tipos = [...new Set(xs.map(x => x.tipo))];
        return `<button class="mm-d ${fuera ? "fuera" : ""} ${d === hoy() ? "hoy" : ""} ${d === ui.dia ? "sel" : ""} ${xs.some(x => x.tipo === "Ciclo") ? "ciclo" : ""}" data-act="cal-dia" data-id="${d}">
          <span class="mm-n">${+d.slice(8)}</span>
          <span class="mm-ps">${xs.slice(0, 3).map(pill).join("")}${xs.length > 3 ? `<span class="mm-mas">+${xs.length - 3}</span>` : ""}</span>
          <span class="mm-dots">${tipos.slice(0, 5).map(t => `<i style="background:${TIPOS_CAL[t][1]}"></i>`).join("")}</span></button>`; }).join("")}
    </div></section>
  <div class="ag-col">${diaTodo(ui.dia)}${ladoAgenda()}</div>`;
}
function diaTodo(d) {
  const off = calOff(), xs = itemsCal(d, d), n = xs.length;
  const grupos = Object.keys(TIPOS_CAL).map(t => [t, xs.filter(x => x.tipo === t)]).filter(([, l]) => l.length);
  return `<section class="t s4 dia-todo" id="dia-cal"><p class="dt-pre">${n ? `${n} ${n === 1 ? "cosa" : "cosas"}` : "Día libre"}</p><h2 class="cap">${fLarga(d)}</h2>
    ${grupos.length ? grupos.map(([t, l]) => { const [ic, bg, tx] = TIPOS_CAL[t]; return `<div class="dt-g ${off.includes(t) ? "oculto" : ""}"><h3><span class="mm-p" style="--bg:${bg};--tx:${tx}">${ic} ${t}</span></h3>
      <ul class="lista">${l.map(x => `<li class="${x.hecha ? "hecha" : ""}" ${x.act || ""} role="button" tabindex="0"><span class="hora">${x.h || (x.multi ? "Varios días" : "Todo el día")}</span><span class="txt">${esc(x.t)}${x.est ? ` <span class="sub">(estimado)</span>` : ""}</span></li>`).join("")}</ul></div>`; }).join("")
    : `<p class="vacio">Nada planeado. Añade un evento abajo o disfruta el día 🌿</p>`}</section>`;
}
Object.assign(ACT, {
  "ag-vista": el => { ui.agVista = el.dataset.id; try { localStorage.setItem("hub:agVista2", el.dataset.id); } catch {} },
  "cal-mes": el => { const n = +el.dataset.n; if (!n) { ui.mes = hoy().slice(0, 7); ui.dia = hoy(); return; } const [y, m] = (ui.mes || ui.dia.slice(0, 7)).split("-").map(Number), x = new Date(y, m - 1 + n, 1); ui.mes = iso(x).slice(0, 7); },
  "cal-dia": el => { ui.dia = el.dataset.id; if (innerWidth < 900) setTimeout(() => document.getElementById("dia-cal")?.scrollIntoView({behavior: "smooth", block: "start"}), 60); },
  "cal-filtro": el => { const o = calOff(), i = o.indexOf(el.dataset.id); if (i >= 0) o.splice(i, 1); else o.push(el.dataset.id); }
});
{ const va = vAgenda; vAgenda = () => { const v = agVista();
    return `<div class="ag-sw s12x"><button class="${v === "cal" ? "on" : ""}" data-act="ag-vista" data-id="cal">🗓 Calendario</button><button class="${v === "mes" ? "on" : ""}" data-act="ag-vista" data-id="mes">✨ Mi mes con todo</button></div>` + (v === "mes" ? vMiMes() : va()); };
  VISTAS.agenda = vAgenda; }

/* ===================== v24: idiomas con miles de frases (Tatoeba, CC BY 2.0 FR), más ejercicios y conversaciones ===================== */
// Conversaciones: [quién, frase, traducción]; "yo" = tú eliges la respuesta
const CONVS = {
it: [
  {t: "Al bar: un caffè", ic: "☕", l: [["b", "Buongiorno! Cosa le preparo?", "¡Buenos días! ¿Qué le preparo?"], ["yo", "Un cappuccino e un cornetto, per favore.", "Un capuchino y un cruasán, por favor."], ["b", "Il cornetto vuoto o alla crema?", "¿El cruasán sencillo o de crema?"], ["yo", "Alla crema, grazie.", "De crema, gracias."], ["b", "Lo prende qui o da portare via?", "¿Lo toma aquí o para llevar?"], ["yo", "Qui al banco, grazie.", "Aquí en la barra, gracias."], ["b", "Sono tre euro e cinquanta.", "Son tres euros con cincuenta."], ["yo", "Ecco a lei. Buona giornata!", "Aquí tiene. ¡Que tenga buen día!"]]},
  {t: "Presentarte en clase", ic: "🎓", l: [["b", "Ciao! Sei nuova? Non ti ho mai vista.", "¡Hola! ¿Eres nueva? Nunca te había visto."], ["yo", "Sì, sono arrivata la settimana scorsa.", "Sí, llegué la semana pasada."], ["b", "Di dove sei?", "¿De dónde eres?"], ["yo", "Sono colombiana, di Bucaramanga.", "Soy colombiana, de Bucaramanga."], ["b", "Che bello! Cosa studi?", "¡Qué lindo! ¿Qué estudias?"], ["yo", "Studio ingegneria e mi piace il marketing.", "Estudio ingeniería y me gusta el marketing."], ["b", "Ti va di prendere un caffè dopo lezione?", "¿Te apetece tomar un café después de clase?"], ["yo", "Volentieri! A che ora finisci?", "¡Con gusto! ¿A qué hora terminas?"]]},
  {t: "En la estación de tren", ic: "🚆", l: [["b", "Buonasera, mi dica.", "Buenas tardes, dígame."], ["yo", "Vorrei un biglietto per Firenze, per favore.", "Quisiera un boleto a Florencia, por favor."], ["b", "Solo andata o andata e ritorno?", "¿Solo ida o ida y vuelta?"], ["yo", "Andata e ritorno, per domani mattina.", "Ida y vuelta, para mañana por la mañana."], ["b", "C'è un treno alle otto e un quarto.", "Hay un tren a las ocho y cuarto."], ["yo", "Perfetto. Da quale binario parte?", "Perfecto. ¿De qué andén sale?"], ["b", "Dal binario tre. Si ricordi di convalidare il biglietto.", "Del andén tres. Recuerde validar el boleto."], ["yo", "Grazie mille, molto gentile.", "Muchísimas gracias, muy amable."]]},
  {t: "En el restaurante", ic: "🍝", l: [["b", "Avete prenotato?", "¿Tienen reserva?"], ["yo", "No, siamo in due. C'è un tavolo libero?", "No, somos dos. ¿Hay una mesa libre?"], ["b", "Certo, prego. Ecco il menù.", "Claro, adelante. Aquí está el menú."], ["yo", "Cosa ci consiglia?", "¿Qué nos recomienda?"], ["b", "Le tagliatelle al ragù sono la specialità della casa.", "Las tagliatelle a la boloñesa son la especialidad de la casa."], ["yo", "Allora prendo quelle e un'acqua naturale.", "Entonces pido esas y un agua sin gas."], ["b", "Volete anche il dolce?", "¿Quieren también postre?"], ["yo", "Sì, un tiramisù da dividere. E poi il conto, per favore.", "Sí, un tiramisú para compartir. Y luego la cuenta, por favor."]]},
  {t: "Buscar apartamento", ic: "🏠", l: [["b", "Pronto? Chiama per la stanza in affitto?", "¿Aló? ¿Llama por la habitación en alquiler?"], ["yo", "Sì, è ancora disponibile?", "Sí, ¿todavía está disponible?"], ["b", "Sì, è libera dal primo del mese.", "Sí, está libre desde el primero del mes."], ["yo", "Quanto costa al mese, spese incluse?", "¿Cuánto cuesta al mes, gastos incluidos?"], ["b", "Quattrocento euro, con internet e riscaldamento.", "Cuatrocientos euros, con internet y calefacción."], ["yo", "Posso venire a vederla domani pomeriggio?", "¿Puedo ir a verla mañana por la tarde?"], ["b", "Certo, alle cinque va bene?", "Claro, ¿a las cinco está bien?"], ["yo", "Benissimo, a domani!", "¡Perfecto, hasta mañana!"]]},
  {t: "En la farmacia", ic: "💊", l: [["b", "Buongiorno, come posso aiutarla?", "Buenos días, ¿cómo puedo ayudarla?"], ["yo", "Ho mal di gola e un po' di febbre.", "Me duele la garganta y tengo un poco de fiebre."], ["b", "Da quanto tempo?", "¿Desde hace cuánto?"], ["yo", "Da ieri sera.", "Desde anoche."], ["b", "Le do queste pastiglie, una ogni otto ore.", "Le doy estas pastillas, una cada ocho horas."], ["yo", "Si possono prendere a stomaco vuoto?", "¿Se pueden tomar con el estómago vacío?"], ["b", "Meglio dopo i pasti. Se non migliora, vada dal medico.", "Mejor después de comer. Si no mejora, vaya al médico."], ["yo", "D'accordo, grazie mille.", "De acuerdo, muchas gracias."]]},
  {t: "De compras", ic: "🛍️", l: [["b", "Posso esserle utile?", "¿Le puedo ayudar?"], ["yo", "Sto solo dando un'occhiata, grazie.", "Solo estoy mirando, gracias."], ["b", "Se ha bisogno, sono qui.", "Si necesita algo, aquí estoy."], ["yo", "Scusi, avete questa giacca in una taglia più piccola?", "Disculpe, ¿tienen esta chaqueta en una talla más pequeña?"], ["b", "Sì, ecco la quaranta. Il camerino è lì.", "Sí, aquí está la cuarenta. El probador está allí."], ["yo", "Mi sta benissimo! Si può pagare con la carta?", "¡Me queda perfecta! ¿Se puede pagar con tarjeta?"], ["b", "Certo. Vuole una busta?", "Claro. ¿Quiere una bolsa?"], ["yo", "No grazie, ho la mia.", "No gracias, tengo la mía."]]},
  {t: "Hacer amigos", ic: "💛", l: [["b", "Che fai questo fine settimana?", "¿Qué haces este fin de semana?"], ["yo", "Non ho ancora programmi. E tu?", "Todavía no tengo planes. ¿Y tú?"], ["b", "Andiamo al mare con alcuni amici. Vuoi venire?", "Vamos a la playa con unos amigos. ¿Quieres venir?"], ["yo", "Mi piacerebbe tantissimo! Come ci andate?", "¡Me encantaría! ¿Cómo van?"], ["b", "In macchina. Partiamo sabato alle nove.", "En carro. Salimos el sábado a las nueve."], ["yo", "Devo portare qualcosa?", "¿Tengo que llevar algo?"], ["b", "Solo il costume e la crema solare!", "¡Solo el traje de baño y el bloqueador!"], ["yo", "Perfetto, mi scrivi l'indirizzo?", "Perfecto, ¿me escribes la dirección?"]]}
],
en: [
  {t: "Coffee shop", ic: "☕", l: [["b", "Hi! What can I get you?", "¡Hola! ¿Qué te sirvo?"], ["yo", "Can I get an iced latte, please?", "¿Me das un latte frío, por favor?"], ["b", "Sure. What size?", "Claro. ¿De qué tamaño?"], ["yo", "Medium, with oat milk.", "Mediano, con leche de avena."], ["b", "Anything else?", "¿Algo más?"], ["yo", "That's it, thanks.", "Eso es todo, gracias."], ["b", "For here or to go?", "¿Para tomar aquí o para llevar?"], ["yo", "To go, please. Can I pay by card?", "Para llevar, por favor. ¿Puedo pagar con tarjeta?"]]},
  {t: "Llamada con una marca (UGC)", ic: "🤝", l: [["b", "Hi Saray, thanks for jumping on the call!", "Hola Saray, ¡gracias por conectarte a la llamada!"], ["yo", "Thanks for having me! I'm excited to learn more about the campaign.", "¡Gracias por invitarme! Me emociona saber más de la campaña."], ["b", "We're looking for three short videos for TikTok and Reels.", "Buscamos tres videos cortos para TikTok y Reels."], ["yo", "Great. What's the main message you want to get across?", "Genial. ¿Cuál es el mensaje principal que quieren transmitir?"], ["b", "That our app saves you time every morning.", "Que nuestra app te ahorra tiempo cada mañana."], ["yo", "I love that. I can show it in a day-in-my-life format.", "Me encanta. Puedo mostrarlo en formato de un día en mi vida."], ["b", "Perfect. What are your rates?", "Perfecto. ¿Cuáles son tus tarifas?"], ["yo", "I'll send you my rate card and portfolio by email today.", "Hoy te envío mi tarifario y mi portafolio por correo."]]},
  {t: "En el aeropuerto", ic: "✈️", l: [["b", "Good morning. Passport, please.", "Buenos días. Pasaporte, por favor."], ["yo", "Here you go.", "Aquí tiene."], ["b", "Are you checking any bags today?", "¿Va a documentar maletas hoy?"], ["yo", "Just one suitcase.", "Solo una maleta."], ["b", "Would you like a window or an aisle seat?", "¿Quiere ventana o pasillo?"], ["yo", "A window seat, if possible.", "Ventana, si es posible."], ["b", "Your gate is B12 and boarding starts at 9:40.", "Su puerta es la B12 y el abordaje empieza a las 9:40."], ["yo", "Thank you so much. Have a nice day!", "Muchas gracias. ¡Que tenga buen día!"]]},
  {t: "Entrevista de trabajo", ic: "💼", l: [["b", "So, tell me a little about yourself.", "Cuéntame un poco sobre ti."], ["yo", "I'm an engineering student passionate about digital marketing and AI.", "Soy estudiante de ingeniería apasionada por el marketing digital y la IA."], ["b", "Why do you want to work with us?", "¿Por qué quieres trabajar con nosotros?"], ["yo", "Because I admire how your brand connects with young people.", "Porque admiro cómo su marca conecta con la gente joven."], ["b", "What's your biggest strength?", "¿Cuál es tu mayor fortaleza?"], ["yo", "I'm creative and very organized when it comes to deadlines.", "Soy creativa y muy organizada con las fechas de entrega."], ["b", "Do you have any questions for us?", "¿Tienes alguna pregunta para nosotros?"], ["yo", "Yes, what would a typical day look like in this role?", "Sí, ¿cómo sería un día típico en este puesto?"]]},
  {t: "Conocer a alguien", ic: "💬", l: [["b", "Hey! I don't think we've met. I'm Alex.", "¡Hola! Creo que no nos conocemos. Soy Alex."], ["yo", "Nice to meet you, I'm Saray.", "Mucho gusto, soy Saray."], ["b", "Where are you from?", "¿De dónde eres?"], ["yo", "I'm from Colombia, but I'm studying in Mexico this semester.", "Soy de Colombia, pero este semestre estudio en México."], ["b", "That's awesome! How do you like it so far?", "¡Qué genial! ¿Qué tal te ha parecido hasta ahora?"], ["yo", "I love it. The food is amazing.", "Me encanta. La comida es increíble."], ["b", "We should hang out sometime.", "Deberíamos salir algún día."], ["yo", "Sure! Let me give you my Instagram.", "¡Claro! Te doy mi Instagram."]]},
  {t: "En el médico", ic: "🩺", l: [["b", "What seems to be the problem?", "¿Qué le pasa?"], ["yo", "I've had a headache for three days.", "Tengo dolor de cabeza desde hace tres días."], ["b", "Do you have any other symptoms?", "¿Tiene algún otro síntoma?"], ["yo", "I feel tired and a little dizzy.", "Me siento cansada y un poco mareada."], ["b", "Are you taking any medication?", "¿Está tomando algún medicamento?"], ["yo", "Just some vitamins.", "Solo unas vitaminas."], ["b", "I'll prescribe something and you should rest.", "Le voy a recetar algo y debería descansar."], ["yo", "How often should I take it?", "¿Cada cuánto lo debo tomar?"]]},
  {t: "Hotel", ic: "🏨", l: [["b", "Welcome! Do you have a reservation?", "¡Bienvenida! ¿Tiene reserva?"], ["yo", "Yes, it's under Ortega, for two nights.", "Sí, a nombre de Ortega, por dos noches."], ["b", "Great, here's your key. You're in room 305.", "Perfecto, aquí está su llave. Está en la habitación 305."], ["yo", "What time is breakfast?", "¿A qué hora es el desayuno?"], ["b", "From seven to ten in the restaurant.", "De siete a diez en el restaurante."], ["yo", "And what's the Wi-Fi password?", "¿Y cuál es la contraseña del wifi?"], ["b", "It's on the card with your key.", "Está en la tarjeta con su llave."], ["yo", "Perfect, thank you!", "¡Perfecto, gracias!"]]},
  {t: "Pedir ayuda en clase", ic: "📚", l: [["b", "Any questions before we move on?", "¿Alguna pregunta antes de continuar?"], ["yo", "Sorry, could you go over the last part again?", "Perdón, ¿podría repasar la última parte otra vez?"], ["b", "Sure, which part was unclear?", "Claro, ¿qué parte no quedó clara?"], ["yo", "I didn't quite get how the formula works.", "No entendí bien cómo funciona la fórmula."], ["b", "Let me show you an example.", "Déjame mostrarte un ejemplo."], ["yo", "That makes sense now, thanks!", "¡Ahora sí tiene sentido, gracias!"], ["b", "Don't forget the assignment is due Friday.", "No olviden que la tarea se entrega el viernes."], ["yo", "Can we submit it online?", "¿La podemos entregar en línea?"]]}
]};
const yoDe = l => CONVS[l].flatMap(c => c.l.filter(x => x[0] === "yo").map(x => x[1]));
function vConv() {
  const C = ui.idiConv, l = idC().activo, cv = CONVS[l][C.id], hasta = C.i, linea = cv.l[hasta];
  if (linea && linea[0] !== "yo" && !C.dicho?.[hasta]) { (C.dicho ||= {})[hasta] = 1; setTimeout(() => hablar(linea[1], l), 300); }
  const burbujas = cv.l.slice(0, hasta + (linea && linea[0] !== "yo" ? 1 : 0)).map(([q, f, t]) => `<div class="cv-b ${q === "yo" ? "yo" : ""}"><button class="ib" data-act="idi-oir" data-id="${esc(f)}">🔊</button><div><b>${esc(f)}</b>${C.trad ? `<small>${esc(t)}</small>` : ""}</div></div>`).join("");
  let abajo = "";
  if (!linea) abajo = `<div class="idi-card fin"><div class="idi-big">🎉</div><h2>¡Conversación completa!</h2><p>${C.ok} de ${cv.l.filter(x => x[0] === "yo").length} respuestas a la primera.</p><div class="fila-btn" style="justify-content:center"><button class="btn cl" data-act="idi-conv-todo">🔊 Escuchar toda</button><button class="btn am" data-act="idi-conv-salir">Otra conversación</button></div></div>`;
  else if (linea[0] === "yo") { const ops = C.ops ||= [linea[1], ...yoDe(l).filter(x => x !== linea[1]).sort(() => Math.random() - .5).slice(0, 2)].sort(() => Math.random() - .5);
    abajo = `<p class="sub">Tu turno. ¿Qué respondes? <span class="chip">${esc(linea[2])}</span></p><div class="idi-ops">${ops.map(o => `<button class="idi-op ${C.mal?.includes(o) ? "mal" : ""}" data-act="idi-conv-op" data-id="${esc(o)}">${esc(o)}</button>`).join("")}</div>`; }
  else abajo = `<button class="btn grande" data-act="idi-conv-sig">Continuar →</button>`;
  return `<section class="t s12 idi-sesion conv"><div class="idi-barra"><button class="btn cl mini" data-act="idi-conv-salir">✕</button><h2 style="margin:0;flex:1">${cv.ic} ${esc(cv.t)}</h2><button class="btn cl mini" data-act="idi-conv-trad">${C.trad ? "Ocultar" : "Ver"} traducción</button></div>
    <div class="cv-chat">${burbujas}</div>${abajo}</section>`;
}
{ const vi = vIdiomas; vIdiomas = () => { if (ui.idiConv) return vConv(); const l = idC().activo; cargarCorpus(l);
    const h = vi(); if (ui.idiS) return h; const total = mazo(l).length, q = (ui.idiQ || "").trim(), res = q.length > 1 ? mazo(l).filter(c => normal(c.f).includes(normal(q)) || normal(c.t).includes(normal(q))).slice(0, 30) : [];
    const extra = `<section class="t s6 vi idi-mas"><h2>🚀 Más práctica</h2><p>Tienes <b>${total.toLocaleString("es")}</b> frases reales para aprender${CORPUS[l] ? "" : " (cargando…)"}, ordenadas de fácil a difícil.</p>
      <div class="fila-btn"><button class="btn am" data-act="idi-mas" data-n="10">➕ 10 frases nuevas</button><button class="btn ro" data-act="idi-mas" data-n="25">➕ 25 nuevas</button></div><p class="sub">Puedes hacer tantas sesiones como quieras: si ya hiciste tus nuevas del día, la app te pone a repasar y suma más.</p></section>
    <section class="t s6 idi-convs"><h2>🗣️ Conversaciones</h2><p class="sub">Escucha y elige qué responderías. Situaciones reales.</p><div class="cv-lista">${CONVS[l].map((c, i) => `<button class="cv-item ${idC().convs?.[l + i] ? "hecha" : ""}" data-act="idi-conv" data-id="${i}">${c.ic} ${esc(c.t)}${idC().convs?.[l + i] ? " ✓" : ""}</button>`).join("")}</div></section>
    <section class="t s12"><h2>🔎 Buscar frases</h2><input id="idi-q" placeholder="Busca una palabra en ${LENGUAS[l].n.toLowerCase()} o en español (ej. «andare», «tarde»)" value="${esc(q)}" autocomplete="off">
      ${res.length ? `<ul class="lista idi-l">${res.map(c => `<li><button class="ib" data-act="idi-oir" data-id="${esc(c.f)}">🔊</button><span class="txt"><b>${esc(c.f)}</b><br><small>${esc(c.t)}</small></span><span class="chip">${esc(c.tema.split("·")[0])}</span></li>`).join("")}</ul>` : q.length > 1 ? `<p class="vacio">Sin resultados.</p>` : ""}
      <p class="sub" style="margin-top:10px">Frases de <a href="https://tatoeba.org" target="_blank" rel="noopener">Tatoeba</a> (licencia CC BY 2.0 FR), vía el Tatoeba Challenge de Helsinki-NLP.</p></section>`;
    const i = h.indexOf(`<section class="t s12"><h2>📚`); return i >= 0 ? h.slice(0, i) + extra + h.slice(i) : h + extra; }; VISTAS.idiomas = vIdiomas; }
document.addEventListener("input", e => { if (e.target.id !== "idi-q") return; ui.idiQ = e.target.value; clearTimeout(window.__tq); window.__tq = setTimeout(() => { const p = e.target.selectionStart; pintar(); const n = document.getElementById("idi-q"); if (n) { n.focus(); try { n.setSelectionRange(p, p); } catch {} } }, 350); });
// nuevos ejercicios: completar y dictado
{ const te = tarjetaEjercicio; tarjetaEjercicio = S => { const it = S.cola[S.i]; if (!it || !["completa", "dictado"].includes(it.tipo)) return te(S);
    const {c} = it, bAudio = `<button class="btn cl mini" data-act="idi-oir" data-id="${esc(c.f)}">🔊 Escuchar</button>`;
    if (it.tipo === "completa") { const ws = c.f.split(/\s+/), lim = w => w.replace(/[.,!?¿¡;:]/g, "");
      if (!S.cz) { let k = 0; ws.forEach((w, i) => { if (lim(w).length >= lim(ws[k]).length) k = i; }); const ok = lim(ws[k]).toLowerCase(), M = mazo(S.l), pool = [...new Set(M.slice(0, 3000).flatMap(x => x.f.split(/\s+/).map(w => lim(w).toLowerCase())).filter(w => w.length >= Math.max(3, ok.length - 2) && w.length <= ok.length + 3 && w.toLowerCase() !== ok.toLowerCase()))];
        const ops = [ok]; while (ops.length < 4 && pool.length) ops.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]); S.cz = {k, ok, ops: ops.sort(() => Math.random() - .5)}; }
      const fr = ws.map((w, i) => i === S.cz.k ? (S.resp ? `<u>${esc(w)}</u>` : `<span class="hueco">____</span>${esc(w.replace(/^[^.,!?¿¡;:]*/, ""))}`) : esc(w)).join(" ");
      return `<div class="idi-card"><small>✍️ Completa la frase</small><h2 class="idi-f"><span>${fr}</span></h2><p class="idi-t">${esc(c.t)}</p>
        <div class="idi-ops">${S.cz.ops.map(o => `<button class="idi-op ${S.resp ? (o === S.cz.ok ? "bien" : o === S.resp ? "mal" : "") : ""}" data-act="idi-cz" data-id="${esc(o)}" ${S.resp ? "disabled" : ""}>${esc(o)}</button>`).join("")}</div>${S.resp ? `${bAudio}<button class="btn grande" data-act="idi-sig">Siguiente →</button>` : ""}</div>`; }
    if (!S.sonó) { S.sonó = 1; setTimeout(() => hablar(c.f, S.l), 350); }
    const sim = S.dic != null ? simTexto(S.dic, c.f) : null;
    return `<div class="idi-card"><small>🎧 Dictado: escribe lo que oyes</small><div class="fila-btn" style="justify-content:center"><button class="btn ro" data-act="idi-oir" data-id="${esc(c.f)}">🔊 Otra vez</button><button class="btn cl mini" data-act="idi-lento">${ui.lento ? "🐢 Lento: sí" : "🐢 Lento"}</button></div>
      ${S.dic == null ? `<form class="idi-dic" data-form="idi-dic"><input name="r" id="idi-dic" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Escribe aquí…"><button class="btn">Comprobar</button></form><button class="btn cl mini" data-act="idi-dic-ver">No la entiendo, muéstrame</button>`
      : `<p class="${sim >= .85 ? "idi-ok" : "idi-mal"}">${sim >= .85 ? "¡Muy bien! 🎉" : sim >= .6 ? "¡Casi! 👏" : "Era:"}</p><h2 class="idi-f">${esc(c.f)}</h2><p class="idi-t">${esc(c.t)}</p>${S.dic ? `<p class="sub">Escribiste: ${esc(S.dic)}</p>` : ""}<button class="btn grande" data-act="idi-sig">Siguiente →</button>`}</div>`; }; }
const simTexto = (a, b) => { const x = normal(a).split(" "), y = normal(b).split(" "); if (!y.length) return 0; let ok = 0; const r = [...x]; y.forEach(w => { const i = r.indexOf(w); if (i >= 0) { ok++; r.splice(i, 1); } }); return ok / Math.max(y.length, x.length); };
FORM["idi-dic"] = d => { ui.idiS.dic = d.r || ""; };
{ const sg = ACT["idi-sig"]; ACT["idi-sig"] = el => { const S = ui.idiS, it = S?.cola[S.i]; if (!it) return sg(el);
    if (it.tipo === "completa") { const q = S.resp === S.cz.ok ? 4 : 1; S.cz = null; sigIdi(q); return; }
    if (it.tipo === "dictado") { const s = simTexto(S.dic || "", it.c.f), q = s >= .85 ? 5 : s >= .6 ? 3 : 1; S.dic = null; sigIdi(q); return; }
    return sg(el); }; }
Object.assign(ACT, {
  "idi-cz": el => { const S = ui.idiS; S.resp = el.dataset.id; if (S.resp === S.cz.ok) hablar(S.cola[S.i].c.f); },
  "idi-dic-ver": () => { ui.idiS.dic = ""; },
  "idi-mas": el => { ui.idiS = armarSesion(+el.dataset.n || 10); if (!ui.idiS.cola.length) { ui.idiS = null; aviso("Cargando frases… intenta en un segundo"); } },
  "idi-conv": el => { ui.idiConv = {id: +el.dataset.id, i: 0, ok: 0, trad: false}; },
  "idi-conv-salir": () => { try { speechSynthesis.cancel(); } catch {} ui.idiConv = null; },
  "idi-conv-trad": () => { ui.idiConv.trad = !ui.idiConv.trad; },
  "idi-conv-sig": () => { const C = ui.idiConv; C.i++; C.ops = null; C.mal = null; finConv(); },
  "idi-conv-op": el => { const C = ui.idiConv, l = idC().activo, cv = CONVS[l][C.id], ln = cv.l[C.i];
    if (el.dataset.id === ln[1]) { if (!C.mal?.length) C.ok++; hablar(ln[1], l); C.i++; C.ops = null; C.mal = null; const d = idC().dias[hoy()] ||= {seg: 0, n: 0, xp: 0}; d.xp += 8; d.n++; d.seg += 20; }
    else { (C.mal ||= []).push(el.dataset.id); }
    finConv(); },
  "idi-conv-todo": () => { const l = idC().activo, cv = CONVS[l][ui.idiConv.id]; try { speechSynthesis.cancel(); } catch {} cv.l.forEach(x => { const u = new SpeechSynthesisUtterance(x[1]); u.lang = LENGUAS[l].tts; u.rate = ui.lento ? .7 : .95; try { speechSynthesis.speak(u); } catch {} }); return false; }
});
function finConv() { const C = ui.idiConv, l = idC().activo, cv = CONVS[l][C.id]; if (C.i >= cv.l.length) { (idC().convs ||= {})[l + C.id] = 1; fiesta(50); } }

/* ===================== v24: paletas, horas en el calendario, menú desplegable, links UGC ===================== */
// ---------- menú ----------
const menuPref = () => { try { return JSON.parse(localStorage.getItem("hub:menu") || "{}"); } catch { return {}; } };
function grupoCerrado(g) { return !!(menuPref().cerrados || []).includes(g); }
function secOculta(id) { return !["inicio", "ajustes"].includes(id) && (db.ocultas || []).includes(id); }
ACT.grupo = el => { const m = menuPref(), c = new Set(m.cerrados || []); c.has(el.dataset.id) ? c.delete(el.dataset.id) : c.add(el.dataset.id); m.cerrados = [...c]; try { localStorage.setItem("hub:menu", JSON.stringify(m)); } catch {}
  if (masAbierto) { $mc.innerHTML = modalMas(); } else pintar(); return false; };
ACT["sec-ocultar"] = el => { const o = new Set(db.ocultas || []); o.has(el.dataset.id) ? o.delete(el.dataset.id) : o.add(el.dataset.id); db.ocultas = [...o]; };
// migración: voluntariados que no están en pausa
if (!db.volSinPausa) { db.volSinPausa = 1; (db.c?.volorgs || []).forEach(o => { if (["org-1", "org-2"].includes(o.id) && o.estado === "En pausa") o.estado = "Activo · sin tareas ahora"; }); }

// ---------- paletas ----------
const PALETAS = {
  original: {n: "Original", ic: "🌼", c: ["#FFE98A", "#FF8FB8", "#14213D", "#7B1E3A", "#FFFEF7", "#FFF6CC", "#FFE3EE", "#F4E4E9", "#E7EAF1"]},
  rosa: {n: "Todo rosadito", ic: "🌸", c: ["#FFC9DE", "#FF7EB3", "#5A1F3D", "#C2185B", "#FFF7FA", "#FFE8F1", "#FFD6E7", "#F9DCE8", "#F3E3EA"]},
  neutros: {n: "Neutros", ic: "☁️", c: ["#EADFCB", "#D7BBA9", "#3B3631", "#8B6F5C", "#FAF7F2", "#F4EDE1", "#F2E6DE", "#EDE4DC", "#ECE9E4"]},
  azul: {n: "Azules", ic: "🌊", c: ["#C4E4FF", "#7FB8F0", "#0F2A4A", "#1E5AA8", "#F6FAFF", "#E3F2FF", "#DCEBFB", "#DDE7F5", "#E5ECF4"]},
  lavanda: {n: "Lavanda", ic: "💜", c: ["#E6D9FF", "#B996FF", "#2E2348", "#6B4BB5", "#FBF9FF", "#F1EAFF", "#ECE3FF", "#E7E0F5", "#ECEAF2"]},
  menta: {n: "Menta", ic: "🌿", c: ["#D3F1D8", "#86CFA3", "#1E3A2F", "#2F7D4F", "#F7FCF8", "#E9F8EB", "#DDF2E5", "#E0EEE5", "#E6EDE9"]},
  atardecer: {n: "Atardecer", ic: "🧡", c: ["#FFD59E", "#FF9F80", "#3D2230", "#C04A3B", "#FFFAF4", "#FFEDD3", "#FFE0D6", "#F7DFDA", "#EFE6E6"]},
  cafe: {n: "Café y crema", ic: "☕", c: ["#F2D7A6", "#D9A78B", "#2B1D16", "#7A4A2E", "#FFFBF5", "#FAEEDC", "#F5E4DA", "#EFE2D9", "#EAE5E0"]}
};
const VARS_P = ["am", "ro", "ma", "vi", "cr", "am2", "ro2", "vi2", "ma2"];
function aplicarTema() { const p = (PALETAS[db.tema] || PALETAS.original).c, r = document.documentElement.style;
  VARS_P.forEach((k, i) => r.setProperty("--" + k, p[i])); Object.assign(PAL, {am: p[0], ro: p[1], ma: p[2], vi: p[3], cr: p[4]});
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", p[2]); }
aplicarTema();
ACT.tema = el => { db.tema = el.dataset.id; aplicarTema(); aviso(`Paleta «${PALETAS[db.tema].n}» ✨`); };
const muestra = (k, P) => `<button class="pal-op ${(db.tema || "original") === k ? "on" : ""}" data-act="tema" data-id="${k}" style="--a:${P.c[0]};--b:${P.c[1]};--c:${P.c[2]};--d:${P.c[3]};--e:${P.c[4]}"><span class="pal-sw"><i></i><i></i><i></i><i></i></span><b>${P.ic} ${P.n}</b></button>`;
{ const va = VISTAS.ajustes; VISTAS.ajustes = (...a) => `<section class="t s12 paletas" id="paletas"><h2>🎨 Colores de mi app</h2><p class="sub">Elige una paleta: cambia toda la app al instante y se guarda en tus dispositivos.</p><div class="pal-g">${Object.entries(PALETAS).map(([k, P]) => muestra(k, P)).join("")}</div></section>
  <section class="t s12"><h2>☰ Mi menú</h2><p class="sub">Oculta las secciones que no usas (no se borra nada; puedes volver a mostrarlas).</p><div class="chips">${SECC.filter(s => !["inicio", "ajustes"].includes(s[0])).map(([id, n, ic]) => `<button class="chip ${secOculta(id) ? "" : "am"}" data-act="sec-ocultar" data-id="${id}">${secOculta(id) ? "🙈" : "👁"} ${ic} ${n}</button>`).join("")}</div></section>` + va(...a); }
ACT["ir-paletas"] = () => { ir("ajustes"); setTimeout(() => document.getElementById("paletas")?.scrollIntoView({behavior: "smooth"}), 120); return false; };
{ const cab = document.querySelector("[data-act=buscar]") || document.querySelector(".cabecera > .btn-icono"); if (cab && !document.querySelector("[data-act=ir-paletas]")) cab.insertAdjacentHTML("beforebegin", `<button class="btn-icono btn-pal" data-act="ir-paletas" aria-label="Colores" title="Colores de mi app">🎨</button>`); }

// ---------- agenda: elegir de tal hora a tal hora ----------
const SLOTS = Array.from({length: 36}, (_, i) => `${String(6 + Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`);
const finSlot = h => masHora(h, 30) || "23:59";
function horasDia(d) {
  const R = ui.rango && ui.rango.d === d ? ui.rango : null, evs = evVis(d, d).filter(e => e.h);
  let extra = []; try { extra = itemsCal(d, d).filter(x => x.h && x.tipo !== "Eventos"); } catch {}
  const en = sl => evs.filter(e => e.h <= sl && sl < (e.hf || masHora(e.h))), sel = sl => R && R.a && (R.b ? sl >= R.a && sl < R.b : sl === R.a);
  const ahora = d === hoy() ? hora(new Date()) : null;
  const filas = SLOTS.map(sl => { const es = en(sl), ini = es.filter(e => e.h === sl || (e.h < sl && sl === SLOTS[0])), xs = extra.filter(x => x.h.slice(0, 2) === sl.slice(0, 2) && (x.h.slice(3) < "30") === sl.endsWith("00"));
    return `<button class="hr ${sl.endsWith("00") ? "en-punto" : ""} ${es.length ? "ocup" : ""} ${sel(sl) ? "sel" : ""} ${ahora && ahora >= sl && ahora < finSlot(sl) ? "ahora" : ""}" data-act="hr-sel" data-id="${sl}" style="${es[0] ? `--ec:${CATS_EV[es[0].cat] || PAL.ro}` : ""}">
      <span class="hr-h">${sl.endsWith("00") ? sl : ""}</span><span class="hr-c">${ini.map(e => `<b>${esc(e.t)}</b> <small>${rangoHora(e)}</small>`).join(" · ")}${xs.map(x => ` <em>${TIPOS_CAL[x.tipo]?.[0] || ""} ${esc(x.t)}</em>`).join("")}</span></button>`; }).join("");
  const form = R && R.a ? `<form class="f hr-form" data-form="hr-ev"><p class="hr-q">¿Qué vas a hacer de <b>${R.a}</b> a <b>${R.b || finSlot(R.a)}</b>?</p>
    <input name="t" placeholder="Ej. Grabar reels, clase, gym…" required autocomplete="off" id="hr-t"><select name="cat" aria-label="Categoría">${Object.keys(CATS_EV).map(c => `<option>${c}</option>`).join("")}</select>
    <div class="fila-btn"><button class="btn am">Añadir</button><button type="button" class="btn cl mini" data-act="hr-cancel">Cancelar</button></div><p class="sub">${R.b ? "Toca otra hora para cambiar el final." : "Toca la hora en que terminas (o añade así para 30 min)."}</p></form>` : "";
  return `<section class="t s4 horas-dia" id="horas-dia"><h2>🕒 Mi día por horas</h2><p class="sub">Toca la hora en que empiezas y luego la hora en que terminas.</p>${form}<div class="hr-lista">${filas}</div></section>`;
}
Object.assign(ACT, {
  "hr-sel": el => { const sl = el.dataset.id, d = ui.dia, R = ui.rango && ui.rango.d === d ? ui.rango : null;
    if (!R || !R.a || R.b && sl !== R.a) ui.rango = {d, a: sl, b: ""};
    else if (sl >= R.a) ui.rango.b = finSlot(sl); else ui.rango = {d, a: sl, b: finSlot(R.a)};
    setTimeout(() => { const t = document.getElementById("hr-t"); if (t && innerWidth > 700) t.focus(); document.querySelector(".hr-form")?.scrollIntoView({block: "nearest", behavior: "smooth"}); }, 50); },
  "hr-cancel": () => { ui.rango = null; }
});
FORM["hr-ev"] = d => { const R = ui.rango; if (!R) return; db.eventos.push({id: uid(), t: d.t.trim(), d: R.d, h: R.a, hf: R.b || finSlot(R.a), cat: d.cat, nota: ""}); ui.rango = null; aviso("Añadido a tu día ✓"); fiesta(20); };
{ const dt = diaTodo; diaTodo = d => dt(d) + horasDia(d); }

// ---------- UGC: mis links a la mano ----------
const LINKS_B = [["ig", "Instagram", "📸"], ["tt", "TikTok", "🎵"], ["li", "LinkedIn", "💼"], ["yt", "YouTube", "▶️"], ["port", "Portafolio UGC", "🗂️"], ["kit", "Media kit / tarifas", "💌"], ["mail", "Correo de trabajo", "✉️"], ["web", "Web / Linktree", "🌐"]];
const misLinks = () => db.misLinks ||= {port: "https://sarayortegaugc.my.canva.site"};
function tarjetaLinks() { const L = misLinks(), con = LINKS_B.filter(([k]) => L[k]);
  const txt = con.map(([k, n]) => `${n}: ${L[k]}`).join("\n");
  return `<section class="t s12 mis-links"><h2>🔗 Mis links a la mano <button class="btn cl mini" data-act="links-edit">${ui.linksEd ? "Listo" : "✎ Editar"}</button></h2>
    ${ui.linksEd ? `<form class="f fg" data-form="mis-links">${LINKS_B.map(([k, n, ic]) => `<label class="campo">${ic} ${n}<input name="${k}" value="${esc(L[k] || "")}" placeholder="${k === "mail" ? "tucorreo@…" : "https://…"}" inputmode="${k === "mail" ? "email" : "url"}"></label>`).join("")}<button class="btn am">Guardar links</button></form>`
    : con.length ? `<div class="lk-g">${con.map(([k, n, ic]) => `<div class="lk"><span class="lk-ic">${ic}</span><div class="lk-t"><b>${n}</b><small>${esc(L[k])}</small></div><button class="btn cl mini" data-act="copiar-txt" data-t="${esc(L[k])}">Copiar</button>${k !== "mail" ? `<a class="btn mini" href="${esc(/^https?:/.test(L[k]) ? L[k] : "https://" + L[k])}" target="_blank" rel="noopener">Abrir</a>` : ""}</div>`).join("")}</div>
      <div class="fila-btn" style="margin-top:10px"><button class="btn ro" data-act="copiar-txt" data-t="${esc(txt)}">📋 Copiar todos para enviar a una marca</button>${navigator.share ? `<button class="btn cl" data-act="links-compartir">Compartir</button>` : ""}</div>`
    : `<p class="vacio">Agrega tus links (Instagram, TikTok, LinkedIn, portafolio…) para copiarlos en un toque.</p>`}</section>`; }
ACT["links-edit"] = () => { ui.linksEd = !ui.linksEd; };
ACT["links-compartir"] = () => { const L = misLinks(); navigator.share?.({title: "Mis links", text: LINKS_B.filter(([k]) => L[k]).map(([k, n]) => `${n}: ${L[k]}`).join("\n")}).catch(() => {}); return false; };
FORM["mis-links"] = d => { const L = misLinks(); LINKS_B.forEach(([k]) => { L[k] = (d[k] || "").trim(); }); ui.linksEd = false; aviso("Links guardados ✓"); };
{ const vc = vColabs; vColabs = (...a) => tarjetaLinks() + vc(...a); VISTAS.colabs = vColabs; }

{ const pr = postRender; postRender = (...a) => { aplicarTema(); return pr(...a); }; }

/* ===================== v25: hábitos medibles (páginas, agua, minutos…) y gráficas ===================== */
const PLANT_H = [
  {t: "Leer", ic: "📖", u: "páginas", meta: 20, pasos: [1, 5, 10, 25], tipo: "leer"},
  {t: "Tomar agua", ic: "💧", u: "vasos", meta: 8, pasos: [1], tipo: "agua"},
  {t: "Trabajar en mi contenido", ic: "🎬", u: "min", meta: 60, pasos: [15, 30, 60]},
  {t: "Estudiar", ic: "📚", u: "min", meta: 45, pasos: [15, 25, 45]},
  {t: "Meditar", ic: "🧘‍♀️", u: "min", meta: 10, pasos: [5, 10, 20]},
  {t: "Caminar", ic: "🚶‍♀️", u: "pasos", meta: 8000, pasos: [1000, 2000, 5000]},
  {t: "Dormir bien", ic: "😴", u: "horas", meta: 8, pasos: [6, 7, 8], fijo: 1},
  {t: "Escribir mi libro", ic: "✍️", u: "palabras", meta: 500, pasos: [100, 250, 500]},
  {t: "Entrenar", ic: "🏋️‍♀️", u: "min", meta: 45, pasos: [20, 45, 60]},
  {t: "Practicar idiomas", ic: "🗣️", u: "min", meta: 10, pasos: [5, 10]}
];
const valH = (h, d = hoy()) => +(h.vals?.[d] || 0);
function ponerValor(h, v, d = hoy()) { h.vals ||= {}; v = Math.max(0, Math.round(v * 10) / 10); if (v) h.vals[d] = v; else delete h.vals[d];
  if (v >= h.med.meta) h.dias[d] = true; else delete h.dias[d]; }
const libroDe = h => h.libro && porId(col("libros"), h.libro) || col("libros").find(l => l.estado === "Leyendo");
function sumarH(h, n) { const antes = valH(h), meta = h.med.meta; ponerValor(h, h.med.fijo ? n : antes + n);
  if (h.med.tipo === "leer" && n > 0 && !h.med.fijo) { const l = libroDe(h); if (l) { l.pagina = Math.min(+l.paginas || 1e9, (+l.pagina || 0) + n); if (l.paginas && l.pagina >= +l.paginas) aviso(`¡Terminaste «${l.titulo}»! Márcalo como leído en Lecturas 📚`); } }
  if (antes < meta && valH(h) >= meta) { fiesta(40); aviso(`${h.med.ic} ¡Meta de hoy cumplida!`); } }
const rachaMeta = h => { let n = 0, d = hoy(); if (valH(h, d) < h.med.meta) d = masDias(d, -1); while (valH(h, d) >= h.med.meta) { n++; d = masDias(d, -1); } return n; };
function barrasSVG(h, n = 14) { const ds = Array.from({length: n}, (_, i) => masDias(hoy(), i - n + 1)), vs = ds.map(d => valH(h, d)), max = Math.max(h.med.meta, ...vs) * 1.1 || 1, W = 100 / n;
  return `<svg class="hb-svg" viewBox="0 0 100 40" preserveAspectRatio="none" aria-label="Últimos ${n} días">${vs.map((v, i) => `<rect x="${i * W + W * .15}" y="${40 - v / max * 38}" width="${W * .7}" height="${Math.max(v ? 1 : 0, v / max * 38)}" rx="1.2" class="${v >= h.med.meta ? "ok" : ""} ${ds[i] === hoy() ? "hoy" : ""}"><title>${fCorta(ds[i])}: ${v} ${h.med.u}</title></rect>`).join("")}<line x1="0" x2="100" y1="${40 - h.med.meta / max * 38}" y2="${40 - h.med.meta / max * 38}" class="mline"/></svg>
    <div class="hb-dias">${ds.filter((_, i) => i % 2 === 1).map(d => `<span>${fecha(d).toLocaleDateString("es", {weekday: "narrow"})}${+d.slice(8)}</span>`).join("")}</div>`; }
function statsH(h) { const ds = Object.keys(h.vals || {}), sem = Array.from({length: 7}, (_, i) => valH(h, masDias(hoy(), -i))).reduce((a, b) => a + b, 0), mes = ds.filter(d => d.startsWith(hoy().slice(0, 7))).reduce((a, d) => a + valH(h, d), 0);
  const prom = ds.length ? Math.round(ds.reduce((a, d) => a + valH(h, d), 0) / ds.length * 10) / 10 : 0, mejor = ds.reduce((m, d) => Math.max(m, valH(h, d)), 0);
  return {sem, mes, prom, mejor, racha: rachaMeta(h)}; }
function tarjetaMedible(h) {
  const M = h.med, v = valH(h), p = Math.min(100, pct(v, M.meta)), S = statsH(h), ok = v >= M.meta;
  let centro;
  if (M.tipo === "agua") centro = `<div class="agua">${Array.from({length: Math.max(M.meta, Math.ceil(v))}, (_, i) => `<button class="vaso ${i < v ? "lleno" : ""}" data-act="hab-set" data-id="${h.id}" data-v="${i < v && i === Math.ceil(v) - 1 ? i : i + 1}" aria-label="Vaso ${i + 1}"><span style="--f:${i < v ? 100 : 0}%"></span></button>`).join("")}</div>
    <p class="hm-num"><b>${v}</b> de ${M.meta} vasos${ok ? " 💧✨" : ""}</p>`;
  else centro = `<div class="hm-ring" style="--p:${p}"><div><b>${v.toLocaleString("es")}</b><small>de ${M.meta.toLocaleString("es")} ${esc(M.u)}</small></div></div>`;
  const l = M.tipo === "leer" ? libroDe(h) : null;
  const libro = M.tipo === "leer" ? (l ? `<div class="hm-libro">${l.portada ? `<img src="${esc(l.portada)}" alt="">` : `<span class="hm-lomo">📕</span>`}<div><b>${esc(l.titulo)}</b><small>${l.paginas ? `Página ${+l.pagina || 0} de ${l.paginas}` : `Página ${+l.pagina || 0}`}</small>${l.paginas ? `<div class="barra-p"><div style="width:${pct(+l.pagina || 0, +l.paginas)}%"></div></div>` : ""}</div>
      <select data-hab-libro="${h.id}" aria-label="Libro">${col("libros").filter(x => x.estado === "Leyendo" || x.id === l.id).map(x => `<option value="${x.id}" ${x.id === l.id ? "selected" : ""}>${esc(x.titulo)}</option>`).join("")}</select></div>`
      : `<p class="sub">Marca un libro como «Leyendo» en Lecturas y aquí verás cómo avanzas.</p>`) : "";
  return `<div class="hab-card med ${ok ? "hecho" : ""}" style="--hc:${h.color || PAL.ro}"><div class="hab-top"><div><b>${M.ic} ${esc(h.t)}</b>${h.identidad ? `<small class="hab-id">🪪 ${esc(h.identidad)}</small>` : ""}</div><span class="chip ${S.racha ? "am" : ""}">🔥 ${S.racha} ${S.racha === 1 ? "día" : "días"}</span></div>
    ${libro}<div class="hm-centro">${centro}<div class="hm-btns">${M.tipo === "agua" ? `<button class="btn ro" data-act="hab-mas" data-id="${h.id}" data-n="1">+1 vaso</button><button class="btn cl mini" data-act="hab-mas" data-id="${h.id}" data-n="-1">−1</button>`
      : M.fijo ? M.pasos.map(n => `<button class="btn ${v === n ? "am" : "cl"} mini" data-act="hab-mas" data-id="${h.id}" data-n="${n}">${n} ${esc(M.u)}</button>`).join("")
      : M.pasos.map(n => `<button class="btn ${n === M.pasos[0] ? "ro" : "cl"} mini" data-act="hab-mas" data-id="${h.id}" data-n="${n}">+${n.toLocaleString("es")}</button>`).join("")}
      <form class="hm-f" data-form="hab-val" data-id="${h.id}"><input name="n" type="number" step="any" min="0" inputmode="decimal" placeholder="${M.fijo ? "¿Cuántas?" : "Otra cantidad"}" aria-label="Cantidad"><button class="btn mini">${M.fijo ? "Guardar" : "Sumar"}</button></form>
      ${v && !M.fijo && M.tipo !== "agua" ? `<button class="enlace-b" data-act="hab-set" data-id="${h.id}" data-v="0">Borrar lo de hoy</button>` : ""}</div></div>
    ${barrasSVG(h)}
    <div class="hm-stats"><span><b>${S.sem.toLocaleString("es")}</b> esta semana</span><span><b>${S.mes.toLocaleString("es")}</b> este mes</span><span><b>${S.prom}</b> promedio/día</span><span><b>${S.mejor.toLocaleString("es")}</b> mejor día</span></div>
    <details ${ui.habEd === h.id ? "open" : ""}><summary>Meta y estrategia</summary><form class="f fg" data-form="hab-med" data-id="${h.id}"><label class="campo">Unidad<input name="u" value="${esc(M.u)}"></label><label class="campo">Meta diaria<input name="meta" type="number" step="any" min="0.1" value="${M.meta}"></label><button class="btn mini">Guardar meta</button></form>${formEstrategia(h, "crear")}</details></div>`;
}
{ const tc = tarjetaCrear; tarjetaCrear = h => h.med ? tarjetaMedible(h) : tc(h).replace(`<details ${ui.habEd === h.id ? "open" : ""}><summary>Mi estrategia</summary>`, `<details ${ui.habEd === h.id ? "open" : ""}><summary>Mi estrategia</summary><form class="f fg" data-form="hab-med" data-id="${h.id}"><p class="sub full">¿Quieres medirlo con números? (páginas, minutos, vasos…)</p><label class="campo">Unidad<input name="u" placeholder="minutos"></label><label class="campo">Meta diaria<input name="meta" type="number" step="any" min="0.1" placeholder="30"></label><button class="btn mini">Medir con números</button></form>`); }
function plantillasH() { const ya = new Set(db.habitos.map(h => h.t.toLowerCase()));
  return `<div class="hab-plant"><p class="sub">Agrega en un toque:</p>${PLANT_H.filter(p => !ya.has(p.t.toLowerCase())).map(p => `<button class="chip" data-act="hab-plant" data-id="${p.t}">${p.ic} ${p.t}</button>`).join("")}</div>`; }
function habGraficas() {
  const hs = db.habitos; if (!hs.length) return `<section class="t s12"><p class="vacio">Agrega hábitos para ver tus gráficas.</p></section>`;
  const N = 84, ds = Array.from({length: N}, (_, i) => masDias(hoy(), i - N + 1)), ini = (fecha(ds[0]).getDay() + 6) % 7;
  const nivel = (h, d) => h.med ? Math.min(4, Math.ceil(valH(h, d) / h.med.meta * 4)) : h.dias[d] ? 4 : 0;
  const mapa = h => `<div class="hm-mapa">${Array.from({length: ini}, () => `<i class="nada"></i>`).join("")}${ds.map(d => `<i class="n${nivel(h, d)} ${d === hoy() ? "hoy" : ""}" title="${fCorta(d)}${h.med ? ": " + valH(h, d) + " " + h.med.u : h.dias[d] ? ": ✓" : ""}"></i>`).join("")}</div>`;
  const tot = ds.slice(-30).map(d => hs.filter(h => h.dias[d]).length), cumpl = pct(tot.reduce((a, b) => a + b, 0), hs.length * 30);
  return `<section class="t s12 hg-hero"><h2>📊 Mis últimos 30 días</h2><div class="hg-big"><div class="hm-ring grande" style="--p:${cumpl}"><div><b>${cumpl}%</b><small>cumplido</small></div></div>
      <div class="hg-lista">${hs.map(h => { const n = ds.slice(-30).filter(d => h.dias[d]).length; return `<div class="hg-f"><span>${h.med?.ic || "✔"} ${esc(h.t)}</span><div class="barra-p"><div style="width:${pct(n, 30)}%;background:${h.color || PAL.ro}"></div></div><b>${n}/30</b></div>`; }).join("")}</div></div></section>
    ${hs.map(h => `<section class="t s6 hg-c"><h2>${h.med?.ic || "✔"} ${esc(h.t)}</h2>${h.med ? `<div class="fig" style="height:180px"><canvas id="ch-hab-${h.id}"></canvas></div>` : ""}<p class="sub">Últimas 12 semanas</p>${mapa(h)}
      ${h.med ? (() => { const S = statsH(h); return `<div class="hm-stats"><span><b>${S.mes.toLocaleString("es")}</b> ${esc(h.med.u)} este mes</span><span><b>${S.prom}</b> promedio</span><span><b>${S.mejor.toLocaleString("es")}</b> mejor día</span><span>🔥 <b>${S.racha}</b> racha</span></div>`; })() : `<p class="sub">🔥 Racha: ${rachaDias(h)} días · mejor semana: ${hechosSemana(h)}/${metaH(h)}</p>`}</section>`).join("")}`;
}
{ const m0 = MONTAR.habitos; MONTAR.habitos = () => { m0?.(); if (!window.Chart) return; db.habitos.filter(h => h.med).forEach(h => { const c = document.getElementById("ch-hab-" + h.id); if (!c) return;
    const ds = Array.from({length: 30}, (_, i) => masDias(hoy(), i - 29));
    charts.push(new Chart(c, {data: {labels: ds.map(d => +d.slice(8)), datasets: [{type: "bar", label: h.med.u, data: ds.map(d => valH(h, d)), backgroundColor: ds.map(d => valH(h, d) >= h.med.meta ? PAL.vi : PAL.am), borderColor: PAL.ma, borderWidth: 1, borderRadius: 6},
      {type: "line", label: "Meta", data: ds.map(() => h.med.meta), borderColor: PAL.ma, borderDash: [5, 4], pointRadius: 0, borderWidth: 1.5}]}, options: {maintainAspectRatio: false, plugins: {legend: {display: false}}, scales: {y: {beginAtZero: true}}}})); }); }; }
Object.assign(ACT, {
  "hab-mas": el => { const h = porId(db.habitos, el.dataset.id); if (h?.med) sumarH(h, +el.dataset.n); },
  "hab-set": el => { const h = porId(db.habitos, el.dataset.id); if (h?.med) { const a = valH(h); ponerValor(h, +el.dataset.v); if (a < h.med.meta && valH(h) >= h.med.meta) { fiesta(40); aviso(`${h.med.ic} ¡Meta de hoy cumplida!`); } } },
  "hab-plant": el => { const P = PLANT_H.find(p => p.t === el.dataset.id); if (!P) return; db.habitos.push({id: uid(), t: P.t, meta: 7, color: HCOL[db.habitos.length % HCOL.length], dias: {}, vals: {}, med: {u: P.u, meta: P.meta, ic: P.ic, pasos: P.pasos, tipo: P.tipo, fijo: P.fijo}}); aviso(`${P.ic} ${P.t} agregado`); }
});
Object.assign(FORM, {
  "hab-val": (d, f) => { const h = porId(db.habitos, f.dataset.id), n = parseFloat(String(d.n).replace(",", ".")); if (h?.med && !isNaN(n)) sumarH(h, n); },
  "hab-med": (d, f) => { const h = porId(db.habitos, f.dataset.id), m = parseFloat(String(d.meta).replace(",", ".")); if (!h || !(m > 0)) return; h.med ||= {ic: "✔", pasos: [], tipo: ""}; h.med.u = (d.u || "veces").trim(); h.med.meta = m;
    if (!h.med.pasos.length) h.med.pasos = [...new Set([1, Math.round(m / 4), Math.round(m / 2)].filter(x => x > 0))]; h.vals ||= {}; aviso("Meta guardada ✓"); }
});
document.addEventListener("change", e => { const id = e.target.dataset?.habLibro; if (!id) return; const h = porId(db.habitos, id); if (h) { h.libro = e.target.value; guardar(); pintar(); } });

/* ===================== v25: Metas – cuadrícula 9×9 (mandala) ===================== */
const manDe = m => { const x = m.mandala ||= {}; x.p ||= Array(8).fill(""); x.a ||= Array.from({length: 8}, () => Array(8).fill("")); x.ok ||= {}; return x; };
const EJ_100K = {p: ["Constancia", "Series y formatos", "Calidad del contenido", "Historias y comunidad", "Colaboraciones", "Métricas", "Marca personal", "Energía y organización"],
  a: [["Subir mínimo 3 veces por semana", "Calendario de contenido mensual", "Grabar en bloque los domingos", "Tener 5 videos de reserva", "Publicar a la misma hora", "Checklist antes de publicar", "No fallar dos semanas seguidas", "Revisar el plan cada lunes"],
    ["Crear una serie semanal", "Formato fijo de tutorial de IA", "Serie «un día conmigo»", "Carruseles educativos", "Reels con tendencia + mi tema", "Videos de 30–45 s", "Partes 1, 2, 3 para enganchar", "Lives una vez al mes"],
    ["Ganchos de 3 segundos", "Buena luz y audio", "Subtítulos siempre", "Guion antes de grabar", "Portadas bonitas para el feed", "Editar con ritmo", "Un CTA claro", "Aprender de los mejores 3 videos"],
    ["Historias al menos 5 veces por semana", "Encuestas y cajas de preguntas", "Responder todos los comentarios", "Contestar DMs en 24 h", "Mostrar mi día a día", "Compartir logros y procesos", "Crear canal de difusión", "Agradecer a mi comunidad"],
    ["2 colaboraciones con creadoras al mes", "Lista de 20 creadoras afines", "Proponer reels en colaboración", "Participar en retos", "Entrevistas o podcasts", "Marcas UGC que me compartan", "Comunidades y grupos", "Eventos y networking"],
    ["Revisar métricas cada domingo", "Anotar los 3 mejores posts", "Medir retención y guardados", "Probar 1 cosa nueva por semana", "Mejor horario según datos", "Meta mensual de seguidores", "Comparar mes a mes", "Ajustar pilares según resultados"],
    ["Bio clara con propuesta de valor", "Paleta y estética definidas", "Contar mi historia", "Pilares de contenido claros", "Portafolio actualizado", "Link en bio útil", "Mostrar mi cara y mi voz", "Ser consistente en el tono"],
    ["Bloques de tiempo para crear", "Descansar sin culpa", "Batching de edición", "Plantillas en Canva", "Banco de ideas siempre lleno", "Dormir bien antes de grabar", "Celebrar avances pequeños", "Pedir ayuda cuando haga falta"]]};
// posiciones: centro de cada bloque = 4; los 8 alrededor en este orden
const ORD = [0, 1, 2, 5, 8, 7, 6, 3];
function celdaMan(m, X, b, k) { // b = bloque 0..8, k = celda 0..8
  if (b === 4) { if (k === 4) return {t: m.t, tipo: "meta"}; const i = ORD.indexOf(k); return {t: X.p[i], tipo: "pilar", i}; }
  const pi = ORD.indexOf(b); if (k === 4) return {t: X.p[pi], tipo: "pilar2", i: pi}; const j = ORD.indexOf(k); return {t: X.a[pi][j], tipo: "accion", i: pi, j};
}
function bloqueMan(m, X, b, grande) {
  const tono = ["#FFE3EE", "#FFF6CC", "#E7EAF1", "#F4E4E9", "#fff", "#FFE3EE", "#FFF6CC", "#E7EAF1", "#F4E4E9"];
  return `<div class="man-b ${b === 4 ? "centro" : ""}" style="--bt:${b === 4 ? "var(--am)" : `var(--${["ro2", "am2", "ma2", "vi2"][ORD.indexOf(b) % 4]})`}">${Array.from({length: 9}, (_, k) => { const c = celdaMan(m, X, b, k), id = `${b}-${k}`, ok = c.tipo === "accion" && X.ok[`${c.i}-${c.j}`], sel = ui.manSel === id;
    return `<button class="man-c ${c.tipo} ${ok ? "ok" : ""} ${sel ? "sel" : ""} ${c.t ? "" : "vacia"}" data-act="man-cel" data-id="${id}" ${c.tipo === "pilar" && !grande ? `data-foco="${c.i}"` : ""}>${c.tipo === "meta" ? `<b>${emM(m)} ${esc(c.t)}</b>` : c.t ? esc(c.t) : c.tipo === "accion" ? "+ acción" : "+ pilar"}${ok ? "<i>✓</i>" : ""}</button>`; }).join("")}</div>`;
}
function metasMandala() {
  if (!db.metas.length) return `<section class="t s12"><p class="vacio">Primero crea una meta en «Mi visión».</p></section>`;
  const m = porId(db.metas, ui.manMeta) || db.metas[0], X = manDe(m), todas = X.a.flat().filter(Boolean).length, hechas = Object.values(X.ok).filter(Boolean).length;
  const movil = innerWidth < 760, modo = ui.manModo || (movil ? "partes" : "completa"), foco = ui.manFoco;
  let grid;
  if (modo === "completa") grid = `<div class="man-grid">${Array.from({length: 9}, (_, b) => bloqueMan(m, X, b, true)).join("")}</div>`;
  else if (foco == null) grid = `<p class="sub" style="text-align:center">Toca un pilar para ver sus 8 acciones.</p><div class="man-uno">${bloqueMan(m, X, 4, false)}</div>`;
  else grid = `<div class="fila-btn" style="justify-content:center"><button class="btn cl mini" data-act="man-foco" data-id="">← Volver a la meta</button>${[...Array(8).keys()].map(i => `<button class="chip ${i === foco ? "am" : ""}" data-act="man-foco" data-id="${i}">${i + 1}</button>`).join("")}</div><div class="man-uno">${bloqueMan(m, X, ORD[foco], true)}</div>`;
  const S = ui.manSel ? (() => { const [b, k] = ui.manSel.split("-").map(Number); return celdaMan(m, X, b, k); })() : null;
  const editor = S && S.tipo !== "meta" ? `<form class="f man-ed" data-form="man-ed"><label class="campo full">${S.tipo === "accion" ? `Acción ${S.j + 1} del pilar «${esc(X.p[S.i] || "sin nombre")}»` : `Pilar ${S.i + 1} (lo que necesitas para lograr tu meta)`}<input name="t" value="${esc(S.t || "")}" placeholder="${S.tipo === "accion" ? "Ej. Subir mínimo 3 veces por semana" : "Ej. Constancia"}" id="man-t" autocomplete="off"></label>
    <div class="fila-btn full"><button class="btn am">Guardar</button>${S.tipo === "accion" && S.t ? `<button type="button" class="btn ${X.ok[`${S.i}-${S.j}`] ? "cl" : "ro"}" data-act="man-ok">${X.ok[`${S.i}-${S.j}`] ? "Desmarcar" : "✓ La estoy cumpliendo"}</button><button type="button" class="btn cl" data-act="man-accion">→ Pasar a acciones de la meta</button>` : ""}<button type="button" class="btn cl mini" data-act="man-cerrar">Cerrar</button></div></form>` : "";
  return `<section class="t s12 man-t"><div class="man-cab"><div><h2>🧩 Cuadrícula 9×9 de mi meta</h2><p class="sub">En el centro tu sueño; alrededor, los 8 pilares que necesitas; y cada pilar se abre en 8 acciones concretas.</p></div>
      <select data-man-meta aria-label="Meta">${db.metas.map(x => `<option value="${x.id}" ${x.id === m.id ? "selected" : ""}>${emM(x)} ${esc(x.t)}</option>`).join("")}</select></div>
    <div class="fila-btn"><span class="chip am">${X.p.filter(Boolean).length}/8 pilares</span><span class="chip ro">${todas}/64 acciones</span><span class="chip">${hechas} en marcha</span>
      <button class="btn cl mini" data-act="man-modo" data-id="${modo === "completa" ? "partes" : "completa"}">${modo === "completa" ? "🔍 Ver por partes" : "🔳 Ver completa"}</button>${!X.p.some(Boolean) ? `<button class="btn cl mini" data-act="man-ejemplo">✨ Usar ejemplo (100k seguidores)</button>` : ""}<button class="btn cl mini" data-act="man-imprimir">🖨️ Imprimir</button></div>
    ${editor}${grid}</section>`;
}
Object.assign(ACT, {
  "man-cel": el => { const [b, k] = el.dataset.id.split("-").map(Number); if (el.dataset.foco != null && (ui.manModo || (innerWidth < 760 ? "partes" : "completa")) === "partes") { ui.manFoco = +el.dataset.foco; ui.manSel = null; return; }
    if (b === 4 && k === 4) { metaAbierta = (porId(db.metas, ui.manMeta) || db.metas[0]).id; return; }
    ui.manSel = el.dataset.id; setTimeout(() => { const t = document.getElementById("man-t"); t?.focus(); t?.scrollIntoView({block: "center", behavior: "smooth"}); }, 60); },
  "man-foco": el => { ui.manFoco = el.dataset.id === "" ? null : +el.dataset.id; ui.manSel = null; },
  "man-modo": el => { ui.manModo = el.dataset.id; ui.manFoco = null; },
  "man-cerrar": () => { ui.manSel = null; },
  "man-ok": () => { const m = porId(db.metas, ui.manMeta) || db.metas[0], X = manDe(m), [b, k] = ui.manSel.split("-").map(Number), c = celdaMan(m, X, b, k), key = `${c.i}-${c.j}`; X.ok[key] = !X.ok[key]; if (X.ok[key]) fiesta(25); },
  "man-accion": () => { const m = porId(db.metas, ui.manMeta) || db.metas[0], X = manDe(m), [b, k] = ui.manSel.split("-").map(Number), c = celdaMan(m, X, b, k);
    if (c.t && !m.acciones.some(a => a.t === c.t)) { m.acciones.push({id: uid(), t: c.t, hecha: false}); aviso("Agregada a las acciones de tu meta ✓"); } else aviso("Ya estaba en tus acciones"); },
  "man-ejemplo": () => { const m = porId(db.metas, ui.manMeta) || db.metas[0], X = manDe(m); X.p = [...EJ_100K.p]; X.a = EJ_100K.a.map(r => [...r]); aviso("Ejemplo cargado: cámbialo a tu medida ✨"); },
  "man-imprimir": () => { ui.manModo = "completa"; pintar(); setTimeout(() => print(), 300); return false; }
});
FORM["man-ed"] = d => { const m = porId(db.metas, ui.manMeta) || db.metas[0], X = manDe(m), [b, k] = ui.manSel.split("-").map(Number), c = celdaMan(m, X, b, k), t = (d.t || "").trim();
  if (c.tipo === "accion") X.a[c.i][c.j] = t; else X.p[c.i] = t; ui.manSel = null; };
document.addEventListener("change", e => { if (e.target.matches?.("select[data-man-meta]")) { ui.manMeta = e.target.value; ui.manSel = null; ui.manFoco = null; pintar(); } });
{ const vm2 = vMetas; vMetas = () => { const S = ["Mi visión", "Cuadrícula 9×9", "Línea de tiempo", "Plan y mapa"]; if (subDe("metas", S) === "Cuadrícula 9×9") return subtabs("metas", S) + metasMandala();
    return vm2().replace(/<nav class="subtabs"[^]*?<\/nav>/, subtabs("metas", S)); }; VISTAS.metas = vMetas; }

/* ===================== v25: Universidad ↔ Agenda en los dos sentidos ===================== */
const TIPO_RX = [[/parcial/i, "Parcial"], [/final/i, "Final"], [/quiz|quices/i, "Quiz"], [/examen|exam/i, "Examen"], [/proyecto/i, "Proyecto"], [/exposici|presentaci/i, "Exposición"], [/laboratorio|\blab\b|práctica/i, "Laboratorio"], [/lectura|leer/i, "Lectura"], [/tarea|entrega|taller|trabajo|ensayo|informe/i, "Tarea"]];
const tipoUni = t => (TIPO_RX.find(([r]) => r.test(t)) || [])[1];
const materiaDe = t => { const n = sinTilde(t.toLowerCase()); return col("materias").find(m => m.nombre && n.includes(sinTilde(m.nombre.toLowerCase())))?.nombre || col("materias").find(m => m.nombre && sinTilde(m.nombre.toLowerCase()).split(/\s+/).some(w => w.length > 4 && n.includes(w)))?.nombre; };
// un evento de la agenda que es de la universidad (categoría Escuela, o menciona una materia y dice parcial/tarea/…) se vuelve examen o tarea
function eventoAUni(e) { if (!e || !e.t) return false; const tipo = tipoUni(e.t), mat = materiaDe(e.t); if (!tipo || (e.cat !== "Escuela" && !mat)) return false;
  col("evals").push({id: uid(), creado: hoy(), titulo: e.t, materia: mat || "General", tipo, fecha: e.d, hora: e.h || "", estado: "Pendiente", deAgenda: 1});
  db.eventos = db.eventos.filter(x => x.id !== e.id); aviso(`🎓 Guardado en Universidad como ${tipo.toLowerCase()}${mat ? " de " + mat : ""}`); return true; }
for (const k of ["evento", "hr-ev"]) { const f0 = FORM[k]; FORM[k] = (d, f) => { const n = db.eventos.length; const r = f0(d, f); if (db.eventos.length > n) eventoAUni(db.eventos[db.eventos.length - 1]); return r; }; }
// en Universidad: clases y eventos de la agenda marcados como Escuela
{ const vu = vUni; vUni = (...a) => { const h = vu(...a), evs = db.eventos.filter(e => e.cat === "Escuela" && e.d >= hoy()).sort((x, y) => (x.d + (x.h || "")).localeCompare(y.d + (y.h || ""))).slice(0, 10);
    const bloque = `<section class="t s12 uni-ag"><h2>📅 De mi agenda <span class="sub">Eventos con categoría «Escuela». Si es un examen o tarea, conviértelo y entra a tus notas y fechas.</span></h2>
      ${evs.length ? `<ul class="lista">${evs.map(e => `<li><span class="chip">${fCorta(e.d)}${e.h ? " · " + e.h : ""}</span><span class="txt">${esc(e.t)}${materiaDe(e.t) ? `<br><span class="sub">${esc(materiaDe(e.t))}</span>` : ""}</span><button class="btn cl mini" data-act="uni-conv" data-id="${e.id}">→ Examen o tarea</button></li>`).join("")}</ul>`
        : `<p class="vacio">Cuando agregues en la Agenda algo de la universidad (categoría Escuela) aparecerá aquí. Si escribes «Parcial de Cálculo» o «Entrega taller», se guarda solo como examen o tarea.</p>`}</section>`;
    return h + bloque; }; VISTAS.uni = vUni; }
ACT["uni-conv"] = el => { const e = porId(db.eventos, el.dataset.id); if (!e) return; if (!eventoAUni({...e, cat: "Escuela", t: tipoUni(e.t) ? e.t : "Tarea: " + e.t})) return; };

/* ===================== v26: ajedrez más fluido + finales ===================== */
// motor: rey al centro en finales y "mop-up" (empujar al rey rival al borde cuando se va ganando)
const KEND = [-50,-40,-30,-20,-20,-30,-40,-50,-30,-20,-10,0,0,-10,-20,-30,-30,-10,20,30,30,20,-10,-30,-30,-10,30,40,40,30,-10,-30,-30,-10,30,40,40,30,-10,-30,-30,-10,20,30,30,20,-10,-30,-30,-30,0,0,0,0,-30,-30,-50,-30,-30,-30,-30,-30,-30,-50];
evaluar = function (ch) { let s = 0, mat = {w: 0, b: 0}, rey = {}; const b = ch.board(), ps = [];
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { const x = b[r][c]; if (!x) continue; ps.push([x, r, c]); if (x.type === "k") rey[x.color] = [r, c]; else if (x.type !== "p") mat[x.color] += VAL[x.type]; }
  const fin = mat.w + mat.b <= 2000 || (!ps.some(([x]) => x.type === "q"));
  for (const [x, r, c] of ps) { const i = x.color === "w" ? r * 8 + c : (7 - r) * 8 + c; s += (x.color === "w" ? 1 : -1) * (VAL[x.type] + (x.type === "k" && fin ? KEND[i] : PST[x.type][i])); }
  if (fin && rey.w && rey.b) { const dif = s; if (Math.abs(dif) > 350) { const pierde = dif > 0 ? "b" : "w", [r, c] = rey[pierde], cen = Math.max(3 - r, r - 4) + Math.max(3 - c, c - 4), dk = Math.abs(rey.w[0] - rey.b[0]) + Math.abs(rey.w[1] - rey.b[1]);
    s += (dif > 0 ? 1 : -1) * (cen * 12 + (14 - dk) * 5); } }
  return ch.turn() === "w" ? s : -s; };
// repintar solo el tablero (mucho más rápido que toda la página)
function pintarAz() { const z = document.querySelector(".az-zona"); if (z && actual === "ajedrez" && ui.az && ui.az.modo !== "menu" && $modal.hidden) { const y = scrollY; z.outerHTML = zonaTablero(); scrollTo(0, y); } else pintar(); }
// arrastrar y soltar piezas
{ let ini = null, fantasma = null, arrastro = false;
  document.addEventListener("pointerdown", e => { const sq = e.target.closest?.(".tablero-az .sq"); if (!sq || !ui.az || !sq.querySelector(".pz")) return; ini = {sq: sq.dataset.id, x: e.clientX, y: e.clientY, el: sq}; arrastro = false; });
  document.addEventListener("pointermove", e => { if (!ini) return; if (!arrastro && Math.hypot(e.clientX - ini.x, e.clientY - ini.y) < 8) return;
    if (!arrastro) { arrastro = true; const pz = ini.el.querySelector(".pz"), r = ini.el.getBoundingClientRect(); fantasma = pz.cloneNode(true); fantasma.className += " az-fantasma"; fantasma.style.width = r.width + "px"; fantasma.style.height = r.height + "px"; fantasma.style.fontSize = getComputedStyle(pz).fontSize; document.body.appendChild(fantasma); pz.style.opacity = ".3";
      if (ui.az.sel !== ini.sq) clicCasilla(ini.sq); }
    fantasma.style.left = e.clientX + "px"; fantasma.style.top = e.clientY + "px"; e.preventDefault(); }, {passive: false});
  document.addEventListener("pointerup", e => { if (!ini) return; const a = arrastro, de = ini.sq; ini = null; if (fantasma) { fantasma.remove(); fantasma = null; } if (!a) return;
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest?.(".tablero-az .sq"); arrastro = false; window.__azNoClic = Date.now();
    if (el && el.dataset.id !== de) { if (ui.az.sel !== de) ui.az.sel = de; clicCasilla(el.dataset.id); } else pintarAz(); });
  document.addEventListener("click", e => { if (window.__azNoClic && Date.now() - window.__azNoClic < 300 && e.target.closest?.(".tablero-az")) { e.stopPropagation(); e.preventDefault(); } }, true); }

// ---------- FINALES ----------
const FINALES = [
  {g: "Mates básicos", id: "dama", n: "Dama y rey contra rey", fen: "8/8/8/4k3/8/8/8/4K2Q w - - 0 1", obj: "mate", lim: 30, nivel: "Fácil",
    t: "<ol><li>Usa la dama para hacer una «caja» cada vez más pequeña: colócala a un salto de caballo del rey rival.</li><li>Cuando el rey rival esté en el borde, <b>trae tu rey</b> para ayudar.</li><li>Da mate en el borde con la dama protegida por tu rey.</li></ol><p>⚠️ Cuidado con el <b>ahogado</b>: si el rey rival no tiene jugadas y no está en jaque, son tablas. Deja siempre una casilla libre hasta el mate.</p>"},
  {g: "Mates básicos", id: "torre", n: "Torre y rey contra rey (solo torre)", fen: "8/8/8/4k3/8/8/8/4K2R w - - 0 1", obj: "mate", lim: 40, nivel: "Fácil",
    t: "<ol><li>Corta al rey rival con la torre en una fila o columna (la «caja»).</li><li>Acerca tu rey hasta ponerlo <b>en oposición</b> (frente a frente, con una casilla en medio).</li><li>Cuando estén en oposición, da jaque con la torre: el rey retrocede una fila.</li><li>Si no hay oposición, haz una jugada de espera con la torre (por el otro lado).</li><li>Repite hasta el borde y da mate.</li></ol>"},
  {g: "Mates básicos", id: "dostorres", n: "Dos torres: la escalera", fen: "8/8/8/3k4/8/8/8/R3K2R w - - 0 1", obj: "mate", lim: 20, nivel: "Fácil",
    t: "<p>Las torres se turnan: una corta una fila y la otra da jaque en la siguiente, como subiendo una escalera, hasta llegar al borde. No necesitas el rey. Si el rey rival se acerca a una torre, llévala lejos al otro extremo de la fila.</p>"},
  {g: "Mates básicos", id: "alfiles", n: "Dos alfiles", fen: "8/8/8/4k3/8/8/8/2B1KB2 w - - 0 1", obj: "mate", lim: 50, nivel: "Medio",
    t: "<p>Los alfiles, uno al lado del otro, forman una barrera diagonal. Con tu rey empuja al rival a una <b>esquina</b> (cualquiera). El mate llega en la esquina, con los alfiles dando jaque y tu rey quitando casillas.</p>"},
  {g: "Mates básicos", id: "ac", n: "Alfil y caballo (avanzado)", fen: "8/8/8/4k3/8/8/8/1N2KB2 w - - 0 1", obj: "mate", lim: 50, nivel: "Difícil",
    t: "<p>El más difícil de los básicos. Solo se puede dar mate en una esquina <b>del color de tu alfil</b>. 1) Lleva al rey rival al borde. 2) Empújalo hacia la esquina buena con la maniobra en «W» del caballo. Tienes 50 jugadas: ¡paciencia!</p>"},
  {g: "Mates básicos", id: "caballo", n: "¿Y con solo un caballo o solo un alfil?", fen: "8/8/8/4k3/8/8/8/1N2K3 w - - 0 1", obj: "info", nivel: "Teoría",
    t: "<p><b>No se puede dar mate</b> con un solo caballo o un solo alfil (ni con dos caballos de forma forzada): la partida es <b>tablas por material insuficiente</b>. Por eso, cuando vas ganando, cambia piezas pero cuida tus peones: un peón que corona te da la dama.</p><p>Sí se puede con: dama, torre, dos alfiles, alfil + caballo.</p>"},
  {g: "Finales de peones", id: "cuadrado", n: "La regla del cuadrado", fen: "8/8/8/P7/8/4k3/8/6K1 w - - 0 1", obj: "promover", nivel: "Fácil",
    t: "<p>Dibuja un cuadrado desde el peón hasta la casilla de coronación. Si el rey rival <b>puede entrar</b> en el cuadrado, alcanza al peón; si no, el peón corona solo. Aquí el rey negro está fuera: ¡corre con el peón!</p>"},
  {g: "Finales de peones", id: "oposicion", n: "La oposición: rey y peón contra rey", fen: "8/8/8/4k3/8/4K3/4P3/8 w - - 0 1", obj: "promover", nivel: "Medio",
    t: "<ol><li>El rey va <b>delante</b> del peón, no detrás.</li><li>Busca la <b>oposición</b>: tu rey frente al rival con una casilla en medio, y que le toque mover a él.</li><li>Si no puedes tomarla, usa una jugada de peón como «tiempo de espera».</li><li>Llega con el rey a la 6.ª fila delante del peón y la coronación es segura.</li></ol>"},
  {g: "Finales de peones", id: "defpeon", n: "Defender: rey contra rey y peón", fen: "8/8/8/8/4k3/8/4P3/4K3 b - - 0 1", obj: "tablas", lim: 30, nivel: "Medio",
    t: "<p>Juegas con <b>negras</b>. Pon tu rey <b>frente al peón</b> y toma la oposición. Si el rey blanco no logra adelantarse a su peón, es tablas. Ganas el ejercicio si llegas a tablas o aguantas 30 jugadas sin que corone.</p>"},
  {g: "Finales de peones", id: "reyactivo", n: "El rey activo gana", fen: "8/5k2/8/2p5/2P5/3K4/8/8 w - - 0 1", obj: "promover", nivel: "Medio",
    t: "<p>En los finales el rey es una pieza de ataque. Llega primero al peón rival (Re4–d5), cómetelo y después corona el tuyo. ¡El rey que llega primero gana!</p>"},
  {g: "Finales de torres", id: "lucena", n: "Posición de Lucena: construir el puente", fen: "1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1", obj: "promover", nivel: "Difícil",
    t: "<ol><li>Primero aleja al rey rival con un jaque de torre por la columna (Td1+).</li><li>Lleva tu torre a la 4.ª fila (Td4): ese es el <b>puente</b>.</li><li>Saca tu rey y, cuando lleguen los jaques laterales, interpón la torre.</li><li>Corona el peón.</li></ol><p>Es el final de torres más importante que existe.</p>"},
  {g: "Finales de torres", id: "philidor", n: "Defensa de Philidor (tablas)", fen: "4k3/7R/r7/4PK2/8/8/8/8 b - - 0 1", obj: "tablas", lim: 30, nivel: "Difícil",
    t: "<p>Juegas con <b>negras</b>. Mantén tu torre en la <b>6.ª fila</b> (la tercera desde tu lado) para que el rey blanco no avance. Cuando el peón llegue a e6, pasa la torre atrás y da jaques desde lejos. Ganas si aguantas 30 jugadas o llegas a tablas.</p>"},
  {g: "Finales de damas", id: "damapeon", n: "Dama contra peón en séptima", fen: "8/8/8/8/8/5K2/1pk5/7Q w - - 0 1", obj: "capturar", lim: 30, nivel: "Medio",
    t: "<p>Con jaques y clavadas obliga al rey negro a ponerse <b>delante</b> de su peón. Cada vez que lo haga, ganas un tiempo para acercar tu rey. Repite hasta capturar el peón.</p>"}
];
const finC = () => azC().finales ||= {};
function vFinales() { const R = finC(), grupos = [...new Set(FINALES.map(f => f.g))], hechos = FINALES.filter(f => R[f.id]?.ok).length;
  return `<section class="t s12 az-fin-h"><h2>👑 Finales: donde se ganan las partidas</h2><p>Practica cada técnica contra la app hasta hacerla sola. Llevas <b>${hechos}/${FINALES.filter(f => f.obj !== "info").length}</b> dominados.</p><div class="barra-p"><div style="width:${pct(hechos, FINALES.filter(f => f.obj !== "info").length)}%"></div></div></section>
  ${grupos.map(g => `<section class="t s12"><h2>${g}</h2><div class="az-aps">${FINALES.filter(f => f.g === g).map(f => { const r = R[f.id]; return `<button class="az-ap az-fin ${r?.ok ? "ok" : ""}" data-act="az-final" data-id="${f.id}"><b>${r?.ok ? "✅ " : ""}${f.n}</b><small>${f.obj === "mate" ? `🎯 Da mate en ${f.lim} jugadas` : f.obj === "promover" ? "🎯 Corona el peón" : f.obj === "tablas" ? "🛡️ Consigue tablas" : f.obj === "capturar" ? "🎯 Gana el peón" : "📖 Lección"} · ${f.nivel}</small>${r ? `<small>${r.veces || 0} ${r.veces === 1 ? "intento" : "intentos"}${r.mejor ? ` · mejor: ${r.mejor} jugadas` : ""}</small>` : ""}</button>`; }).join("")}</div></section>`).join("")}
  <section class="t s12 az-aprende"><h2>🧭 Medio juego: planes y estructuras</h2>${LECC_MEDIO.map(([t, x]) => `<details><summary><b>${t}</b></summary><div>${x}</div></details>`).join("")}</section>`; }
const LECC_MEDIO = [
  ["🏰 Peón aislado (de dama)", "<p><b>Si lo tienes:</b> te da actividad y casillas (e5, c5); ataca antes de que el final llegue. <b>Si lo enfrentas:</b> bloquéalo con un caballo en la casilla de delante, cambia piezas y atácalo en el final.</p>"],
  ["➕ Mayoría de peones", "<p>Si tienes más peones en un flanco, empújalos para crear un <b>peón pasado</b>. Regla: avanza primero el peón que no tiene enfrente a otro (el «candidato»).</p>"],
  ["📏 Columnas abiertas", "<p>Pon tus torres en las columnas sin peones. Duplicarlas (una detrás de otra) o llegar a la <b>7.ª fila</b> suele decidir la partida.</p>"],
  ["🐴 Puestos avanzados", "<p>Una casilla en el campo rival que ningún peón enemigo puede atacar es ideal para un caballo. Un caballo en d5 o e6 vale casi como una torre.</p>"],
  ["⚖️ Alfil bueno y alfil malo", "<p>Tu alfil es «malo» si tus peones están en casillas de su color. Pon los peones en el color contrario a tu alfil, o cambia el alfil malo.</p>"],
  ["🎯 Cómo hacer un plan", "<ol><li>¿Qué piezas están mal? Mejora la peor.</li><li>¿Dónde está el punto débil del rival? Apunta ahí tus piezas.</li><li>¿En qué flanco tengo más espacio? Ataca por ese lado.</li><li>Si vas ganando material, cambia piezas (no peones) y ve al final.</li></ol>"],
  ["🔄 Del medio juego al final", "<p>Antes de cambiar damas pregúntate: ¿mi rey estará activo? ¿tengo un peón pasado? ¿mis peones están sanos? Si la respuesta es sí, ¡el final es tuyo!</p>"]];
async function iniciarFinal(id) { const Ch = await cargarChess(), F = FINALES.find(f => f.id === id), ch = new Ch(F.fen), yo = ch.turn();
  ui.az = {modo: "final", F, ch, orient: yo, estado: F.obj === "info" ? "info" : "jugando", last: [], msg: F.obj === "info" ? "Tablas por material insuficiente: con un solo caballo no hay mate posible." : "", n: 0};
  const r = finC()[id] ||= {}; if (F.obj !== "info") r.veces = (r.veces || 0) + 1; guardar(); pintar(); }
function finalOk(Z, ok, msg) { Z.estado = ok ? "bien" : "mal"; Z.msg = msg; if (ok) { const r = finC()[Z.F.id] ||= {}; r.ok = 1; r.mejor = r.mejor ? Math.min(r.mejor, Z.n) : Z.n; azDia().ap++; fiesta(60); } guardar(); }
function revisarFinal(Z) { const ch = Z.ch, F = Z.F, yo = Z.orient, otro = yo === "w" ? "b" : "w", h = ch.history({verbose: true}), ult = h[h.length - 1];
  if (ch.isCheckmate()) { if (ch.turn() === otro) return finalOk(Z, F.obj !== "tablas" || true, "♚ ¡Jaque mate! 🎉"); return finalOk(Z, false, "Te dieron mate. ¡Inténtalo otra vez!"); }
  if (F.obj === "promover" && ult && ult.color === yo && ult.promotion) return finalOk(Z, true, "👑 ¡Coronaste! Técnica dominada.");
  if (F.obj === "capturar" && !ch.board().flat().some(x => x && x.color === otro && x.type === "p")) return finalOk(Z, true, "🎉 ¡Ganaste el peón! Ahora el mate es fácil.");
  if (ult && ult.color === otro && ult.promotion) return finalOk(Z, F.obj === "tablas" ? false : false, "El rival coronó. Mira la técnica y vuelve a intentarlo.");
  if (ch.isDraw() || ch.isStalemate()) return finalOk(Z, F.obj === "tablas", F.obj === "tablas" ? "🤝 ¡Tablas! Defensa perfecta." : ch.isStalemate() ? "😬 ¡Ahogado! El rey no tenía jugadas y no estaba en jaque: son tablas." : "Tablas: se perdió la ventaja.");
  if (F.lim && Z.n >= F.lim) return finalOk(Z, F.obj === "tablas", F.obj === "tablas" ? `🛡️ ¡Aguantaste ${F.lim} jugadas!` : `Se acabaron las ${F.lim} jugadas. Repasa la técnica y vuelve a intentarlo.`);
}
{ const h0 = hacer; hacer = async m => { const Z = ui.az; if (Z?.modo !== "final") return h0(m);
    Z.ch.move(m); Z.last = [m.from, m.to]; Z.n++; Z.msg = ""; Z.pista = null; revisarFinal(Z); pintarAz();
    if (Z.estado === "jugando") setTimeout(() => { if (ui.az !== Z) return; Z.piensa = 1; const r = mejorJugada(Z.ch, 4); Z.piensa = 0; if (r) { Z.ch.move(r); Z.last = [r.from, r.to]; } revisarFinal(Z); pintarAz(); }, 120); }; }
{ const zt = zonaTablero; zonaTablero = () => { const Z = ui.az; if (Z?.modo !== "final") return zt();
    const F = Z.F, ch = Z.ch, dest = Z.sel ? ch.moves({verbose: true}).filter(m => m.from === Z.sel).map(m => m.to) : [];
    const obj = F.obj === "mate" ? `Da mate en ${F.lim} jugadas o menos` : F.obj === "promover" ? "Corona el peón" : F.obj === "tablas" ? `Consigue tablas o aguanta ${F.lim} jugadas` : F.obj === "capturar" ? "Gana el peón negro" : "Lección";
    const cab = `<h2>👑 ${esc(F.n)}</h2><p class="az-turno">Juegas con <b>${Z.orient === "w" ? "blancas" : "negras"}</b> · 🎯 ${obj}${F.lim && F.obj !== "info" ? ` · jugada <b>${Z.n}</b>/${F.lim}` : ""}</p><details class="az-tec" ${Z.n === 0 ? "open" : ""}><summary>📖 La técnica</summary>${F.t}</details>`;
    const pie = `<div class="fila-btn">${Z.estado === "jugando" ? `<button class="btn cl mini" data-act="az-pista-f">💡 Pista</button><button class="btn cl mini" data-act="az-deshacer-f">↶ Deshacer</button>` : ""}<button class="btn ${Z.estado === "jugando" ? "cl mini" : "am"}" data-act="az-final" data-id="${F.id}">↻ ${Z.estado === "jugando" ? "Reiniciar" : "Otra vez"}</button>${Z.estado !== "jugando" ? (() => { const i = FINALES.indexOf(F), sig = FINALES[i + 1]; return sig ? `<button class="btn ro" data-act="az-final" data-id="${sig.id}">Siguiente: ${esc(sig.n)} →</button>` : ""; })() : ""}</div>`;
    return `<section class="t s12 az-zona"><button class="btn cl mini az-volver" data-act="az-salir">← Volver</button><div class="az-grid"><div>${tableroHTML(ch, {orient: Z.orient, sel: Z.sel, dest, last: Z.last, pista: Z.pista, cls: Z.estado === "bien" ? "ok" : Z.estado === "mal" ? "mal" : ""})}</div><div class="az-info">${cab}${Z.piensa ? `<p class="az-msg">🤔 Pensando…</p>` : Z.msg ? `<p class="az-msg">${Z.msg}</p>` : ""}${pie}</div></div></section>`; }; }
Object.assign(ACT, {
  "az-final": el => { iniciarFinal(el.dataset.id); return false; },
  "az-pista-f": () => { const Z = ui.az; Z.msg = "🤔 Buscando…"; pintarAz(); setTimeout(() => { const m = mejorJugada(Z.ch, 4); if (m) { Z.pista = m.from; Z.sel = null; Z.msg = `💡 Mueve la pieza de ${m.from} (por ejemplo a ${m.to})`; } pintarAz(); }, 30); return false; },
  "az-deshacer-f": () => { const Z = ui.az; if (Z.n < 1) return false; Z.ch.undo(); if (Z.ch.turn() !== Z.orient) Z.ch.undo(); Z.n = Math.max(0, Z.n - 1); Z.last = []; Z.msg = ""; pintarAz(); return false; }
});
{ const as = ACT["az-salir"]; ACT["az-salir"] = el => { const fin = ui.az?.modo === "final"; const r = as(el); if (fin) ui.azSub = "Finales"; return r; }; }
{ const va = vAjedrez; vAjedrez = () => { if (ui.az && ui.az.modo !== "menu") return va(); const fin = ui.azSub === "Finales"; if (fin) ui.azSub = "Hoy"; let h = va(); if (fin) ui.azSub = "Finales";
    h = h.replace(/<nav class="subtabs">([^]*?)<\/nav>/, (all, inner) => `<nav class="subtabs">${(fin ? inner.replace(/ class="on"/, ' class=""') : inner).replace(/(<button[^>]*data-id="Aperturas"[^>]*>Aperturas<\/button>)/, `$1<button class="${fin ? "on" : ""}" data-act="az-sub" data-id="Finales">👑 Finales</button>`)}</nav>`);
    if (fin) h = h.replace(/<\/nav>[^]*$/, "</nav>" + vFinales());
    else if (!ui.azSub || ui.azSub === "Hoy") h = h.replace(`<li class="${azDia().pj ? "hecha" : ""}">`, `<li class="${azDia().ap > 1 ? "hecha" : ""}"><span class="txt"><b>👑 Un final</b><br><small>Tu punto a mejorar: técnicas de mate y finales de peones y torres</small></span><button class="btn ro mini" data-act="az-sub" data-id="Finales">Practicar</button></li><li class="${azDia().pj ? "hecha" : ""}">`);
    return h; }; VISTAS.ajedrez = vAjedrez; }

/* ===================== v27: Negocio – plan de negocio real ===================== */
const TIPOS_NEG = [["Agencia / servicios", "🚀"], ["Creadora UGC / freelance", "🎬"], ["Infoproducto / curso", "🎓"], ["Producto físico", "📦"], ["Tienda online", "🛍️"], ["App o tecnología", "📱"], ["Otro", "💡"]];
const ETAPAS_NEG = [["Idea", "💭"], ["Validando", "🔍"], ["Lanzando", "🚀"], ["Creciendo", "🌱"], ["Escalando", "🏔️"]];
// [clave, título, pregunta guía, ejemplo]
const PARTES_NEG = [
  ["La idea", "am", [
    ["resumen", "Resumen en una frase", "¿Qué haces, para quién y qué resultado les das?", "Ayudo a marcas de belleza en LATAM a vender más en Instagram con contenido auténtico."],
    ["problema", "Problema que resuelves", "¿Qué le duele o le cuesta a tu cliente hoy? Escribe 1 a 3 problemas.", "No tienen tiempo para crear contenido; publican sin estrategia y no venden."],
    ["cliente", "Cliente ideal", "Edad, país, tipo de negocio, qué le preocupa, dónde pasa el tiempo.", "Emprendedoras de 25 a 40 años con tienda online que facturan pero no tienen equipo."],
    ["propuesta", "Propuesta de valor", "¿Por qué te elegirían a ti y no a otra persona?", "Contenido humano + procesos con IA: calidad de agencia a precio de freelance."]]],
  ["Qué vendes", "ro", [
    ["solucion", "Productos o servicios", "Describe qué vendes. Los precios y costos van en «Números».", "3 planes mensuales + paquetes sueltos de videos UGC."],
    ["ingresos", "Cómo entra el dinero", "¿Pago único, mensualidad, comisión, anticipo? ¿Cómo cobras?", "Mensualidad con 50 % de anticipo; paquetes pagados por adelantado."]]],
  ["Cómo llegas", "ma", [
    ["canales", "Canales", "¿Dónde te encuentran y dónde compran? Redes, web, referidos, ferias…", "Instagram (principal), LinkedIn para empresas, referidos de clientas."],
    ["relacion", "Relación con clientes", "¿Cómo los atiendes y fidelizas? Onboarding, seguimiento, comunidad.", "Reunión mensual de resultados, grupo de WhatsApp y reporte bonito."],
    ["marketing", "Plan de marketing y ventas", "¿Qué harás cada semana para conseguir clientes? Contenido, prospección, anuncios.", "3 posts por semana + 10 mensajes a prospectos + 1 caso de éxito al mes."],
    ["competencia", "Competencia", "¿Quién más lo hace? ¿Qué hacen bien y en qué eres distinta?", "Agencias grandes (caras y lentas) y freelancers sueltos (sin estrategia)."]]],
  ["Cómo funciona", "vi", [
    ["actividades", "Actividades clave", "Lo que tienes que hacer sí o sí para que el negocio funcione.", "Crear contenido, estrategia, edición, atención a clientes, reportes."],
    ["recursos", "Recursos clave", "Herramientas, equipo, conocimientos, dinero que necesitas.", "Celular, luz, Canva, CapCut, Meta Business, portafolio."],
    ["aliados", "Aliados", "Personas o empresas que te ayudan: proveedores, socias, freelancers.", "Fotógrafa, diseñador web, contador."],
    ["legal", "Legal y operación", "Registro, facturación, contratos, políticas de pago.", "RUT, contrato de servicios, política de anticipo y de cambios."]]],
  ["Dinero y riesgos", "cr", [
    ["costos", "Costos principales", "Lo que pagas para operar. Los montos van en «Números».", "Suscripciones, freelancers, anuncios, internet."],
    ["riesgos", "Riesgos y plan B", "¿Qué podría salir mal y qué harías?", "Depender de 1 cliente grande → tener mínimo 3 clientes activos."]]]
];
const CLAVES_NEG = PARTES_NEG.flatMap(g => g[2].map(p => p[0]));
const negs = () => db.negocios ||= [];
const negSel = () => { const L = negs(); return porId(L, ui.negSel) || L[0]; };
const negDe = n => { n.plan ||= {}; n.prods ||= []; n.fijos ||= []; n.hitos ||= []; n.etapa ??= 0; n.mon ||= db.ajustes.moneda || "COP"; return n; };
const negPct = n => pct(CLAVES_NEG.filter(k => (n.plan[k] || "").trim()).length + (n.prods.length ? 1 : 0) + (n.fijos.length ? 1 : 0), CLAVES_NEG.length + 2);
const emNeg = n => (TIPOS_NEG.find(t => t[0] === n.tipo) || TIPOS_NEG[6])[1];
function numsNeg(n) {
  const ing = n.prods.reduce((s, p) => s + (+p.precio || 0) * (+p.ventas || 0), 0), varc = n.prods.reduce((s, p) => s + (+p.costo || 0) * (+p.ventas || 0), 0),
    fij = n.fijos.reduce((s, f) => s + (+f.m || 0), 0), util = ing - varc - fij, uds = n.prods.reduce((s, p) => s + (+p.ventas || 0), 0),
    mU = uds ? (ing - varc) / uds : (n.prods.length ? n.prods.reduce((s, p) => s + (+p.precio || 0) - (+p.costo || 0), 0) / n.prods.length : 0);
  return {ing, varc, fij, util, margen: ing ? Math.round(100 * util / ing) : 0, eq: mU > 0 ? Math.ceil(fij / mU) : null, uds};
}
function negCabecera(n) {
  return `<section class="t s12 neg-cab"><div class="neg-top"><span class="neg-em">${emNeg(n)}</span><div style="flex:1;min-width:180px"><h2 style="margin:0">${esc(n.n)}</h2><p class="sub">${esc(n.tipo || "")} · plan ${negPct(n)}% completo</p></div>${anilloM(negPct(n), 62)}
      ${negs().length > 1 ? `<select data-neg-sel aria-label="Negocio">${negs().map(x => `<option value="${x.id}" ${x.id === n.id ? "selected" : ""}>${emNeg(x)} ${esc(x.n)}</option>`).join("")}</select>` : ""}
      <button class="btn cl mini" data-act="neg-nuevo-ver">+ Otro negocio</button></div>
    <div class="neg-etapas">${ETAPAS_NEG.map((e, i) => `<button class="${i === n.etapa ? "on" : i < n.etapa ? "ya" : ""}" data-act="neg-etapa" data-id="${i}"><span>${e[1]}</span>${e[0]}</button>`).join("")}</div></section>`;
}
function negNuevo(primero) {
  return `<section class="t s12 neg-nuevo"><h2>${primero ? "💼 Arma el plan de tu negocio" : "Nuevo negocio"}</h2>
    <p class="sub">Un plan de negocio de verdad: idea, cliente, qué vendes, cómo llegas, cómo funciona, números y riesgos. Lo puedes ver como lienzo y calcular si te dan las cuentas.</p>
    ${`<div class="fila-btn" style="margin:12px 0"><button class="btn am" data-act="neg-alma">🌸 Empezar con Alma Studio (ya tengo tus datos)</button><button class="btn ro" data-act="neg-ugc">🎬 Mi negocio de UGC</button></div>`}
    <form class="f" data-form="neg-nuevo"><label class="campo">Nombre<input name="n" required placeholder="Ej. Mi tienda de accesorios"></label>
      <label class="campo">Tipo de negocio<select name="tipo">${TIPOS_NEG.map(t => `<option>${t[0]}</option>`).join("")}</select></label>
      <label class="campo">Moneda<select name="mon">${["COP", "USD", "MXN", "EUR"].map(m => `<option ${m === (db.ajustes.moneda || "COP") ? "selected" : ""}>${m}</option>`).join("")}</select></label>
      <button class="btn">Crear plan</button>${primero ? "" : `<button type="button" class="btn cl" data-act="neg-nuevo-ver">Cancelar</button>`}</form></section>`;
}
function negPlan(n) {
  const foco = ui.negFoco;
  return PARTES_NEG.map(([g, tono, ps], gi) => `<section class="t s12 neg-grupo g-${tono}"><h2><span class="neg-n">${gi + 1}</span> ${g} <span class="chip">${ps.filter(p => (n.plan[p[0]] || "").trim()).length}/${ps.length}</span></h2>
    <div class="neg-partes">${ps.map(([k, t, q, ej]) => { const v = n.plan[k] || "";
      return `<div class="neg-p ${v.trim() ? "ok" : ""} ${foco === k ? "foco" : ""}" id="np-${k}"><label><b>${v.trim() ? "✓ " : ""}${t}</b><small>${q}</small>
        <textarea data-neg-p="${k}" rows="${Math.min(8, Math.max(3, v.split("\n").length + 1))}" placeholder="Ej. ${esc(ej)}">${esc(v)}</textarea></label>
        ${k === "solucion" ? `<p class="sub">${n.prods.length ? n.prods.map(p => `<span class="chip">${esc(p.n)} · ${dinero(p.precio, n.mon)}</span>`).join(" ") : ""} <button class="btn cl mini" data-act="sub" data-s="negocio" data-id="Números">💰 Precios en Números</button></p>` : ""}
        ${k === "costos" ? `<p class="sub">${n.fijos.length ? `Fijos al mes: <b>${dinero(numsNeg(n).fij, n.mon)}</b>` : ""} <button class="btn cl mini" data-act="sub" data-s="negocio" data-id="Números">💰 Costos en Números</button></p>` : ""}</div>`; }).join("")}</div></section>`).join("")
    + `<section class="t s12"><div class="fila-btn"><button class="btn cl mini" data-act="neg-imprimir">🖨️ Imprimir o guardar PDF</button><button class="btn cl mini" data-act="neg-borrar">🗑️ Borrar este plan</button></div></section>`;
}
function negLienzo(n) {
  const c = (k, t, cls = "") => { const v = (n.plan[k] || "").trim(); return `<button class="lz-c ${cls} ${v ? "" : "vacia"}" data-act="neg-ir" data-id="${k}"><b>${t}</b><span>${v ? esc(v).replace(/\n/g, "<br>") : "Toca para escribir"}</span></button>`; };
  const N = numsNeg(n);
  return `<section class="t s12"><h2>🧩 Lienzo de mi negocio</h2><p class="sub">Todo tu modelo en una sola hoja (lienzo de modelo de negocio). Toca un bloque para editarlo.</p>
    <div class="lienzo">${c("aliados", "🤝 Aliados", "a")}${c("actividades", "⚙️ Actividades clave", "b")}${c("recursos", "🧰 Recursos clave", "c")}${c("propuesta", "💎 Propuesta de valor", "d")}${c("relacion", "💌 Relación con clientes", "e")}${c("canales", "📣 Canales", "f")}${c("cliente", "🎯 Cliente ideal", "g")}
      <button class="lz-c h" data-act="neg-ir" data-id="costos"><b>💸 Costos</b><span>${esc(n.plan.costos || "")}${N.fij ? `<br><em>Fijos: ${dinero(N.fij, n.mon)}/mes</em>` : ""}</span></button>
      <button class="lz-c i" data-act="neg-ir" data-id="ingresos"><b>💰 Ingresos</b><span>${esc(n.plan.ingresos || "")}${n.prods.length ? `<br><em>${n.prods.map(p => `${esc(p.n)} ${dinero(p.precio, n.mon)}`).join(" · ")}</em>` : ""}</span></button></div>
    <div class="lz-pie">${c("problema", "😣 Problema")}${c("competencia", "🥊 Competencia")}${c("riesgos", "⚠️ Riesgos")}</div>
    <div class="fila-btn" style="margin-top:12px"><button class="btn cl mini" data-act="neg-imprimir">🖨️ Imprimir lienzo</button></div></section>`;
}
function negNumeros(n) {
  const N = numsNeg(n), mx = Math.max(N.ing, N.varc + N.fij, 1), mes = hoy().slice(0, 7);
  const real = movsMes(mes).filter(x => x.tipo === "ingreso" && (["Negocio", "Ventas"].includes(x.cat) || (/alma/i.test(n.n) && String(x.origen || "").startsWith("alma:")) || (/ugc/i.test(n.n + n.tipo) && String(x.origen || "").startsWith("colab:")))).reduce((s, x) => s + x.m, 0);
  const fila = p => `<tr><td><input data-neg-prod="${p.id}" data-k="n" value="${esc(p.n)}" aria-label="Nombre"></td><td><input type="number" min="0" step="any" data-neg-prod="${p.id}" data-k="precio" value="${p.precio || 0}" aria-label="Precio"></td><td><input type="number" min="0" step="any" data-neg-prod="${p.id}" data-k="costo" value="${p.costo || 0}" aria-label="Costo"></td><td><input type="number" min="0" step="any" data-neg-prod="${p.id}" data-k="ventas" value="${p.ventas || 0}" aria-label="Ventas al mes"></td><td>${dinero((+p.precio || 0) * (+p.ventas || 0), n.mon)}</td><td><button class="x" data-act="neg-prod-borrar" data-id="${p.id}" aria-label="Borrar">✕</button></td></tr>`;
  return `<section class="t s12 neg-kpi"><div class="kpi am"><small>Ingresos esperados / mes</small><b>${dinero(N.ing, n.mon)}</b></div><div class="kpi ro"><small>Costos / mes</small><b>${dinero(N.varc + N.fij, n.mon)}</b></div>
      <div class="kpi ${N.util >= 0 ? "ok" : "mal"}"><small>Te queda (utilidad)</small><b>${dinero(N.util, n.mon)}</b><span>${N.margen}% de margen</span></div>
      <div class="kpi"><small>Punto de equilibrio</small><b>${N.eq == null ? "—" : N.eq + " ventas"}</b><span>al mes para cubrir costos fijos</span></div></section>
    <section class="t s8"><h2>💰 Lo que vendes</h2><p class="sub">Precio por unidad, lo que te cuesta hacerla y cuántas esperas vender al mes (${n.mon}).</p>
      <div class="neg-tabla"><table><thead><tr><th>Producto o servicio</th><th>Precio</th><th>Costo</th><th>Ventas/mes</th><th>Total</th><th></th></tr></thead><tbody>${n.prods.map(fila).join("") || `<tr><td colspan="6" class="vacio">Agrega tu primer producto o servicio</td></tr>`}</tbody></table></div>
      <form class="f" data-form="neg-prod"><input name="n" placeholder="Ej. Plan Florece" required><input name="precio" type="number" min="0" step="any" placeholder="Precio" required><input name="costo" type="number" min="0" step="any" placeholder="Costo"><input name="ventas" type="number" min="0" step="any" placeholder="Ventas/mes"><button class="btn">+</button></form></section>
    <section class="t"><h2>🧾 Costos fijos al mes</h2>${n.fijos.map(f => `<div class="fila-x"><span>${esc(f.n)}</span><b>${dinero(f.m, n.mon)}</b><button class="x" data-act="neg-fijo-borrar" data-id="${f.id}" aria-label="Borrar">✕</button></div>`).join("") || `<p class="vacio">Ej. Canva, internet, freelancer, anuncios</p>`}
      <form class="f" data-form="neg-fijo"><input name="n" placeholder="Concepto" required><input name="m" type="number" min="0" step="any" placeholder="Monto" required><button class="btn">+</button></form></section>
    <section class="t s8"><h2>📊 Cómo se reparte</h2><div class="neg-barras">
      <div><span>Ingresos</span><i style="width:${100 * N.ing / mx}%;background:var(--am)"></i><b>${dinero(N.ing, n.mon)}</b></div>
      <div><span>Costos variables</span><i style="width:${100 * N.varc / mx}%;background:var(--ro)"></i><b>${dinero(N.varc, n.mon)}</b></div>
      <div><span>Costos fijos</span><i style="width:${100 * N.fij / mx}%;background:var(--vi)"></i><b>${dinero(N.fij, n.mon)}</b></div>
      <div><span>Utilidad</span><i style="width:${100 * Math.max(0, N.util) / mx}%;background:var(--ma)"></i><b>${dinero(N.util, n.mon)}</b></div></div>
      <p class="sub" style="margin-top:10px">${N.util < 0 ? "Con estos números aún pierdes dinero: sube precios, baja costos o vende más." : N.ing ? `Por cada ${dinero(100, n.mon)} que vendes te quedan ${dinero(N.margen, n.mon)}.` : "Agrega productos para ver tus números."}</p></section>
    <section class="t"><h2>📅 Real este mes</h2><p class="num" style="font-size:1.8rem">${dinero(real)}</p><p class="sub">Ingresos de Finanzas (Negocio, Ventas${/alma/i.test(n.n) ? ", cobros de Alma" : ""}${/ugc/i.test(n.n + n.tipo) ? ", pagos de marcas" : ""}). ${N.ing ? `Vas en ${pct(real, N.ing)}% de lo esperado.` : ""}</p>${N.ing ? `<div class="barra-p"><div style="width:${Math.min(100, pct(real, N.ing))}%"></div></div>` : ""}</section>`;
}
function negHitos(n) {
  const H = [...n.hitos].sort((a, b) => (a.f || "9") < (b.f || "9") ? -1 : 1), hechos = H.filter(h => h.hecha).length;
  return `<section class="t s8"><h2>🏁 Hitos del negocio</h2><p class="sub">Los grandes pasos con fecha. Aparecen en tu agenda.</p>
      ${H.map(h => `<div class="fila-x ${h.hecha ? "hecho" : ""}"><button class="chk ${h.hecha ? "on" : ""}" data-act="neg-hito" data-id="${h.id}" aria-label="Hecho">${h.hecha ? "✓" : ""}</button><span>${esc(h.t)}</span>${h.f ? `<span class="chip">📅 ${fCorta(h.f)}</span>` : ""}<button class="x" data-act="neg-hito-borrar" data-id="${h.id}" aria-label="Borrar">✕</button></div>`).join("") || `<p class="vacio">Ej. Primer cliente, lanzar web, 3 testimonios</p>`}
      <form class="f" data-form="neg-hito"><input name="t" placeholder="Nuevo hito" required><input name="f" type="date" aria-label="Fecha"><button class="btn">+</button></form>
      ${!H.length ? `<button class="btn cl mini" data-act="neg-hitos-ej">✨ Sugerir hitos para ${esc(ETAPAS_NEG[n.etapa][0].toLowerCase())}</button>` : ""}</section>
    <section class="t am"><h2>Avance</h2>${anilloM(pct(hechos, H.length), 90)}<p class="sub" style="margin-top:8px">${hechos} de ${H.length} hitos logrados.</p>
      <h3 style="margin-top:14px">Metas de negocio</h3>${db.metas.filter(m => m.area === "Negocio").map(m => `<div class="fila-meta"><div class="top"><span>${esc(m.t)}</span><span>${progMeta(m)}%</span></div><div class="barra-p"><div style="width:${progMeta(m)}%"></div></div></div>`).join("") || `<p class="vacio">Crea metas con el área Negocio</p>`}</section>`;
}
const HITOS_EJ = [["Definir cliente ideal y propuesta", "Hablar con 10 posibles clientes", "Validar precio con 3 personas"], ["Oferta piloto con 3 clientes", "Conseguir 3 testimonios", "Ajustar precios"],
  ["Lanzar redes y portafolio", "Primeras 5 ventas", "Registrar el negocio"], ["Llegar a la meta de ingreso mensual", "Documentar procesos", "Primer aliado o freelancer"], ["Delegar producción", "Nuevo producto o plan", "Duplicar ingresos"]];
{ const vn0 = vNegocio;
  vNegocio = () => {
    if (!negs().length || ui.negNuevo) return negNuevo(!negs().length) + (negs().length ? "" : vn0());
    const n = negDe(negSel()), S = ["Mi plan", "Lienzo", "Números", "Hitos", "Tareas"], s = subDe("negocio", S);
    const cuerpo = s === "Mi plan" ? negPlan(n) : s === "Lienzo" ? negLienzo(n) : s === "Números" ? negNumeros(n) : s === "Hitos" ? negHitos(n) : vn0();
    return subtabs("negocio", S) + negCabecera(n) + cuerpo;
  }; VISTAS.negocio = vNegocio; }
const nuevoNeg = o => { const n = negDe({id: uid(), creado: hoy(), ...o}); negs().push(n); ui.negSel = n.id; ui.negNuevo = false; ui.sub.negocio = "Mi plan"; return n; };
Object.assign(ACT, {
  "neg-nuevo-ver": () => { ui.negNuevo = !ui.negNuevo; },
  "neg-etapa": el => { negSel().etapa = +el.dataset.id; },
  "neg-ir": el => { ui.negFoco = el.dataset.id; ui.sub.negocio = "Mi plan"; setTimeout(() => { const t = document.querySelector(`#np-${el.dataset.id} textarea`); t?.scrollIntoView({block: "center", behavior: "smooth"}); t?.focus(); }, 80); },
  "neg-alma": () => { const A = almaC(), M = A.marca || {};
    nuevoNeg({n: "Alma Studio", tipo: "Agencia / servicios", mon: A.meta?.mon || "USD", etapa: 1, plan: {resumen: [M.eslogan, M.mision].filter(Boolean).join("\n"), cliente: M.cliente || "", propuesta: M.diferencial || "", canales: M.redes || "",
      solucion: "Planes mensuales de redes sociales para marcas, más extras por proyecto.", ingresos: "Mensualidades por plan, con anticipo al iniciar. Extras cobrados por proyecto.", relacion: "Onboarding con brief, reunión de arranque, reporte mensual y grupo de comunicación.",
      actividades: "Estrategia, creación de contenido, edición, community management, reportes.", legal: "RUT y facturación, contrato de servicios, política de anticipo."},
      prods: A.planes.map(p => ({id: uid(), n: p.n, precio: +p.precio || 0, costo: 0, ventas: 0}))});
    aviso("Plan creado con tus datos de Alma Studio ✨"); },
  "neg-ugc": () => { nuevoNeg({n: "Saray UGC", tipo: "Creadora UGC / freelance", mon: "USD", etapa: 2, plan: {resumen: "Creo videos UGC auténticos para marcas de moda, belleza, viajes, apps, mascotas y comida.", canales: "Portafolio en Canva, Instagram, TikTok, LinkedIn, plataformas UGC y correo directo a marcas.",
      ingresos: "Pago por video o por paquete; derechos de uso y anuncios se cobran aparte."}, prods: (col("tarifas") || []).slice(0, 8).map(t => ({id: uid(), n: t.servicio || "Paquete", precio: +t.precio || 0, costo: 0, ventas: 0}))});
    aviso("Plan de UGC creado ✨"); },
  "neg-borrar": () => { const n = negSel(); if (!confirm(`¿Borrar el plan «${n.n}»? Las tareas del tablero se quedan.`)) return false; db.negocios = negs().filter(x => x !== n); ui.negSel = null; },
  "neg-imprimir": () => { setTimeout(() => print(), 100); return false; },
  "neg-prod-borrar": el => { const n = negSel(); n.prods = n.prods.filter(p => p.id !== el.dataset.id); },
  "neg-fijo-borrar": el => { const n = negSel(); n.fijos = n.fijos.filter(p => p.id !== el.dataset.id); },
  "neg-hito": el => { const h = porId(negSel().hitos, el.dataset.id); h.hecha = !h.hecha; if (h.hecha) fiesta(40); },
  "neg-hito-borrar": el => { const n = negSel(); n.hitos = n.hitos.filter(h => h.id !== el.dataset.id); },
  "neg-hitos-ej": () => { const n = negSel(); HITOS_EJ[n.etapa].forEach(t => n.hitos.push({id: uid(), t, hecha: false})); }
});
FORM["neg-nuevo"] = d => { nuevoNeg({n: d.n.trim(), tipo: d.tipo, mon: d.mon}); };
FORM["neg-prod"] = d => { negSel().prods.push({id: uid(), n: d.n.trim(), precio: +d.precio || 0, costo: +d.costo || 0, ventas: +d.ventas || 0}); };
FORM["neg-fijo"] = d => { negSel().fijos.push({id: uid(), n: d.n.trim(), m: +d.m || 0}); };
FORM["neg-hito"] = d => { negSel().hitos.push({id: uid(), t: d.t.trim(), f: d.f || "", hecha: false}); };
document.addEventListener("change", e => { const t = e.target;
  if (t.matches?.("select[data-neg-sel]")) { ui.negSel = t.value; pintar(); }
  else if (t.matches?.("textarea[data-neg-p]")) { const n = negSel(); n.plan[t.dataset.negP] = t.value; t.closest(".neg-p")?.classList.toggle("ok", !!t.value.trim()); guardar(); }
  else if (t.matches?.("input[data-neg-prod]")) { const p = porId(negSel().prods, t.dataset.negProd); if (p) { p[t.dataset.k] = t.dataset.k === "n" ? t.value : +t.value || 0; guardar(); pintar(); } } });
// hitos del negocio en el calendario
{ const ie0 = eventosExtra; eventosExtra = () => { const ev = ie0(); try { negs().forEach(n => (n.hitos || []).filter(h => h.f && !h.hecha).forEach(h => { const f2 = fecha(h.f); f2.setDate(f2.getDate() + 1); ev.push({id: `x|tablero|${h.id}|f`, title: `🏁 ${n.n}: ${h.t}`, start: fecha(h.f), end: f2, allDay: true, backgroundColor: PAL.am, textColor: PAL.ma}); })); } catch {} return ev; }; }

/* ===================== v27: Mi cerebro más visual ===================== */
function cerDona(ns) {
  const K = Object.keys(TIPOS_N), cu = K.map(k => ns.filter(n => (n.tipo || "Pensamiento") === k).length), T = cu.reduce((a, b) => a + b, 0) || 1, R = 46, L = 2 * Math.PI * R; let off = 0;
  return `<div class="cv-dona"><svg viewBox="0 0 120 120" width="130" height="130" aria-hidden="true"><circle cx="60" cy="60" r="${R}" fill="none" stroke="rgba(20,33,61,.08)" stroke-width="18"/>${K.map((k, i) => { if (!cu[i]) return ""; const l = L * cu[i] / T, s = `<circle cx="60" cy="60" r="${R}" fill="none" stroke="${TIPOS_N[k][1]}" stroke-width="18" stroke-dasharray="${l} ${L - l}" stroke-dashoffset="${-off}" transform="rotate(-90 60 60)"/>`; off += l; return s; }).join("")}
    <text x="60" y="58" text-anchor="middle" font-size="22" font-weight="800" fill="currentColor">${ns.length}</text><text x="60" y="76" text-anchor="middle" font-size="10" fill="currentColor">notas</text></svg>
    <div class="cv-ley">${K.map((k, i) => `<button class="${(ui.cerFiltro || "") === k ? "on" : ""}" data-act="cer-filtro" data-id="${(ui.cerFiltro || "") === k ? "" : k}"><i style="background:${TIPOS_N[k][1]}"></i>${TIPOS_N[k][0]} ${k} <b>${cu[i]}</b></button>`).join("")}</div></div>`;
}
function cerCalor(ns) {
  const cuenta = {}; ns.forEach(n => { const d = (n.fecha || n.creado || "").slice(0, 10); if (d) cuenta[d] = (cuenta[d] || 0) + 1; });
  const fin = hoy(), ini = masDias(fin, -7 * 12 + 1 - ((fecha(fin).getDay() + 6) % 7)); const dias = []; for (let d = ini; d <= fin; d = masDias(d, 1)) dias.push(d);
  const racha = (() => { let r = 0, d = fin; if (!cuenta[d]) d = masDias(d, -1); while (cuenta[d]) { r++; d = masDias(d, -1); } return r; })();
  return `<div class="cv-calor"><div class="cv-hm">${dias.map(d => `<i title="${fCorta(d)}: ${cuenta[d] || 0}" style="opacity:${cuenta[d] ? Math.min(1, .35 + cuenta[d] * .22) : 1};background:${cuenta[d] ? "var(--ro)" : "rgba(20,33,61,.08)"}"></i>`).join("")}</div>
    <p class="sub">🔥 ${racha} día${racha === 1 ? "" : "s"} seguidos anotando · ${Object.keys(cuenta).filter(d => d >= ini).length} días con ideas en 12 semanas</p></div>`;
}
function cerTablero() {
  const ns = col("notas"), f = ui.cerFiltro || "", q = (ui.cerQ || "").toLowerCase();
  const l = [...ns].filter(n => (!f || (n.tipo || "Pensamiento") === f) && (!q || (n.titulo + " " + (n.texto || "") + " " + (n.temas || "")).toLowerCase().includes(q))).sort((a, b) => (b.fecha || b.creado || "").localeCompare(a.fecha || a.creado || ""));
  const cuenta = {}; ns.forEach(n => temasDe(n).forEach(t => cuenta[t] = (cuenta[t] || 0) + 1)); const top = Object.entries(cuenta).sort((a, b) => b[1] - a[1]).slice(0, 12), mx = top[0]?.[1] || 1;
  const conex = n => vecinos(n.id).length;
  return `<section class="t s4 cv-panel"><h2>🎨 Así piensas</h2>${cerDona(ns)}</section>
    <section class="t s4 cv-panel"><h2>🫧 Tus temas</h2><div class="cv-burbujas">${top.map(([t, k], i) => `<button data-act="cer-sel" data-id="t:${esc(t)}" style="--s:${48 + 52 * k / mx}px;font-size:${Math.min((48 + 52 * k / mx) / 7.5 + 4, (48 + 52 * k / mx) * 1.35 / (t.length + 1)).toFixed(1)}px;--c:${["var(--ro)", "var(--am)", "var(--ma2)", "var(--vi2)", "var(--ro2)", "var(--am2)"][i % 6]}">#${esc(t)}<small>${k}</small></button>`).join("") || `<p class="vacio">Ponle temas a tus notas y aparecerán aquí como burbujas.</p>`}</div></section>
    <section class="t s4 cv-panel"><h2>📅 Tu ritmo</h2>${cerCalor(ns)}</section>
    <section class="t s12"><div class="cv-barra"><input class="buscar" data-cer-q placeholder="Buscar en mi tablero…" value="${esc(ui.cerQ || "")}">${btnNuevo("notas", "+ Nota con foto", "mini")}</div>
      <div class="cv-muro">${l.map((n, i) => { const [ic, c] = TIPOS_N[n.tipo] || TIPOS_N.Pensamiento, k = conex(n);
        return `<button class="cv-nota ${n.foto ? "foto" : ""} ${n.tipo === "Cita" ? "cita" : ""}" data-act="cer-sel" data-id="${n.id}" style="--c:${c};--r:${((i * 37) % 7 - 3) * .6}deg">
          ${n.foto ? `<img src="${n.foto}" alt="" loading="lazy">` : `<span class="cv-ic">${ic}</span>`}
          <b>${esc(n.titulo)}</b>${n.texto ? `<p>${esc(n.texto.slice(0, 160))}${n.texto.length > 160 ? "…" : ""}</p>` : ""}
          <span class="cv-pie">${temasDe(n).slice(0, 3).map(t => `<em>#${esc(t)}</em>`).join("")}${k ? `<em class="hilo">🧵 ${k}</em>` : ""}</span></button>`; }).join("") || `<p class="vacio" style="padding:20px">${ns.length ? "Nada con ese filtro." : "Anota tu primera idea arriba: aparecerá aquí como una tarjeta."}</p>`}</div></section>
    ${ui.cerSel ? `<section class="t s12 panel-n">${ui.cerSel.startsWith("t:") ? panelTema(ui.cerSel.slice(2)) : porId(ns, ui.cerSel) ? panelNota(porId(ns, ui.cerSel)) : ""}</section>` : ""}`;
}
{ const vc0 = vCerebro;
  vCerebro = () => { const S = ["Tablero", "Mapa", "Notas", "Temas"], s = subDe("ideas", S);
    if (s !== "Tablero") return vc0().replace(/<nav class="subtabs"[^]*?<\/nav>/, subtabs("ideas", S));
    const html = vc0(), i = html.indexOf('<nav class="subtabs"'); return html.slice(0, i) + subtabs("ideas", S) + cerTablero(); };
  VISTAS.ideas = vCerebro; }

/* ===================== v28: letra del logo ===================== */
const LETRAS_LOGO = {
  playfair: ["Editorial", "'Playfair Display',Georgia,serif", "italic", 700, 1.5],
  dancing: ["Manuscrita", "'Dancing Script',cursive", "normal", 700, 1.75],
  dmserif: ["Elegante", "'DM Serif Display',Georgia,serif", "normal", 400, 1.5],
  pacifico: ["Divertida", "Pacifico,cursive", "normal", 400, 1.45],
  cormorant: ["Clásica fina", "'Cormorant Garamond',Georgia,serif", "italic", 700, 1.7],
  sacramento: ["Firma", "Sacramento,cursive", "normal", 400, 2.1],
  poppins: ["Moderna", "Poppins,system-ui,sans-serif", "normal", 700, 1.35],
  fredoka: ["Redondita (la original)", "Fredoka,Nunito,system-ui,sans-serif", "normal", 600, 1.35]};
function aplicarLetra() { const L = LETRAS_LOGO[db.logoLetra || "fredoka"] || LETRAS_LOGO.fredoka, r = document.documentElement.style;
  r.setProperty("--logo-f", L[1]); r.setProperty("--logo-s", L[2]); r.setProperty("--logo-w", L[3]); r.setProperty("--logo-t", L[4] + "rem"); }
aplicarLetra();
ACT.letra = el => { db.logoLetra = el.dataset.id; aplicarLetra(); aviso(`Letra «${LETRAS_LOGO[db.logoLetra][0]}» ✨`); };
{ const va2 = VISTAS.ajustes; VISTAS.ajustes = (...a) => { const html = va2(...a), act = db.logoLetra || "fredoka";
    const sec = `<section class="t s12 letras" id="letras"><h2>✒️ Letra de mi logo</h2><p class="sub">Así se ve «Hub de Vida» arriba del menú.</p><div class="letra-g">${Object.entries(LETRAS_LOGO).map(([k, L]) => `<button class="letra-op ${k === act ? "on" : ""}" data-act="letra" data-id="${k}"><span style="font-family:${L[1].replace(/'/g, "&#39;")};font-style:${L[2]};font-weight:${L[3]};font-size:${L[4] * 1.05}rem">Hub de Vida</span><small>${L[0]}${k === act ? " ✓" : ""}</small></button>`).join("")}</div></section>`;
    const i = html.indexOf("</section>"); return i > 0 && html.startsWith('<section class="t s12 paletas"') ? html.slice(0, i + 10) + sec + html.slice(i + 10) : sec + html; }; }
{ const pr0 = postRender; postRender = (...a) => { const r = pr0(...a); try { aplicarLetra(); } catch {} return r; }; }

/* ===================== v28: hábitos con distintos tipos de visual y gráfica ===================== */
const VIS_H = {anillo: "⭕ Anillo", medidor: "🎛️ Medidor", termometro: "🌡️ Termómetro", bateria: "🔋 Batería", plantita: "🌱 Plantita que crece", camino: "🛤️ Camino a la meta", luna: "🌙 Luna que se llena", barra: "📏 Barra", iconos: "🔁 Iconos", vasos: "💧 Vasos"};
const GRAF_H = {barras: "📊 Barras", linea: "📈 Línea", area: "🏔️ Área", puntos: "🫧 Burbujas", acumulado: "📐 Acumulado del mes", semana: "🗓️ Por día de la semana"};
const VIS_SN = {puntos: "• Puntos (14 días)", semana: "🗓️ Mi semana", cadena: "⛓️ Cadena", jardin: "🌸 Jardín del mes", mes: "📅 Calendario del mes"};
const DEF_VIS = {"Leer": ["medidor", "acumulado"], "Tomar agua": ["vasos", "puntos"], "Trabajar en mi contenido": ["bateria", "barras"], "Estudiar": ["termometro", "semana"], "Meditar": ["plantita", "linea"],
  "Caminar": ["camino", "area"], "Dormir bien": ["luna", "linea"], "Escribir mi libro": ["barra", "acumulado"], "Entrenar": ["bateria", "semana"], "Practicar idiomas": ["iconos", "puntos"]};
const hashH = s => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
const visH = h => h.med?.vis || (DEF_VIS[h.t] || [])[0] || (h.med?.tipo === "agua" ? "vasos" : Object.keys(VIS_H).filter(k => k !== "vasos")[hashH(h.id) % 9]);
const grafH = h => h.med?.graf || (DEF_VIS[h.t] || [])[1] || Object.keys(GRAF_H)[hashH(h.id + "g") % 6];
const visSN = h => h.vis || Object.keys(VIS_SN)[hashH(h.id) % 5];
function visualH(h, v) {
  const M = h.med, r = M.meta ? v / M.meta : 0, p = Math.min(100, Math.round(r * 100)), c = h.color || PAL.ro, txt = `<b>${v.toLocaleString("es")}</b><small>de ${M.meta.toLocaleString("es")} ${esc(M.u)}</small>`;
  switch (visH(h)) {
    case "medidor": { const L = Math.PI * 40, ang = -90 + 180 * p / 100;
      return `<div class="hv hv-med"><svg viewBox="0 0 100 60"><path d="M10 55 A40 40 0 0 1 90 55" fill="none" stroke="rgba(20,33,61,.1)" stroke-width="10" stroke-linecap="round"/><path d="M10 55 A40 40 0 0 1 90 55" fill="none" stroke="${c}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${L * p / 100} ${L}"/>
        <line x1="50" y1="55" x2="50" y2="22" stroke="var(--ma)" stroke-width="3" stroke-linecap="round" transform="rotate(${ang} 50 55)"/><circle cx="50" cy="55" r="5" fill="var(--ma)"/></svg><div class="hv-t">${txt}</div></div>`; }
    case "termometro": return `<div class="hv hv-ter"><div class="ter"><i style="height:${p}%;background:${c}"></i><span style="background:${c}"></span></div><div class="hv-t">${txt}<em>${p}%</em></div></div>`;
    case "bateria": { const n = Math.round(p / 20); return `<div class="hv hv-bat"><div class="bat">${[0, 1, 2, 3, 4].map(i => `<i class="${i < n ? "on" : ""}" style="${i < n ? `background:${c}` : ""}"></i>`).join("")}</div><div class="hv-t">${txt}<em>${p >= 100 ? "⚡ ¡Carga completa!" : p + "%"}</em></div></div>`; }
    case "plantita": { const e = p >= 100 ? "🌳" : p >= 67 ? "🪴" : p >= 34 ? "🌿" : p > 0 ? "🌱" : "🌰";
      return `<div class="hv hv-pla"><div class="pla"><span style="font-size:${2.2 + p / 45}rem">${e}</span><i></i></div><div class="hv-t">${txt}<em>${p >= 100 ? "¡Floreció hoy!" : p ? "Creciendo…" : "Riégala hoy"}</em></div></div>`; }
    case "camino": return `<div class="hv hv-cam"><div class="cam"><div class="via"><i style="width:${p}%;background:${c}"></i></div>${[25, 50, 75].map(x => `<b class="hito ${p >= x ? "ok" : ""}" style="left:${x}%"></b>`).join("")}<span class="yo" style="left:${p}%">🚶‍♀️</span><span class="fin">🏁</span></div><div class="hv-t">${txt}</div></div>`;
    case "luna": return `<div class="hv hv-luna"><svg viewBox="0 0 60 60"><defs><clipPath id="cl-${h.id}"><rect x="0" y="${60 - 60 * p / 100}" width="60" height="60"/></clipPath></defs><circle cx="30" cy="30" r="26" fill="rgba(20,33,61,.12)"/><circle cx="30" cy="30" r="26" fill="${c}" clip-path="url(#cl-${h.id})"/><circle cx="22" cy="24" r="4" fill="rgba(255,255,255,.35)"/><circle cx="37" cy="38" r="3" fill="rgba(255,255,255,.3)"/></svg><div class="hv-t">${txt}<em>${p >= 100 ? "🌕 Luna llena" : p >= 50 ? "🌔 Casi" : "🌒 Empezando"}</em></div></div>`;
    case "barra": { const k = Math.min(10, Math.max(2, M.pasos?.length ? Math.round(M.meta / M.pasos[0]) : 4));
      return `<div class="hv hv-bar"><div class="hv-t fila">${txt}<em>${p}%</em></div><div class="bar"><i style="width:${p}%;background:${c}"></i>${Array.from({length: k - 1}, (_, i) => `<s style="left:${(i + 1) * 100 / k}%"></s>`).join("")}</div></div>`; }
    case "iconos": { const n = Math.min(12, Math.max(3, Math.round(M.meta) <= 12 ? Math.round(M.meta) : 10)), f = r * n;
      return `<div class="hv hv-ico"><div class="ico">${Array.from({length: n}, (_, i) => `<span class="${i < Math.floor(f) ? "on" : i < f ? "medio" : ""}">${M.ic || "⭐"}</span>`).join("")}</div><div class="hv-t fila">${txt}</div></div>`; }
    default: return `<div class="hm-ring" style="--p:${p}"><div>${txt}</div></div>`;
  }
}
function grafCard(h) {
  const n = 14, ds = Array.from({length: n}, (_, i) => masDias(hoy(), i - n + 1)), vs = ds.map(d => valH(h, d)), M = h.med, c = h.color || PAL.vi, g = grafH(h);
  const pie = `<div class="hb-dias">${ds.filter((_, i) => i % 2 === 1).map(d => `<span>${fecha(d).toLocaleDateString("es", {weekday: "narrow"})}${+d.slice(8)}</span>`).join("")}</div>`;
  if (g === "barras") return barrasSVG(h);
  if (g === "linea" || g === "area") { const max = Math.max(M.meta, ...vs) * 1.15 || 1, pts = vs.map((v, i) => [i * 100 / (n - 1), 40 - v / max * 36]), ym = 40 - M.meta / max * 36;
    return `<svg class="hb-svg" viewBox="0 0 100 42" preserveAspectRatio="none">${g === "area" ? `<polygon points="0,42 ${pts.map(p => p.join(",")).join(" ")} 100,42" fill="${c}" opacity=".35"/>` : ""}<polyline points="${pts.map(p => p.join(",")).join(" ")}" fill="none" stroke="${c}" stroke-width="1.6" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>
      <line x1="0" x2="100" y1="${ym}" y2="${ym}" class="mline"/>${pts.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="1.3" fill="${vs[i] >= M.meta ? "var(--ma)" : "#fff"}" stroke="var(--ma)" stroke-width=".5"><title>${fCorta(ds[i])}: ${vs[i]} ${M.u}</title></circle>`).join("")}</svg>${pie}`; }
  if (g === "puntos") { const max = Math.max(M.meta, ...vs) || 1;
    return `<div class="hg-bur">${vs.map((v, i) => `<span title="${fCorta(ds[i])}: ${v} ${esc(M.u)}"><i style="width:${v ? 8 + 22 * Math.min(1, v / max) : 5}px;height:${v ? 8 + 22 * Math.min(1, v / max) : 5}px;background:${v >= M.meta ? c : v ? "var(--ro2)" : "rgba(20,33,61,.15)"}"></i></span>`).join("")}</div>${pie}`; }
  if (g === "acumulado") { const mes = hoy().slice(0, 7), dm = new Date(+mes.slice(0, 4), +mes.slice(5), 0).getDate(), hoyN = +hoy().slice(8); let acc = 0;
    const ac = Array.from({length: hoyN}, (_, i) => acc += valH(h, `${mes}-${String(i + 1).padStart(2, "0")}`)), obj = M.meta * dm, max = Math.max(obj, acc) * 1.05 || 1;
    const pts = ac.map((v, i) => `${i * 100 / (dm - 1)},${40 - v / max * 38}`).join(" ");
    return `<svg class="hb-svg" viewBox="0 0 100 42" preserveAspectRatio="none"><line x1="0" y1="40" x2="100" y2="${40 - obj / max * 38}" class="mline"/><polygon points="0,40 ${pts} ${(hoyN - 1) * 100 / (dm - 1)},40" fill="${c}" opacity=".3"/><polyline points="${pts}" fill="none" stroke="${c}" stroke-width="1.8" vector-effect="non-scaling-stroke"/></svg>
      <p class="sub hg-acc">Este mes: <b>${acc.toLocaleString("es")} ${esc(M.u)}</b> · ritmo ideal hoy ${(M.meta * hoyN).toLocaleString("es")} ${acc >= M.meta * hoyN ? "✅ vas adelantada" : "→ ¡a por ello!"}</p>`; }
  if (g === "semana") { const D = ["L", "M", "X", "J", "V", "S", "D"], s = Array(7).fill(0), k = Array(7).fill(0);
    for (let i = 0; i < 56; i++) { const d = masDias(hoy(), -i), w = (fecha(d).getDay() + 6) % 7; s[w] += valH(h, d); k[w]++; }
    const pr = s.map((x, i) => k[i] ? x / k[i] : 0), max = Math.max(M.meta, ...pr) || 1, best = pr.indexOf(Math.max(...pr));
    return `<div class="hg-sem">${pr.map((x, i) => `<div><i style="height:${Math.max(4, 100 * x / max)}%;background:${i === best && x ? c : "var(--ro2)"}"></i><span>${D[i]}</span></div>`).join("")}</div><p class="sub hg-acc">${pr[best] ? `Tu mejor día: <b>${["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"][best]}</b> (promedio ${Math.round(pr[best] * 10) / 10} ${esc(M.u)})` : "Aún sin datos de 8 semanas"}</p>`; }
  return barrasSVG(h);
}
function visualSN(h) {
  const v = visSN(h), c = h.color || PAL.ro;
  if (v === "semana") { const lun = masDias(hoy(), -((fecha(hoy()).getDay() + 6) % 7));
    return `<div class="hs-sem">${["L", "M", "X", "J", "V", "S", "D"].map((x, i) => { const d = masDias(lun, i); return `<span class="${h.dias[d] ? "si" : ""} ${d === hoy() ? "hoy" : ""} ${d > hoy() ? "fut" : ""}" style="${h.dias[d] ? `background:${c}` : ""}">${h.dias[d] ? "✓" : x}</span>`; }).join("")}</div>`; }
  if (v === "cadena") { const ds = Array.from({length: 14}, (_, i) => masDias(hoy(), i - 13));
    return `<div class="hs-cad">${ds.map((d, i) => `<i class="${h.dias[d] ? "si" : ""} ${h.dias[d] && h.dias[ds[i - 1]] ? "une" : ""}" style="${h.dias[d] ? `border-color:${c}` : ""}" title="${fCorta(d)}"></i>`).join("")}</div><p class="sub">No rompas la cadena ⛓️</p>`; }
  if (v === "jardin") { const mes = hoy().slice(0, 7), n = +hoy().slice(8);
    return `<div class="hs-jar">${Array.from({length: n}, (_, i) => { const d = `${mes}-${String(i + 1).padStart(2, "0")}`; return `<span title="${fCorta(d)}">${h.dias[d] ? ["🌸", "🌷", "🌼", "🌺"][i % 4] : "·"}</span>`; }).join("")}</div><p class="sub">${Object.keys(h.dias).filter(d => d.startsWith(mes)).length} flores este mes</p>`; }
  if (v === "mes") { const mes = hoy().slice(0, 7), ini = (new Date(+mes.slice(0, 4), +mes.slice(5) - 1, 1).getDay() + 6) % 7, dm = new Date(+mes.slice(0, 4), +mes.slice(5), 0).getDate();
    return `<div class="hs-mes">${["L", "M", "X", "J", "V", "S", "D"].map(x => `<b>${x}</b>`).join("")}${Array.from({length: ini}, () => "<i></i>").join("")}${Array.from({length: dm}, (_, i) => { const d = `${mes}-${String(i + 1).padStart(2, "0")}`; return `<span class="${h.dias[d] ? "si" : ""} ${d === hoy() ? "hoy" : ""}" style="${h.dias[d] ? `background:${c}` : ""}">${i + 1}</span>`; }).join("")}</div>`; }
  return null;
}
const selVis = (h, med) => `<div class="hv-sel"><label>Cómo se ve<select data-hab-vis="${h.id}">${Object.entries(med ? VIS_H : VIS_SN).map(([k, n]) => `<option value="${k}" ${k === (med ? visH(h) : visSN(h)) ? "selected" : ""}>${n}</option>`).join("")}</select></label>${med ? `<label>Gráfica<select data-hab-graf="${h.id}">${Object.entries(GRAF_H).map(([k, n]) => `<option value="${k}" ${k === grafH(h) ? "selected" : ""}>${n}</option>`).join("")}</select></label>` : ""}</div>`;
{ const tm0 = tarjetaMedible;
  tarjetaMedible = h => { let s = tm0(h); const v = valH(h);
    if (visH(h) !== "vasos" || h.med.tipo !== "agua") { s = s.replace(/<div class="agua">[^]*?<\/div>\s*<p class="hm-num">[^]*?<\/p>/, "").replace(/<div class="hm-ring" style="--p:\d+"><div>[^]*?<\/div><\/div>/, ""); s = s.replace('<div class="hm-centro">', `<div class="hm-centro">${visualH(h, v)}`); }
    const b = barrasSVG(h); s = s.replace(b, `<div class="hg-card">${grafCard(h)}</div>`);
    return s.replace("<summary>Meta y estrategia</summary>", `<summary>Meta, visual y estrategia</summary>${selVis(h, true)}`); };
  const tc1 = tarjetaCrear;
  tarjetaCrear = h => { let s = tc1(h); if (h.med) return s; const vv = visualSN(h); if (vv) s = s.replace(/<div class="hab-puntos">[^]*?<\/div>/, vv);
    return s.replace("<summary>Mi estrategia</summary>", `<summary>Mi estrategia</summary>${selVis(h, false)}`); }; }
document.addEventListener("change", e => { const t = e.target, idv = t.dataset?.habVis, idg = t.dataset?.habGraf; if (!idv && !idg) return; const h = porId(db.habitos, idv || idg); if (!h) return;
  if (idg) h.med.graf = t.value; else if (h.med) h.med.vis = t.value; else h.vis = t.value; ui.habEd = h.id; guardar(); pintar(); });
// gráficas grandes con el tipo elegido + "tus mejores días"
{ const m1 = MONTAR.habitos; MONTAR.habitos = () => { const antes = charts.length; m1?.(); if (!window.Chart) return;
    db.habitos.filter(h => h.med).forEach(h => { const cv = document.getElementById("ch-hab-" + h.id); if (!cv) return; const g = grafH(h); if (g === "barras") return;
      const old = charts.find(ch => ch.canvas === cv); if (old) { old.destroy(); charts.splice(charts.indexOf(old), 1); }
      const ds = Array.from({length: 30}, (_, i) => masDias(hoy(), i - 29)), vs = ds.map(d => valH(h, d)), c = h.color || PAL.vi, base = {maintainAspectRatio: false, plugins: {legend: {display: false}}};
      let cfg;
      if (g === "semana") { const s = Array(7).fill(0), k = Array(7).fill(0); for (let i = 0; i < 84; i++) { const d = masDias(hoy(), -i), w = (fecha(d).getDay() + 6) % 7; s[w] += valH(h, d); k[w]++; }
        cfg = {type: "radar", data: {labels: ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"], datasets: [{label: h.med.u, data: s.map((x, i) => k[i] ? Math.round(x / k[i] * 10) / 10 : 0), backgroundColor: c + "66", borderColor: PAL.ma, pointBackgroundColor: c}]}, options: {...base, scales: {r: {beginAtZero: true}}}}; }
      else if (g === "acumulado") { let a = 0; const ac = vs.map(v => a += v); cfg = {type: "line", data: {labels: ds.map(d => +d.slice(8)), datasets: [{label: "Acumulado", data: ac, borderColor: PAL.ma, backgroundColor: c + "55", fill: true, tension: .3}, {label: "Ideal", data: ds.map((_, i) => h.med.meta * (i + 1)), borderColor: PAL.vi, borderDash: [5, 4], pointRadius: 0}]}, options: {...base, scales: {y: {beginAtZero: true}}}}; }
      else if (g === "puntos") cfg = {type: "bubble", data: {datasets: [{label: h.med.u, data: vs.map((v, i) => ({x: i, y: v, r: v ? 4 + 10 * Math.min(1, v / h.med.meta) : 2})), backgroundColor: vs.map(v => v >= h.med.meta ? c : PAL.ro + "99"), borderColor: PAL.ma}]}, options: {...base, scales: {x: {min: 0, max: 29, ticks: {callback: i => ds[i] ? +ds[i].slice(8) : ""}}, y: {beginAtZero: true}}}};
      else cfg = {type: "line", data: {labels: ds.map(d => +d.slice(8)), datasets: [{label: h.med.u, data: vs, borderColor: PAL.ma, backgroundColor: c + "66", fill: g === "area", tension: .35, pointBackgroundColor: vs.map(v => v >= h.med.meta ? c : "#fff")}, {label: "Meta", data: ds.map(() => h.med.meta), borderColor: PAL.vi, borderDash: [5, 4], pointRadius: 0, borderWidth: 1.5}]}, options: {...base, scales: {y: {beginAtZero: true}}}};
      charts.push(new Chart(cv, cfg)); });
    const pc = document.getElementById("ch-hab-dias"); if (pc && db.habitos.length) { const s = Array(7).fill(0); for (let i = 0; i < 84; i++) { const d = masDias(hoy(), -i), w = (fecha(d).getDay() + 6) % 7; s[w] += db.habitos.filter(h => h.dias[d]).length; }
      charts.push(new Chart(pc, {type: "polarArea", data: {labels: ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"], datasets: [{data: s, backgroundColor: [PAL.ro, PAL.am, PAL.vi, PAL.ma, PAL.ro + "aa", PAL.am + "aa", PAL.vi + "aa"]}]}, options: {maintainAspectRatio: false, plugins: {legend: {position: "right"}}}})); } }; }
{ const hg0 = habGraficas; habGraficas = () => { const s = hg0(); if (!db.habitos.length) return s; const i = s.indexOf("</section>") + 10;
    return s.slice(0, i) + `<section class="t s12 hg-dias"><h2>🗓️ ¿Qué días cumplo más?</h2><p class="sub">Hábitos cumplidos por día de la semana (últimas 12 semanas). Cada hábito puede tener su propio tipo de gráfica: cámbialo en «Meta, visual y estrategia».</p><div class="fig" style="height:240px"><canvas id="ch-hab-dias"></canvas></div></section>` + s.slice(i); }; }

/* ===================== v28: Salud integral (cuerpo + mente) ===================== */
const ANIMOS_B = [["😞", "Muy mal"], ["😕", "Bajita"], ["😐", "Normal"], ["🙂", "Bien"], ["😄", "Increíble"]];
const EMOCIONES = ["Tranquila", "Feliz", "Agradecida", "Motivada", "Cansada", "Ansiosa", "Estresada", "Triste", "Irritable", "Abrumada", "Sola", "Insegura", "Orgullosa", "Enamorada", "Nostálgica"];
const CUERPO_S = ["Dolor de cabeza", "Cólicos", "Dolor de espalda", "Tensión en hombros", "Estómago", "Hinchazón", "Antojos", "Sin hambre", "Mareo", "Gripa", "Piel", "Todo bien"];
const bienD = (d = hoy()) => (db.bien ||= {})[d] ||= {};
const bienDe = d => (db.bien || {})[d];
const fasHoy = d => { try { const S = cicS(); return S.ult ? faseDe(d, S) : null; } catch { return null; } };
Object.assign(DEF, {
  terapia: {uno: "sesión de terapia", tit: "fecha", campos: [F("fecha", "Fecha", "date", {def: hoy, req: 1}), F("con", "Con quién (psicóloga/o)"), F("temas", "De qué hablamos", "area", {rows: 3, full: 1}),
    F("aprendi", "Lo que me llevo", "area", {rows: 3, full: 1}), F("tarea", "Tarea o ejercicio para casa", "area", {rows: 2, full: 1}), F("sentir", "Cómo salí (1-10)", "num")],
    ficha: r => `<small>${r.con ? "👩‍⚕️ " + esc(r.con) + " · " : ""}${r.sentir ? "Salí en " + esc(r.sentir) + "/10" : ""}</small>${r.aprendi ? `<p class="sub">💡 ${esc(lineas(r.aprendi)[0] || "").slice(0, 120)}</p>` : ""}${r.tarea ? `<p class="sub">📝 ${esc(r.tarea).slice(0, 90)}</p>` : ""}`},
  pensamientos: {uno: "registro de pensamiento", tit: "situacion", campos: [F("fecha", "Fecha", "date", {def: hoy}), F("situacion", "¿Qué pasó? (situación)", "text", {req: 1, full: 1}),
    F("pensamiento", "¿Qué pensé en automático?", "area", {rows: 2, full: 1}), F("emocion", "Emoción", "sel", {o: EMOCIONES}), F("intensidad", "Intensidad (0-10)", "num"),
    F("evidencia", "¿Qué evidencia hay a favor y en contra?", "area", {rows: 3, full: 1}), F("alternativo", "Un pensamiento más justo y amable", "area", {rows: 2, full: 1}), F("despues", "Intensidad después (0-10)", "num")],
    ficha: r => `<div class="chips">${chip(r.emocion, "ro")}${r.intensidad ? chip(`${r.intensidad}→${r.despues || "?"}`, "am") : ""}</div>${r.alternativo ? `<p class="sub">🌱 ${esc(r.alternativo).slice(0, 110)}</p>` : ""}`}
});
function ruedaBien(b, F) {
  const dims = [["Ánimo", b.animo ? b.animo * 2 : 0], ["Energía", +b.energia || 0], ["Calma", b.estres != null && b.estres !== "" ? 10 - b.estres : 0], ["Sueño", b.sueno ? Math.min(10, b.sueno / 8 * 10) : 0], ["Cuerpo", b.cuerpo ? (b.cuerpo.includes("Todo bien") ? 10 : Math.max(2, 10 - b.cuerpo.length * 2)) : 0], ["Conexión", +b.conexion || 0]];
  const n = dims.length, R = 70, pt = (i, v) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return [100 + Math.cos(a) * R * v / 10, 100 + Math.sin(a) * R * v / 10]; };
  return `<svg class="rueda" viewBox="0 0 200 200">${[2.5, 5, 7.5, 10].map(k => `<polygon points="${dims.map((_, i) => pt(i, k).join(",")).join(" ")}" fill="none" stroke="rgba(20,33,61,.13)"/>`).join("")}
    ${dims.map((_, i) => `<line x1="100" y1="100" x2="${pt(i, 10)[0]}" y2="${pt(i, 10)[1]}" stroke="rgba(20,33,61,.13)"/>`).join("")}
    <polygon points="${dims.map((d, i) => pt(i, d[1]).join(",")).join(" ")}" fill="var(--ro)" fill-opacity=".55" stroke="var(--vi)" stroke-width="2.5" stroke-linejoin="round"/>
    ${dims.map((d, i) => { const [x, y] = pt(i, 12.6); return `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="middle" font-size="10" font-weight="800" fill="currentColor">${d[0]}</text>`; }).join("")}
    ${F ? `<text x="100" y="104" text-anchor="middle" font-size="22">${FASES[F.f][1]}</text>` : ""}</svg>`;
}
function conexiones() { // cuerpo ↔ mente: patrones de los últimos 60 días
  const ds = Array.from({length: 60}, (_, i) => masDias(hoy(), -i)).filter(d => bienDe(d)?.animo), out = [];
  const prom = arr => arr.length ? Math.round(arr.reduce((a, b) => a + b, 0) / arr.length * 10) / 10 : null, an = d => bienDe(d).animo;
  if (ds.length < 4) return `<p class="sub">Con 4 o más check-ins empiezo a mostrarte cómo se conectan tu cuerpo y tu mente: sueño, ejercicio, ciclo y ánimo.</p>`;
  const sue = ds.filter(d => +bienDe(d).sueno >= 7), poco = ds.filter(d => bienDe(d).sueno && +bienDe(d).sueno < 7);
  if (sue.length && poco.length) out.push(["😴", `Cuando duermes 7 h o más tu ánimo promedio es <b>${prom(sue.map(an))}/5</b>; con menos sueño, <b>${prom(poco.map(an))}/5</b>.`]);
  const ent = new Set(col("entrenos").map(e => e.fecha)), si = ds.filter(d => ent.has(d)), no = ds.filter(d => !ent.has(d));
  if (si.length && no.length) out.push(["💪", `Los días que entrenas tu ánimo es <b>${prom(si.map(an))}/5</b> vs <b>${prom(no.map(an))}/5</b> cuando no.`]);
  const porF = {}; ds.forEach(d => { const F = fasHoy(d); if (F) (porF[F.f] ||= []).push(an(d)); });
  const fs = Object.entries(porF).filter(([, v]) => v.length >= 2); if (fs.length >= 2) { fs.sort((a, b) => prom(a[1]) - prom(b[1])); out.push(["🌙", `Tu ánimo suele estar más bajito en fase <b>${FASES[fs[0][0]][0].toLowerCase()}</b> (${prom(fs[0][1])}/5) y más alto en <b>${FASES[fs.at(-1)[0]][0].toLowerCase()}</b> (${prom(fs.at(-1)[1])}/5).`]); }
  const est = ds.filter(d => +bienDe(d).estres >= 7); if (est.length) { const c = {}; est.forEach(d => (bienDe(d).cuerpo || []).forEach(x => c[x] = (c[x] || 0) + 1)); const top = Object.entries(c).filter(([k]) => k !== "Todo bien").sort((a, b) => b[1] - a[1])[0];
    if (top) out.push(["🧠", `En tus días de mucho estrés tu cuerpo suele avisarte con <b>${top[0].toLowerCase()}</b>.`]); }
  const em = {}; ds.forEach(d => (bienDe(d).emociones || []).forEach(x => em[x] = (em[x] || 0) + 1)); const te = Object.entries(em).sort((a, b) => b[1] - a[1]).slice(0, 3);
  if (te.length) out.push(["💗", `Lo que más has sentido: ${te.map(([k, n]) => `<b>${k.toLowerCase()}</b> (${n})`).join(", ")}.`]);
  return out.map(([i, t]) => `<div class="cx-f"><span>${i}</span><p>${t}</p></div>`).join("") || `<p class="sub">Sigue registrando: pronto verás patrones.</p>`;
}
function saludBien() {
  const d = ui.bienDia || hoy(), b = bienD(d), F = fasHoy(d), sel = (k, v) => b[k] == v ? "on" : "";
  const meds = col("medicamentos").filter(m => m.activo), tm = (db.tomas || {})[d] || {}, nT = meds.reduce((s, m) => s + Math.max(1, lineas((m.horarios || "").replace(/,/g, "\n")).length), 0), tom = Object.values(tm).filter(Boolean).length;
  const hab = db.habitos.filter(h => h.med && ["agua", "leer"].includes(h.med.tipo) || /dorm|medit|entren|camin/i.test(h.t)).slice(0, 4);
  const ent = col("entrenos").filter(e => e.fecha === d), prox = col("citas").filter(c => c.fecha >= hoy()).sort((a, b) => a.fecha.localeCompare(b.fecha))[0];
  const terapia = col("citas").filter(c => c.fecha >= hoy() && /psic|terap/i.test(c.especialidad || "")).sort((a, b) => a.fecha.localeCompare(b.fecha))[0];
  const racha = (() => { let n = 0, x = hoy(); if (!bienDe(x)?.animo) x = masDias(x, -1); while (bienDe(x)?.animo) { n++; x = masDias(x, -1); } return n; })();
  return `<section class="t s12 sb-hero"><div class="sb-cab"><div><h2>🫶 ¿Cómo estás ${d === hoy() ? "hoy" : "el " + fCorta(d)}?</h2><p class="sub">Tu cuerpo y tu mente están conectados: regístralos juntos y mira cómo se afectan.</p></div>
      <div class="fila-btn"><button class="btn cl mini" data-act="bien-dia" data-id="-1">←</button><input type="date" data-bien-dia value="${d}" max="${hoy()}"><button class="btn cl mini" data-act="bien-dia" data-id="1" ${d >= hoy() ? "disabled" : ""}>→</button><span class="chip am">🔥 ${racha} día${racha === 1 ? "" : "s"}</span></div></div>
    <div class="sb-grid"><div class="sb-rueda">${ruedaBien(b, F)}<p class="sub" style="text-align:center">${F ? `${FASES[F.f][1]} ${FASES[F.f][0]} · día ${F.n}` : "Rueda de bienestar"}</p></div>
      <div class="sb-form">
        <div class="sb-q"><b>Ánimo</b><div class="sb-animo">${ANIMOS_B.map(([e, t], i) => `<button class="${sel("animo", i + 1)}" data-act="bien" data-k="animo" data-v="${i + 1}" title="${t}"><span>${e}</span><small>${t}</small></button>`).join("")}</div></div>
        ${[["energia", "⚡ Energía", "agotada", "a tope"], ["estres", "🌪️ Estrés / ansiedad", "en calma", "muy alto"], ["conexion", "🤝 Conexión con otros", "sola", "muy acompañada"]].map(([k, t, a, z]) => `<div class="sb-q"><b>${t} <em>${b[k] ?? "–"}/10</em></b><input type="range" min="0" max="10" value="${b[k] ?? 5}" data-bien-k="${k}" class="sb-rng ${b[k] == null ? "vacio" : ""}"><div class="sb-ext"><span>${a}</span><span>${z}</span></div></div>`).join("")}
        <div class="sb-q"><b>😴 Horas de sueño</b><div class="chips">${[5, 6, 7, 8, 9].map(h => `<button class="chip ${sel("sueno", h)}" data-act="bien" data-k="sueno" data-v="${h}">${h}${h === 9 ? "+" : ""} h</button>`).join("")}</div></div>
      </div></div>
    <div class="sb-dos"><div class="sb-q"><b>💗 Emociones</b><div class="chips">${EMOCIONES.map(e => `<button class="chip ${(b.emociones || []).includes(e) ? "ro" : ""}" data-act="bien-chip" data-k="emociones" data-v="${e}">${e}</button>`).join("")}</div></div>
      <div class="sb-q"><b>🩺 Cómo está mi cuerpo</b><div class="chips">${CUERPO_S.map(e => `<button class="chip ${(b.cuerpo || []).includes(e) ? "am" : ""}" data-act="bien-chip" data-k="cuerpo" data-v="${e}">${e}</button>`).join("")}</div></div></div>
    <label class="campo full" style="margin-top:10px">📝 Lo que quiero soltar o recordar de hoy<textarea data-bien-nota rows="2" placeholder="Escribe sin filtro…">${esc(b.nota || "")}</textarea></label></section>
  <section class="t s6 sb-cx"><h2>🔗 Cuerpo ↔ mente</h2>${conexiones()}</section>
  <section class="t s6 sb-hoy"><h2>✨ Tu día en salud</h2><div class="sb-tiles">
    <button class="sb-tile" data-act="sub" data-s="salud" data-id="Cuerpo"><span>💊</span><b>${nT ? `${tom}/${nT}` : "—"}</b><small>medicamentos</small></button>
    <button class="sb-tile" data-act="ir" data-id="gym"><span>💪</span><b>${ent.length ? "✓" : "—"}</b><small>${ent.length ? esc(ent[0].nombre) : "sin entreno"}</small></button>
    ${hab.map(h => `<button class="sb-tile" data-act="ir" data-id="habitos"><span>${h.med?.ic || "✔"}</span><b>${h.med ? valH(h, d).toLocaleString("es") : h.dias[d] ? "✓" : "—"}</b><small>${esc(h.t)}</small></button>`).join("")}
    <button class="sb-tile" data-act="ir" data-id="ciclo"><span>${F ? FASES[F.f][1] : "🌸"}</span><b>${F ? "día " + F.n : "—"}</b><small>${F ? FASES[F.f][0] : "ciclo"}</small></button>
    <button class="sb-tile" data-act="sub" data-s="salud" data-id="Citas"><span>📅</span><b>${prox ? fCorta(prox.fecha) : "—"}</b><small>${prox ? esc(prox.especialidad || "cita") : "sin citas"}</small></button>
    <button class="sb-tile" data-act="sub" data-s="salud" data-id="Mente"><span>🧠</span><b>${terapia ? fCorta(terapia.fecha) : col("terapia").length}</b><small>${terapia ? "próxima terapia" : "sesiones de terapia"}</small></button></div></section>
  <section class="t s12"><h2>📈 Mis últimos 30 días</h2><div class="fig" style="height:240px"><canvas id="ch-bien"></canvas></div></section>`;
}
function saludMente() {
  const T = [...col("terapia")].sort((a, b) => b.fecha.localeCompare(a.fecha)), P = [...col("pensamientos")].sort((a, b) => (b.fecha || "").localeCompare(a.fecha || "")), C = db.planCuidado ||= {};
  const R = ui.resp;
  return `<section class="t s6 mt-resp"><h2>🌬️ Respira conmigo</h2><p class="sub">Elige un ejercicio y sigue el círculo.</p>
      <div class="chips">${[["caja", "Caja 4-4-4-4"], ["478", "4-7-8 para dormir"], ["suspiro", "Suspiro fisiológico"]].map(([k, n]) => `<button class="chip ${R === k ? "vi" : ""}" data-act="resp" data-id="${R === k ? "" : k}">${n}</button>`).join("")}</div>
      <div class="resp-c ${R ? "r-" + R : ""}"><div class="resp-b"><span>${R ? "" : "🫁"}</span></div><p class="resp-t">${R ? "" : "Toca un ejercicio para empezar"}</p></div></section>
    <section class="t s6 mt-gr"><h2>🖐️ 5-4-3-2-1 para volver al presente</h2><p class="sub">Cuando la ansiedad sube, nombra en voz baja:</p>
      ${[["👀", 5, "cosas que ves"], ["✋", 4, "cosas que puedes tocar"], ["👂", 3, "sonidos que escuchas"], ["👃", 2, "olores que notas"], ["👅", 1, "sabor en tu boca"]].map(([e, n, t]) => `<div class="gr-f"><span>${e}</span><b>${n}</b><p>${t}</p></div>`).join("")}</section>
    <section class="t s12"><h2>🛋️ Mi terapia ${btnNuevo("terapia", "+ Sesión")}</h2><p class="sub">Anota lo que trabajas con tu psicóloga para no perderlo. Para agendar la próxima, crea una cita con especialidad «Psicología».</p>${rejilla("terapia", T, "Registra tu primera sesión: lo que hablaste y lo que te llevas")}</section>
    <section class="t s12"><h2>💭 Registro de pensamientos ${btnNuevo("pensamientos", "+ Registro")}</h2><p class="sub">Herramienta de terapia cognitiva: situación → pensamiento automático → emoción → evidencia → pensamiento más justo. Mira cómo baja la intensidad.</p>${rejilla("pensamientos", P, "Cuando algo te mueva fuerte, regístralo aquí")}</section>
    <section class="t s6 cr"><h2>🧰 Mi plan de autocuidado</h2><form class="f fg" data-form="plan-cuidado">
      <label class="campo full">Señales de que no estoy bien<textarea name="senales" rows="2" placeholder="Ej. duermo mal, dejo de contestar mensajes…">${esc(C.senales || "")}</textarea></label>
      <label class="campo full">Lo que me ayuda<textarea name="ayuda" rows="2" placeholder="Ej. caminar, llamar a mamá, escribir, bañarme con calma…">${esc(C.ayuda || "")}</textarea></label>
      <label class="campo full">Personas a las que puedo escribir<textarea name="personas" rows="2">${esc(C.personas || "")}</textarea></label><button class="btn mini">Guardar mi plan</button></form></section>
    <section class="t s6 vi"><h2>🤍 Si lo necesitas</h2><p>Pedir ayuda es de valientes. Si te sientes en crisis, habla con alguien hoy.</p>
      <ul class="lista sb-lineas"><li><b>Colombia:</b> línea 192, opción 4 (salud mental) · Bogotá: Línea 106</li><li><b>México:</b> Línea de la Vida 800 911 2000</li><li><b>Emergencias:</b> 123 (Colombia) · 911 (México)</li></ul></section>`;
}
{ const vs0 = vSalud;
  vSalud = () => { const S = ["Bienestar", "Mente", "Cuerpo", "Citas", "Medicamentos", "Registros", "Contactos", "Mis datos"], s = subDe("salud", S), nav = subtabs("salud", S);
    if (s === "Bienestar") return nav + saludBien(); if (s === "Mente") return nav + saludMente();
    return vs0().replace(/<nav class="subtabs"[^]*?<\/nav>/, nav); };
  VISTAS.salud = vSalud; }
let respT = null;
function correrResp() { clearTimeout(respT); const el = document.querySelector(".resp-c"), k = ui.resp; if (!el || !k) return;
  const P = {caja: [["Inhala", 4], ["Sostén", 4], ["Exhala", 4], ["Sostén", 4]], "478": [["Inhala", 4], ["Sostén", 7], ["Exhala", 8]], suspiro: [["Inhala", 2], ["Inhala un poquito más", 1], ["Exhala lento", 6]]}[k];
  let i = 0, ciclos = 0; const paso = () => { const c = document.querySelector(".resp-c"); if (!c || ui.resp !== k) return; const [t, s] = P[i];
    c.querySelector(".resp-t").textContent = `${t}… ${s}`; const b = c.querySelector(".resp-b"); b.style.transition = `transform ${s}s ease-in-out`; b.style.transform = t.startsWith("Inhala") ? `scale(${i === 1 && k === "suspiro" ? 1.15 : 1})` : t.startsWith("Exhala") ? "scale(.55)" : b.style.transform;
    i = (i + 1) % P.length; if (!i) ciclos++; if (ciclos >= 6) { c.querySelector(".resp-t").textContent = "Muy bien 🤍 ¿Cómo te sientes ahora?"; return; } respT = setTimeout(paso, s * 1000); };
  el.querySelector(".resp-b").style.transform = "scale(.55)"; respT = setTimeout(paso, 300); }
Object.assign(ACT, {
  bien: el => { const b = bienD(ui.bienDia || hoy()), k = el.dataset.k, v = +el.dataset.v; b[k] = b[k] === v ? undefined : v; if (k === "animo" && v >= 4) fiesta(20); },
  "bien-chip": el => { const b = bienD(ui.bienDia || hoy()), L = b[el.dataset.k] ||= [], v = el.dataset.v, i = L.indexOf(v); if (i >= 0) L.splice(i, 1); else { if (v === "Todo bien") L.length = 0; else if (L.includes("Todo bien")) L.splice(L.indexOf("Todo bien"), 1); L.push(v); } },
  "bien-dia": el => { const d = masDias(ui.bienDia || hoy(), +el.dataset.id); ui.bienDia = d > hoy() ? hoy() : d; },
  resp: el => { ui.resp = el.dataset.id || null; setTimeout(correrResp, 50); }
});
FORM["plan-cuidado"] = d => { db.planCuidado = {...db.planCuidado, ...d}; aviso("Tu plan quedó guardado 🤍"); };
document.addEventListener("change", e => { const t = e.target;
  if (t.matches?.("input[data-bien-k]")) { bienD(ui.bienDia || hoy())[t.dataset.bienK] = +t.value; guardar(); pintar(); }
  else if (t.matches?.("textarea[data-bien-nota]")) { bienD(ui.bienDia || hoy()).nota = t.value; guardar(); }
  else if (t.matches?.("input[data-bien-dia]")) { ui.bienDia = t.value > hoy() ? hoy() : t.value || hoy(); pintar(); } });
{ const ms = MONTAR.salud; MONTAR.salud = () => { ms?.(); if (ui.resp) correrResp(); const c = document.getElementById("ch-bien"); if (!c || !window.Chart) return;
    const ds = Array.from({length: 30}, (_, i) => masDias(hoy(), i - 29)), g = (d, k) => { const b = bienDe(d); return b && b[k] != null && b[k] !== "" ? +b[k] : null; };
    charts.push(new Chart(c, {data: {labels: ds.map(d => fCorta(d)), datasets: [
      {type: "line", label: "Ánimo (×2)", data: ds.map(d => g(d, "animo") != null ? g(d, "animo") * 2 : null), borderColor: PAL.vi, backgroundColor: PAL.vi, tension: .35, spanGaps: true, borderWidth: 3},
      {type: "line", label: "Energía", data: ds.map(d => g(d, "energia")), borderColor: PAL.am, backgroundColor: PAL.am, tension: .35, spanGaps: true},
      {type: "line", label: "Estrés", data: ds.map(d => g(d, "estres")), borderColor: PAL.ro, backgroundColor: PAL.ro, borderDash: [5, 4], tension: .35, spanGaps: true},
      {type: "bar", label: "Sueño (h)", data: ds.map(d => g(d, "sueno")), backgroundColor: PAL.ma + "33", borderRadius: 4}]},
      options: {maintainAspectRatio: false, scales: {y: {beginAtZero: true, max: 10}}, plugins: {legend: {position: "bottom"}}}})); }; }

/* ===================== v28: ilustraciones de ejercicios más claras ===================== */
{ const T = 50, M1 = 40, M2 = 40, B1 = 27, B2 = 25;
  const dir = a => [Math.sin(a * Math.PI / 180), Math.cos(a * Math.PI / 180)], mas = (p, a, l) => { const d = dir(a); return [p[0] + d[0] * l, p[1] + d[1] * l]; };
  const f1 = n => n.toFixed(1);
  const seg = (p, q, c, w, extra = "") => `<line x1="${f1(p[0])}" y1="${f1(p[1])}" x2="${f1(q[0])}" y2="${f1(q[1])}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" ${extra}/>`;
  // puntos clave de una pose (para flechas y guías)
  function puntos(p) { const fr = p.v === "f", H = p.h, Sx = mas(H, p.t, T), cab = mas(Sx, p.t + p.cab, 14);
    const lado = (s, base) => fr ? [base[0] + s * (base === H ? 7 : 13), base[1]] : base, ang = (a, s) => fr && s < 0 ? [-a[0], -a[1]] : a;
    const pier = (l, s) => { const c0 = lado(s, H), r = mas(c0, ang(l, s)[0], M1); return [c0, r, mas(r, ang(l, s)[1], M2)]; };
    const braz = (a, s) => { const c0 = lado(s, Sx), co = mas(c0, ang(a, s)[0], B1); return [c0, co, mas(co, ang(a, s)[1], B2)]; };
    const rot = q => { if (!p.rot) return q; const a = p.rot * Math.PI / 180, x = q[0] - H[0], y = q[1] - H[1]; return [H[0] + x * Math.cos(a) - y * Math.sin(a), H[1] + x * Math.sin(a) + y * Math.cos(a)]; };
    const L1 = pier(p.l1, 1).map(rot), L2 = pier(p.l2, fr ? -1 : 1).map(rot), A1 = braz(p.a1, 1).map(rot), A2 = braz(p.a2, fr ? -1 : 1).map(rot);
    return {H: rot(H), S: rot(Sx), cab: rot(cab), L1, L2, A1, A2, fr}; }
  function dibujar(p, props = []) {
    const P = puntos(p), z = new Set(props.filter(x => x.startsWith("z-")).map(x => x.slice(2))), brillo = PAL.am;
    const piel = "#F2B8A0", top = PAL.ro, leg = PAL.ma, legL = "#3A4A72", zap = "#fff";
    const glow = (on, a, b, w) => on ? seg(a, b, brillo, w + 7, `opacity=".9"`) : "";
    const pierna = (L, cerca) => { const [c0, r, pi] = L, gl = z.has("gluteos") || z.has("piernas");
      return glow(z.has("piernas") || z.has("gluteos"), c0, r, 11) + glow(z.has("piernas"), r, pi, 9) + seg(c0, r, cerca ? leg : legL, 11) + seg(r, pi, cerca ? leg : legL, 9)
        + `<ellipse cx="${f1(pi[0])}" cy="${f1(pi[1])}" rx="7" ry="4.2" fill="${zap}" stroke="${PAL.ma}" stroke-width="1.6"/>` + (gl ? "" : ""); };
    const brazo = (A, cerca) => { const [c0, co, ma] = A, on = z.has("brazos") || z.has("hombros") || z.has("pecho");
      return glow(on, c0, co, 7) + glow(z.has("brazos"), co, ma, 6) + seg(c0, co, cerca ? top : "#E07A9F", 8) + seg(co, ma, cerca ? piel : "#D99A85", 6.5)
        + (props.includes("pesas") ? `<g><rect x="${f1(ma[0] - 9)}" y="${f1(ma[1] - 2.5)}" width="18" height="5" rx="2" fill="${PAL.ma}"/><rect x="${f1(ma[0] - 11)}" y="${f1(ma[1] - 6)}" width="5" height="12" rx="2" fill="${PAL.ma}"/><rect x="${f1(ma[0] + 6)}" y="${f1(ma[1] - 6)}" width="5" height="12" rx="2" fill="${PAL.ma}"/></g>` : "")
        + `<circle cx="${f1(ma[0])}" cy="${f1(ma[1])}" r="4" fill="${piel}" stroke="${PAL.ma}" stroke-width="1"/>`; };
    const {H, S, cab} = P, dx = S[0] - H[0], dy = S[1] - H[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, wH = P.fr ? 12 : 8, wS = P.fr ? 15 : 9;
    const torso = `<path d="M${f1(H[0] + nx * wH)} ${f1(H[1] + ny * wH)} L${f1(S[0] + nx * wS)} ${f1(S[1] + ny * wS)} Q${f1(S[0] + dx / L * 6)} ${f1(S[1] + dy / L * 6)} ${f1(S[0] - nx * wS)} ${f1(S[1] - ny * wS)} L${f1(H[0] - nx * wH)} ${f1(H[1] - ny * wH)} Z" fill="${top}" stroke="${PAL.ma}" stroke-width="2" stroke-linejoin="round"/>`;
    const core = z.has("core") || z.has("espalda") ? seg(H, S, brillo, (P.fr ? 30 : 22), `opacity=".9"`) : "";
    const cad = `<path d="M${f1(H[0] + nx * (wH + 1))} ${f1(H[1] + ny * (wH + 1))} L${f1(H[0] - nx * (wH + 1))} ${f1(H[1] - ny * (wH + 1))}" stroke="${leg}" stroke-width="12" stroke-linecap="round"/>`;
    const ang = Math.atan2(cab[1] - S[1], cab[0] - S[0]) * 180 / Math.PI;
    const cabeza = `<g transform="translate(${f1(cab[0])} ${f1(cab[1])}) rotate(${f1(ang + 90)})"><circle cx="${P.fr ? 0 : 9}" cy="-6" r="6" fill="${PAL.ma}"/><circle r="11" fill="${piel}" stroke="${PAL.ma}" stroke-width="2"/><path d="M-11 0 a11 11 0 0 1 22 0 q-6 -4 -11 -3 q-6 0 -11 3z" fill="${PAL.ma}"/>${P.fr ? `<circle cx="-4" cy="2" r="1.3" fill="${PAL.ma}"/><circle cx="4" cy="2" r="1.3" fill="${PAL.ma}"/><path d="M-3 6 q3 2 6 0" stroke="${PAL.ma}" stroke-width="1.2" fill="none"/>` : `<circle cx="-5" cy="2" r="1.3" fill="${PAL.ma}"/>`}</g>`;
    const sombra = `<ellipse cx="${f1(H[0])}" cy="191" rx="${P.fr ? 30 : 40}" ry="4" fill="${PAL.ma}" opacity=".12"/>`;
    const lejos = P.fr ? "" : pierna(P.L2, false) + brazo(P.A2, false);
    const cerca = P.fr ? pierna(P.L2, true) + pierna(P.L1, true) : pierna(P.L1, true);
    return sombra + lejos + (P.fr ? "" : "") + cerca + core + cad + torso + (P.fr ? brazo(P.A2, true) : "") + brazo(P.A1, true) + cabeza;
  }
  MOV.dibujar = dibujar; MOV.puntos = puntos;
  // zonas trabajadas → se iluminan en el dibujo
  EJ.forEach(e => { const A = MOV.anims[e.id]; if (A && !A.props.some(x => x.startsWith("z-"))) A.props.push(...e.z.map(z => "z-" + z)); });
}
const FASE_TXT = {2: ["Empieza así", "Llega hasta aquí"], 3: ["Empieza", "Pasa por aquí", "Termina"]};
function fotoPose(id, i, ghost) { const A = MOV.anims[id], p = A.kf[i];
  return `<svg viewBox="0 0 240 200" class="ej-foto"><line x1="0" y1="190" x2="240" y2="190" stroke="${PAL.ma}" stroke-width="2" opacity=".35"/>${A.props.map(x => MOV.PROPS[x] || "").join("")}${ghost != null ? `<g opacity=".28">${MOV.dibujar(A.kf[ghost], A.props.filter(x => !x.startsWith("z-")))}</g>` : ""}${MOV.dibujar(p, A.props)}${ghost != null ? flecha(A.kf[ghost], p) : ""}</svg>`; }
function flecha(a, b) { // flecha del punto que más se mueve
  const pa = MOV.puntos(a), pb = MOV.puntos(b), cand = [["cab", pa.cab, pb.cab], ["H", pa.H, pb.H], ["mano", pa.A1[2], pb.A1[2]], ["pie", pa.L1[2], pb.L1[2]], ["mano2", pa.A2[2], pb.A2[2]], ["pie2", pa.L2[2], pb.L2[2]]];
  cand.sort((x, y) => Math.hypot(y[2][0] - y[1][0], y[2][1] - y[1][1]) - Math.hypot(x[2][0] - x[1][0], x[2][1] - x[1][1]));
  const [, s, e] = cand[0], d = Math.hypot(e[0] - s[0], e[1] - s[1]); if (d < 8) return "";
  const mx = (s[0] + e[0]) / 2 - (e[1] - s[1]) * .25, my = (s[1] + e[1]) / 2 + (e[0] - s[0]) * .25, ang = Math.atan2(e[1] - my, e[0] - mx);
  const ax = e[0] - Math.cos(ang) * 4, ay = e[1] - Math.sin(ang) * 4, h1 = [ax - Math.cos(ang - .5) * 10, ay - Math.sin(ang - .5) * 10], h2 = [ax - Math.cos(ang + .5) * 10, ay - Math.sin(ang + .5) * 10];
  return `<path d="M${s[0].toFixed(1)} ${s[1].toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${ax.toFixed(1)} ${ay.toFixed(1)}" fill="none" stroke="${PAL.vi}" stroke-width="3.5" stroke-dasharray="7 5" stroke-linecap="round"/><path d="M${h1[0].toFixed(1)} ${h1[1].toFixed(1)} L${ax.toFixed(1)} ${ay.toFixed(1)} L${h2[0].toFixed(1)} ${h2[1].toFixed(1)}" fill="none" stroke="${PAL.vi}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>`; }
const TIPS_Z = {gluteos: "Aprieta glúteos arriba del movimiento.", piernas: "Rodillas en la misma dirección que las puntas de los pies.", core: "Ombligo hacia la columna: abdomen firme todo el tiempo.", espalda: "Espalda neutra: ni redonda ni arqueada de más.",
  pecho: "Codos a unos 45° del cuerpo, no abiertos en T.", brazos: "Codos quietos: solo se mueve el antebrazo.", hombros: "Hombros lejos de las orejas.", cardio: "Ritmo que te deje hablar a ratos; si te mareas, para.", movilidad: "Sin rebotes: respira y suelta en cada exhalación."};
function guiaEj(e) {
  const A = MOV.anims[e.id]; if (!A) return "";
  const n = A.kf.length, idx = n <= 3 ? [...Array(n).keys()] : [0, Math.floor((n - 1) / 2), n - 1];
  const nombres = n === 2 ? FASE_TXT[2] : idx.length === 3 ? FASE_TXT[3] : FASE_TXT[2];
  const pasos = e.como.split(/(?<=[.!?])\s+/).map(x => x.trim()).filter(Boolean);
  return `<div class="ej-guia"><div class="ej-fotos">${idx.map((i, j) => `<figure><span class="ej-n">${j + 1}</span>${fotoPose(e.id, i)}<figcaption>${nombres[j] || "Paso " + (j + 1)}</figcaption></figure>`).join("")}
      <figure class="mov"><span class="ej-n">↻</span>${fotoPose(e.id, idx.at(-1), idx[0])}<figcaption>El movimiento</figcaption></figure></div>
    <div class="ej-leyenda"><span><i class="lz"></i> músculo que trabajas</span><span><i class="lf"></i> hacia dónde te mueves</span></div>
    <ol class="ej-pasos">${pasos.map(x => `<li>${esc(x)}</li>`).join("")}</ol>
    <div class="ej-tips">${e.z.map(z => TIPS_Z[z] ? `<p>✅ ${TIPS_Z[z]}</p>` : "").join("")}<p>🌬️ Exhala en el esfuerzo, inhala al volver.</p></div></div>`;
}
{ const ph2 = pantallaHTML; pantallaHTML = () => { const p = pantalla, html = ph2(); if (p?.modo !== "ejercicio") return html; const e = EJ_ID[p.id]; if (!e) return html;
    return html.replace(/<p class="gym-como">[^]*?<\/p>/, guiaEj(e)); }; }

/* ===================== v28: Casa dividida (compras, nutrición, limpieza) ===================== */
const CATS_COMPRA = [["Frutas y verduras", "🥦", /manzan|banan|plátano|platano|tomate|cebolla|papa|aguacate|limón|limon|lechuga|espinaca|zanahoria|fruta|verdura|fresa|mango|piña|pepino|brócoli|brocoli|ajo|cilantro|pimentón|pimiento|naranja|uva|guayaba|yuca|maracuy|champi/i],
  ["Proteínas", "🍗", /pollo|carne|res|cerdo|pescado|atún|atun|huevo|salmón|salmon|jamón|jamon|pavo|camarón|camaron|tofu|lenteja|frijol|garbanzo|chorizo/i],
  ["Lácteos", "🧀", /leche|queso|yogur|mantequilla|crema(?! dental)|kumis|kéfir|kefir/i],
  ["Limpieza", "🧽", /jabón de loza|detergente|cloro|limpiador|esponja|bolsa|papel de cocina|suavizante|trapero|escoba|desinfect/i],
  ["Higiene y cuidado", "🧴", /papel higi|shampoo|champú|acondicionador|crema dental|pasta dental|cepillo|desodorante|toalla|jabón|jabon|toallitas|protector|algodón|algodon/i],
  ["Bebidas", "🧃", /agua|jugo|gaseosa|refresco|cerveza|vino/i],
  ["Despensa", "🥫", /arroz|pasta|harina|avena|aceite|sal\b|azúcar|azucar|café|cafe|pan\b|arepa|tortilla|cereal|galleta|salsa|especia|miel|granola|maní|mani|nuez|almendra|chocolate|(^|\s)té(\s|$)/i],
  ["Otros", "🛒", /.*/]];
const catCompra = x => x.cat || (CATS_COMPRA.find(c => c[2].test(x.t)) || CATS_COMPRA.at(-1))[0];
const BASICOS = ["Huevos", "Arroz", "Pollo", "Leche", "Tomate", "Cebolla", "Aguacate", "Banano", "Avena", "Pan", "Café", "Papel higiénico", "Jabón de loza", "Agua"];
function casaCompras() {
  const L = db.listas.compras ||= [], pend = L.filter(x => !x.hecha), hechas = L.filter(x => x.hecha), por = {};
  pend.forEach(x => (por[catCompra(x)] ||= []).push(x));
  const ya = new Set(L.map(x => x.t.toLowerCase()));
  const txt = CATS_COMPRA.filter(c => por[c[0]]).map(c => `${c[1]} ${c[0]}\n${por[c[0]].map(x => "• " + x.t).join("\n")}`).join("\n\n");
  return `<section class="t s12 cm-cab"><div><h2>🛒 Lista de compras <span class="chip am">${pend.length} por comprar</span></h2><p class="sub">Se ordena sola por pasillo. Lo del plan de comidas también llega aquí.</p></div>
      <form class="f" data-form="lista" data-l="compras" style="margin:0"><input name="t" placeholder="Ej. 1 kg de pollo, 6 tomates…" required autocomplete="off"><button class="btn">+</button></form>
      <div class="chips cm-bas"><small>Básicos:</small>${BASICOS.filter(b => !ya.has(b.toLowerCase())).map(b => `<button class="chip" data-act="compra-basico" data-id="${b}">+ ${b}</button>`).join("")}</div></section>
    <div class="cm-grid">${CATS_COMPRA.filter(c => por[c[0]]).map(([c, ic]) => `<section class="t cm-cat"><h3>${ic} ${c} <span class="chip">${por[c].length}</span></h3><ul class="lista">${por[c].map(x => `<li data-id="${x.id}">${check("lista-check", x.id, false, `data-l="compras"`)}<span class="txt">${esc(x.t)}</span>
      <select class="cm-mover" data-compra-cat="${x.id}" aria-label="Cambiar de pasillo">${CATS_COMPRA.map(k => `<option ${k[0] === c ? "selected" : ""}>${k[0]}</option>`).join("")}</select><button class="x" data-act="lista-borrar" data-l="compras" data-id="${x.id}" aria-label="Borrar">✕</button></li>`).join("")}</ul></section>`).join("")
      || `<section class="t s12"><p class="vacio">Tu lista está vacía. Agrega lo que necesitas o genera la lista desde tu plan de comidas.</p></section>`}</div>
    <section class="t s12"><div class="fila-btn">${pend.length ? `<button class="btn ro" data-act="copiar-txt" data-t="${esc("🛒 Lista de compras\n\n" + txt)}">📋 Copiar lista para enviar</button>${navigator.share ? `<button class="btn cl" data-act="compra-compartir">Compartir</button>` : ""}` : ""}
      <button class="btn cl" data-act="casa-ir" data-id="Nutrición" data-s2="Plan de la semana">🍽️ Ir a mi plan de comidas</button>${hechas.length ? `<button class="btn cl mini" data-act="limpiar" data-id="compras">Quitar lo comprado (${hechas.length})</button>` : ""}</div>
      ${hechas.length ? `<details style="margin-top:8px"><summary>Ya comprado (${hechas.length})</summary><ul class="lista">${hechas.map(x => `<li class="hecha">${check("lista-check", x.id, true, `data-l="compras"`)}<span class="txt">${esc(x.t)}</span></li>`).join("")}</ul></details>` : ""}</section>`;
}
const LIMP_BASE = {Lunes: ["Lavar la loza", "Sacar la basura"], Martes: ["Baño: lavamanos y espejo"], Miércoles: ["Barrer y trapear"], Jueves: ["Cambiar sábanas", "Lavar ropa"], Viernes: ["Limpiar la nevera"], Sábado: ["Limpieza profunda de cocina"], Domingo: ["Planear comidas y compras"]};
const DIAS_S = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
function casaLimpieza() {
  const R = db.limpieza ||= {rutina: JSON.parse(JSON.stringify(LIMP_BASE)), hecho: {}}, lun = masDias(hoy(), -((fecha(hoy()).getDay() + 6) % 7)), hoyI = (fecha(hoy()).getDay() + 6) % 7;
  const tot = DIAS_S.reduce((s, d) => s + R.rutina[d].length, 0), ok = DIAS_S.reduce((s, d, i) => s + R.rutina[d].filter(t => R.hecho[`${masDias(lun, i)}|${t}`]).length, 0);
  return `<section class="t s12 lp-hero"><div><h2>🧽 Rutina de limpieza</h2><p class="sub">Un poquito cada día y la casa se mantiene sola.</p></div>${anilloM(pct(ok, tot), 70)}</section>
    <div class="lp-sem">${DIAS_S.map((d, i) => { const f = masDias(lun, i); return `<section class="t lp-dia ${i === hoyI ? "hoy" : ""}"><h3>${d}${i === hoyI ? " <span class='chip am'>hoy</span>" : ""}</h3><ul class="lista">${R.rutina[d].map((t, j) => { const k = `${f}|${t}`;
      return `<li class="${R.hecho[k] ? "hecha" : ""}"><input type="checkbox" class="check" data-act="limp" data-id="${esc(k)}" ${R.hecho[k] ? "checked" : ""} aria-label="Hecho"><span class="txt">${esc(t)}</span><button class="x" data-act="limp-x" data-d="${d}" data-id="${j}" aria-label="Quitar">✕</button></li>`; }).join("")}</ul>
      <form class="f" data-form="limp-add" data-d="${d}"><input name="t" placeholder="+ tarea" required><button class="btn mini">+</button></form></section>`; }).join("")}</div>
    <section class="t s12"><h2>📌 Otras tareas de casa</h2>${lista("casa", db.listas.casa ||= [], "Nueva tarea")}</section>`;
}
function casaResumen() {
  const L = db.listas.compras || [], pend = L.filter(x => !x.hecha).length, C = comC(), t = totalesDia(hoy()), M = metasM(), hoyD = DIAS_S[(fecha(hoy()).getDay() + 6) % 7];
  const R = db.limpieza, limpH = R ? R.rutina[hoyD] : LIMP_BASE[hoyD], limpOk = R ? limpH.filter(x => R.hecho[`${hoy()}|${x}`]).length : 0;
  const tile = (ic, t, v, sub, id, s2) => `<button class="cs-tile" data-act="casa-ir" data-id="${id}" ${s2 ? `data-s2="${s2}"` : ""}><span>${ic}</span><b>${v}</b><h3>${t}</h3><small>${sub}</small></button>`;
  return `<section class="t s12 cs-hero"><h2>🏡 Mi casa hoy</h2><div class="cs-tiles">
    ${tile("🛒", "Compras", pend, pend === 1 ? "cosa por comprar" : "cosas por comprar", "Compras")}
    ${tile("🥗", "Nutrición", M ? `${Math.round(t.kcal)}/${M.kcal}` : Math.round(t.kcal), M ? "kcal de hoy" : "kcal registradas hoy", "Nutrición", "Hoy")}
    ${tile("🩺", "Mi nutricionista", nutriPuntaje(hoy()) + "/100", "puntaje de hoy", "Nutrición", "Mi nutricionista")}
    ${tile("🧽", "Limpieza", `${limpOk}/${limpH.length}`, "tareas de hoy", "Limpieza")}
    ${tile("📦", "Lo que necesito", "✈️", "para mi intercambio", "Lo que necesito")}
    ${tile("🏠", "Mi hogar", "💛", "escuela, menú y deseos", "Mi hogar")}</div></section>`;
}
// ---------- Mi nutricionista ----------
function nutriPuntaje(d) { const t = totalesDia(d), M = metasM(), l = regC().filter(x => x.d === d); if (!l.length) return 0;
  let s = 0; if (M) { s += 35 * Math.max(0, 1 - Math.abs(t.kcal - M.kcal) / M.kcal); s += 30 * Math.min(1, t.p / (M.p || 1)); } else s += 40;
  s += Math.min(15, new Set(l.map(x => x.m)).size * 5); s += Math.min(10, new Set(l.map(x => x.ref || x.n)).size * 2.5);
  const agua = db.habitos.find(h => h.med?.tipo === "agua"); s += agua ? 10 * Math.min(1, valH(agua, d) / agua.med.meta) : 5; return Math.round(Math.min(100, s)); }
function platoSVG(t) { const tot = t.p * 4 + t.c * 4 + t.g * 9 || 1, P = t.p * 4 / tot, Cc = t.c * 4 / tot, G = t.g * 9 / tot, R = 62;
  const arco = (a0, a1, c) => { if (a1 - a0 < .001) return ""; const x0 = 80 + R * Math.sin(a0 * 2 * Math.PI), y0 = 80 - R * Math.cos(a0 * 2 * Math.PI), x1 = 80 + R * Math.sin(a1 * 2 * Math.PI), y1 = 80 - R * Math.cos(a1 * 2 * Math.PI); return `<path d="M80 80 L${x0} ${y0} A${R} ${R} 0 ${a1 - a0 > .5 ? 1 : 0} 1 ${x1} ${y1} Z" fill="${c}" stroke="#fff" stroke-width="2"/>`; };
  return `<svg viewBox="0 0 160 160" class="plato"><circle cx="80" cy="80" r="76" fill="#fff" stroke="var(--ma)" stroke-width="3"/><circle cx="80" cy="80" r="68" fill="#F4F1EA"/>${tot > 1 ? arco(0, P, "#3B82C4") + arco(P, P + Cc, "#E0B800") + arco(P + Cc, 1, PAL.ro) : `<text x="80" y="86" text-anchor="middle" font-size="12" fill="var(--ma)">Sin registro</text>`}</svg>`; }
function nutriTips(d) { const t = totalesDia(d), M = metasM(), l = regC().filter(x => x.d === d), out = [], F = fasHoy(d), ent = col("entrenos").some(e => e.fecha === d), agua = db.habitos.find(h => h.med?.tipo === "agua");
  if (!l.length) return [["📝", "Registra lo que comes hoy (receta, comida de fuera o manual) y te doy recomendaciones."]];
  if (M && t.p < M.p * .7) out.push(["🍗", `Vas con ${Math.round(t.p)} g de proteína de ${M.p} g. Suma huevo, pollo, atún, yogur griego o lentejas en tu próxima comida.`]);
  if (M && t.kcal > M.kcal * 1.1) out.push(["⚖️", `Hoy vas ${Math.round(t.kcal - M.kcal)} kcal arriba de tu meta. Para la cena, algo ligero: verduras + proteína.`]);
  if (M && t.kcal < M.kcal * .6 && new Date().getHours() >= 18) out.push(["🍽️", "Comiste poco hoy. No te saltes la cena: tu cuerpo necesita energía para recuperarse."]);
  const tot = t.p * 4 + t.c * 4 + t.g * 9; if (tot && t.g * 9 / tot > .4) out.push(["🥑", "Más del 40 % de tus calorías hoy vienen de grasa. Prefiere cocinar a la plancha o al horno."]);
  if (tot && t.c * 4 / tot > .6) out.push(["🍚", "Hoy fue un día alto en carbohidratos. Acompáñalos con proteína y fibra para que te sacien más."]);
  if (!l.some(x => x.m === "d")) out.push(["🌅", "No registraste desayuno. Un desayuno con proteína te ayuda a llegar con energía al mediodía."]);
  if (agua && valH(agua, d) < agua.med.meta / 2) out.push(["💧", `Llevas ${valH(agua, d)} de ${agua.med.meta} vasos de agua. ¡Tómate uno ahora!`]);
  if (ent) out.push(["💪", "Entrenaste hoy: come proteína + carbohidrato en las 2 horas siguientes para recuperarte."]);
  if (F && F.f === "men") out.push(["🩸", "Estás en tu periodo: prioriza hierro (lentejas, espinaca, carne roja) con vitamina C para absorberlo mejor."]);
  if (F && F.f === "lut") out.push(["🌙", "Fase lútea: es normal tener más hambre. Ten a mano snacks con proteína y magnesio (cacao, nueces, banano)."]);
  return out.length ? out : [["🌟", "¡Vas muy bien hoy! Mantén la variedad y escucha tu hambre."]]; }
function vNutricionista() {
  const d = hoy(), t = totalesDia(d), M = metasM(), sc = nutriPuntaje(d), ds = Array.from({length: 7}, (_, i) => masDias(d, i - 6)), sem = ds.map(x => totalesDia(x)), con = sem.filter(x => x.kcal);
  const prom = k => con.length ? Math.round(con.reduce((a, x) => a + x[k], 0) / con.length) : 0, enRango = M ? con.filter(x => Math.abs(x.kcal - M.kcal) <= M.kcal * .1).length : 0;
  const varied = new Set(regC().filter(x => ds.includes(x.d)).map(x => x.ref || x.n)).size;
  return `<section class="t s12 nu-hero"><div class="nu-top"><div class="nu-sc" style="--p:${sc}"><b>${sc}</b><small>de 100</small></div><div><h2>🩺 Tu nutricionista de bolsillo</h2><p class="sub">Revisa tu día con tus metas, tu ciclo, tu entreno y tu agua. Es una guía general: para un plan clínico, consulta a una nutricionista.</p></div></div></section>
    <section class="t s4"><h2>🍽️ Tu plato de hoy</h2>${platoSVG(t)}<div class="nu-ley"><span><i style="background:#3B82C4"></i>Proteína ${Math.round(t.p)} g</span><span><i style="background:#E0B800"></i>Carbos ${Math.round(t.c)} g</span><span><i style="background:${PAL.ro}"></i>Grasa ${Math.round(t.g)} g</span></div><p class="sub">Ideal aproximado: ¼ proteína, ¼ carbohidrato, ½ verduras.</p></section>
    <section class="t s8"><h2>💬 Recomendaciones de hoy</h2>${nutriTips(d).map(([i, x]) => `<div class="cx-f"><span>${i}</span><p>${x}</p></div>`).join("")}</section>
    <section class="t s12"><h2>📅 Tu semana</h2><div class="nu-kpis"><div class="kpi am"><small>Promedio kcal</small><b>${prom("kcal")}</b><span>${M ? "meta " + M.kcal : "define tu meta"}</span></div><div class="kpi ro"><small>Proteína promedio</small><b>${prom("p")} g</b><span>${M ? "meta " + M.p + " g" : ""}</span></div>
      <div class="kpi"><small>Días en tu rango</small><b>${enRango}/${con.length || 0}</b><span>±10 % de tu meta</span></div><div class="kpi ok"><small>Variedad</small><b>${varied}</b><span>comidas distintas</span></div></div>
      <div class="nu-dias">${ds.map((x, i) => { const s = nutriPuntaje(x); return `<div><i style="height:${Math.max(4, s)}%;background:${s >= 70 ? "var(--am)" : s >= 40 ? "var(--ro2)" : "rgba(20,33,61,.12)"}"></i><b>${s || "–"}</b><span>${fecha(x).toLocaleDateString("es", {weekday: "short"})}</span></div>`; }).join("")}</div>
      ${!M ? `<p class="sub">👉 Define tus metas en «Mis metas» para que el puntaje sea más preciso.</p>` : ""}</section>`;
}
{ const vcN = vComidas; vComidas = () => { const nav0 = `data-act="com-sub" data-id="Mi nutricionista"`;
    if (ui.comSub === "Mi nutricionista") { ui.comSub = "Hoy"; const h = vcN(); ui.comSub = "Mi nutricionista"; const nav = (h.match(/^<nav class="subtabs sub2">[\s\S]*?<\/nav>/) || [""])[0].replace(' class="on"', ' class=""');
      return nav.replace("</nav>", `<button class="on" ${nav0}>🩺 Mi nutricionista</button></nav>`) + vNutricionista(); }
    return vcN().replace(/^(<nav class="subtabs sub2">[\s\S]*?)<\/nav>/, `$1<button ${nav0}>🩺 Mi nutricionista</button></nav>`); }; }
{ const vca = vCasa3; const vCasa4 = () => { const S = ["Resumen", "Compras", "Nutrición", "Limpieza", "Lo que necesito", "Mi hogar"], s = subDe("casa", S), nav = subtabs("casa", S);
    if (s === "Resumen") return nav + casaResumen(); if (s === "Compras") return nav + casaCompras(); if (s === "Limpieza") return nav + casaLimpieza();
    if (s === "Nutrición") { const v = ui.sub.casa; ui.sub.casa = "Comidas"; const h = vca(); ui.sub.casa = v; return h.replace(/<nav class="subtabs"[^]*?<\/nav>/, nav); }
    if (s === "Mi hogar") return nav + vCasaAnt().replace(/<section class="t am"><h2>Tareas de casa<\/h2>[^]*?<\/section>/, "").replace(/<section class="t ro"><h2>Lista de compras<\/h2>[^]*?<\/section>/, "");
    const h = vca(); return h.replace(/<nav class="subtabs"[^]*?<\/nav>/, nav); }; VISTAS.casa = vCasa4; }
Object.assign(ACT, {
  "casa-ir": el => { ui.sub.casa = el.dataset.id; if (el.dataset.s2) ui.comSub = el.dataset.s2; scrollTo({top: 0, behavior: "smooth"}); },
  "compra-basico": el => { (db.listas.compras ||= []).push({id: uid(), t: el.dataset.id, hecha: false}); },
  "compra-compartir": () => { const L = (db.listas.compras || []).filter(x => !x.hecha); navigator.share?.({title: "Lista de compras", text: "🛒 Lista de compras\n" + L.map(x => "• " + x.t).join("\n")}).catch(() => {}); return false; },
  limp: el => { const R = db.limpieza, k = el.dataset.id; R.hecho[k] = !R.hecho[k]; if (!R.hecho[k]) delete R.hecho[k]; },
  "limp-x": el => { db.limpieza.rutina[el.dataset.d].splice(+el.dataset.id, 1); }
});
FORM["limp-add"] = (d, f) => { db.limpieza.rutina[f.dataset.d].push(d.t.trim()); };
document.addEventListener("change", e => { const id = e.target.dataset?.compraCat; if (!id) return; const x = porId(db.listas.compras, id); if (x) { x.cat = e.target.value; guardar(); pintar(); } });

/* ===================== v29: grupo «Mi casa» con secciones propias ===================== */
{ const c = SECC.find(s => s[0] === "casa"); if (c) { c[1] = "Mi hogar"; c[2] = "🏡"; } }
SECC.push(["nutricion", "Nutrición", "🥗"], ["compras", "Compras", "🛒"], ["limpieza", "Limpieza", "🧽"], ["necesito", "Lo que necesito", "📦"]);
{ const v = GRUPOS.find(([n]) => n === "Mi vida"); if (v) v[1] = v[1].filter(x => x !== "casa"); const i = GRUPOS.findIndex(([n]) => n === "Mi vida");
  if (!GRUPOS.some(([n]) => n === "Mi casa")) GRUPOS.splice(i + 1, 0, ["Mi casa", ["casa", "nutricion", "compras", "limpieza", "necesito"]]); }
ORIGEN_SEC.comida = "nutricion"; ORIGEN_SEC.mercado = "compras"; ORIGEN_SEC.hogar = "casa";
const SEC_CASA = {"Compras": "compras", "Nutrición": "nutricion", "Limpieza": "limpieza", "Lo que necesito": "necesito", "Mi hogar": "casa"};
ACT["casa-ir"] = el => { if (el.dataset.s2) ui.comSub = el.dataset.s2; ir(SEC_CASA[el.dataset.id] || "casa"); return false; };

// ---------- COMPRAS: lista, despensa, presupuesto ----------
const DESP_BASE = ["Arroz", "Huevos", "Aceite", "Sal", "Azúcar", "Café", "Avena", "Pasta", "Lentejas", "Frijoles", "Atún", "Leche", "Pan", "Papel higiénico", "Jabón de loza", "Detergente", "Shampoo", "Crema dental"];
const despensa = () => db.despensa ||= DESP_BASE.map(t => ({id: uid(), t, est: "hay"}));
const EST_D = {hay: ["✅", "Hay"], poco: ["⚠️", "Queda poco"], no: ["❌", "Se acabó"]};
function comprasDespensa() {
  const D = despensa(), por = {}; D.forEach(x => (por[catCompra(x)] ||= []).push(x)); const falta = D.filter(x => x.est !== "hay").length;
  return `<section class="t s12"><h2>🏠 Mi despensa <span class="chip ${falta ? "ro" : "am"}">${falta} por reponer</span></h2><p class="sub">Marca cómo vas de cada cosa. Lo que pongas en «Queda poco» o «Se acabó» pasa solo a tu lista de compras.</p>
      <form class="f" data-form="desp-add"><input name="t" placeholder="Agregar algo que siempre tienes en casa" required><button class="btn">+</button></form></section>
    <div class="cm-grid">${CATS_COMPRA.filter(c => por[c[0]]).map(([c, ic]) => `<section class="t cm-cat"><h3>${ic} ${c}</h3>${por[c].map(x => `<div class="dp-f ${x.est}"><span>${esc(x.t)}</span><div class="dp-est">${Object.entries(EST_D).map(([k, [e, t]]) => `<button class="${x.est === k ? "on" : ""}" data-act="desp-est" data-id="${x.id}" data-v="${k}" title="${t}">${e}</button>`).join("")}</div><button class="x" data-act="desp-x" data-id="${x.id}" aria-label="Quitar">✕</button></div>`).join("")}</section>`).join("")}</div>`;
}
function comprasPresupuesto() {
  const mes = hoy().slice(0, 7), P = db.comprasPres ||= {}, pres = +P[mes] || +P.base || 0, L = (db.listas.compras || []).filter(x => !x.hecha), est = L.reduce((s, x) => s + (+x.precio || 0) * (+x.cant || 1), 0);
  const gast = movsMes(mes).filter(x => x.tipo === "gasto" && x.cat === "Comida").reduce((s, x) => s + x.m, 0), merc = movsMes(mes).filter(x => String(x.origen || "").startsWith("mercado:"));
  const meses = Array.from({length: 6}, (_, i) => { const d = new Date(+mes.slice(0, 4), +mes.slice(5) - 1 - (5 - i), 1); return iso(d).slice(0, 7); }), vals = meses.map(k => movsMes(k).filter(x => x.tipo === "gasto" && x.cat === "Comida").reduce((s, x) => s + x.m, 0)), mx = Math.max(pres, ...vals, 1);
  return `<section class="t s12 neg-kpi"><div class="kpi am"><small>Presupuesto de mercado este mes</small><b>${pres ? dinero(pres) : "—"}</b><span>${pres ? `te quedan ${dinero(Math.max(0, pres - gast))}` : "defínelo abajo"}</span></div>
      <div class="kpi ro"><small>Gastado en comida (Finanzas)</small><b>${dinero(gast)}</b><span>${pres ? pct(gast, pres) + "% del presupuesto" : ""}</span></div><div class="kpi"><small>Lo que falta comprar (estimado)</small><b>${dinero(est)}</b><span>${L.filter(x => x.precio).length} de ${L.length} con precio</span></div>
      <div class="kpi ${pres && gast + est > pres ? "mal" : "ok"}"><small>Si compras todo</small><b>${dinero(gast + est)}</b><span>${pres ? (gast + est > pres ? "⚠️ te pasarías" : "✅ dentro del presupuesto") : ""}</span></div></section>
    ${pres ? `<section class="t s12"><div class="barra-p cp-barra"><div style="width:${Math.min(100, pct(gast, pres))}%"></div><i style="left:${Math.min(100, pct(gast + est, pres))}%" title="con lo que falta"></i></div></section>` : ""}
    <section class="t s8"><h2>💲 Precios de tu lista</h2><p class="sub">Pon cantidad y precio aproximado para saber cuánto vas a gastar.</p><div class="neg-tabla"><table><thead><tr><th>Producto</th><th>Cant.</th><th>Precio c/u</th><th>Total</th></tr></thead><tbody>
      ${L.map(x => `<tr><td>${esc(x.t)}</td><td><input type="number" min="0" step="any" data-compra-k="cant" data-id="${x.id}" value="${x.cant || 1}"></td><td><input type="number" min="0" step="any" data-compra-k="precio" data-id="${x.id}" value="${x.precio || ""}" placeholder="0"></td><td>${dinero((+x.precio || 0) * (+x.cant || 1))}</td></tr>`).join("") || `<tr><td colspan="4" class="vacio">Tu lista está vacía</td></tr>`}</tbody></table></div></section>
    <section class="t"><h2>🧾 Ya hice el mercado</h2><form class="f fg" data-form="mercado"><label class="campo full">¿Cuánto pagaste en total?<input name="m" type="number" min="0" step="any" required value="${Math.round(est) || ""}"></label><label class="campo full">¿Dónde?<input name="donde" placeholder="Ej. D1, Éxito, Walmart"></label><button class="btn ro">Guardar en Finanzas</button></form>
      <p class="sub">Lo registro como gasto de «Comida» y marco como comprado lo que tenía precio.</p>
      <form class="f" data-form="comp-pres" style="margin-top:12px"><label class="campo">Presupuesto mensual de mercado<input name="m" type="number" min="0" step="any" value="${P.base || ""}"></label><button class="btn mini">Guardar</button></form></section>
    <section class="t s12"><h2>📊 Comida por mes</h2><div class="hg-sem cp-meses">${meses.map((k, i) => `<div><i style="height:${Math.max(3, 100 * vals[i] / mx)}%;background:${pres && vals[i] > pres ? "var(--ro)" : "var(--am)"}"></i><span>${fecha(k + "-01").toLocaleDateString("es", {month: "short"})}</span></div>`).join("")}</div>
      ${merc.length ? `<ul class="lista">${merc.map(x => `<li><span class="chip">${fCorta(x.d)}</span><span class="txt">${esc(x.c)}</span><b>${dinero(x.m, x.mon)}</b></li>`).join("")}</ul>` : ""}</section>`;
}
function vComprasSec() { const S = ["Mi lista", "Despensa", "Presupuesto"], s = subDe("compras", S);
  return subtabs("compras", S) + (s === "Despensa" ? comprasDespensa() : s === "Presupuesto" ? comprasPresupuesto() : casaCompras()); }
Object.assign(ACT, {
  "desp-est": el => { const x = porId(despensa(), el.dataset.id); x.est = el.dataset.v; const L = db.listas.compras ||= [];
    if (x.est !== "hay" && !L.some(y => !y.hecha && y.t.toLowerCase() === x.t.toLowerCase())) { L.push({id: uid(), t: x.t, hecha: false, desp: x.id}); aviso(`${x.t} → lista de compras 🛒`); } },
  "desp-x": el => { db.despensa = despensa().filter(x => x.id !== el.dataset.id); }
});
FORM["desp-add"] = d => { despensa().push({id: uid(), t: d.t.trim(), est: "hay"}); };
FORM["comp-pres"] = d => { (db.comprasPres ||= {}).base = +d.m || 0; aviso("Presupuesto guardado ✓"); };
FORM.mercado = d => { const m = +d.m; if (!(m > 0)) return; (db.mercados ||= []).push({id: uid(), d: hoy(), m, mon: monBase(), donde: (d.donde || "").trim()});
  (db.listas.compras || []).forEach(x => { if (x.precio && !x.hecha) { x.hecha = true; const dp = x.desp && porId(despensa(), x.desp); if (dp) dp.est = "hay"; } }); fiesta(30); aviso("Mercado guardado en Finanzas 🧾"); };
{ const lc = ACT["lista-check"]; ACT["lista-check"] = el => { const r = lc(el); if (el.dataset.l === "compras") { const x = porId(db.listas.compras, el.dataset.id), dp = x?.desp && porId(despensa(), x.desp); if (dp && x.hecha) dp.est = "hay"; } return r; }; }
document.addEventListener("change", e => { const t = e.target, k = t.dataset?.compraK; if (!k) return; const x = porId(db.listas.compras || [], t.dataset.id); if (x) { x[k] = +t.value || 0; guardar(); pintar(); } });

// ---------- LIMPIEZA: semana + zonas ----------
const ZONAS_L = [["Cocina", "🍳", [["Lavar la loza y el lavaplatos", 1], ["Limpiar mesones y estufa", 2], ["Limpiar el microondas", 7], ["Limpiar la nevera por dentro", 14], ["Botar lo vencido de la despensa", 14], ["Limpiar el horno", 30]]],
  ["Baño", "🛁", [["Lavamanos y espejo", 3], ["Inodoro", 4], ["Ducha y azulejos", 7], ["Cambiar toallas", 4], ["Lavar la cortina o la mampara", 30]]],
  ["Habitación", "🛏️", [["Tender la cama", 1], ["Cambiar sábanas", 7], ["Ordenar el clóset", 30], ["Aspirar o barrer debajo de la cama", 14], ["Voltear el colchón", 90]]],
  ["Sala y comedor", "🛋️", [["Barrer y trapear", 3], ["Quitar el polvo", 7], ["Limpiar ventanas", 30], ["Lavar cojines y mantas", 60]]],
  ["Ropa", "🧺", [["Lavar ropa", 4], ["Doblar y guardar", 4], ["Planchar lo necesario", 7], ["Revisar ropa para donar", 90]]],
  ["Escritorio", "💻", [["Ordenar el escritorio", 7], ["Limpiar pantalla y teclado", 14], ["Organizar archivos y descargas", 30]]]];
function limpZonas() {
  const R = db.limpieza ||= {rutina: JSON.parse(JSON.stringify(LIMP_BASE)), hecho: {}}, Z = R.zonas ||= {};
  const est = (k, f) => { const u = Z[k]; if (!u) return {c: "nuevo", cu: "Sin registrar aún", p: 0}; const n = difDias(u, hoy()), p = Math.max(0, Math.round(100 * (1 - n / f)));
    return {c: n >= f ? "toca" : n >= f * .7 ? "pronto" : "ok", cu: n === 0 ? "Hoy ✨" : n === 1 ? "Ayer" : `Hace ${n} días`, p}; };
  const todas = ZONAS_L.flatMap(([z, , ts]) => ts.map(([t, f]) => ({z, t, f, ...est(z + "|" + t, f)}))), tocan = todas.filter(x => x.c === "toca");
  return `<section class="t s12 lp-hero"><div><h2>🏠 Limpieza por zonas</h2><p class="sub">Cada tarea tiene su frecuencia ideal. Marca lo que vas haciendo y te aviso cuándo vuelve a tocar.</p></div><div class="chips"><span class="chip ro">${tocan.length} tocan</span><span class="chip am">${todas.filter(x => x.c === "pronto").length} pronto</span><span class="chip">${todas.filter(x => x.c === "ok").length} al día</span></div></section>
    ${tocan.length ? `<section class="t s12 lz-toca"><h3>🔔 Lo que toca hoy</h3><div class="chips">${tocan.slice(0, 12).map(x => `<button class="chip ro" data-act="zona-hecha" data-id="${esc(x.z + "|" + x.t)}">✓ ${esc(x.t)} <small>· ${x.z}</small></button>`).join("")}</div></section>` : ""}
    <div class="lp-sem">${ZONAS_L.map(([z, ic, ts]) => { const xs = ts.map(([t, f]) => ({t, f, ...est(z + "|" + t, f)})), sc = Math.round(xs.reduce((s, x) => s + x.p, 0) / xs.length);
      return `<section class="t lz-zona"><h3><span>${ic} ${z}</span>${anilloM(sc, 46)}</h3>${xs.map(x => `<div class="lz-f ${x.c}"><button class="chk ${x.c === "ok" ? "on" : ""}" data-act="zona-hecha" data-id="${esc(z + "|" + x.t)}" aria-label="Hecho hoy">${x.c === "ok" ? "✓" : ""}</button><div><b>${esc(x.t)}</b><small>${x.c === "toca" ? "🔴" : x.c === "pronto" ? "🟡" : x.c === "ok" ? "🟢" : "⚪"} ${x.cu} · cada ${x.f === 1 ? "día" : x.f + " días"}</small></div></div>`).join("")}</section>`; }).join("")}</div>`;
}
function vLimpiezaSec() { const S = ["Mi semana", "Por zonas"], s = subDe("limpieza", S); return subtabs("limpieza", S) + (s === "Por zonas" ? limpZonas() : casaLimpieza()); }
ACT["zona-hecha"] = el => { const Z = (db.limpieza ||= {rutina: JSON.parse(JSON.stringify(LIMP_BASE)), hecho: {}}).zonas ||= {}; const k = el.dataset.id; if (Z[k] === hoy()) delete Z[k]; else { Z[k] = hoy(); fiesta(15); } };

// ---------- MI HOGAR: resumen, cuentas y servicios, mantenimiento ----------
const SERV_BASE = [["Arriendo", "🏠"], ["Luz", "💡"], ["Agua", "🚿"], ["Gas", "🔥"], ["Internet", "📶"], ["Celular", "📱"], ["Administración", "🏢"], ["Streaming", "📺"]];
function vHogar() {
  const H = db.hogar ||= {servicios: [], pagos: {}}, mes = hoy().slice(0, 7), dHoy = +hoy().slice(8);
  const S = [...H.servicios].sort((a, b) => (+a.dia || 31) - (+b.dia || 31)), pag = s => H.pagos[mes + "|" + s.id], pend = S.filter(s => !pag(s)), totM = S.reduce((t, s) => t + (+s.monto || 0), 0);
  return casaResumen().replace(/<button class="cs-tile" data-act="casa-ir" data-id="Mi hogar"[^]*?<\/button>/, "")
    + `<section class="t s8"><h2>🧾 Cuentas y servicios del mes <span class="chip ${pend.length ? "ro" : "am"}">${S.length - pend.length}/${S.length} pagadas</span></h2>
      ${S.map(s => { const p = pag(s), dd = +s.dia || 0, venc = !p && dd && dd < dHoy, pronto = !p && dd && dd >= dHoy && dd - dHoy <= 3;
        return `<div class="sv-f ${p ? "pag" : venc ? "venc" : pronto ? "pronto" : ""}"><span class="sv-ic">${s.ic || "🧾"}</span><div><b>${esc(s.n)}</b><small>${dd ? `Vence el ${dd}` : "Sin fecha"}${venc ? " · ⚠️ vencida" : pronto ? " · pronto" : ""}</small></div><b class="sv-m">${s.monto ? dinero(s.monto, s.mon) : ""}</b>
          <button class="btn ${p ? "am" : "ro"} mini" data-act="serv-pagar" data-id="${s.id}">${p ? "✓ Pagada" : "Pagar"}</button><button class="x" data-act="serv-x" data-id="${s.id}" aria-label="Quitar">✕</button></div>`; }).join("") || `<p class="vacio">Agrega tus cuentas fijas: arriendo, luz, internet…</p>`}
      <form class="f" data-form="serv-add"><select name="n">${SERV_BASE.map(([n, i]) => `<option value="${n}|${i}">${i} ${n}</option>`).join("")}<option value="otro|🧾">🧾 Otro…</option></select><input name="otro" placeholder="Nombre (si es otro)"><input name="monto" type="number" min="0" step="any" placeholder="Monto"><input name="dia" type="number" min="1" max="31" placeholder="Día"><button class="btn">+</button></form>
      <p class="sub">Al marcar «Pagar» se registra como gasto de «Casa» en Finanzas. Total fijo al mes: <b>${dinero(totM)}</b>.</p></section>
    <section class="t"><h2>🔧 Mantenimiento y arreglos</h2>${lista("mant", db.listas.mant ||= [], "Ej. cambiar bombillo del baño")}</section>
    <section class="t"><h2>📇 Contactos de la casa</h2>${lista("contCasa", db.listas.contCasa ||= [], "Ej. Arrendador · 300 000 0000")}</section>
    <section class="t"><h2>🌿 Plantas y cuidados</h2>${lista("plantas", db.listas.plantas ||= [], "Ej. Regar el potus (lunes y jueves)")}</section>`
    + vCasaAnt().replace(/<section class="t am"><h2>Tareas de casa<\/h2>[^]*?<\/section>/, "").replace(/<section class="t ro"><h2>Lista de compras<\/h2>[^]*?<\/section>/, "");
}
Object.assign(ACT, {
  "serv-pagar": el => { const H = db.hogar, s = porId(H.servicios, el.dataset.id), k = hoy().slice(0, 7) + "|" + s.id;
    if (H.pagos[k]) { delete H.pagos[k]; aviso("Pago deshecho"); }
    else { H.pagos[k] = {m: +s.monto || 0, d: hoy(), n: s.n, mon: s.mon || monBase()}; aviso(`${s.ic || "🧾"} ${s.n} pagada ✓`); } },
  "serv-x": el => { db.hogar.servicios = db.hogar.servicios.filter(s => s.id !== el.dataset.id); }
});
FORM["serv-add"] = d => { const [n, ic] = d.n.split("|"); (db.hogar ||= {servicios: [], pagos: {}}).servicios.push({id: uid(), n: n === "otro" ? (d.otro.trim() || "Cuenta") : n, ic, monto: +d.monto || 0, dia: +d.dia || 0, mon: monBase()}); };
// cuentas sin pagar en la agenda
{ const ee = eventosExtra; eventosExtra = () => { const ev = ee(); try { const H = db.hogar; if (H) { const mes = hoy().slice(0, 7); H.servicios.filter(s => +s.dia && !H.pagos[mes + "|" + s.id]).forEach(s => { const d = `${mes}-${String(Math.min(28, +s.dia)).padStart(2, "0")}`, f2 = fecha(d); f2.setDate(f2.getDate() + 1);
    ev.push({id: `x|tablero|sv-${s.id}|f`, title: `🧾 Pagar ${s.n}`, start: fecha(d), end: f2, allDay: true, backgroundColor: PAL.ro, textColor: PAL.ma}); }); } } catch {} return ev; }; }
{ const fa = typeof finanzasAlma === "function" ? finanzasAlma : null; finanzasAlma = quiero => { if (fa) fa(quiero);
    (db.mercados || []).forEach(x => quiero.set("mercado:" + x.id, {tipo: "gasto", c: "Mercado" + (x.donde ? " · " + x.donde : ""), m: x.m, mon: x.mon, cat: "Comida", d: x.d}));
    Object.entries(db.hogar?.pagos || {}).forEach(([k, v]) => { if (v && typeof v === "object" && v.m > 0) quiero.set("hogar:" + k, {tipo: "gasto", c: v.n, m: v.m, mon: v.mon, cat: "Casa", d: v.d}); }); }; }
Object.assign(VISTAS, {casa: vHogar, nutricion: () => vComidas(), compras: vComprasSec, limpieza: vLimpiezaSec, necesito: () => vIntercambio()});
MONTAR.nutricion = () => { const v = ui.sub.casa; ui.sub.casa = "Comidas"; try { MONTAR.casa?.(); } finally { ui.sub.casa = v; } };

/* ===================== v30: Mi día, buscador, captura rápida, widgets y Wrapped ===================== */
// ---------- MI DÍA ----------
function planDelDia() {
  const d = hoy(), it = (() => { try { return itemsCal(d, d); } catch { return []; } })();
  const conH = it.filter(x => x.h && x.tipo !== "Ciclo").sort((a, b) => a.h.localeCompare(b.h)), sinH = it.filter(x => !x.h && !["Ciclo"].includes(x.tipo));
  let atras = []; try { atras = tareasTodas().filter(x => x.d && x.d < d && !x.hecha).slice(0, 6); } catch {}
  const habP = db.habitos.filter(h => tocaH(h, d) && (h.med ? valH(h) < h.med.meta : !h.dias[d]));
  const pri = (db.prioridades || []).filter(x => !x.hecha).slice(0, 3);
  const crecer = [];
  try { if (minHoy() < (idC().meta || 10)) crecer.push({ic: "🗣️", t: `Idiomas: ${minHoy()}/${idC().meta || 10} min`, act: `data-act="ir" data-id="idiomas"`}); } catch {}
  try { if (!(db.ajedrez?.dias || {})[d]) crecer.push({ic: "♟️", t: "Un ejercicio de ajedrez", act: `data-act="ir" data-id="ajedrez"`}); } catch {}
  try { const L = db.libro; if (L && !(L.sesiones || {})[d]) crecer.push({ic: "✍️", t: "Escribir un ratito de mi libro", act: `data-act="ir" data-id="libro"`}); } catch {}
  try { if (!col("entrenos").some(e => e.fecha === d)) crecer.push({ic: "💪", t: "Moverme / entrenar", act: `data-act="ir" data-id="gym"`}); } catch {}
  const casa = []; try { const H = db.hogar, mes = d.slice(0, 7), dd = +d.slice(8); (H?.servicios || []).filter(s => +s.dia && !H.pagos[mes + "|" + s.id] && +s.dia <= dd + 2).forEach(s => casa.push({ic: s.ic || "🧾", t: `Pagar ${s.n}${+s.dia < dd ? " (vencida)" : ""}`, act: `data-act="ir" data-id="casa"`})); } catch {}
  try { const hd = DIAS_S[(fecha(d).getDay() + 6) % 7], R = db.limpieza; const ls = (R?.rutina || LIMP_BASE)[hd] || []; ls.filter(t => !R?.hecho?.[`${d}|${t}`]).slice(0, 2).forEach(t => casa.push({ic: "🧽", t, act: `data-act="ir" data-id="limpieza"`})); } catch {}
  try { const meds = col("medicamentos").filter(m => m.activo); if (meds.length) { const tm = (db.tomas || {})[d] || {}; const n = Object.values(tm).filter(Boolean).length; casa.push({ic: "💊", t: `Medicamentos (${n} tomados)`, act: `data-act="ir" data-id="salud"`}); } } catch {}
  // foco: lo más importante primero
  const foco = [...atras.map(x => ({ic: "⏰", t: x.t, de: `atrasada · ${x.de || ""}`, act: `data-act="ir" data-id="${x.sec || "agenda"}"`})), ...sinH.filter(x => !x.hecha && ["Marca", "Contenido", "Tareas", "Estudio", "Universidad", "Voluntariado"].some(k => String(x.tipo).includes(k))).map(x => ({ic: "🎯", t: x.t, de: x.tipo, act: x.act})),
    ...pri.map(x => ({ic: "⭐", t: x.t, de: "prioridad de la semana", act: `data-act="ir" data-id="inicio"`})), ...db.metas.flatMap(m => (m.acciones || []).filter(a => !a.hecha).slice(0, 1).map(a => ({ic: "🚀", t: a.t, de: m.t, act: `data-act="meta-abrir" data-id="${m.id}"`})))].slice(0, 3);
  return {conH, sinH, atras, habP, foco, crecer, casa};
}
function miDiaHTML() {
  const P = planDelDia(), d = hoy(), hora = new Date().getHours(), ahora = new Date().toTimeString().slice(0, 5);
  const total = P.conH.length + P.sinH.length + P.habP.length, hechas = P.sinH.filter(x => x.hecha).length;
  const fila = (x, extra = "") => `<button class="md-it ${x.hecha ? "hecha" : ""}" ${x.act || ""}><span class="md-ic">${x.ic || (x.h ? "🕒" : "•")}</span><span class="md-t"><b>${esc(x.t)}</b>${x.de || x.tipo ? `<small>${esc(x.de || x.tipo)}</small>` : ""}</span>${extra}</button>`;
  const intenc = (db.intencion || {})[d] || (typeof db.intencion === "string" ? db.intencion : "");
  return `<section class="t s12 md">
    <div class="md-cab"><div><small class="md-fecha">${fLarga(d)}</small><h2>${hora < 12 ? "☀️ Tu plan de hoy" : hora < 19 ? "🌤️ Lo que sigue hoy" : "🌙 Cierra tu día"}</h2>
      <p class="sub">${P.foco.length ? `Si solo haces 3 cosas hoy, que sean estas:` : "Hoy no hay nada urgente: aprovecha para avanzar en tus metas ✨"}</p></div>
      <button class="btn am" data-act="md-pantalla">▶ Empezar mi día</button></div>
    ${P.foco.length ? `<div class="md-foco">${P.foco.map((x, i) => `<button class="md-f" ${x.act}><span class="md-n">${i + 1}</span><b>${esc(x.t)}</b><small>${esc(x.de || "")}</small></button>`).join("")}</div>` : ""}
    <div class="md-cols">
      <div class="md-col"><h3>🕒 Agenda</h3>${P.conH.map(x => fila({...x, ic: x.h}, x.h <= ahora ? "" : "")).join("") || `<p class="vacio">Sin horas fijas hoy</p>`}
        ${P.sinH.length ? `<h3>✅ Tareas de hoy <span class="chip">${hechas}/${P.sinH.length}</span></h3>${P.sinH.slice(0, 8).map(x => fila({...x, ic: x.hecha ? "✓" : "○"})).join("")}` : ""}
        ${P.atras.length ? `<h3>⏰ Se te pasaron</h3>${P.atras.map(x => fila({ic: x.ic || "⏰", t: x.t, de: x.de, act: `data-act="ir" data-id="${x.sec || "agenda"}"`})).join("")}` : ""}</div>
      <div class="md-col"><h3>🌱 Hábitos pendientes <span class="chip">${db.habitos.length - P.habP.length}/${db.habitos.length}</span></h3>${P.habP.slice(0, 6).map(h => fila({ic: h.med?.ic || "✔", t: h.t, de: h.med ? `${valH(h)}/${h.med.meta} ${h.med.u}` : "", act: `data-act="ir" data-id="habitos"`})).join("") || `<p class="vacio">¡Todos listos! 🎉</p>`}
        ${P.crecer.length ? `<h3>📚 Para crecer</h3>${P.crecer.map(x => fila(x)).join("")}` : ""}
        ${P.casa.length ? `<h3>🏡 Casa y cuidado</h3>${P.casa.map(x => fila(x)).join("")}` : ""}</div></div>
    <div class="md-pie"><button class="btn cl mini" data-act="captura">💭 Anotar algo</button><button class="btn cl mini" data-act="buscar">🔎 Buscar</button><button class="btn cl mini" data-act="ir" data-id="wrapped">⭐ Guardar un momento</button><span class="sub">${total} cosas en tu día</span></div></section>`;
}
function miDiaPantalla() { const P = planDelDia(), L = [...P.foco.map(x => ({...x, g: "Lo más importante"})), ...P.conH.map(x => ({...x, ic: x.h, g: "Agenda"})), ...P.sinH.filter(x => !x.hecha).map(x => ({...x, g: "Tareas"})), ...P.habP.map(h => ({ic: h.med?.ic || "✔", t: h.t, g: "Hábitos", act: `data-act="ir" data-id="habitos"`})), ...P.crecer.map(x => ({...x, g: "Para crecer"})), ...P.casa.map(x => ({...x, g: "Casa"}))];
  const i = Math.min(ui.mdI || 0, Math.max(0, L.length - 1)), x = L[i];
  return `<div class="pantalla md-pt"><div class="pt-barra"><button class="btn cl mini" data-act="md-cerrar">✕ Cerrar</button><span class="sp"></span><span class="chip">${L.length ? i + 1 : 0}/${L.length}</span></div>
    <div class="md-pt-c">${x ? `<small>${esc(x.g)}</small><div class="md-pt-ic">${x.ic || "•"}</div><h1>${esc(x.t)}</h1>${x.de ? `<p>${esc(x.de)}</p>` : ""}
      <div class="fila-btn" style="justify-content:center"><button class="btn cl" data-act="md-mov" data-id="-1" ${i ? "" : "disabled"}>← Antes</button><button class="btn am" ${x.act || ""} data-md-cierra="1">Ir a hacerlo</button><button class="btn ro" data-act="md-mov" data-id="1">${i < L.length - 1 ? "Siguiente →" : "Terminar ✨"}</button></div>
      <div class="md-prog"><i style="width:${pct(i + 1, L.length)}%"></i></div>` : `<h1>Tu día está libre 🌿</h1><p>Descansa o avanza en una meta.</p>`}</div></div>`; }
Object.assign(ACT, {
  "md-pantalla": () => { ui.mdI = 0; ui.mdOn = true; },
  "md-cerrar": () => { ui.mdOn = false; },
  "md-mov": el => { const n = (ui.mdI || 0) + +el.dataset.id, tot = document.querySelector(".md-pt .chip")?.textContent.split("/")[1]; if (tot && n >= +tot) { ui.mdOn = false; fiesta(60); aviso("¡Día planeado! A por todo ✨"); } else ui.mdI = Math.max(0, n); }
});
document.addEventListener("click", e => { if (e.target.closest?.("[data-md-cierra]")) ui.mdOn = false; }, true);
{ const vi = VISTAS.inicio; VISTAS.inicio = (...a) => { const h = vi(...a), k = h.indexOf('<section class="hero'); let i = k >= 0 ? h.indexOf("</section>", k) + 10 : 0;
    return (ui.mdOn ? miDiaPantalla() : "") + h.slice(0, i) + miDiaHTML() + h.slice(i); }; }

// ---------- BUSCADOR más completo ----------
{ const ib = indiceBusqueda; indiceBusqueda = () => { const r = ib(), add = o => r.push(o);
    try { r.forEach(x => { if (x.plato || x.de === "receta") x.sec = "nutricion"; if (x.abrir?.c === "notas") { x.sec = "ideas"; x.nota = x.abrir.id; delete x.abrir; x.de = "nota de Mi cerebro"; } }); } catch {}
    try { (db.negocios || []).forEach(n => { add({t: n.n, q: `${n.n} ${n.tipo} ${Object.values(n.plan || {}).join(" ")}`, de: "plan de negocio", sec: "negocio"}); (n.prods || []).forEach(p => add({t: p.n, q: p.n, de: `producto de ${n.n}`, sec: "negocio"})); (n.hitos || []).forEach(h => add({t: h.t, q: h.t, de: `hito de ${n.n}`, sec: "negocio"})); }); } catch {}
    try { (db.despensa || []).forEach(x => add({t: x.t, q: x.t, de: `despensa · ${EST_D[x.est][1]}`, sec: "compras"})); } catch {}
    try { (db.hogar?.servicios || []).forEach(s => add({t: s.n, q: s.n, de: `cuenta del hogar · día ${s.dia || "?"}`, sec: "casa"})); } catch {}
    try { Object.entries(db.bien || {}).forEach(([d, b]) => { if (b.nota) add({t: `Bienestar del ${fCorta(d)}`, q: `${b.nota} ${(b.emociones || []).join(" ")}`, de: "check-in de salud", sec: "salud"}); }); } catch {}
    try { (db.wrapped?.momentos || []).forEach(m => add({t: m.t, q: `${m.t} ${m.cat || ""}`, de: `momento Wrapped · ${fCorta(m.d)}`, sec: "wrapped"})); } catch {}
    try { const C = JSON.parse(localStorage.getItem("contenido1") || "{}"); (C.posts || []).forEach(p => add({t: p.titulo || "(post)", q: `${p.titulo || ""} ${p.guion || ""} ${p.notas || ""} ${p.caption || ""} ${p.formato || ""}`, de: `post · ${p.estado || ""}${p.fecha ? " · " + fCorta(p.fecha) : ""}`, sec: "contenido"})); } catch {}
    try { (db.planCuidado ? [db.planCuidado] : []).forEach(c => add({t: "Mi plan de autocuidado", q: Object.values(c).join(" "), de: "salud · mente", sec: "salud"})); } catch {}
        try { SECC.forEach(([id, n, ic]) => add({t: `${ic} ${n}`, q: n, de: "sección", sec: id, p0: 1})); } catch {}
    return r; }; }
const GRUPO_DE = id => (GRUPOS.find(g => g[1].includes(id)) || ["Otros"])[0];
{ const bh = buscarHTML; buscarHTML = () => { let h = bh(); const f = ui.bqF || "Todo", gs = ["Todo", ...GRUPOS.map(g => g[0])];
    if (f !== "Todo" && ui.bres) { const keep = new Set(); ui.bres.forEach((x, i) => { if (GRUPO_DE(x.sec) === f) keep.add(i); }); h = h.replace(/<li><button data-act="buscar-ir" data-id="(\d+)">[^]*?<\/li>/g, (m, i) => keep.has(+i) ? m : ""); }
    const q = sinTilde((ui.bq || "").trim()); if (q) h = h.replace(/(<button data-act="buscar-ir"[^>]*><b>)([^<]*)(<\/b>)/g, (m, a, t, b) => { const i = sinTilde(t).indexOf(q.split(/\s+/)[0]); return i < 0 ? m : a + t.slice(0, i) + "<mark>" + t.slice(i, i + q.split(/\s+/)[0].length) + "</mark>" + t.slice(i + q.split(/\s+/)[0].length) + b; });
    const rec = (JSON.parse(localStorage.getItem("hub:bqRec") || "[]")).slice(0, 6);
    const chips = `<div class="bq-filtros">${gs.map(g => `<button class="chip ${g === f ? "vi" : ""}" data-act="bq-f" data-id="${g}">${g}</button>`).join("")}</div>${!q && rec.length ? `<div class="bq-rec"><small>Recientes:</small>${rec.map(r => `<button class="chip" data-act="bq-rec" data-id="${esc(r)}">${esc(r)}</button>`).join("")}</div>` : ""}`;
    return h.replace('<ul class="bq-res">', chips + '<ul class="bq-res">'); }; }
Object.assign(ACT, {
  "bq-f": el => { ui.bqF = el.dataset.id; const b = document.getElementById("buscador"); if (b) { b.innerHTML = buscarHTML(); b.querySelector("#bq")?.focus(); } return false; },
  "bq-rec": el => { ui.bq = el.dataset.id; const b = document.getElementById("buscador"); if (b) { b.innerHTML = buscarHTML(); b.querySelector("#bq")?.focus(); } return false; }
});
{ const bi = ACT["buscar-ir"]; ACT["buscar-ir"] = el => { const x = ui.bres?.[+el.dataset.id]; try { const q = (ui.bq || "").trim(); if (q) { const R = JSON.parse(localStorage.getItem("hub:bqRec") || "[]").filter(r => r !== q); R.unshift(q); localStorage.setItem("hub:bqRec", JSON.stringify(R.slice(0, 8))); } } catch {}
    if (x?.nota) { ui.cerSel = x.nota; ui.sub.ideas = "Tablero"; }
    if (x && (x.plato || x.abrir?.c === "recetas" || x.sec === "casa" && x.de === "receta")) x.sec = "nutricion"; return bi(el); }; }

// ---------- CAPTURA RÁPIDA (Mi cerebro, desde cualquier lado) ----------
const TIPOS_CAP = [["Pensamiento", "💭"], ["Algo que vi", "👀"], ["Idea", "✨"], ["Aprendizaje", "💡"], ["Pregunta", "❓"], ["Cita", "❝"], ["Wrapped", "⭐"]];
function capturaHTML() { const C = ui.cap || {tipo: "Pensamiento"};
  return `<div class="cap-fondo"><form class="cap" data-form="captura"><div class="cap-cab"><h2>¿Qué tienes en mente?</h2><button type="button" class="x" data-act="cap-cerrar" aria-label="Cerrar">✕</button></div>
    <div class="cap-tipos">${TIPOS_CAP.map(([k, i]) => `<button type="button" class="${C.tipo === k ? "on" : ""}" data-act="cap-tipo" data-id="${k}"><span>${i}</span>${k === "Wrapped" ? "Momento para mi Wrapped" : k}</button>`).join("")}</div>
    <div class="cap-txt"><textarea name="titulo" id="cap-t" rows="3" required placeholder="${C.tipo === "Algo que vi" ? "Ej. Un reel de una marca que hizo un carrusel genial…" : C.tipo === "Wrapped" ? "Ej. Mi primer cliente de Alma Studio 🎉" : "Escríbelo como te salga…"}">${esc(C.titulo || "")}</textarea>${"webkitSpeechRecognition" in window || "SpeechRecognition" in window ? `<button type="button" class="cap-voz ${ui.capVoz ? "on" : ""}" data-act="cap-voz" title="Dictar">🎙️</button>` : ""}</div>
    <input name="ref" placeholder="🔗 Link (YouTube, Instagram, artículo…) opcional" value="${esc(C.ref || "")}"><input name="temas" placeholder="# temas, separados por comas" value="${esc(C.temas || "")}">
    <label class="cap-foto">📷 Agregar foto<input type="file" accept="image/*" data-cap-foto hidden></label>${C.foto ? `<img class="cap-prev" src="${C.foto}" alt="">` : ""}
    <div class="fila-btn"><button class="btn am">Guardar ${TIPOS_CAP.find(t => t[0] === C.tipo)?.[1] || ""}</button><span class="sub">Se guarda en ${C.tipo === "Wrapped" ? "tu Wrapped ⭐" : "Mi cerebro 🧠"}</span></div></form></div>`; }
function pintarCaptura() { let c = document.getElementById("captura"); if (!ui.capOn) { c?.remove(); return; } if (!c) { c = document.createElement("div"); c.id = "captura"; document.body.appendChild(c); c.addEventListener("click", e => { if (e.target.classList.contains("cap-fondo")) { capGuardarTxt(); ui.capOn = false; pintarCaptura(); } }); } c.innerHTML = capturaHTML(); setTimeout(() => document.getElementById("cap-t")?.focus(), 30); }
const capGuardarTxt = () => { const f = document.querySelector("[data-form=captura]"); if (!f) return; ui.cap = {...ui.cap, titulo: f.titulo.value, ref: f.ref.value, temas: f.temas.value}; };
let capRec = null;
Object.assign(ACT, {
  captura: () => { ui.capOn = true; ui.cap ||= {tipo: "Pensamiento"}; pintarCaptura(); return false; },
  "cap-cerrar": () => { ui.capOn = false; pintarCaptura(); return false; },
  "cap-tipo": el => { capGuardarTxt(); ui.cap.tipo = el.dataset.id; pintarCaptura(); return false; },
  "cap-voz": () => { capGuardarTxt(); const SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR) return false;
    if (capRec) { capRec.stop(); capRec = null; ui.capVoz = false; pintarCaptura(); return false; }
    capRec = new SR(); capRec.lang = "es-CO"; capRec.interimResults = false; capRec.onresult = ev => { const t = [...ev.results].map(r => r[0].transcript).join(" "); ui.cap.titulo = ((ui.cap.titulo || "") + " " + t).trim(); pintarCaptura(); };
    capRec.onend = () => { capRec = null; ui.capVoz = false; pintarCaptura(); }; capRec.start(); ui.capVoz = true; pintarCaptura(); return false; }
});
FORM.captura = d => { const C = ui.cap || {}, t = (d.titulo || "").trim(); if (!t) return;
  if (C.tipo === "Wrapped") (db.wrapped ||= {momentos: []}).momentos.push({id: uid(), d: hoy(), t, foto: C.foto || "", ref: d.ref || "", cat: "Momento"});
  else col("notas").push({id: uid(), tipo: C.tipo, titulo: t.split("\n")[0].slice(0, 140), texto: t.includes("\n") ? t.split("\n").slice(1).join("\n") : "", temas: d.temas || "", ref: (d.ref || "").trim(), foto: C.foto || "", fecha: hoy(), creado: hoy()});
  ui.cap = {tipo: C.tipo}; ui.capOn = false; pintarCaptura(); fiesta(20); aviso(C.tipo === "Wrapped" ? "Guardado en tu Wrapped ⭐" : "Guardado en Mi cerebro 🧠"); };
document.addEventListener("change", e => { if (!e.target.matches?.("[data-cap-foto]") || !e.target.files[0]) return; capGuardarTxt(); reducirImg(e.target.files[0], 900).then(src => { if (src) { ui.cap.foto = src; pintarCaptura(); } }); });
{ const bq = document.querySelector("[data-act=buscar]"); if (bq && !document.querySelector(".cabecera [data-act=captura]")) bq.insertAdjacentHTML("beforebegin", `<button class="btn-icono" data-act="captura" aria-label="Anotar algo rápido" title="Anotar algo rápido">💭</button>`); }
// tarjetas del tablero: miniatura de YouTube y dominio del link
const ytId = u => (String(u || "").match(/(?:youtu\.be\/|v=|shorts\/)([\w-]{11})/) || [])[1];
{ const ct = cerTablero; cerTablero = () => `<section class="t s12 cv-cap"><button class="cv-cap-b" data-act="captura"><span>💭</span><b>¿Qué tienes en mente?</b><small>Pensamientos, cosas que viste, links, fotos o notas de voz</small></button>${cerRecuerdo()}</section>` + ct().replace(/<button class="cv-nota ([^"]*)" data-act="cer-sel" data-id="([^"]+)"([^>]*)>/g, (m, cls, id, rest) => { const n = porId(col("notas"), id); if (!n?.ref) return m; const y = ytId(n.ref);
    let dom = ""; try { dom = new URL(n.ref).hostname.replace(/^www\./, ""); } catch {}
    return m + (y && !n.foto ? `<span class="cv-yt"><img src="https://i.ytimg.com/vi/${y}/mqdefault.jpg" alt="" loading="lazy"><i>▶</i></span>` : "") + (dom ? `<span class="cv-link">🔗 ${esc(dom)}</span>` : ""); })
; }
function cerRecuerdo() { const ns = col("notas").filter(n => (n.fecha || n.creado || hoy()) < masDias(hoy(), -6)); if (!ns.length) return "";
  const n = ns[Math.floor(fecha(hoy()).getTime() / 864e5) % ns.length]; return `<button class="cv-recuerdo" data-act="cer-sel" data-id="${n.id}"><small>🔁 Un recuerdo de tu cerebro · ${n.fecha ? fCorta(n.fecha) : ""}</small><b>${esc(n.titulo)}</b></button>`; }

// ---------- WIDGETS: portada, fondo y sticker por sección ----------
const FONDOS = {nada: "Ninguno", puntos: "Puntitos", rayas: "Rayas", cuadros: "Cuadritos", ondas: "Ondas", estrellas: "Estrellitas", flores: "Flores"};
const STICKERS = ["✨", "🌸", "🎀", "⭐", "🌙", "☀️", "🍓", "🦋", "🌷", "💖", "📌", "🧸", "🍒", "🌈", "☁️", "🫧", "🐚", "🌻", "🍋", "🧿"];
const deco = id => (db.deco ||= {})[id] ||= {};
function bannerSec(id) { const D = (db.deco || {})[id]; if (!D || (!D.foto && !D.st && !D.frase)) return "";
  return `<section class="t s12 sec-banner ${D.foto ? "con-foto" : ""}" style="${D.foto ? `background-image:url('${D.foto}')` : ""}"><div class="sb-in">${D.st ? `<span class="sb-st">${D.st}</span>` : ""}${D.frase ? `<p>${esc(D.frase)}</p>` : ""}</div>${(D.st2 || "") ? `<span class="sb-st2">${D.st2}</span>` : ""}</section>`; }
function decoPanel(id) { const D = deco(id);
  return `<section class="t s12 deco-p"><h2>🎨 Personaliza «${esc(SECC.find(s => s[0] === id)?.[1] || id)}»</h2>
    <div class="deco-g"><div><b>Portada</b><label class="btn cl mini">📷 Subir foto<input type="file" accept="image/*" data-deco-foto="${id}" hidden></label>${D.foto ? `<button class="btn cl mini" data-act="deco-set" data-id="${id}" data-k="foto" data-v="">Quitar</button>` : ""}</div>
      <div><b>Frase</b><input data-deco-frase="${id}" value="${esc(D.frase || "")}" placeholder="Ej. Hecho es mejor que perfecto"></div>
      <div><b>Fondo de la página</b><div class="chips">${Object.entries(FONDOS).map(([k, n]) => `<button class="chip ${(D.fondo || "nada") === k ? "vi" : ""}" data-act="deco-set" data-id="${id}" data-k="fondo" data-v="${k}">${n}</button>`).join("")}</div></div>
      <div><b>Stickers</b><div class="deco-st">${STICKERS.map(s => `<button class="${D.st === s ? "on" : ""}" data-act="deco-set" data-id="${id}" data-k="st" data-v="${s}">${s}</button>`).join("")}</div>
        <div class="deco-st">${STICKERS.map(s => `<button class="${D.st2 === s ? "on" : ""}" data-act="deco-set" data-id="${id}" data-k="st2" data-v="${s}">${s}</button>`).join("")}</div></div></div>
    <div class="fila-btn"><button class="btn am mini" data-act="deco-cerrar">Listo</button><button class="btn cl mini" data-act="deco-reset" data-id="${id}">Quitar todo</button></div></section>`; }
Object.assign(ACT, {
  "deco-abrir": () => { ui.decoOn = !ui.decoOn; },
  "deco-cerrar": () => { ui.decoOn = false; },
  "deco-set": el => { const D = deco(el.dataset.id), k = el.dataset.k, v = el.dataset.v; D[k] = D[k] === v && k !== "fondo" ? "" : v; },
  "deco-reset": el => { delete db.deco[el.dataset.id]; }
});
document.addEventListener("change", e => { const t = e.target;
  if (t.dataset?.decoFoto && t.files[0]) reducirImg(t.files[0], 1400, .8).then(src => { if (src) { deco(t.dataset.decoFoto).foto = src; guardar(); pintar(); } });
  else if (t.dataset?.decoFrase) { deco(t.dataset.decoFrase).frase = t.value.trim(); guardar(); pintar(); } });
{ const pr = postRender; postRender = (...a) => { const r = pr(...a); try {
    const v = document.getElementById("vista"), id = actual, D = (db.deco || {})[id] || {};
    document.body.dataset.fondo = D.fondo || "nada";
    if (!v.querySelector(".sec-banner") && !v.querySelector(".deco-p")) { const html = (ui.decoOn ? decoPanel(id) : "") + bannerSec(id); if (html) v.insertAdjacentHTML("afterbegin", html); }
    if (!document.querySelector("[data-act=deco-abrir]")) document.querySelector("[data-act=buscar]")?.insertAdjacentHTML("beforebegin", `<button class="btn-icono" data-act="deco-abrir" aria-label="Personalizar esta sección" title="Portada, fondo y stickers">🖼️</button>`);
  } catch (err) { console.warn(err); } return r; }; }

// ---------- WRAPPED ----------
SECC.push(["wrapped", "Mi Wrapped", "⭐"]); SEC_N.wrapped = "⭐ Mi Wrapped";
{ const g = GRUPOS.find(([n]) => n === "Mi día"); if (g && !g[1].includes("wrapped")) g[1].push("wrapped"); }
function statsAno(Y) { const en = d => String(d || "").startsWith(String(Y)), s = [];
  const libros = col("libros").filter(l => l.estado === "Leído" && en(l.fin || l.creado)); s.push(["📚", libros.length, libros.length === 1 ? "libro leído" : "libros leídos", libros.slice(0, 3).map(l => l.titulo).join(" · ")]);
  let pags = 0; db.habitos.filter(h => h.med?.tipo === "leer").forEach(h => Object.entries(h.vals || {}).forEach(([d, v]) => { if (en(d)) pags += +v; })); if (pags) s.push(["📖", pags.toLocaleString("es"), "páginas leídas", ""]);
  let hd = 0; db.habitos.forEach(h => Object.keys(h.dias || {}).forEach(d => { if (en(d)) hd++; })); s.push(["🔥", hd, "veces cumpliste un hábito", ""]);
  const metas = db.metas.filter(m => progMeta(m) === 100); s.push(["🎯", metas.length, metas.length === 1 ? "meta cumplida" : "metas cumplidas", metas.slice(0, 2).map(m => m.t).join(" · ")]);
  const ent = col("entrenos").filter(e => en(e.fecha)); if (ent.length) s.push(["💪", ent.length, "entrenos", ""]);
  try { const min = Object.entries(idC().dias).filter(([d]) => en(d)).reduce((a, [, v]) => a + (v.seg || 0), 0) / 60; if (min) s.push(["🗣️", Math.round(min), "minutos de idiomas", ""]); } catch {}
  const grat = Object.keys(db.diario || {}).filter(en).length; if (grat) s.push(["🙏", grat, "días agradeciendo", ""]);
  const notas = col("notas").filter(n => en(n.fecha || n.creado)).length; if (notas) s.push(["🧠", notas, "ideas guardadas en tu cerebro", ""]);
  try { const C = JSON.parse(localStorage.getItem("contenido1") || "{}"), pub = (C.posts || []).filter(p => /publicad/i.test(p.estado || "") && en(p.fecha)); if (pub.length) s.push(["🎬", pub.length, "posts publicados", ""]); } catch {}
  const col_ = col("colabs").filter(c => c.pago === "Pagado" && en(c.fecha || c.creado)); if (col_.length) s.push(["🤝", col_.length, "colaboraciones pagadas", ""]);
  const viajes = col("viajes").filter(v => en(v.inicio)); if (viajes.length) s.push(["✈️", viajes.length, viajes.length === 1 ? "viaje" : "viajes", viajes.map(v => v.destino).slice(0, 3).join(" · ")]);
  const bi = Object.entries(db.bien || {}).filter(([d, b]) => en(d) && b.animo); if (bi.length) { const em = {}; bi.forEach(([, b]) => (b.emociones || []).forEach(x => em[x] = (em[x] || 0) + 1)); const top = Object.entries(em).sort((a, b) => b[1] - a[1])[0]; s.push(["💗", bi.length, "días que te escuchaste", top ? `Lo que más sentiste: ${top[0].toLowerCase()}` : ""]); }
  return s; }
const CATS_W = ["Momento", "Logro", "Viaje", "Persona", "Aprendizaje", "Primera vez", "Contenido", "Alma Studio"];
function vWrapped() {
  const W = db.wrapped ||= {momentos: []}, Y = ui.wrY || +hoy().slice(0, 4), ms = W.momentos.filter(m => String(m.d).startsWith(String(Y))).sort((a, b) => b.d.localeCompare(a.d)), S = statsAno(Y);
  const anos = [...new Set([+hoy().slice(0, 4), +hoy().slice(0, 4) + 1, ...W.momentos.map(m => +String(m.d).slice(0, 4))])].sort();
  if (ui.wrHist) return wrappedHistorias(Y, S, ms);
  return `<section class="t s12 wr-hero"><div><small>Tu año en historias</small><h2>⭐ Mi Wrapped ${Y}</h2><p>Guarda momentos durante el año y al final mira tu resumen como historias: libros, hábitos, metas, contenido y lo que viviste.</p>
      <div class="fila-btn">${anos.map(a => `<button class="chip ${a === Y ? "am" : ""}" data-act="wr-y" data-id="${a}">${a}</button>`).join("")}<button class="btn am" data-act="wr-hist">▶ Ver mis historias</button></div></div></section>
    <section class="t s8"><h2>➕ Guardar un momento</h2><form class="f fg" data-form="wr-add"><label class="campo full">¿Qué pasó?<input name="t" required placeholder="Ej. Firmé mi primer cliente de Alma Studio"></label>
      <label class="campo">Fecha<input name="d" type="date" value="${hoy()}"></label><label class="campo">Tipo<select name="cat">${CATS_W.map(c => `<option>${c}</option>`).join("")}</select></label>
      <label class="campo full">Foto<input name="foto" type="file" accept="image/*" data-wr-foto></label><button class="btn ro">Guardar ⭐</button></form></section>
    <section class="t s4 wr-cuenta"><h2>📊 Así va tu ${Y}</h2>${S.slice(0, 6).map(([i, n, t]) => `<div class="wr-mini"><span>${i}</span><b>${n}</b><small>${t}</small></div>`).join("")}</section>
    <section class="t s12"><h2>🖼️ Mis momentos ${Y} <span class="chip">${ms.length}</span></h2><div class="wr-muro">${ms.map(m => `<figure class="wr-m ${m.foto ? "foto" : ""}">${m.foto ? `<img src="${m.foto}" alt="">` : `<span class="wr-e">${{Logro: "🏆", Viaje: "✈️", Persona: "💞", Aprendizaje: "💡", "Primera vez": "🌟", Contenido: "🎬", "Alma Studio": "🌸"}[m.cat] || "⭐"}</span>`}<figcaption><small>${fCorta(m.d)} · ${esc(m.cat || "Momento")}</small><b>${esc(m.t)}</b></figcaption><button class="x" data-act="wr-x" data-id="${m.id}" aria-label="Borrar">✕</button></figure>`).join("") || `<p class="vacio">Todavía no hay momentos de ${Y}. Guarda el primero ✨ (también desde el botón 💭).</p>`}</div></section>`;
}
function wrappedHistorias(Y, S, ms) {
  const slides = [{tit: `Tu ${Y}`, big: "⭐", sub: `${db.ajustes.nombre ? esc(db.ajustes.nombre) + ", este" : "Este"} fue tu año. Vamos a verlo 👀`},
    ...S.filter(x => +String(x[1]).replace(/\D/g, "") > 0).map(([i, n, t, x]) => ({big: i, num: n, tit: t, sub: x ? esc(x) : ""})),
    ...ms.slice(0, 12).reverse().map(m => ({foto: m.foto, tit: esc(m.t), sub: `${fCorta(m.d)} · ${esc(m.cat || "")}`, big: m.foto ? "" : "📸"})),
    {tit: `Gracias, ${Y} 💖`, big: "🌈", sub: `Lo que viene en ${Y + 1} va a ser aún mejor.`}];
  const i = Math.min(ui.wrI || 0, slides.length - 1), s = slides[i], fondos = ["linear-gradient(160deg,#FF8FB8,#7B1E3A)", "linear-gradient(160deg,#14213D,#7B1E3A)", "linear-gradient(160deg,#7B1E3A,#FF8FB8)", "linear-gradient(160deg,#14213D,#3b4f7d)", "linear-gradient(160deg,#5a1630,#14213D)"];
  return `<div class="pantalla wr-pt" style="background:${s.foto ? `linear-gradient(transparent 40%,rgba(0,0,0,.7)),url('${s.foto}') center/cover` : fondos[i % fondos.length]}">
    <div class="wr-barras">${slides.map((_, k) => `<i class="${k < i ? "ya" : k === i ? "ahora" : ""}"></i>`).join("")}</div><button class="btn cl mini wr-cerrar" data-act="wr-cerrar">✕</button>
    <button class="wr-zona izq" data-act="wr-mov" data-id="-1" aria-label="Anterior"></button><button class="wr-zona der" data-act="wr-mov" data-id="1" data-n="${slides.length}" aria-label="Siguiente"></button>
    <div class="wr-s">${s.big ? `<div class="wr-big">${s.big}</div>` : ""}${s.num != null ? `<div class="wr-num">${s.num}</div>` : ""}<h1>${s.tit}</h1>${s.sub ? `<p>${s.sub}</p>` : ""}</div></div>`;
}
Object.assign(ACT, {
  "wr-y": el => { ui.wrY = +el.dataset.id; },
  "wr-hist": () => { ui.wrHist = true; ui.wrI = 0; },
  "wr-cerrar": () => { ui.wrHist = false; },
  "wr-mov": el => { const n = (ui.wrI || 0) + +el.dataset.id; if (el.dataset.n && n >= +el.dataset.n) { ui.wrHist = false; fiesta(80); } else ui.wrI = Math.max(0, n); },
  "wr-x": el => { db.wrapped.momentos = db.wrapped.momentos.filter(m => m.id !== el.dataset.id); }
});
let wrFoto = "";
document.addEventListener("change", e => { if (e.target.matches?.("[data-wr-foto]") && e.target.files[0]) reducirImg(e.target.files[0], 1000).then(src => { wrFoto = src || ""; }); });
FORM["wr-add"] = d => { (db.wrapped ||= {momentos: []}).momentos.push({id: uid(), d: d.d || hoy(), t: d.t.trim(), cat: d.cat, foto: wrFoto}); wrFoto = ""; fiesta(40); aviso("Momento guardado ⭐"); };
VISTAS.wrapped = vWrapped;



// ---------- Hábitos: mi mínimo visible en cada tarjeta ----------
{ const tc = tarjetaCrear; tarjetaCrear = h => { let html = tc(h); const min = h.dias[hoy()] === "min";
    const bloque = h.minimo ? `<div class="hab-minimo"><span>🪶 <b>Mi mínimo:</b> ${esc(h.minimo)}</span>${h.med ? `<button class="btn ${min ? "am" : "cl"} mini" data-act="hab-min" data-id="${h.id}">${min ? "✓ " : ""}Hice el mínimo</button>` : ""}<button class="enlace-b" data-act="hab-min-ed" data-id="${h.id}">Cambiar</button></div>`
      : `<form class="hab-minimo" data-form="hab-minimo" data-id="${h.id}"><span>🪶 <b>¿Cuál es tu mínimo?</b></span><input name="m" placeholder="${h.med ? "Ej. 1 vaso, 1 página, 5 minutos" : "Ej. 2 minutos, 1 página"}" required><button class="btn cl mini">Guardar</button></form>`;
    html = html.replace(/>(✓ )?Versión mínima<\/button>/, (m, c) => `>${c || ""}🪶 Hice el mínimo</button>`);
    const k = html.indexOf("<details"); return k < 0 ? html.replace(/<\/div>$/, bloque + "</div>") : html.slice(0, k) + bloque + html.slice(k); }; }
FORM["hab-minimo"] = (d, f) => { const h = porId(db.habitos, f.dataset.id); if (h && d.m.trim()) { h.minimo = d.m.trim(); aviso("Mínimo guardado 🪶 En días difíciles, con eso basta."); } };
ACT["hab-min-ed"] = el => { const h = porId(db.habitos, el.dataset.id); if (h) delete h.minimo; };

// ---------- Hábitos: frecuencia (todos los días, días específicos o veces por semana) ----------
const DSEM_H = ["L", "M", "X", "J", "V", "S", "D"];
const frecTxt = h => { const f = frecH(h); return f === "diario" ? "Todos los días" : f === "dias" ? (h.diasSem?.length ? h.diasSem.map(i => DSEM_H[i]).join(" · ") : "Elige los días") : `${metaH(h)} ${metaH(h) === 1 ? "vez" : "veces"} por semana`; };
function frecHTML(h) { const f = frecH(h), ed = ui.habFrec === h.id;
  return `<div class="hab-frec"><button class="hf-res" data-act="hf-ed" data-id="${h.id}">📅 ${frecTxt(h)} <small>${ed ? "Listo" : "Cambiar"}</small></button>${ed ? `<div class="hf-ed">
    <div class="opc">${[["diario", "Todos los días"], ["dias", "Días específicos"], ["veces", "Veces por semana"]].map(([k, t]) => `<button class="${f === k ? "on" : ""}" data-act="hf-modo" data-id="${h.id}" data-v="${k}">${t}</button>`).join("")}</div>
    ${f === "dias" ? `<div class="hf-dias">${DSEM_H.map((x, i) => `<button class="${h.diasSem?.includes(i) ? "on" : ""}" data-act="hf-dia" data-id="${h.id}" data-v="${i}" aria-label="${x}">${x}</button>`).join("")}</div>` : ""}
    ${f === "veces" ? `<div class="hf-dias">${[1, 2, 3, 4, 5, 6].map(n => `<button class="${+h.meta === n ? "on" : ""}" data-act="hf-veces" data-id="${h.id}" data-v="${n}">${n}</button>`).join("")}<small>veces por semana, el día que quieras</small></div>` : ""}</div>` : ""}</div>`; }
{ const tc = tarjetaCrear; tarjetaCrear = h => { let html = tc(h); const off = !tocaH(h);
    if (off) html = html.replace('class="hab-card', 'class="hab-card descansa').replace(/(<div class="fila-btn">)/, '<p class="hab-desc">🌿 Hoy descansas de este hábito. Si igual lo haces, cuenta.</p>$1');
    const k = html.indexOf("<details"); const b = frecHTML(h); return k < 0 ? html.replace(/<\/div>$/, b + "</div>") : html.slice(0, k) + b + html.slice(k); }; }
Object.assign(ACT, {
  "hf-ed": el => { ui.habFrec = ui.habFrec === el.dataset.id ? null : el.dataset.id; },
  "hf-modo": el => { const h = porId(db.habitos, el.dataset.id); h.frec = el.dataset.v; if (h.frec === "dias" && !h.diasSem?.length) h.diasSem = [0, 2, 4]; if (h.frec === "veces" && (+h.meta >= 7 || !+h.meta)) h.meta = 3; if (h.frec === "diario") h.meta = 7; },
  "hf-dia": el => { const h = porId(db.habitos, el.dataset.id), i = +el.dataset.v; h.diasSem ||= []; h.diasSem = h.diasSem.includes(i) ? h.diasSem.filter(x => x !== i) : [...h.diasSem, i].sort(); h.meta = h.diasSem.length || 7; },
  "hf-veces": el => { const h = porId(db.habitos, el.dataset.id); h.meta = +el.dataset.v; }
});
// ---------- Hábitos: marcar días pasados (se me olvidó ayer) ----------
const conDiaHab = fn => { const d = ui.habDia && ui.habDia < hoyReal() ? ui.habDia : null; HOYX = d; try { return fn(); } finally { HOYX = null; } };
{ const vh = VISTAS.habitos; VISTAS.habitos = (...a) => { const s = subDe("habitos", ["Hoy", "Semana", "Gráficas", "Estrategias"]); if (s !== "Hoy") return vh(...a);
    const r = hoyReal(), d = ui.habDia && ui.habDia < r ? ui.habDia : r, pas = d !== r;
    let h = conDiaHab(() => vh(...a));
    if (pas) h = h.replace(/Lo hice hoy/g, "Lo hice ese día").replace(/¡Hecho hoy!/g, "¡Hecho!").replace(/Borrar lo de hoy/g, "Borrar lo de ese día").replace(/¡Meta de hoy cumplida!/g, "¡Meta cumplida!").replace(/hábitos hoy/g, "hábitos ese día");
    const dias = [[r, "Hoy"], [masDias(r, -1), "Ayer"], [masDias(r, -2), "Antier"]];
    const barra = `<section class="t s12 hab-diabar ${pas ? "pasado" : ""}"><span>📅 Estás marcando:</span>${dias.map(([f, n]) => `<button class="chip ${f === d ? "vi" : ""}" data-act="hab-diax" data-id="${f}">${n}</button>`).join("")}
      <label class="chip">Otro día <input type="date" data-hab-dia max="${r}" value="${d}"></label>${pas ? `<b class="hab-diatxt">Marcando el ${fLarga(d)}. Tus rachas se actualizan solas.</b><button class="btn cl mini" data-act="hab-diax" data-id="${r}">Volver a hoy</button>` : ""}</section>`;
    const k = h.indexOf('<nav class="subtabs"'); if (k < 0) return barra + h; const e = h.indexOf("</nav>", k) + 6; return h.slice(0, e) + barra + h.slice(e); }; }
["hab-hoy", "hab-min", "hab-mas", "hab-set"].forEach(k => { const f = ACT[k]; if (f) ACT[k] = el => conDiaHab(() => f(el)); });
ACT["hab-diax"] = el => { ui.habDia = el.dataset.id === hoyReal() ? null : el.dataset.id; };
document.addEventListener("change", e => { if (e.target.matches?.("[data-hab-dia]")) { const v = e.target.value; ui.habDia = v && v < hoyReal() ? v : null; pintar(); } });

// ---------- Escribir sin trabas: no repintar ni sincronizar encima de lo que se está escribiendo ----------
const CAMPO_TXT = 'textarea, [contenteditable="true"], input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]):not([type=range]):not([type=date]):not([type=time]):not([type=file]):not([type=color])';
let ultTecla = 0, enviando = false;
document.addEventListener("input", e => { if (e.target.matches?.(CAMPO_TXT)) ultTecla = Date.now(); }, true);
document.addEventListener("submit", () => { enviando = true; setTimeout(() => enviando = false, 0); }, true);
function escribiendo() { const a = document.activeElement; return !!(a && a !== document.body && a.matches?.(CAMPO_TXT) && Date.now() - ultTecla < 8000); }
function firmaCampo(el) { const at = [...el.attributes].filter(a => a.name === "name" || a.name === "id" || a.name.startsWith("data-") || a.name === "placeholder").map(a => `[${a.name}="${CSS.escape(a.value)}"]`).join("");
  const sel = el.tagName.toLowerCase() + at, form = el.closest("[data-form]"), fs = form ? `[data-form="${CSS.escape(form.dataset.form)}"]${form.dataset.id ? `[data-id="${CSS.escape(form.dataset.id)}"]` : ""} ` : "";
  const todos = [...document.querySelectorAll(fs + sel)]; return {sel: fs + sel, i: Math.max(0, todos.indexOf(el))}; }
let repintarLuego = false; const enCampo = () => { const a = document.activeElement; return !!(a && a !== document.body && a.matches?.(CAMPO_TXT)); };
document.addEventListener("focusout", () => setTimeout(() => { if (repintarLuego && !enCampo()) { repintarLuego = false; pintar(); } }, 120));
{ const p0 = pintar; pintar = (...a) => { const w = window.event;
    // si se guardó un campo al salir de él y ya se pasó a otro campo, no borrar el nuevo: repintar cuando termine de escribir
    if (w?.type === "change" && w.target?.matches?.(CAMPO_TXT)) { repintarLuego = true; setTimeout(() => { if (repintarLuego && !enCampo()) { repintarLuego = false; p0(...a); } }, 60); return; }
    repintarLuego = false; const el = document.activeElement; let g = null;
    if (el && el !== document.body && el.matches?.(CAMPO_TXT) && document.contains(el)) { try { g = {...firmaCampo(el), v: el.value ?? el.textContent, s: el.selectionStart, e: el.selectionEnd, y: scrollY, env: enviando || !!el.closest("form") && enviando}; } catch {} }
    const r = p0(...a);
    if (g) { try { const n = document.querySelectorAll(g.sel)[g.i]; if (n && n.matches(CAMPO_TXT) && n !== el) {
      const ev = window.event?.type; if (!g.env && !ev && "value" in n && n.value !== g.v) n.value = g.v; // solo en repintados automáticos (sincronización)
      n.focus({preventScroll: true}); if (g.s != null && n.setSelectionRange) { const L = n.value.length; n.setSelectionRange(Math.min(g.s, L), Math.min(g.e, L)); } } } catch {} }
    return r; }; }
document.addEventListener("focusout", () => setTimeout(() => { if (!escribiendo() && sync.user && metaSync().sucio) { clearTimeout(sync.t); sync.t = setTimeout(() => sincronizar(), 1500); } }, 50));
/* ===================== v33: Mis rutinas, Retos, Glow (skincare) y Bucket list ===================== */
const wd = d => (fecha(d).getDay() + 6) % 7; // 0 = lunes
const DSEM = ["L", "M", "X", "J", "V", "S", "D"];
const anilloR = (p, t = 64, c = "var(--vi)") => `<span class="vring" style="--p:${Math.round(p)};--t:${t}px;background:conic-gradient(${c} calc(${Math.round(p)}*1%),rgba(20,33,61,.08) 0)"><b>${Math.round(p)}%</b></span>`;
document.addEventListener("change", e => { const t = e.target, k = t.dataset?.fotoDe; if (!k || !t.files?.[0]) return;
  reducirImg(t.files[0], 900).then(src => { if (!src) return; const [c, id] = k.split("|");
    const x = c === "glow" ? porId(glowC().prods, id) : c === "bucket" ? porId(db.bucket, id) : c === "piel" ? ((glowC().log[id] ||= {}).piel ||= {}) : null;
    if (x) { x.foto = src; guardar(); pintar(); } }); });

// ---------- GLOW (skincare) ----------
const TIPOS_SK = [["Limpiador", "🫧"], ["Tónico", "💧"], ["Esencia", "✨"], ["Sérum", "💎"], ["Tratamiento", "🧪"], ["Contorno de ojos", "👁️"], ["Hidratante", "🧴"], ["Aceite", "🌼"], ["Protector solar", "☀️"], ["Exfoliante", "🍓"], ["Mascarilla", "🧖‍♀️"], ["Labios", "💋"]];
const icSk = t => (TIPOS_SK.find(x => x[0] === t) || [0, "🧴"])[1];
const PIEL = ["Radiante ✨", "Normal", "Grasa", "Reseca", "Granitos", "Sensible / roja", "Opaca", "Ojeras"];
function glowC() { const G = db.glow ||= {}; G.prods ||= []; G.log ||= {}; G.spf ||= {on: true, cada: 3}; return G; }
const ordenSk = p => TIPOS_SK.findIndex(t => t[0] === p.tipo);
function pasosSk(d, m) { // productos que tocan en un momento (am | pm) de un día
  return glowC().prods.filter(p => !p.agotado && (p.mom === "Ambos" || p.mom === m.toUpperCase()) && (!p.dias?.length || p.dias.includes(wd(d))) && !(m === "pm" && p.tipo === "Protector solar")).sort((a, b) => ordenSk(a) - ordenSk(b));
}
const avSk = (d, m) => { const ps = pasosSk(d, m), L = glowC().log[d]?.[m] || {}; return {ps, n: ps.filter(p => L[p.id]).length, t: ps.length}; };
function venceSk(p) { if (!p.abierto || !+p.pao) return null; const f = new Date(fecha(p.abierto)); f.setMonth(f.getMonth() + +p.pao); return iso(f); }
function vGlow() {
  const G = glowC(), S = ["Hoy", "Mis productos", "Calendario", "Mi piel"], s = subDe("glow", S), d = hoy();
  let c = "";
  if (s === "Hoy") {
    const am = avSk(d, "am"), pm = avSk(d, "pm"), L = G.log[d] ||= {}, act = G.prods.filter(p => p.dias?.length && p.dias.includes(wd(d)));
    const lista = (m, A) => `<section class="t s6 gl-rut ${m}"><div class="gl-cab"><div><small>${m === "am" ? "☀️ Mañana" : "🌙 Noche"}</small><h2>Rutina ${m === "am" ? "AM" : "PM"}</h2><p class="sub">${A.n}/${A.t} pasos</p></div>${anilloR(A.t ? A.n / A.t * 100 : 0, 70, m === "am" ? "#E9A93B" : "var(--vi)")}</div>
      <ol class="gl-pasos">${A.ps.map((p, i) => { const ok = L[m]?.[p.id]; return `<li><button class="${ok ? "ok" : ""}" data-act="gl-paso" data-m="${m}" data-id="${p.id}"><span class="gl-n">${ok ? "✓" : i + 1}</span>${p.foto ? `<img src="${p.foto}" alt="">` : `<span class="gl-ic">${icSk(p.tipo)}</span>`}<span><b>${esc(p.n)}</b><small>${esc(p.tipo)}${p.marca ? " · " + esc(p.marca) : ""}</small></span></button></li>`; }).join("") || `<p class="vacio">Agrega tus productos en «Mis productos» y aquí aparece tu rutina en orden.</p>`}</ol></section>`;
    const spf = L.spf || [], ult = spf[spf.length - 1];
    c = `<section class="t s12 gl-hero"><div><small>Glow</small><h2>🧴 Tu piel hoy</h2><p>${act.length ? `Hoy toca: ${act.map(p => `<b>${esc(p.n)}</b>`).join(", ")}.` : "Hoy no hay activos especiales: rutina básica y mucha agua 💧"}</p></div>
      <div class="gl-spf"><b>☀️ Protector</b><small>${ult ? `Última vez: ${ult}` : "Aún no te lo pones hoy"}</small><button class="btn am mini" data-act="gl-spf">Me lo puse ahora</button></div></section>
      ${lista("am", am)}${lista("pm", pm)}
      <section class="t s12"><h2>🪞 ¿Cómo está tu piel hoy?</h2><div class="chips">${PIEL.map(x => `<button class="chip ${(L.piel?.est || []).includes(x) ? "vi" : ""}" data-act="gl-piel" data-id="${x}">${x}</button>`).join("")}</div>
        <div class="fila-btn" style="margin-top:8px"><input class="gl-nota" data-gl-nota="${d}" value="${esc(L.piel?.nota || "")}" placeholder="Nota: probé un producto nuevo, dormí poco…"><label class="btn cl mini">📷 Foto de progreso<input type="file" accept="image/*" data-foto-de="piel|${d}" hidden></label></div>${L.piel?.foto ? `<img class="gl-prog" src="${L.piel.foto}" alt="Foto de hoy">` : ""}</section>`;
  } else if (s === "Mis productos") {
    const ps = [...G.prods].sort((a, b) => ordenSk(a) - ordenSk(b));
    c = `<section class="t s12"><h2>➕ Agregar producto</h2><form class="f fg" data-form="gl-prod"><label class="campo">Nombre<input name="n" required placeholder="Ej. Sérum de niacinamida"></label><label class="campo">Marca<input name="marca" placeholder="The Ordinary"></label>
      <label class="campo">Tipo<select name="tipo">${TIPOS_SK.map(([t, i]) => `<option value="${t}">${i} ${t}</option>`).join("")}</select></label><label class="campo">¿Cuándo?<select name="mom"><option value="AM">☀️ Mañana</option><option value="PM">🌙 Noche</option><option selected>Ambos</option></select></label>
      <label class="campo">Lo abrí el<input name="abierto" type="date" value="${hoy()}"></label><label class="campo">Dura abierto (meses)<input name="pao" type="number" min="1" max="36" placeholder="12"></label><label class="campo">Precio<input name="precio" type="number" min="0"></label><button class="btn ro">Guardar</button></form></section>
      <section class="t s12"><h2>🧴 Mis productos <span class="chip">${ps.length}</span></h2><div class="gl-prods">${ps.map(p => { const v = venceSk(p), dv = v ? difDias(hoy(), v) : null;
        return `<article class="gl-prod ${p.agotado ? "agotado" : ""}">${p.foto ? `<img src="${p.foto}" alt="">` : `<span class="gl-big">${icSk(p.tipo)}</span>`}<label class="gl-foto">📷<input type="file" accept="image/*" data-foto-de="glow|${p.id}" hidden></label>
          <b>${esc(p.n)}</b><small>${esc(p.marca || "")} · ${esc(p.tipo)} · ${p.mom === "Ambos" ? "AM y PM" : p.mom}</small>
          ${dv != null ? `<span class="chip ${dv < 0 ? "vi" : dv < 30 ? "am" : ""}">${dv < 0 ? "Venció" : `Vence en ${dv} días`}</span>` : ""}${p.dias?.length ? `<span class="chip">📅 ${p.dias.map(i => DSEM[i]).join(" ")}</span>` : ""}
          <div class="fila-btn"><button class="btn ${p.acaba ? "am" : "cl"} mini" data-act="gl-acaba" data-id="${p.id}">${p.acaba ? "✓ En la lista de compras" : "Se está acabando"}</button><button class="btn cl mini" data-act="gl-agotado" data-id="${p.id}">${p.agotado ? "Lo volví a comprar" : "Se acabó"}</button><button class="x" data-act="gl-borrar" data-id="${p.id}" aria-label="Borrar">✕</button></div></article>`; }).join("") || `<p class="vacio">Todavía no hay productos. Empieza por limpiador, hidratante y protector ☀️</p>`}</div></section>`;
  } else if (s === "Calendario") {
    const ps = [...G.prods].sort((a, b) => ordenSk(a) - ordenSk(b));
    c = `<section class="t s12"><h2>📅 ¿Qué días usas cada producto?</h2><p class="sub">Sin marcar = todos los días. Marca días para activos como retinol, exfoliante o mascarilla y la app te dice cuándo tocan.</p>
      <div class="gl-tabla"><div class="gl-fila cab"><span></span>${DSEM.map((x, i) => `<b class="${i === wd(hoy()) ? "hoy" : ""}">${x}</b>`).join("")}</div>${ps.map(p => `<div class="gl-fila"><span>${icSk(p.tipo)} ${esc(p.n)}</span>${DSEM.map((_, i) => { const on = !p.dias?.length || p.dias.includes(i); return `<button class="${on ? (p.dias?.length ? "on" : "todos") : ""}" data-act="gl-dia" data-id="${p.id}" data-d="${i}" aria-label="${DSEM[i]}">${on ? "●" : ""}</button>`; }).join("")}</div>`).join("") || `<p class="vacio">Agrega productos primero.</p>`}</div></section>
      <section class="t s12"><h2>⏰ Recordatorio de protector</h2><label class="sw"><input type="checkbox" data-act="gl-spfon" ${G.spf.on ? "checked" : ""}> Recordarme reaplicar protector cada <select data-gl-cada>${[2, 3, 4].map(n => `<option ${+G.spf.cada === n ? "selected" : ""}>${n}</option>`).join("")}</select> horas (de 8 a 17, con la app abierta)</label></section>`;
  } else {
    const ds = Array.from({length: 28}, (_, i) => masDias(hoy(), -i)); let S0 = null; try { S0 = cicS(); } catch {}
    const cnt = {}; ds.forEach(x => (G.log[x]?.piel?.est || []).forEach(e => cnt[e] = (cnt[e] || 0) + 1));
    const fases = {}; if (S0?.ult) ds.forEach(x => { const F = faseDe(x, S0); if (F && (G.log[x]?.piel?.est || []).includes("Granitos")) fases[FASES[F.f][0]] = (fases[FASES[F.f][0]] || 0) + 1; });
    const topF = Object.entries(fases).sort((a, b) => b[1] - a[1])[0];
    c = `<section class="t s12 gl-hero"><div><h2>🪞 Mi piel en 4 semanas</h2><p>${Object.keys(cnt).length ? Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, n]) => `${k}: ${n} días`).join(" · ") : "Registra cómo está tu piel en «Hoy» y aquí verás tus patrones."}</p>${topF ? `<p>🌙 Los granitos aparecieron más en tu fase <b>${topF[0].toLowerCase()}</b> (${topF[1]} días).</p>` : ""}</div></section>
      <section class="t s12"><div class="gl-diario">${ds.filter(x => G.log[x]?.piel || G.log[x]?.am || G.log[x]?.pm).map(x => { const P = G.log[x].piel || {}, a = avSk(x, "am"), b = avSk(x, "pm"), F = S0?.ult ? faseDe(x, S0) : null;
        return `<article>${P.foto ? `<img src="${P.foto}" alt="">` : ""}<small>${fCorta(x)}${F ? " · " + FASES[F.f][1] : ""}</small><b>${(P.est || []).join(", ") || "Sin registro de piel"}</b>${P.nota ? `<p>${esc(P.nota)}</p>` : ""}<span class="chip">AM ${a.n}/${a.t} · PM ${b.n}/${b.t}</span></article>`; }).join("") || `<p class="vacio">Aún no hay días registrados.</p>`}</div></section>`;
  }
  return subtabs("glow", S) + c;
}
FORM["gl-prod"] = d => { glowC().prods.push({id: uid(), n: d.n.trim(), marca: d.marca.trim(), tipo: d.tipo, mom: d.mom, abierto: d.abierto, pao: d.pao, precio: d.precio, dias: d.tipo === "Exfoliante" || d.tipo === "Mascarilla" ? [6] : []}); aviso("Producto guardado 🧴"); };
Object.assign(ACT, {
  "gl-paso": el => { const L = ((glowC().log[hoy()] ||= {})[el.dataset.m] ||= {}); L[el.dataset.id] = !L[el.dataset.id]; if (!L[el.dataset.id]) delete L[el.dataset.id]; const A = avSk(hoy(), el.dataset.m); if (A.t && A.n === A.t) { fiesta(40); aviso(el.dataset.m === "am" ? "Rutina de mañana lista ☀️" : "Rutina de noche lista 🌙"); } },
  "gl-spf": () => { const L = glowC().log[hoy()] ||= {}; (L.spf ||= []).push(new Date().toTimeString().slice(0, 5)); const p = glowC().prods.find(p => p.tipo === "Protector solar"); if (p) ((L.am ||= {})[p.id] = true); aviso("☀️ Protegida. Te aviso para reaplicar."); },
  "gl-piel": el => { const P = (glowC().log[hoy()] ||= {}).piel ||= {}; P.est ||= []; const i = P.est.indexOf(el.dataset.id); if (i < 0) P.est.push(el.dataset.id); else P.est.splice(i, 1); },
  "gl-dia": el => { const p = porId(glowC().prods, el.dataset.id), i = +el.dataset.d; if (!p.dias?.length) p.dias = [0, 1, 2, 3, 4, 5, 6]; p.dias = p.dias.includes(i) ? p.dias.filter(x => x !== i) : [...p.dias, i].sort(); if (p.dias.length === 7 || !p.dias.length) p.dias = []; },
  "gl-acaba": el => { const p = porId(glowC().prods, el.dataset.id); p.acaba = !p.acaba; const L = db.listas.compras ||= [], id = "sk-" + p.id;
    if (p.acaba) { if (!L.some(x => x.id === id)) L.push({id, t: `${p.n}${p.marca ? " (" + p.marca + ")" : ""}`, hecha: false, cat: "Cuidado personal"}); aviso("Agregado a tu lista de compras 🛒"); } else db.listas.compras = L.filter(x => x.id !== id); },
  "gl-agotado": el => { const p = porId(glowC().prods, el.dataset.id); p.agotado = !p.agotado; if (!p.agotado) { p.abierto = hoy(); p.acaba = false; } },
  "gl-borrar": el => doble(el, "¿Borrar? Toca otra vez", () => { glowC().prods = glowC().prods.filter(p => p.id !== el.dataset.id); guardar(); pintar(); }),
  "gl-spfon": el => { glowC().spf.on = el.checked; }
});
document.addEventListener("change", e => { const t = e.target; if (t.dataset?.glNota) { ((glowC().log[t.dataset.glNota] ||= {}).piel ||= {}).nota = t.value.trim(); guardar(); } else if (t.matches?.("[data-gl-cada]")) { glowC().spf.cada = +t.value; guardar(); } });
setInterval(() => { try { const G = db.glow; if (!G?.spf?.on || document.hidden) return; const h = new Date().getHours(); if (h < 8 || h >= 17) return; const s = G.log[hoy()]?.spf || []; if (!s.length) return;
  const [hh, mm] = s[s.length - 1].split(":").map(Number), min = h * 60 + new Date().getMinutes() - (hh * 60 + mm); const k = "hub:spf:" + hoy() + s.length;
  if (min >= (+G.spf.cada || 3) * 60 && !localStorage.getItem(k)) { localStorage.setItem(k, 1); aviso("☀️ Hora de reaplicar tu protector solar"); try { if (Notification.permission === "granted") new Notification("Hub de Vida", {body: "☀️ Hora de reaplicar tu protector solar"}); } catch {} } } catch {} }, 5 * 60 * 1000);

// ---------- MIS RUTINAS ----------
const RUT_BASE = [{id: "r-man", n: "Mañana", ic: "☀️", rein: "dia", pasos: ["Tomar un vaso de agua", "Tender la cama", "Estiramientos 5 min", "Desayunar", "Revisar Mi día"]},
  {id: "r-noc", n: "Noche", ic: "🌙", rein: "dia", pasos: ["Preparar la ropa de mañana", "Leer 10 min", "Agradecer 3 cosas", "Celular lejos de la cama"]},
  {id: "r-dom", n: "Reset de domingo", ic: "🧺", rein: "semana", pasos: ["Lavar la ropa", "Cambiar sábanas", "Limpiar el cuarto", "Planear la semana", "Preparar comidas", "Revisar finanzas"]}];
function rutC() { if (!db.rutinas) db.rutinas = RUT_BASE.map(r => ({...r, pasos: r.pasos.map(t => ({id: uid(), t}))})); db.rutHecho ||= {}; return db.rutinas; }
const rutClave = r => r.rein === "semana" ? lunes(hoy()) : hoy();
const rutAv = r => { const H = db.rutHecho[rutClave(r) + "|" + r.id] || {}; const n = r.pasos.filter(p => H[p.id]).length; return {H, n, t: r.pasos.length, p: r.pasos.length ? n / r.pasos.length * 100 : 0}; };
function vRutinas() {
  const R = rutC(), am = avSk(hoy(), "am"), pm = avSk(hoy(), "pm"), tot = R.reduce((s, r) => s + rutAv(r).t, 0) + am.t + pm.t, hech = R.reduce((s, r) => s + rutAv(r).n, 0) + am.n + pm.n;
  const tarjeta = r => { const A = rutAv(r), ed = ui.rutEd === r.id;
    return `<section class="t s6 rut ${A.t && A.n === A.t ? "lista" : ""}"><div class="rut-cab"><span class="rut-ic">${r.ic}</span><div><h2>${esc(r.n)}</h2><small>${r.rein === "semana" ? "Se reinicia cada lunes" : "Se reinicia cada día"} · ${A.n} de ${A.t}</small></div>${anilloR(A.p, 54)}</div>
      <ul class="rut-pasos">${r.pasos.map(p => `<li><button class="${A.H[p.id] ? "ok" : ""}" data-act="rut-paso" data-r="${r.id}" data-id="${p.id}"><i>${A.H[p.id] ? "✓" : ""}</i>${esc(p.t)}</button>${ed ? `<button class="x" data-act="rut-quitar" data-r="${r.id}" data-id="${p.id}" aria-label="Quitar">✕</button>` : ""}</li>`).join("")}</ul>
      <form class="rut-add" data-form="rut-paso" data-id="${r.id}"><input name="t" placeholder="Añadir un paso…" required><button class="btn mini" aria-label="Añadir">+</button></form>
      <div class="fila-btn"><button class="enlace-b" data-act="rut-ed" data-id="${r.id}">${ed ? "Listo" : "Editar"}</button>${ed ? `<select data-rut-rein="${r.id}"><option value="dia" ${r.rein !== "semana" ? "selected" : ""}>Cada día</option><option value="semana" ${r.rein === "semana" ? "selected" : ""}>Cada semana</option></select><button class="enlace-b peligro" data-act="rut-borrar" data-id="${r.id}">Borrar rutina</button>` : ""}</div></section>`; };
  const skin = (m, A) => `<section class="t s6 rut skin"><div class="rut-cab"><span class="rut-ic">🧴</span><div><h2>Skincare ${m === "am" ? "☀️ AM" : "🌙 PM"}</h2><small>Desde tus productos de Glow · ${A.n} de ${A.t}</small></div>${anilloR(A.t ? A.n / A.t * 100 : 0, 54)}</div>
    <ul class="rut-pasos">${A.ps.map(p => `<li><button class="${glowC().log[hoy()]?.[m]?.[p.id] ? "ok" : ""}" data-act="gl-paso" data-m="${m}" data-id="${p.id}"><i>${glowC().log[hoy()]?.[m]?.[p.id] ? "✓" : ""}</i>${icSk(p.tipo)} ${esc(p.n)}</button></li>`).join("") || `<li class="vacio">Agrega tus productos en Glow.</li>`}</ul><button class="enlace-b" data-act="ir" data-id="glow">Ir a Glow →</button></section>`;
  return `<section class="t s12 rut-hero"><div><small>Productividad</small><h2>✨ Mis rutinas</h2><p>Los pequeños rituales que arman un día bonito y en orden.</p></div><div class="rut-tot">${anilloR(tot ? hech / tot * 100 : 0, 86, "var(--ro)")}<small>de tu día</small></div></section>
    ${R.map(tarjeta).join("")}${skin("am", am)}${skin("pm", pm)}
    <section class="t s12"><form class="f" data-form="rut-nueva"><input name="ic" maxlength="2" value="💫" style="flex:0 0 60px;width:60px;text-align:center" aria-label="Emoji"><input name="t" required placeholder="Nueva rutina: Antes de grabar, Día de estudio, Viaje…"><button class="btn am">Crear rutina</button></form></section>`;
}
FORM["rut-paso"] = (d, f) => { const r = porId(rutC(), f.dataset.id); if (r && d.t.trim()) r.pasos.push({id: uid(), t: d.t.trim()}); };
FORM["rut-nueva"] = d => { rutC().push({id: uid(), n: d.t.trim(), ic: d.ic || "💫", rein: "dia", pasos: []}); };
Object.assign(ACT, {
  "rut-paso": el => { const r = porId(rutC(), el.dataset.r), k = rutClave(r) + "|" + r.id, H = db.rutHecho[k] ||= {}; H[el.dataset.id] = !H[el.dataset.id]; if (!H[el.dataset.id]) delete H[el.dataset.id]; const A = rutAv(r); if (A.t && A.n === A.t) { fiesta(50); aviso(`${r.ic} ¡Rutina ${r.n.toLowerCase()} completa!`); } },
  "rut-ed": el => { ui.rutEd = ui.rutEd === el.dataset.id ? null : el.dataset.id; },
  "rut-quitar": el => { const r = porId(rutC(), el.dataset.r); r.pasos = r.pasos.filter(p => p.id !== el.dataset.id); },
  "rut-borrar": el => doble(el, "¿Borrar rutina? Toca otra vez", () => { db.rutinas = rutC().filter(r => r.id !== el.dataset.id); guardar(); pintar(); })
});
document.addEventListener("change", e => { const id = e.target.dataset?.rutRein; if (id) { porId(rutC(), id).rein = e.target.value; guardar(); pintar(); } });

// ---------- RETOS ----------
const RETOS_PLANT = [{t: "75 soft", ic: "🌸", desc: "Moverme, 2 L de agua, leer y nada de doomscrolling", dias: 75}, {t: "No spend January", ic: "💸", desc: "Solo gastos necesarios", dias: 31, auto: "nospend"},
  {t: "10k pasos", ic: "👟", desc: "Cada día", dias: 30}, {t: "2 L de agua", ic: "💧", desc: "Cada día", dias: 30, auto: "agua"}, {t: "Sin azúcar", ic: "🍭", desc: "Nada de dulces ni gaseosas", dias: 21},
  {t: "Leer cada día", ic: "📚", desc: "Al menos 10 páginas", dias: 30}, {t: "Contenido diario", ic: "🎬", desc: "Publicar o grabar algo", dias: 30}, {t: "Madrugar", ic: "⏰", desc: "Levantarme antes de las 6:30", dias: 21}];
const retosL = () => db.retos ||= [];
const diaReto = r => Math.min(r.dias, difDias(r.ini, hoy()) + 1);
const hechoReto = (r, d = hoy()) => { if (r.hechos?.[d]) return true; if (r.auto === "agua") { const h = db.habitos.find(h => h.med?.tipo === "agua"); return !!(h && valH(h, d) >= h.med.meta); } return false; };
const rachaReto = r => { let n = 0, d = hoy(); if (!hechoReto(r, d)) d = masDias(d, -1); while (d >= r.ini && hechoReto(r, d)) { n++; d = masDias(d, -1); } return n; };
const mejorReto = r => { let m = 0, n = 0; for (let d = r.ini; d <= hoy() && d <= masDias(r.ini, r.dias - 1); d = masDias(d, 1)) { n = hechoReto(r, d) ? n + 1 : 0; m = Math.max(m, n); } return m; };
const cumplidosReto = r => { let n = 0; for (let d = r.ini; d <= hoy() && d <= masDias(r.ini, r.dias - 1); d = masDias(d, 1)) if (hechoReto(r, d)) n++; return n; };
const activoReto = r => !r.fin && difDias(r.ini, hoy()) < r.dias;
function vRetos() {
  const L = retosL(), act = L.filter(activoReto), term = L.filter(r => !activoReto(r)), sem = Array.from({length: 7}, (_, i) => masDias(lunes(hoy()), i));
  const porDia = sem.map(d => act.filter(r => hechoReto(r, d)).length), mx = Math.max(1, act.length);
  const tarjeta = r => { const dia = diaReto(r), ok = hechoReto(r), cum = cumplidosReto(r), gastos = r.auto === "nospend" ? movsMes(hoy().slice(0, 7)).filter(m => m.tipo === "gasto" && m.d === hoy()).length : 0;
    return `<article class="t s6 reto ${ok ? "ok" : ""}"><div class="reto-cab">${anilloR(cum / r.dias * 100, 64, "var(--ro)")}<div><h2>${r.ic} ${esc(r.t)}</h2><small>${esc(r.desc || "")}</small></div><span class="chip">Día ${dia} de ${r.dias}</span></div>
      <div class="reto-puntos">${Array.from({length: r.dias}, (_, i) => { const d = masDias(r.ini, i); return `<i class="${hechoReto(r, d) ? "si" : d < hoy() ? "no" : ""} ${d === hoy() ? "hoy" : ""}" title="${fCorta(d)}"></i>`; }).join("")}</div>
      <p class="sub">🔥 ${rachaReto(r)} ${rachaReto(r) === 1 ? "día seguido" : "días seguidos"} · ${cum} ${cum === 1 ? "cumplido" : "cumplidos"}${r.auto === "agua" ? " · se marca solo con tu hábito de agua" : ""}${r.auto === "nospend" ? ` · hoy llevas ${gastos} gasto${gastos === 1 ? "" : "s"} en Finanzas` : ""}</p>
      <div class="fila-btn"><button class="btn ${ok ? "am" : "ma"} reto-btn" data-act="reto-hoy" data-id="${r.id}">${ok ? "✓ ¡Lo hiciste hoy!" : "Lo hice hoy ✓"}</button>${masDias(hoy(), -1) >= r.ini ? `<button class="enlace-b" data-act="reto-ayer" data-id="${r.id}">${r.hechos?.[masDias(hoy(), -1)] ? "✓ Ayer" : "Marcar ayer"}</button>` : ""}<button class="x" data-act="reto-borrar" data-id="${r.id}" aria-label="Borrar">✕</button></div></article>`; };
  return `<section class="t s12 reto-hero"><div><small>Autocuidado</small><h2>🏆 Retos</h2><p>Pequeñas promesas contigo, cumplidas cada día.</p></div>
      <div class="reto-stats"><div><small>Activos</small><b>${act.length}</b><span>retos en curso</span></div><div><small>Racha más larga</small><b>${(n => `${n} ${n === 1 ? "día" : "días"}`)(Math.max(0, ...L.map(mejorReto)))}</b><span>sigue así</span></div><div><small>Días cumplidos</small><b>${L.reduce((s, r) => s + cumplidosReto(r), 0)}</b><span>en todos tus retos</span></div>
        <div class="reto-sem"><small>Esta semana</small><div>${porDia.map((n, i) => `<span><i style="height:${Math.max(6, n / mx * 100)}%" class="${sem[i] === hoy() ? "hoy" : ""}"></i><em>${DSEM[i]}</em></span>`).join("")}</div></div></div></section>
    ${act.map(tarjeta).join("")}
    <section class="t s12"><h2>✨ Empezar un reto</h2><div class="chips">${RETOS_PLANT.filter(p => !act.some(r => r.t === p.t)).map(p => `<button class="chip" data-act="reto-plant" data-id="${p.t}">${p.ic} ${p.t} · ${p.dias} días</button>`).join("")}</div>
      <form class="f fg" data-form="reto" style="margin-top:10px"><label class="campo">Mi reto<input name="t" required placeholder="Ej. 30 días de journaling"></label><label class="campo">Días<input name="dias" type="number" min="3" max="365" value="30"></label><label class="campo">Empieza<input name="ini" type="date" value="${hoy()}"></label><label class="campo">Emoji<input name="ic" maxlength="2" value="⭐"></label><button class="btn ro">Crear reto</button></form></section>
    ${term.length ? `<section class="t s12"><h2>🏅 Retos terminados</h2><ul class="lista">${term.map(r => `<li><span class="txt">${r.ic} ${esc(r.t)} · ${cumplidosReto(r)}/${r.dias} días ${cumplidosReto(r) >= r.dias * .8 ? "🏆" : ""}</span><button class="x" data-act="reto-borrar" data-id="${r.id}" aria-label="Borrar">✕</button></li>`).join("")}</ul></section>` : ""}`;
}
FORM.reto = d => { retosL().push({id: uid(), t: d.t.trim(), dias: +d.dias || 30, ini: d.ini || hoy(), ic: d.ic || "⭐", hechos: {}}); fiesta(30); };
Object.assign(ACT, {
  "reto-plant": el => { const p = RETOS_PLANT.find(x => x.t === el.dataset.id); retosL().push({id: uid(), ...p, ini: hoy(), hechos: {}}); fiesta(30); aviso(`${p.ic} ¡Reto empezado! Día 1 de ${p.dias}`); },
  "reto-hoy": el => { const r = porId(retosL(), el.dataset.id); r.hechos ||= {}; if (r.hechos[hoy()]) delete r.hechos[hoy()]; else { r.hechos[hoy()] = true; fiesta(40); if (cumplidosReto(r) === r.dias) aviso("🏆 ¡Completaste el reto!"); } },
  "reto-ayer": el => { const r = porId(retosL(), el.dataset.id), a = masDias(hoy(), -1); if (a < r.ini) return false; r.hechos ||= {}; if (r.hechos[a]) delete r.hechos[a]; else r.hechos[a] = true; },
  "reto-borrar": el => doble(el, "¿Borrar reto? Toca otra vez", () => { db.retos = retosL().filter(r => r.id !== el.dataset.id); guardar(); pintar(); })
});

// ---------- BUCKET LIST ----------
const CATS_BK = [["Viajar", "✈️"], ["Aprender", "📚"], ["Vivir", "🎢"], ["Lograr", "🏆"], ["Crear", "🎨"], ["Dar", "💞"]];
function vBucket() { const L = db.bucket ||= [], f = ui.bkF || "Todas", ls = L.filter(x => f === "Todas" || x.cat === f), ok = L.filter(x => x.hecha).length;
  return `<section class="t s12 bk-hero"><div><small>Visión</small><h2>🌟 Bucket list</h2><p>Todo lo que quiero vivir algún día. Cuando cumples algo, pasa solo a tu Wrapped ⭐</p></div><div class="rut-tot">${anilloR(L.length ? ok / L.length * 100 : 0, 86, "var(--am)")}<small>${ok} de ${L.length} cumplidas</small></div></section>
    <section class="t s12"><form class="f fg" data-form="bucket"><label class="campo full">Quiero…<input name="t" required placeholder="Ver la aurora boreal, dar una charla TEDx, aprender a bucear…"></label><label class="campo">Tipo<select name="cat">${CATS_BK.map(([c, i]) => `<option value="${c}">${i} ${c}</option>`).join("")}</select></label><button class="btn am">Agregar</button></form>
      <div class="chips" style="margin-top:10px">${["Todas", ...CATS_BK.map(c => c[0])].map(c => `<button class="chip ${c === f ? "vi" : ""}" data-act="bk-f" data-id="${c}">${c}</button>`).join("")}</div></section>
    <section class="t s12"><div class="bk-muro">${ls.sort((a, b) => (a.hecha ? 1 : 0) - (b.hecha ? 1 : 0)).map(x => `<figure class="bk ${x.hecha ? "hecha" : ""}">${x.foto ? `<img src="${x.foto}" alt="">` : `<span class="bk-e">${(CATS_BK.find(c => c[0] === x.cat) || [0, "🌟"])[1]}</span>`}<label class="gl-foto">📷<input type="file" accept="image/*" data-foto-de="bucket|${x.id}" hidden></label>
      <figcaption><b>${esc(x.t)}</b><small>${x.hecha ? `✓ Cumplida el ${fCorta(x.fecha)}` : esc(x.cat)}</small></figcaption><div class="fila-btn"><button class="btn ${x.hecha ? "am" : "ro"} mini" data-act="bk-hecha" data-id="${x.id}">${x.hecha ? "✓ ¡Lo viví!" : "¡Lo cumplí!"}</button><button class="x" data-act="bk-borrar" data-id="${x.id}" aria-label="Borrar">✕</button></div></figure>`).join("") || `<p class="vacio">Escribe tu primer sueño ✨</p>`}</div></section>`; }
FORM.bucket = d => { (db.bucket ||= []).push({id: uid(), t: d.t.trim(), cat: d.cat, hecha: false}); };
Object.assign(ACT, {
  "bk-f": el => { ui.bkF = el.dataset.id; },
  "bk-hecha": el => { const x = porId(db.bucket, el.dataset.id), W = db.wrapped ||= {momentos: []}, wid = "bk-" + x.id; x.hecha = !x.hecha;
    if (x.hecha) { x.fecha = hoy(); if (!W.momentos.some(m => m.id === wid)) W.momentos.push({id: wid, d: hoy(), t: `🌟 Cumplí: ${x.t}`, cat: "Primera vez", foto: x.foto || ""}); fiesta(90); aviso("🌟 ¡Sueño cumplido! Guardado en tu Wrapped"); }
    else { delete x.fecha; W.momentos = W.momentos.filter(m => m.id !== wid); } },
  "bk-borrar": el => doble(el, "¿Borrar? Toca otra vez", () => { db.bucket = db.bucket.filter(x => x.id !== el.dataset.id); guardar(); pintar(); })
});

// ---------- registro de secciones y conexiones ----------
SECC.push(["rutinas", "Mis rutinas", "✨"], ["retos", "Retos", "🏆"], ["glow", "Glow (skincare)", "🧴"], ["bucket", "Bucket list", "🌟"]);
Object.assign(SEC_N, {rutinas: "✨ Mis rutinas", retos: "🏆 Retos", glow: "🧴 Glow", bucket: "🌟 Bucket list"});
{ const g = GRUPOS.find(([n]) => n === "Mi día"); if (g) { const i = g[1].indexOf("habitos"); g[1].splice(i + 1, 0, "rutinas", "retos"); }
  const v = GRUPOS.find(([n]) => n === "Mi vida"); if (v) { const i = v[1].indexOf("ciclo"); v[1].splice(i < 0 ? v[1].length : i + 1, 0, "glow"); }
  const c = GRUPOS.find(([n]) => n === "Crecer"); if (c) { const i = c[1].indexOf("metas"); c[1].splice(i < 0 ? c[1].length : i + 1, 0, "bucket"); } }
Object.assign(VISTAS, {rutinas: vRutinas, retos: vRetos, glow: vGlow, bucket: vBucket});
{ const pd = planDelDia; planDelDia = () => { const P = pd();
    try { rutC().filter(r => r.rein !== "semana" || wd(hoy()) === 6).forEach(r => { const A = rutAv(r); if (A.t && A.n < A.t) P.casa.unshift({ic: r.ic, t: `Rutina ${r.n.toLowerCase()}`, de: `${A.n}/${A.t}`, act: `data-act="ir" data-id="rutinas"`}); });
      const h = new Date().getHours(); ["am", "pm"].forEach(m => { const A = avSk(hoy(), m); if (A.t && A.n < A.t && (m === "am" ? h < 14 : h >= 17)) P.casa.unshift({ic: "🧴", t: `Skincare ${m.toUpperCase()}`, de: `${A.n}/${A.t} pasos`, act: `data-act="ir" data-id="glow"`}); });
      retosL().filter(r => activoReto(r) && !hechoReto(r)).forEach(r => P.crecer.unshift({ic: r.ic, t: `Reto: ${r.t}`, de: `día ${diaReto(r)} de ${r.dias}`, act: `data-act="ir" data-id="retos"`})); } catch {}
    return P; }; }
{ const sa = statsAno; statsAno = Y => { const s = sa(Y), en = d => String(d || "").startsWith(String(Y));
    try { const rt = retosL().filter(r => en(r.ini)), ok = rt.filter(r => cumplidosReto(r) >= r.dias * .8); if (rt.length) s.push(["🏆", ok.length, ok.length === 1 ? "reto superado" : "retos superados", rt.map(r => r.t).slice(0, 3).join(" · ")]); } catch {}
    try { const bk = (db.bucket || []).filter(x => x.hecha && en(x.fecha)); if (bk.length) s.push(["🌟", bk.length, bk.length === 1 ? "sueño de tu bucket list" : "sueños de tu bucket list", bk.map(x => x.t).slice(0, 2).join(" · ")]); } catch {}
    try { const ds = Object.entries(glowC().log).filter(([d, L]) => en(d) && (Object.keys(L.am || {}).length || Object.keys(L.pm || {}).length)).length; if (ds) s.push(["🧴", ds, "días cuidando tu piel", ""]); } catch {}
    return s; }; }
{ const ib = indiceBusqueda; indiceBusqueda = () => { const r = ib();
    try { glowC().prods.forEach(p => r.push({t: p.n, q: `${p.n} ${p.marca || ""} ${p.tipo} skincare`, de: `producto de skincare · ${p.tipo}`, sec: "glow"})); } catch {}
    try { rutC().forEach(x => r.push({t: `Rutina ${x.n}`, q: `${x.n} ${x.pasos.map(p => p.t).join(" ")}`, de: "rutina", sec: "rutinas"})); } catch {}
    try { retosL().forEach(x => r.push({t: x.t, q: `${x.t} ${x.desc || ""} reto`, de: `reto · día ${diaReto(x)} de ${x.dias}`, sec: "retos"})); } catch {}
    try { (db.bucket || []).forEach(x => r.push({t: x.t, q: `${x.t} ${x.cat} bucket`, de: `bucket list${x.hecha ? " · cumplida" : ""}`, sec: "bucket"})); } catch {}
    return r; }; }

/* ===================== v35: Nutrición — plan para bajar grasa, estado del día, imágenes de platos y foto del plato ===================== */
// ---------- Imágenes de los platos (ilustración automática o tu foto) ----------
const ING_DIBUJO = [[/arroz/, "arroz"], [/fr[ií]jol|lenteja|garbanzo/, "granos"], [/pollo|pechuga|pavo/, "pollo"], [/carne|res|cerdo|costilla|desmechada/, "carne"], [/salm[oó]n|pescado|at[uú]n/, "pescado"], [/huevo/, "huevo"],
  [/aguacate/, "aguacate"], [/lechuga|espinaca|br[oó]coli|pepino|calabac|repollo|ensalada|cilantro|guascas/, "verde"], [/tomate|pico de gallo|salsa roja|piment[oó]n|r[aá]bano/, "tomate"], [/pl[aá]tano maduro|mango|pi[ñn]a/, "maduro"],
  [/pl[aá]tano verde|papa|yuca|mazorca|ma[ií]z|ahuyama/, "papa"], [/arepa|tortilla|tostada|totopo|pan|bolillo|tamal/, "arepa"], [/pasta|lasa/, "pasta"], [/queso/, "queso"], [/avena|granola|quinoa/, "avena"],
  [/banano|fresa/, "fruta"], [/yogur|leche|crema/, "crema"], [/zanahoria/, "zanahoria"], [/champi/, "champi"], [/salsa verde|pesto/, "salsav"], [/mole|chocolate/, "mole"]];
function dibujoIng(k, x, y, r) { const R = (n) => (n * r).toFixed(1);
  const blob = (c, s = 1) => `<path d="M${x - r * s},${y} C${x - r * s},${y - r * s * 1.1} ${x + r * s},${y - r * s * 1.1} ${x + r * s},${y} S${x - r * s * .2},${y + r * s * 1.2} ${x - r * s},${y}Z" fill="${c}"/>`;
  const dots = (c, n, col2) => Array.from({length: n}, (_, i) => { const a = i * 2.4, d = r * .75 * Math.sqrt((i + .5) / n); return `<ellipse cx="${(x + Math.cos(a) * d).toFixed(1)}" cy="${(y + Math.sin(a) * d).toFixed(1)}" rx="${R(.16)}" ry="${R(.09)}" fill="${i % 3 ? c : col2 || c}" transform="rotate(${i * 37} ${(x + Math.cos(a) * d).toFixed(1)} ${(y + Math.sin(a) * d).toFixed(1)})"/>`; }).join("");
  switch (k) {
    case "arroz": return `<circle cx="${x}" cy="${y}" r="${R(.95)}" fill="#F7F3E8"/>${dots("#fff", 26, "#EDE6D3")}`;
    case "granos": return `<circle cx="${x}" cy="${y}" r="${R(.9)}" fill="#6B3B22"/>${dots("#8A4B2A", 18, "#4E2714")}`;
    case "pollo": return blob("#E8B979", 1) + `<path d="M${x - r * .6},${y - r * .1} q${r * .6},${-r * .3} ${r * 1.1},0" stroke="#C98F4A" stroke-width="${R(.08)}" fill="none"/>`;
    case "carne": return blob("#8B4A2E", 1) + `<path d="M${x - r * .5},${y} q${r * .5},${-r * .25} ${r},0" stroke="#5E2E1B" stroke-width="${R(.09)}" fill="none"/>`;
    case "pescado": return blob("#F3A98A", 1) + `<path d="M${x - r * .5},${y - r * .2} l${r},0 M${x - r * .5},${y + r * .15} l${r},0" stroke="#fff" stroke-width="${R(.07)}" opacity=".7"/>`;
    case "huevo": return `<path d="M${x - r},${y} C${x - r},${y - r * 1.2} ${x + r * .3},${y - r} ${x + r},${y - r * .2} S${x},${y + r * 1.1} ${x - r},${y}Z" fill="#fff"/><circle cx="${x}" cy="${y}" r="${R(.38)}" fill="#F6B82E"/>`;
    case "aguacate": return `<ellipse cx="${x}" cy="${y}" rx="${R(.95)}" ry="${R(.6)}" fill="#4F7A28" transform="rotate(-25 ${x} ${y})"/><ellipse cx="${x}" cy="${y}" rx="${R(.8)}" ry="${R(.47)}" fill="#C8DB6E" transform="rotate(-25 ${x} ${y})"/>`;
    case "verde": return Array.from({length: 6}, (_, i) => { const a = i * 1.05; return `<ellipse cx="${(x + Math.cos(a) * r * .45).toFixed(1)}" cy="${(y + Math.sin(a) * r * .45).toFixed(1)}" rx="${R(.5)}" ry="${R(.28)}" fill="${i % 2 ? "#6DB33F" : "#9ACD5A"}" transform="rotate(${a * 57} ${(x + Math.cos(a) * r * .45).toFixed(1)} ${(y + Math.sin(a) * r * .45).toFixed(1)})"/>`; }).join("");
    case "tomate": return [[-.35, -.2], [.35, -.1], [0, .35]].map(([a, b]) => `<circle cx="${x + a * r}" cy="${y + b * r}" r="${R(.42)}" fill="#E8463A"/><circle cx="${x + a * r - r * .1}" cy="${y + b * r - r * .12}" r="${R(.1)}" fill="#fff" opacity=".5"/>`).join("");
    case "maduro": return [-.35, .05, .45].map((a, i) => `<ellipse cx="${x + a * r}" cy="${y + (i - 1) * r * .2}" rx="${R(.55)}" ry="${R(.28)}" fill="#E9A23B" stroke="#B5651D" stroke-width="${R(.05)}" transform="rotate(-20 ${x + a * r} ${y})"/>`).join("");
    case "papa": return [[-.35, -.15], [.3, -.25], [0, .35]].map(([a, b]) => `<ellipse cx="${x + a * r}" cy="${y + b * r}" rx="${R(.42)}" ry="${R(.34)}" fill="#EBC774" stroke="#C99A3E" stroke-width="${R(.04)}"/>`).join("");
    case "arepa": return `<circle cx="${x}" cy="${y}" r="${R(.92)}" fill="#F1D9A0"/><circle cx="${x}" cy="${y}" r="${R(.92)}" fill="none" stroke="#D9B36A" stroke-width="${R(.06)}"/>${[[-.3, -.3], [.35, .1], [-.1, .4]].map(([a, b]) => `<circle cx="${x + a * r}" cy="${y + b * r}" r="${R(.1)}" fill="#C9904A" opacity=".6"/>`).join("")}`;
    case "pasta": return Array.from({length: 7}, (_, i) => `<path d="M${x - r * .8},${y - r * .6 + i * r * .2} q${r * .4},${-r * .3} ${r * .8},0 t${r * .8},0" stroke="#F2CF63" stroke-width="${R(.12)}" fill="none" stroke-linecap="round"/>`).join("");
    case "queso": return `<rect x="${x - r * .55}" y="${y - r * .45}" width="${R(1.1)}" height="${R(.9)}" rx="${R(.1)}" fill="#FFE07A"/><circle cx="${x - r * .2}" cy="${y - r * .1}" r="${R(.1)}" fill="#F0C94A"/><circle cx="${x + r * .25}" cy="${y + r * .2}" r="${R(.08)}" fill="#F0C94A"/>`;
    case "avena": return `<circle cx="${x}" cy="${y}" r="${R(.92)}" fill="#E9DCC0"/>${dots("#D2BE93", 16)}`;
    case "fruta": return `<circle cx="${x - r * .3}" cy="${y}" r="${R(.35)}" fill="#E63B4E"/><circle cx="${x + r * .35}" cy="${y - r * .2}" r="${R(.33)}" fill="#F7E08A"/><circle cx="${x + r * .1}" cy="${y + r * .4}" r="${R(.3)}" fill="#E63B4E"/>`;
    case "crema": return `<circle cx="${x}" cy="${y}" r="${R(.7)}" fill="#FFFDF5" stroke="#EDE7D6" stroke-width="${R(.06)}"/>`;
    case "zanahoria": return [-.3, 0, .3].map(a => `<rect x="${x + a * r - r * .1}" y="${y - r * .55}" width="${R(.2)}" height="${R(1.1)}" rx="${R(.1)}" fill="#F08A24" transform="rotate(${a * 60} ${x} ${y})"/>`).join("");
    case "champi": return [[-.3, 0], [.3, -.1]].map(([a, b]) => `<path d="M${x + a * r - r * .35},${y + b * r} a${R(.35)},${R(.3)} 0 0 1 ${R(.7)},0z" fill="#C9A98A"/>`).join("");
    case "salsav": return `<circle cx="${x}" cy="${y}" r="${R(.55)}" fill="#7DAE3C" opacity=".9"/>`;
    case "mole": return `<circle cx="${x}" cy="${y}" r="${R(.85)}" fill="#5A2A1A"/>`;
  } return ""; }
const cacheDibujo = {};
function dibujoPlato(p) { if (cacheDibujo[p.id]) return cacheDibujo[p.id];
  const ks = []; (p.ing || []).forEach(i => { const m = ING_DIBUJO.find(([re]) => re.test(String(i).toLowerCase())); if (m && !ks.includes(m[1])) ks.push(m[1]); });
  const lista = ks.slice(0, 5), bol = p.cuando?.includes("d") && (ks.includes("avena") || ks.includes("crema"));
  const pos = lista.length <= 1 ? [[100, 100, 46]] : lista.length === 2 ? [[78, 100, 36], [124, 100, 36]] : lista.length === 3 ? [[78, 82, 32], [124, 84, 32], [100, 126, 32]] : lista.length === 4 ? [[78, 80, 28], [122, 80, 28], [78, 122, 28], [122, 122, 28]] : [[76, 78, 26], [124, 78, 26], [70, 124, 24], [130, 124, 24], [100, 104, 22]];
  const fondo = ["#FFE98A", "#FF8FB8", "#C9E4F5", "#D8F0C8", "#FFD9C2"][p.id.length % 5];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><rect width="200" height="200" fill="${fondo}"/><ellipse cx="104" cy="110" rx="86" ry="84" fill="rgba(20,33,61,.12)"/><circle cx="100" cy="104" r="84" fill="#fff"/><circle cx="100" cy="104" r="68" fill="${bol ? "#F4EDE0" : "#FFFDF8"}" stroke="#EFE8DA" stroke-width="2"/>${lista.map((k, i) => dibujoIng(k, pos[i][0], pos[i][1], pos[i][2])).join("") || `<text x="100" y="118" font-size="44" text-anchor="middle">🍽️</text>`}</svg>`;
  return cacheDibujo[p.id] = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg); }
const fotosPl = () => comC().fotos ||= {};
PLATOS.forEach(p => { if (!Object.getOwnPropertyDescriptor(p, "foto")) Object.defineProperty(p, "foto", {get() { return fotosPl()[p.id] || dibujoPlato(p); }, set(v) { fotosPl()[p.id] = v; }, configurable: true, enumerable: false}); });
{ const fp = fichaPlato; fichaPlato = p => { let h = fp(p); const tiene = !!fotosPl()[p.id];
    const extra = `<div class="pl-fotob"><label class="btn cl mini">📷 ${tiene ? "Cambiar mi foto" : "Poner mi foto"}<input type="file" accept="image/*" capture="environment" data-pl-foto="${p.id}" hidden></label>${tiene ? `<button class="btn cl mini" data-act="pl-foto-x" data-id="${p.id}">Volver al dibujo</button>` : ""}<a class="btn cl mini" href="https://www.google.com/search?tbm=isch&q=${encodeURIComponent(p.n + " receta")}" target="_blank" rel="noopener">🔎 Ver fotos reales</a></div>`;
    if (!/<img /.test(h.slice(0, 600)) && p.foto) h = h.replace(/(<article[^>]*>)/, `$1<img class="pl-portada" src="${p.foto}" alt="">`);
    return h.replace(/(<\/h1>|<\/h2>)/, `$1${extra}`); }; }
document.addEventListener("change", e => { const id = e.target.dataset?.plFoto; if (!id || !e.target.files?.[0]) return; reducirImg(e.target.files[0], 900).then(src => { if (src) { fotosPl()[id] = src; guardar(); pintarPantalla?.(); pintar(); aviso("Foto del plato guardada 📷"); } }); });
ACT["pl-foto-x"] = el => { delete fotosPl()[el.dataset.id]; try { pintarPantalla(); } catch {} };

// ---------- Plan para bajar grasa (calculadora completa) ----------
const ACTS_N = [["1.2", "Casi no me muevo (oficina, poco caminar)"], ["1.375", "Camino o entreno 1 a 3 días"], ["1.55", "Entreno 3 a 5 días"], ["1.725", "Entreno fuerte 6 a 7 días"]];
const RITMOS = [["0.25", "Suave · 0,25 kg por semana"], ["0.5", "Recomendado · 0,5 kg por semana"], ["0.75", "Más rápido · 0,75 kg por semana"]];
function calcPlan(P) { const w = +P.peso, h = +P.est, a = +P.edad, meta = +P.meta; if (!(w > 0 && h > 0 && a > 0)) return null;
  const bmr = 10 * w + 6.25 * h - 5 * a + (P.sexo === "Hombre" ? 5 : -161), tdee = bmr * (+P.act || 1.375), baja = meta && meta < w;
  const piso = P.sexo === "Hombre" ? 1500 : 1200; let def = baja ? (+P.ritmo || .5) * 7700 / 7 : 0; def = Math.min(def, tdee * .25);
  let kcal = Math.max(piso, Math.round((tdee - def) / 10) * 10); if (P.obj === "Ganar músculo") kcal = Math.round(tdee * 1.08 / 10) * 10; if (!baja && P.obj !== "Ganar músculo") kcal = Math.round(tdee / 10) * 10;
  const ritmoReal = baja ? Math.max(0, (tdee - kcal) * 7 / 7700) : 0, sem = baja && ritmoReal ? Math.ceil((w - meta) / ritmoReal) : 0;
  const pr = Math.round(Math.min(2, baja ? 2 : 1.6) * (baja ? Math.max(meta, w * .9) : w)), g = Math.round(kcal * .27 / 9), c = Math.max(0, Math.round((kcal - pr * 4 - g * 9) / 4));
  const imc = w / (h / 100) ** 2, imcMeta = meta ? meta / (h / 100) ** 2 : null;
  return {bmr: Math.round(bmr), tdee: Math.round(tdee), kcal, def: Math.round(tdee - kcal), ritmoReal, sem, fecha: sem ? masDias(hoy(), sem * 7) : null, p: pr, g, c, imc, imcMeta, baja, piso, alPiso: kcal === piso && baja}; }
function planHTML() { const P = comC().plan2 || {sexo: "Mujer", act: "1.375", ritmo: "0.5", obj: "Bajar grasa"}, R = calcPlan(P), pesos = comC().pesos || {}, ult = Object.keys(pesos).sort().pop();
  return `<section class="t s12 nplan"><h2>🎯 Mi plan para llegar a mi peso</h2><form class="f fg" data-form="plan2">
      <label class="campo">Objetivo<select name="obj">${["Bajar grasa", "Mantener", "Ganar músculo"].map(o => `<option ${o === P.obj ? "selected" : ""}>${o}</option>`).join("")}</select></label>
      <label class="campo">Sexo<select name="sexo">${["Mujer", "Hombre"].map(o => `<option ${o === P.sexo ? "selected" : ""}>${o}</option>`).join("")}</select></label>
      <label class="campo">Edad<input type="number" name="edad" min="14" max="90" value="${P.edad || ""}" required></label><label class="campo">Estatura (cm)<input type="number" name="est" min="120" max="220" value="${P.est || ""}" required></label>
      <label class="campo">Peso actual (kg)<input type="number" name="peso" step="0.1" value="${(ult && pesos[ult]) || P.peso || ""}" required></label><label class="campo">Peso meta (kg)<input type="number" name="meta" step="0.1" value="${P.meta || ""}"></label>
      <label class="campo">Actividad<select name="act">${ACTS_N.map(([v, t]) => `<option value="${v}" ${v === P.act ? "selected" : ""}>${t}</option>`).join("")}</select></label><label class="campo">Ritmo<select name="ritmo">${RITMOS.map(([v, t]) => `<option value="${v}" ${v === P.ritmo ? "selected" : ""}>${t}</option>`).join("")}</select></label>
      <div class="fila-btn full"><button class="btn am">Calcular mi plan</button></div></form>
    ${R ? `<div class="np-res"><div class="np-big"><small>Come al día</small><b>${R.kcal.toLocaleString("es")}</b><span>kcal</span></div>
      <div class="np-dat"><div><small>Tu cuerpo gasta</small><b>${R.tdee.toLocaleString("es")} kcal</b><span>en reposo ${R.bmr.toLocaleString("es")}</span></div>${R.baja ? `<div><small>Déficit diario</small><b>−${R.def} kcal</b><span>≈ ${(R.ritmoReal).toFixed(2).replace(".", ",")} kg por semana</span></div><div><small>Llegarías a ${P.meta} kg</small><b>${R.sem} semanas</b><span>hacia el ${fLarga(R.fecha)}</span></div>` : ""}
      <div><small>Proteína</small><b>${R.p} g</b><span>la clave para bajar grasa y no músculo</span></div><div><small>Carbohidratos</small><b>${R.c} g</b><span>energía para entrenar</span></div><div><small>Grasa</small><b>${R.g} g</b><span>hormonas sanas</span></div></div></div>
      ${R.imcMeta && R.imcMeta < 18.5 ? `<p class="aviso-ciclo">⚠️ Ese peso meta queda por debajo de un rango saludable para tu estatura (IMC ${R.imcMeta.toFixed(1)}). Te sugiero hablarlo con un profesional antes de buscarlo.</p>` : ""}${R.alPiso ? `<p class="sub">Dejé tus calorías en ${R.piso} kcal, que es lo mínimo recomendable sin supervisión. Para avanzar un poco más rápido, suma movimiento en vez de comer menos.</p>` : ""}
      <p class="sub">Estimación con la fórmula Mifflin-St Jeor. Tu cuerpo no es una calculadora: revisa tu peso promedio cada 2 semanas y ajusta. No reemplaza a un nutricionista.</p>` : `<p class="sub">Llena tus datos y te digo cuántas calorías comer, cuánta proteína y en cuánto tiempo llegarías a tu meta.</p>`}</section>
    <section class="t s6"><h2>⚖️ Mi peso</h2><form class="f" data-form="peso-hoy"><input type="number" name="kg" step="0.1" placeholder="Peso de hoy (kg)" required><button class="btn ro">Guardar</button></form>${pesoGraf()}</section>`; }
function pesoGraf() { const P = comC().pesos || {}, ds = Object.keys(P).sort().slice(-20); if (!ds.length) return `<p class="sub">Pésate 1 o 2 veces por semana, en ayunas, para ver tu tendencia real.</p>`;
  const vs = ds.map(d => +P[d]), meta = +(comC().plan2?.meta) || null, mn = Math.min(...vs, meta || 1e9) - 1, mx = Math.max(...vs) + 1, X = i => 10 + i * (280 / Math.max(1, ds.length - 1)), Y = v => 110 - (v - mn) / (mx - mn) * 100;
  const dif = vs.length > 1 ? vs[vs.length - 1] - vs[0] : 0;
  return `<svg class="peso-g" viewBox="0 0 300 120">${meta ? `<line x1="0" x2="300" y1="${Y(meta)}" y2="${Y(meta)}" stroke="var(--ro)" stroke-dasharray="4 4"/><text x="296" y="${Y(meta) - 4}" text-anchor="end" font-size="9" fill="var(--vi)">meta ${meta}</text>` : ""}<polyline points="${vs.map((v, i) => `${X(i)},${Y(v)}`).join(" ")}" fill="none" stroke="var(--ma)" stroke-width="2.5" stroke-linejoin="round"/>${vs.map((v, i) => `<circle cx="${X(i)}" cy="${Y(v)}" r="3" fill="var(--vi)"/>`).join("")}</svg>
    <p class="sub">Último: <b>${vs[vs.length - 1]} kg</b> (${fCorta(ds[ds.length - 1])}).${vs.length > 1 ? ` Desde el ${fCorta(ds[0])}: ${dif <= 0 ? "bajaste" : "subiste"} ${Math.abs(dif).toFixed(1).replace(".", ",")} kg.` : ""}${meta ? ` Te faltan ${Math.max(0, vs[vs.length - 1] - meta).toFixed(1).replace(".", ",")} kg.` : ""}</p>`; }
FORM.plan2 = d => { const P = comC().plan2 = {...d}; const R = calcPlan(P); if (!R) return; comC().metas = {kcal: R.kcal, p: R.p, c: R.c, g: R.g}; comC().perfil = {peso: +d.peso, obj: d.obj, act: d.act}; (comC().pesos ||= {})[hoy()] ||= +d.peso; aviso("Plan listo ✓ Tus metas diarias quedaron actualizadas"); };
FORM["peso-hoy"] = d => { const kg = parseFloat(String(d.kg).replace(",", ".")); if (kg > 0) { (comC().pesos ||= {})[hoy()] = kg; if (comC().plan2) comC().plan2.peso = kg; aviso("Peso guardado ⚖️"); } };
{ const vm = vMetasMacros; vMetasMacros = () => planHTML() + vm(); }

// ---------- Estado del día: cuánto te falta o si te pasaste + recomendaciones ----------
function estadoDiaHTML(d = hoy()) { const M = metasM(); if (!M?.kcal) return `<section class="t s12 nd-estado"><p>🎯 Calcula tu plan en <button class="enlace-b" data-act="com-sub" data-id="Mis metas">Mis metas</button> y aquí te digo cuántas calorías te faltan o si te pasaste.</p></section>`;
  const t = totalesDia(d), falta = Math.round(M.kcal - t.kcal), pc = Math.min(130, t.kcal / M.kcal * 100), h = new Date().getHours(), faltaP = Math.round((M.p || 0) - t.p);
  const est = falta < -M.kcal * .05 ? "pasada" : falta <= M.kcal * .08 ? "justo" : "falta";
  const tips = [];
  if (est === "pasada") { const min = Math.round(-falta / ((+comC().plan2?.peso || 60) * 0.065)); // caminar rápido ≈ 0,065 kcal por kg por minuto
    tips.push(`Te pasaste ${-falta} kcal. Tranquila: un día no cambia tu proceso. No te castigues ni dejes de comer mañana.`, `Una caminata de unos ${Math.min(90, Math.max(15, min))} minutos compensa buena parte.`, "Mañana vuelve a tu plan normal; lo que cuenta es el promedio de la semana."); }
  else if (est === "justo") tips.push("¡Vas perfecta! Estás en tu meta de hoy ✨", faltaP > 10 ? `Solo te falta un poco de proteína (${faltaP} g): un yogur griego o un huevo lo resuelven.` : "Bebe agua y si te da hambre elige verduras o una infusión.");
  else { tips.push(`Te quedan ${falta} kcal${faltaP > 0 ? ` y ${faltaP} g de proteína` : ""}.`);
    if (h >= 19 && falta > 700) tips.push("No te saltes la cena: comer muy poco hace que mañana tengas más hambre. Elige algo con proteína.");
    if (faltaP > 30) tips.push("Prioriza proteína: pollo, huevo, atún, lentejas o yogur griego en tu próxima comida.");
    tips.push("Llena medio plato de verduras: te sacian con pocas calorías."); }
  const sug = est === "falta" ? todosPlatos().map(p => ({p, m: macros(p)})).filter(x => x.m && x.m.kcal <= falta + 50 && x.m.kcal > Math.min(250, falta * .4) && (h < 11 ? x.p.cuando.includes("d") : h < 16 ? x.p.cuando.includes("a") : x.p.cuando.includes("c"))).sort((a, b) => b.m.p / b.m.kcal - a.m.p / a.m.kcal).slice(0, 3) : [];
  return `<section class="t s12 nd-estado ${est}"><div class="nd-top"><div><small>${est === "pasada" ? "Te pasaste hoy" : est === "justo" ? "En tu meta" : "Te faltan hoy"}</small><b>${est === "pasada" ? "+" + -falta : Math.max(0, falta)} <span>kcal</span></b><span class="sub">${Math.round(t.kcal)} de ${M.kcal} kcal · proteína ${Math.round(t.p)}/${M.p || "?"} g</span></div>
      <label class="btn am nd-cam">📷 Foto de mi plato<input type="file" accept="image/*" capture="environment" data-foto-plato hidden></label></div>
    <div class="nd-barra"><i style="width:${Math.min(100, pc)}%"></i>${pc > 100 ? `<em style="width:${Math.min(30, pc - 100)}%"></em>` : ""}</div>
    <ul class="nd-tips">${tips.map(x => `<li>${x}</li>`).join("")}</ul>${sug.length ? `<div class="nd-sug"><small>Te caben y tienen buena proteína:</small>${sug.map(x => `<button class="nd-pl" data-act="rec-abrir" data-id="${x.p.id}"><img src="${x.p.foto}" alt=""><b>${esc(x.p.n)}</b><span>${Math.round(x.m.kcal)} kcal · P ${Math.round(x.m.p)} g</span></button>`).join("")}</div>` : ""}</section>`; }
{ const vc = vComidasN; vComidas = (...a) => { let h = vc(...a); const s = ["Hoy", "Mi registro"].includes(ui.comSub || "Hoy") || !ui.comSub;
    if (s) { const k = h.indexOf('<section class="t s12 hoy-macros">'); if (k >= 0) h = h.slice(0, k) + estadoDiaHTML() + h.slice(k); else { const j = h.indexOf("</nav>"); if (j >= 0) h = h.slice(0, j + 6) + estadoDiaHTML() + h.slice(j + 6); } }
    return h; }; VISTAS.nutricion = () => vComidas(); }

// ---------- Foto del plato → gramos, calorías y registro ----------
const COMPON = [["Arroz", "arroz", 150, "1 taza"], ["Fríjoles", "fríjoles", 150, "1 taza"], ["Lentejas", "lentejas", 150, "1 taza"], ["Pechuga de pollo", "pechuga de pollo", 120, "palma de la mano"], ["Carne de res", "carne de res", 120, "palma de la mano"],
  ["Cerdo / pollo", "cerdo o pollo", 120, "palma"], ["Pescado / salmón", "salmón", 120, "palma"], ["Atún", "atún", 80, "media lata"], ["Huevo (2)", "huevos", 100, "2 unidades"], ["Arepa", "arepas", 80, "1 mediana"], ["Tortillas (2)", "tortillas de maíz", 60, "2 pequeñas"],
  ["Pan (2 tajadas)", "pan integral", 60, "2 tajadas"], ["Pasta", "pasta", 180, "1 taza cocida"], ["Papa", "papa", 150, "1 mediana"], ["Plátano maduro", "plátano maduro", 100, "medio"], ["Patacón / plátano verde", "plátano verde", 100, "2 patacones"],
  ["Yuca", "yuca", 120, "1 trozo"], ["Aguacate", "aguacate", 50, "1/4"], ["Ensalada / verduras", "lechuga", 100, "1 taza"], ["Tomate", "tomate", 60, "medio"], ["Queso", "queso", 30, "1 tajada"], ["Avena", "avena", 40, "4 cucharadas"],
  ["Fruta (banano)", "banano", 120, "1 unidad"], ["Yogur griego", "yogur griego", 150, "1 vaso"], ["Aceite (1 cda)", "aceite de oliva", 10, "1 cucharada"]];
const TAM_F = [["Pequeña", .7, "Cabe en tu palma"], ["Normal", 1, "Un plato normal"], ["Grande", 1.35, "Plato bien servido"]];
function fotoPlatoHTML() { const F = ui.fp; if (!F) return ""; const q = (F.q || "").toLowerCase(), h = new Date().getHours();
  const cand = todosPlatos().filter(p => !q || (p.n + " " + p.ing.join(" ")).toLowerCase().includes(q)).sort((a, b) => (comC().fav.includes(b.id) - comC().fav.includes(a.id))).slice(0, q ? 12 : 8);
  const sel = F.id ? platoId(F.id) : null, tam = TAM_F.find(t => t[0] === F.tam) || TAM_F[1];
  let m = null, gr = 0; if (F.modo === "plato" && sel) { m = macros(sel, tam[1]); gr = Math.round((GRAMOS[sel.id] || []).reduce((a, b) => a + b, 0) * tam[1]) || Math.round(380 * tam[1]); }
  if (F.modo === "armar") { const t = [0, 0, 0, 0]; Object.entries(F.comp || {}).forEach(([i, n]) => { const c = COMPON[+i], N = NUT[c[1]]; if (!N || !n) return; const g = c[2] * n; gr += g; N.forEach((v, j) => t[j] += v * g / 100); }); m = gr ? {kcal: t[0], p: t[1], c: t[2], g: t[3]} : null; }
  return `<div class="cap-fondo fp-fondo"><div class="cap fp"><div class="cap-cab"><h2>📷 ¿Qué hay en tu plato?</h2><button type="button" class="x" data-act="fp-cerrar" aria-label="Cerrar">✕</button></div>
    <div class="fp-top"><img src="${F.foto}" alt="Tu plato"><div><label class="campo">Momento<select data-fp-k="m">${MOMENTOS.map(([k, t, ic]) => `<option value="${k}" ${k === (F.m || (h < 11 ? "d" : h < 16 ? "a" : h < 19 ? "s" : "c")) ? "selected" : ""}>${ic} ${t}</option>`).join("")}</select></label>
      <div class="opc"><button class="${F.modo === "plato" ? "on" : ""}" data-act="fp-modo" data-id="plato">Es un plato del recetario</button><button class="${F.modo === "armar" ? "on" : ""}" data-act="fp-modo" data-id="armar">Armar con lo que tiene</button></div></div></div><!--fpx-->
    ${F.modo === "armar" ? `<p class="sub">Toca lo que ves en el plato (cada toque suma una porción):</p><div class="fp-comp">${COMPON.map((c, i) => `<button class="${F.comp?.[i] ? "on" : ""}" data-act="fp-comp" data-id="${i}"><b>${c[0]}</b><small>${c[2]} g · ${c[3]}</small>${F.comp?.[i] ? `<i>×${F.comp[i]}</i>` : ""}</button>`).join("")}</div>${Object.keys(F.comp || {}).length ? `<button class="enlace-b" data-act="fp-comp0">Quitar todo</button>` : ""}`
    : F.modo === "ia" ? "" : `<input class="buscar" data-fp-q placeholder="Busca el plato: arroz con pollo, bandeja, ensalada…" value="${esc(F.q || "")}"><div class="fp-pl">${cand.map(p => `<button class="${F.id === p.id ? "on" : ""}" data-act="fp-pl" data-id="${p.id}"><img src="${p.foto}" alt=""><b>${esc(p.n)}</b></button>`).join("")}</div>
      ${sel ? `<p class="sub">¿Qué tan grande era la porción?</p><div class="fp-tam">${TAM_F.map(([n, k, t]) => `<button class="${tam[0] === n ? "on" : ""}" data-act="fp-tam" data-id="${n}"><span style="font-size:${1 + k * .9}rem">🍽️</span><b>${n}</b><small>${t}</small></button>`).join("")}</div>` : ""}`}
    ${m ? `<div class="fp-res"><div><small>Tu plato pesa aprox.</small><b>${gr} g</b></div><div><small>Calorías</small><b>${Math.round(m.kcal)}</b></div><div><small>Proteína</small><b>${Math.round(m.p)} g</b></div><div><small>Carbos</small><b>${Math.round(m.c)} g</b></div><div><small>Grasa</small><b>${Math.round(m.g)} g</b></div></div>
      <div class="fila-btn"><button class="btn am" data-act="fp-guardar">Guardar en mi registro ✓</button><span class="sub">Es una estimación por porciones típicas.</span></div>` : ""}</div></div>`; }
function pintarFP() { let c = document.getElementById("foto-plato"); if (!ui.fp) { c?.remove(); return; } if (!c) { c = document.createElement("div"); c.id = "foto-plato"; document.body.appendChild(c); c.addEventListener("click", e => { if (e.target.classList.contains("fp-fondo")) { ui.fp = null; pintarFP(); } }); } const y = c.querySelector(".fp")?.scrollTop || 0; c.innerHTML = fotoPlatoHTML(); const f = c.querySelector(".fp"); if (f) f.scrollTop = y; }
document.addEventListener("change", e => { const t = e.target;
  if (t.matches?.("[data-foto-plato]") && t.files?.[0]) reducirImg(t.files[0], 700, .7).then(src => { if (!src) return; ui.fp = {foto: src, modo: "plato", tam: "Normal"}; pintarFP(); if (gemKey()) lanzarIA(); });
  else if (t.dataset?.fpK && ui.fp) ui.fp[t.dataset.fpK] = t.value; });
document.addEventListener("input", e => { if (e.target.matches?.("[data-fp-q]") && ui.fp) { ui.fp.q = e.target.value; clearTimeout(e.target._t); e.target._t = setTimeout(() => { pintarFP(); const i = document.querySelector("[data-fp-q]"); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 250); } });
Object.assign(ACT, {
  "fp-cerrar": () => { ui.fp = null; pintarFP(); return false; },
  "fp-modo": el => { ui.fp.modo = el.dataset.id; pintarFP(); return false; },
  "fp-pl": el => { ui.fp.id = el.dataset.id; pintarFP(); return false; },
  "fp-tam": el => { ui.fp.tam = el.dataset.id; pintarFP(); return false; },
  "fp-comp": el => { const C = ui.fp.comp ||= {}; C[el.dataset.id] = ((C[el.dataset.id] || 0) + 1) % 4; if (!C[el.dataset.id]) delete C[el.dataset.id]; pintarFP(); return false; },
  "fp-comp0": () => { ui.fp.comp = {}; pintarFP(); return false; },
  "fp-guardar": () => { const F = ui.fp, h = new Date().getHours(), mo = F.m || (h < 11 ? "d" : h < 16 ? "a" : h < 19 ? "s" : "c"), tam = TAM_F.find(t => t[0] === F.tam) || TAM_F[1];
    if (F.modo === "plato" && F.id) { const p = platoId(F.id), m = macros(p, tam[1]) || {}; const gr = Math.round((GRAMOS[p.id] || []).reduce((a, b) => a + b, 0) * tam[1]) || null;
      agregarReg({m: mo, tipo: "receta", ref: p.id, n: p.n, por: tam[1], ...m, gramos: gr, foto: F.foto}); if (!fotosPl()[p.id] && !p.uid) fotosPl()[p.id] = F.foto; }
    else { const t = [0, 0, 0, 0]; let gr = 0; const ns = []; Object.entries(F.comp || {}).forEach(([i, n]) => { const c = COMPON[+i], N = NUT[c[1]]; if (!N) return; const g = c[2] * n; gr += g; ns.push(c[0].replace(/ \(.*\)/, "")); N.forEach((v, j) => t[j] += v * g / 100); });
      if (!gr) return false; agregarReg({m: mo, tipo: "manual", n: ns.join(", "), kcal: t[0], p: t[1], c: t[2], g: t[3], gramos: gr, foto: F.foto}); }
    ui.fp = null; pintarFP(); guardar(); pintar(); fiesta(25); aviso("Plato guardado en tu registro 🍽"); return false; }
});
{ const lr = listaReg; listaReg = (d, ed = true) => { let h = lr(d, ed); regC().filter(x => x.d === d && (x.foto || x.gramos)).forEach(x => { h = h.replace(new RegExp(`(<li>(?:(?!</li>)[^])*?)(<span class="txt"><b>)((?:(?!</li>)[^])*?data-id="${x.id}")`), (m, a, b, c) => a + (x.foto ? `<img class="reg-foto" src="${x.foto}" alt="">` : "") + b + c.replace("</b>", `</b>${x.gramos ? ` <span class="chip mini-c">≈ ${x.gramos} g</span>` : ""}`)); }); return h; }; }

// ---------- IA: Gemini analiza la foto (con tu clave gratis) ----------
const gemKey = () => (db.ajustes.gemini || "").trim();
async function analizarFoto(F) {
  const b64 = F.foto.split(",")[1], mime = F.foto.slice(5, F.foto.indexOf(";")) || "image/jpeg";
  const prompt = `Eres nutricionista. Mira la foto del plato (cocina colombiana o mexicana es común). Identifica cada alimento visible y estima sus gramos con la porción que se ve (usa el tamaño del plato y los cubiertos como referencia). Calcula calorías y macros de cada uno. Responde SOLO JSON: {"plato": "nombre corto en español", "items": [{"n": "alimento", "gramos": 0, "kcal": 0, "p": 0, "c": 0, "g": 0}], "consejo": "una frase corta y amable para alguien que quiere bajar grasa"}. Si no es comida, devuelve {"plato": "", "items": []}.`;
  const body = {contents: [{parts: [{text: prompt}, {inline_data: {mime_type: mime, data: b64}}]}], generationConfig: {responseMimeType: "application/json", temperature: .2}};
  let ult;
  for (const m of [db.ajustes.geminiModelo || "gemini-flash-latest", "gemini-2.5-flash"]) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, {method: "POST", headers: {"Content-Type": "application/json", "x-goog-api-key": gemKey()}, body: JSON.stringify(body)});
    if (r.status === 404) { ult = "modelo"; continue; }
    if (!r.ok) { const t = await r.text(); throw new Error(r.status === 400 && /API key/i.test(t) ? "La clave no es válida. Revísala." : r.status === 429 ? "Llegaste al límite gratis por ahora. Intenta en un rato o elige el plato a mano." : "Gemini no respondió (" + r.status + ")."); }
    const j = await r.json(), txt = j.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("") || "{}";
    const o = JSON.parse(txt.replace(/^```json|```$/g, "").trim()); o.items = (o.items || []).map(x => ({n: String(x.n || "alimento"), gramos: Math.round(+x.gramos || 0), kcal: +x.kcal || 0, p: +x.p || 0, c: +x.c || 0, g: +x.g || 0, base: +x.gramos || 1})); return o; }
  throw new Error(ult === "modelo" ? "No encontré el modelo de Gemini." : "Error con Gemini.");
}
function lanzarIA() { const F = ui.fp; if (!F || !gemKey() || !navigator.onLine) return; F.modo = "ia"; F.cargando = true; F.err = ""; pintarFP();
  analizarFoto(F).then(o => { if (ui.fp !== F) return; F.cargando = false; if (!o.items.length) { F.err = "No vi comida en la foto. Elige el plato a mano 👇"; F.modo = "plato"; } else F.ia = o; pintarFP(); })
    .catch(e => { if (ui.fp !== F) return; F.cargando = false; F.err = e.message; F.modo = "plato"; pintarFP(); }); }
const iaTot = o => o.items.reduce((t, x) => { const k = x.gramos / (x.base || 1); return {gr: t.gr + x.gramos, kcal: t.kcal + x.kcal * k, p: t.p + x.p * k, c: t.c + x.c * k, g: t.g + x.g * k}; }, {gr: 0, kcal: 0, p: 0, c: 0, g: 0});
function iaHTML(F) {
  if (F.cargando) return `<div class="fp-ia cargando"><span class="fp-spin"></span><b>Analizando tu plato…</b><small>Gemini está estimando gramos y calorías</small></div>`;
  if (!F.ia) return ""; const T = iaTot(F.ia);
  return `<div class="fp-ia"><h3>🤖 ${esc(F.ia.plato || "Tu plato")}</h3><p class="sub">Revisa y corrige los gramos si algo no cuadra:</p>
    <ul class="fp-items">${F.ia.items.map((x, i) => { const k = x.gramos / (x.base || 1); return `<li><b>${esc(x.n)}</b><label><input type="number" min="0" step="5" value="${x.gramos}" data-ia-g="${i}"> g</label><span>${Math.round(x.kcal * k)} kcal</span><button class="x" data-act="ia-x" data-id="${i}" aria-label="Quitar">✕</button></li>`; }).join("")}</ul>
    <div class="fp-res"><div><small>Tu plato pesa aprox.</small><b>${Math.round(T.gr)} g</b></div><div><small>Calorías</small><b>${Math.round(T.kcal)}</b></div><div><small>Proteína</small><b>${Math.round(T.p)} g</b></div><div><small>Carbos</small><b>${Math.round(T.c)} g</b></div><div><small>Grasa</small><b>${Math.round(T.g)} g</b></div></div>
    ${F.ia.consejo ? `<p class="fp-consejo">💡 ${esc(F.ia.consejo)}</p>` : ""}<div class="fila-btn"><button class="btn am" data-act="ia-guardar">Guardar en mi registro ✓</button><button class="btn cl mini" data-act="fp-modo" data-id="plato">Mejor lo elijo yo</button></div></div>`; }
function claveHTML() { return `<details class="fp-clave" ${gemKey() ? "" : "open"}><summary>🤖 ${gemKey() ? "Análisis automático activado" : "Activa el análisis automático con IA (gratis)"}</summary>
  <ol><li>Abre <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a> con tu cuenta de Google.</li><li>Toca <b>Create API key</b> y copia la clave.</li><li>Pégala aquí y guarda. Se guarda solo en tu cuenta del Hub.</li></ol>
  <form class="f" data-form="gem-clave"><input name="k" type="password" autocomplete="off" placeholder="Pega tu clave de Gemini" value="${esc(gemKey())}"><button class="btn ro mini">Guardar</button>${gemKey() ? `<button type="button" class="btn cl mini" data-act="gem-quitar">Quitar</button>` : ""}</form>
  <p class="sub">La foto se envía a Google solo para analizarla. Sin clave, igual puedes elegir el plato a mano.</p></details>`; }
FORM["gem-clave"] = d => { db.ajustes.gemini = (d.k || "").trim(); aviso(db.ajustes.gemini ? "Clave guardada ✓ Ya puedes tomar la foto" : "Clave quitada"); if (ui.fp && db.ajustes.gemini) setTimeout(lanzarIA, 50); };
Object.assign(ACT, {
  "gem-quitar": () => { db.ajustes.gemini = ""; },
  "ia-x": el => { ui.fp.ia.items.splice(+el.dataset.id, 1); pintarFP(); return false; },
  "ia-guardar": () => { const F = ui.fp, T = iaTot(F.ia), h = new Date().getHours();
    agregarReg({m: F.m || (h < 11 ? "d" : h < 16 ? "a" : h < 19 ? "s" : "c"), tipo: "ia", n: F.ia.plato || F.ia.items.map(x => x.n).join(", "), kcal: T.kcal, p: T.p, c: T.c, g: T.g, gramos: Math.round(T.gr), foto: F.foto, items: F.ia.items.map(x => ({n: x.n, gramos: x.gramos}))});
    ui.fp = null; pintarFP(); guardar(); pintar(); fiesta(25); aviso("Plato guardado en tu registro 🍽"); return false; },
  "fp-ia": () => { lanzarIA(); return false; }
});
document.addEventListener("change", e => { const i = e.target.dataset?.iaG; if (i == null || !ui.fp?.ia) return; ui.fp.ia.items[+i].gramos = Math.max(0, +e.target.value || 0); pintarFP(); });
{ const fh = fotoPlatoHTML; fotoPlatoHTML = () => { const F = ui.fp; if (!F) return ""; let h = fh();
    const extra = (F.err ? `<p class="aviso-ciclo">${esc(F.err)}</p>` : "") + (F.modo === "ia" ? iaHTML(F) : (gemKey() ? `<button class="btn ro mini fp-reia" data-act="fp-ia">🤖 Analizar con IA</button>` : "")) + claveHTML();
    h = h.replace("<!--fpx-->", extra);
    return h; }; }


/* ===================== v36: Agenda como Google Calendar — mis categorías con cualquier color, ocultar, repetir y creación rápida ===================== */
const CATS_BASE = Object.entries(CATS_EV).map(([n, c]) => ({n, c: c === "#FFFEF7" ? "#9AD0C2" : c}));
const catsEv = () => { if (!Array.isArray(db.catsEv) || !db.catsEv.length) db.catsEv = CATS_BASE.map(x => ({...x})); return db.catsEv; };
function syncCats() { const L = catsEv(); Object.keys(CATS_EV).forEach(k => delete CATS_EV[k]); L.forEach(x => CATS_EV[x.n] = x.c); }
syncCats();
const catOff = () => db.catOff ||= [];
const SWATCH = ["#D50000", "#E67C73", "#F4511E", "#F6BF26", "#33B679", "#0B8043", "#039BE5", "#3F51B5", "#7986CB", "#8E24AA", "#616161", "#FF8FB8", "#7B1E3A", "#14213D", "#FFE98A", "#9AD0C2"];
const REPS = [["", "No se repite"], ["dia", "Cada día"], ["lab", "De lunes a viernes"], ["semana", "Cada semana"], ["2sem", "Cada 2 semanas"], ["mes", "Cada mes"], ["anio", "Cada año"]];
function ocurre(e, d) { if (d < e.d || (e.repHasta && d > e.repHasta) || (e.excl || []).includes(d)) return false; const n = difDias(e.d, d), w = (fecha(d).getDay() + 6) % 7;
  switch (e.rep) { case "dia": return true; case "lab": return w < 5; case "semana": return n % 7 === 0; case "2sem": return n % 14 === 0; case "mes": return d.slice(8) === e.d.slice(8); case "anio": return d.slice(5) === e.d.slice(5); } return d === e.d; }
function evVis(desde, hasta) { const off = catOff(), out = [];
  db.eventos.forEach(e => { if (off.includes(e.cat)) return; if (!e.rep) { if (e.d >= desde && e.d <= hasta) out.push(e); return; }
    for (let d = e.d > desde ? e.d : desde, k = 0; d <= hasta && k < 800; d = masDias(d, 1), k++) if (ocurre(e, d)) out.push(d === e.d ? e : {...e, id: e.id + "@" + d, base: e.id, d}); });
  return out; }
// panel «Mis calendarios»
function misCalHTML() { const L = catsEv(), off = catOff(), ed = ui.catEd;
  return `<div class="mis-cal"><div class="mc-cab"><h2>🗂️ Mis calendarios</h2><button class="btn cl mini" data-act="cat-nueva">+ Nueva</button></div>
    <ul class="mc-l">${L.map((x, i) => `<li><label class="mc-ck" style="--c:${x.c}"><input type="checkbox" data-cat-vis="${esc(x.n)}" ${off.includes(x.n) ? "" : "checked"}><i></i></label>
      ${ed === i ? `<input class="mc-n" data-cat-n="${i}" value="${esc(x.n)}" aria-label="Nombre">` : `<span class="mc-t">${esc(x.n)}</span>`}<small>${db.eventos.filter(e => e.cat === x.n).length}</small>
      <button class="mc-col" style="background:${x.c}" data-act="cat-ed" data-id="${i}" aria-label="Cambiar color y nombre"></button></li>
      ${ed === i ? `<li class="mc-ed"><div class="mc-sw">${SWATCH.map(c => `<button style="background:${c}" class="${c.toLowerCase() === x.c.toLowerCase() ? "on" : ""}" data-act="cat-col" data-id="${i}" data-c="${c}" aria-label="${c}"></button>`).join("")}<label class="mc-pick" title="Cualquier color">🎨<input type="color" value="${x.c}" data-cat-c="${i}"></label></div>
        <div class="fila-btn"><button class="btn am mini" data-act="cat-ok">Listo</button>${L.length > 1 ? `<button class="enlace-b peligro" data-act="cat-borrar" data-id="${i}">Borrar categoría</button>` : ""}</div></li>` : ""}`).join("")}</ul></div>`; }
Object.assign(ACT, {
  "cat-nueva": () => { const L = catsEv(); let n = "Nueva", k = 2; while (L.some(x => x.n === n)) n = "Nueva " + k++; L.push({n, c: SWATCH[L.length % SWATCH.length]}); ui.catEd = L.length - 1; syncCats(); setTimeout(() => { const i = document.querySelector("[data-cat-n]"); i?.focus(); i?.select(); }, 60); },
  "cat-ed": el => { ui.catEd = ui.catEd === +el.dataset.id ? null : +el.dataset.id; },
  "cat-ok": () => { ui.catEd = null; },
  "cat-col": el => { catsEv()[+el.dataset.id].c = el.dataset.c; syncCats(); },
  "cat-borrar": el => doble(el, "¿Borrar? Sus eventos pasan a otra categoría. Toca otra vez", () => { const L = catsEv(), x = L.splice(+el.dataset.id, 1)[0]; db.eventos.forEach(e => { if (e.cat === x.n) e.cat = L[0].n; }); db.catOff = catOff().filter(n => n !== x.n); ui.catEd = null; syncCats(); guardar(); pintar(); })
});
document.addEventListener("change", e => { const t = e.target;
  if (t.dataset?.catVis != null) { const o = catOff(), n = t.dataset.catVis; db.catOff = t.checked ? o.filter(x => x !== n) : [...o, n]; guardar(); pintar(); }
  else if (t.dataset?.catC != null) { catsEv()[+t.dataset.catC].c = t.value; syncCats(); guardar(); pintar(); }
  else if (t.dataset?.catN != null) { const L = catsEv(), x = L[+t.dataset.catN], nv = t.value.trim(); if (!nv || L.some(y => y !== x && y.n === nv)) { pintar(); return; } db.eventos.forEach(e => { if (e.cat === x.n) e.cat = nv; }); db.catOff = catOff().map(n => n === x.n ? nv : n); x.n = nv; syncCats(); guardar(); pintar(); } });
document.addEventListener("input", e => { const t = e.target; if (t.dataset?.catC != null) { const x = catsEv()[+t.dataset.catC]; x.c = t.value; syncCats(); const b = t.closest("li")?.previousElementSibling?.querySelector(".mc-col"); if (b) b.style.background = t.value; } });
{ const p0 = pintar; pintar = (...a) => { syncCats(); return p0(...a); }; }
// repetir en el editor y al crear
const repSelect = (v = "", hasta = "") => `<label class="campo">Repetir<select name="rep">${REPS.map(([k, t]) => `<option value="${k}" ${k === v ? "selected" : ""}>${t}</option>`).join("")}</select></label><label class="campo">Hasta (opcional)<input type="date" name="repHasta" value="${hasta}"></label>`;
{ const me = modalEvento; modalEvento = e => { if (!e) return ""; let h = me(e); h = h.replace('<label class="campo" style="flex-basis:100%">Nota', repSelect(e.rep, e.repHasta) + '<label class="campo" style="flex-basis:100%">Nota');
    return e.rep ? h.replace("Borrar evento</button>", "Borrar toda la serie</button>") : h; }; }
{ const fe = FORM["ev-editar"]; FORM["ev-editar"] = (d, f) => { fe(d, f); const e = porId(db.eventos, f.dataset.id); if (e) { e.rep = d.rep || ""; e.repHasta = d.rep ? d.repHasta || "" : ""; if (!e.rep) delete e.rep; } }; }
{ const fv = FORM.evento; FORM.evento = (d, f) => { const n = db.eventos.length; fv(d, f); const e = db.eventos[db.eventos.length - 1]; if (db.eventos.length > n && d.rep) { e.rep = d.rep; if (d.repHasta) e.repHasta = d.repHasta; } ui.quick = null; $modal.hidden = true; }; }
{ const la = ladoAgenda; ladoAgenda = () => la().replace('<input name="nota" placeholder="Nota (opcional)">', `<select name="rep" aria-label="Repetir">${REPS.map(([k, t]) => `<option value="${k}">${t}</option>`).join("")}</select><input name="nota" placeholder="Nota (opcional)">`)
    .replace(/<div class="chips" style="margin-top:12px">[^]*?<\/div>\s*<\/section>$/, () => misCalHTML() + `</section>`); }
// creación rápida tipo Google al tocar un hueco del calendario
function quickHTML(q) { const cs = catsEv(), cat = q.cat || cs[0].n;
  return `<h2><span>Nuevo evento</span><button class="x" data-act="cerrar" aria-label="Cerrar">✕</button></h2><form class="f quick-ev" data-form="evento">
    <input name="t" placeholder="Añade un título" required autocomplete="off" class="qe-t" autofocus>
    <p class="qe-cuando">🕒 ${fLarga(q.d)}${q.todo ? " · Todo el día" : ` · ${q.h} – ${q.hf}`}</p>
    <input type="hidden" name="d" value="${q.d}"><input type="hidden" name="h" value="${q.h || ""}"><input type="hidden" name="hf" value="${q.hf || ""}">${q.todo ? `<input type="hidden" name="todo" value="on">` : ""}
    <div class="qe-cats">${cs.map(x => `<label style="--c:${x.c}"><input type="radio" name="cat" value="${esc(x.n)}" ${x.n === cat ? "checked" : ""}><span>${esc(x.n)}</span></label>`).join("")}</div>
    <select name="rep" aria-label="Repetir">${REPS.map(([k, t]) => `<option value="${k}">${t}</option>`).join("")}</select><input name="nota" placeholder="Agrega una nota o lugar">
    <div class="fila-btn" style="flex-basis:100%;justify-content:flex-end"><button type="button" class="btn cl mini" data-act="cerrar">Cancelar</button><button class="btn am">Guardar</button></div></form>`; }
{ const ma = MONTAR.agenda; MONTAR.agenda = (...a) => { const r = ma(...a); try { if (ec) {
      ec.setOption("select", info => { const d = iso(info.start); ui.dia = d; const q = info.allDay ? {d, todo: true} : {d, h: hora(info.start), hf: hora(info.end)}; try { ec.unselect(); } catch {} $mc.innerHTML = quickHTML(q); $modal.hidden = false; setTimeout(() => $mc.querySelector(".qe-t")?.focus(), 50); });
      const clic = ec.getOption("eventClick"); ec.setOption("eventClick", info => { const id = String(info.event.id); if (id.includes("@")) { evAbierto = id.split("@")[0]; $mc.innerHTML = modalEvento(porId(db.eventos, evAbierto)); $modal.hidden = false; return; } clic(info); });
      const drop = ec.getOption("eventDrop"); ec.setOption("eventDrop", info => { const id = String(info.event.id), e = porId(db.eventos, id.split("@")[0]); if (e?.rep) { if (!info.event.allDay) { e.h = hora(info.event.start); e.hf = info.event.end ? hora(info.event.end) : masHora(e.h); } if (!id.includes("@")) e.d = iso(info.event.start); guardar(); pintar(); aviso(id.includes("@") ? "Cambié la hora de toda la serie" : "Serie movida"); return; } drop(info); });
      const rz = ec.getOption("eventResize"); ec.setOption("eventResize", info => { const id = String(info.event.id); if (id.includes("@")) { const e = porId(db.eventos, id.split("@")[0]); e.h = hora(info.event.start); e.hf = hora(info.event.end); guardar(); pintar(); aviso("Horario de la serie cambiado"); return; } rz(info); });
      if (!ui.ecVista) ec.setOption("view", innerWidth < 600 ? "timeGridDay" : "timeGridWeek");
    } } catch (err) { console.warn(err); } return r; }; }

/* ===================== v37: fotos reales de los platos (Wikimedia Commons) y tamaño de porción cuando no hay calorías ===================== */
const fotosW = () => comC().fotosW ||= {};
const colaW = [], fallosW = {}; let wikiActivos = 0, tRepW = null;
const qPlato = p => p.n.replace(/\(.*?\)/g, "").replace(/\b(casero|casera|express|rápido|rápida|fácil|de la noche)\b/gi, "").replace(/\s+/g, " ").trim();
function pedirFotoW(p) { const W = fotosW(); if (W[p.id] || colaW.includes(p.id) || (fallosW[p.id] || 0) >= 3 || !navigator.onLine) return; colaW.push(p.id); setTimeout(sigW, 50); }
async function buscarW(q) { const u = `https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=10&gsrsearch=${encodeURIComponent(q + " filetype:bitmap")}&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=480&iiextmetadatafilter=Artist|LicenseShortName`;
  const r = await fetch(u); if (!r.ok) throw new Error(r.status); const j = await r.json();
  return Object.values(j.query?.pages || {}).sort((a, b) => (a.index || 0) - (b.index || 0)).map(x => { const ii = x.imageinfo?.[0] || {}, md = ii.extmetadata || {}; return {u: ii.thumburl || ii.url, pg: ii.descriptionurl, a: String(md.Artist?.value || "").replace(/<[^>]+>/g, "").trim().slice(0, 60), lic: md.LicenseShortName?.value || ""}; })
    .filter(x => x.u && /\.(jpe?g|png|webp)/i.test(x.u)); }
async function sigW() { if (wikiActivos >= 2 || !colaW.length) return; const id = colaW.shift(), p = platoId(id); if (!p) return sigW(); wikiActivos++;
  try { let l = await buscarW(qPlato(p)); if (l.length < 2) { const q2 = qPlato(p).split(/ con | y | de /i)[0]; if (q2 && q2 !== qPlato(p)) l = [...l, ...await buscarW(q2 + " food")]; }
    fotosW()[id] = {l: l.slice(0, 10), i: 0}; guardarLuego(); if (!tRepW) tRepW = setTimeout(() => { tRepW = null; if (["nutricion", "inicio"].includes(actual)) pintar(); try { if (pantalla?.modo === "receta") pintarPantalla(); } catch {} }, 900); }
  catch { const k = (fallosW[id] || 0) + 1; fallosW[id] = k; if (k < 3) { colaW.push(id); await new Promise(r => setTimeout(r, 4000 * k)); } }
  finally { wikiActivos--; setTimeout(sigW, 350); } }
const fotoW = id => { const W = fotosW()[id]; return W?.l?.length ? W.l[W.i % W.l.length] : null; };
PLATOS.forEach(p => Object.defineProperty(p, "foto", {get() { const mia = fotosPl()[p.id]; if (mia) return mia; const w = fotoW(p.id); if (w) return w.u; pedirFotoW(p); return dibujoPlato(p); }, set(v) { fotosPl()[p.id] = v; }, configurable: true, enumerable: false}));
{ const fp = fichaPlato; fichaPlato = p => { let h = fp(p); const w = !fotosPl()[p.id] && fotoW(p.id), W = fotosW()[p.id];
    if (w) h = h.replace('<div class="pl-fotob">', `<p class="pl-cred">Foto: ${esc(w.a || "autor en Wikimedia")} · ${esc(w.lic)} · <a href="${esc(w.pg)}" target="_blank" rel="noopener">Wikimedia Commons</a></p><div class="pl-fotob">${W.l.length > 1 ? `<button class="btn cl mini" data-act="pl-otraw" data-id="${p.id}">🔄 Otra foto</button>` : ""}`);
    return h; }; }
ACT["pl-otraw"] = el => { const W = fotosW()[el.dataset.id]; if (W) W.i = (W.i + 1) % W.l.length; try { pintarPantalla(); } catch {} };

// ---------- porción estimada cuando no sabes las calorías ----------
const TAM_E = {"Pequeña": .7, "Normal": 1, "Grande": 1.4};
const BASE_MOM = {d: [380, 16, 48, 13], a: [620, 30, 70, 22], c: [520, 28, 55, 20], s: [180, 6, 24, 7]};
function estimarComida(txt, m = "a", tam = "Normal") { const t = sinTilde(String(txt || "").toLowerCase()), k = TAM_E[tam] || 1, tot = [0, 0, 0, 0]; let hay = 0;
  const usadas = new Set(); COMPON.forEach(([nom, key, g]) => { const pal = sinTilde(nom.toLowerCase()).split(/[ /()]+/).filter(w => w.length > 3), nuevas = pal.filter(w => t.includes(w) && !usadas.has(w)); if (nuevas.length) { const N = NUT[key]; if (!N) return; pal.forEach(w => usadas.add(w)); hay++; N.forEach((v, j) => tot[j] += v * g * k / 100); } });
  if (!hay) { const b = BASE_MOM[m] || BASE_MOM.a; return {kcal: b[0] * k, p: b[1] * k, c: b[2] * k, g: b[3] * k, est: true, gramos: Math.round((m === "s" ? 150 : 380) * k)}; }
  return {kcal: tot[0], p: tot[1], c: tot[2], g: tot[3], est: true}; }
{ const fa = formAgregar; formAgregar = () => fa().replace('<label class="campo">Calorías<input type="number" name="kcal" placeholder="si las sabes"></label>', `<label class="campo">Tamaño de la porción<select name="tam">${Object.keys(TAM_E).map(t => `<option ${t === "Normal" ? "selected" : ""}>${t}</option>`).join("")}</select></label><label class="campo">Calorías<input type="number" name="kcal" placeholder="si no las sabes, las calculo"></label>`); }
{ const fm = FORM["reg-manual"]; FORM["reg-manual"] = (d, f) => { if (!+d.kcal && !+d.p && !+d.c && !+d.g) { const e = estimarComida(d.n, d.m, d.tam); agregarReg({m: d.m, tipo: "manual", n: d.n.trim() + (d.tam && d.tam !== "Normal" ? ` (${d.tam.toLowerCase()})` : ""), kcal: e.kcal, p: e.p, c: e.c, g: e.g, est: true}); aviso(`Registrado ✓ Calculé ≈ ${Math.round(e.kcal)} kcal por el tamaño`); return; } fm(d, f); }; }
DEF.recetas.campos.splice(3, 0, F("porcion", "Tamaño de la porción", "sel", {o: ["Normal", "Pequeña", "Grande"]}));
{ const mc = macros; macros = (p, por = 1) => { const m = mc(p, por); if (m || !p?.uid) return m; const r = porId(col("recetas"), p.uid); if (!r) return null; const mo = (p.cuando || [])[0] || "a", e = estimarComida(r.n + " " + (r.ing || ""), mo, r.porcion || "Normal"); return {kcal: e.kcal * por, p: e.p * por, c: e.c * por, g: e.g * por, est: true}; }; }

window.__hub = {get ui() { return ui; }, repintar: () => pintar()};
/* =========================================================
   v22: REVISIÓN SEMANAL MÁS COMPLETA + RECORDATORIOS
   ========================================================= */
// --- más datos en la revisión ---
{ const r0 = revision; revision = (tipo, off = 0) => { const r = r0(tipo, off); try {
  const [a, b] = rangoRev(tipo, off), finR = b < hoy() ? b : hoy(), dias = difDias(a, finR) + 1;
  // gastos: en qué se fue y comparación con el periodo anterior
  const [pa, pb] = rangoRev(tipo, off - 1), gas = l => l.filter(x => x.tipo === "gasto" && x.cat !== "Ahorro"), mv = gas(db.movs.filter(x => enR(x.d, a, b))), ant = gas(db.movs.filter(x => enR(x.d, pa, pb)));
  const tot = mv.reduce((s, x) => s + mBase(x), 0), totA = ant.reduce((s, x) => s + mBase(x), 0), por = {}; mv.forEach(x => por[x.cat] = (por[x.cat] || 0) + mBase(x));
  const top = Object.entries(por).sort((x, y) => y[1] - x[1])[0];
  if (top) r.bien.push(`🧾 Tu mayor gasto fue en ${top[0].toLowerCase()}: ${dinero(top[1])}${totA ? `. En total gastaste ${Math.abs(Math.round((tot - totA) / totA * 100))} % ${tot > totA ? "más" : "menos"} que ${tipo === "semana" ? "la semana" : tipo === "mes" ? "el mes" : "el año"} anterior` : ""}.`);
  // gimnasio
  const ent = col("entrenos").filter(e => enR(e.fecha, a, b)), min = ent.reduce((s, e) => s + (+e.min || 0), 0);
  if (ent.length) { r.bien.push(`💪 Entrenaste ${ent.length} ${ent.length === 1 ? "vez" : "veces"} (${min} minutos).`); r.cifras.push([ent.length, "entrenos"]); }
  else if (db.gym) r.falta.push("💪 No registraste entrenos en este periodo.");
  // comidas
  const reg = (db.comidas?.reg || []).filter(x => enR(x.d, a, b));
  if (reg.length) { const dReg = new Set(reg.map(x => x.d)), kc = Math.round(reg.reduce((s, x) => s + (+x.kcal || 0), 0) / dReg.size), pr = Math.round(reg.reduce((s, x) => s + (+x.p || 0), 0) / dReg.size), M = db.comidas?.metas, fuera = reg.filter(x => x.tipo === "fuera").length;
    r.bien.push(`🍽 Registraste tus comidas ${dReg.size} de ${dias} días: promedio de ${kc} kcal y ${pr} g de proteína al día${M?.kcal ? ` (tu meta: ${M.kcal} kcal y ${M.p} g)` : ""}.`);
    if (fuera) (fuera > dias / 2 ? r.falta : r.bien).push(`🍔 Comiste fuera ${fuera} ${fuera === 1 ? "vez" : "veces"}.`);
    if (M?.p && pr < M.p * .8) r.act.push(`🥚 Te faltó proteína: llevas ${pr} g de ${M.p} g en promedio. Mira las recetas con «Alta proteína».`); }
  // idiomas y ajedrez
  const I = db.idiomas; if (I) { let s = 0; for (const d in I.dias) if (enR(d, a, b)) s += I.dias[d].seg || 0; const m = Math.round(s / 60); if (m) { r.bien.push(`🗣 Practicaste idiomas ${m} minutos.`); r.cifras.push([m, "min de idiomas"]); } else r.falta.push("🗣 No practicaste idiomas."); }
  const A = db.ajedrez; if (A) { let ej = 0, pj = 0; for (const d in A.dias) if (enR(d, a, b)) { ej += A.dias[d].ej || 0; pj += A.dias[d].pj || 0; } if (ej || pj) r.bien.push(`♟ Hiciste ${ej} ejercicios de ajedrez${pj ? ` y jugaste ${pj} ${pj === 1 ? "partida" : "partidas"}` : ""}.`); }
  // lecturas en curso
  const leyendo = col("libros").filter(l => l.estado === "Leyendo"); if (leyendo.length && !r.bien.some(x => x.startsWith("📚"))) r.falta.push(`📚 Sigues leyendo ${leyendo.map(l => `«${esc(l.titulo)}»`).join(", ")}.`);
  } catch (err) { console.warn(err); } return r; }; }
// --- planear la semana siguiente ---
const planSem = () => db.planSem ||= {};
const lunesSig = () => masDias(lunes(hoy()), 7);
function bloquePlan() { const k = new Date().getDay() === 0 || new Date().getDay() >= 5 ? lunesSig() : lunes(hoy()), P = planSem()[k] || {}, pr = P.pr || ["", "", ""];
  return `<div class="rev-bloque plan"><h3>🗓 Planea tu semana del ${fCorta(k)}</h3><form class="f fg plan-f" data-form="rev-plan" data-k="${k}">
    ${[0, 1, 2].map(i => `<label class="campo full">Prioridad ${i + 1}<input name="p${i}" value="${esc(pr[i] || "")}" placeholder="${["Lo más importante que quiero lograr", "Algo que me acerque a mis metas 2027", "Algo para mí (descanso, salud, alegría)"][i]}"></label>`).join("")}
    <label class="campo full">¿Qué harás distinto esta semana?<input name="dist" value="${esc(P.dist || "")}" placeholder="Ej: dormir antes de las 11, no comer fuera entre semana…"></label>
    <label class="campo full">Algo que te ilusiona<input name="ilu" value="${esc(P.ilu || "")}" placeholder="Ej: la llamada con la marca, el viaje…"></label>
    <div class="fila-btn full"><button class="btn am">Guardar mi plan</button></div></form><p class="sub">Tus 3 prioridades pasan a «Prioridades de la semana» en Inicio.</p></div>`; }
{ const h0 = revisionHTML; revisionHTML = (tipo, off) => { const h = h0(tipo, off); return tipo === "semana" && off >= -1 ? h.replace('<p class="rev-frase">', bloquePlan() + '<p class="rev-frase">') : h; }; }
Object.assign(FORM, {"rev-plan": (d, f) => { const k = f.dataset.k, pr = [d.p0, d.p1, d.p2].map(x => (x || "").trim()).filter(Boolean);
  planSem()[k] = {pr, dist: (d.dist || "").trim(), ilu: (d.ilu || "").trim(), creado: hoy()};
  if (pr.length) { db.prioridades = db.prioridades.filter(x => !x.plan || x.hecha); pr.forEach(t => { if (!db.prioridades.some(x => x.t === t && !x.hecha)) db.prioridades.push({id: uid(), t, hecha: false, plan: k}); }); }
  aviso("Plan de la semana guardado 💛"); fiesta(40); if (pantalla?.modo === "rev") { pantalla.forzar = true; setTimeout(pintarPantalla, 0); } }});
// al empezar la semana, las prioridades hechas de la anterior se limpian
{ const k = "hub:prio-sem", l = lunes(hoy()); if (localStorage.getItem(k) !== l) { if (localStorage.getItem(k)) db.prioridades = db.prioridades.filter(x => !x.hecha); localStorage.setItem(k, l); } }
// --- Recordatorios ---
const RC = () => db.recordar ||= {tareas: true, habitos: true, citas: true, horaH: "20:00", horaT: "08:00", revision: true};
const medsActivos = () => col("medicamentos").filter(m => m.activo && (!m.hasta || m.hasta >= hoy()) && (!m.desde || m.desde <= hoy()));
const horasMed = m => String(m.horarios || "").split(/[,;\s]+/).map(x => x.trim()).filter(x => /^\d{1,2}:\d{2}$/.test(x)).map(x => x.padStart(5, "0"));
const difHM = (a, b) => (+a.slice(0, 2) * 60 + +a.slice(3)) - (+b.slice(0, 2) * 60 + +b.slice(3));
function avisosHoy() { const R = RC(), av = [], d = hoy(), ahora = new Date(), hm = ahora.toTimeString().slice(0, 5);
  if (R.tareas && hm >= (R.horaT || "08:00")) { const t = tareasTodas().filter(x => !x.hecha && x.d === d), ph = (db.porHacer || []).filter(x => x.d === d && !x.hecha), ev = db.eventos.filter(e => e.d === d);
    if (t.length + ph.length + ev.length) av.push(["📋", `Hoy tienes ${[ev.length && `${ev.length} ${ev.length === 1 ? "evento" : "eventos"}`, t.length && `${t.length} ${t.length === 1 ? "tarea" : "tareas"} de tus secciones`, ph.length && `${ph.length} en «Quiero hacer hoy»`].filter(Boolean).join(", ")}.`, "tareas-" + d]);
    const atras = tareasTodas().filter(x => !x.hecha && x.d && x.d < d && x.c !== "citas"); if (atras.length) av.push(["⏰", `Tienes ${atras.length} ${atras.length === 1 ? "tarea atrasada" : "tareas atrasadas"}.`, "atras-" + d]); }
  if (R.citas) { col("citas").filter(c => c.fecha === masDias(d, 1) || c.fecha === d).forEach(c => av.push(["🩺", `${c.fecha === d ? "Hoy" : "Mañana"}${c.hora ? " a las " + c.hora : ""}: ${c.especialidad}${c.lugar ? " en " + c.lugar : ""}.`, "cita-" + c.id + c.fecha]));
    medsActivos().forEach(m => horasMed(m).forEach(h => { if (hm >= h && difHM(hm, h) < 180) av.push(["💊", `Hora de ${m.nombre}${m.dosis ? " · " + m.dosis : ""} (${h})`, "med-" + m.id + d + h]); })); }
  if (R.habitos && hm >= (R.horaH || "20:00")) { const f = db.habitos.filter(h => !h.dias[d]); if (f.length) av.push(["✔", `Te faltan ${f.length} ${f.length === 1 ? "hábito" : "hábitos"} hoy: ${f.slice(0, 3).map(h => h.t).join(", ")}.`, "hab-" + d]); }
  if (R.revision && new Date().getDay() === 0 && hm >= "17:00") av.push(["📊", "Es domingo: mira tu revisión de la semana y planea la siguiente.", "rev-" + d]);
  return av; }
function notificarTodo() { try { if (!("Notification" in window) || Notification.permission !== "granted") return; const K = "hub:avisos:" + hoy(), ya = JSON.parse(localStorage.getItem(K) || "[]");
  avisosHoy().forEach(([i, t, id]) => { if (ya.includes(id)) return; ya.push(id); navigator.serviceWorker?.ready.then(r => r.showNotification("Hub de Vida", {body: `${i} ${t}`, icon: "icons/icon-192.png", tag: id})).catch(() => { try { new Notification("Hub de Vida", {body: `${i} ${t}`}); } catch {} }); });
  localStorage.setItem(K, JSON.stringify(ya)); } catch {} }
setTimeout(notificarTodo, 3000); setInterval(() => { if (!document.hidden) notificarTodo(); }, 5 * 60 * 1000); document.addEventListener("visibilitychange", () => { if (!document.hidden) notificarTodo(); });
function icsTodo() { const R = RC(), f = d => d.replace(/-/g, ""), st = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z", esI = s => String(s || "").replace(/[\\;,]/g, m => "\\" + m).replace(/\n/g, "\\n");
  const L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Hub de Vida//Recordatorios//ES", "CALSCALE:GREGORIAN", "X-WR-CALNAME:Hub de Vida"], al = (t, trig) => ["BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esI(t)}`, `TRIGGER:${trig}`, "END:VALARM"];
  const ev = (uid_, d, h, t, trig, dur = "PT30M") => L.push("BEGIN:VEVENT", `UID:${uid_}@hubdevida`, `DTSTAMP:${st}`, ...(h ? [`DTSTART:${f(d)}T${h.replace(":", "")}00`, `DURATION:${dur}`] : [`DTSTART;VALUE=DATE:${f(d)}`, `DTEND;VALUE=DATE:${f(masDias(d, 1))}`]), `SUMMARY:${esI(t)}`, ...al(t, trig), "END:VEVENT");
  const hT = R.horaT || "08:00", trigDia = `PT${hT.split(":")[0]}H${hT.split(":")[1]}M`;
  if (R.tareas) { tareasTodas().filter(x => !x.hecha && x.d && x.d >= hoy() && x.c !== "citas").forEach(x => ev(`${x.c}-${x.id}`, x.d, x.h, `${x.ic} ${x.t}`, x.h ? "-PT30M" : trigDia));
    db.eventos.filter(e => e.d >= hoy()).forEach(e => ev("ev-" + e.id, e.d, e.h, `📅 ${e.t}`, e.h ? "-PT15M" : trigDia)); }
  if (R.citas) col("citas").filter(c => c.fecha && c.fecha >= hoy()).forEach(c => L.push("BEGIN:VEVENT", `UID:cita2-${c.id}@hubdevida`, `DTSTAMP:${st}`, ...(c.hora ? [`DTSTART:${f(c.fecha)}T${c.hora.replace(":", "")}00`, "DURATION:PT1H"] : [`DTSTART;VALUE=DATE:${f(c.fecha)}`]), `SUMMARY:${esI("🩺 " + c.especialidad)}`, `LOCATION:${esI(c.lugar)}`, ...al("Mañana: " + c.especialidad, "-P1D"), ...al("Cita: " + c.especialidad, c.hora ? "-PT1H" : "PT8H"), "END:VEVENT"));
  if (R.habitos && db.habitos.length) { const [h, m] = (R.horaH || "20:00").split(":"); L.push("BEGIN:VEVENT", "UID:habitos-diario@hubdevida", `DTSTAMP:${st}`, `DTSTART:${f(hoy())}T${h}${m}00`, "DURATION:PT5M", "RRULE:FREQ=DAILY", `SUMMARY:${esI("✔ Marca tus hábitos: " + db.habitos.map(x => x.t).slice(0, 4).join(", "))}`, ...al("Revisa tus hábitos de hoy en Hub de Vida", "PT0M"), "END:VEVENT"); }
  if (R.citas) medsActivos().forEach(m => horasMed(m).forEach(h => L.push("BEGIN:VEVENT", `UID:med-${m.id}-${h.replace(":", "")}@hubdevida`, `DTSTAMP:${st}`, `DTSTART:${f(hoy())}T${h.replace(":", "")}00`, "DURATION:PT5M", `RRULE:FREQ=DAILY${m.hasta ? ";UNTIL=" + f(m.hasta) + "T235959" : ""}`, `SUMMARY:${esI("💊 " + m.nombre + (m.dosis ? " · " + m.dosis : ""))}`, ...al("Hora de " + m.nombre, "PT0M"), "END:VEVENT")));
  if (db.idiomas) L.push("BEGIN:VEVENT", "UID:idiomas-diario@hubdevida", `DTSTAMP:${st}`, `DTSTART:${f(hoy())}T190000`, "DURATION:PT10M", "RRULE:FREQ=DAILY", "SUMMARY:🗣 10 minutos de idiomas", ...al("Tus 10 minutos de idiomas", "PT0M"), "END:VEVENT");
  if (R.revision) { const dom = masDias(lunes(hoy()), 6); L.push("BEGIN:VEVENT", "UID:revision-semanal@hubdevida", `DTSTAMP:${st}`, `DTSTART:${f(dom)}T180000`, "DURATION:PT20M", "RRULE:FREQ=WEEKLY;BYDAY=SU", "SUMMARY:📊 Revisión semanal y plan de la semana", ...al("Abre Hub de Vida: revisa tu semana y planea la siguiente", "PT0M"), "END:VEVENT"); }
  L.push("END:VCALENDAR"); descargar("hub-de-vida-recordatorios.ics", L.join("\r\n"), "text/calendar"); localStorage.setItem("hub:ics", hoy()); aviso("Abre el archivo y toca «Añadir todo» en tu calendario"); }
function tarjetaRecordar() { const R = RC(), perm = "Notification" in window ? Notification.permission : "no", ics = localStorage.getItem("hub:ics");
  return `<section class="t s12 recordar"><h2>🔔 Recordatorios</h2>
    <div class="rec-g"><div><h3>1. Avisos de la app</h3><p class="sub">Te avisa de tus tareas de hoy, hábitos pendientes, citas y medicamentos cada vez que abres o usas la app.</p>${perm === "granted" ? `<p class="chip am">✓ Activados</p> <button class="btn cl mini" data-act="rec-prueba">Probar aviso</button>` : perm === "denied" ? `<p class="sub">Los bloqueaste. Actívalos en Ajustes del iPhone › Notificaciones › Hub de Vida.</p>` : perm === "no" ? `<p class="sub">Este navegador no permite avisos. En iPhone, usa la app instalada en la pantalla de inicio.</p>` : `<button class="btn am" data-act="rec-permiso">Activar avisos</button>`}</div>
    <div><h3>2. Alarmas en tu calendario</h3><p class="sub">Suenan aunque la app esté cerrada: tareas y citas con fecha, recordatorio diario de hábitos, 10 minutos de idiomas y la revisión del domingo. Vuelve a añadirlo cuando tengas tareas nuevas.</p><button class="btn ro" data-act="rec-ics">📅 Añadir a mi calendario</button>${ics ? `<p class="sub">Última vez: ${fCorta(ics)}</p>` : ""}</div></div>
    <form class="f fg" data-form="rec-conf" style="margin-top:12px">${[["tareas", "Tareas y eventos del día"], ["habitos", "Hábitos pendientes"], ["citas", "Citas y medicamentos"], ["revision", "Revisión del domingo"]].map(([k, t]) => `<label class="check"><input type="checkbox" name="${k}" ${R[k] ? "checked" : ""}> ${t}</label>`).join("")}
      <label class="campo">Aviso de tareas a las<input type="time" name="horaT" value="${R.horaT || "08:00"}"></label><label class="campo">Aviso de hábitos a las<input type="time" name="horaH" value="${R.horaH || "20:00"}"></label><div class="fila-btn full"><button class="btn mini">Guardar</button></div></form></section>`; }
{ const va = VISTAS.ajustes; VISTAS.ajustes = (...a) => tarjetaRecordar() + va(...a); }
Object.assign(ACT, {
  "rec-permiso": () => { Notification.requestPermission().then(p => { if (p === "granted") { aviso("Avisos activados 🔔"); localStorage.removeItem("hub:avisos:" + hoy()); notificarTodo(); } pintar(); }); return false; },
  "rec-prueba": () => { navigator.serviceWorker?.ready.then(r => r.showNotification("Hub de Vida", {body: "🔔 Así te llegarán los avisos", icon: "icons/icon-192.png"})); return false; },
  "rec-ics": () => { icsTodo(); return false; }
});
Object.assign(FORM, {"rec-conf": (d, f) => { const R = RC(), fd = new FormData(f); ["tareas", "habitos", "citas", "revision"].forEach(k => R[k] = fd.has(k)); R.horaT = d.horaT || "08:00"; R.horaH = d.horaH || "20:00"; aviso("Recordatorios guardados"); }});

/* =========================================================
   OPORTUNIDADES: calendario de convocatorias y eventos 2027,
   con paletas de color que se pueden cambiar
   ========================================================= */
const OP_CATS = {ieee: "IEEE y robótica 🤖", mkt: "Marketing y creatividad 📣", esp: "Espacio 🚀", beca: "Becas y respuestas 🎓", upaep: "Intercambio UPAEP 🇲🇽", ing: "Ingeniería y hackathons 💡"};
const OP_PALETAS = {
  hub: {n: "Hub de Vida", c: {ieee: "#14213D", mkt: "#FF8FB8", esp: "#7B1E3A", beca: "#FFE98A", upaep: "#C8B6FF", ing: "#9ED8C3"}},
  atardecer: {n: "Atardecer", c: {ieee: "#E8590C", mkt: "#FF6B6B", esp: "#845EF7", beca: "#FFD43B", upaep: "#F783AC", ing: "#3BC9DB"}},
  oceano: {n: "Océano", c: {ieee: "#0B7285", mkt: "#74C0FC", esp: "#1864AB", beca: "#63E6BE", upaep: "#15AABF", ing: "#3B5BDB"}},
  pastel: {n: "Pastel", c: {ieee: "#C9D7FF", mkt: "#FFC6D9", esp: "#E3CCFF", beca: "#FFE5A5", upaep: "#C5F0D6", ing: "#BDEBF2"}},
  jardin: {n: "Jardín", c: {ieee: "#2F9E44", mkt: "#F06595", esp: "#A9746E", beca: "#FAB005", upaep: "#8CE99A", ing: "#FD7E14"}},
  galaxia: {n: "Galaxia", c: {ieee: "#3B1C6E", mkt: "#E64980", esp: "#7048E8", beca: "#FCC419", upaep: "#22B8CF", ing: "#20C997"}}
};
const OP_SEMILLA = [
  {id: "op-ias-digest", t: "IEEE IAS Annual Meeting: cierre de resúmenes (solo si vas a presentar)", cat: "ieee", d: "2026-12-21"},
  {id: "op-icra-reg", t: "ICRA 2027: abre el registro", cat: "ieee", d: "", cuando: "Inicios de febrero de 2027"},
  {id: "op-icra", t: "ICRA 2027 · Seúl", cat: "ieee", d: "2027-05-24", f: "2027-05-28"},
  {id: "op-amtgp", t: "Beca de viaje AMTGP (IAS Annual Meeting)", cat: "ieee", d: "", cuando: "Aún sin fecha. En 2026 cerró el 8 de mayo", nota: "Pide ser miembro estudiante de IAS y tener voluntariado"},
  {id: "op-ias", t: "IEEE IAS Annual Meeting 2027 · Roma", cat: "ieee", d: "2027-06-27", f: "2027-07-01"},
  {id: "op-wie", t: "IEEE WIE Big Idea Pitch 2027", cat: "ieee", d: "", cuando: "Aún sin fecha. En 2026 abrió el 1 de junio y cerró el 15 de julio"},
  {id: "op-idea", t: "Respuesta de la beca IDEA de IEEE RAS", cat: "beca", d: "", cuando: "Finales de enero o febrero de 2027"},
  {id: "op-dad-abre", t: "D&AD New Blood: abre la inscripción", cat: "mkt", d: "", cuando: "Finales de enero de 2027"},
  {id: "op-dad", t: "D&AD New Blood: fecha límite", cat: "mkt", d: "2027-03-11", nota: "Cierra a las 12:00 m. hora de Colombia"},
  {id: "op-dad-res", t: "D&AD New Blood: resultados", cat: "mkt", d: "", cuando: "Mediados de mayo de 2027"},
  {id: "op-dad-gala", t: "D&AD New Blood: ceremonia de premios", cat: "mkt", d: "2027-06-29"},
  {id: "op-cannes", t: "Cannes Lions 2027", cat: "mkt", d: "2027-06-21", f: "2027-06-25"},
  {id: "op-future", t: "Future Lions 2027", cat: "mkt", d: "", cuando: "Aún sin fecha. En 2025 fue del 17 de marzo al 13 de abril"},
  {id: "op-brandstorm", t: "L'Oréal Brandstorm 2027", cat: "mkt", d: "", cuando: "Ya abrió el 3 de diciembre; los plazos salen según tu país al inscribirte"},
  {id: "op-pg", t: "P&G CEO Challenge 2027", cat: "mkt", d: "", cuando: "Aún sin fecha oficial. Antes el registro en Colombia cerraba a fin de diciembre"},
  {id: "op-sgc", t: "Space Generation Congress 2027", cat: "esp", d: "", cuando: "Aún sin fecha. Suele ser justo antes del IAC"},
  {id: "op-sgc-beca", t: "Becas para el SGC 2027", cat: "esp", d: "", cuando: "Aún sin fecha. En 2026 cerraron entre mayo y junio"},
  {id: "op-iac", t: "IAC 2027 · Poznań, Polonia", cat: "esp", d: "2027-09-27", f: "2027-10-01"},
  {id: "op-upaep-insc", t: "UPAEP: inscripción de materias", cat: "upaep", d: "2027-01-06", nota: "Ese día, no antes"},
  {id: "op-upaep-ind", t: "UPAEP: inducción (por confirmar)", cat: "upaep", d: "2027-01-12", f: "2027-01-13", nota: "Fecha por confirmar con UPAEP"},
  {id: "op-upaep-ini", t: "UPAEP: inicio de clases Primavera 2027", cat: "upaep", d: "2027-01-18"},
  {id: "op-upaep-ss", t: "UPAEP: vacaciones de Semana Santa", cat: "upaep", d: "2027-03-22", f: "2027-03-27"},
  {id: "op-upaep-fin", t: "UPAEP: fin del semestre", cat: "upaep", d: "2027-05-15"},
  {id: "op-esl", t: "Beca IAF Emerging Space Leaders (IAC 2027): cierre", cat: "esp", d: "2027-01-31", nota: "Cubre vuelos, hotel, registro al IAC y al SGC. Pide presentar un trabajo o postularte al panel Next Generation. Cierra 5:59 p. m. hora de Colombia"},
  {id: "op-esl-res", t: "Beca Emerging Space Leaders: resultados", cat: "beca", d: "", cuando: "Mayo de 2027"},
  {id: "op-iac-vol", t: "IAC 2027: abre la postulación de voluntarios", cat: "esp", d: "2027-02-15"},
  {id: "op-iac-abs", t: "IAC 2027: cierre de resúmenes (400 palabras)", cat: "esp", d: "2027-02-28", nota: "Se puede presentar como presentación interactiva, tipo póster. Cierra 5:59 p. m. hora de Colombia"},
  {id: "op-yo-std", t: "Young Ones 2027: fecha estándar (55 USD)", cat: "mkt", d: "2027-03-12"},
  {id: "op-yo", t: "Young Ones 2027: fecha final (65 USD)", cat: "mkt", d: "2027-03-19", nota: "Pide menos de 2 años de experiencia profesional en publicidad o marketing"},
  {id: "op-rha", t: "Cannes Lions: Roger Hatchuel Student Academy 2027", cat: "mkt", d: "", cuando: "Aún sin fecha", nota: "Para estudiantes de último año de 18 a 25 años; te postula el representante de Cannes Lions en Colombia"},
  {id: "op-laccei", t: "LACCEI 2027: concurso de pósters de estudiantes", cat: "ing", d: "", cuando: "Aún sin fecha. En 2026 se enviaba hasta el 2 de marzo y se presentaba en julio"},
  {id: "op-iros", t: "IROS 2027 · Florencia, Italia", cat: "ieee", d: "2027-09-27", f: "2027-10-01", nota: "Misma semana que el IAC. La beca IDEA sirve para ICRA o IROS"},
  {id: "op-spaceapps", t: "NASA Space Apps Challenge 2027", cat: "ing", d: "", cuando: "Aún sin fecha. En 2026 fue el 14 y 15 de noviembre"}
];
let opAbierta = null, ecOp = null;
function sembrarOp() {
  if (!Array.isArray(db.oportunidades)) db.oportunidades = [];
  if ((+db.opSeed || 0) >= 2) return;
  OP_SEMILLA.forEach(s => { if (!porId(db.oportunidades, s.id)) db.oportunidades.push({hecha: false, nota: "", cuando: "", f: "", ...s}); });
  db.opSeed = 2; guardar();
}
const opsVivas = () => (sembrarOp(), db.oportunidades.filter(o => !o.oculta));
const paletaOp = () => OP_PALETAS[db.ajustes?.paletaOp] || OP_PALETAS.hub;
const colorOp = cat => paletaOp().c[cat] || paletaOp().c.ieee;
const tintaOp = hex => { const n = parseInt(hex.slice(1), 16), r = n >> 16 & 255, g = n >> 8 & 255, b = n & 255; return (0.299 * r + 0.587 * g + 0.114 * b) > 150 ? "#14213D" : "#FFFEF7"; };
const chipOp = (txt, cat) => `<span class="chip op-chip" style="background:${colorOp(cat)};color:${tintaOp(colorOp(cat))}">${txt}</span>`;
const rangoOp = o => o.f && o.f !== o.d ? `${fCorta(o.d)} – ${fCorta(o.f)}` : fCorta(o.d);
function aEcOp(o) {
  const fin = fecha(o.f && o.f > o.d ? o.f : o.d); fin.setDate(fin.getDate() + 1);
  const bg = colorOp(o.cat);
  return {id: `o|${o.id}`, title: `${o.hecha ? "✓ " : "★ "}${o.t}`, start: fecha(o.d), end: fin, allDay: true, backgroundColor: bg, textColor: tintaOp(bg)};
}
const eventosOp = (cat = "todas") => opsVivas().filter(o => o.d && (cat === "todas" || o.cat === cat)).map(aEcOp);

function vOportunidades() {
  const cat = ui.opCat || "todas", todas = opsVivas(), filtra = o => cat === "todas" || o.cat === cat;
  const con = todas.filter(o => o.d && filtra(o)).sort((a, b) => a.d.localeCompare(b.d));
  const prox = con.filter(o => (o.f || o.d) >= hoy() && !o.hecha), pasadas = con.filter(o => (o.f || o.d) < hoy() || o.hecha);
  const pend = todas.filter(o => !o.d && filtra(o));
  const sig = todas.filter(o => o.d && o.d >= hoy() && !o.hecha).sort((a, b) => a.d.localeCompare(b.d))[0];
  const faltan = sig ? difDias(hoy(), sig.d) : 0;
  const pal = db.ajustes?.paletaOp in OP_PALETAS ? db.ajustes.paletaOp : "hub";
  const item = o => `<li class="${o.hecha ? "hecha" : ""}">${check("op-check", o.id, o.hecha)}${o.d ? chipOp(rangoOp(o), o.cat) : chipOp("Por confirmar", o.cat)}<span class="txt">${esc(o.t)}${o.cuando ? `<br><span class="sub">${esc(o.cuando)}</span>` : ""}${o.nota ? `<br><span class="sub">${esc(o.nota)}</span>` : ""}</span>${o.d && !o.hecha && o.d >= hoy() ? `<span class="der op-dias">${difDias(hoy(), o.d) === 0 ? "¡hoy!" : `en ${difDias(hoy(), o.d)} d`}</span>` : ""}<button class="x" data-act="op-abrir" data-id="${o.id}" aria-label="Editar">✎</button></li>`;
  return `
  <section class="t s12 op-hero" style="--op1:${colorOp("ieee")};--op2:${colorOp("mkt")};--op3:${colorOp("esp")};--op4:${colorOp("beca")};--op5:${colorOp("upaep")}">
    <div class="op-hero-txt">
      <p class="op-kicker">Mis próximas oportunidades ✨</p>
      ${sig ? `<h2>${faltan === 0 ? "¡Hoy!" : `Faltan <span class="op-num">${faltan}</span> ${faltan === 1 ? "día" : "días"}`}</h2><p>para <b>${esc(sig.t)}</b> · ${fLarga(sig.d)}</p>` : `<h2>Todo al día</h2><p>No hay fechas próximas pendientes.</p>`}
    </div>
    <div class="op-paletas" role="group" aria-label="Paleta de colores">
      <p class="op-kicker">Paleta de colores</p>
      <div class="op-pal-grid">${Object.entries(OP_PALETAS).map(([k, p]) => `<button class="op-pal ${k === pal ? "on" : ""}" data-act="op-paleta" data-id="${k}" aria-pressed="${k === pal}"><span class="op-sw">${Object.values(p.c).map(c => `<i style="background:${c}"></i>`).join("")}</span>${p.n}</button>`).join("")}</div>
    </div>
  </section>
  <section class="t s12"><div class="chips op-filtros">
    <button class="chip ${cat === "todas" ? "ma" : ""}" data-act="op-cat" data-id="todas">Todas</button>
    ${Object.entries(OP_CATS).map(([k, n]) => `<button class="chip op-chip ${cat === k ? "on" : ""}" data-act="op-cat" data-id="${k}" style="background:${colorOp(k)};color:${tintaOp(colorOp(k))}">${n}</button>`).join("")}
  </div></section>
  <section class="t s8 cal-t"><div id="ec-op"></div></section>
  <section class="t am"><h2>Próximas fechas</h2>
    <ul class="lista op-lista">${prox.map(item).join("") || `<li class="vacio">No hay fechas próximas en esta categoría</li>`}</ul>
    ${pasadas.length ? `<details class="op-pasadas"><summary>Hechas o pasadas (${pasadas.length})</summary><ul class="lista op-lista">${pasadas.map(item).join("")}</ul></details>` : ""}
  </section>
  <section class="t s6 cr"><h2>Por confirmar</h2>
    <ul class="lista op-lista">${pend.map(item).join("") || `<li class="vacio">Nada pendiente de fecha</li>`}</ul>
    <p class="sub op-pie">Estas aún no tienen fecha oficial. Cuando salga, toca ✎ y ponla.</p>
  </section>
  <section class="t s6"><h2>Añadir oportunidad</h2>
    <form class="f" data-form="op-nueva">
      <input name="t" placeholder="Nombre de la convocatoria o evento" required autocomplete="off">
      <select name="cat" aria-label="Categoría">${Object.entries(OP_CATS).map(([k, n]) => `<option value="${k}" ${k === cat ? "selected" : ""}>${n}</option>`).join("")}</select>
      <label class="campo">Fecha<input name="d" type="date"></label>
      <label class="campo">Hasta (opcional)<input name="f" type="date"></label>
      <input name="cuando" placeholder="Si aún no hay fecha: ¿cuándo más o menos?">
      <input name="nota" placeholder="Nota (opcional)">
      <button class="btn">Añadir</button>
    </form>
  </section>`;
}
function modalOp(o) {
  return `<h2><span>Editar oportunidad</span><button class="x" data-act="cerrar" aria-label="Cerrar">✕</button></h2>
  <form class="f" data-form="op-editar" data-id="${o.id}">
    <label class="campo" style="flex-basis:100%">Nombre<input name="t" value="${esc(o.t)}" required></label>
    <label class="campo">Categoría<select name="cat">${Object.entries(OP_CATS).map(([k, n]) => `<option value="${k}" ${k === o.cat ? "selected" : ""}>${n}</option>`).join("")}</select></label>
    <label class="campo">Fecha<input type="date" name="d" value="${o.d || ""}"></label>
    <label class="campo">Hasta<input type="date" name="f" value="${o.f || ""}"></label>
    <label class="campo" style="flex-basis:100%">Si no hay fecha: ¿cuándo?<input name="cuando" value="${esc(o.cuando || "")}"></label>
    <label class="campo" style="flex-basis:100%">Nota<input name="nota" value="${esc(o.nota || "")}"></label>
    <div class="fila-btn" style="flex-basis:100%;justify-content:space-between"><button type="button" class="btn peligro mini" data-act="op-borrar" data-id="${o.id}">Quitar</button><button class="btn am">Guardar</button></div>
  </form>`;
}
const abrirOp = id => { const o = porId(db.oportunidades || [], id); if (!o) return; opAbierta = id; $mc.innerHTML = modalOp(o); $modal.hidden = false; $modal.querySelector(".hoja").scrollTop = 0; };

Object.assign(VISTAS, {oportunidades: vOportunidades});
Object.assign(ACT, {
  "op-paleta": el => { db.ajustes.paletaOp = el.dataset.id; aviso(`Paleta ${OP_PALETAS[el.dataset.id].n} ✨`); },
  "op-cat": el => { ui.opCat = el.dataset.id; },
  "op-check": el => { const o = porId(db.oportunidades, el.dataset.id); o.hecha = !o.hecha; if (o.hecha) fiesta(40); },
  "op-abrir": el => { abrirOp(el.dataset.id); return false; },
  "op-borrar": el => doble(el, "¿Seguro? Toca otra vez", () => { const o = porId(db.oportunidades, el.dataset.id); if (o) o.oculta = true; opAbierta = null; $modal.hidden = true; guardar(); pintar(); })
});
Object.assign(FORM, {
  "op-nueva": d => { db.oportunidades.push({id: "op-" + uid(), t: d.t.trim(), cat: d.cat, d: d.d || "", f: d.f && d.d && d.f > d.d ? d.f : "", cuando: d.d ? "" : d.cuando.trim(), nota: d.nota.trim(), hecha: false}); if (d.d) ui.opEcFecha = d.d; aviso("Oportunidad añadida"); },
  "op-editar": (d, f) => { const o = porId(db.oportunidades, f.dataset.id); if (!o) return; Object.assign(o, {t: d.t.trim(), cat: d.cat, d: d.d || "", f: d.f && d.d && d.f > d.d ? d.f : "", cuando: d.cuando.trim(), nota: d.nota.trim()}); opAbierta = null; $modal.hidden = true; aviso("Guardado"); }
});
MONTAR.oportunidades = () => {
  const el = document.getElementById("ec-op"); if (!el || !window.EventCalendar) return;
  const movil = innerWidth < 600, prox = opsVivas().filter(o => o.d && o.d >= hoy()).sort((a, b) => a.d.localeCompare(b.d))[0];
  ecOp = EventCalendar.create(el, {
    view: ui.opEcVista || (movil ? "listYear" : "dayGridMonth"), date: fecha(ui.opEcFecha || (prox ? prox.d : hoy())),
    locale: "es", firstDay: 1, dayMaxEvents: true, height: movil ? "auto" : "600px",
    eventStartEditable: true, eventDurationEditable: false,
    headerToolbar: {start: "prev,next today", center: "title", end: "dayGridMonth,listYear"},
    buttonText: t => ({...t, today: "Hoy", dayGridMonth: "Mes", listYear: "Año"}),
    noEventsContent: "Sin fechas", allDayContent: "Todo el día",
    events: eventosOp(ui.opCat || "todas"),
    eventClick: info => abrirOp(info.event.id.split("|")[1]),
    eventDrop: info => moverOp(info.event)
  });
};
function moverOp(ev) {
  const o = porId(db.oportunidades || [], ev.id.split("|")[1]); if (!o) return;
  const nd = iso(ev.start); if (o.f) o.f = masDias(o.f, difDias(o.d, nd)); o.d = nd; guardar(); aviso("Fecha cambiada");
}
const _desmontarOp = desmontar;
desmontar = function () {
  if (ecOp) { try { ui.opEcVista = ecOp.getOption("view"); const f = ecOp.getOption("date"); ui.opEcFecha = f instanceof Date ? iso(f) : ui.opEcFecha; EventCalendar.destroy(ecOp); } catch {} ecOp = null; }
  _desmontarOp();
};
/* en la Agenda también salen las oportunidades con fecha */
const _montarAgendaOp = MONTAR.agenda;
MONTAR.agenda = () => {
  _montarAgendaOp();
  if (!ec) return;
  try {
    eventosOp().forEach(e => ec.addEvent(e));
    const click = ec.getOption("eventClick"), drop = ec.getOption("eventDrop");
    ec.setOption("eventClick", info => info.event.id.startsWith("o|") ? abrirOp(info.event.id.split("|")[1]) : click(info));
    ec.setOption("eventDrop", info => info.event.id.startsWith("o|") ? moverOp(info.event) : drop(info));
  } catch (err) { console.warn(err); }
};
/* tarjeta en Inicio con las 3 fechas más cercanas */
const _vInicioOp = VISTAS.inicio;
VISTAS.inicio = () => {
  const p = opsVivas().filter(o => o.d && (o.f || o.d) >= hoy() && !o.hecha).sort((a, b) => a.d.localeCompare(b.d)).slice(0, 3);
  return _vInicioOp() + `<section class="t s6 op-ini"><h2>Oportunidades 🏆 <button class="btn cl mini" data-act="ir" data-id="oportunidades">Calendario</button></h2>
    <ul class="lista">${p.map(o => `<li>${chipOp(rangoOp(o), o.cat)}<span class="txt">${esc(o.t)}</span><span class="der op-dias">${difDias(hoy(), o.d) <= 0 ? "ya" : `en ${difDias(hoy(), o.d)} d`}</span></li>`).join("") || `<li class="vacio">Sin fechas próximas</li>`}</ul></section>`;
};
SECC.push(["oportunidades", "Oportunidades", "🏆"]);
{ const g = GRUPOS.find(([n]) => n === "Crecer"); if (g && !g[1].includes("oportunidades")) g[1].splice(g[1].includes("metas") ? g[1].indexOf("metas") + 1 : 0, 0, "oportunidades"); }

{ const h = decodeURIComponent(location.hash.slice(1)), g = localStorage.getItem("hub:vista"); actual = h in VISTAS ? h : g in VISTAS ? g : "inicio"; }
pintar();
iniciarSync();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
}

/* Datos y sincronización de Alma Studio.
   La app lee y escribe SOLO la parte de Alma dentro de la misma fila del Hub (tabla hub_datos):
   datos.alma y datos.c.{agencia, almatareas, almapagos, almaherr}. Todo lo demás del Hub se devuelve intacto,
   y la fila solo se guarda si nadie más la cambió entre medias («actualizado» igual); si cambió, se vuelve a unir. */
const CLAVE = "alma1", META_K = "alma:sync", COLS = ["agencia", "almatareas", "almapagos", "almaherr"];
const VACIO = () => ({alma: {}, agencia: [], almatareas: [], almapagos: [], almaherr: []});
const leerJ = (k, d = null) => { try { return JSON.parse(localStorage.getItem(k) || "null") ?? d; } catch { return d; } };
const parteDe = datos => { const c = datos?.c || {}, o = {alma: datos?.alma || {}}; COLS.forEach(k => o[k] = c[k] || []); return o; };
const ponerParte = (datos, p) => { const c = {...(datos.c || {})}; COLS.forEach(k => c[k] = p[k]); return {...datos, alma: p.alma, c}; };
const copia = v => JSON.parse(JSON.stringify(v));

let ctx = {moneda: "COP", nombre: "", ...leerJ("alma:ctx", {})};
let db = leerJ(CLAVE), cambios = 0;
if (!db) { // primera vez en este navegador: partir de lo que el Hub ya tenga aquí (solo lectura)
  const h = leerJ("hub2"); db = h ? copia(parteDe(h)) : VACIO(); if (h?.ajustes) ctx = {moneda: h.ajustes.moneda || "COP", nombre: h.ajustes.nombre || ""}; }
db = Object.assign(VACIO(), db);

const guardarLocal = () => { try { localStorage.setItem(CLAVE, JSON.stringify(db)); return true; } catch { aviso("No hay espacio en este dispositivo: quita alguna foto"); return false; } };
const guardar = () => { cambios++; guardarLocal(); ponMeta({sucio: true}); if (sync.user) { clearTimeout(sync.t); sync.t = setTimeout(() => sincronizar(), 900); } };

const sync = {cli: null, user: null, estado: "apagada", msg: "", t: null, ocupado: false};
const metaSync = () => leerJ(META_K, {});
const ponMeta = m => { try { localStorage.setItem(META_K, JSON.stringify({...metaSync(), ...m})); } catch {} };

/* base de la última sincronización + copias de seguridad, en IndexedDB */
const idb = () => new Promise((ok, mal) => { const r = indexedDB.open("alma-base", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error); });
async function kvLeer(k) { try { const b = await idb(); return await new Promise(ok => { const q = b.transaction("kv").objectStore("kv").get(k); q.onsuccess = () => ok(q.result ?? null); q.onerror = () => ok(null); }); } catch { return null; } }
async function kvPoner(k, v) { try { const b = await idb(); await new Promise(ok => { const t = b.transaction("kv", "readwrite"); t.objectStore("kv").put(v, k); t.oncomplete = t.onerror = ok; }); } catch {} }
async function copiaSegura(motivo) { const L = (await kvLeer("seg")) || [], j = JSON.stringify(db); if (L[0]?.json === j) return; L.unshift({t: new Date().toISOString(), motivo, json: j}); await kvPoner("seg", L.slice(0, 12)); }

/* unir en 3 vías. Supabase reordena las claves, así que se compara sin importar el orden */
const orden = v => Array.isArray(v) ? v.map(orden) : v && typeof v === "object" ? Object.fromEntries(Object.keys(v).sort().filter(k => v[k] !== undefined).map(k => [k, orden(v[k])])) : v;
const igual = (a, b) => a === b || JSON.stringify(orden(a)) === JSON.stringify(orden(b));
const esObj = v => v && typeof v === "object" && !Array.isArray(v);
const conId = a => Array.isArray(a) && a.every(x => esObj(x) && "id" in x);
const vacio = v => v == null || v === "" || (Array.isArray(v) && !v.length);
function unir(base, rem, loc) {
  if (loc === undefined) return base !== undefined && igual(rem, base) ? undefined : rem;
  if (rem === undefined) return base !== undefined && igual(loc, base) ? undefined : loc;
  if (base !== undefined && igual(loc, base)) return rem;
  if (base !== undefined && igual(rem, base)) return loc;
  if (conId(rem) && conId(loc)) {
    const M = a => new Map((conId(a) ? a : []).map(x => [x.id, x])), B = M(base), L = M(loc), R = M(rem), out = [];
    for (const x of rem) { const v = unir(B.get(x.id), x, L.get(x.id)); if (v !== undefined) out.push(v); }
    for (const x of loc) if (!R.has(x.id)) { const v = unir(B.get(x.id), undefined, x); if (v !== undefined) out.push(v); }
    return out; }
  if (esObj(rem) && esObj(loc)) { const o = {}, b = esObj(base) ? base : {}; for (const k of new Set([...Object.keys(rem), ...Object.keys(loc)])) { const v = unir(b[k], rem[k], loc[k]); if (v !== undefined) o[k] = v; } return o; }
  return base === undefined && !vacio(rem) ? rem : loc; // sin historia, manda lo que ya estaba guardado en la cuenta
}

async function iniciarSync() {
  const g = {...(window.HUB_CONFIG || {})}, c = leerJ("hub:conf", {}), url = c.url || g.supabaseUrl, key = c.key || g.supabaseKey;
  if (!url || !key) { sync.estado = "sin-config"; return; }
  try {
    if (!window.supabase) await new Promise((ok, mal) => { const s = document.createElement("script"); s.src = "../lib/supabase.js"; s.onload = ok; s.onerror = mal; document.head.append(s); });
    sync.cli = supabase.createClient(url, key, {auth: {persistSession: true, autoRefreshToken: true, storageKey: "hub-auth"}});
    const {data} = await sync.cli.auth.getSession(); sync.user = data.session?.user || null; sync.estado = sync.user ? "lista" : "sin-sesion";
    sync.cli.auth.onAuthStateChange((_e, s) => { const antes = sync.user; sync.user = s?.user || null; ENLACE.conectar(sync.cli, sync.user, llegoAviso); if (sync.user && !antes) setTimeout(() => sincronizar(), 0); if (!sync.user) sync.estado = "sin-sesion"; });
    ENLACE.conectar(sync.cli, sync.user, llegoAviso); if (sync.user) await sincronizar(); else repintarSuave();
  } catch (e) { sync.estado = "error"; sync.msg = traducir(e?.message || "Failed to fetch"); repintarSuave(); }
}
const SELECT = "actualizado, moneda:datos->ajustes->>moneda, nombre:datos->ajustes->>nombre, alma:datos->alma, " + COLS.map(k => `${k}:datos->c->${k}`).join(", ");
function tomarCtx(m, n) { ctx = {moneda: m || "COP", nombre: n || ""}; try { localStorage.setItem("alma:ctx", JSON.stringify(ctx)); } catch {} }

async function sincronizar(manual) {
  if (!sync.cli || !sync.user || !navigator.onLine) return;
  if (sync.ocupado) { sync.otra = true; return; }
  sync.ocupado = true; sync.otra = false; const previo = sync.estado;
  try {
    const uid = sync.user.id, T = () => sync.cli.from("hub_datos"); let m = metaSync(), nada = false;
    if (!m.sucio && !manual && m.rev) { // pregunta ligera: ¿cambió algo en la cuenta?
      const {data: v, error} = await T().select("actualizado").eq("user_id", uid).maybeSingle(); if (error) throw error; nada = v?.actualizado === m.rev && !metaSync().sucio; }
    if (!nada) {
      sync.estado = "sincronizando"; pintarSync();
      const {data: f, error} = await T().select(SELECT).eq("user_id", uid).maybeSingle(); if (error) throw error;
      let base = await kvLeer("base"); const prev = await kvLeer("prev"), rem = f && parteDe({alma: f.alma, c: f}); m = metaSync(); let sucio = !!m.sucio; const nuevo = f && f.actualizado !== m.rev;
      if (f) tomarCtx(f.moneda, f.nombre);
      // si justo después de guardar otro dispositivo escribió encima con la versión anterior, volver a poner lo mío
      if (!sucio && base && prev && nuevo && Date.now() - prev.t < 120000 && !igual(prev.parte, base) && igual(rem, prev.parte)) { base = prev.parte; sucio = true; }
      if (!sucio && nuevo) { const v = cambios, cambia = !igual(rem, db); if (cambia) await copiaSegura("antes de traer cambios");
        if (cambios !== v || metaSync().sucio) sucio = true; // se tocó algo mientras tanto: unir en vez de reemplazar
        else { db = copia(rem); guardarLocal(); if (cambia) repintarSuave(); await kvPoner("base", copia(rem)); ponMeta({rev: f.actualizado}); } }
      if (sucio) await subir(uid, T, base);
    }
    ponMeta({ultima: new Date().toISOString()}); sync.estado = "lista"; sync.msg = ""; if (manual === true) aviso("Todo al día ✓");
  } catch (e) { sync.estado = "error"; sync.msg = traducir(e.message || e.code || ""); console.warn(e); if (manual === true) aviso(sync.msg); }
  sync.ocupado = false; if (sync.estado !== previo || manual) pintarSync();
  if (sync.estado === "lista" && (sync.otra || metaSync().sucio)) { clearTimeout(sync.t); sync.t = setTimeout(() => sincronizar(), sync.otra ? 60 : 900); }
}
const llegoAviso = rev => { if (!rev || rev !== metaSync().rev) sincronizar(); };
// dos ventanas de esta app abiertas a la vez: lo que cambia una, lo toma la otra al momento
addEventListener("storage", e => { if (e.key !== CLAVE || !e.newValue) return;
  try { const n = JSON.parse(e.newValue); db = Object.assign(VACIO(), !e.oldValue || JSON.stringify(db) === e.oldValue ? n : unir(JSON.parse(e.oldValue), n, db)); repintarSuave(); } catch (err) { console.warn(err); } });
// en un dispositivo nuevo, los textos y planes iniciales no deben mezclarse con los que ya editaste
function sinIniciales(p) { const A = p.alma || {}; if (igual(A.marca, ALMA_MARCA)) delete A.marca; if (igual(A.planes, ALMA_PLANES)) delete A.planes; if (igual(A.meta, META_INI)) delete A.meta; return p; }
async function subir(uid, T, base) {
  for (let i = 0; i < 5; i++) {
    const {data: f, error} = await T().select("datos, actualizado").eq("user_id", uid).maybeSingle(); if (error) throw error;
    const v = cambios, loc = base ? copia(db) : sinIniciales(copia(db)), datos = f?.datos || {}, rem = parteDe(datos), junto = f ? unir(base ?? undefined, rem, loc) : loc, ahora = new Date().toISOString();
    if (!igual(junto, loc)) await copiaSegura("antes de unir con otro dispositivo");
    let rev;
    if (f && igual(junto, rem)) rev = f.actualizado;
    else {
      const nuevo = {user_id: uid, datos: ponerParte(datos, junto), actualizado: ahora};
      const r = f ? await T().update({datos: nuevo.datos, actualizado: ahora}).eq("user_id", uid).eq("actualizado", f.actualizado).select("actualizado") : await T().insert(nuevo).select("actualizado");
      if (r.error) throw r.error;
      if (!r.data?.length) continue; // alguien guardó entre medias: leer otra vez y volver a unir
      rev = r.data[0].actualizado; ENLACE.avisar(rev); await kvPoner("prev", {t: Date.now(), parte: rem});
    }
    const cambia = !igual(junto, loc); db = cambios === v ? copia(junto) : unir(loc, junto, db); guardarLocal(); if (cambia) repintarSuave(); await kvPoner("base", copia(junto)); ponMeta({rev, sucio: cambios !== v});
    return;
  }
  throw new Error("Otro dispositivo está guardando. Lo intento de nuevo en un momento.");
}
function traducir(m = "") {
  if (/Invalid login/i.test(m)) return "Email o contraseña incorrectos";
  if (/permission denied|42501/i.test(m)) return "Falta un permiso en Supabase. Pega supabase-arreglo.sql en el SQL Editor.";
  if (/Failed to fetch|NetworkError|Load failed/i.test(m)) return "Sin conexión. Se sincroniza cuando vuelva internet.";
  return m || "No se pudo sincronizar";
}
addEventListener("online", () => sincronizar());
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") sincronizar(); else if (metaSync().sucio) sincronizar("salir"); });
addEventListener("focus", () => sincronizar());
addEventListener("pageshow", () => sincronizar());
setInterval(() => { if (document.visibilityState === "visible") sincronizar(); }, 10000);

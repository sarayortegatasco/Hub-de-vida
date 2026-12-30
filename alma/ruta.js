/* Hoja de ruta de lanzamiento de Alma Studio. La usan las dos apps (Hub y Alma Studio) sobre los mismos datos:
   datos.alma.ruta = {fases: [{id, n, o}], pasos: [{id, f, t, ok, o}]}   («o» = orden, «f» = fase)
   Mientras nadie la modifique se arma con los pasos iniciales y las marcas antiguas (alma.lanz), que quedan intactas.
   Los ids iniciales son fijos para que dos dispositivos que la estrenan a la vez no dupliquen pasos. */
const ALMA_LANZ = [
  ["Fundamentos", ["Aprobar misión, visión, valores y cliente ideal", "Definir planes y precios finales", "Diseñar logo y manual de marca de Alma Studio", "Registrar dominio y correo profesional", "Crear Instagram, TikTok y LinkedIn de la agencia", "Armar portafolio con tus casos UGC y de marca", "Plantilla de propuesta comercial", "Plantilla de contrato de servicios", "Formulario de brief para clientes nuevos"]],
  ["Legal y dinero", ["Asesoría con contador: RUT, régimen y facturación", "Cuenta para cobros internacionales (PayPal, Wise o similar)", "Definir políticas de pago (anticipo, fechas, mora)", "Separar finanzas de la agencia y personales"]],
  ["Primeros clientes", ["Lista de 30 prospectos ideales", "Ofrecer 3 cupos piloto con precio de lanzamiento", "Conseguir 3 testimonios", "Publicar el primer caso de éxito", "Pedir referidos a cada cliente feliz"]],
  ["Crecer", ["Publicar contenido de la agencia 3 veces por semana", "Alianzas con fotógrafos, diseñadores y desarrolladores", "Documentar procesos para delegar", "Sumar un freelancer o practicante", "Llegar a la meta de ingreso mensual"]]
];
const RUTA = (() => {
  const nid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), porO = (a, b) => (a.o || 0) - (b.o || 0) || (a.id < b.id ? -1 : 1);
  const inicial = A => ({fases: ALMA_LANZ.map(([n], i) => ({id: "f" + i, n, o: i + 1})),
    pasos: ALMA_LANZ.flatMap(([n, ts], i) => ts.map((t, k) => ({id: `f${i}p${k}`, f: "f" + i, t, o: k + 1, ...(A.lanz?.[`${n}|${k}`] ? {ok: true} : {})})))});
  const ver = A => A.ruta?.fases ? A.ruta : inicial(A), editar = A => { if (!A.ruta?.fases) A.ruta = inicial(A); A.ruta.pasos ||= []; return A.ruta; };
  const fasesOrd = R => [...R.fases].sort(porO);
  // un paso cuya fase se borró en otro dispositivo no se pierde: aparece en la última fase
  const pasosDe = (R, f) => { const F = fasesOrd(R), ult = F.at(-1)?.id === f; return R.pasos.filter(p => p.f === f || (ult && !F.some(x => x.id === p.f))).sort(porO); };
  const fases = A => { const R = ver(A); return fasesOrd(R).map(f => { const pasos = pasosDe(R, f.id); return {id: f.id, n: f.n, pasos, total: pasos.length, ok: pasos.filter(p => p.ok).length}; }); };
  // coloca x en la posición i de L (sin x): solo cambia el orden de x, así dos personas pueden reordenar sin pisarse
  const colocar = (L, x, i) => { L = L.filter(y => y !== x); i = Math.max(0, Math.min(L.length, i)); const a = L[i - 1]?.o, b = L[i]?.o;
    x.o = a == null ? (b == null ? 1 : b - 1) : b == null ? a + 1 : (a + b) / 2;
    if ((a != null && x.o <= a) || (b != null && x.o >= b)) { L.splice(i, 0, x); L.forEach((y, k) => y.o = k + 1); } };
  const paso = (A, id) => ver(A).pasos.find(p => p.id === id), fase = (A, id) => ver(A).fases.find(f => f.id === id);
  return {
    fases, paso, fase, ver,
    resumen: A => { const F = fases(A), ps = F.flatMap(f => f.pasos); return {F, total: ps.length, ok: ps.filter(p => p.ok).length, sig: ps.find(p => !p.ok) || null}; },
    marcar: (A, id) => { editar(A); const p = paso(A, id); if (!p) return null; if (p.ok) delete p.ok; else p.ok = true; return p; },
    texto: (A, id, t) => { t = t.trim(); editar(A); const p = paso(A, id); if (p && t) p.t = t; return p; },
    nuevoPaso: (A, f, t) => { t = t.trim(); if (!t) return null; const R = editar(A), p = {id: nid("p"), f, t, o: 1}; colocar(pasosDe(R, f), p, 1e9); R.pasos.push(p); return p; },
    moverPaso: (A, id, f, i) => { const R = editar(A), p = paso(A, id); if (!p) return; const L = pasosDe(R, f); p.f = f; colocar(L, p, i); },
    // borrar devuelve la función para deshacer
    borrarPaso: (A, id) => { const R = editar(A), p = paso(A, id); if (!p) return () => {}; R.pasos = R.pasos.filter(x => x !== p); return () => { const Q = editar(A); if (!Q.pasos.some(x => x.id === p.id)) Q.pasos.push(p); }; },
    nuevaFase: (A, n) => { n = n.trim(); if (!n) return null; const R = editar(A), f = {id: nid("f"), n, o: 1}; colocar(fasesOrd(R), f, 1e9); R.fases.push(f); return f; },
    nombreFase: (A, id, n) => { n = n.trim(); editar(A); const f = fase(A, id); if (f && n) f.n = n; return f; },
    moverFase: (A, id, i) => { const R = editar(A), f = fase(A, id); if (f) colocar(fasesOrd(R), f, i); },
    borrarFase: (A, id) => { const R = editar(A), f = fase(A, id); if (!f) return () => {}; const ps = pasosDe(R, id); R.fases = R.fases.filter(x => x !== f); R.pasos = R.pasos.filter(p => !ps.includes(p));
      return () => { const Q = editar(A); if (!Q.fases.some(x => x.id === f.id)) Q.fases.push(f); ps.forEach(p => { if (!Q.pasos.some(x => x.id === p.id)) Q.pasos.push(p); }); }; },
    reiniciar: A => { const I = inicial(A), R = editar(A); I.fases.forEach(f => { if (!R.fases.some(x => x.id === f.id)) R.fases.push(f); }); I.pasos.forEach(p => { if (!R.pasos.some(x => x.id === p.id)) R.pasos.push(p); }); }
  };
})();

/* Dibujos de Alma Studio: todo es SVG hecho aquí, sin imágenes externas. */
const COLORES = {
  rosa: ["#FF8FB8", "#FFE3EC", "#7B1E3A"], vino: ["#7B1E3A", "#F3DCE3", "#7B1E3A"], amarillo: ["#F4C542", "#FFF4C9", "#7A5600"], marino: ["#3C5A94", "#DEE6F5", "#14213D"],
  lila: ["#9B83D6", "#EAE4F9", "#4B3590"], coral: ["#F08A6C", "#FDE5DD", "#8C3A20"], cielo: ["#73AEDD", "#E0F0FB", "#1F5278"], salvia: ["#7FA67F", "#E4EFE2", "#31573A"]
};
const FLORES = {margarita: "Margarita", tulipan: "Tulipán", rosal: "Rosa", girasol: "Girasol", campana: "Campanilla"};
const azar = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const n1 = x => Math.round(x * 10) / 10;

/* ---------- árbol de la agencia: crece con el nivel (1 a 8) ---------- */
function arbol(nivel, avance = 0) {
  const r = azar(41), ramas = [], hojas = [], N = Math.min(8, Math.max(1, nivel)), prof = 3 + Math.min(4, Math.round(N * .6)), L0 = 30 + N * 5;
  (function rama(x, y, l, a, d, w) {
    const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l, cx = (x + x2) / 2 + (r() - .5) * l * .25, cy = (y + y2) / 2;
    ramas.push(`<path d="M${n1(x)} ${n1(y)}Q${n1(cx)} ${n1(cy)} ${n1(x2)} ${n1(y2)}" stroke-width="${n1(w)}"/>`);
    if (d <= 2) hojas.push([x2, y2, d]);
    if (d <= 0) return;
    const k = d === prof ? 3 : 2, ab = .5 + r() * .16;
    for (let i = 0; i < k; i++) rama(x2, y2, l * (.74 + r() * .1), a + (k === 3 ? (i - 1) * .62 : (i ? 1 : -1) * ab * .8) + (r() - .5) * .16 + (Math.cos(a) * .05), d - 1, Math.max(1.6, w * .66));
  })(200, 292, L0, -Math.PI / 2, prof, 5 + N * 1.9);
  const cols = ["#5FA463", "#8CC57F", "#3F8450", "#FFB3CC", "#FF8FB8", "#FFE1EA"], flor = .2 + N * .07 + avance * .1, S = 1.45 - N * .05, tope = hojas.length > 190 ? 190 / hojas.length : 1;
  const hs = hojas.filter(() => r() < tope).flatMap(([x, y], i) => Array.from({length: N < 5 ? 3 : 2}, () => { const c = cols[(r() < flor ? 3 : 0) + Math.floor(r() * 3)], t = (6 + r() * 6) * S;
    return `<ellipse class="hj" style="--i:${i % 40}" cx="${n1(x + (r() - .5) * 18)}" cy="${n1(y + (r() - .5) * 16)}" rx="${n1(t)}" ry="${n1(t * .72)}" fill="${c}" transform="rotate(${Math.round(r() * 180)} ${n1(x)} ${n1(y)})"/>`; }));
  const caen = N > 2 ? Array.from({length: 6}, (_, i) => `<ellipse class="petalo" style="--d:${i * 1.7}s;--x:${Math.round(r() * 60 - 30)}px" cx="${110 + i * 36}" cy="${120 + (i % 3) * 26}" rx="4" ry="2.6" fill="${i % 2 ? "#FF8FB8" : "#FFC9DA"}"/>`).join("") : "";
  return `<svg class="arbol" viewBox="0 0 400 330" role="img" aria-label="Tu árbol, nivel ${nivel}"><ellipse cx="200" cy="300" rx="186" ry="24" fill="#CFE3CC"/><path d="M40 300Q200 256 360 300Q200 322 40 300Z" fill="#7DB37B"/>
    <g fill="none" stroke="#8A5A44" stroke-linecap="round">${ramas.join("")}</g><g class="copa">${hs.join("")}</g>${caen}
    <g fill="#FFE98A">${[70, 118, 292, 334].map((x, i) => `<circle cx="${x}" cy="${297 + i % 2 * 5}" r="3"/>`).join("")}</g></svg>`;
}

/* ---------- flores y plantas (cada cliente es una) ---------- */
function flor(tipo, c, x, y, r) {
  const pet = (n, rx, ry, f, d = r * .62) => Array.from({length: n}, (_, i) => `<ellipse cx="${x}" cy="${n1(y - d)}" rx="${n1(rx)}" ry="${n1(ry)}" fill="${f}" transform="rotate(${n1(360 / n * i)} ${x} ${y})"/>`).join("");
  if (tipo === "tulipan") return `<path d="M${x - r * .8} ${y - r * .7}Q${x - r} ${y + r * .8} ${x} ${y + r * .85}Q${x + r} ${y + r * .8} ${x + r * .8} ${y - r * .7}L${x + r * .4} ${y - r * .1}L${x} ${y - r}L${x - r * .4} ${y - r * .1}Z" fill="${c}"/><path d="M${x} ${y - r}Q${x - r * .55} ${y} ${x} ${y + r * .85}Q${x + r * .55} ${y} ${x} ${y - r}Z" fill="#fff" opacity=".28"/>`;
  if (tipo === "rosal") return `<circle cx="${x}" cy="${y}" r="${r * .92}" fill="${c}"/>${pet(5, r * .42, r * .42, c, r * .68)}<circle cx="${x}" cy="${y}" r="${r * .66}" fill="#fff" opacity=".2"/><path d="M${x} ${y}m${-r * .15} 0a${r * .15} ${r * .15} 0 1 1 ${r * .3} ${r * .05}a${r * .32} ${r * .32} 0 1 1 ${-r * .62} ${-r * .1}a${r * .5} ${r * .5} 0 1 1 ${r * .95} ${r * .2}" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="2" stroke-linecap="round"/>`;
  if (tipo === "girasol") return pet(14, r * .17, r * .46, c, r * .68) + `<circle cx="${x}" cy="${y}" r="${r * .48}" fill="#6B3E2E"/><circle cx="${x}" cy="${y}" r="${r * .28}" fill="#8A5A44"/>`;
  if (tipo === "campana") return `<path d="M${x - r * .35} ${y - r * .8}Q${x} ${y - r * 1.15} ${x + r * .35} ${y - r * .8}Q${x + r * .55} ${y + r * .1} ${x + r} ${y + r * .55}Q${x + r * .6} ${y + r * .4} ${x + r * .35} ${y + r * .75}Q${x} ${y + r * .45} ${x - r * .35} ${y + r * .75}Q${x - r * .6} ${y + r * .4} ${x - r} ${y + r * .55}Q${x - r * .55} ${y + r * .1} ${x - r * .35} ${y - r * .8}Z" fill="${c}"/><circle cx="${x}" cy="${y + r * .78}" r="${r * .15}" fill="#FFE98A"/>`;
  return pet(10, r * .21, r * .44, c) + `<circle cx="${x}" cy="${y}" r="${r * .32}" fill="#FFE98A"/>`;
}
const hoja = (x, y, s, l = 26, c = "#5E9A63") => `<path d="M${x} ${y}Q${x + s * l * .5} ${y - l * .75} ${x + s * l} ${y - l * .35}Q${x + s * l * .55} ${y + l * .12} ${x} ${y}Z" fill="${c}"/>`;
function planta(etapa, tipo = "margarita", color = "rosa") {
  const c = (COLORES[color] || COLORES.rosa)[0], tierra = `<path d="M22 152Q60 130 98 152Z" fill="#8A5A44"/><path d="M34 149Q60 137 80 147" stroke="#A87B62" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
  const tallo = (h, q = 0) => `<path d="M60 146Q${60 + q} ${146 - h / 2} 60 ${146 - h}" stroke="#4E8A56" stroke-width="4.5" fill="none" stroke-linecap="round"/>`;
  const E = {
    Lead: tierra + `<g class="late"><path d="M60 124c9-9 9-17 0-25c-9 8-9 16 0 25Z" fill="${c}"/><path d="M57 118c-2-5-1-9 2-12" stroke="#fff" stroke-opacity=".7" stroke-width="2" fill="none" stroke-linecap="round"/></g>`,
    Contactado: `<g class="mece">${tallo(34, 4)}${hoja(60, 114, 1, 25)}${hoja(60, 114, -1, 25, "#7DB97E")}</g>` + tierra,
    Propuesta: `<g class="mece">${tallo(78, 8)}${hoja(62, 116, 1)}${hoja(62, 104, -1, 23, "#7DB97E")}<path d="M60 38Q79 52 60 74Q41 52 60 38Z" fill="${c}"/><path d="M46 60Q60 82 74 60Q70 76 60 76Q50 76 46 60Z" fill="#4E8A56"/></g>` + tierra,
    Activo: `<g class="mece">${tallo(92, 8)}${hoja(62, 122, 1, 29)}${hoja(62, 106, -1, 27, "#7DB97E")}${flor(tipo, c, 60, 46, 31)}</g>` + tierra,
    "En pausa": `<g opacity=".78"><path d="M60 146Q56 96 70 76Q82 62 92 80" stroke="#8FA98A" stroke-width="4.5" fill="none" stroke-linecap="round"/>${hoja(59, 118, -1, 24, "#A9BFA0")}<g transform="rotate(148 93 88)">${flor(tipo, c, 93, 88, 19)}</g></g><g font-family="Instrument Serif,serif" font-style="italic" fill="#7B6A72"><text x="26" y="66" font-size="20">z</text><text x="38" y="50" font-size="15">z</text></g>` + tierra,
    Terminado: `<path d="M60 112L60 60M60 112L42 70M60 112L78 70" stroke="#4E8A56" stroke-width="3.5" stroke-linecap="round"/>${flor(tipo, c, 60, 46, 19)}${flor(tipo, c, 38, 62, 14)}${flor(tipo, c, 82, 62, 14)}<path d="M40 104h40l-5 42q-15 6-30 0Z" fill="#E9D9F2"/><path d="M40 104h40l-1.500 12h-37Z" fill="#fff" opacity=".5"/>`
  };
  return `<svg class="planta" viewBox="0 0 120 160" aria-hidden="true">${E[etapa] || E.Lead}</svg>`;
}

/* ---------- paisaje del jardín ---------- */
function paisaje(h = new Date().getHours()) {
  const noche = h < 6 || h >= 19, tarde = h >= 16 && !noche, [a, b] = noche ? ["#1B2A4E", "#6B4A78"] : tarde ? ["#FFD9C2", "#FFEDE3"] : ["#D8ECFA", "#FFF4F0"];
  const r = azar(7), estrellas = noche ? Array.from({length: 34}, () => `<circle cx="${n1(r() * 1200)}" cy="${n1(r() * 170)}" r="${n1(.8 + r() * 1.6)}" fill="#FFFEF7" opacity="${n1(.4 + r() * .6)}"/>`).join("") : "";
  const nube = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" fill="#fff" opacity="${noche ? .16 : .85}"><ellipse cx="0" cy="0" rx="46" ry="16"/><circle cx="-14" cy="-11" r="17"/><circle cx="14" cy="-15" r="22"/></g>`;
  return `<svg class="paisaje" viewBox="0 0 1200 420" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="cielo" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>
    <rect width="1200" height="420" fill="url(#cielo)"/>${estrellas}<circle cx="985" cy="86" r="38" fill="${noche ? "#FFFEF7" : tarde ? "#FF9E7D" : "#FFE98A"}"/>${noche ? `<circle cx="969" cy="78" r="33" fill="#2B3259"/>` : ""}
    ${nube(210, 88, 1.1)}${nube(620, 60, .8)}${nube(830, 130, .7)}
    <path d="M0 270Q220 150 470 260T900 240T1200 250V420H0Z" fill="${noche ? "#33506B" : "#C9DFC4"}"/><path d="M0 320Q300 230 640 310T1200 290V420H0Z" fill="${noche ? "#2C5A54" : "#A5CB9F"}"/><path d="M0 366Q400 318 800 356T1200 346V420H0Z" fill="${noche ? "#27604A" : "#7DB37B"}"/></svg>`;
}

/* ---------- sobre con sello de cera ---------- */
function sobre(color, letra, abierto) {
  const [c, cl] = COLORES[color] || COLORES.vino, osc = ["vino", "marino"].includes(color);
  return `<svg class="sobre" viewBox="0 0 240 ${abierto ? 220 : 166}" aria-hidden="true"><g transform="translate(0 ${abierto ? 56 : 0})">
    ${abierto ? `<path d="M8 62L120 -44L232 62Z" fill="${osc ? c : cl}" stroke="${c}" stroke-opacity=".5"/><path d="M40 60L120 -20L200 60Z" fill="#fff" opacity=".35"/><rect x="34" y="-14" width="172" height="110" rx="4" fill="#FFFEF7" stroke="#EADFD3"/>${[0, 1, 2, 3].map(i => `<path d="M52 ${6 + i * 15}H${i === 3 ? 120 : 188}" stroke="#E5CBD4" stroke-width="3" stroke-linecap="round"/>`).join("")}` : ""}
    <rect x="8" y="${abierto ? 60 : 10}" width="224" height="${abierto ? 96 : 146}" rx="8" fill="${osc ? c : cl}"/>
    ${abierto ? `<path d="M8 66L120 128L232 66V148a8 8 0 0 1-8 8H16a8 8 0 0 1-8-8Z" fill="${osc ? c : cl}" stroke="#000" stroke-opacity=".09"/>` : `<path d="M10 152L98 76M230 152L142 76" stroke="#000" stroke-opacity=".12" stroke-width="1.500"/><path d="M10 14L112 92Q120 98 128 92L230 14Q226 10 220 10H20Q14 10 10 14Z" fill="#fff" fill-opacity="${osc ? .13 : .5}" stroke="#000" stroke-opacity=".09"/>`}
    <g transform="translate(120 ${abierto ? 126 : 88})"><path d="M0-25c7-3 12 3 17 6s9 9 7 16 2 11-3 17-12 6-18 9-13-1-18-5-10-8-9-15-3-12 2-18S-7-23 0-25Z" fill="${osc ? "#F4C542" : c}"/><circle r="16.500" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.500"/><text y="7.500" text-anchor="middle" font-family="Instrument Serif,serif" font-style="italic" font-size="23" fill="${osc ? "#5A3B00" : "#fff"}">${letra}</text></g></g></svg>`;
}

/* ---------- montaña del lanzamiento ---------- */
function montana(fases) { // fases: [{n, ok, total}]
  const P = [[92, 318], [190, 262], [318, 226], [262, 158], [384, 92], [420, 44]], tot = fases.reduce((s, f) => s + f.total, 0), ok = fases.reduce((s, f) => s + f.ok, 0), p = tot ? ok / tot : 0;
  const camino = "M" + P.map(q => q.join(" ")).join("L"), en = q => { const j = Math.min(P.length - 2, Math.floor(q)), r = q - j; return [n1(P[j][0] + (P[j + 1][0] - P[j][0]) * r), n1(P[j][1] + (P[j + 1][1] - P[j][1]) * r)]; }, N = fases.length, campos = fases.map((_, k) => en((k + 1) / (N + 1) * (P.length - 1))), R = N > 8 ? 9 : N > 5 ? 12 : 15; // un campamento por fase
  let t = p * (P.length - 1); const i = Math.min(P.length - 2, Math.floor(t)); t -= i; const yo = [P[i][0] + (P[i + 1][0] - P[i][0]) * t, P[i][1] + (P[i + 1][1] - P[i][1]) * t];
  return `<svg class="montana" viewBox="0 0 560 340" role="img" aria-label="Lanzamiento al ${Math.round(p * 100)}%"><defs><linearGradient id="mo" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#7B1E3A"/><stop offset="1" stop-color="#C9577E"/></linearGradient></defs>
    <circle cx="92" cy="74" r="30" fill="#FFE98A"/><path d="M0 340L120 170L250 340Z" fill="#F6CBD8"/><path d="M350 340L500 150L560 220V340Z" fill="#EFB4C6"/><path d="M30 340L300 100L350 118L420 40L540 340Z" fill="url(#mo)"/><path d="M420 40L386 78L404 88L420 76L434 92L443 97Z" fill="#FFFEF7"/>
    <path d="${camino}" fill="none" stroke="#FFFEF7" stroke-opacity=".45" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round"/><path d="${camino}" pathLength="100" fill="none" stroke="#FFE98A" stroke-width="4" stroke-linecap="round" stroke-dasharray="${n1(p * 100)} 200"${p ? "" : ` opacity="0"`}/>
    ${campos.map(([x, y], k) => { const f = fases[k], l = f.total && f.ok === f.total; return `<g><circle cx="${x}" cy="${y}" r="${R}" fill="${l ? "#5FA463" : "#FFFEF7"}" stroke="${l ? "#FFFEF7" : "#7B1E3A"}" stroke-width="2"/><text x="${x}" y="${n1(y + R * .4)}" text-anchor="middle" font-family="Instrument Serif,serif" font-size="${R + 3}" fill="${l ? "#fff" : "#7B1E3A"}">${l ? "✓" : k + 1}</text></g>`; }).join("")}
    <path d="M420 44V12" stroke="#14213D" stroke-width="3"/><path class="bandera" d="M420 12L448 20L420 29Z" fill="${p === 1 ? "#5FA463" : "#FF8FB8"}"/>
    <g transform="translate(${n1(yo[0])} ${n1(yo[1])})"><g class="late"><path d="M0-34c-11 0-17 8-17 17C-17-6 0 0 0 0S17-6 17-17c0-9-6-17-17-17Z" fill="#FFE98A" stroke="#14213D" stroke-width="2"/><path d="M0-9c-5-5-9-8-9-13 0-5 7-7 9-2 2-5 9-3 9 2 0 5-4 8-9 13Z" fill="#7B1E3A"/></g></g></svg>`;
}

/* ---------- portadas de contenido ---------- */
function portada(fmt, color, id = "") {
  const [c, cl, os] = COLORES[color] || COLORES.rosa, r = azar([...id].reduce((s, x) => s * 31 + x.charCodeAt(0) | 0, 5)), g = Math.round(r() * 60);
  const deco = `<circle cx="${40 + g}" cy="${36 + g / 2}" r="${46 + g / 3}" fill="#fff" opacity=".42"/><circle cx="${270 - g}" cy="${168 - g / 3}" r="${58 - g / 4}" fill="${c}" opacity=".28"/>`;
  const D = {
    Reel: `<rect x="118" y="20" width="84" height="160" rx="13" fill="${c}"/><rect x="125" y="28" width="70" height="144" rx="8" fill="#FFFEF7" opacity=".9"/><path d="M149 80l27 17-27 17Z" fill="${os}"/><path d="M134 154h34M134 162h20" stroke="${os}" stroke-opacity=".4" stroke-width="4" stroke-linecap="round"/>`,
    Carrusel: `<rect x="70" y="50" width="96" height="112" rx="9" fill="${c}" opacity=".5" transform="rotate(-8 118 106)"/><rect x="152" y="50" width="96" height="112" rx="9" fill="${c}" opacity=".7" transform="rotate(8 200 106)"/><rect x="108" y="38" width="104" height="124" rx="9" fill="#FFFEF7"/><path d="M122 62h76M122 76h52" stroke="${os}" stroke-width="6" stroke-linecap="round"/><circle cx="148" cy="148" r="3.500" fill="${os}"/><circle cx="160" cy="148" r="3.500" fill="${os}" opacity=".35"/><circle cx="172" cy="148" r="3.500" fill="${os}" opacity=".35"/>${flor("margarita", c, 160, 112, 19)}`,
    Historia: `<circle cx="160" cy="98" r="64" fill="none" stroke="${c}" stroke-width="7" stroke-dasharray="38 12"/><circle cx="160" cy="98" r="50" fill="#FFFEF7"/>${flor("tulipan", c, 160, 98, 27)}`,
    "Video UGC": `<rect x="84" y="56" width="152" height="96" rx="14" fill="${c}"/><circle cx="160" cy="106" r="32" fill="#FFFEF7"/><circle cx="160" cy="106" r="19" fill="${os}"/><circle cx="153" cy="99" r="6" fill="#fff" opacity=".8"/><rect x="124" y="42" width="42" height="18" rx="5" fill="${c}"/><circle cx="218" cy="74" r="5" fill="#FFE98A"/>`,
    Anuncio: `<path d="M98 88l92-42v110l-92-42Z" fill="${c}"/><rect x="82" y="84" width="24" height="34" rx="7" fill="${os}"/><path d="M114 122l10 40h18l-8-32Z" fill="${os}"/><path d="M206 72l20-14M210 101h26M206 130l20 14" stroke="${os}" stroke-width="6" stroke-linecap="round"/>`,
    Publicación: `<rect x="100" y="34" width="120" height="132" rx="10" fill="#FFFEF7"/><rect x="110" y="44" width="100" height="84" rx="6" fill="${c}"/>${flor("girasol", "#FFFEF7", 160, 86, 26)}<path d="M118 148c-5-5-8-7-8-11 0-4 6-6 8-1 2-5 8-3 8 1 0 4-3 6-8 11Z" fill="${os}"/><path d="M138 142h56" stroke="${os}" stroke-opacity=".35" stroke-width="5" stroke-linecap="round"/>`
  };
  return `<svg class="portada" viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="320" height="200" fill="${cl}"/>${deco}${D[fmt] || D.Publicación}</svg>`;
}

/* ---------- medalla, anillo y barras ---------- */
const medalla = (ic, si) => `<svg class="medalla ${si ? "" : "no"}" viewBox="0 0 80 96" aria-hidden="true"><path d="M26 54L16 92l13-6 8 9 8-34ZM54 54l10 38-13-6-8 9-8-34Z" fill="${si ? "#7B1E3A" : "#CFC5BE"}"/><circle cx="40" cy="36" r="31" fill="${si ? "#E9A24B" : "#DDD4CC"}"/><circle cx="40" cy="36" r="24" fill="${si ? "#C9577E" : "#E9E2DB"}"/><circle cx="40" cy="36" r="27.500" fill="none" stroke="#fff" stroke-opacity=".5" stroke-dasharray="2 4"/><text x="40" y="44" text-anchor="middle" font-family="Instrument Serif,serif" font-size="${ic.length > 1 ? 21 : 25}" fill="#fff">${ic}</text></svg>`;
const anillo = (p, t, c = "#7B1E3A") => `<svg class="anillo" viewBox="0 0 100 100" role="img" aria-label="${t}"><circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" stroke-opacity=".12" stroke-width="9"/><circle cx="50" cy="50" r="42" fill="none" stroke="${c}" stroke-width="9" stroke-linecap="round" pathLength="100" stroke-dasharray="${Math.min(100, p)} 200" transform="rotate(-90 50 50)"${p ? "" : ` opacity="0"`}/><text x="50" y="59" text-anchor="middle" font-family="Instrument Serif,serif" font-size="28" fill="currentColor">${t}</text></svg>`;

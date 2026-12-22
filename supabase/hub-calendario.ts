// Función de Supabase «hub-calendario» para conectar Hub de Vida con Google Calendar.
// Pégala en Supabase → Edge Functions → Deploy a new function → Via Editor, con el nombre hub-calendario,
// y desactiva «Verify JWT» (Google Calendar no puede iniciar sesión; la protege tu enlace secreto).
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info" };
const REP: Record<string, string> = { dia: "FREQ=DAILY", lab: "FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR", semana: "FREQ=WEEKLY", "2sem": "FREQ=WEEKLY;INTERVAL=2", mes: "FREQ=MONTHLY", anio: "FREQ=YEARLY" };
const esc = (s: unknown) => String(s ?? "").replace(/[\\;,]/g, (m) => "\\" + m).replace(/\n/g, "\\n");
const f = (d: string) => d.replace(/-/g, "");
const sumar = (d: string, n: number) => { const x = new Date(d + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const hm = (h: string) => h.replace(":", "").padEnd(4, "0") + "00";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const u = new URL(req.url), t = u.searchParams.get("t") || "";
  if (!/^[A-Za-z0-9_-]{24,64}$/.test(t)) return new Response("Enlace no válido", { status: 403, headers: cors });
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data } = await sb.from("hub_datos").select("datos").eq("datos->ajustes->>calToken", t).maybeSingle();
  if (!data) return new Response("Enlace no válido", { status: 403, headers: cors });
  const db = data.datos || {}, A = db.ajustes || {};

  // 1) Traer tu Google Calendar (dirección secreta iCal) para que el Hub lo muestre
  if (u.searchParams.get("g")) {
    const url = String(A.gcalIcs || "");
    if (!/^https:\/\/calendar\.google\.com\/calendar\/ical\//.test(url)) return new Response("Falta la dirección iCal de Google", { status: 404, headers: cors });
    const r = await fetch(url);
    return new Response(await r.text(), { status: r.status, headers: { ...cors, "Content-Type": "text/calendar; charset=utf-8", "Cache-Control": "no-store" } });
  }

  // 2) Tus eventos del Hub como calendario para suscribirte desde Google Calendar
  const st = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Hub de Vida//Agenda//ES", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "X-WR-CALNAME:Hub de Vida", "REFRESH-INTERVAL;VALUE=DURATION:PT1H", "X-PUBLISHED-TTL:PT1H"];
  for (const e of db.eventos || []) {
    if (!e?.d || !e?.t) continue;
    L.push("BEGIN:VEVENT", `UID:${e.id}@hubdevida`, `DTSTAMP:${st}`);
    if (e.h) { L.push(`DTSTART:${f(e.d)}T${hm(e.h)}`); L.push(e.hf && e.hf > e.h ? `DTEND:${f(e.d)}T${hm(e.hf)}` : "DURATION:PT1H"); }
    else L.push(`DTSTART;VALUE=DATE:${f(e.d)}`, `DTEND;VALUE=DATE:${f(sumar(e.d, 1))}`);
    if (e.rep && REP[e.rep]) L.push(`RRULE:${REP[e.rep]}${e.repHasta ? ";UNTIL=" + f(e.repHasta) + "T235959" : ""}`);
    for (const x of e.excl || []) L.push(e.h ? `EXDATE:${f(x)}T${hm(e.h)}` : `EXDATE;VALUE=DATE:${f(x)}`);
    L.push(`SUMMARY:${esc(e.t)}`, `CATEGORIES:${esc(e.cat || "Hub")}`);
    if (e.nota) L.push(`DESCRIPTION:${esc(e.nota)}`);
    L.push("END:VEVENT");
  }
  L.push("END:VCALENDAR");
  const out = L.flatMap((l) => { const c = [...l], p: string[] = []; for (let i = 0; i < c.length; i += 50) p.push((i ? " " : "") + c.slice(i, i + 50).join("")); return p; }).join("\r\n");
  return new Response(out, { headers: { ...cors, "Content-Type": "text/calendar; charset=utf-8", "Cache-Control": "no-store" } });
});

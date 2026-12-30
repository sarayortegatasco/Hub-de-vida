/* Enlace en vivo entre el Hub, Alma Studio y tus otros dispositivos.
   Solo viaja el aviso «hay algo nuevo» (nunca los datos): quien lo recibe sincroniza en ese momento.
   - En el mismo navegador: BroadcastChannel. - Entre dispositivos: canal de Supabase Realtime.
   Si alguno no está disponible, la revisión cada pocos segundos sigue funcionando igual. */
const ENLACE = (() => {
  let bc = null, canal = null, cliente = null, uid = null, unido = false, alLlegar = null, t = null;
  const llega = m => { if (!uid || (m?.uid && m.uid !== uid)) return; clearTimeout(t); t = setTimeout(() => alLlegar?.(m?.rev), 40); };
  function cortar() { try { if (canal) cliente.removeChannel(canal); } catch {} canal = null; unido = false; uid = null; }
  return {
    conectar(cli, user, fn) {
      alLlegar = fn; if (!user) return cortar(); if (uid === user.id && canal) return; cortar(); cliente = cli; uid = user.id;
      try { if (!bc && window.BroadcastChannel) { bc = new BroadcastChannel("hub-enlace"); bc.onmessage = e => llega(e.data); } } catch {}
      try { if (cli.channel) { canal = cli.channel("hub-enlace-" + uid, {config: {broadcast: {self: false}}}); canal.on("broadcast", {event: "cambio"}, m => llega(m.payload)).subscribe(e => { const antes = unido; unido = e === "SUBSCRIBED"; if (unido && !antes) llega(); }); } } catch (e) { console.warn(e); canal = null; }
    },
    avisar(rev) { if (!uid) return; try { bc?.postMessage({uid, rev}); } catch {} try { if (canal && unido) canal.send({type: "broadcast", event: "cambio", payload: {rev}}); } catch {} }
  };
})();

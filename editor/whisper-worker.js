// Transcribe el audio en el propio dispositivo (Whisper, código abierto). Nada sale del teléfono salvo la descarga del modelo la primera vez.
import { pipeline, env } from "https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2";
env.allowLocalModels = false;
let asr = null, modeloCargado = "";
async function cargar(modelo, device) {
  return pipeline("automatic-speech-recognition", modelo, {
    device,
    dtype: device === "webgpu" ? { encoder_model: "fp32", decoder_model_merged: "q4" } : "q8",
    progress_callback: p => { if (p.status === "progress") postMessage({ tipo: "carga", archivo: p.file, p: p.progress || 0 }); }
  });
}
self.onmessage = async e => {
  const { audio, modelo, idioma } = e.data;
  try {
    if (!asr || modeloCargado !== modelo) {
      let device = "wasm";
      try { if (self.navigator.gpu && await self.navigator.gpu.requestAdapter()) device = "webgpu"; } catch {}
      try { asr = await cargar(modelo, device); }
      catch (err) { if (device === "webgpu") asr = await cargar(modelo, "wasm"); else throw err; }
      modeloCargado = modelo;
    }
    postMessage({ tipo: "trabajando" });
    const opts = { language: idioma, task: "transcribe", chunk_length_s: 30, stride_length_s: 5 };
    let out;
    try { out = await asr(audio, { ...opts, return_timestamps: "word" }); }
    catch { out = await asr(audio, { ...opts, return_timestamps: true }); out.porFrase = true; }
    postMessage({ tipo: "fin", out });
  } catch (err) {
    postMessage({ tipo: "error", msg: String(err && err.message || err) });
  }
};

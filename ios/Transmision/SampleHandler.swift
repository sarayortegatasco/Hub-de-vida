import CoreImage
import ReplayKit

/// iOS le entrega aquí la pantalla completa del iPhone, aunque esté abierta la app Cámara.
/// Nunca toca el micrófono ni la cámara, y no guarda nada.
final class SampleHandler: RPBroadcastSampleHandler {
    private var servidor: Servidor?
    private let contexto = CIContext(options: [.cacheIntermediates: false]) // la extensión tiene muy poca memoria
    private let color = CGColorSpace(name: CGColorSpace.sRGB)!
    private var ultimo = Date.distantPast
    private let ladoMayor: CGFloat = 1280

    override func broadcastStarted(withSetupInfo setupInfo: [String: NSObject]?) {
        guard let url = Bundle.main.url(forResource: "pantalla", withExtension: "html"), let pagina = try? Data(contentsOf: url) else { return fallar() }
        let s = Servidor(codigo: Self.codigo(), pagina: pagina)
        do { try s.iniciar { [weak self] _ in self?.fallar() } } catch { return fallar() }
        servidor = s
    }

    override func broadcastFinished() { servidor?.detener(); servidor = nil }

    override func processSampleBuffer(_ sampleBuffer: CMSampleBuffer, with tipo: RPSampleBufferType) {
        guard tipo == .video, let servidor, let imagen = CMSampleBufferGetImageBuffer(sampleBuffer) else { return }
        let ahora = Date(), paso = ahora.timeIntervalSince(ultimo)
        guard paso > 1 || (paso > 1.0 / 32 && servidor.alguienEspera) else { return }
        ultimo = ahora
        autoreleasepool {
            var ci = CIImage(cvPixelBuffer: imagen)
            if let n = CMGetAttachment(sampleBuffer, key: RPVideoSampleOrientationKey as CFString, attachmentModeOut: nil) as? NSNumber,
               let o = CGImagePropertyOrientation(rawValue: n.uint32Value) { ci = ci.oriented(o) }
            let e = min(1, ladoMayor / max(ci.extent.width, ci.extent.height))
            ci = ci.transformed(by: CGAffineTransform(scaleX: e, y: e))
            let calidad = CIImageRepresentationOption(rawValue: kCGImageDestinationLossyCompressionQuality as String)
            if let jpeg = contexto.jpegRepresentation(of: ci, colorSpace: color, options: [calidad: 0.6]) { servidor.publicar(jpeg) }
        }
    }

    private func fallar() {
        finishBroadcastWithError(NSError(domain: "Monitor", code: 1, userInfo: [NSLocalizedDescriptionKey: "No se pudo abrir la conexión con el iPad. Vuelve a tocar Conectar."]))
    }

    /// El código se crea una vez y se conserva, para no volver a escribirlo.
    private static func codigo() -> String {
        let d = UserDefaults.standard
        if let c = d.string(forKey: "codigo") { return c }
        let c = String(format: "%06d", Int.random(in: 0..<1_000_000))
        d.set(c, forKey: "codigo")
        return c
    }
}

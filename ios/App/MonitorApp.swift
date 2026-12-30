import CoreImage.CIFilterBuiltins
import ReplayKit
import SwiftUI

@main
struct MonitorApp: App {
    var body: some Scene { WindowGroup { Inicio().preferredColorScheme(.dark) } }
}

extension Color {
    static let amarillo = Color(red: 1, green: 0.914, blue: 0.541)
    static let rosa = Color(red: 1, green: 0.561, blue: 0.722)
    static let marino = Color(red: 0.078, green: 0.129, blue: 0.239)
    static let crema = Color(red: 1, green: 0.996, blue: 0.969)
}

struct Estado: Decodable, Equatable { let codigo: String; let viendo: Int }

@MainActor
final class Vigia: ObservableObject {
    @Published var estado: Estado?
    @Published var ip: String?

    func vigilar() async {
        let conf = URLSessionConfiguration.ephemeral
        conf.timeoutIntervalForRequest = 2
        let sesion = URLSession(configuration: conf)
        while !Task.isCancelled {
            ip = Red.direccion()
            if let (d, _) = try? await sesion.data(from: URL(string: "http://127.0.0.1:8080/estado")!) {
                estado = try? JSONDecoder().decode(Estado.self, from: d)
            } else { estado = nil }
            try? await Task.sleep(nanoseconds: 1_000_000_000)
        }
    }
}

struct Inicio: View {
    @StateObject private var vigia = Vigia()

    var body: some View {
        ZStack {
            Color.marino.ignoresSafeArea()
            ScrollView {
                VStack(alignment: .leading, spacing: 20) {
                    Text(vigia.estado == nil ? "Mírate en tu iPad mientras grabas" : "Ya estás transmitiendo")
                        .font(.largeTitle.bold())
                    if let e = vigia.estado { activo(e) } else {
                        Text("Toca Conectar y luego «Iniciar transmisión». Después abre Cámara y graba como siempre.")
                            .foregroundStyle(Color.crema.opacity(0.8))
                    }
                    BotonTransmitir(activo: vigia.estado != nil)
                    Text("Tu iPad verá toda la pantalla del iPhone, también las notificaciones. Activa No molestar antes de grabar.")
                        .font(.footnote).foregroundStyle(Color.crema.opacity(0.8))
                }
                .foregroundStyle(Color.crema)
                .padding(24)
            }
        }
        .task { await vigia.vigilar() }
    }

    @ViewBuilder private func activo(_ e: Estado) -> some View {
        if let ip = vigia.ip {
            let enlace = "http://\(ip):8080"
            Text(e.viendo == 0 ? "Apunta la cámara del iPad a este cuadro para verte ahí." : e.viendo == 1 ? "1 pantalla te está viendo. Ya puedes abrir Cámara." : "\(e.viendo) pantallas te están viendo. Ya puedes abrir Cámara.")
            if let qr = QR.imagen("\(enlace)/#\(e.codigo)") {
                Image(uiImage: qr).interpolation(.none).resizable().scaledToFit()
                    .padding(14).background(.white).clipShape(RoundedRectangle(cornerRadius: 20))
                    .frame(maxWidth: 260).frame(maxWidth: .infinity)
                    .accessibilityLabel("Código QR para abrir en el iPad")
            }
            VStack(alignment: .leading, spacing: 4) {
                Text("O escribe en Safari: \(enlace)")
                Text("Código: \(e.codigo)").bold().foregroundStyle(Color.amarillo)
            }
            .textSelection(.enabled)
        } else {
            Text("Conecta el iPhone al mismo Wi-Fi que tu iPad.").bold().foregroundStyle(Color.amarillo)
        }
    }
}

/// El botón de transmitir solo puede ser el del sistema: va encima, invisible, del nuestro.
struct BotonTransmitir: View {
    let activo: Bool
    var body: some View {
        Text(activo ? "Desconectar" : "Conectar")
            .font(.title2.bold())
            .foregroundStyle(activo ? Color.crema : Color.marino)
            .frame(maxWidth: .infinity, minHeight: 84)
            .background(activo ? Color(red: 0.482, green: 0.118, blue: 0.227) : Color.rosa, in: RoundedRectangle(cornerRadius: 22))
            .overlay(Selector().accessibilityLabel(activo ? "Desconectar" : "Conectar"))
    }
}

struct Selector: UIViewRepresentable {
    final class Vista: RPSystemBroadcastPickerView {
        override func layoutSubviews() {
            super.layoutSubviews()
            for case let b as UIButton in subviews { b.frame = bounds; b.imageView?.alpha = 0; b.tintColor = .clear }
        }
    }
    func makeUIView(context: Context) -> Vista {
        let v = Vista(frame: CGRect(x: 0, y: 0, width: 300, height: 84))
        v.preferredExtension = (Bundle.main.bundleIdentifier ?? "") + ".transmision"
        v.showsMicrophoneButton = false // el sonido es de la app Cámara
        return v
    }
    func updateUIView(_ v: Vista, context: Context) {}
}

enum QR {
    static func imagen(_ texto: String) -> UIImage? {
        let f = CIFilter.qrCodeGenerator()
        f.message = Data(texto.utf8)
        guard let c = f.outputImage?.transformed(by: CGAffineTransform(scaleX: 10, y: 10)), let g = CIContext().createCGImage(c, from: c.extent) else { return nil }
        return UIImage(cgImage: g)
    }
}

enum Red {
    /// Dirección del iPhone en el Wi-Fi (o en su propio punto de acceso).
    static func direccion() -> String? {
        var lista: UnsafeMutablePointer<ifaddrs>?
        guard getifaddrs(&lista) == 0, let inicio = lista else { return nil }
        defer { freeifaddrs(inicio) }
        var halladas: [(nombre: String, ip: String)] = []
        for i in sequence(first: inicio, next: { $0.pointee.ifa_next }) {
            let banderas = Int32(i.pointee.ifa_flags)
            guard banderas & IFF_UP != 0, banderas & IFF_BROADCAST != 0, let a = i.pointee.ifa_addr, a.pointee.sa_family == UInt8(AF_INET) else { continue }
            var texto = [CChar](repeating: 0, count: Int(NI_MAXHOST))
            guard getnameinfo(a, socklen_t(a.pointee.sa_len), &texto, socklen_t(texto.count), nil, 0, NI_NUMERICHOST) == 0 else { continue }
            let ip = String(cString: texto)
            if !ip.hasPrefix("169.254.") { halladas.append((String(cString: i.pointee.ifa_name), ip)) }
        }
        return (halladas.first { $0.nombre.hasPrefix("en") } ?? halladas.first)?.ip
    }
}

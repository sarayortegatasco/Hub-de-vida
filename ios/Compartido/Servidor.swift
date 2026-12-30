import Foundation
import Network

/// Servidor web mínimo que vive dentro de la transmisión: el iPad lo abre en Safari.
/// El iPad pide un cuadro, y cuando llega pide el siguiente. Así nunca se acumula retraso.
final class Servidor {
    static let puerto: UInt16 = 8080

    private struct Espera { let conexion: NWConnection; let desde: Date }

    let codigo: String
    private let pagina: Data
    private let cola = DispatchQueue(label: "monitor.servidor")
    private var activo = false
    private var oyente: NWListener?
    private var conexiones: [ObjectIdentifier: NWConnection] = [:]
    private var esperas: [ObjectIdentifier: Espera] = [:]
    private var cuadro: (n: Int, jpeg: Data)?
    private var vistas: [String: Date] = [:]
    private var fallos = 0
    private var bloqueadoHasta = Date.distantPast
    private var reloj: DispatchSourceTimer?

    init(codigo: String, pagina: Data) { self.codigo = codigo; self.pagina = pagina }

    func iniciar(puerto: UInt16 = Servidor.puerto, alFallar: @escaping (Error) -> Void) {
        cola.sync { activo = true; abrir(puerto, intentos: 20, alFallar) }
        let r = DispatchSource.makeTimerSource(queue: cola)
        r.schedule(deadline: .now() + 1, repeating: 1)
        r.setEventHandler { [weak self] in self?.revisar() }
        r.resume()
        reloj = r
    }

    /// Si se desconecta y conecta enseguida, iOS puede tardar en soltar el puerto: se reintenta unos segundos.
    private func abrir(_ puerto: UInt16, intentos: Int, _ alFallar: @escaping (Error) -> Void) {
        guard activo else { return }
        let p = NWParameters.tcp
        p.allowLocalEndpointReuse = true
        (p.defaultProtocolStack.transportProtocol as? NWProtocolTCP.Options)?.noDelay = true
        let o: NWListener
        do { o = try NWListener(using: p, on: NWEndpoint.Port(rawValue: puerto)!) } catch { return alFallar(error) }
        o.stateUpdateHandler = { [weak self, weak o] estado in
            guard let self, case .failed(let e) = estado else { return }
            o?.cancel()
            guard intentos > 1, case .posix(.EADDRINUSE) = e else { return alFallar(e) }
            self.cola.asyncAfter(deadline: .now() + 0.5) { self.abrir(puerto, intentos: intentos - 1, alFallar) }
        }
        o.newConnectionHandler = { [weak self] in self?.recibir($0) }
        o.start(queue: cola)
        oyente = o
    }

    func detener() {
        cola.sync {
            activo = false
            reloj?.cancel(); reloj = nil
            oyente?.cancel(); oyente = nil
            conexiones.values.forEach { $0.forceCancel() }
            conexiones.removeAll(); esperas.removeAll()
        }
    }

    /// Solo vale la pena comprimir una imagen si alguien la está esperando.
    var alguienEspera: Bool { cola.sync { !esperas.isEmpty } }

    func publicar(_ jpeg: Data) {
        cola.async { [self] in
            cuadro = ((cuadro?.n ?? 0) + 1, jpeg)
            let listas = esperas.values
            esperas.removeAll()
            listas.forEach { enviarCuadro($0.conexion) }
        }
    }

    // MARK: - Conexiones

    private func recibir(_ c: NWConnection) {
        guard conexiones.count < 24 else { c.cancel(); return }
        let id = ObjectIdentifier(c)
        conexiones[id] = c
        c.stateUpdateHandler = { [weak self] e in
            switch e {
            case .failed, .cancelled: self?.conexiones[id] = nil; self?.esperas[id] = nil
            default: break
            }
        }
        c.start(queue: cola)
        leer(c, Data())
    }

    private func leer(_ c: NWConnection, _ previo: Data) {
        c.receive(minimumIncompleteLength: 1, maximumLength: 4096) { [weak self] datos, _, fin, error in
            guard let self else { return }
            var todo = previo
            if let datos { todo.append(datos) }
            if let corte = todo.range(of: Data("\r\n\r\n".utf8)) {
                self.atender(c, String(decoding: todo[..<corte.lowerBound], as: UTF8.self))
                self.leer(c, Data(todo[corte.upperBound...]))
            } else if fin || error != nil || todo.count > 8192 {
                c.cancel()
            } else {
                self.leer(c, todo)
            }
        }
    }

    private func atender(_ c: NWConnection, _ pedido: String) {
        let lineas = pedido.components(separatedBy: "\r\n")
        let partes = lineas[0].split(separator: " ")
        guard partes.count >= 2, partes[0] == "GET", let url = URLComponents(string: String(partes[1])) else {
            return responder(c, "400 Bad Request")
        }
        let q = Dictionary((url.queryItems ?? []).map { ($0.name, $0.value ?? "") }, uniquingKeysWith: { a, _ in a })
        switch url.path {
        case "/":
            responder(c, "200 OK", "text/html; charset=utf-8", pagina)
        case "/cuadro":
            guard Date() >= bloqueadoHasta else { return responder(c, "429 Too Many Requests") }
            guard q["c"] == codigo else {
                fallos += 1
                if fallos >= 10 { fallos = 0; bloqueadoHasta = Date().addingTimeInterval(60) }
                return responder(c, "403 Forbidden")
            }
            fallos = 0
            if let v = q["v"], v.count <= 40, vistas.count < 50 || vistas[v] != nil { vistas[v] = Date() }
            if let cuadro, q["n"] != String(cuadro.n) { return enviarCuadro(c) }
            esperas[ObjectIdentifier(c)] = Espera(conexion: c, desde: Date())
        case "/estado":
            // Solo para la app del propio iPhone: por aquí conoce el código.
            guard esLocal(c), lineas.contains(where: { $0.lowercased() == "host: 127.0.0.1:\(oyente?.port?.rawValue ?? 0)" }) else {
                return responder(c, "404 Not Found")
            }
            responder(c, "200 OK", "application/json", Data("{\"codigo\":\"\(codigo)\",\"viendo\":\(vistas.count)}".utf8))
        default:
            responder(c, "404 Not Found")
        }
    }

    private func esLocal(_ c: NWConnection) -> Bool {
        guard case .hostPort(let host, _) = c.endpoint else { return false }
        switch host {
        case .ipv4(let a): return a.isLoopback
        case .ipv6(let a): return a.isLoopback || a.asIPv4?.isLoopback == true
        default: return false
        }
    }

    private func enviarCuadro(_ c: NWConnection) {
        guard let cuadro else { return }
        responder(c, "200 OK", "image/jpeg", cuadro.jpeg, extra: "X-N: \(cuadro.n)\r\n")
    }

    private func responder(_ c: NWConnection, _ estado: String, _ tipo: String = "text/plain", _ cuerpo: Data = Data(), extra: String = "") {
        var d = Data("HTTP/1.1 \(estado)\r\nContent-Type: \(tipo)\r\nContent-Length: \(cuerpo.count)\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\n\(extra)\r\n".utf8)
        d.append(cuerpo)
        c.send(content: d, completion: .contentProcessed { if $0 != nil { c.cancel() } })
    }

    /// Si la pantalla no cambia, se contesta "sin novedad" para que el iPad sepa que seguimos aquí.
    private func revisar() {
        let ahora = Date()
        for (id, e) in esperas where ahora.timeIntervalSince(e.desde) > 2 {
            esperas[id] = nil
            responder(e.conexion, "204 No Content")
        }
        vistas = vistas.filter { ahora.timeIntervalSince($0.value) < 5 }
    }
}

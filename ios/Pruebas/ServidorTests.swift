import XCTest

final class ServidorTests: XCTestCase {
    private var s: Servidor!
    private let base = "http://127.0.0.1:18080"

    override func setUpWithError() throws {
        s = Servidor(codigo: "123456", pagina: Data("<h1>hola</h1>".utf8))
        try s.iniciar(puerto: 18080) { XCTFail("\($0)") }
    }
    override func tearDown() { s.detener() }

    private func pedir(_ ruta: String) async throws -> (Data, HTTPURLResponse) {
        let (d, r) = try await URLSession.shared.data(from: URL(string: base + ruta)!)
        return (d, r as! HTTPURLResponse)
    }

    func testPaginaYEstado() async throws {
        let (d, r) = try await pedir("/")
        XCTAssertEqual(r.statusCode, 200); XCTAssertEqual(String(decoding: d, as: UTF8.self), "<h1>hola</h1>")
        let (e, _) = try await pedir("/estado")
        XCTAssertEqual(String(decoding: e, as: UTF8.self), "{\"codigo\":\"123456\",\"viendo\":0}")
    }

    func testCuadroEsperaYLlega() async throws {
        let servidor = s!
        Task { while !servidor.alguienEspera { try await Task.sleep(nanoseconds: 10_000_000) }; servidor.publicar(Data([1, 2, 3])) }
        let (d, r) = try await pedir("/cuadro?c=123456&n=0&v=a")
        XCTAssertEqual(r.statusCode, 200); XCTAssertEqual(d, Data([1, 2, 3])); XCTAssertEqual(r.value(forHTTPHeaderField: "X-N"), "1")
        let (_, quieto) = try await pedir("/cuadro?c=123456&n=1&v=a")
        XCTAssertEqual(quieto.statusCode, 204)
        let (e, _) = try await pedir("/estado")
        XCTAssertTrue(String(decoding: e, as: UTF8.self).contains("\"viendo\":1"))
    }

    func testCodigoMaloSeBloquea() async throws {
        for _ in 0..<10 { let (_, r) = try await pedir("/cuadro?c=000000"); XCTAssertEqual(r.statusCode, 403) }
        let (_, r) = try await pedir("/cuadro?c=123456"); XCTAssertEqual(r.statusCode, 429)
    }
}

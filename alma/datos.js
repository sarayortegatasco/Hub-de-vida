/* Valores iniciales de Alma Studio (los mismos del Hub). Solo se usan si todavía no hay datos guardados. */
const ALMA_ETAPAS = ["Lead", "Contactado", "Propuesta", "Activo", "En pausa", "Terminado"];
const ALMA_FUENTES = ["Instagram", "TikTok", "LinkedIn", "Referido", "Networking o evento", "Web", "Otro"];
const ALMA_PLANES = [
  {id: "pl-semilla", n: "Semilla", lema: "Presencia esencial", precio: 250, mon: "USD", tipo: "Mensual", incluye: "1 red social (Instagram o TikTok)\n12 publicaciones al mes (8 diseños y 4 reels)\nCopywriting y hashtags\nCalendario de contenido mensual\nReporte de resultados mensual", ideal: "Emprendimientos que están empezando en redes"},
  {id: "pl-florece", n: "Florece", lema: "Crecimiento constante", precio: 550, mon: "USD", tipo: "Mensual", incluye: "2 redes sociales\n16 publicaciones y 8 reels al mes\nHistorias 3 veces por semana\nCommunity management básico (respuestas y comentarios)\nEstrategia mensual y reunión de resultados\nReporte con métricas e insights", ideal: "Marcas que ya venden y quieren crecer y vender más", top: 1},
  {id: "pl-alma", n: "Alma 360", lema: "Marketing completo con IA", precio: 1100, mon: "USD", tipo: "Mensual", incluye: "3 redes sociales\n20 publicaciones y 12 reels al mes\n2 videos UGC al mes\nGestión de publicidad en Meta y TikTok (presupuesto de pauta aparte)\nAutomatización con IA: respuestas y chatbot de Instagram o WhatsApp\nReunión quincenal y estrategia trimestral\nReporte avanzado con recomendaciones", ideal: "Pymes que quieren delegar todo su marketing digital"},
  {id: "ex-branding", n: "Branding", lema: "Identidad de marca", precio: 400, mon: "USD", tipo: "Único", incluye: "Logo y variaciones\nPaleta de color y tipografías\nManual de marca básico\nPlantillas para redes", ideal: "Marcas nuevas o que se quieren renovar"},
  {id: "ex-web", n: "Landing page", lema: "Tu web que vende", precio: 500, mon: "USD", tipo: "Único", incluye: "Página de una sección optimizada para celular\nTextos persuasivos\nFormulario o botón de WhatsApp\nConexión con analítica", ideal: "Lanzamientos o servicios"},
  {id: "ex-ugc", n: "Pack UGC", lema: "Contenido que convierte", precio: 300, mon: "USD", tipo: "Único", incluye: "4 videos UGC de 15 a 60 segundos\nGuion y ganchos\n1 ronda de cambios\nDerechos de uso orgánico por 3 meses", ideal: "Marcas que quieren anuncios auténticos"},
  {id: "ex-auditoria", n: "Auditoría de redes", lema: "Diagnóstico claro", precio: 120, mon: "USD", tipo: "Único", incluye: "Análisis de perfil y competencia\nQué funciona y qué no\nPlan de acción de 30 días\nSesión de 45 minutos", ideal: "Primer paso para conocer a un cliente"},
  {id: "ex-ia", n: "Automatización con IA", lema: "Responde 24/7", precio: 350, mon: "USD", tipo: "Único", incluye: "Chatbot para Instagram o WhatsApp\nRespuestas frecuentes y captura de datos\nCapacitación de uso", ideal: "Negocios con muchos mensajes repetidos"},
  {id: "ex-ads", n: "Gestión de publicidad", lema: "Pauta rentable", precio: 200, mon: "USD", tipo: "Mensual", incluye: "Configuración de campañas en Meta o TikTok\nSegmentación y pruebas A/B\nOptimización semanal\nReporte de retorno (ROAS)\n+ presupuesto de pauta que paga el cliente", ideal: "Marcas listas para invertir en anuncios"},
  {id: "ex-consultoria", n: "Consultoría", lema: "Estrategia 1 a 1", precio: 60, mon: "USD", tipo: "Por hora", incluye: "Sesión de estrategia por videollamada\nResumen con próximos pasos", ideal: "Emprendedoras que hacen su propio marketing"}
];
const ALMA_MARCA = {
  eslogan: "Marcas con alma, resultados con datos.",
  mision: "Ayudar a emprendimientos y marcas de Latinoamérica a crecer en redes con contenido auténtico, estrategia clara y herramientas de inteligencia artificial, sin perder su esencia.",
  vision: "Ser en 2030 la agencia boutique de referencia en Latinoamérica para marcas que unen lo humano y la tecnología.",
  valores: "Autenticidad: cada marca tiene su propia voz\nCreatividad con datos: decidimos con métricas\nCercanía: trato humano y comunicación constante\nInnovación: usamos IA para trabajar mejor, no para sonar igual a todos\nResultados: todo se mide y se reporta",
  cliente: "Emprendimientos y pymes de moda, belleza, bienestar, comida y apps o tecnología en Colombia y México, que venden en línea y no tienen equipo de marketing propio.",
  diferencial: "Creadora UGC que entiende cámara y audiencia + formación en tecnología para automatizar con IA: contenido humano con procesos inteligentes.",
  tono: "Cálido, cercano y experto sin tecnicismos. Hablamos de tú, con energía positiva y ejemplos claros.",
  redes: "Instagram (principal), TikTok, LinkedIn para clientes B2B",
  colores: "Crema #FFFEF7, rosa #FF8FB8, vino #7B1E3A, marino #14213D y amarillo #FFE98A",
  contacto: ""
};
const ALMA_LANZ = [
  ["Fundamentos", ["Aprobar misión, visión, valores y cliente ideal", "Definir planes y precios finales", "Diseñar logo y manual de marca de Alma Studio", "Registrar dominio y correo profesional", "Crear Instagram, TikTok y LinkedIn de la agencia", "Armar portafolio con tus casos UGC y de marca", "Plantilla de propuesta comercial", "Plantilla de contrato de servicios", "Formulario de brief para clientes nuevos"]],
  ["Legal y dinero", ["Asesoría con contador: RUT, régimen y facturación", "Cuenta para cobros internacionales (PayPal, Wise o similar)", "Definir políticas de pago (anticipo, fechas, mora)", "Separar finanzas de la agencia y personales"]],
  ["Primeros clientes", ["Lista de 30 prospectos ideales", "Ofrecer 3 cupos piloto con precio de lanzamiento", "Conseguir 3 testimonios", "Publicar el primer caso de éxito", "Pedir referidos a cada cliente feliz"]],
  ["Crecer", ["Publicar contenido de la agencia 3 veces por semana", "Alianzas con fotógrafos, diseñadores y desarrolladores", "Documentar procesos para delegar", "Sumar un freelancer o practicante", "Llegar a la meta de ingreso mensual"]]
];
const ALMA_ONB = ["Contrato firmado", "Anticipo o primer pago recibido", "Brief completado", "Accesos a redes y Meta Business", "Reunión de arranque", "Auditoría inicial", "Estrategia y calendario del primer mes aprobados", "Grupo de comunicación creado"];
const META_INI = {mrr: 3000, mon: "USD", clientes: 6};

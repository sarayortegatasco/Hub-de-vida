# Hub de Vida + Metas 2027

**En línea:** https://sarayortegatasco.github.io/Hub-de-vida/ (GitHub Pages, se publica solo con cada cambio en main).

App web instalable (PWA): funciona en PC, iPad e iPhone sin App Store, también sin conexión.
Colores: #FFE98A amarillo · #FF8FB8 rosa · #14213D marino · #7B1E3A vino · #FFFEF7 crema.

Secciones: Inicio, Agenda, Metas 2027, Hábitos, Finanzas, Negocio, Casa, Ciclo, Diario, Ajustes.

Herramientas incluidas (copias locales en `lib/`, licencia MIT):
- EventCalendar 5.21.1 (Agenda)
- Mind Elixir 6.0.3 (mapa mental de Metas 2027)
- Chart.js 4.6.1 (gráficos de Finanzas y progreso de metas)
- SortableJS 1.15.6 (arrastrar tareas y listas)

## Probar en tu PC
En esta carpeta: `npx serve .` y abre http://localhost:3000

## Instalar
- PC (Chrome/Edge): icono "Instalar" en la barra de direcciones.
- iPad/iPhone (Safari): Compartir → "Añadir a pantalla de inicio".
Para iPad/iPhone la app necesita estar publicada en una dirección https (p. ej. GitHub Pages o Netlify, gratis).

## Datos
Se guardan en cada dispositivo. Para pasarlos de uno a otro: Ajustes → Descargar copia / Importar copia.

## Mi mundo 3D · Mi equipo IA (`/mundo/`)
Isla en 3D con tus agentes de Claude (Claude, Aplicaciones, Marca personal, Alma Studio y Aprendizaje) alrededor de Hub de Vida.
Está dentro de Hub en «Mi día → Mi equipo IA» y también suelta en https://sarayortegatasco.github.io/Hub-de-vida/mundo/.
Cada agente ve una parte de tu Hub y tiene su lista de encargos; «Enviar» copia el encargo con ese contexto y abre su chat para pegarlo.
El equipo y los encargos se guardan en tu Hub (`db.equipo`) y se sincronizan con Supabase como todo lo demás. Usa Three.js (`lib/three/`, licencia MIT).

## Marca personal (sección del Hub)
El planeador de contenido ya no es una app aparte: vive en la sección Marca personal del Hub.
Las publicaciones están en `db.mp.posts`; las ideas y ganchos propios en `db.c.banco`; los seguidores en `db.c.metricas`.
La biblioteca (ganchos, guiones, ideas, canciones, diseños) está en `lib/marca-datos.js`.
Al abrir, el Hub importa una sola vez lo que hubiera en `contenido1` (este dispositivo) y en la tabla `contenido_datos` (Supabase).
La carpeta `contenido/` solo redirige.

## Monitor en vivo (`/monitor/`)
App aparte para verse desde el iPad o PC mientras el iPhone graba: https://sarayortegatasco.github.io/Hub-de-vida/monitor/
El video viaja directo entre equipos (WebRTC). Supabase Realtime solo los presenta, con mensajes cifrados con el código de vinculación; no usa tablas ni guarda video.
Los videos grabados quedan en el iPhone (IndexedDB) hasta pasarlos a Fotos con «Guardar». Incluye teleprompter con cámara frontal.

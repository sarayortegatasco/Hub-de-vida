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

## Planeador de Contenido (`/contenido/`)
App aparte e instalable en https://sarayortegatasco.github.io/Hub-de-vida/contenido/ (mismo Supabase y misma cuenta que Hub de Vida).
Para sincronizar, pega una sola vez `contenido/supabase-contenido.sql` en Supabase → SQL Editor → Run.
Biblioteca (ganchos, guiones, ideas, canciones, CTAs…) en `contenido/datos.js`.

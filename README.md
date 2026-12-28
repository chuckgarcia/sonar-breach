# Sonar Breach

Batalla naval desde la consola de un submarino. Se juega en el navegador contra la computadora o en línea con alguien más, sin cuentas ni instalación.
Contra la computadora también funciona sin internet: abre `index.html`.

## Código

JavaScript sin dependencias ni compilación.

- `js/reglas.js`: reglas puras, sin pantalla. El mismo archivo lo usará el servidor del modo en línea.
- `js/ia.js`: la computadora (Recluta, Capitán, Almirante). Solo recibe lo que un jugador puede ver.
- `js/audio.js`: sonidos sintetizados con WebAudio, sin archivos.
- `js/mar.js`, `js/barcos.js`, `js/radar.js`: lo que se dibuja (WebGL2 y Canvas 2D).
- `js/intro.js`: la introducción animada y la cámara de hundimiento.
- `js/averias.js`: daños de la consola según el casco perdido.
- `js/contador.js`: estadísticas.
- `js/linea.js`: conexión con el servidor de salas.
- `js/juego.js`: fases, turnos y controles.

Pruebas: `node --test pruebas/*.test.js`

## Modo en línea

`servidor/` es el árbitro: guarda las dos flotas, valida cada jugada con `js/reglas.js` y a cada jugador le manda solo lo que puede ver.

- `sala.js`: la sala y la partida (turnos de 45 s, 2 min para reconectarse, 3 turnos perdidos seguidos = derrota).
- `index.js`: conexiones WebSocket y límites contra abuso.
- `almacen.js`: las salas en Firestore, que se borran a las 24 h. En tu computadora viven en memoria.
- `preparar.sh`: preparación única en Google Cloud, desde Cloud Shell.

Para probarlo en tu computadora: `cd servidor && npm ci && npm run local`, y abre http://localhost:8080 en dos ventanas.
Pruebas: `cd servidor && npm test`

Cada commit que cambia el servidor lo publica (`.github/workflows/servidor.yml`). Para apagar el modo en línea:
Actions → Servidor (Google Cloud) → Run workflow → apagar.

## Estadísticas

El sitio publicado cuenta visitas y eventos con [GoatCounter](https://www.goatcounter.com), sin cookies. Solo se manda el nombre
del evento, por ejemplo `partida-tactico-capitan` o `victoria-clasico-recluta`. En copias locales no se manda nada.

## Seguridad

`index.html` tiene una política de seguridad (CSP): solo corren los scripts del juego y solo se conecta a GoatCounter
y al servidor de salas. Si se agrega un servicio, hay que sumarlo ahí. El repositorio no guarda secretos.

## Licencias

Tipografías Saira y Saira Stencil One: SIL Open Font License 1.1, en `licencias/`.

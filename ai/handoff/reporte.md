# Reporte · Tarea 09 · Rutas desde el depósito

**Estado:** hecha · 2026-12-02 · rama `development` (sin push)

## Resumen
1. Las rutas ya salen del marcador del depósito: un tramo de acceso recto, punteado, de 2 px y `#4d4d4d`, que queda debajo de las rutas y del marcador.
2. Si una ruta empieza o termina en otro punto de la calle, se dibuja también su propio tramo. Hay un tooltip con los metros y una entrada «Acceso al depósito» en la leyenda, que solo aparece si hay tramo.
3. Animación: el camión sale del marcador, cruza el tramo con el reloj detenido (0 min) y al final entra al marcador. Las horas no cambian.
4. Escenario del usuario: el depósito está a **7,442 m** del punto de la calle donde empiezan las rutas. Algunas rutas usan otro punto, a **1,966 m**.
5. Aviso de depósito lejos de la calle (umbral de 100 m): la API lo calcula con `localizar` (da 1,966 m) y solo lo registra en el log, porque el contrato no tiene dónde poner avisos. La interfaz lo muestra en Resultados con 7,442 m, calculado desde la geometría. **REQUIERE REVISIÓN HUMANA**
6. Con la demo (depósito sobre la calle, a 0.1 m) no aparece el tramo ni el aviso. Lo comprobé en modo real, con la API y en la interfaz.
7. Contorno de Suchiapa extraído de OSM con osmium en Docker: 266 vértices y 5.8 KB en `frontend/datos/suchiapa.geojson`. Se dibuja con una máscara gris suave fuera del municipio y «© OpenStreetMap» en los créditos. **No está verificado** contra el límite del INEGI.
8. Aviso fuera del territorio: una función pura de punto en polígono marca el punto y muestra «P07 está fuera de Suchiapa» en el panel de Escenario. No bloquea.
9. **El escenario del usuario no se ve sin avisos:** el depósito y 32 de sus 42 puntos quedan fuera del municipio. Los puntos van de 16.30 a 16.74 N y de −93.42 a −92.89 O, más allá de la caja del INEGI y de la caja del recorte de Valhalla (ver Dudas).
10. `pytest`: 164 pasan. Node: 63 pruebas pasan en los 11 `*.test.mjs`. El motor, los datos y el contrato no cambiaron (diff vacío). Servidor y Valhalla apagados.

## Tabla por parte

| Parte | Qué se hizo | Resultado |
|---|---|---|
| A · Tramo de acceso | `config.js`: `DISTANCIA_ACCESO_MIN_M = 10` y `ACCESO_ANIMACION = { fraccion: 0.015, maximoTotal: 0.25 }`. `animacion.js`: funciones puras `distanciaM`, `accesoDeRuta`, `tramosAcceso`, `relojConAccesos` y `posicionConAcceso`. `mapa.js`: `dibujarRutas` dibuja los tramos primero, sin borde y sin animar el trazo, y devuelve la lista; `recorrerCamiones` usa el reloj con pausas. Leyenda y CSS `.m-acceso`. Pruebas en `pruebas/acceso.test.mjs`. | Commit `d6c487b`. Capturas `t09-solucion-1/2/3.png` y `t09-recorrido-salida.png` (camiones sobre el tramo a las 06:00). |
| B · Aviso de la API | `ejecuciones.py`: `DISTANCIA_AVISO_DEPOSITO_M = 100` y `aviso_deposito(deposito, rutas)` con `localizar`; la tubería lo registra después de validar. `valhalla.py`: `localizar` como función del módulo. En la interfaz, el mismo aviso con `aviso--advertencia` en Resultados (`DISTANCIA_AVISO_DEPOSITO_M` en `config.js`). Pruebas con `/locate` simulado: sobre la calle, 96 m, 200 m, sin calle y modo demo. | Commit `6ad87f2`. Usuario: 1,966 m según `localizar` y 7,442 m según las rutas. **REQUIERE REVISIÓN HUMANA** |
| C · Comprobación | Modo real con el escenario del usuario y con la demo; tooltip «Acceso sin calle: 7,442 m (no entra en distancia ni tiempo)» comprobado; Comparar o cambiar de solución vuelve a dibujar el tramo. | Demo: sin tramo ni aviso. Pruebas en verde. |
| D · Contorno | `valhalla/contorno.ps1` (osmium `tags-filter` ×2 + `export`) y `scripts/contorno_suchiapa.py` (Douglas-Peucker de ~20 m, solo biblioteca estándar). `territorio.js`: `dentroDe` (par-impar, el borde cuenta como dentro, huecos y varias partes), `fueraDe` y `mensajeFuera`. Panel `territorio` (z 350) sin interacción. Anillo `--aviso` en los marcadores de fuera. Leyenda «Suchiapa». Pruebas en `pruebas/territorio.test.mjs`. | Commit `d3bc44d`. Capturas `t09-suchiapa.png`, `t09-punto-en-tuxtla.png` y `t09-escenario-usuario-fuera.png`. |

## Metros en el escenario del usuario
- Depósito en (16.450667, −93.284912).
- Las rutas de las tres soluciones empiezan en (16.466443, −93.217087), a **7,442 m** en línea recta. Es el punto que elige `/route`.
- Algunas rutas salen o regresan por (16.44726, −93.266823), a **1,966 m**. Es la primera arista que da `/locate`. Por eso hay dos tramos en el mapa.
- Ninguno de los dos tramos entra en la distancia ni en el tiempo (TD-23).

## Cómo repetir el contorno
```powershell
powershell -ExecutionPolicy Bypass -File valhalla\contorno.ps1
```
Toma la relación `boundary=administrative` y `name=Suchiapa` (`admin_level=6`) de `valhalla/fuente/mexico-latest.osm.pbf`. Su caja es −93.241 a −93.042 y 16.496 a 16.695, y coincide con la del INEGI que cita `valhalla/README.md` (16°29'–16°42' N, 93°02'–93°15' O). La forma se ve en `t09-suchiapa.png`. No se comparó contra el polígono oficial.

## Diferencias con Figma (05 Resultados, `5:450`)
- En Figma las rutas nacen justo en el icono del depósito; no hay tramo de acceso, porque allí el depósito está sobre la calle. El tramo es nuevo y sigue la regla 2: punteado fino, sin borde, nunca como una ruta.
- Figma no tiene contorno, máscara ni entradas «Acceso al depósito» y «Suchiapa» en la leyenda. Se agregaron con el mismo estilo que las entradas existentes (muestra + texto de 12 px).
- Colores tomados de tokens existentes: `--secundario` (#4d4d4d) en el tramo, `--tenue` (#808080) en el contorno, `--tinta-06` en la máscara y `--aviso` / `--aviso-fondo` en el anillo de fuera. No faltó ningún token.

## Dudas
- **Los dos avisos dan cifras distintas (1,966 y 7,442 m).** `localizar` toma la arista más cercana; `/route` usa otra (la tercera que da `/locate`), quizá porque las cercanas quedan sueltas al recortar el mapa en −93.29: el depósito está a ~0.5 km del borde oeste de la caja. No lo verifiqué. El mensaje de la API dice «las rutas salen desde esa calle», pero en este escenario no es exacto. **REQUIERE REVISIÓN HUMANA**
- **El contrato no tiene avisos**, así que no lo cambié: la API solo deja el aviso en el log (`siruga.api`, nivel WARNING) y la interfaz calcula el suyo con la geometría. El umbral de 100 m está en dos constantes, `ejecuciones.py` y `config.js`, con un comentario que las enlaza. **REQUIERE REVISIÓN HUMANA** (umbrales de 10 y 100 m)
- **D4 pedía que el escenario del usuario se viera sin avisos, y no es así.** El depósito y 32 de 42 puntos caen fuera del municipio, y varios también fuera de la caja de Valhalla (oeste −93.42 y este −92.89). Eso explica los 711 km de la Solución 1. No toqué el escenario. Conviene revisar si es el escenario que se quería.
- **Tooltip del tramo:** una línea de 2 px es difícil de señalar con el ratón, porque SVG no tiene tolerancia. No agregué una línea invisible más gruesa para no ampliar el alcance.
- **Animación:** con `/animate` elegí un movimiento lineal (sigue el ritmo constante del recorrido). Cada hora distinta de salida o regreso con acceso detiene el reloj el 1.5 % de la animación (unos 0.6 s en «Normal»), y entre todas como máximo el 25 %. Con `prefers-reduced-motion` no hay recorrido (como antes) y el tramo se dibuja sin animar.
- **Capturas:** son PNG convertidos con `System.Drawing` de PowerShell (no hay Pillow), a 800 px de ancho, que es lo que da el panel del navegador. Para cargar el escenario en la app copié el archivo de forma temporal en `frontend/` y lo borré al terminar; la sesión se inyectó en `sessionStorage`.
- **Valhalla ya estaba encendido** al empezar; lo dejé detenido (`docker compose stop`), como pide la regla 7.

## Skills
- `/ponytail` (full) en todo el trabajo.
- `/figma-design-to-code`: leí `5:450` (captura y estructura). No hubo assets nuevos que bajar.
- `/animate`: decisión del tramo en el recorrido (propósito: continuidad espacial; reloj detenido; movimiento lineal).
- `/improve-animations`, solo sobre este cambio: sin hallazgos y sin planes.
- `/figma-code-connect`: la leyenda (`5:752`) no tiene componentes publicados, así que no hay nada que conectar.
- `/ui-ux-pro-max` y `/impeccable`: **no se ejecutaron**. No hubo pantalla ni componente nuevo; se reutilizaron `.aviso--advertencia`, `.leyenda` y los tokens existentes.

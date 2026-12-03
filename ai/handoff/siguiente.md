# Tarea 10 · Cobertura del mapa y puntos identificables

**Estado:** lista
**Escrita:** 2026-12-02 · sesión de diseño
**Rama:** `development`. Copia principal, sin worktree. Si `origin/main` tiene commits que `development` no tiene, haz `git merge origin/main` antes de empezar. Sin push.
**Grafo:** 2.5 (**no lo edites**) · **Contrato:** `ai/contrato.md` v1.2 (**no lo edites**; si una parte lo necesita, no lo cambies: anótalo en «Dudas»)
**Skills:** `/ponytail` (nivel full). Interfaz: las de CLAUDE.md (regla 8) que existan en la sesión, en especial `/animate` y `/improve-animations` para la Parte E; las que no existan, hazlas a mano y dilo.
**Dispositivo:** necesita Valhalla para comprobar (Windows con Docker Desktop). Reconstruir los tiles puede tardar: mide cuánto y repórtalo.

**No cambia el algoritmo, el contrato ni la forma de calcular.** Cambia qué mapa usa Valhalla (A), qué puntos se aceptan (B) y cómo se ven los puntos y los camiones (C, D, E).

## El problema (medido por el chat de diseño)
- En `datos/siruga-escenario-2026-12-03.json` **18 de 42 puntos** caen fuera del recorte de Valhalla (oeste −93.29, sur 16.44, este −92.99, norte 16.74; municipio + ~4 km). Los más lejanos: P34 (15.0 km fuera), P22 (14.3), P09 (10.9), P16 (10.3), P23 (9.9). Medido en línea recta, no con Valhalla.
- Valhalla no falla: manda cada punto a la calle más cercana **dentro del recorte**. Entonces distancia, tiempo y costo se calculan hasta esa calle y no hasta el punto real: **los totales salen más bajos de lo que serían**.
- Al depósito le pasa igual: está a ~0.5 km del borde oeste del recorte y Valhalla lo manda a una calle a 7.4 km (reporte 09). Probablemente las calles cercanas quedaron cortadas.
- En el mapa solo se colorea el tramo de la ruta: los puntos no se ven de qué camión son, no tienen ID visible y la animación se detiene en ellos sin señal clara. Los 5 estilos de ruta se repiten con 9 o más camiones.

## Lectura obligatoria
`CLAUDE.md`, `ai/prompt-universal.md`, `ai/README.md`, `SIRUGA_grafo_conocimiento.json` (TD-23, BC-R15, zona y `visual_direction`), `ai/contrato.md`, `valhalla/README.md`, `valhalla/preparar.ps1`, `valhalla/contorno.ps1`, `docs/` sobre el mapa, `ai/handoff/historial/reporte-09.md` y Figma `5:450` (Resultados) con `/figma-design-to-code`. Lee Figma directamente, no solo imágenes.

## Reglas
1. Ningún resultado del motor cambia para un escenario que ya estaba dentro de la zona (diff vacío en `backend/siruga/genetico`, `datos/` y contrato). El **escenario del usuario sí cambiará** sus distancias y costos en la Parte A: es lo esperado y se reporta antes/después.
2. Colores: solo tokens existentes; si falta uno, dilo en «Dudas».
3. Valores con nombre en `config.js` / constantes de Python; sin números mágicos.
4. Servidores y Valhalla apagados al terminar.

## Parte A · Que Valhalla cubra la zona de trabajo
1. Calcula el rectángulo que contiene **todos los puntos y el depósito** de `datos/siruga-escenario-2026-12-03.json` más un margen de 3 km, y únelo con el recorte actual. La zona de trabajo es **Suchiapa con margen y el área de ese escenario** (hasta Tuxtla y Chiapa de Corzo); no abarques más.
2. `preparar.ps1` debe aceptar la caja con `-Caja`; su valor por defecto pasa a la nueva (sigue como parámetro). Reconstruye los tiles (`-Reconstruir`) y **mide el tiempo y el tamaño** en disco. Si la reconstrucción pasa de 30 min o el límite de matriz (`max_matrix_location_pairs`) no alcanza para 100×100, dilo y no lo subas sin anotarlo.
3. Actualiza `valhalla/README.md` con la caja nueva y cómo repetirla.
4. Con el escenario del usuario: corre la Solución 1 y reporta **antes y después** distancia total, tiempo y costo, y los metros del depósito a su calle (`localizar` y desde la geometría). Debe bajar de 7,442 m, o explica por qué no.

## Parte B · Bloquear lo que Valhalla no cubre
1. La API conoce la caja de Valhalla (una sola constante o leída de la configuración que ya use `valhalla/`; no la dupliques en tres lugares). Antes de calcular la matriz, en `validar`/tubería: si el depósito o algún punto cae **fuera de la caja**, devuelve el problema con la forma que ya usan los demás (id del punto y «fuera del mapa de Valhalla») y no ejecutes. Reutiliza lo de la Tarea 05 Parte D (puntos no ubicables).
2. Estar fuera de **Suchiapa** sigue siendo solo aviso (Parte D de la Tarea 09). Distingue en el texto: «fuera de Suchiapa (aviso)» y «fuera del mapa de Valhalla (no se puede calcular)».
3. La interfaz bloquea «Ejecutar» y marca esos puntos con el mismo anillo, con el mensaje del problema. Pruebas de `pytest` (sobre la caja, en el borde, fuera) y de Node.

## Parte C · Tramo de acceso en cada punto
1. Misma lógica y mismo estilo que el tramo del depósito (Tarea 09): si la ruta pasa a más de `DISTANCIA_ACCESO_MIN_M` del marcador de una parada, dibuja un tramo punteado recto entre el marcador y el punto de la geometría más cercano. Función pura en `animacion.js` o donde ya estén `accesoDeRuta`/`tramosAcceso`, reutilizando lo que haya; no cambies el contrato ni la geometría.
2. Tooltip: «Acceso sin calle: X m» (no entra en distancia ni tiempo). En la animación, el camión cruza el tramo igual que en el depósito.
3. Cuenta en el reporte cuántas paradas del escenario del usuario tienen tramo, antes y después de la Parte A.

## Parte D · Cada punto, de qué camión es
1. Al cambiar de solución o camión en la lista, **resalta ese camión** (su ruta y sus puntos al 100 %; lo demás, atenuado) al pasar el ratón o con el foco del teclado sobre su tarjeta o su etiqueta «V#». Sin animación larga: transición de opacidad de 150 ms; con `prefers-reduced-motion`, sin transición.
2. Con 9 camiones o más, los 5 estilos se repiten. Define un criterio para distinguirlos que no use color nuevo: por ejemplo, la etiqueta «V#» siempre visible y el resalte de arriba. Si propones otra cosa (una variante de trazo), justifícala en «Dudas»; no inventes colores.

## Parte E · Puntos coloreados e identificados en todo el proceso
Pedido por el usuario: *«que en las rutas se coloreen todos los puntos… y que se muestren con su ID para identificarlos desde la carga de puntos hasta el trazado final».*
1. **ID visible en todos los puntos**, todo el tiempo: al colocarlos, al cargar un escenario, en el mapa con resultados y durante la animación. Etiqueta pequeña (`P07`) junto al marcador, Geist Mono de 10–11 px, con halo claro para leerse sobre el mapa y las rutas. Debe poder leerse con 42 puntos; si a un zoom bajo se solapan, oculta las etiquetas por debajo de `ZOOM_ETIQUETAS` (constante en `config.js`) y dilo. No bloquea clics ni tooltips.
2. **Antes de ejecutar:** marcador neutro (como hoy) más su ID. El punto fuera de Suchiapa o de Valhalla conserva su anillo de aviso.
3. **Con resultados:** cada punto lleva el **relleno y el borde del estilo de su camión** (los mismos que la ruta), no solo el tramo de la ruta. La clase `r0…r4` que ya existe en `mapa.js` es el punto de partida. Un punto sin atender, si lo hubiera (no debería), se ve neutro con un aviso y se reporta.
4. **En la animación:** cuando el camión llega a una parada, ese punto pasa de «pendiente» (contorno) a «atendido» (relleno del color del camión). Pulso corto de 200 ms con `ease-out` sobre `transform`/`opacity`; con `prefers-reduced-motion`, cambio sin pulso. Al «Repetir recorrido» vuelven a pendiente. Debe verse con exactitud en qué punto se detiene el camión (`/animate`: propósito = estado y continuidad espacial).
5. El tooltip del punto ya dice «V# · parada k de n»; agrega la hora de llegada que ya exista en los datos, sin cálculos nuevos.
6. Revisa los marcadores de las otras vistas (Escenario, Comparar) para que el ID y el color sean consistentes.

## Parte F · Comprobación
1. Con `SIRUGA_MODO=real` y el escenario del usuario (42 puntos): capturas de las Soluciones 1, 2 y 3 en `ai/handoff/capturas/t10-*.png`, con zoom suficiente para leer los IDs y ver los colores de los puntos; una del recorrido a mitad (puntos atendidos y pendientes); una con el resalte de un camión; una con un punto fuera de la caja bloqueado.
2. La demo sigue igual: sin avisos ni tramos nuevos y mismos resultados.
3. `pytest` y todos los `*.test.mjs` en verde; pruebas nuevas de la caja (B), del tramo de acceso por punto (C) y del estado «atendido» (E, función pura de qué puntos ya atendidos a tiempo t).
4. Servidores y Valhalla apagados; `git diff` vacío en motor, `datos/` y contrato.

## Paso final · Reporte
- Commits sin coautores y sin `push`: `feat(valhalla): cubre la zona del escenario del usuario`, `feat(api): bloquea puntos fuera del mapa de Valhalla`, `feat(interfaz): acceso a cada punto y resalte por camión`, `feat(interfaz): puntos con ID y color de su camión`, `docs(handoff): reporte tarea 10`.
- `ai/handoff/reporte.md` (resumen de 10 líneas, tabla por parte A–F, **antes y después** de distancia/tiempo/costo y de los metros del depósito en el escenario del usuario, tiempo y tamaño de la reconstrucción de tiles, diferencias con Figma, dudas, skills), copia a `historial/reporte-10.md`, **Estado** «hecha». «REQUIERE REVISIÓN HUMANA» junto a la caja de Valhalla, los umbrales y la regla de bloqueo.

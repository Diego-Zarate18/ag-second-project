# SIRUGA · Diseño

Dirección aprobada: **«Cristal + camiones isométricos»** (grafo `visual_direction`, 2026-11-26).
Las fuentes de verdad son:

- el archivo de Figma `wKo4YY7ojVWUc3SnUS6O9q`, página «SIRUGA · Vistas»,
- las capturas de `docs/diseno/`.

Los tokens viven en `frontend/css/tokens.css`.

## Base

- Minimalismo claro.
- El mapa ocupa toda la pantalla.
- La barra superior, los paneles, la gráfica y las indicaciones flotan como **vidrio esmerilado**:
  - fondo blanco al 62 %,
  - desenfoque de 28 px,
  - borde blanco al 90 %,
  - sombra `0 12 32` al 10 %.
- Mapa: Esri Light Gray Canvas (gris claro, sin llave de API), con la atribución visible. CARTO Positron se descartó porque ahora exige llave. Se cambia en
  `frontend/config.js`.

## Color

| Token | Valor | Uso |
|---|---|---|
| tinta | `#0F0F0F` | Texto, botón primario, ruta 2 |
| lima | `#C7FF2E` | **Solo como relleno con texto negro**: selección, paso actual, ruta 1, avance |
| grafito | `#2E2E2E` | Barras de tráfico, hover del primario |
| secundario | `#4D4D4D` | Texto secundario (contraste ≥ 4.5:1) |
| tenue | `#808080` | Series secundarias de la gráfica |
| tarjeta | `#F2F2EE` | Tarjetas y bloques |
| soporte | `#E8E8E3` | Fondo de la ilustración del camión y chips |
| error / fondo | `#B42318` / `#FEE4E2` | Sin solución, servicio caído |
| aviso / fondo | `#93370D` / `#FEF0C7` | Escenario imposible, problemas de revisión |

Nunca se usa texto lima sobre un fondo claro.

## Tipografía

- **Geist** para toda la interfaz.
- **Geist Mono** solo para cifras: horas, kg, km, montos, coordenadas y aptitud.

| Estilo | Tamaño / interlínea / peso |
|---|---|
| Título/Pantalla | 26/32, 600 |
| Sección | 15/20, 600 |
| Cuerpo | 13/18 |
| Etiqueta | 12/16, 500 |
| Número/Grande | 20/26, 600 |
| Número/Campo (mono) | 14/20, 500 |

## Forma

- Radios:

  | Elemento | Radio |
  |---|---|
  | paso | 9 |
  | control | 11 |
  | selector | 12 |
  | aviso | 14 |
  | bloque | 16 |
  | barra | 18 |
  | tarjeta de camión | 20 |
  | panel | 22 |
  | diálogo | 24 |

- Botones de 38 px de alto.
- Foco: anillo lima de 3 px con borde tinta, visible en todo control.
- **Tarjeta de camión:**
  - radio 20, relleno `#F2F2EE`;
  - camión isométrico (lima y negro) en un recuadro de 64 × 56 (46 × 40 en las filas);
  - el ancho del camión crece con la capacidad: `ancho = caja × 0.8 × (cap / capMáx)^0.37`.

## Mapa

- Rutas de 5 px con borde de 10 px.
- Paradas de 12 px; el depósito es un marcador propio.
- Estilos de ruta:

  | Ruta | Estilo |
  |---|---|
  | 1 | lima con borde negro |
  | 2 | negra con borde blanco |
  | 3 | gris punteada |
  | 4 (propuesta) | blanca con borde tinta, punteada fina |
  | 5 (propuesta) | grafito con borde lima |

- Cada ruta lleva una etiqueta «V#». Las rutas no dependen solo del color.

## Movimiento

| Elemento | Animación |
|---|---|
| Paneles e indicaciones | Entran en ~200 ms con `cubic-bezier(0.16, 1, 0.3, 1)` (desplazamiento y opacidad) |
| Diálogos | Entran en 220 ms y salen en 160 ms |
| Rutas | Se «dibujan» en 400 ms al cambiar de solución |
| Barra de progreso | Avanza con `transform: scaleX` |
| Pastilla «En vivo» | Pulsa |

- **Sin animación:**
  - escribir,
  - agregar o mover puntos,
  - cada actualización de la gráfica en vivo (`update('none')`).
- Solo se anima `transform` y `opacity`. La única excepción es `stroke-dashoffset` para dibujar la
  ruta.
- Todo respeta `prefers-reduced-motion`.

## Accesibilidad

- Contraste de texto ≥ 4.5:1.
- Todos los campos tienen etiqueta visible; los errores van debajo del campo y se enlazan con
  `aria-describedby`.
- Diálogos:
  - `role="alertdialog"` para errores y `dialog` para Comparar;
  - foco atrapado;
  - `Esc` los cierra;
  - el foco vuelve a donde estaba.
- El avance se anuncia cada 25 % en una región `aria-live`, no en cada generación.
- Los botones de solo icono llevan `aria-label`.
- Los deslizadores de peso son `<input type="range">`, así que funcionan con teclado.
- Ancho objetivo ≥ 1280 px. No hay versión móvil.

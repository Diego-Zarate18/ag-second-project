# Método de trabajo (ai/)

Dos chats: un **chat de diseño** (Claude, decide y escribe tareas) y **Claude Code** (implementa).

```text
ai/
  contrato.md          datos entre motor, API e interfaz (solo lectura para Claude Code)
  prompt-universal.md  el único prompt que se envía a Claude Code
  handoff/
    siguiente.md       tarea actual
    reporte.md         reporte de Claude Code al terminar
    proximas/          tareas siguientes, listas para promover
    historial/         tareas y reportes terminados
    capturas/          capturas de validación (no se versionan)
```

## Ciclo
1. Se envía el prompt universal a Claude Code.
2. Claude Code hace `siguiente.md`, escribe `reporte.md` y hace commit.
3. El chat de diseño valida el reporte; la persona valida visualmente.
4. Si hay correcciones, se anotan en `siguiente.md` y se repite.
5. Al aprobar: el reporte y la tarea van a `historial/`, y la siguiente de `proximas/` pasa a
   `siguiente.md`.

## Orden
- **Tarea 01** Sistema: contrato, Valhalla, API en modo demo, 8 vistas.
- **Tarea 02** Algoritmo e integración (para el compañero; solo manda el prompt universal). Hecha.
- **Tarea 03** Tres mejores soluciones distintas, hora de llegada, gráficas y animación de camiones. Hecha.
- **Tarea 04** Flujo de la interfaz: inicio vacío, camiones con tipo, paneles ajustables y velocidad de animación. Hecha (con ronda de correcciones).
- **Tarea 05** Cierre: gráfica de aptitud legible, demo calibrada (RA-22), casos límite con Valhalla, limpieza y experimento de sensibilidad (torneo y penalización).
- **Tarea 06** Gráfica de aptitud: separar Mejor y Promedio con el eje, sin tocar los datos.
- **Tarea 06b** Gráfica de aptitud con eje partido en dos bandas (la Peor visible en su banda), sin tocar los datos.
- **Tarea 07** Medir por qué las tres mejores soluciones se parecen; documentado en `docs/diversidad-de-soluciones.md`.
- **Tarea 08** Opción A de la Tarea 07: archivo de 300 y mínimo de puntos movidos del 20 %; «después» en `docs/diversidad-de-soluciones.md`.
- **Tarea 09** Las rutas salen y regresan al marcador del depósito (tramo de acceso y aviso si está lejos de la calle; TD-23). Hecha.
- **Tarea 10** Cobertura del mapa de Valhalla, bloqueo de puntos fuera, acceso por punto, resalte por camión y puntos con ID y color. Hecha.
- **Tarea 11** Botón de comparar con una sola solución y calles de Suchiapa con la distancia a la calle al colocar puntos. Hecha.
- **Tarea 12** Medir por qué con más puntos las soluciones se parecen más (solo medición y documento).

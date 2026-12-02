# SIRUGA · Producto

Este documento resume lo que ya está decidido en el grafo (`SIRUGA_grafo_conocimiento.json`) y en
`docs/diseno/`. No propone cambios.

## Qué es

SIRUGA (Sistema Inteligente de Rutas Urbanas mediante Algoritmos Genéticos) planea la recolección
de basura de un día en Suchiapa, Chiapas. Decide tres cosas:

- qué camiones salen,
- a qué hora sale cada uno,
- qué ruta sigue cada uno.

Busca el mejor equilibrio entre tiempo de recorrido, costo y distancia, y toma en cuenta el tráfico
de cada franja horaria. Todos los camiones salen del depósito y regresan a él, que también es el
sitio de descarga.

## Para quién

- **Quien planea las rutas** en el ayuntamiento o en la empresa de limpia. Conoce las calles y la
  flota, pero no tiene por qué saber de algoritmos.
- **El equipo del proyecto escolar**, que necesita ver y explicar cómo trabaja el algoritmo
  genético.

## Flujo (8 vistas)

1. **Escenario.** Coloca el depósito y los puntos de recolección en el mapa, cada uno con sus kg
   estimados.
2. **Flota y jornada.**
   - Camiones: capacidad, costos y consumo.
   - Jornada: ventana de salidas, cierre e intervalo.
   - Tráfico por franja y costos generales.
3. **Algoritmo.** Ajusta los pesos de los objetivos y los parámetros del algoritmo genético. Revisa
   el escenario antes de ejecutar.
4. **Ejecución en vivo.** Muestra las fases, el avance por generación y la gráfica de aptitud. Las
   rutas aparecen solo al terminar.
5. **Resultados.** Muestra hasta 3 soluciones distintas, sus totales, los camiones enviados y las
   rutas por calle.
6. **Comparar.** Pone las soluciones lado a lado y resalta el mejor valor de cada indicador.
7. **Escenario imposible.** Lista los problemas y lleva a donde se corrige cada uno.
8. **Sin solución válida.** Muestra qué regla rompe la mejor solución y qué intentar. El mismo
   diálogo sirve cuando no responde el servicio de rutas (Valhalla).

## Principios

- **Honestidad con los datos.**
  - No se inventan distancias ni rutas: sin Valhalla no hay resultado.
  - Una solución que rompe una regla no se muestra como resultado.
- **Un error siempre ofrece una salida:** cada problema lleva a un botón que abre el lugar donde se
  corrige.
- **El mapa es el protagonista.** Los paneles flotan sobre él y nunca lo tapan por completo.
- **Nada se pierde.**
  - Al recargar la página, una ejecución en curso continúa.
  - El escenario se puede guardar y cargar como JSON.

## Fuera de alcance (Tarea 01)

Quedan fuera de esta tarea:

- cancelar una ejecución,
- base de datos,
- usuarios y autenticación,
- versión móvil (el ancho mínimo es 1280 px).

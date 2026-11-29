# SIRUGA · Reglas para Claude Code

**SIRUGA** (Sistema Inteligente de Rutas Urbanas mediante Algoritmos Genéticos) optimiza rutas de
recolección de basura en Suchiapa (TD-CVRP, algoritmo genético). Backend FastAPI + Python,
frontend HTML/JS plano con Leaflet y Chart.js, Valhalla propio en Docker. Proyecto de Fundamentos
de IA (UPChiapas).

## Dónde está todo
- `SIRUGA_grafo_conocimiento.json` — especificación completa (modelo, reglas, algoritmo). Solo lectura.
- `ai/contrato.md` — contrato de datos entre motor, API e interfaz. Solo lectura.
- `ai/handoff/siguiente.md` — **la tarea que debes hacer ahora.**
- `ai/handoff/reporte.md` — donde escribes el reporte al terminar.
- Figma (https://www.figma.com/design/wKo4YY7ojVWUc3SnUS6O9q/SIRUGA) — fuente de verdad visual; léelo con el MCP de Figma. `docs/diseno/` son capturas de respaldo.

## Reglas
1. Lee `ai/handoff/siguiente.md` completo y haz **solo** lo que pide. Sin ampliar el alcance.
2. Trabaja en la rama `development`. Commits `tipo(ámbito): descripción` en español, sin mencionar
   IA ni coautores. **Nunca `git push`.**
3. No edites el grafo ni `ai/contrato.md`. Si algo no cuadra, decide lo más simple y anótalo en
   «Dudas» del reporte.
4. Sin dependencias nuevas salvo que la tarea lo permita o sea imprescindible (justifícalo).
5. Nada de valores fijos en el código que deban salir del escenario.
6. Pruebas con `pytest` deben pasar antes de reportar. Si no puedes ejecutar algo, dilo.
7. No dejes servidores ni contenedores corriendo al terminar.
8. Usa `/ponytail` en nivel full siempre. Para interfaz son obligatorias `/ui-ux-pro-max`, `/impeccable`, `/animate`, `/improve-animations`, `/figma-design-to-code` y, al cerrar, `/figma-code-connect`.
9. Mensajes al usuario en español claro y simple.
10. Marca «REQUIERE REVISIÓN HUMANA» en el reporte en: carga de archivos, contrato, Docker/Valhalla,
    costos, factibilidad y decodificador de salida.

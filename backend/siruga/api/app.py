"""API de SIRUGA (F5): endpoints de ai/contrato.md §6 y la interfaz estática.

Se ejecuta desde ``backend/``::

    uvicorn siruga.api.app:app --reload

``SIRUGA_MODO=demo`` (por defecto) usa el motor de mentira y rutas en línea recta, sin Docker.
``SIRUGA_MODO=real`` usa ``siruga.motor`` (Tarea 02) y Valhalla.
"""

from __future__ import annotations

import importlib
import json
import logging
import os
from pathlib import Path

from fastapi import FastAPI, Header, HTTPException
from fastapi.responses import JSONResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles

from siruga import motor_demo, valhalla
from siruga.api.ejecuciones import Registro, problemas_previos
from siruga.api.eventos import formato_sse
from siruga.contrato import Escenario, RespuestaEjecucion, RespuestaValidar, Salud

RAIZ = Path(__file__).resolve().parents[3]
FRONTEND = RAIZ / "frontend"
# Ejemplo de «Cargar ejemplo»: en modo real, la demo con calles reales; en demo, el del motor de mentira
# (su resultado fijo usa esos ids).
EJEMPLOS = {"demo": RAIZ / "datos" / "ejemplo_escenario.json", "real": RAIZ / "datos" / "demo_suchiapa.json"}
MODOS = ("demo", "real")
MENSAJE_SIN_MOTOR = (
    "El modo real necesita el motor de optimización (backend/siruga/motor.py, Tarea 02), que todavía "
    "no existe. Arranca con SIRUGA_MODO=demo para usar el motor de demostración."
)

log = logging.getLogger("siruga.api")


class MotorNoDisponible(Exception):
    pass


class Estaticos(StaticFiles):
    """La interfaz con ``Cache-Control: no-cache``: el navegador revalida con ETag en cada carga (304 si no
    cambió) y no se queda con un ``config.js`` viejo (Tarea 05, Parte E)."""

    def file_response(self, *args, **kwargs):
        respuesta = super().file_response(*args, **kwargs)
        respuesta.headers["Cache-Control"] = "no-cache"
        return respuesta


def cargar_piezas(modo: str):
    """Devuelve (motor, rutas) según el modo."""
    if modo == "demo":
        return motor_demo, motor_demo.RutasDemo()
    try:
        motor = importlib.import_module("siruga.motor")
    except ModuleNotFoundError as error:
        if error.name == "siruga.motor":
            raise MotorNoDisponible(MENSAJE_SIN_MOTOR) from None
        raise
    return motor, valhalla


def crear_app(modo: str | None = None) -> FastAPI:
    modo = (modo or os.environ.get("SIRUGA_MODO") or "demo").lower()
    if modo not in MODOS:
        raise SystemExit(f"SIRUGA_MODO debe ser 'demo' o 'real' (recibí '{modo}').")

    app = FastAPI(title="SIRUGA", version="1")
    app.state.modo = modo
    app.state.registro = Registro()
    try:
        cargar_piezas(modo)
    except MotorNoDisponible as error:
        log.error("%s", error)

    def piezas():
        try:
            return cargar_piezas(modo)
        except MotorNoDisponible as error:
            raise HTTPException(status_code=503, detail=str(error)) from None

    def buscar(id_ejecucion: str):
        ejecucion = app.state.registro.obtener(id_ejecucion)
        if ejecucion is None:
            raise HTTPException(status_code=404, detail="No existe esa ejecución.")
        return ejecucion

    @app.get("/api/salud", response_model=Salud)
    def salud():
        return {"api": "ok", "valhalla": "ok" if valhalla.ClienteValhalla(timeout=2).estado() else "no_disponible",
                "modo": app.state.modo}

    @app.get("/api/ejemplo")
    def ejemplo():
        datos = json.loads(EJEMPLOS[modo].read_text(encoding="utf-8"))
        return Escenario.model_validate(datos).model_dump(mode="json")

    @app.post("/api/validar", response_model=RespuestaValidar)
    def validar(escenario: Escenario):
        motor, rutas = piezas()
        problemas = problemas_previos(escenario.model_dump(mode="json"), motor, rutas)
        return {"ok": not problemas, "problemas": problemas}

    @app.post("/api/ejecuciones", status_code=202, response_model=RespuestaEjecucion)
    def crear_ejecucion(escenario: Escenario):
        motor, rutas = piezas()
        datos = escenario.model_dump(mode="json")
        problemas = problemas_previos(datos, motor, rutas)
        if problemas:
            return JSONResponse(status_code=422, content={"problemas": problemas})
        return {"id": app.state.registro.iniciar(datos, motor, rutas).id}

    @app.get("/api/ejecuciones/{id_ejecucion}/eventos")
    def eventos(id_ejecucion: str, last_event_id: str | None = Header(default=None)):
        ejecucion = buscar(id_ejecucion)
        desde = int(last_event_id) if last_event_id and last_event_id.isdigit() else 0
        flujo = (formato_sse(evento) for evento in ejecucion.canal.seguir(desde))
        return StreamingResponse(flujo, media_type="text/event-stream",
                                 headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})

    @app.get("/api/ejecuciones/{id_ejecucion}/resultado")
    def resultado(id_ejecucion: str):
        ejecucion = buscar(id_ejecucion)
        if not ejecucion.terminada:
            raise HTTPException(status_code=409, detail="La ejecución aún no termina.")
        if ejecucion.resultado is None:
            raise HTTPException(status_code=409, detail="La ejecución terminó con error; no hay resultado.")
        return ejecucion.resultado

    if FRONTEND.is_dir():
        app.mount("/", Estaticos(directory=FRONTEND, html=True), name="frontend")
    return app


app = crear_app()

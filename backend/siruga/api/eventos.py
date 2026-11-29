"""Canal de eventos SSE de una ejecución (contrato §5).

Guarda todos los eventos en orden, con ``id`` consecutivo desde 1, para que una conexión nueva
pueda recibirlos desde el principio (o desde ``Last-Event-ID``) y recargar la página no pierda el
avance. Se cierra con ``terminado`` o ``error``.
"""

from __future__ import annotations

import json
import threading
from collections.abc import Iterator

EVENTOS_FINALES = ("terminado", "error")
# Comentario SSE para mantener viva la conexión mientras el motor no publica nada.
LATIDO = ": latido\n\n"
SEGUNDOS_ENTRE_LATIDOS = 15.0


class CanalEventos:
    def __init__(self) -> None:
        self._eventos: list[dict] = []
        self._cerrado = False
        self._condicion = threading.Condition()

    @property
    def cerrado(self) -> bool:
        with self._condicion:
            return self._cerrado

    @property
    def eventos(self) -> list[dict]:
        with self._condicion:
            return list(self._eventos)

    def publicar(self, tipo: str, datos: dict) -> None:
        with self._condicion:
            if self._cerrado:
                return
            self._eventos.append({"id": len(self._eventos) + 1, "event": tipo, "data": datos})
            self._cerrado = tipo in EVENTOS_FINALES
            self._condicion.notify_all()

    def seguir(self, desde_id: int = 0, espera: float = SEGUNDOS_ENTRE_LATIDOS) -> Iterator[dict | None]:
        """Eventos con ``id > desde_id``, esperando los nuevos; ``None`` = latido. Termina al cerrarse."""
        siguiente = max(desde_id, 0)
        while True:
            with self._condicion:
                if siguiente >= len(self._eventos) and not self._cerrado:
                    self._condicion.wait(timeout=espera)
                pendientes = self._eventos[siguiente:]
                cerrado = self._cerrado
            if pendientes:
                yield from pendientes
                siguiente += len(pendientes)
            elif cerrado:
                return
            else:
                yield None


def formato_sse(evento: dict | None) -> str:
    if evento is None:
        return LATIDO
    datos = json.dumps(evento["data"], ensure_ascii=False, separators=(",", ":"))
    return f"id: {evento['id']}\nevent: {evento['event']}\ndata: {datos}\n\n"

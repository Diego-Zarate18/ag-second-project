"""Motor de optimización de SIRUGA (contrato §7): ``validar`` y ``ejecutar``.

Funciones puras y síncronas: sin red, sin FastAPI y sin archivos.
"""

from __future__ import annotations

from siruga.validacion import validar

__all__ = ["validar"]

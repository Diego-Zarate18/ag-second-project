"""Horas del día y avance por franjas de tráfico (BC-R06, TD-15).

Las horas se manejan como minutos desde las 00:00 (float). ``"24:00"`` vale 1440.
"""

from __future__ import annotations

import math

MINUTOS_DIA = 24 * 60


def minutos(hora: str) -> int:
    """``"HH:MM"`` → minutos desde las 00:00."""
    h, m = hora.split(":")
    return int(h) * 60 + int(m)


def hhmm(valor: float, hacia_arriba: bool = False) -> str:
    """Minutos → ``"HH:MM"``. ``hacia_arriba`` redondea al minuto siguiente (un regreso nunca oculta retraso)."""
    entero = math.ceil(valor - 1e-9) if hacia_arriba else math.floor(valor + 1e-9)
    # shortcut: el contrato solo admite hasta "24:00"; un regreso después de medianoche se muestra
    # como 24:00 y su retraso exacto va en retraso_min.
    entero = min(entero, MINUTOS_DIA)
    return f"{entero // 60:02d}:{entero % 60:02d}"


class Perfil:
    """Perfil de tráfico ya validado: franjas contiguas de 00:00 a 24:00 con factor ≥ 1."""

    def __init__(self, franjas: list[dict]):
        self.fines = [minutos(f["end"]) for f in franjas]
        self.factores = [float(f["factor"]) for f in franjas]

    def avanzar(self, salida: float, base_min: float) -> float:
        """Hora de llegada de un tramo de ``base_min`` minutos en flujo libre que inicia a ``salida``.

        El tramo consume su tiempo base franja por franja: en una franja con factor f, cada minuto
        de reloj avanza 1/f minutos de tiempo base. Así un tramo que cruza el cambio de franja se
        calcula por partes y salir más tarde nunca llega antes (FIFO). Después de 24:00 el perfil
        se repite (día siguiente).
        """
        dia, t = divmod(salida, MINUTOS_DIA)
        restante = base_min
        i = 0
        while True:
            while self.fines[i] <= t:
                i += 1
            capacidad = (self.fines[i] - t) / self.factores[i]  # minutos base que caben en lo que queda de la franja
            if restante <= capacidad:
                return dia * MINUTOS_DIA + t + restante * self.factores[i]
            restante -= capacidad
            t = self.fines[i]
            if i == len(self.fines) - 1:  # fin del día: sigue en la madrugada del día siguiente
                dia, t, i = dia + 1, 0.0, 0

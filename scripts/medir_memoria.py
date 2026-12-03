"""Memoria máxima del proceso al correr el motor una vez (Tarea 13). Solo Windows. No cambia el motor.

    python scripts/medir_memoria.py --escenario scripts/salida/t12/escenario_n69.json --archivo 300
"""
from __future__ import annotations

import argparse
import ctypes
import json
import sys
from ctypes import wintypes
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from medir_cierre import cargar_matrices  # noqa: E402  (también pone backend/ en sys.path)

from siruga import motor  # noqa: E402
from siruga.genetico import algoritmo  # noqa: E402


class _Contadores(ctypes.Structure):
    _fields_ = [("cb", wintypes.DWORD), ("PageFaultCount", wintypes.DWORD), ("PeakWorkingSetSize", ctypes.c_size_t),
                ("WorkingSetSize", ctypes.c_size_t)] + [(n, ctypes.c_size_t) for n in (
                    "QuotaPeakPagedPoolUsage", "QuotaPagedPoolUsage", "QuotaPeakNonPagedPoolUsage",
                    "QuotaNonPagedPoolUsage", "PagefileUsage", "PeakPagefileUsage")]


def pico_mb() -> float:
    c = _Contadores()
    c.cb = ctypes.sizeof(c)
    k32, ps = ctypes.WinDLL("kernel32"), ctypes.WinDLL("psapi")
    k32.GetCurrentProcess.restype = wintypes.HANDLE
    ps.GetProcessMemoryInfo.argtypes = [wintypes.HANDLE, ctypes.POINTER(_Contadores), wintypes.DWORD]
    assert ps.GetProcessMemoryInfo(k32.GetCurrentProcess(), ctypes.byref(c), c.cb)
    return c.PeakWorkingSetSize / 2**20


p = argparse.ArgumentParser()
p.add_argument("--escenario", required=True)
p.add_argument("--archivo", type=int, required=True)
p.add_argument("--semilla", type=int, default=1)
a = p.parse_args()
esc = json.loads(Path(a.escenario).read_text(encoding="utf-8"))
mats, _ = cargar_matrices(a.escenario, None, "http://localhost:8002")
base = pico_mb()  # con las matrices ya cargadas: lo que cuesta el motor es la diferencia
algoritmo.TAMANO_ARCHIVO_CANDIDATAS = a.archivo
r = motor.ejecutar(esc, mats, semilla=a.semilla)
print(f"archivo {a.archivo}: {len(r['soluciones'])} soluciones, pico {pico_mb():.0f} MB (antes del motor {base:.0f} MB)")

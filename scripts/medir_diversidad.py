"""Mide por qué las tres mejores soluciones se parecen (Tarea 07, partes A a D). No cambia el motor.

Todo se sustituye solo en memoria y se restaura al terminar (como ``sensibilidad.py``):
``TAMANO_ARCHIVO_CANDIDATAS`` (partes A a C), ``PROPORCION_HEURISTICA`` y un espía de la población (parte D).
La búsqueda no depende del tamaño del archivo, así que cada (archivo, semilla) se corre una vez y los
mínimos se prueban sobre sus candidatas con ``motor.elegir_mejores``.

Uso, desde la raíz del repositorio:

    python scripts/medir_diversidad.py --escenario datos/siruga-escenario-2026-12-03.json --valhalla http://localhost:8002 \
        --partes ABC --salida ai/handoff/historial/medicion-07.md
    python scripts/medir_diversidad.py --escenario ... --valhalla ... --partes D --salida scripts/salida/medicion-07-D.md
"""
from __future__ import annotations

import argparse
import itertools
import json
import statistics as st
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from medir_cierre import cargar_matrices  # noqa: E402  (también pone backend/ en sys.path)
from medir_parecido import archivo_en_memoria  # noqa: E402

from siruga import motor  # noqa: E402
from siruga.diversidad import mismo_reparto, puntos_movidos, tramos_compartidos  # noqa: E402
from siruga.genetico import algoritmo  # noqa: E402

ARCHIVOS = (30, 100, 300)
MINIMOS = (3, 5, 8, 10, 13)
GENERACIONES_D = (1, 15, 50, 150, 300, 600)
CUBETAS = (("1", 1, 1), ("2", 2, 2), ("3", 3, 3), ("4", 4, 4), ("5–9", 5, 9), ("≥ 10", 10, 10**9))


def correr(escenario: dict, matrices: dict, semilla: int, archivo: int) -> dict:
    """Una corrida con el archivo dado: candidatas (todas, ordenadas), soluciones elegidas con ``min_puntos_movidos`` y tiempo."""
    capturadas: list[dict] = []
    elegir = motor.elegir_mejores

    def espia(candidatas, minimo):
        capturadas[:] = candidatas
        return elegir(candidatas, minimo)

    motor.elegir_mejores = espia
    try:
        inicio = time.perf_counter()
        with archivo_en_memoria(archivo):
            resultado = motor.ejecutar(escenario, matrices, semilla=semilla)
        segundos = time.perf_counter() - inicio
    finally:
        motor.elegir_mejores = elegir
    return {"candidatas": list(capturadas), "soluciones": resultado["soluciones"], "segundos": segundos}


def pares(sols: list[dict]) -> list[tuple[int, int, int]]:
    """(puntos movidos, tramos compartidos, total de tramos) por cada par de soluciones."""
    return [(puntos_movidos(a, b), *tramos_compartidos(a, b)) for a, b in itertools.combinations(sols, 2)]


def tabla(cabeza: list[str], filas: list[list]) -> list[str]:
    return ["| " + " | ".join(cabeza) + " |", "|" + "---|" * len(cabeza)] + ["| " + " | ".join(map(str, f)) + " |" for f in filas] + [""]


def partes_abc(escenario, matrices, semillas, salida: list[str]) -> None:
    corridas = {}
    for archivo, semilla in itertools.product(ARCHIVOS, semillas):
        corridas[archivo, semilla] = correr(escenario, matrices, semilla, archivo)
        print(f"archivo {archivo} semilla {semilla}: {corridas[archivo, semilla]['segundos']:.0f} s", file=sys.stderr, flush=True)

    # ---- A
    salida += ["## Parte A · Qué hay en el archivo hoy (archivo 30)", ""]
    filas_a, hist = [], []
    for s in semillas:
        c = corridas[30, s]["candidatas"]
        mejor = c[0]
        mov = [puntos_movidos(mejor, x) for x in c[1:]]
        hist += mov
        trozos = [tramos_compartidos(mejor, x)[0] for x in c[1:]]
        apt = [x["aptitud"] for x in c]
        filas_a.append([s, len(c), min(mov), st.median(mov), max(mov), f"{min(trozos)}–{max(trozos)}/{tramos_compartidos(mejor, mejor)[1]}",
                        f"{apt[0]:.4f} → {apt[-1]:.4f}"])
        sels = motor.elegir_mejores(c, 3)
        salida_s = [[x["rango"], f"{x['aptitud']:.4f}", x["totales"]["camiones_enviados"]] for x in sels]
        filas_a[-1].append("; ".join(f"S{r}: {a} ({k} cam.)" for r, a, k in salida_s))
        filas_a[-1].append(", ".join(f"{puntos_movidos(a, b)}" for a, b in itertools.combinations(sels, 2)) or "—")
    salida += ["Repartos distintos al final = candidatas del archivo (guarda una por reparto).", ""]
    salida += tabla(["Semilla", "Repartos distintos", "Mín. movidos", "Mediana", "Máx.", "Tramos compartidos con la mejor",
                     "Aptitud mejor → última", "Las 3 elegidas (aptitud, camiones)", "Movidos entre pares (1–2, 1–3, 2–3)"], filas_a)
    salida += ["Cuántas candidatas (de las 5 semillas juntas, sin la mejor) mueven N puntos frente a la mejor:", ""]
    salida += tabla([n for n, _, _ in CUBETAS], [[sum(lo <= m <= hi for m in hist) for _, lo, hi in CUBETAS]])

    # ---- B
    salida += ["## Parte B · Archivo × mínimo", "",
               "Por combinación: soluciones que salen (n), pérdida de aptitud de la 2 y la 3 frente a la 1 (%), puntos movidos entre "
               "pares (1–2, 1–3, 2–3), tramos compartidos y tiempo. «S1 igual» comprueba que la Solución 1 es la del archivo 30.", ""]
    completas, resumen = [], []
    for archivo, minimo in itertools.product(ARCHIVOS, MINIMOS):
        ns, perd, movs, tiempos, iguales = [], [], [], [], []
        for s in semillas:
            c = corridas[archivo, s]
            sols = motor.elegir_mejores(c["candidatas"], minimo)
            base = corridas[30, s]["candidatas"][0]
            igual = sols[0]["aptitud"] == base["aptitud"] and mismo_reparto(sols[0], base)
            p = [(sols[0]["aptitud"] - x["aptitud"]) / sols[0]["aptitud"] * 100 for x in sols[1:]]
            pr = pares(sols)
            ns.append(len(sols))
            perd += p
            movs += [m for m, _, _ in pr]
            tiempos.append(c["segundos"])
            iguales.append(igual)
            completas.append([archivo, minimo, s, len(sols), " / ".join(f"{x['aptitud']:.4f}" for x in sols),
                              " / ".join(f"{q:.2f}" for q in p) or "—", " / ".join(str(m) for m, _, _ in pr) or "—",
                              " / ".join(f"{t}/{n}" for _, t, n in pr) or "—", f"{c['segundos']:.0f} s", "sí" if igual else "NO"])
        cumple = min(ns) == 3 and max(perd, default=99) <= 2 and min(movs, default=0) >= 8
        resumen.append([archivo, minimo, f"{st.mean(ns):.1f} (mín. {min(ns)})", f"{st.mean(perd):.2f} (máx. {max(perd):.2f})" if perd else "—",
                        f"{st.mean(movs):.1f} (mín. {min(movs)})" if movs else "—", f"{st.mean(tiempos):.0f} s",
                        "sí" if all(iguales) else "NO", "**sí**" if cumple else "no"])
    salida += ["### Resumen (media de las semillas)", ""]
    salida += tabla(["Archivo", "Mínimo", "Soluciones", "Pérdida % (2.ª y 3.ª)", "Puntos movidos entre pares", "Tiempo por corrida",
                     "S1 igual", "3 sol., pérdida ≤ 2 %, movidos ≥ 8"], resumen)
    salida += ["### Todas las corridas", ""]
    salida += tabla(["Archivo", "Mínimo", "Semilla", "n", "Aptitudes", "Pérdida % (2, 3)", "Movidos (1–2/1–3/2–3)",
                     "Tramos compartidos", "Tiempo", "S1 igual"], completas)

    # ---- C
    salida += ["## Parte C · ¿Hay varios valles? Solución 1 de cada semilla (archivo 30)", "",
               "Cada fila compara la Solución 1 de dos semillas: si mueven muchos puntos y la aptitud es parecida, son planes distintos de calidad similar.", ""]
    mejores = {s: corridas[30, s]["candidatas"][0] for s in semillas}
    salida += tabla(["Semilla", "Aptitud", "Camiones enviados", "Tiempo (min)", "Costo (MXN)", "Distancia (km)"],
                    [[s, f"{m['aptitud']:.4f}", m["totales"]["camiones_enviados"], m["totales"]["tiempo_min"],
                      f"{m['totales']['costo_mxn']:,.2f}", m["totales"]["distancia_km"]] for s, m in mejores.items()])
    filas_c = []
    for a, b in itertools.combinations(semillas, 2):
        n, tot = tramos_compartidos(mejores[a], mejores[b])
        filas_c.append([f"{a}–{b}", puntos_movidos(mejores[a], mejores[b]), f"{n}/{tot}",
                        f"{mejores[b]['aptitud'] - mejores[a]['aptitud']:+.4f}",
                        f"{mejores[a]['totales']['camiones_enviados']} y {mejores[b]['totales']['camiones_enviados']}"])
    salida += tabla(["Semillas", "Puntos movidos", "Tramos compartidos", "Δ aptitud", "Camiones"], filas_c)
    movs_c = [f[1] for f in filas_c]
    salida += [f"Puntos movidos entre semillas: mínimo {min(movs_c)}, mediana {st.median(movs_c)}, máximo {max(movs_c)}.", ""]


def corrida_d(escenario, matrices, semilla, heuristica: float) -> dict:
    """Corre con la siembra dada y mide la población de cada generación de ``GENERACIONES_D`` (la que entra a la generación)."""
    tamano = escenario["genetic_algorithm"]["population_size"]
    muestras = {}
    optimizar = motor.optimizar
    original = algoritmo.PROPORCION_HEURISTICA

    def espia(inst, parametros, rng, al_generar=None):
        def mide(g, juntos):
            if g in GENERACIONES_D:
                pob = juntos[:tamano]
                mejor = min(pob, key=lambda i: i.ev.clave)
                forma = lambda ind: {"camiones": [{"puntos": r} for r in ind.rutas.values()]}  # noqa: E731
                muestras[g] = (len({algoritmo.reparto(i.rutas) for i in pob}), st.mean(puntos_movidos(forma(mejor), forma(i)) for i in pob))
            if al_generar:
                al_generar(g, juntos)
        return optimizar(inst, parametros, rng, mide)

    motor.optimizar = espia
    algoritmo.PROPORCION_HEURISTICA = heuristica
    try:
        r = correr(escenario, matrices, semilla, algoritmo.TAMANO_ARCHIVO_CANDIDATAS)
    finally:
        motor.optimizar, algoritmo.PROPORCION_HEURISTICA = optimizar, original
    return {**r, "muestras": muestras}


def parte_d(escenario, matrices, semillas, salida: list[str]) -> None:
    salida += ["## Parte D · Diversidad durante la búsqueda", "",
               "Población que entra a cada generación: repartos distintos entre las 200 y puntos movidos promedio frente a la mejor de la población. "
               "Se compara la siembra heurística actual (20 %) con 0 %.", ""]
    corridas = {}
    for h, s in itertools.product((0.2, 0.0), semillas):
        corridas[h, s] = corrida_d(escenario, matrices, s, h)
        print(f"D heurística {h} semilla {s}: {corridas[h, s]['segundos']:.0f} s", file=sys.stderr, flush=True)
    for h in (0.2, 0.0):
        salida += [f"### Siembra heurística {int(h * 100)} %", ""]
        filas = [[s, *(f"{corridas[h, s]['muestras'][g][0]} / {corridas[h, s]['muestras'][g][1]:.1f}" for g in GENERACIONES_D)] for s in semillas]
        filas.append(["media", *(f"{st.mean(corridas[h, s]['muestras'][g][0] for s in semillas):.0f} / "
                                 f"{st.mean(corridas[h, s]['muestras'][g][1] for s in semillas):.1f}" for g in GENERACIONES_D)])
        salida += tabla(["Semilla", *(f"gen. {g}" for g in GENERACIONES_D)], filas)
    salida += ["Celdas: repartos distintos / puntos movidos promedio frente a la mejor.", "",
               "### Solución 1 y las tres elegidas (archivo 30, mínimo 3)", ""]
    filas = []
    for s in semillas:
        fila = [s]
        for h in (0.2, 0.0):
            sols = corridas[h, s]["soluciones"]
            fila += [" / ".join(f"{x['aptitud']:.4f}" for x in sols),
                     " / ".join(str(puntos_movidos(a, b)) for a, b in itertools.combinations(sols, 2)) or "—", len(corridas[h, s]["candidatas"])]
        filas.append(fila)
    salida += tabla(["Semilla", "Aptitudes 20 %", "Movidos 20 %", "Candidatas 20 %", "Aptitudes 0 %", "Movidos 0 %", "Candidatas 0 %"], filas)


def main() -> None:
    sys.stdout.reconfigure(encoding="utf-8")
    p = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    p.add_argument("--escenario", required=True)
    fuente = p.add_mutually_exclusive_group(required=True)
    fuente.add_argument("--matrices")
    fuente.add_argument("--valhalla")
    p.add_argument("--semillas", type=int, nargs="+", default=[1, 2, 3, 4, 5])
    p.add_argument("--partes", default="ABCD", help="ABC (archivo y valles) y/o D (diversidad durante la búsqueda)")
    p.add_argument("--salida", help="archivo Markdown (si no, a la pantalla)")
    args = p.parse_args()

    escenario = json.loads(Path(args.escenario).read_text(encoding="utf-8"))
    matrices, origen = cargar_matrices(args.escenario, args.matrices, args.valhalla)
    ga = escenario["genetic_algorithm"]
    salida = [f"# Medición Tarea 07 · `{args.escenario}`", "",
              f"Matrices: {origen}. Población {ga['population_size']} × {ga['generations']} generaciones, cruza {ga['crossover_probability']}, "
              f"mutación {ga['mutation_probability']}. Semillas {', '.join(map(str, args.semillas))} (las mismas en todo).", ""]
    inicio = time.perf_counter()
    if any(x in args.partes for x in "ABC"):
        partes_abc(escenario, matrices, args.semillas, salida)
    if "D" in args.partes:
        parte_d(escenario, matrices, args.semillas, salida)
    salida += [f"Tiempo total de estas corridas: {(time.perf_counter() - inicio) / 60:.1f} min.", ""]
    texto = "\n".join(salida)
    if args.salida:
        Path(args.salida).write_text(texto, encoding="utf-8")
    print(texto)


if __name__ == "__main__":
    main()

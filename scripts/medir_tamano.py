"""Mide por qué con más puntos las soluciones se parecen más (Tarea 12). No cambia el motor.

Tres pasos, desde la raíz del repositorio:

    python scripts/medir_tamano.py generar --valhalla http://localhost:8002
        Crea en scripts/salida/t12/ los escenarios de 20, 30, 42, 49, 55 y 69 puntos (semilla fija) y sus matrices.
    python scripts/medir_tamano.py correr --escenario scripts/salida/t12/escenario_n69.json --etiqueta n69 --valhalla http://localhost:8002
        10 corridas (semillas 1 a 10); datos en scripts/salida/t12/n69.json. Con --matrices usa un archivo de matrices.
    python scripts/medir_tamano.py resumen
        Tablas en Markdown con todo lo corrido.

Reutiliza ``archivo_en_memoria`` de medir_parecido y las matrices guardadas de medir_cierre. La búsqueda se mide con
espías en memoria (como medir_diversidad.py); no se cambia ningún parámetro.
"""
from __future__ import annotations

import argparse
import contextlib
import json
import random
import statistics as st
import sys
import time
from itertools import combinations
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from medir_cierre import RAIZ, cargar_matrices  # noqa: E402  (también pone backend/ en sys.path)
from medir_parecido import archivo_en_memoria  # noqa: E402

from siruga import motor  # noqa: E402
from siruga.diversidad import clave_camion, puntos_movidos  # noqa: E402
from siruga.genetico import algoritmo  # noqa: E402
from siruga.genetico.parametros import MIN_PUNTOS_MOVIDOS_PISO, PROPORCION_MIN_PUNTOS_MOVIDOS, min_puntos_movidos  # noqa: E402
from siruga.simulacion import Instancia  # noqa: E402
from siruga.valhalla import CAJA  # noqa: E402

DIR = RAIZ / "scripts" / "salida" / "t12"
BASE = RAIZ / "datos" / "siruga-escenario-2026-12-03 (1).json"      # el escenario más grande del usuario (49 puntos)
PARAMETROS = RAIZ / "datos" / "siruga-escenario-2026-12-03.json"    # de aquí salen población, generaciones y probabilidades
CALLES = RAIZ / "frontend" / "datos" / "calles_suchiapa.geojson"
TAMANOS = (20, 30, 42, 49, 55, 69)
SEMILLA_ESCENARIOS = 12
SEMILLAS = tuple(range(1, 11))
GENS = (1, 50, 100, 300, 600)  # población que entra a la generación g (la 1 es la inicial, «gen. 0»)
MINIMOS = {"12 %": 0.12, "20 %": 0.20, "30 %": 0.30}  # proporciones; el 20 % es el del motor
MINIMOS_FIJOS = (5, 8, 14)
REJILLA = range(3, 17)  # mínimos de puntos movidos probados sobre cada archivo (soluciones, pérdida y separación de cada uno)
CUBETAS = [(str(k), k, k) for k in range(0, 10)] + [("10–14", 10, 14), ("15–19", 15, 19), ("≥ 20", 20, 10**9)]


# ------------------------------------------------------------------ generar
def _segmentos() -> list:
    segs = []
    for f in json.loads(CALLES.read_text(encoding="utf-8"))["features"]:
        g = f["geometry"]
        for linea in (g["coordinates"] if g["type"] == "MultiLineString" else [g["coordinates"]]):
            segs += list(zip(linea, linea[1:]))
    return segs


def _en_calle(rng: random.Random, segs, zona) -> tuple[float, float]:
    oeste, sur, este, norte = zona
    while True:
        a, b = rng.choice(segs)
        t = rng.random()
        lon, lat = a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])
        if oeste <= lon <= este and sur <= lat <= norte:
            return round(lat, 6), round(lon, 6)


def _inalcanzables(esc: dict, ruta: Path, valhalla: str) -> set[str]:
    """Puntos que no cumplen BC-R11 con matrices reales (no alcanzan a volver antes del cierre)."""
    ruta.write_text(json.dumps(esc, ensure_ascii=False, indent=1), encoding="utf-8")
    matrices, _ = cargar_matrices(str(ruta), None, valhalla)
    return {p["point_id"] for p in motor.fuera_de_jornada(Instancia(esc, matrices))}


def generar(valhalla: str) -> None:
    base = json.loads(BASE.read_text(encoding="utf-8"))
    base["genetic_algorithm"] = json.loads(PARAMETROS.read_text(encoding="utf-8"))["genetic_algorithm"]  # 200 × 600, cruza 0.85, mutación 0.20
    puntos, kilos = base["collection_points"], [p["waste_demand_kg"] for p in base["collection_points"]]
    rng, DIR_ = random.Random(SEMILLA_ESCENARIOS), DIR
    DIR_.mkdir(parents=True, exist_ok=True)
    orden = list(range(len(puntos)))  # 20 ⊂ 30 ⊂ 42 ⊂ 49: un orden al azar fijo; cada tamaño conserva el orden original
    rng.shuffle(orden)
    # Nuevos (55 y 69): sobre calles, dentro de la caja de Valhalla y de la zona de los puntos del usuario (± 0.03°).
    lats, lons = [p["latitude"] for p in puntos], [p["longitude"] for p in puntos]
    zona = (max(CAJA[0], min(lons) - 0.03), max(CAJA[1], min(lats) - 0.03), min(CAJA[2], max(lons) + 0.03), min(CAJA[3], max(lats) + 0.03))
    segs, nuevos, falta = _segmentos(), [], max(TAMANOS) - len(puntos)

    def nuevo(k: int) -> dict:
        lat, lon = _en_calle(rng, segs, zona)
        return {"point_id": f"P{101 + k}", "latitude": lat, "longitude": lon, "waste_demand_kg": rng.choice(kilos)}

    nuevos = [nuevo(k) for k in range(falta)]
    for _ in range(20):  # cambia los que no alcanzan a volver en la jornada y repite
        malos = _inalcanzables({**base, "collection_points": puntos + nuevos}, DIR_ / "escenario_n69.json", valhalla)
        if not malos:
            break
        print("se cambian por no alcanzar la jornada:", sorted(malos))
        nuevos = [nuevo(k) if p["point_id"] in malos else p for k, p in enumerate(nuevos)]
    else:
        raise SystemExit("no se logró un escenario de 69 puntos alcanzable")

    for n in TAMANOS:
        elegidos = [puntos[i] for i in sorted(orden[:n])] if n <= len(puntos) else puntos + nuevos[: n - len(puntos)]
        esc = {**base, "collection_points": elegidos}
        ruta = DIR_ / f"escenario_n{n}.json"
        ruta.write_text(json.dumps(esc, ensure_ascii=False, indent=1), encoding="utf-8")
        cargar_matrices(str(ruta), None, valhalla)
        print(f"{ruta.name}: {n} puntos, {sum(p['waste_demand_kg'] for p in elegidos):,} kg, {len(base['vehicles'])} camiones")


# ------------------------------------------------------------------ correr
@contextlib.contextmanager
def archivo_con_nichos(distancia: int | None):
    """Solo para medir una opción (no es el motor): el archivo descarta candidatas a menos de ``distancia`` puntos
    movidos de otra ya guardada y deja la mejor de las dos. Se restaura al salir (None: no cambia nada)."""
    original = algoritmo.Archivo.agregar
    forma = lambda i: {"camiones": [{"puntos": r} for r in i.rutas.values()]}  # noqa: E731

    def agregar(self, ind):
        if ind.ev.factible and not (len(self.mejores) == algoritmo.TAMANO_ARCHIVO_CANDIDATAS and ind.ev.clave >= self.mejores[-1].ev.clave):
            cercanos = [x for x in self.mejores if puntos_movidos(forma(x), forma(ind)) < distancia]
            if any(x.ev.clave <= ind.ev.clave for x in cercanos):
                return
            for x in cercanos:
                self.mejores.remove(x)
                del self._por_reparto[algoritmo.reparto(x.rutas)]
        original(self, ind)

    if distancia:
        algoritmo.Archivo.agregar = agregar
    try:
        yield
    finally:
        algoritmo.Archivo.agregar = original


def una_corrida(esc: dict, matrices: dict, semilla: int, archivo: int | None = None, nicho: int | None = None) -> dict:
    n, tamano = len(esc["collection_points"]), esc["genetic_algorithm"]["population_size"]
    candidatas: list[dict] = []
    repartos, canones, muestras = {}, {}, {}
    elegir, optimizar = motor.elegir_mejores, motor.optimizar

    def espia_elegir(c, minimo):
        candidatas[:] = c
        return elegir(c, minimo)

    def espia_optimizar(inst, parametros, rng, al_generar=None):
        def mide(g, juntos):
            pob = juntos[:tamano]  # la población que entra a la generación g
            repartos[g], canones[g] = len({algoritmo.reparto(i.rutas) for i in pob}), len({i.canon for i in pob})
            if g in GENS:
                mejor = min(pob, key=lambda i: i.ev.clave)
                forma = lambda ind: {"camiones": [{"puntos": r} for r in ind.rutas.values()]}  # noqa: E731
                muestras[g] = {"repartos": repartos[g], "canon": canones[g], "camiones": st.mean(len(i.rutas) for i in pob),
                               "movidos": st.mean(puntos_movidos(forma(mejor), forma(i)) for i in pob)}
            if al_generar:
                al_generar(g, juntos)
        return optimizar(inst, parametros, rng, mide)

    motor.elegir_mejores, motor.optimizar = espia_elegir, espia_optimizar
    try:
        inicio = time.perf_counter()
        with archivo_en_memoria(archivo), archivo_con_nichos(nicho):
            r = motor.ejecutar(esc, matrices, semilla=semilla)
        segundos = time.perf_counter() - inicio
    finally:
        motor.elegir_mejores, motor.optimizar = elegir, optimizar

    sols = r["soluciones"]
    mejor = candidatas[0] if candidatas else None
    movidos = sorted(puntos_movidos(mejor, c) for c in candidatas[1:]) if mejor else []
    por_minimo = {nombre: len(elegir(candidatas, max(MIN_PUNTOS_MOVIDOS_PISO, round(p * n)))) if mejor else 0 for nombre, p in MINIMOS.items()}
    por_minimo.update({str(m): len(elegir(candidatas, m)) if mejor else 0 for m in MINIMOS_FIJOS})
    rejilla = {}
    for m in REJILLA:
        e = elegir(candidatas, m) if mejor else []
        rejilla[str(m)] = {"n": len(e), "perdida": [round((e[0]["aptitud"] - x["aptitud"]) / e[0]["aptitud"] * 100, 2) for x in e[1:]],
                           "entre": [puntos_movidos(a, b) for a, b in combinations(e, 2)]}
    primera = lambda tope: next((g for g in sorted(repartos) if repartos[g] <= tope), None)  # noqa: E731
    return {
        "semilla": semilla, "estado": r["estado"], "segundos": round(segundos, 1), "n": n,
        "minimo": min_puntos_movidos(n), "candidatas": len(candidatas), "soluciones": len(sols),
        "camiones_s1": sols[0]["totales"]["camiones_enviados"] if sols else None,
        "camiones_archivo": st.mean(len(c["camiones"]) for c in candidatas) if candidatas else None,
        "aptitudes": [s["aptitud"] for s in sols],
        "perdida": [round((sols[0]["aptitud"] - s["aptitud"]) / sols[0]["aptitud"] * 100, 2) for s in sols[1:]],
        "entre_elegidas": [puntos_movidos(a, b) for a, b in combinations(sols, 2)],
        "movidos": movidos, "por_minimo": por_minimo, "rejilla": rejilla,
        "gen_2_repartos": primera(2), "gen_1_reparto": primera(1),
        "gen_2_canon": next((g for g in sorted(canones) if canones[g] <= 2), None),
        "muestras": {str(g): m for g, m in muestras.items()},
        "clases_de_camion": len({clave_camion(v) for v in esc["vehicles"]}), "camiones_flota": len(esc["vehicles"]),
    }


def correr(escenario: str, etiqueta: str, matrices: str | None, valhalla: str | None, semillas, archivo=None, nicho=None) -> None:
    esc = json.loads(Path(escenario).read_text(encoding="utf-8"))
    mats, origen = cargar_matrices(escenario, matrices, valhalla)
    salida = DIR / f"{etiqueta}.json"
    DIR.mkdir(parents=True, exist_ok=True)
    datos = json.loads(salida.read_text(encoding="utf-8")) if salida.exists() else {"origen": origen, "escenario": escenario, "corridas": []}
    hechas = {c["semilla"] for c in datos["corridas"]}
    for s in semillas:
        if s in hechas:
            continue
        c = una_corrida(esc, mats, s, archivo, nicho)
        datos["corridas"].append(c)
        salida.write_text(json.dumps(datos, ensure_ascii=False, indent=1), encoding="utf-8")
        print(f"{etiqueta} semilla {s}: {c['soluciones']} soluciones, {c['candidatas']} candidatas, {c['segundos']} s", flush=True)


# ------------------------------------------------------------------ resumen
def _tabla(cabeza, filas) -> list[str]:
    return ["| " + " | ".join(cabeza) + " |", "|" + "---|" * len(cabeza)] + ["| " + " | ".join(map(str, f)) + " |" for f in filas] + [""]


def _dist(valores, rango=(0, 1, 2, 3)) -> str:
    return "/".join(str(sum(v == k for v in valores)) for k in rango)


def _media(xs) -> float:
    xs = [x for x in xs if x is not None]
    return st.mean(xs) if xs else float("nan")


def _llegan(cs, campo) -> str:
    """Generación media en que la población llega al tope, y cuántas corridas llegan."""
    g = [c[campo] for c in cs if c[campo] is not None]
    return f"{st.mean(g):.0f} ({len(g)}/{len(cs)})" if g else f"nunca (0/{len(cs)})"


def resumen() -> None:
    sys.stdout.reconfigure(encoding="utf-8")
    todo = {p.stem: json.loads(p.read_text(encoding="utf-8")) for p in sorted(DIR.glob("*.json")) if not p.name.startswith("escenario_")}
    base = [e for e in (*(f"n{n}" for n in TAMANOS), "n42orig_viejas", "n42orig_nuevas") if e in todo]
    orden = base + sorted(e for e in todo if e not in base)  # lo demás son opciones medidas en memoria
    print("## Tabla por tamaño (10 corridas por fila, salvo que se diga otra cosa)\n")
    filas = []
    for e in orden:
        cs = todo[e]["corridas"]
        ok = [c for c in cs if c["candidatas"]]
        movs = [m for c in ok for m in c["movidos"]]
        n = cs[0]["n"]
        filas.append([e, n, len(cs), f"{_media(c['camiones_s1'] for c in ok):.1f}", f"{n * _media(c['camiones_s1'] for c in ok):.0f}",
                      f"{_media(c['soluciones'] for c in cs):.1f} ({_dist([c['soluciones'] for c in cs])})", cs[0]["minimo"],
                      f"{_media(c['por_minimo']['12 %'] for c in ok):.1f} ({_dist([c['por_minimo']['12 %'] for c in ok])})",
                      f"{_media(c['por_minimo']['30 %'] for c in ok):.1f} ({_dist([c['por_minimo']['30 %'] for c in ok])})",
                      f"{_media(c['candidatas'] for c in ok):.0f}",
                      f"{_media(st.median(c['movidos']) for c in ok if c['movidos']):.1f}",
                      f"{min(movs) if movs else '-'}/{max(movs) if movs else '-'}",
                      f"{100 * _media(sum(m <= 3 for m in c['movidos']) / len(c['movidos']) for c in ok if c['movidos']):.0f} %",
                      f"{100 * _media(sum(m >= c['minimo'] for m in c['movidos']) / len(c['movidos']) for c in ok if c['movidos']):.1f} %",
                      _llegan(cs, "gen_2_repartos"), _llegan(cs, "gen_1_reparto"),
                      f"{_media(c['segundos'] for c in cs):.0f}"])
    print("\n".join(_tabla(["Etiqueta", "Puntos", "Corridas", "Camiones S1", "Espacio (puntos × cam.)", "Soluciones (media; 0/1/2/3)", "Mín. 20 %",
                            "Con 12 %", "Con 30 %", "Candidatas", "Mediana movidos", "Mín./máx. movidos", "Vecinas ≤ 3", "≥ mínimo",
                            "Gen. ≤ 2 repartos", "Gen. 1 reparto", "Segundos"], filas)))

    print("## Histograma de puntos movidos frente a la mejor (% de las candidatas, 10 corridas juntas)\n")
    filas = []
    for e in orden:
        movs = [m for c in todo[e]["corridas"] for m in c["movidos"]]
        filas.append([e, len(movs)] + [f"{100 * sum(lo <= m <= hi for m in movs) / len(movs):.0f}" for _, lo, hi in CUBETAS])
    print("\n".join(_tabla(["Etiqueta", "Candidatas", *(c for c, _, _ in CUBETAS)], filas)))

    print("## Las tres elegidas (con el mínimo del motor)\n")
    filas = []
    for e in orden:
        cs = [c for c in todo[e]["corridas"] if c["soluciones"] >= 2]
        pr = [p for c in cs for p in c["perdida"]]
        en = [p for c in cs for p in c["entre_elegidas"]]
        filas.append([e, len(cs), f"{_media(pr):.2f}; {max(pr) if pr else '-'}", f"{_media(en):.1f}; {min(en) if en else '-'}"])
    print("\n".join(_tabla(["Etiqueta", "Corridas con ≥ 2", "Pérdida % de la 2 y la 3 (media; máx.)", "Puntos movidos entre pares (media; mín.)"], filas)))

    print("## Diversidad de la población (repartos distintos / forma canónica distinta / puntos movidos / camiones usados; media de las corridas)\n")
    filas = []
    for e in orden:
        cs = todo[e]["corridas"]
        filas.append([e, *(f"{_media(c['muestras'][str(g)]['repartos'] for c in cs):.0f} / {_media(c['muestras'][str(g)]['canon'] for c in cs):.0f} / "
                           f"{_media(c['muestras'][str(g)]['movidos'] for c in cs):.1f} / {_media(c['muestras'][str(g)]['camiones'] for c in cs):.1f}" for g in GENS)])
    print("\n".join(_tabla(["Etiqueta", *(f"gen. {g - 1 if g == 1 else g}" for g in GENS)], filas)))

    print("## Mínimos fijos (soluciones que salen: media; 0/1/2/3)\n")
    filas = []
    for e in orden:
        ok = [c for c in todo[e]["corridas"] if c["candidatas"]]
        filas.append([e, todo[e]["corridas"][0]["n"], *(f"{_media(c['por_minimo'][str(m)] for c in ok):.1f} ({_dist([c['por_minimo'][str(m)] for c in ok])})" for m in MINIMOS_FIJOS)])
    print("\n".join(_tabla(["Etiqueta", "Puntos", *(f"mín. {m}" for m in MINIMOS_FIJOS)], filas)))

    print("## Control de camiones equivalentes (BC-R19)\n")
    filas = [[e, todo[e]["corridas"][0]["camiones_flota"], todo[e]["corridas"][0]["clases_de_camion"],
              _llegan(todo[e]["corridas"], "gen_2_repartos"), _llegan(todo[e]["corridas"], "gen_2_canon"),
              f"{_media(c['camiones_archivo'] for c in todo[e]['corridas'] if c['candidatas']):.1f}"] for e in orden]
    print("\n".join(_tabla(["Etiqueta", "Camiones en la flota", "Clases equivalentes", "Gen. ≤ 2 repartos", "Gen. ≤ 2 formas canónicas", "Camiones por candidata"], filas)))

    print("## Soluciones que salen con cada mínimo (media de las corridas; el del motor es el 20 %)\n")
    filas = [[e, *(f"{_media(c['rejilla'][str(m)]['n'] for c in todo[e]['corridas'] if c['candidatas']):.1f}" for m in REJILLA)] for e in orden]
    print("\n".join(_tabla(["Etiqueta", *(f"mín. {m}" for m in REJILLA)], filas)))

    print("## Detalle de tres mínimos fijos (soluciones; pérdida % de la 2 y la 3: media / máx.; puntos movidos entre pares: media / mín.)\n")
    filas = []
    for e in orden:
        ok = [c for c in todo[e]["corridas"] if c["candidatas"]]
        fila = [e]
        for m in MINIMOS_FIJOS:
            pr = [x for c in ok for x in c["rejilla"][str(m)]["perdida"]]
            en = [x for c in ok for x in c["rejilla"][str(m)]["entre"]]
            fila.append(f"{_media(c['rejilla'][str(m)]['n'] for c in ok):.1f}; " + (f"{st.mean(pr):.2f} / {max(pr):.2f}; {st.mean(en):.1f} / {min(en)}" if pr else "—"))
        filas.append(fila)
    print("\n".join(_tabla(["Etiqueta", *(f"mín. {m}" for m in MINIMOS_FIJOS)], filas)))

    print("## Regla «mínimo = la mitad de los puntos de una ruta típica» = ½ · puntos / camiones de la Solución 1 (entre 3 y 16), leída de la rejilla\n")
    filas = []
    for e in orden:
        ok = [c for c in todo[e]["corridas"] if c["candidatas"]]
        ms = [min(max(round(0.5 * c["n"] / c["camiones_s1"]), MIN_PUNTOS_MOVIDOS_PISO), max(REJILLA)) for c in ok]
        det = [c["rejilla"][str(m)] for c, m in zip(ok, ms)]
        pr, en = [x for d in det for x in d["perdida"]], [x for d in det for x in d["entre"]]
        filas.append([e, f"{st.mean(ms):.1f} ({min(ms)}–{max(ms)})", f"{_media(d['n'] for d in det):.1f} ({_dist([d['n'] for d in det])})",
                      f"{st.mean(pr):.2f} / {max(pr):.2f}" if pr else "—", f"{st.mean(en):.1f} / {min(en)}" if en else "—"])
    print("\n".join(_tabla(["Etiqueta", "Mínimo (media; rango)", "Soluciones (media; 0/1/2/3)", "Pérdida % (media / máx.)", "Movidos entre pares (media / mín.)"], filas)))

    print("## Opciones medidas en memoria frente a la misma semilla del motor actual\n")
    filas = []
    for e in orden:
        origen = "n42orig_nuevas" if e.startswith("n42orig_nuevas_") else e.split("_")[0]  # el grupo base del que sale la opción
        if e in base or origen not in todo:
            continue
        ref = {c["semilla"]: c for c in todo[origen]["corridas"]}
        cs = todo[e]["corridas"]
        dif = [(c["aptitudes"][0] - ref[c["semilla"]]["aptitudes"][0]) / ref[c["semilla"]]["aptitudes"][0] * 100 for c in cs if c["aptitudes"] and ref[c["semilla"]]["aptitudes"]]
        pr, en = [x for c in cs for x in c["perdida"]], [x for c in cs for x in c["entre_elegidas"]]
        filas.append([e, len(cs), f"{_media(c['candidatas'] for c in cs):.0f}", f"{_media(c['soluciones'] for c in cs):.1f} ({_dist([c['soluciones'] for c in cs])})",
                      f"{_media(c['por_minimo']['12 %'] for c in cs):.1f} ({_dist([c['por_minimo']['12 %'] for c in cs])})",
                      f"{_media(c['por_minimo']['5'] for c in cs):.1f} ({_dist([c['por_minimo']['5'] for c in cs])})",
                      f"{st.mean(pr):.2f} / {max(pr):.2f}" if pr else "—", f"{st.mean(en):.1f} / {min(en)}" if en else "—",
                      f"{st.mean(dif):+.2f} % / {min(dif):+.2f} %" if dif else "—", f"{_media(st.median(c['movidos']) for c in cs if c['movidos']):.1f}",
                      f"{100 * _media(sum(m >= c['minimo'] for m in c['movidos']) / len(c['movidos']) for c in cs if c['movidos']):.1f} %",
                      f"{_media(c['segundos'] for c in cs):.0f}"])
    if filas:
        print("\n".join(_tabla(["Opción", "Corridas", "Candidatas", "Soluciones con el 20 %", "Con el 12 %", "Con mín. 5", "Pérdida % (media / máx.)",
                                "Movidos entre pares (media / mín.)", "Δ aptitud S1 (media / mín.)", "Mediana movidos", "≥ mínimo", "Segundos"], filas)))

    print("## Qué explica la fracción de candidatas que mueven ≥ el mínimo (correlación de Spearman, corridas de los grupos base)\n")
    cs = [c for e in base for c in todo[e]["corridas"] if c["candidatas"]]
    y = [sum(m >= c["minimo"] for m in c["movidos"]) / len(c["movidos"]) for c in cs]
    xs = {"puntos": [c["n"] for c in cs], "camiones de la Solución 1": [c["camiones_s1"] for c in cs],
          "vecinos de 1 punto, n × (camiones − 1)": [c["n"] * (c["camiones_s1"] - 1) for c in cs],
          "puntos por camión": [c["n"] / c["camiones_s1"] for c in cs]}
    print(f"{len(cs)} corridas.\n")
    print("\n".join(_tabla(["Variable", "ρ de Spearman con la fracción ≥ mínimo"], [[k, f"{st.correlation(v, y, method='ranked'):+.2f}"] for k, v in xs.items()])))

    print("## Estados\n")
    print("\n".join(_tabla(["Etiqueta", "Estados"], [[e, ", ".join(sorted({c["estado"] for c in todo[e]["corridas"]}))] for e in orden])))
    print(f"Corrida más lenta: {max(c['segundos'] for e in orden for c in todo[e]['corridas']):.0f} s; "
          f"tiempo total acumulado: {sum(c['segundos'] for e in orden for c in todo[e]['corridas']) / 60:.0f} min")


def main() -> None:
    p = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    sub = p.add_subparsers(dest="modo", required=True)
    g = sub.add_parser("generar")
    g.add_argument("--valhalla", default="http://localhost:8002")
    c = sub.add_parser("correr")
    c.add_argument("--escenario", required=True)
    c.add_argument("--etiqueta", required=True)
    c.add_argument("--matrices")
    c.add_argument("--valhalla")
    c.add_argument("--semillas", type=int, nargs="+", default=list(SEMILLAS))
    c.add_argument("--archivo", type=int, help="tamaño del archivo de candidatas, solo en memoria (opción medida, no el motor)")
    c.add_argument("--nicho", type=int, help="distancia mínima entre candidatas del archivo, solo en memoria (opción medida, no el motor)")
    sub.add_parser("resumen")
    a = p.parse_args()
    if a.modo == "generar":
        generar(a.valhalla)
    elif a.modo == "correr":
        correr(a.escenario, a.etiqueta, a.matrices, None if a.matrices else (a.valhalla or "http://localhost:8002"), a.semillas, a.archivo, a.nicho)
    else:
        resumen()


if __name__ == "__main__":
    main()

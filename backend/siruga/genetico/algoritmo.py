"""Ciclo del genético (``genetic_algorithm.generation_cycle``): inicialización, torneo, cruza,
mutación, reparación, métricas, archivo de mejores y poda (μ+λ) con forma canónica (BC-R13, BC-R19).
"""

from __future__ import annotations

import random
from dataclasses import dataclass
from typing import Callable

from siruga.evaluacion import Evaluacion, evaluar, vecino_mas_cercano
from siruga.genetico.operadores import Rutas, copiar, cruzar, insertar, mutar, reparar
from siruga.genetico.parametros import PROPORCION_HEURISTICA, TAMANO_ARCHIVO_CANDIDATAS, TAMANO_TORNEO
from siruga.simulacion import Instancia


@dataclass(frozen=True)
class Individuo:
    rutas: Rutas
    ev: Evaluacion
    canon: tuple  # BC-R19: mismas secuencias con camiones equivalentes, sin importar el orden de los bloques


def individuo(inst: Instancia, rutas: Rutas) -> Individuo:
    """Repara, evalúa (el decodificador fija las salidas) y calcula la forma canónica."""
    reparar(inst, rutas)
    # El canon usa la clave del camión (no su id): las rutas conservan el camión real para el resultado.
    return Individuo(rutas, evaluar(inst, rutas), tuple(sorted((inst.claves[v], tuple(r)) for v, r in rutas.items())))


def inicial_heuristico(inst: Instancia, rng: random.Random) -> Rutas:
    """Vecino más cercano variando el orden de los camiones y el primer punto."""
    orden = list(range(len(inst.camiones)))
    rng.shuffle(orden)
    return vecino_mas_cercano(inst, orden, primero=rng.choice(inst.puntos))


def inicial_azar(inst: Instancia, rng: random.Random) -> Rutas:
    """Puntos revueltos repartidos llenando camiones elegidos al azar sin pasar su capacidad; lo que no
    cabe en ninguno va a la ruta con más espacio libre (y lo arregla la reparación)."""
    puntos = list(inst.puntos)
    rng.shuffle(puntos)
    camiones = list(range(len(inst.camiones)))
    rng.shuffle(camiones)
    rutas: Rutas = {}
    actual, carga = None, 0.0
    for j in puntos:
        if actual is None or carga + inst.demanda[j] > inst.camiones[actual].capacidad:
            if camiones:
                actual, carga = camiones.pop(), 0.0
                rutas[actual] = []
            else:
                insertar(inst, rutas, j)
                continue
        rutas[actual].append(j)
        carga += inst.demanda[j]
    for v in [v for v, r in rutas.items() if not r]:
        del rutas[v]
    return rutas


def torneo(poblacion: list[Individuo], rng: random.Random) -> Individuo:
    """Gana la mejor de ``TAMANO_TORNEO`` al azar según la regla de factibilidad (BC-R15)."""
    return min(rng.sample(poblacion, min(TAMANO_TORNEO, len(poblacion))), key=lambda i: i.ev.clave)


def reparto(rutas: Rutas) -> frozenset:
    """``canonical_form``: las rutas como grupos de puntos, sin orden ni camión."""
    return frozenset(frozenset(r) for r in rutas.values())


class Archivo:
    """Las mejores soluciones **factibles** de toda la ejecución (``best_archive``), una por reparto.

    De cada reparto se guarda solo la mejor: los reordenamientos de un mismo reparto llenarían el
    archivo (en la demo, las 300 mejores formas canónicas eran del mismo reparto) y BC-R21 nunca
    elegiría a otra. La selección final es la misma que con un archivo sin límite (Tarea 03, Dudas).
    """

    def __init__(self):
        self.mejores: list[Individuo] = []
        self._por_reparto: dict[frozenset, Individuo] = {}

    def agregar(self, ind: Individuo) -> None:
        if not ind.ev.factible:
            return
        # Primero lo barato: si el archivo está lleno y no mejora a la última, no entra.
        if len(self.mejores) == TAMANO_ARCHIVO_CANDIDATAS and ind.ev.clave >= self.mejores[-1].ev.clave:
            return
        clave = reparto(ind.rutas)
        previo = self._por_reparto.get(clave)
        if previo is not None:  # mismo reparto (incluye la misma forma canónica): se queda la mejor
            if ind.ev.clave >= previo.ev.clave:
                return
            self.mejores.remove(previo)
        self._por_reparto[clave] = ind
        self.mejores = sorted([*self.mejores, ind], key=lambda i: i.ev.clave)
        for sobra in self.mejores[TAMANO_ARCHIVO_CANDIDATAS:]:
            del self._por_reparto[reparto(sobra.rutas)]
        del self.mejores[TAMANO_ARCHIVO_CANDIDATAS:]


def podar(inst: Instancia, juntos: list[Individuo], tamano: int, rng: random.Random) -> list[Individuo]:
    """(μ+λ): sin repetidas, las ``tamano`` mejores por la regla de factibilidad; si faltan, nuevas al azar."""
    unicas: dict[tuple, Individuo] = {}
    for ind in juntos:
        unicas.setdefault(ind.canon, ind)
    sobrevivientes = sorted(unicas.values(), key=lambda i: i.ev.clave)[:tamano]
    intentos = 0
    while len(sobrevivientes) < tamano:
        nuevo = individuo(inst, inicial_azar(inst, rng))
        intentos += 1
        # En escenarios diminutos puede no haber suficientes soluciones distintas: entonces se aceptan repetidas.
        if nuevo.canon not in unicas or intentos > 2 * tamano:
            unicas.setdefault(nuevo.canon, nuevo)
            sobrevivientes.append(nuevo)
    return sobrevivientes


def metricas(juntos: list[Individuo]) -> tuple[float, float, float, Individuo]:
    """(mejor, promedio, peor, mejor individuo). Mejor y peor son la aptitud del primero y del último
    según la regla de factibilidad; el promedio es el de todas las aptitudes."""
    orden = sorted(juntos, key=lambda i: i.ev.clave)
    aptitudes = [i.ev.aptitud for i in juntos]
    return orden[0].ev.aptitud, sum(aptitudes) / len(aptitudes), orden[-1].ev.aptitud, orden[0]


def optimizar(inst: Instancia, parametros: dict, rng: random.Random,
              al_generar: Callable[[int, list[Individuo]], None] | None = None) -> tuple[list[Individuo], Archivo]:
    """Corre el genético. ``al_generar(g, padres + hijos)`` recibe cada generación después de la mutación
    y antes de la poda. Devuelve la población final y el archivo de mejores."""
    tamano = parametros["population_size"]
    pc, pm = parametros["crossover_probability"], parametros["mutation_probability"]
    heuristicos = round(tamano * PROPORCION_HEURISTICA)
    poblacion = [individuo(inst, inicial_heuristico(inst, rng) if k < heuristicos else inicial_azar(inst, rng))
                 for k in range(tamano)]
    archivo = Archivo()
    for ind in poblacion:
        archivo.agregar(ind)

    for g in range(1, parametros["generations"] + 1):
        padres = [torneo(poblacion, rng) for _ in range(tamano)]
        hijos: list[Individuo] = []
        for k in range(0, tamano, 2):
            a, b = padres[k], padres[(k + 1) % tamano]
            cruza = rng.random() < pc
            pareja = (cruzar(inst, a.rutas, b.rutas, rng), cruzar(inst, b.rutas, a.rutas, rng)) if cruza else (None, None)
            for padre, rutas in zip((a, b), pareja):
                if rng.random() < pm:
                    rutas = rutas if rutas is not None else copiar(padre.rutas)
                    mutar(inst, rutas, rng)
                # Sin cruza ni mutación el hijo es copia exacta del padre: se reutiliza su evaluación.
                hijos.append(padre if rutas is None else individuo(inst, rutas))
        hijos = hijos[:tamano]
        juntos = poblacion + hijos
        if al_generar:
            al_generar(g, juntos)
        for ind in hijos:
            archivo.agregar(ind)
        poblacion = podar(inst, juntos, tamano, rng)
    return poblacion, archivo

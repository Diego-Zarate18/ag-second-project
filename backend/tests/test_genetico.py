"""Parte C · genético y fachada ``ejecutar`` (aceptación 4–7, 11, 13, 14, 16–18 y pruebas propias)."""

import itertools
import random

import pytest

from siruga import motor
from siruga.contrato import EventoProgreso, Resultado
from siruga.evaluacion import evaluar, fijar_referencias
from siruga.genetico import algoritmo
from siruga.genetico.algoritmo import Archivo, individuo, inicial_azar, inicial_heuristico, metricas
from siruga.genetico.operadores import MUTACIONES, cruzar, insertar, reparar
from siruga.diversidad import puntos_movidos
from siruga.genetico.parametros import MOVIMIENTOS_REPARACION_POR_PUNTO, TAMANO_TORNEO, min_puntos_movidos
from siruga.simulacion import ErrorConectividad, Instancia
from siruga.tiempo import minutos

from tests.apoyo import BASE, COMPACTO, cargar, escenario, matrices, matriz_lineal

MEDIANO = (8000, 0.38, 0.00003, 1200, 260)
CHICO_GA = {"population_size": 30, "generations": 25}


@pytest.fixture(scope="module")
def ejemplo():
    esc = cargar("ejemplo_escenario.json")
    esc["genetic_algorithm"].update(population_size=40, generations=30)
    return esc, cargar("ejemplo_matrices.json")


@pytest.fixture(scope="module")
def resultado(ejemplo):
    esc, m = ejemplo
    return motor.ejecutar(esc, m, semilla=11)


@pytest.fixture(scope="module")
def inst():
    i = Instancia(cargar("ejemplo_escenario.json"), cargar("ejemplo_matrices.json"))
    fijar_referencias(i)
    return i


def invariantes(inst, rutas):
    puntos = sorted(j for r in rutas.values() for j in r)
    assert puntos == list(inst.puntos), "cada punto exactamente una vez"
    assert all(rutas.values()), "ninguna ruta vacía"
    assert all(0 <= v < len(inst.camiones) for v in rutas)  # las llaves del dict: un camión, una ruta


# -- operadores (aceptación 5, 16, 18) -------------------------------------------
def test_cada_operador_conserva_cada_punto_una_vez(inst):
    rng = random.Random(5)
    for _ in range(150):
        a, b = inicial_azar(inst, rng), inicial_heuristico(inst, rng)
        invariantes(inst, a)
        invariantes(inst, b)
        for hijo in (cruzar(inst, a, b, rng), cruzar(inst, b, a, rng)):
            invariantes(inst, hijo)
            reparar(inst, hijo)
            invariantes(inst, hijo)
        for operador, aplica in MUTACIONES:
            rutas = {v: r[:] for v, r in a.items()}
            if aplica(inst, rutas):
                operador(inst, rutas, rng)
                invariantes(inst, rutas)


def test_cruza_reemplaza_la_ruta_del_mismo_camion(inst):
    rng = random.Random(0)
    a = {0: [1, 2, 3], 1: [4, 5]}
    a.update({2: [j for j in inst.puntos if j > 5]})
    b = {0: [5, 1], 2: [j for j in inst.puntos if j not in (1, 5)]}
    rng.choice = lambda seq: 0  # fuerza la ruta de V1 en B
    hijo = cruzar(inst, a, b, rng)
    # El camión 0 recibe la ruta de B (5 antes que 1); sus puntos 2 y 3 se reinsertan donde menos alarguen.
    assert [j for j in hijo[0] if j in (1, 5)] == [5, 1]
    assert 5 not in hijo.get(1, []) and 4 in hijo[1]
    invariantes(inst, hijo)


def test_m4_retirar_y_enviar():
    esc = escenario([1000, 1000, 1000, 1000], camiones=[COMPACTO, COMPACTO, COMPACTO])
    i = Instancia(esc, matrices(matriz_lineal([0, 1, 2, 3, 4])))
    m4 = MUTACIONES[3][0]
    rng = random.Random(1)
    solo = {0: [1, 2, 3, 4]}  # retirar no aplica con un solo camión: solo enviar
    m4(i, solo, rng)
    assert solo == {0: [1, 2], 1: [3, 4]} or solo == {0: [1, 2], 2: [3, 4]}
    for _ in range(50):
        rutas = {0: [1, 2], 1: [3], 2: [4]}  # sin camiones libres: solo retirar
        m4(i, rutas, rng)
        invariantes(i, rutas)
        assert len(rutas) == 2


def test_m4_no_aplica_sin_libres_y_con_un_solo_camion():
    i = Instancia(escenario([1000, 1000]), matrices(matriz_lineal([0, 1, 2])))
    assert not MUTACIONES[3][1](i, {0: [1, 2]})
    i2 = Instancia(escenario([1000], camiones=[COMPACTO, COMPACTO]), matrices(matriz_lineal([0, 1])))
    assert not MUTACIONES[3][1](i2, {0: [1]})  # la ruta más larga tiene un solo punto


# -- reparación (aceptación 4, 17) -------------------------------------------------
def test_reparacion_de_capacidad_envia_otro_camion():
    esc = escenario([3000, 3000, 3000], camiones=[COMPACTO, COMPACTO])
    i = Instancia(esc, matrices(matriz_lineal([0, 1, 2, 3])))
    rutas = {0: [1, 2, 3]}
    reparar(i, rutas)
    invariantes(i, rutas)
    assert len(rutas) == 2  # se envió el camión libre; uno queda excedido porque no hay solución


def test_reparacion_termina_y_respeta_el_limite():
    esc = escenario([3000] * 6, camiones=[COMPACTO, COMPACTO, COMPACTO])
    i = Instancia(esc, matrices(matriz_lineal([0, 1, 2, 3, 4, 5, 6])))
    rutas = {0: [1, 2, 3, 4, 5, 6]}
    assert reparar(i, rutas) <= MOVIMIENTOS_REPARACION_POR_PUNTO * 6
    invariantes(i, rutas)


def test_reparacion_de_jornada_mueve_el_ultimo_punto():
    """Cada punto a 60 min base del depósito; juntos (con 60 min entre ellos) no llegan a las 10:00."""
    esc = escenario([100, 100], camiones=[COMPACTO, COMPACTO], servicio=(0, 0),
                    workday={"return_deadline": "10:00"})
    t = [[0, 60, 60], [60, 0, 60], [60, 60, 0]]
    i = Instancia(esc, matrices(matriz_lineal([0, 1, 2]), t))
    rutas = {0: [1, 2]}
    reparar(i, rutas)
    assert rutas == {0: [1], 1: [2]}
    assert evaluar(i, rutas).factible


def test_penalizada_nunca_entra_al_archivo(inst):
    rutas = {0: list(inst.puntos)}  # todo en un camión compacto: excede capacidad y cierre
    mala = algoritmo.Individuo(rutas, evaluar(inst, rutas), ((0, tuple(rutas[0])),))
    archivo = Archivo()
    archivo.agregar(mala)
    assert not mala.ev.factible and archivo.mejores == []


# -- ejecutar con los datos del ejemplo (aceptación 4, 6, 7, 11, 13) -------------
def test_resultado_valida_contra_el_contrato(resultado):
    Resultado.model_validate(resultado)
    assert resultado["estado"] == "con_solucion"
    assert len(resultado["evolucion"]) == 30
    assert [g["generacion"] for g in resultado["evolucion"]] == list(range(1, 31))


@pytest.mark.parametrize("n, minimo", [(5, 3), (10, 3), (15, 3), (34, 4), (42, 5), (46, 6), (100, 12)])
def test_minimo_de_puntos_movidos_es_el_12_por_ciento_con_piso_de_3(n, minimo):
    assert min_puntos_movidos(n) == minimo


def test_hasta_tres_soluciones_con_reparto_distinto_y_ordenadas(resultado, ejemplo):
    soluciones = resultado["soluciones"]
    assert 1 <= len(soluciones) <= 3
    assert [s["rango"] for s in soluciones] == list(range(1, len(soluciones) + 1))
    aptitudes = [s["aptitud"] for s in soluciones]
    assert aptitudes == sorted(aptitudes, reverse=True)
    for a, b in itertools.combinations(soluciones, 2):  # BC-R21
        assert puntos_movidos(a, b) >= min_puntos_movidos(len(ejemplo[0]["collection_points"]))


def test_la_primera_es_la_mejor_del_archivo(ejemplo, monkeypatch):
    esc, m = ejemplo
    vistas = []
    original = motor.elegir_mejores
    monkeypatch.setattr(motor, "elegir_mejores", lambda c, k: vistas.append((c, k)) or original(c, k))
    r = motor.ejecutar(esc, m, semilla=11)
    [(candidatas, minimo)] = vistas
    assert minimo == 4  # 34 puntos × 12 %
    assert r["soluciones"][0]["aptitud"] == max(c["aptitud"] for c in candidatas)
    assert all(c["retraso_min"] == 0 for s in candidatas for c in s["camiones"])  # ninguna penalizada


def test_soluciones_respetan_capacidad_ventana_y_cierre(resultado, ejemplo):
    esc, _ = ejemplo
    salidas = {f"{h // 60:02d}:{h % 60:02d}" for h in range(minutos("06:00"), minutos("09:00") + 1, 15)}
    for s in resultado["soluciones"]:
        for c in s["camiones"]:
            assert c["carga_kg"] <= c["capacidad_kg"]
            assert c["salida"] in salidas
            assert c["regreso"] <= esc["workday"]["return_deadline"] and c["retraso_min"] == 0


def test_enviados_tienen_ruta_y_no_enviados_no(resultado, ejemplo):
    esc, _ = ejemplo
    todos = [v["vehicle_id"] for v in esc["vehicles"]]
    for s in resultado["soluciones"]:
        enviados = [c["vehicle_id"] for c in s["camiones"]]
        assert all(c["puntos"] for c in s["camiones"])
        assert sorted(enviados + s["no_enviados"]) == sorted(todos) and not set(enviados) & set(s["no_enviados"])
        assert s["totales"]["camiones_enviados"] == len(enviados)
        puntos = sorted(p for c in s["camiones"] for p in c["puntos"])
        assert puntos == sorted(p["point_id"] for p in esc["collection_points"])


def test_metricas_despues_de_mutacion_y_antes_de_poda(ejemplo, monkeypatch):
    esc, m = ejemplo
    esc = {**esc, "genetic_algorithm": {**esc["genetic_algorithm"], "generations": 5}}
    vistas = []
    original = algoritmo.podar

    def podar_espia(inst, juntos, tamano, rng):
        vistas.append(metricas(juntos)[:3])  # lo que hay justo antes de podar: padres + hijos
        assert len(juntos) == 2 * tamano
        return original(inst, juntos, tamano, rng)

    monkeypatch.setattr(algoritmo, "podar", podar_espia)
    r = motor.ejecutar(esc, m, semilla=2)
    assert [(g["mejor"], g["promedio"], g["peor"]) for g in r["evolucion"]] == [
        tuple(round(x, 4) for x in v) for v in vistas]


def test_la_evolucion_cumple_peor_promedio_mejor_y_la_mejor_nunca_baja(resultado):
    e = resultado["evolucion"]
    assert all(g["peor"] <= g["promedio"] <= g["mejor"] for g in e)
    assert all(a["mejor"] <= b["mejor"] for a, b in zip(e, e[1:]))  # elitismo


def test_progreso_por_generacion(ejemplo):
    esc, m = ejemplo
    esc = {**esc, "genetic_algorithm": {**esc["genetic_algorithm"], "generations": 4}}
    eventos = []
    motor.ejecutar(esc, m, al_progresar=eventos.append, semilla=3)
    assert [e["generacion"] for e in eventos] == [1, 2, 3, 4]
    for e in eventos:
        EventoProgreso.model_validate(e)
        assert e["total_generaciones"] == 4


# -- determinismo -------------------------------------------------------------------
def test_misma_semilla_mismo_resultado(ejemplo, resultado):
    esc, m = ejemplo
    assert motor.ejecutar(esc, m, semilla=11) == resultado


def test_distinta_semilla_puede_diferir(ejemplo, resultado):
    esc, m = ejemplo
    otros = [motor.ejecutar(esc, m, semilla=s) for s in (12, 13)]
    for otro in otros:
        Resultado.model_validate(otro)
    assert any(o["evolucion"] != resultado["evolucion"] for o in otros)


# -- óptimo conocido por fuerza bruta -------------------------------------------
def test_encuentra_el_optimo_de_un_escenario_chico():
    demandas = [1500, 2500, 1000, 3000, 2000]
    esc = escenario(demandas, camiones=[COMPACTO, MEDIANO], genetic_algorithm=CHICO_GA)
    dist = [[0, 2, 5, 3, 6, 4], [2.2, 0, 3, 2, 5, 3], [5, 3.1, 0, 2, 2, 4],
            [3, 2, 2.4, 0, 3, 2], [6, 5, 2, 3.3, 0, 2], [4, 3, 4, 2, 2.1, 0]]
    m = matrices(dist, [[10 * d for d in fila] for fila in dist])
    inst = Instancia(esc, m)
    fijar_referencias(inst)
    mejor = None
    for asignacion in itertools.product((0, 1), repeat=5):
        grupos = {v: [j + 1 for j, a in enumerate(asignacion) if a == v] for v in (0, 1)}
        grupos = {v: g for v, g in grupos.items() if g}
        for ordenes in itertools.product(*(itertools.permutations(g) for g in grupos.values())):
            rutas = dict(zip(grupos, map(list, ordenes)))
            ev = evaluar(inst, rutas)
            if mejor is None or ev.clave < mejor.clave:
                mejor = ev
    r = motor.ejecutar(esc, m, semilla=4)
    assert mejor.factible
    assert r["soluciones"][0]["aptitud"] == round(mejor.aptitud, 4)


# -- favorecer un objetivo (aceptación 14) ----------------------------------------
def _con_pesos(esc, m, w_t, w_c, w_d):
    esc = {**esc, "objective_weights": {"w_time": w_t, "w_cost": w_c, "w_distance": w_d}}
    return motor.ejecutar(esc, m, semilla=8)["soluciones"][0]["totales"]


def test_favorecer_tiempo_o_distancia_cambia_la_ruta():
    """Un camión, dos puntos. D→P1→P2→D mide 3 km pero tarda 90 min; D→P2→P1→D mide 15 km y tarda 15 min."""
    esc = escenario([100, 100], genetic_algorithm=CHICO_GA)
    dist = [[0, 1, 5], [5, 0, 1], [1, 5, 0]]
    tiempo = [[0, 30, 5], [5, 0, 30], [30, 5, 0]]
    m = matrices(dist, tiempo)
    por_distancia, por_tiempo = _con_pesos(esc, m, 0, 0, 1), _con_pesos(esc, m, 1, 0, 0)
    assert por_distancia["distancia_km"] == 3 < por_tiempo["distancia_km"]
    assert por_tiempo["tiempo_min"] < por_distancia["tiempo_min"]


def test_favorecer_el_costo_lo_mejora(ejemplo):
    # En las matrices sintéticas el tiempo es casi proporcional a la distancia; el costo sí compite (costo fijo).
    esc, m = ejemplo
    por_costo = _con_pesos(esc, m, 0, 1, 0)
    assert por_costo["costo_mxn"] <= _con_pesos(esc, m, 0, 0, 1)["costo_mxn"]
    assert por_costo["costo_mxn"] <= _con_pesos(esc, m, 1, 0, 0)["costo_mxn"]


# -- finales distintos: escenario imposible y sin solución válida -----------------
def test_sin_solucion_valida_por_cierre():
    """Un solo camión; cada punto cabe en la jornada, pero los dos juntos no."""
    esc = escenario([100, 100], servicio=(0, 0), workday={"return_deadline": "10:00"}, genetic_algorithm=CHICO_GA)
    t = [[0, 60, 60], [60, 0, 60], [60, 60, 0]]
    r = motor.ejecutar(esc, matrices(matriz_lineal([0, 1, 2]), t), semilla=1)
    Resultado.model_validate(r)
    assert r["estado"] == "sin_solucion_valida" and r["soluciones"] == []
    [violacion] = r["mejor_no_valida"]["violaciones"]
    assert violacion["tipo"] == "regreso_tardio" and violacion["vehicle_id"] == "V1" and violacion["minutos"] > 0
    assert "el cierre es a las 10:00" in violacion["mensaje"]


def test_sin_solucion_valida_por_capacidad():
    """Tres puntos de 3,000 kg y dos camiones de 5,000: alcanza en total pero no se puede repartir."""
    esc = escenario([3000, 3000, 3000], camiones=[COMPACTO, COMPACTO], genetic_algorithm=CHICO_GA)
    r = motor.ejecutar(esc, matrices(matriz_lineal([0, 1, 2, 3])), semilla=1)
    assert r["estado"] == "sin_solucion_valida"
    assert [v["tipo"] for v in r["mejor_no_valida"]["violaciones"]] == ["capacidad_excedida"]


def test_escenario_imposible_con_matrices_y_cierre_exacto():
    """Perfil plano y servicio 0: un viaje de 480 min base saliendo 06:00 regresa a las 14:00 exactas."""
    plano = [{**f, "factor": 1.0} for f in BASE["traffic_profile"]]
    esc = escenario([100, 100], servicio=(0, 0), traffic_profile=plano, genetic_algorithm=CHICO_GA)
    t = [[0, 240, 1], [240, 0, 1], [1, 1, 0]]
    m = matrices(matriz_lineal([0, 1, 2]), t)
    motor.ejecutar(esc, m, semilla=1)  # exacto al cierre: se acepta
    t[1][0] += 1 / 60  # un segundo más
    with pytest.raises(motor.EscenarioImposible) as error:
        motor.ejecutar(esc, m, semilla=1)
    [problema] = error.value.problemas
    assert problema["codigo"] == "punto_fuera_de_jornada" and problema["point_id"] == "P01"
    assert problema["detalle"] == {"salida": "06:00", "regreso": "14:01", "cierre": "14:00"}


def test_escenario_invalido_no_se_optimiza():
    esc = escenario([6000])  # más que el camión más grande
    with pytest.raises(motor.EscenarioImposible) as error:
        motor.ejecutar(esc, matrices(matriz_lineal([0, 1])))
    assert error.value.problemas[0]["codigo"] == "punto_excede_capacidad"


def test_null_en_la_matriz_detiene_el_calculo():
    m = matrices(matriz_lineal([0, 1, 2]))
    m["distancia_km"][2][1] = None
    with pytest.raises(ErrorConectividad):
        motor.ejecutar(escenario([100, 100], genetic_algorithm=CHICO_GA), m)


def test_insertar_sin_espacio_va_a_la_ruta_con_mas_espacio(inst):
    esc = escenario([4000, 4000, 2000], camiones=[COMPACTO, COMPACTO])
    i = Instancia(esc, matrices(matriz_lineal([0, 1, 2, 3])))
    rutas = {0: [1], 1: [2]}
    assert insertar(i, rutas, 3) is False  # no cabe y no hay camiones libres
    invariantes(i, rutas)


# -- BC-R19 revisada y BC-R21: las tres mejores con reparto distinto ---------------------
def test_camiones_equivalentes_intercambiados_son_la_misma_solucion():
    esc = escenario([100, 100, 100], camiones=[COMPACTO, MEDIANO, COMPACTO])  # V1 y V3 equivalentes
    i = Instancia(esc, matrices(matriz_lineal([0, 1, 2, 3])))
    fijar_referencias(i)
    a, b = individuo(i, {0: [1, 2], 1: [3]}), individuo(i, {2: [1, 2], 1: [3]})
    assert a.canon == b.canon and a.rutas != b.rutas  # cada una conserva su camión real
    archivo = Archivo()
    archivo.agregar(a)
    archivo.agregar(b)
    assert archivo.mejores == [a]
    c = individuo(i, {1: [1, 2], 0: [3]})  # el mediano no es equivalente a un compacto
    assert c.canon != a.canon


def test_el_archivo_guarda_la_mejor_de_cada_reparto():
    esc = escenario([100, 100, 100], camiones=[COMPACTO, COMPACTO])
    i = Instancia(esc, matrices(matriz_lineal([0, 1, 2, 3])))
    fijar_referencias(i)
    buena, peor, otra = (individuo(i, r) for r in ({0: [1, 2, 3]}, {0: [2, 1, 3]}, {0: [1, 2], 1: [3]}))
    archivo = Archivo()
    for ind in (peor, otra, buena):
        archivo.agregar(ind)
    assert peor.ev.clave > buena.ev.clave
    assert sorted(archivo.mejores, key=lambda x: x.ev.clave) == archivo.mejores
    assert set(map(id, archivo.mejores)) == {id(buena), id(otra)}


def _sol(aptitud, *rutas):
    return {"rango": 0, "aptitud": aptitud, "camiones": [{"vehicle_id": f"V{k}", "puntos": r} for k, r in enumerate(rutas, 1)]}


A = _sol(0.6, ["P1", "P2", "P3"], ["P4", "P5", "P6"])
REORDENADA = _sol(0.59, ["P3", "P2", "P1"], ["P4", "P5", "P6"])
UN_PUNTO = _sol(0.58, ["P1", "P2"], ["P3", "P4", "P5", "P6"])
DOS_PUNTOS = _sol(0.57, ["P1", "P4", "P5"], ["P2", "P3", "P6"])


def test_reordenar_no_cuenta_y_mover_un_punto_si():
    elegidas = motor.elegir_mejores([A, REORDENADA, UN_PUNTO], 1)
    assert [s["aptitud"] for s in elegidas] == [0.6, 0.58] and [s["rango"] for s in elegidas] == [1, 2]


def test_con_un_minimo_mayor_se_rechazan_las_que_mueven_menos():
    assert puntos_movidos(A, UN_PUNTO) == 1 and puntos_movidos(A, DOS_PUNTOS) == 2
    assert [s["aptitud"] for s in motor.elegir_mejores([A, UN_PUNTO, DOS_PUNTOS], 2)] == [0.6, 0.57]
    assert [s["aptitud"] for s in motor.elegir_mejores([A, UN_PUNTO, DOS_PUNTOS], 1)] == [0.6, 0.58, 0.57]
    assert motor.elegir_mejores([A, UN_PUNTO, DOS_PUNTOS], 3) == [{**A, "rango": 1}]


def test_sin_suficientes_repartos_salen_menos_de_tres():
    """Un solo camión: todos los puntos van juntos, así que solo existe un reparto."""
    esc = escenario([100, 100, 100], genetic_algorithm=CHICO_GA)
    r = motor.ejecutar(esc, matrices(matriz_lineal([0, 1, 3, 6])), semilla=1)
    Resultado.model_validate(r)
    assert r["estado"] == "con_solucion" and len(r["soluciones"]) == 1 and r["soluciones"][0]["rango"] == 1


# -- contrato v1.1: hora de llegada por punto y aptitud con 4 decimales ------------------
def test_llegadas_de_una_ruta_hecha_a_mano_con_trafico():
    """Salida fija 06:45. D→P1 (20 min base): 15 min de reloj a ×1.15 consumen 13.04 base; los 6.96
    restantes van a ×1.55 = 10.78 min → llega 07:10.78 («07:11»). Servicio 4 min → 07:14.78.
    P1→P2 (20 base) a ×1.55 = 31 min → 07:45.78 («07:46»)."""
    esc = escenario([100, 100], genetic_algorithm=CHICO_GA,
                    workday={"departure_window_start": "06:45", "departure_window_end": "06:45"})
    d = [[0, 20, 50], [50, 0, 20], [10, 50, 0]]  # el sentido D→P1→P2→D es el corto
    r = motor.ejecutar(esc, matrices(d, d), semilla=1)
    Resultado.model_validate(r)
    [camion] = r["soluciones"][0]["camiones"]
    assert camion["puntos"] == ["P01", "P02"] and camion["salida"] == "06:45"
    assert camion["llegadas"] == ["07:11", "07:46"]


def test_llegadas_coherentes_con_salida_y_regreso(resultado):
    for s in resultado["soluciones"]:
        for c in s["camiones"]:
            assert len(c["llegadas"]) == len(c["puntos"])
            assert c["salida"] <= c["llegadas"][0] and c["llegadas"] == sorted(c["llegadas"])
            assert c["llegadas"][-1] <= c["regreso"]


def test_aptitud_con_cuatro_decimales(ejemplo, resultado):
    esc, m = ejemplo
    eventos = []
    motor.ejecutar({**esc, "genetic_algorithm": {**esc["genetic_algorithm"], "generations": 2}}, m,
                   al_progresar=eventos.append, semilla=3)
    valores = [s["aptitud"] for s in resultado["soluciones"]]
    valores += [g[k] for g in resultado["evolucion"] for k in ("mejor", "promedio", "peor")]
    valores += [e[k] for e in eventos for k in ("aptitud_mejor", "aptitud_promedio", "aptitud_peor")]
    assert all(round(v, 4) == v for v in valores)
    assert any(round(v, 3) != v for v in valores)  # de verdad trae el cuarto decimal


# -- Tarea 04 · C4: población menor que el torneo -------------------------------------
@pytest.mark.parametrize("poblacion", [2, 3])
def test_poblacion_menor_que_el_torneo(ejemplo, monkeypatch, poblacion):
    """Con población 2 el motor no falla, pero el torneo de 3 se reduce a 2 (toda la población) y el 20 %
    heurístico redondea a 0. Por eso el mínimo de la interfaz es el tamaño de torneo (3)."""
    esc, m = ejemplo
    esc = {**esc, "genetic_algorithm": {**esc["genetic_algorithm"], "population_size": poblacion, "generations": 1}}
    tamanos = []
    original = algoritmo.torneo

    def espia(poblacion_, rng):
        tamanos.append(min(TAMANO_TORNEO, len(poblacion_)))
        return original(poblacion_, rng)

    monkeypatch.setattr(algoritmo, "torneo", espia)
    r = motor.ejecutar(esc, m, semilla=1)
    Resultado.model_validate(r)
    assert r["estado"] == "con_solucion" and len(r["evolucion"]) == 1
    assert set(tamanos) == {min(TAMANO_TORNEO, poblacion)}
    assert (poblacion < TAMANO_TORNEO) == (set(tamanos) != {TAMANO_TORNEO})


# -- Tarea 04 · R9: el motor real respeta las generaciones del escenario -----------------
def test_motor_respeta_las_generaciones(ejemplo):
    """En modo demo el resultado es fijo (500 generaciones); el motor real usa las del escenario."""
    esc, m = ejemplo
    esc = {**esc, "genetic_algorithm": {**esc["genetic_algorithm"], "population_size": 10, "generations": 37}}
    eventos = []
    r = motor.ejecutar(esc, m, al_progresar=eventos.append, semilla=5)
    assert len(r["evolucion"]) == 37 and r["evolucion"][-1]["generacion"] == 37
    assert eventos[-1]["total_generaciones"] == 37 and eventos[-1]["generacion"] == 37

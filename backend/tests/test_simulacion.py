"""Parte B · simulación con tráfico, decodificador y evaluación (aceptación 2, 3, 9, 10, 12, 15, 19).

Los valores esperados se calculan a mano en cada prueba con el perfil del ejemplo:
00–06 ×1.00 · 06–07 ×1.15 · 07–09 ×1.55 · 09–13 ×1.20 · 13–15 ×1.40 · 15–18 ×1.20 · 18–20 ×1.50 · 20–24 ×1.05
"""

import random

import pytest

from siruga.decodificador import decodificar
from siruga.evaluacion import evaluar, fijar_referencias, totales
from siruga.genetico.parametros import LAMBDA_PENALIZACION
from siruga.simulacion import ErrorConectividad, Instancia, distancia_y_carga, recorrer, regreso
from siruga.tiempo import Perfil, hhmm, minutos

from tests.apoyo import BASE, COMPACTO, cargar, escenario, matrices, matriz_lineal

PERFIL = Perfil(BASE["traffic_profile"])
SIN_SERVICIO = (0, 0)


def ida_y_vuelta(base_total_min, servicio=SIN_SERVICIO, **cambios):
    """Un punto a mitad de un recorrido de ``base_total_min`` minutos en flujo libre."""
    mitad = base_total_min / 2
    esc = escenario([100], servicio=servicio, **cambios)
    return Instancia(esc, matrices([[0, 1], [1, 0]], [[0, mitad], [mitad, 0]]))


# -- reference_values.departure_check -----------------------------------------
def test_tres_horas_de_manejo_segun_la_salida():
    inst = ida_y_vuelta(180)
    assert regreso(inst, [1], minutos("09:00")) == pytest.approx(9 * 60 + 180 * 1.2)  # 12:36, 3.6 h
    # 06:00 → 07:00 consume 60/1.15 base; 07:00 → 09:00, 120/1.55; el resto, ×1.2.
    esperado = 9 * 60 + (180 - 60 / 1.15 - 120 / 1.55) * 1.2
    vuelta = regreso(inst, [1], minutos("06:00"))
    assert vuelta == pytest.approx(esperado)
    assert hhmm(vuelta) == "10:00" and round((vuelta - 360) / 60, 2) == 4.01


def test_cuatro_horas_de_manejo_saliendo_a_las_nueve():
    inst = ida_y_vuelta(240)
    # 09:00 → 13:00 consume 240/1.2 = 200 base; los 40 restantes, ×1.4 = 56 min → 13:56.
    assert regreso(inst, [1], minutos("09:00")) == pytest.approx(13 * 60 + 56)


def test_tramo_que_cruza_franjas():
    # Sale 06:50 con 20 min base: 10 min de reloj a ×1.15 (8.696 base) y el resto a ×1.55.
    assert PERFIL.avanzar(minutos("06:50"), 20) == pytest.approx(7 * 60 + (20 - 10 / 1.15) * 1.55)


def test_tramo_que_pasa_la_medianoche():
    assert PERFIL.avanzar(minutos("23:50"), 20) == pytest.approx(24 * 60 + (20 - 10 / 1.05))


def test_hora_pico_tarda_mas_y_mide_lo_mismo():
    inst = ida_y_vuelta(60)
    camion = inst.camiones[0]
    madrugada, pico = recorrer(inst, camion, [1], minutos("04:00")), recorrer(inst, camion, [1], minutos("07:10"))
    assert madrugada.duracion_min == pytest.approx(60)
    assert pico.duracion_min == pytest.approx(60 * 1.55)
    assert pico.distancia_km == madrugada.distancia_km == 2


def test_salir_mas_tarde_nunca_llega_antes():
    rng = random.Random(7)
    for _ in range(2000):
        base = rng.uniform(0.1, 400)
        t1 = rng.uniform(0, 1440)
        t2 = t1 + rng.uniform(0, 300)
        assert PERFIL.avanzar(t2, base) >= PERFIL.avanzar(t1, base) - 1e-9


# -- costo y carga (BC-R07, R08, R18) ----------------------------------------
def caso_chico():
    """1 camión compacto, 2 puntos (1,000 y 2,000 kg). D→P1 2 km/10 min, P1→P2 3 km/15 min, P2→D 4 km/20 min."""
    dist = [[0, 2, 5], [2.5, 0, 3], [4, 3.5, 0]]
    tiempo = [[0, 10, 25], [12, 0, 15], [20, 17, 0]]
    return Instancia(escenario([1000, 2000]), matrices(dist, tiempo))


def test_costo_de_un_caso_chico_calculado_a_mano():
    inst = caso_chico()
    r = recorrer(inst, inst.camiones[0], [1, 2], minutos("01:00"))  # madrugada: factor 1
    # Servicio: 3 + 10 = 13 min en P1, 3 + 20 = 23 min en P2.
    assert r.llegadas == pytest.approx([70, 98])  # 60+10; 70+13+15
    assert r.regreso == pytest.approx(141)  # 98+23+20
    # Litros: 2·0.30 + 3·(0.30 + 0.00003·1000) + 4·(0.30 + 0.00003·3000) = 0.6 + 0.99 + 1.56
    assert r.litros == pytest.approx(3.15)
    # Costo: 900 fijo + 3.15·26 + 225·81/60
    assert r.costo_mxn == pytest.approx(900 + 81.9 + 303.75)
    assert r.distancia_km == 9 and r.carga_kg == 3000


def test_carga_por_tramo():
    inst = caso_chico()
    km, km_carga, carga = distancia_y_carga(inst, [1, 2])
    assert (km, km_carga, carga) == (9, 2 * 0 + 3 * 1000 + 4 * 3000, 3000)  # sale vacío; regresa con todo


def test_matriz_asimetrica_da_tiempos_distintos_de_ida_y_vuelta():
    inst = caso_chico()
    camion = inst.camiones[0]
    ida, vuelta = recorrer(inst, camion, [1, 2], 60), recorrer(inst, camion, [2, 1], 60)
    assert ida.distancia_km == 9 and vuelta.distancia_km == 5 + 3.5 + 2.5
    assert ida.duracion_min == pytest.approx(10 + 13 + 15 + 23 + 20)
    assert vuelta.duracion_min == pytest.approx(25 + 23 + 17 + 13 + 12)


@pytest.mark.parametrize("cual", ["distancia_km", "tiempo_base_min"])
def test_null_en_la_matriz_es_error_de_conectividad(cual):
    m = matrices([[0, 2], [2, 0]])
    m[cual][1][0] = None
    with pytest.raises(ErrorConectividad, match="P01 a DEPOT"):
        Instancia(escenario([100]), m)


def test_matrices_en_otro_orden_se_reordenan():
    m = matrices([[0, 2, 5], [2.5, 0, 3], [4, 3.5, 0]])
    invertido = {"ubicaciones": m["ubicaciones"][::-1],
                 "distancia_km": [fila[::-1] for fila in m["distancia_km"][::-1]],
                 "tiempo_base_min": [fila[::-1] for fila in m["tiempo_base_min"][::-1]]}
    inst = Instancia(escenario([1000, 2000]), invertido)
    assert inst.distancia == [[0, 2, 5], [2.5, 0, 3], [4, 3.5, 0]]


# -- decodificador (BC-R17) ----------------------------------------------------
def test_decodificador_contra_probar_las_13_salidas():
    esc = cargar("ejemplo_escenario.json")
    inst = Instancia(esc, cargar("ejemplo_matrices.json"))
    rng = random.Random(3)
    assert len(inst.salidas) == 13
    for _ in range(30):
        ruta = rng.sample(list(inst.puntos), rng.randint(1, 15))
        salidas = [(h, regreso(inst, ruta, h)) for h in range(6 * 60, 9 * 60 + 1, 15)]
        validas = [(r - h, h, r) for h, r in salidas if r <= inst.cierre]
        salida, vuelta, retraso = decodificar(inst, ruta)
        if validas:
            duracion, h, r = min(validas)  # menor duración; en empate, la más temprana
            assert (salida, vuelta, retraso) == (h, pytest.approx(r), 0)
        else:
            assert salida == 360 and retraso == pytest.approx(salidas[0][1] - inst.cierre) and retraso > 0


def test_ruta_larga_que_a_las_nueve_incumple_el_cierre():
    """250 min base. 09:00 → 13:00 (200 base) + 50×1.4 = 14:10, tarde.
    08:45: 15/1.55 + 200 = 209.68 base a las 13:00; 40.32×1.4 → 13:56.45 (311.45 min), la más corta que llega."""
    inst = ida_y_vuelta(250)
    assert regreso(inst, [1], minutos("09:00")) == pytest.approx(14 * 60 + 10)
    salida, vuelta, retraso = decodificar(inst, [1])
    assert salida == minutos("08:45") and retraso == 0
    assert vuelta == pytest.approx(13 * 60 + (250 - 15 / 1.55 - 200) * 1.4)
    assert regreso(inst, [1], minutos("08:30")) - minutos("08:30") > vuelta - salida


def test_empate_elige_la_salida_mas_temprana():
    plano = [{**f, "factor": 1.0} for f in BASE["traffic_profile"]]
    inst = ida_y_vuelta(100, traffic_profile=plano)
    assert decodificar(inst, [1])[0] == minutos("06:00")


def test_sin_salida_a_tiempo_usa_la_mas_temprana_con_retraso():
    inst = ida_y_vuelta(500)
    salida, vuelta, retraso = decodificar(inst, [1])
    assert salida == minutos("06:00")
    assert retraso == pytest.approx(vuelta - minutos("14:00")) and retraso > 0


def test_regresar_exactamente_al_cierre_es_valido():
    inst = ida_y_vuelta(240, workday={"return_deadline": "13:56", "departure_window_start": "09:00"})
    assert decodificar(inst, [1]) == (minutos("09:00"), pytest.approx(minutos("13:56")), 0.0)


# -- evaluación (F, penalización, BC-R15) -------------------------------------
def test_aptitud_y_penalizacion_calculadas_a_mano():
    camiones = [COMPACTO, (2000, 0.30, 0.00003, 900, 225)]
    esc = escenario([1000, 2500], camiones=camiones)
    inst = Instancia(esc, matrices(matriz_lineal([0, 10, 20])))
    inst.referencias = (100.0, 1000.0, 10.0)
    buena = {0: [1, 2]}
    T, C, D, exceso, retraso = totales(inst, buena)
    ev = evaluar(inst, buena)
    w = 0.3333333333
    assert ev.factible and ev.F == pytest.approx(w * T / 100 + w * C / 1000 + 0.3333333334 * D / 10)
    assert ev.aptitud == pytest.approx(1 / (1 + ev.F))
    mala = {1: [1, 2]}  # 3,500 kg en un camión de 2,000: exceso 1,500/2,000
    ev_mala = evaluar(inst, mala)
    assert not ev_mala.factible
    assert ev_mala.F_pen == pytest.approx(ev_mala.F + LAMBDA_PENALIZACION * 1500 / 2000)
    assert ev_mala.aptitud == pytest.approx(1 / (1 + ev_mala.F_pen))
    assert ev.clave < ev_mala.clave


def test_valida_gana_a_invalida_aunque_tenga_peor_F():
    inst = ida_y_vuelta(200)
    inst.referencias = (1.0, 1.0, 1.0)
    valida = evaluar(inst, {0: [1]})
    inst.cierre = minutos("09:00")  # ahora la misma ruta regresa tarde
    inst.memoria.clear()
    invalida = evaluar(inst, {0: [1]})
    assert invalida.retraso_min > 0 and not invalida.factible
    from dataclasses import replace
    valida_cara = replace(valida, F=invalida.F * 100)
    assert valida_cara.clave < invalida.clave


def test_referencias_del_vecino_mas_cercano():
    """Recta: DEPOT=0, P1=1, P2=5, P3=2 km. Camión grande (5,000) primero: toma P1 (más cercano),
    luego P3; P2 (3,000 kg) ya no cabe y pasa al segundo camión."""
    camiones = [(2000, 0.3, 0.00003, 900, 225), (5000, 0.3, 0.00003, 900, 225), (3000, 0.3, 0.00003, 900, 225)]
    esc = escenario([1000, 3000, 1500], camiones=camiones)
    inst = Instancia(esc, matrices(matriz_lineal([0, 1, 5, 2])))
    rutas = fijar_referencias(inst)
    assert rutas == {1: [1, 3], 2: [2]}
    T, C, D, _, _ = totales(inst, rutas)
    assert inst.referencias == (T, C, D) and D == 4 + 10

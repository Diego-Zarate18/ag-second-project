"""Validación previa del escenario (F1, contrato §3, ``formal_model.feasibility_prechecks``).

Devuelve **todos** los problemas que se detectan sin matrices. ``punto_fuera_de_jornada`` aquí
usa una cota inferior: saliendo a la hora más temprana permitida, aunque el viaje de ida y vuelta
tardara 0 minutos, el servicio del punto ya termina después del cierre. La comprobación exacta,
con matrices y tráfico, la hace ``motor.ejecutar`` al empezar.
"""

from __future__ import annotations

import math
import re

from siruga.tiempo import MINUTOS_DIA, hhmm, minutos

TOLERANCIA_PESOS = 1e-6  # contrato §1: los pesos suman 1 con esta tolerancia
_HORA = re.compile(r"^(?:[01]\d|2[0-3]):[0-5]\d$|^24:00$")
_CAMPOS_CAMION = ("fuel_empty_l_km", "fuel_increase_l_km_per_kg", "fixed_dispatch_cost_mxn", "crew_cost_per_hour_mxn")


def _numero(valor) -> bool:
    return isinstance(valor, (int, float)) and not isinstance(valor, bool) and math.isfinite(valor)


def _kg(valor: float) -> str:
    return f"{valor:,.0f}"


def _hora(texto) -> int | None:
    return minutos(texto) if isinstance(texto, str) and _HORA.match(texto) else None


def _problema(codigo: str, mensaje: str, point_id=None, vehicle_id=None, **detalle) -> dict:
    return {"codigo": codigo, "point_id": point_id, "vehicle_id": vehicle_id, "mensaje": mensaje, "detalle": detalle}


def servicio_min(escenario: dict, demanda_kg: float) -> float:
    """BC-H12: tiempo fijo + minutos por kg."""
    costos = escenario["cost_parameters"]
    return costos["service_time_fixed_min"] + costos["service_time_min_per_kg"] * demanda_kg


def _coordenadas(escenario: dict) -> list[dict]:
    problemas, vistas = [], {}
    ubicaciones = ([(None, escenario["depot"])] if escenario.get("depot") else []) + [
        (p.get("point_id"), p) for p in escenario.get("collection_points") or []]
    for pid, u in ubicaciones:
        nombre = pid or "El depósito"
        lat, lon = u.get("latitude"), u.get("longitude")
        if not (_numero(lat) and _numero(lon) and -90 <= lat <= 90 and -180 <= lon <= 180):
            problemas.append(_problema("coordenadas_invalidas", f"{nombre} tiene coordenadas fuera de rango.",
                                       point_id=pid, latitude=lat, longitude=lon))
            continue
        if (lat, lon) in vistas:
            otro = vistas[(lat, lon)] or "el depósito"
            problemas.append(_problema("coordenadas_invalidas", f"{nombre} está en el mismo lugar que {otro}.",
                                       point_id=pid, repetida_con=vistas[(lat, lon)] or "DEPOT"))
        else:
            vistas[(lat, lon)] = pid
    return problemas


def _jornada(jornada: dict) -> tuple[list[dict], tuple[int, int, int, int] | None]:
    """Problemas de la jornada y, si es válida, (inicio, fin de ventana, cierre, paso) en minutos."""
    inicio, fin, cierre = (_hora(jornada.get(c)) for c in
                           ("departure_window_start", "departure_window_end", "return_deadline"))
    paso = jornada.get("step_minutes")
    problemas = []

    def malo(mensaje, **detalle):
        problemas.append(_problema("jornada_invalida", mensaje, **detalle))

    if None in (inicio, fin, cierre):
        malo("Las horas de la jornada deben tener formato HH:MM.")
    else:
        if fin < inicio:
            malo("La ventana de salida termina antes de empezar.", inicio=jornada["departure_window_start"],
                 fin=jornada["departure_window_end"])
        if cierre <= inicio:
            malo("La hora de cierre debe ser posterior al inicio de la ventana de salida.",
                 inicio=jornada["departure_window_start"], cierre=jornada["return_deadline"])
    if not (isinstance(paso, int) and not isinstance(paso, bool) and paso > 0):
        malo("El paso entre salidas debe ser un número entero de minutos mayor que 0.", step_minutes=paso)
    return problemas, (None if problemas else (inicio, fin, cierre, paso))


def _perfil(franjas) -> list[dict]:
    problemas = []

    def malo(mensaje, **detalle):
        problemas.append(_problema("perfil_trafico_invalido", mensaje, **detalle))

    if not franjas:
        malo("Falta el perfil de tráfico.")
        return problemas
    esperado = 0  # cada franja empieza donde terminó la anterior; la primera a las 00:00
    for n, franja in enumerate(franjas, start=1):
        inicio, fin, factor = _hora(franja.get("start")), _hora(franja.get("end")), franja.get("factor")
        if inicio is None or fin is None or inicio != esperado or fin <= inicio:
            malo(f"La franja {n} no continúa a la anterior: hay un hueco o un traslape.", franja=n,
                 start=franja.get("start"), end=franja.get("end"))
            return problemas
        if not (_numero(factor) and factor >= 1):
            malo(f"El factor de la franja {n} debe ser 1 o mayor.", franja=n, factor=factor)
        esperado = fin
    if esperado != MINUTOS_DIA:
        malo("El perfil de tráfico debe terminar a las 24:00.", fin=hhmm(esperado))
    return problemas


def validar(escenario: dict) -> list[dict]:
    puntos = escenario.get("collection_points") or []
    camiones = escenario.get("vehicles") or []
    problemas = []
    if not escenario.get("depot"):
        problemas.append(_problema("sin_deposito", "Falta ubicar el depósito."))
    if not puntos:
        problemas.append(_problema("sin_puntos", "No hay puntos de recolección."))
    if not camiones:
        problemas.append(_problema("sin_vehiculos", "No hay camiones en la flota."))
    problemas += _coordenadas(escenario)

    demandas_ok = []
    for p in puntos:
        q = p.get("waste_demand_kg")
        if _numero(q) and q > 0:
            demandas_ok.append(p)
        else:
            problemas.append(_problema("demanda_invalida", f"{p.get('point_id')} debe tener una cantidad de basura mayor que 0 kg.",
                                       point_id=p.get("point_id"), demanda_kg=q))

    capacidades = []
    for v in camiones:
        vid, capacidad = v.get("vehicle_id"), v.get("capacity_kg")
        if not (_numero(capacidad) and capacidad > 0):
            problemas.append(_problema("capacidad_invalida", f"{vid} debe tener una capacidad mayor que 0 kg.",
                                       vehicle_id=vid, campo="capacity_kg", valor=capacidad))
        else:
            capacidades.append(capacidad)
        for campo in _CAMPOS_CAMION:
            if not (_numero(v.get(campo)) and v[campo] >= 0):
                problemas.append(_problema("capacidad_invalida", f"{vid} tiene un valor inválido en {campo}.",
                                           vehicle_id=vid, campo=campo, valor=v.get(campo)))

    problemas_jornada, jornada = _jornada(escenario.get("workday") or {})
    problemas += problemas_jornada
    problemas += _perfil(escenario.get("traffic_profile"))

    pesos = escenario.get("objective_weights") or {}
    valores = [pesos.get(c) for c in ("w_time", "w_cost", "w_distance")]
    if not all(_numero(w) and w >= 0 for w in valores):
        problemas.append(_problema("pesos_invalidos", "Los pesos no pueden ser negativos.", pesos=valores))
    elif abs(sum(valores) - 1) > TOLERANCIA_PESOS:
        problemas.append(_problema("pesos_invalidos", f"Los pesos deben sumar 1 (ahora suman {sum(valores):.4f}).",
                                   suma=sum(valores)))

    # BC-R10: un punto contra el camión más grande y la demanda total contra la flota.
    if capacidades and len(capacidades) == len(camiones):
        mayor = max(capacidades)
        for p in demandas_ok:
            if p["waste_demand_kg"] > mayor:
                problemas.append(_problema(
                    "punto_excede_capacidad",
                    f"{p['point_id']} tiene {_kg(p['waste_demand_kg'])} kg y el camión más grande carga {_kg(mayor)} kg.",
                    point_id=p["point_id"], demanda_kg=p["waste_demand_kg"], capacidad_max_kg=mayor))
        if len(demandas_ok) == len(puntos):
            total, flota = sum(p["waste_demand_kg"] for p in puntos), sum(capacidades)
            if total > flota:
                problemas.append(_problema(
                    "flota_insuficiente",
                    f"Hay {_kg(total)} kg de basura y entre todos los camiones cargan {_kg(flota)} kg.",
                    demanda_total_kg=total, capacidad_total_kg=flota))

    # BC-R11 con cota inferior (viaje de 0 minutos); regresar exactamente al cierre es válido.
    costos = escenario.get("cost_parameters") or {}
    if jornada and all(_numero(costos.get(c)) for c in ("service_time_fixed_min", "service_time_min_per_kg")):
        inicio, _, cierre, _ = jornada
        for p in demandas_ok:
            regreso = inicio + servicio_min(escenario, p["waste_demand_kg"])
            if regreso > cierre:
                problemas.append(_problema(
                    "punto_fuera_de_jornada",
                    f"{p['point_id']} no alcanza: solo su servicio termina a las {hhmm(regreso, True)} saliendo a las "
                    f"{hhmm(inicio)}, y el cierre es a las {hhmm(cierre)}.",
                    point_id=p["point_id"], salida=hhmm(inicio), regreso_minimo=hhmm(regreso, True), cierre=hhmm(cierre)))
    return problemas

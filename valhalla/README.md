# Valhalla para SIRUGA (Suchiapa)

Valhalla propio en Docker que responde matrices y rutas de Suchiapa. Lo usa
`backend/siruga/valhalla.py` en `http://localhost:8002` (cámbialo con `SIRUGA_VALHALLA_URL`).

- **Imagen:** `ghcr.io/valhalla/valhalla-scripted:latest`, la oficial con script de arranque.
  Construye los tiles con los `.osm.pbf` que encuentre en `custom_files/` y guarda ahí
  `valhalla.json`. Los límites de servicio no tienen variable de entorno: se editan en
  `custom_files/valhalla.json` y se reinicia el contenedor (documentación consultada el
  2026-11-29: `docker/README.md` del repositorio de Valhalla).
- **Mapa:** extracto de México de Geofabrik recortado a la zona de trabajo con `osmium extract`.
- **Caja (zona de trabajo):** oeste −93.46, sur 16.27, este −92.86, norte 16.77, guardada en
  `valhalla/caja.txt` (una sola fuente: la usan `preparar.ps1` y la API). Es la unión de
  Suchiapa con margen (la caja anterior, −93.29 a −92.99 y 16.44 a 16.74: municipio del INEGI
  16°29'–16°42' N y 93°02'–93°15' O, más ~4 km) y el rectángulo de todos los puntos y el
  depósito de `datos/siruga-escenario-2026-12-03.json` más 3 km, redondeado hacia fuera a dos
  decimales. Abarca Suchiapa, Tuxtla Gutiérrez y Chiapa de Corzo (Tarea 10).
- **Fuera de la caja no se calcula:** Valhalla mandaría el punto a la calle más cercana dentro
  del recorte y los totales saldrían más bajos de lo real. La API (modo real) devuelve el
  problema «fuera del mapa de Valhalla (no se puede calcular)» y la interfaz bloquea «Ejecutar».
  Fuera de Suchiapa pero dentro de la caja solo es aviso.
- **Límites:** `service_limits.auto.max_matrix_location_pairs = 10000` (100×100; por defecto
  2500, justo 50×50) y `max_locations = 100` para rutas (por defecto 20).

## Requisitos
- Windows con Docker Desktop (WSL2) en marcha y PowerShell.
- Unos 2 GB libres: el extracto de México pesa unos 650 MB; el recorte y los tiles son pequeños.

## Pasos
1. Si ya descargaste el extracto de México, déjalo en `valhalla\fuente\` o en
   `valhalla\custom_files\`; el script lo mueve a `fuente\`. Si no lo tienes, el script lo
   descarga de `https://download.geofabrik.de/north-america/mexico-latest.osm.pbf`.
2. Desde la raíz del repositorio:
   ```powershell
   powershell -ExecutionPolicy Bypass -File valhalla\preparar.ps1
   ```
   El script:
   - recorta Suchiapa con osmium en un contenedor `debian:stable-slim`, sin instalar nada en
     Windows;
   - levanta el contenedor `siruga-valhalla` y espera a que construya los tiles, mostrando
     cuánto tardó;
   - sube los límites, reinicia y prueba una matriz pequeña.
3. Comprueba que funciona:
   - En el navegador, `http://localhost:8002/status`.
   - Las pruebas de integración: `pytest -m valhalla -s`. Muestran cuánto tarda la matriz de 35×35.

## Uso diario
```powershell
docker compose -f valhalla\docker-compose.yml up -d     # encender (ya no reconstruye)
docker compose -f valhalla\docker-compose.yml down      # apagar
```
Para reconstruir todo, por ejemplo con otra caja o un extracto nuevo:
`valhalla\preparar.ps1 -Reconstruir`.

### Repetir o cambiar la caja
1. Calcula la caja nueva (oeste,sur,este,norte): el rectángulo de los puntos y el depósito del
   escenario, más 3 km (≈0.027° de latitud y ≈0.028° de longitud a 16.5° N), unido con la caja
   de Suchiapa, y redondeado hacia fuera a dos decimales.
2. Reconstruye con ella; el script la guarda en `valhalla\caja.txt` al recortar (así la API
   bloquea con la misma caja):
   ```powershell
   powershell -ExecutionPolicy Bypass -File valhalla\preparar.ps1 -Reconstruir -Caja "-93.46,16.27,-92.86,16.77"
   ```
   Sin `-Caja` usa la de `caja.txt`. Reinicia la API para que lea la caja nueva.

## Contorno de Suchiapa (mapa)
`frontend/datos/suchiapa.geojson` es el límite municipal de OpenStreetMap (relación
`boundary=administrative`, `name=Suchiapa`, `admin_level=6`), simplificado a unos 20 m. Para
regenerarlo (osmium en Docker, como el recorte):
```powershell
powershell -ExecutionPolicy Bypass -File valhalla\contorno.ps1
```
No está verificado contra el límite oficial del INEGI.

## Calles de Suchiapa (mapa y aviso de distancia)
`frontend/datos/calles_suchiapa.geojson` son las calles de OpenStreetMap por las que se puede ir en auto
(`highway=motorway…service` y sus `_link`; sin las de acceso `no`/`private`), recortadas a la caja del
municipio de Suchiapa + 2 km (−93.260, 16.477, −93.022, 16.713), simplificadas a ~5 m y con 5 decimales
(3,011 líneas, 12,226 vértices, 254 KB). La interfaz las dibuja desde el zoom 14 y calcula con ellas a
cuántos metros de la calle queda cada punto (aviso a más de 100 m; no bloquea). **Es una estimación:**
no es exactamente la red de Valhalla (que además usa, por ejemplo, `track`). Fuera de esa caja no se
estima. Para regenerarlas (osmium en Docker, como el contorno):
```powershell
powershell -ExecutionPolicy Bypass -File valhalla\calles.ps1
```
`scripts/comparar_calles.py` compara esa distancia con `/locate` de Valhalla.

## Qué no se versiona
`valhalla/fuente/`, `valhalla/custom_files/` (tiles, `valhalla.json`, recorte) y cualquier
`*.osm.pbf`: están en `.gitignore`.

## Si algo falla
- **«Docker no responde»:** abre Docker Desktop y espera a que diga *Engine running*.
- **El contenedor se detiene al construir:** baja `server_threads` en `docker-compose.yml` o
  dale más memoria a WSL2.
- **Un punto fuera de toda calle:** Valhalla lo ubica en la calle más cercana dentro de su radio
  de búsqueda. Si no encuentra ninguna, el cliente deja `null` en su fila y columna, y la API lo
  informa como `punto_sin_conexion`.

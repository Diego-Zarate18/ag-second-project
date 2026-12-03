# Valhalla para SIRUGA (Suchiapa)

Valhalla propio en Docker que responde matrices y rutas de Suchiapa. Lo usa
`backend/siruga/valhalla.py` en `http://localhost:8002` (cámbialo con `SIRUGA_VALHALLA_URL`).

- **Imagen:** `ghcr.io/valhalla/valhalla-scripted:latest`, la oficial con script de arranque.
  Construye los tiles con los `.osm.pbf` que encuentre en `custom_files/` y guarda ahí
  `valhalla.json`. Los límites de servicio no tienen variable de entorno: se editan en
  `custom_files/valhalla.json` y se reinicia el contenedor (documentación consultada el
  2026-11-29: `docker/README.md` del repositorio de Valhalla).
- **Mapa:** extracto de México de Geofabrik recortado a Suchiapa con `osmium extract`.
- **Caja:** oeste −93.29, sur 16.44, este −92.99, norte 16.74. El municipio está entre
  16°29' y 16°42' N y entre 93°02' y 93°15' O (INEGI); se agregan unos 4 km de margen para
  la carretera a Tuxtla y los depósitos fuera del centro. Se cambia con `-Caja`.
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

## Contorno de Suchiapa (mapa)
`frontend/datos/suchiapa.geojson` es el límite municipal de OpenStreetMap (relación
`boundary=administrative`, `name=Suchiapa`, `admin_level=6`), simplificado a unos 20 m. Para
regenerarlo (osmium en Docker, como el recorte):
```powershell
powershell -ExecutionPolicy Bypass -File valhalla\contorno.ps1
```
No está verificado contra el límite oficial del INEGI.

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

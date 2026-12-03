<#
.SYNOPSIS
  Extrae las calles por las que se puede ir en auto en Suchiapa (+ 2 km) para pintarlas en el mapa.
.DESCRIPTION
  1. Con osmium en un contenedor Debian (como contorno.ps1) filtra las vías highway=motorway…service
     (y sus _link) del extracto de México, las recorta a la caja del municipio + 2 km y las exporta
     a valhalla\fuente\calles-suchiapa.geojson.
  2. scripts\calles_suchiapa.py quita las de acceso prohibido, las simplifica (~5 m) y escribe
     frontend\datos\calles_suchiapa.geojson (versionado).
  Es la lista de OpenStreetMap, no la de Valhalla: sirve para orientar al colocar puntos (estimación).
.EXAMPLE
  powershell -ExecutionPolicy Bypass -File valhalla\calles.ps1
#>
$ErrorActionPreference = "Stop"
$base = $PSScriptRoot
# Municipio de Suchiapa (frontend\datos\suchiapa.geojson: -93.2410,16.4956 a -93.0419,16.6948) + ~2 km.
$caja = "-93.260,16.477,-93.022,16.713"
$clases = "motorway,motorway_link,trunk,trunk_link,primary,primary_link,secondary,secondary_link,tertiary,tertiary_link,unclassified,residential,living_street,service"
$mexico = Get-ChildItem (Join-Path $base "fuente") -Filter "*.osm.pbf" | Sort-Object LastWriteTime -Descending | Select-Object -First 1
if (-not $mexico) { throw "Falta el extracto de México en valhalla\fuente\ (ver preparar.ps1)." }
docker run --rm -v "${base}:/data" debian:stable-slim sh -c "apt-get update -qq >/dev/null && apt-get install -y -qq osmium-tool >/dev/null && osmium extract --overwrite -b $caja -o /tmp/zona.osm.pbf /data/fuente/$($mexico.Name) && osmium tags-filter --overwrite -o /tmp/calles.osm.pbf /tmp/zona.osm.pbf w/highway=$clases && osmium export --overwrite --geometry-types=linestring -f geojson -o /data/fuente/calles-suchiapa.geojson /tmp/calles.osm.pbf"
if ($LASTEXITCODE -ne 0) { throw "osmium no pudo extraer las calles." }
& python (Join-Path $base "..\scripts\calles_suchiapa.py") (Join-Path $base "fuente\calles-suchiapa.geojson") (Join-Path $base "..\frontend\datos\calles_suchiapa.geojson")
if ($LASTEXITCODE -ne 0) { throw "No se pudieron simplificar las calles." }

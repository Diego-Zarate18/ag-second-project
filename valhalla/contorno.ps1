<#
.SYNOPSIS
  Extrae el límite municipal de Suchiapa (relación administrativa de OSM) para el contorno del mapa.
.DESCRIPTION
  1. Con osmium en un contenedor Debian (como preparar.ps1) filtra del extracto de México la relación
     boundary=administrative con name=Suchiapa y la exporta a valhalla\fuente\suchiapa-limite.geojson.
  2. scripts\contorno_suchiapa.py la simplifica y escribe frontend\datos\suchiapa.geojson (versionado).
  No está verificado que coincida con el límite oficial del INEGI: es el de OpenStreetMap.
.EXAMPLE
  powershell -ExecutionPolicy Bypass -File valhalla\contorno.ps1
#>
$ErrorActionPreference = "Stop"
$base = $PSScriptRoot
$mexico = Get-ChildItem (Join-Path $base "fuente") -Filter "*.osm.pbf" | Sort-Object LastWriteTime -Descending | Select-Object -First 1
if (-not $mexico) { throw "Falta el extracto de México en valhalla\fuente\ (ver preparar.ps1)." }
# tags-filter une sus expresiones con «o»: se filtra dos veces para pedir las dos etiquetas a la vez.
docker run --rm -v "${base}:/data" debian:stable-slim sh -c "apt-get update -qq >/dev/null && apt-get install -y -qq osmium-tool >/dev/null && osmium tags-filter --overwrite -o /tmp/limites.osm.pbf /data/fuente/$($mexico.Name) r/boundary=administrative && osmium tags-filter --overwrite -o /tmp/suchiapa.osm.pbf /tmp/limites.osm.pbf r/name=Suchiapa && osmium export --overwrite --geometry-types=polygon -f geojson -o /data/fuente/suchiapa-limite.geojson /tmp/suchiapa.osm.pbf"
if ($LASTEXITCODE -ne 0) { throw "osmium no pudo extraer el límite." }
& python (Join-Path $base "..\scripts\contorno_suchiapa.py") (Join-Path $base "fuente\suchiapa-limite.geojson") (Join-Path $base "..\frontend\datos\suchiapa.geojson")
if ($LASTEXITCODE -ne 0) { throw "No se pudo simplificar el límite." }

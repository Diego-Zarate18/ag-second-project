<#
.SYNOPSIS
  Prepara Valhalla con el mapa de Suchiapa para SIRUGA (Windows + Docker Desktop).
.DESCRIPTION
  1. Busca el extracto de México (.osm.pbf) en valhalla\fuente\ (o en custom_files) o lo descarga de Geofabrik.
  2. Lo recorta a Suchiapa con margen usando osmium dentro de un contenedor Debian (no instala nada en Windows).
  3. Levanta Valhalla con docker compose y espera a que construya los tiles (mide cuánto tarda).
  4. Sube los límites de matriz y de rutas en custom_files\valhalla.json y reinicia.
  5. Prueba una matriz pequeña.
.EXAMPLE
  powershell -ExecutionPolicy Bypass -File valhalla\preparar.ps1
.EXAMPLE
  powershell -ExecutionPolicy Bypass -File valhalla\preparar.ps1 -Reconstruir
#>
param(
    # Caja oeste,sur,este,norte. Por defecto la de valhalla\caja.txt (la misma que usa la API para bloquear
    # puntos fuera del mapa): Suchiapa con margen y el área del escenario del usuario + 3 km (Tarea 10).
    [string]$Caja = (Get-Content (Join-Path $PSScriptRoot "caja.txt") -Raw).Trim(),
    # Vuelve a recortar y borra los tiles para construirlos de nuevo.
    [switch]$Reconstruir,
    [string]$Url = "http://localhost:8002",
    [int]$MinutosMaximos = 60
)
$ErrorActionPreference = "Stop"
$base = $PSScriptRoot
$fuente = Join-Path $base "fuente"
$custom = Join-Path $base "custom_files"
$recorte = Join-Path $custom "suchiapa.osm.pbf"
$configuracion = Join-Path $custom "valhalla.json"
# Límites: 100 x 100 ubicaciones por matriz (necesitamos 35 x 35) y rutas de hasta 100 paradas.
$limites = @{ max_matrix_location_pairs = 10000; max_locations = 100; max_matrix_distance = 400000 }

function Paso([string]$texto) { Write-Host "`n== $texto" -ForegroundColor Cyan }

function Esperar-Valhalla {
    $reloj = [Diagnostics.Stopwatch]::StartNew()
    while ($reloj.Elapsed.TotalMinutes -lt $MinutosMaximos) {
        try {
            if ((Invoke-WebRequest "$Url/status" -UseBasicParsing -TimeoutSec 5).StatusCode -eq 200) {
                return $reloj.Elapsed
            }
        } catch { }
        $corriendo = docker inspect -f "{{.State.Running}}" siruga-valhalla 2>$null
        if ($corriendo -ne "true") {
            docker logs --tail 40 siruga-valhalla
            throw "El contenedor siruga-valhalla se detuvo. Revisa el registro de arriba."
        }
        Write-Host -NoNewline "."
        Start-Sleep -Seconds 10
    }
    throw "Valhalla no respondió en $MinutosMaximos minutos. Revisa: docker logs siruga-valhalla"
}

Paso "Comprobando Docker"
docker version --format "{{.Server.Version}}" *> $null
if ($LASTEXITCODE -ne 0) { throw "Docker no responde. Abre Docker Desktop y espera a que diga 'Engine running'." }
New-Item -ItemType Directory -Force $fuente, $custom | Out-Null

Paso "Extracto de México"
# Valhalla construye TODOS los .osm.pbf de custom_files: el de México debe vivir en fuente\.
Get-ChildItem $custom -Filter "mexico*.osm.pbf" | ForEach-Object {
    Move-Item $_.FullName $fuente -Force
    Write-Host "Movido $($_.Name) a valhalla\fuente\"
}
$mexico = Get-ChildItem $fuente -Filter "*.osm.pbf" | Sort-Object LastWriteTime -Descending | Select-Object -First 1
if (-not $mexico) {
    $destino = Join-Path $fuente "mexico-latest.osm.pbf"
    Write-Host "Descargando mexico-latest.osm.pbf de Geofabrik (cientos de MB)..."
    curl.exe -L --fail -o $destino "https://download.geofabrik.de/north-america/mexico-latest.osm.pbf"
    if ($LASTEXITCODE -ne 0) { throw "No se pudo descargar el extracto de Geofabrik." }
    $mexico = Get-Item $destino
}
Write-Host ("Fuente: {0} ({1:N0} MB)" -f $mexico.Name, ($mexico.Length / 1MB))

if ($Reconstruir) {
    Paso "Borrando tiles anteriores"
    Push-Location $base; docker compose down; Pop-Location
    Get-ChildItem $custom | Remove-Item -Recurse -Force
}

if (-not (Test-Path $recorte)) {
    Paso "Recortando Suchiapa ($Caja) con osmium"
    docker run --rm -v "${base}:/data" debian:stable-slim sh -c "apt-get update -qq >/dev/null && apt-get install -y -qq osmium-tool >/dev/null && osmium extract --bbox $Caja --overwrite -o /data/custom_files/suchiapa.osm.pbf /data/fuente/$($mexico.Name)"
    if ($LASTEXITCODE -ne 0) { throw "osmium no pudo recortar el extracto." }
    # La API lee caja.txt: debe ser la caja con la que se construyeron los tiles.
    [IO.File]::WriteAllText((Join-Path $base "caja.txt"), "$Caja`n")
}
Write-Host ("Recorte: suchiapa.osm.pbf ({0:N1} MB)" -f ((Get-Item $recorte).Length / 1MB))

Paso "Levantando Valhalla (la primera vez construye los tiles)"
Push-Location $base; docker compose up -d; Pop-Location
if ($LASTEXITCODE -ne 0) { throw "docker compose no pudo levantar el contenedor." }
$duracion = Esperar-Valhalla
Write-Host ("`nValhalla respondió en {0:N1} min" -f $duracion.TotalMinutes)

Paso "Ajustando límites de matriz y rutas"
$config = Get-Content -Raw $configuracion | ConvertFrom-Json
$auto = $config.service_limits.auto
$cambio = $false
foreach ($clave in $limites.Keys) {
    if ($auto.$clave -lt $limites[$clave]) {
        $auto | Add-Member -NotePropertyName $clave -NotePropertyValue $limites[$clave] -Force
        $cambio = $true
    }
}
if ($cambio) {
    # Sin BOM: Valhalla no acepta un JSON con BOM.
    [IO.File]::WriteAllText($configuracion, ($config | ConvertTo-Json -Depth 50), (New-Object Text.UTF8Encoding $false))
    Push-Location $base; docker compose restart; Pop-Location
    $null = Esperar-Valhalla
    Write-Host "`nLímites aplicados y Valhalla reiniciado."
} else {
    Write-Host "Los límites ya estaban ajustados."
}

Paso "Prueba rápida"
$cuerpo = @{
    sources = @(@{ lat = 16.6244; lon = -93.1031 }, @{ lat = 16.6312; lon = -93.1048 })
    targets = @(@{ lat = 16.6244; lon = -93.1031 }, @{ lat = 16.6312; lon = -93.1048 })
    costing = "auto"; costing_options = @{ auto = @{ shortest = $true } }; units = "kilometers"
} | ConvertTo-Json -Depth 5
$respuesta = Invoke-RestMethod -Method Post -Uri "$Url/sources_to_targets" -Body $cuerpo -ContentType "application/json"
$km = $respuesta.sources_to_targets[0][1].distance
Write-Host "Depósito -> P01: $km km"
Write-Host "`nListo. Para apagarlo: docker compose -f valhalla\docker-compose.yml down" -ForegroundColor Green

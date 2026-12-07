$ErrorActionPreference = "Stop"

$runtimeRoot = "D:\tools\promoscanner-runtime"
$jdkHome = Join-Path $runtimeRoot "jdk"
$kcHome = Join-Path $runtimeRoot "keycloak"
$importDir = Join-Path $kcHome "data\import"
$realmSource = Join-Path $PSScriptRoot "keycloak\realm-export.json"
$themeSource = Join-Path $PSScriptRoot "keycloak\themes\promoscanner"
$themeTarget = Join-Path $kcHome "themes\promoscanner"

New-Item -ItemType Directory -Force -Path $importDir | Out-Null
Copy-Item -Path $realmSource -Destination (Join-Path $importDir "realm-export.json") -Force

if (Test-Path $themeTarget) {
  Remove-Item -Recurse -Force $themeTarget
}
Copy-Item -Path $themeSource -Destination $themeTarget -Recurse -Force

# Clear local H2 dev DB so realm-export.json (theme/locales/users) always applies cleanly on restart
$h2Dir = Join-Path $kcHome "data\h2"
if (Test-Path $h2Dir) {
  Remove-Item -Recurse -Force $h2Dir
}

$env:JAVA_HOME = $jdkHome
$env:Path = "$jdkHome\bin;" + $env:Path
$env:KC_BOOTSTRAP_ADMIN_USERNAME = "admin"
$env:KC_BOOTSTRAP_ADMIN_PASSWORD = "admin"

Write-Host "A iniciar Keycloak 26 em http://localhost:8085 (realm: promoscanner | tema: promoscanner)..." -ForegroundColor Green
& (Join-Path $kcHome "bin\kc.bat") start-dev --import-realm --http-port=8085 --spi-theme-static-max-age=-1 --spi-theme-cache-themes=false --spi-theme-cache-templates=false

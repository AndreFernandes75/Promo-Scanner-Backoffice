$env:Path = "C:\Program Files\nodejs;$env:APPDATA\npm;" + $env:Path
Set-Location (Join-Path $PSScriptRoot "frontend")
Write-Host "A iniciar Promo-Scanner Backoffice Angular em http://localhost:4200 ..." -ForegroundColor Green
npm start

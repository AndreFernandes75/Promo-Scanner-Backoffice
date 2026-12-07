$ErrorActionPreference = "Stop"

$minioDir = "D:\tools\promoscanner-runtime\minio"
$minioExe = Join-Path $minioDir "minio.exe"
$minioData = Join-Path $minioDir "data"

New-Item -ItemType Directory -Force -Path $minioData | Out-Null

$env:MINIO_ROOT_USER = "minioadmin"
$env:MINIO_ROOT_PASSWORD = "minioadmin123"

Write-Host "A iniciar MinIO S3 API em http://localhost:9000 e Consola em http://localhost:9001 ..." -ForegroundColor Green
& $minioExe server $minioData --address ":9000" --console-address ":9001"

# Full P1 + P2 + P3 gate — outlet-service on :3100
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot

Write-Host "=== domain-ticket unit tests ==="
Push-Location $root
pnpm --filter @weighbridge/domain-ticket test
if ($LASTEXITCODE -ne 0) { Pop-Location; throw "domain-ticket tests failed" }
Pop-Location

Write-Host ""
Write-Host "=== P1 + P2 ==="
& "$PSScriptRoot\verify-p1-p2.ps1"

Write-Host ""
Write-Host "=== P3 ==="
& "$PSScriptRoot\verify-p3.ps1"

Write-Host ""
Write-Host "=== owner cancel labels ==="
$base = "http://localhost:3100"
$own = Invoke-RestMethod "$base/auth/login" -Method POST -Body '{"username":"owner","password":"owner123"}' -ContentType "application/json"
$rows = (Invoke-RestMethod "$base/tickets?limit=30" -Headers @{ Authorization = "Bearer $($own.token)" }).tickets
$gst = $rows | Where-Object { $_.status -eq "C" -and $_.cancelReasonCode -eq "GST03" } | Select-Object -First 1
if (-not $gst) {
  Write-Host "  skip: no GST03 cancelled ticket in last 30; run verify-p3 first"
} elseif ($gst.cancelReasonLabel -ne "Weighing error") {
  throw "owner expected GST03 label Weighing error got $($gst.cancelReasonLabel)"
} else {
  Write-Host "  OK owner sees GST03 label"
}

Write-Host ""
Write-Host "PASS — P1, P2, P3 automated gates (+ domain tests)."
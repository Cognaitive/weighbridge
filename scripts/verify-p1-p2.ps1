# P1/P2 automated gate checks (run while outlet-service is up on :3100)
$ErrorActionPreference = "Stop"
$base = "http://localhost:3100"

Write-Host "P1: health..."
$h = Invoke-RestMethod "$base/health"
if (-not $h.ok) { throw "health failed" }

Write-Host "P1: operator login..."
$op = Invoke-RestMethod "$base/auth/login" -Method POST -Body '{"username":"operator","password":"operator123"}' -ContentType "application/json"
$hdr = @{ Authorization = "Bearer $($op.token)" }

Write-Host "P1: manager login..."
Invoke-RestMethod "$base/auth/login" -Method POST -Body '{"username":"manager","password":"manager123"}' -ContentType "application/json" | Out-Null

Write-Host "P1: products..."
$pr = Invoke-RestMethod "$base/masters/products" -Headers $hdr
if ($pr.products.Count -lt 1) { throw "no products" }

$veh = "DL-GATE-" + (Get-Random -Maximum 99999)
$readings = @(25000, 25001, 25000, 25002, 25000)
$body = @{ vehicleNo = $veh; productId = $pr.products[0].id; weightKg = 25000; readings = $readings } | ConvertTo-Json

Write-Host "P2: first weight..."
$t1 = Invoke-RestMethod "$base/tickets/first" -Method POST -Headers $hdr -Body $body -ContentType "application/json"

Write-Host "P2: second weight..."
$r2 = @(8000, 8005, 8000, 8002, 8000)
$body2 = @{ weightKg = 8000; readings = $r2 } | ConvertTo-Json
$t2 = Invoke-RestMethod "$base/tickets/$($t1.ticket.id)/second" -Method POST -Headers $hdr -Body $body2 -ContentType "application/json"
if ($t2.ticket.netKg -ne 17000) { throw "net weight expected 17000 got $($t2.ticket.netKg)" }

Write-Host "P2: print slip file..."
$prn = Invoke-RestMethod "$base/tickets/$($t1.ticket.id)/print" -Method POST -Headers $hdr -Body "{}" -ContentType "application/json"
if (-not (Test-Path $prn.slipFile)) { throw "slip file missing: $($prn.slipFile)" }

Write-Host "P2: tickets list (portal)..."
Invoke-RestMethod "$base/tickets?limit=5" -Headers $hdr | Out-Null

Write-Host ""
Write-Host "PASS — P1/P2 API + slip file gates."
Write-Host "Manual: open $base/cabin on tablet, restart service, repeat second weight on pending ticket."
Write-Host "Manual: owner http://localhost:3100/portal · cabin http://localhost:3100/cabin"
Write-Host "Manual: stop/start pnpm dev — ticket + slip file still there (G1 restart)."
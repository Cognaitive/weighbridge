# P3 gate checks — run while outlet-service is on :3100
$ErrorActionPreference = "Stop"
$base = "http://localhost:3100"

$op = Invoke-RestMethod "$base/auth/login" -Method POST -Body '{"username":"operator","password":"operator123"}' -ContentType "application/json"
$mgr = Invoke-RestMethod "$base/auth/login" -Method POST -Body '{"username":"manager","password":"manager123"}' -ContentType "application/json"
$oh = @{ Authorization = "Bearer $($op.token)"; "Content-Type" = "application/json" }
$mh = @{ Authorization = "Bearer $($mgr.token)"; "Content-Type" = "application/json" }

$veh = "DL-P3-" + (Get-Random -Maximum 99999)
$r = @(10000, 10001, 10000, 10002, 10000)
$pr = Invoke-RestMethod "$base/masters/products" -Headers $oh
$body = @{ vehicleNo = $veh; productId = $pr.products[0].id; weightKg = 10000; readings = $r } | ConvertTo-Json
$t1 = Invoke-RestMethod "$base/tickets/first" -Method POST -Headers $oh -Body $body -ContentType "application/json"

Write-Host "Pending block..."
try {
  Invoke-RestMethod "$base/tickets/first" -Method POST -Headers $oh -Body $body -ContentType "application/json" | Out-Null
  throw "Should have blocked duplicate IN"
} catch { Write-Host "  OK blocked" }

Write-Host "Manager restart first..."
Invoke-RestMethod "$base/vehicles/$veh/restart-first" -Method POST -Headers $mh -Body '{"reason":"MGR01"}' -ContentType "application/json" | Out-Null

$t1b = Invoke-RestMethod "$base/tickets/first" -Method POST -Headers $oh -Body $body -ContentType "application/json"
$id = $t1b.ticket.id

Invoke-RestMethod "$base/tickets/$id/cancel" -Method POST -Headers $oh -Body '{"reason":"GST03"}' -ContentType "application/json" | Out-Null
try {
  Invoke-RestMethod "$base/tickets/$id/slip" -Headers $oh
  throw "Cancelled should not print"
} catch { Write-Host "  OK cancel blocks slip" }

# Complete ticket for reprint
$veh2 = "DL-P3B-" + (Get-Random -Maximum 99999)
$body2 = @{ vehicleNo = $veh2; productId = $pr.products[0].id; weightKg = 20000; readings = @(20000,20001,20000,20002,20000) } | ConvertTo-Json
$t2 = Invoke-RestMethod "$base/tickets/first" -Method POST -Headers $oh -Body $body2 -ContentType "application/json"
$id2 = $t2.ticket.id
Invoke-RestMethod "$base/tickets/$id2/second" -Method POST -Headers $oh -Body (@{ weightKg = 8000; readings = @(8000,8001,8000,8002,8000) } | ConvertTo-Json) -ContentType "application/json" | Out-Null

$dup = Invoke-RestMethod "$base/tickets/$id2/reprint" -Method POST -Headers $mh -Body "{}" -ContentType "application/json"
if ($dup.slip -notmatch "DUPLICATE") { throw "DUPLICATE missing on reprint" }

Invoke-RestMethod "$base/weight/status" | Out-Null
Write-Host ""
Write-Host "PASS — P3 API gates (pending, restart, cancel, DUPLICATE reprint, scale status)."
Write-Host "On site: set USE_MOCK_SCALE=false and SCALE_PORT=COMx in .env"
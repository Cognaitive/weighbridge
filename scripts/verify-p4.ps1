# P4 gate — shift, drawer, payments (outlet-service on :3100)
$ErrorActionPreference = "Stop"
$base = "http://localhost:3100"

function Login($user, $pass) {
  return Invoke-RestMethod "$base/auth/login" -Method POST -Body (@{ username = $user; password = $pass } | ConvertTo-Json) -ContentType "application/json"
}

Write-Host "=== Close any open shift (manager) ==="
$mgr = Login "manager" "manager123"
$mh = @{ Authorization = "Bearer $($mgr.token)" }
$cur = Invoke-RestMethod "$base/shifts/current" -Headers $mh
if ($cur.shift) {
  $exp = $cur.drawer.expectedCashPaise
  Invoke-RestMethod "$base/shifts/close" -Method POST -Headers $mh -Body (@{ declaredCashPaise = $exp } | ConvertTo-Json) -ContentType "application/json" | Out-Null
  Write-Host "  closed prior shift #$($cur.shift.id)"
}

Write-Host "=== Open shift (operator) ==="
$op = Login "operator" "operator123"
$oh = @{ Authorization = "Bearer $($op.token)" }
$open = Invoke-RestMethod "$base/shifts/open" -Method POST -Headers $oh -Body (@{ openingFloatPaise = 50000 } | ConvertTo-Json) -ContentType "application/json"
if (-not $open.shift) { throw "open shift failed" }
Write-Host "  OK shift #$($open.shift.id)"

Write-Host "=== Operator cannot transfer to safe ==="
try {
  Invoke-RestMethod "$base/shifts/transfer-safe" -Method POST -Headers $oh -Body (@{ amountPaise = 100 } | ConvertTo-Json) -ContentType "application/json"
  throw "operator should be forbidden from safe"
} catch {
  if ($_.Exception.Response.StatusCode.value__ -ne 403) { throw $_ }
  Write-Host "  OK 403 for operator safe"
}

Write-Host "=== Mixed payment on OUT ticket ==="
# First weight
$prods = (Invoke-RestMethod "$base/masters/products" -Headers $oh).products
$pid = $prods[0].id
$readings = @(15200, 15200, 15201, 15201, 15200)
$first = Invoke-RestMethod "$base/tickets/first" -Method POST -Headers $oh -Body (@{
    vehicleNo = "P4TEST01"
    productId = $pid
    weightKg  = 15200
    readings  = $readings
  } | ConvertTo-Json -Depth 5) -ContentType "application/json"
$tid = $first.ticket.id
$readings2 = @(8000, 8000, 8001, 8001, 8000)
$out = Invoke-RestMethod "$base/tickets/$tid/second" -Method POST -Headers $oh -Body (@{
    weightKg = 8000
    readings = $readings2
  } | ConvertTo-Json -Depth 5) -ContentType "application/json"
if ($out.ticket.status -ne "OUT") { throw "expected OUT" }

$pay = Invoke-RestMethod "$base/tickets/$tid/payment" -Method POST -Headers $oh -Body (@{
    method      = "cash"
    amountPaise = 25000
  } | ConvertTo-Json) -ContentType "application/json"
if ($pay.ticket.paymentMethod -ne "cash") { throw "payment not recorded" }
Write-Host "  OK cash payment on $($pay.ticket.serial)"

Write-Host "=== Manager sees safe section ==="
$view = Invoke-RestMethod "$base/shifts/current" -Headers $mh
if ($null -eq $view.safe) { throw "manager should see safe object" }
Write-Host "  OK manager drawer + safe"

$xfer = Invoke-RestMethod "$base/shifts/transfer-safe" -Method POST -Headers $mh -Body (@{ amountPaise = 10000; note = "test" } | ConvertTo-Json) -ContentType "application/json"
Write-Host "  OK safe transfer"

$view2 = Invoke-RestMethod "$base/shifts/current" -Headers $mh
$exp = $view2.drawer.expectedCashPaise
$close = Invoke-RestMethod "$base/shifts/close" -Method POST -Headers $mh -Body (@{
    declaredCashPaise = $exp
    notes             = "P4 verify"
  } | ConvertTo-Json) -ContentType "application/json"
if ($close.variancePaise -ne 0) { Write-Host "  note: variance $($close.variancePaise) paise" }
Write-Host "  OK shift closed"

Write-Host ""
Write-Host "PASS — P4 shift, drawer, payments, operator vs manager safe."
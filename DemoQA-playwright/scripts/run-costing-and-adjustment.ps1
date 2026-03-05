# Run Costing System Acceptance then Inventory Adjustment sequentially (headed, single worker)
param(
  [string]$project = 'alpha'
)

Write-Host "`n=== Running Costing System Acceptance (prerequisite) ===`n" -ForegroundColor Cyan
npx playwright test tests/costing-system-acceptance.spec.ts --headed --project=$project --workers=1
if ($LASTEXITCODE -ne 0) {
  Write-Host "`n[ERROR] Costing test failed with exit code $LASTEXITCODE" -ForegroundColor Red
  exit $LASTEXITCODE
}

Write-Host "`n=== Running Inventory Transaction Adjustment ===`n" -ForegroundColor Cyan
npx playwright test tests/inventory-transaction-adjustment.spec.ts --headed --project=$project --workers=1
if ($LASTEXITCODE -ne 0) {
  Write-Host "`n[ERROR] Adjustment test failed with exit code $LASTEXITCODE" -ForegroundColor Red
  exit $LASTEXITCODE
}

Write-Host "`n=== Both tests completed successfully ===" -ForegroundColor Green

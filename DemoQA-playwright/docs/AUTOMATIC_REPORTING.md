# Automatic Reporting (Evidence HTML/PDF)

This document explains how automatic evidence/report generation works and how to structure new tests so reports are created without any extra code.

## How it works

- A global afterEach hook lives in `tests/reporting.hooks.ts` and is loaded automatically via `playwright.config.ts` (`setupFiles`).
- After each non-skipped test the hook calls `ReportGenerator.generateCustomReport(...)`, captures a consistent screenshot, loads optional test data, and emits HTML and PDF artifacts into `test-results/`.
- `src/helpers/test-extended.ts` provides extended fixtures/helpers but no longer generates reports (to avoid duplicates).

## Conventions (required for automatic data inclusion)

- Data file (optional): if you want domain/test-specific values to appear in the report, create a JSON file at `src/data/<testFileName>.data.json` where `<testFileName>` is the test file name without `.spec.ts` (for example `inventory-transaction-report.data.json`). The hook will auto-load this file when present and include its keys/values in the report metadata.
- Screenshots and assets: the hook will save images under `test-results/evidence-assets/` and link them from the generated HTML. No special action required in tests.
- Environment: the active Playwright project name (`--project=alpha|beta|prod`) is used to label reports. You can set `PROJECT_NAME` env var for custom flows.

## Best practices for tests

- Do not add report-generation code inside test files — the global hook already handles it.
- Prefer semantic selectors and avoid fragile positional XPath so screenshots and HTML captures are stable across runs.
- Keep tests atomic and independent: each test run will produce a separate report in `test-results/`.

## Minimal test example

Create a test file `tests/example.spec.ts` with the following minimal structure (the hook will run automatically):

```ts
import { test, expect } from '../src/helpers/test-extended';

test('example smoke', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/Webflowers/);
});
```

If you want to include data for the report, add `src/data/example.data.json`:

```json
{
  "note": "Smoke run",
  "owner": "qa-team@example.com"
}
```

## Troubleshooting

- If you don't see a report in `test-results/` after a test run, confirm `tests/reporting.hooks.ts` is listed in `playwright.config.ts::setupFiles`.
- If PDFs fail to generate with `EBUSY` errors, the HTML is still generated — re-run or close the file that is locking the artifact and the global hook will attempt PDF conversion again.

## CI recommendations

- Add a post-test step to archive or upload the `test-results/` folder (HTML, PDF and `evidence-assets/`).
- Keep `workers: 1` if you're running tests against the same shared environment to avoid session collisions (already set in `playwright.config.ts`).

---

For additional help I can:
- Add a small `output/TEMPLATE.md` snippet for new tests (example test + data file).  
- Add a CI snippet to collect and upload `test-results/`.

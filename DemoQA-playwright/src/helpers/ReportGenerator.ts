import fs from 'fs';
import path from 'path';
import { Page } from '@playwright/test';
import perfCollector from './perfCollector';
import { chromium } from 'playwright';

export interface ReportOptions {
  excludeUrls?: string[];
  format?: Array<'html' | 'pdf'>;
  outputPath?: string;
  dataContext?: any;
  testName?: string;
  testInfo?: any;
}

function ensureDir(filePath: string) {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function escapeHtml(s: any) {
  if (s === null || s === undefined) return '';
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export default class ReportGenerator {
  static async generateCustomReport(page: Page, opts: ReportOptions) {
    const {
      excludeUrls = ['dc.services.visualstudio.com'],
      format = ['html', 'pdf'],
      dataContext = {},
      testName = 'test',
      testInfo = undefined
    } = opts || {};

    const env = process.env.PROJECT_NAME || 'local';
    const now = new Date();
    const date = now.toISOString().split('T')[0];
    const hhmm = now.toTimeString().split(' ')[0].replace(/:/g, '').slice(0,4);

    // Force PDF and HTML into test-results directory
    const testResultsDir = path.join(process.cwd(), 'test-results');

    // Base file names and paths (standard: testName-environment)
    const baseName = `${testName.replace(/[^a-z0-9\-]/gi, '_')}-${env}`;
    const htmlPath = path.join(testResultsDir, `${baseName}.html`);
    const pdfPath = path.join(testResultsDir, `${baseName}.pdf`);
    const screenshotPath = path.join(testResultsDir, `${baseName}-screenshot.png`);
    const screenshotName = path.basename(screenshotPath);

    // Perf summary and derived collections
    const perf = perfCollector.getSummary();
    const perfSummary = perf || {};
    const network = (perfSummary as any).network || [];
    // Filter out excluded telemetry URLs from network metrics
    const filteredNetwork = network.filter((n:any) => {
      try {
        return !(excludeUrls && excludeUrls.some(e => n.url && n.url.includes(e)));
      } catch (e) { return true; }
    });
    const memory = (perfSummary as any).memory || [];

    // TestInfo helpers
    const result = (testInfo && (testInfo as any).status) ? (testInfo as any).status : 'unknown';
    const started = (testInfo && (testInfo as any).startTime) ? (testInfo as any).startTime : now.toISOString();
    const duration = (testInfo && typeof (testInfo as any).duration === 'number') ? (testInfo as any).duration : 0;

    // Translate common step names to Spanish for readability in report
    const translateStep = (name: string) => {
      if (!name) return name;
      const map: Record<string, string> = {
        'Search': 'Búsqueda',
        'Select': 'Seleccionar',
        'Save': 'Guardar',
        'Verify': 'Verificar',
        'Enter': 'Ingresar',
        'Login': 'Iniciar sesión',
        'Logout': 'Cerrar sesión',
        'Create': 'Crear',
        'Delete': 'Eliminar',
        'Update': 'Actualizar'
      };
      let out = name;
      for (const k of Object.keys(map)) out = out.replace(new RegExp(`\\b${k}\\b`, 'gi'), map[k]);
      return out;
    };

    // Extract steps from Playwright TestInfo (if provided) and translate
    const stepsHtml = (testInfo && (testInfo as any).steps && (testInfo as any).steps.length)
      ? `<ol>${(testInfo as any).steps.map((s: any) => `<li>${translateStep(s.title || s.name || s)} - ${s.duration || 0}ms</li>`).join('')}</ol>`
      : '<p>No hay pasos registrados.</p>';

    // Build data trace table
    let traceRows: Array<{ key: string; expected: any; captured: any; result: string }> = [];
    if (dataContext && typeof dataContext === 'object') {
      if (dataContext.expected && typeof dataContext.expected === 'object') {
        const expected = dataContext.expected;
        const captured = dataContext.captured || {};

        for (const k of Object.keys(expected)) {
          let cap = captured[k];
          if (cap === undefined) {
            try {
              const locator = page.locator(`[data-test="${k}"]`);
              if (await locator.count() > 0) {
                cap = (await locator.first().innerText()).trim();
              } else {
                const locator2 = page.locator(`[data-testid="${k}"]`);
                if (await locator2.count() > 0) cap = (await locator2.first().innerText()).trim();
              }
            } catch {}
          }
          const pass = cap !== undefined && String(cap) === String(expected[k]);
          traceRows.push({ key: k, expected: expected[k], captured: cap ?? '', result: pass ? 'Pass' : 'Fail' });
        }
      } else {
        for (const k of Object.keys(dataContext)) {
          traceRows.push({ key: k, expected: dataContext[k], captured: '', result: 'Pending' });
        }
      }
    }

    // Runtime testInfo: annotations and attachments
    const annotations = (testInfo && testInfo.annotations) ? testInfo.annotations : [];
    const attachments = (testInfo && testInfo.attachments) ? testInfo.attachments : [];

    // Collect attachment contents (try JSON) to surface in report
    const attachmentsData: Array<{ name: string; content: any }> = [];
    for (const at of attachments) {
      try {
        const name = (at && (at as any).name) ? (at as any).name : (at && (at as any).path) ? path.basename((at as any).path) : 'attachment';
        if (at && (at as any).path && fs.existsSync((at as any).path)) {
          const raw = fs.readFileSync((at as any).path, 'utf8');
          try { attachmentsData.push({ name, content: JSON.parse(raw) }); } catch { attachmentsData.push({ name, content: raw }); }
        } else if (at && (at as any).body) {
          const body = (at as any).body;
          let str = '';
          if (Buffer.isBuffer(body)) str = body.toString('utf8'); else str = String(body);
          try { attachmentsData.push({ name, content: JSON.parse(str) }); } catch { attachmentsData.push({ name, content: str }); }
        }
      } catch (e) {}
    }

    // Try to capture common stored values from DOM (PO number, costing group, avg cost, etc.)
    const storedSelectors = [
      '#lblPOId',
      '[data-test="costingGroup"]',
      '[data-testid="costing-group"]',
      '[data-test="avgCost"]',
      '[data-testid="avg-cost"]',
      '.costing-group',
      '.avg-cost'
    ];
    const storedDataRows: Array<{ key: string; value: string }> = [];
    for (const sel of storedSelectors) {
      try {
        const loc = page.locator(sel).first();
        if (await loc.count() > 0) {
          const text = (await loc.innerText()).trim();
          if (text) storedDataRows.push({ key: sel, value: text });
        }
      } catch {}
    }

    // Also check for PO label with id variations
    try {
      const poLoc = page.locator('#lblPOId, #lblPOID, [id^="lblPO"]').first();
      if (await poLoc.count() > 0) {
        const txt = (await poLoc.innerText()).trim();
        if (txt) storedDataRows.unshift({ key: 'PO Number', value: txt });
      }
    } catch {}

    // Build HTML
    const htmlParts: string[] = [];
    htmlParts.push(`<!DOCTYPE html><html><head><meta charset="utf-8">
  <title>${escapeHtml(testName)} - ${escapeHtml(env)}</title>
  <style>
  body{font-family:Inter, system-ui, -apple-system, 'Segoe UI', Roboto, Arial, Helvetica, sans-serif;background:#f4f6f8;color:#24303f;margin:0}
  .container{max-width:1100px;margin:24px auto;background:white;padding:28px;border-radius:10px;box-shadow:0 6px 22px rgba(15,23,42,0.08)}
  h1{font-size:20px;color:#0f57a2;margin:0 0 8px}
  .meta-row{display:flex;gap:12px;flex-wrap:wrap;margin:8px 0}
  .meta-pill{background:#eef6ff;color:#0f57a2;padding:8px 12px;border-radius:999px;font-weight:600;font-size:13px}
  .kpi-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-top:18px}
  .kpi{background:#fbfbff;border:1px solid #eef2ff;padding:16px;border-radius:8px;text-align:center}
  .kpi .value{font-size:20px;font-weight:700;color:#111827}
  .kpi .label{font-size:12px;color:#6b7280;margin-top:6px}
  .status-pass{background:#e6ffef;color:#046a38;padding:6px 10px;border-radius:999px;font-weight:700}
  .status-fail{background:#fff1f2;color:#9b1c1c;padding:6px 10px;border-radius:999px;font-weight:700}
  .screenshot{margin:18px 0;text-align:center;position:relative}
  .screenshot .img-wrap{display:flex;justify-content:center;align-items:center;padding:18px;border:1px dashed #eef2f7;border-radius:8px;background:#fff}
  .screenshot img{max-width:1100px;width:100%;height:auto;border-radius:6px;border:1px solid #e6eef6;cursor:zoom-in;display:block}
  .screenshot .img-actions{margin-top:8px;font-size:13px}
  .zoom-overlay{position:fixed;inset:0;display:none;justify-content:center;align-items:center;background:rgba(0,0,0,0.7);z-index:9999}
  .zoom-overlay.open{display:flex}
  .zoom-overlay img{max-width:95%;max-height:95%;border-radius:6px}
  h2{font-size:16px;color:#0f1724;margin-top:24px;border-bottom:1px solid #f1f5f9;padding-bottom:8px}
  table{border-collapse:collapse;width:100%;margin:14px 0;background:white;font-size:13px}
  th,td{border:1px solid #eff2f7;padding:10px 12px;text-align:left}
  th{background:#0f57a2;color:white;font-weight:700}
  details pre{background:#0b1220;color:#e6eef6;padding:12px;border-radius:6px;overflow:auto}
  .muted{color:#6b7280;font-size:13px}
  @media (max-width:900px){.kpi-grid{grid-template-columns:repeat(2,1fr)}}
  </style>
  </head><body><div class="container">`);

    htmlParts.push(`<h1>📊 Test Report: ${escapeHtml(testName)}</h1>`);
    htmlParts.push(`<div class="meta-row">
  <div class="meta-pill">Environment: ${escapeHtml(env)}</div>
  <div class="meta-pill">Timestamp: ${escapeHtml(now.toLocaleString())}</div>
  <div class="meta-pill">Date: ${escapeHtml(date)}</div>
  <div class="meta-pill">Time: ${escapeHtml(hhmm.replace(/(\d{2})(\d{2})/,'$1:$2'))}</div>
  </div>`);

    // Toggle button to open/close all technical details for executive readers
    htmlParts.push(`<div style="text-align:right;margin-top:8px"><button id="toggleDetailsBtn" style="background:#0f57a2;color:white;border:none;padding:8px 12px;border-radius:6px;cursor:pointer">Abrir secciones técnicas</button></div>`);

    // Executive KPIs summary
    const pass = result && String(result).toLowerCase() === 'passed' || String(result).toLowerCase() === 'pass';
    const totalRequests = filteredNetwork.length;
    const avgResp = filteredNetwork.length > 0 ? Math.round(filteredNetwork.reduce((a:any,b:any)=>a+b.duration,0)/filteredNetwork.length) : 0;
    const failedCount = filteredNetwork.filter((n:any)=>n.status>=400).length;
    const slowCount = filteredNetwork.filter((n:any)=>n.duration>2000).length;

    htmlParts.push(`<div class="kpi-grid">
    <div class="kpi"><div class="label">Test Result</div><div class="value">${pass?'<span class="status-pass">PASS</span>':'<span class="status-fail">FAIL</span>'}</div></div>
    <div class="kpi"><div class="label">Duration (ms)</div><div class="value">${duration || 0}</div></div>
    <div class="kpi"><div class="label">Total Requests</div><div class="value">${totalRequests}</div></div>
    <div class="kpi"><div class="label">Avg Response</div><div class="value">${avgResp} ms</div></div>
  </div>`);

    // Simple steps summary (collapsed for execs)
    htmlParts.push(`<h2>Executive Summary</h2><p class="muted">Resumen ejecutivo: pasos clave y estado. Para detalles técnicos, expandir las secciones abajo.</p>`);
    htmlParts.push(`<h2>Pasos</h2>${stepsHtml}`);

    // Technical index (anchors) for quick navigation
    htmlParts.push(`<h2>Índice Técnico</h2><p class="muted">Accesos rápidos a secciones técnicas para usuarios avanzados.</p><ul>`);
    htmlParts.push(`<li><a href="#sec-performance">⚡ Performance Summary</a></li>`);
    htmlParts.push(`<li><a href="#sec-screenshot">📸 Screenshot</a></li>`);
    htmlParts.push(`<li><a href="#sec-data-trace">🔍 Data Traceability</a></li>`);
    htmlParts.push(`<li><a href="#sec-stored-runtime">🗂️ Stored & Runtime Data</a></li>`);
    htmlParts.push(`<li><a href="#sec-persisted-data">💾 Persisted Data Files</a></li>`);
    htmlParts.push(`<li><a href="#sec-summary-keys">🔖 Summary of Captured Keys</a></li>`);
    htmlParts.push(`<li><a href="#sec-references">🔎 Referencias / Usos</a></li>`);
    htmlParts.push(`<li><a href="#sec-network">📡 Network Requests</a></li>`);
    htmlParts.push(`</ul>`);

    // Performance Summary (technical -> place inside collapsible section)
    htmlParts.push(`<details><summary style="font-size:14px;font-weight:700;cursor:pointer;padding:8px 0">⚡ Performance & Technical Details (expand)</summary>`);
    htmlParts.push(`<div style="padding:12px 0">`);
    htmlParts.push(`<h3 id="sec-performance" style="margin-top:0">⚡ Performance Summary</h3>`);
    htmlParts.push(`<p><span class="badge">${filteredNetwork.length}</span> Total network requests (telemetry filtered)</p>`);
    const avg = filteredNetwork.length > 0 ? Math.round(filteredNetwork.reduce((a:any,b:any)=>a+b.duration,0)/filteredNetwork.length) : 0;
    htmlParts.push(`<p><span class="badge">${avg} ms</span> Average response time</p>`);

    const slowReqs = filteredNetwork.filter((n:any) => n.duration > 2000);
    if (slowReqs.length > 0) {
      htmlParts.push(`<p><span class="badge badge-warning">${slowReqs.length}</span> Slow requests (&gt;2000ms)</p>`);
    }

    const errors = filteredNetwork.filter((n:any) => n.status >= 400);
    if (errors.length > 0) {
      htmlParts.push(`<p><span class="badge badge-danger">${errors.length}</span> Failed requests (status ≥400)</p>`);
    }

    // Slowest requests
    const topSlow = filteredNetwork.slice().sort((a:any,b:any)=>b.duration-a.duration).slice(0,10);
    if (topSlow.length > 0) {
      htmlParts.push(`<h3 id="sec-network">🐌 Slowest Requests (Top 10)</h3><table>
<thead><tr><th>Method</th><th>URL</th><th>Status</th><th>Duration (ms)</th></tr></thead><tbody>`);
      topSlow.forEach((r:any)=>{
        const rowClass = r.duration > 2000 ? ' style="background:#fff3cd"' : '';
        htmlParts.push(`<tr${rowClass}><td>${escapeHtml(r.method)}</td><td>${escapeHtml(r.url)}</td><td>${r.status}</td><td><strong>${Math.round(r.duration)}</strong></td></tr>`);
      });
      htmlParts.push(`</tbody></table>`);
    }

    // Memory metrics
    if (memory.length > 0) {
      const latest = memory[memory.length-1];
      const heapUsedMB = (latest.heapUsed / 1024 / 1024).toFixed(2);
      const heapTotalMB = (latest.heapTotal / 1024 / 1024).toFixed(2);
      htmlParts.push(`<h3 id="sec-memory">💾 Memory Usage (Latest)</h3>`);
      htmlParts.push(`<table><thead><tr><th>Metric</th><th>Value</th></tr></thead><tbody>
<tr><td>Heap Used</td><td><strong>${heapUsedMB} MB</strong></td></tr>
<tr><td>Heap Total</td><td>${heapTotalMB} MB</td></tr>
<tr><td>Timestamp</td><td>${escapeHtml(latest.timestamp)}</td></tr>
</tbody></table>`);
    }

    // Screenshot
    try {
      if (fs.existsSync(screenshotPath)) {
        const img = fs.readFileSync(screenshotPath).toString('base64');
        // Show responsive image with actions and a zoom overlay (click to enlarge)
        htmlParts.push(`<h3 id="sec-screenshot">📸 Screenshot (1280x720)</h3>
<div class="screenshot">
  <div class="img-wrap"><img id="reportScreenshot" src="data:image/png;base64,${img}" alt="Test Screenshot"/></div>
  <div class="img-actions"><a href="./${escapeHtml(screenshotName)}" target="_blank" rel="noopener">Open full-size image</a> · <a href="./${escapeHtml(screenshotName)}" download>Download PNG</a> · Click image to zoom</div>
  <div id="zoomOverlay" class="zoom-overlay"><img id="zoomImg" src="data:image/png;base64,${img}" alt="Zoomed Screenshot"/></div>
</div>`);
      }
    } catch {}

        // Data Traceability
        if (traceRows.length > 0) {
      htmlParts.push(`<h3 id="sec-data-trace">🔍 Data Traceability</h3>
    <table><thead><tr><th>Key</th><th>Expected</th><th>Captured</th><th>Result</th></tr></thead><tbody>`);
      traceRows.forEach(r=>{
        const resultBadge = r.result === 'Pass' ? '<span class="badge">Pass</span>' : 
                           r.result === 'Fail' ? '<span class="badge badge-danger">Fail</span>' : 
                           '<span class="badge badge-warning">Pending</span>';
        htmlParts.push(`<tr><td>${escapeHtml(r.key)}</td><td>${escapeHtml(r.expected)}</td><td>${escapeHtml(r.captured)}</td><td>${resultBadge}</td></tr>`);
      });
      htmlParts.push(`</tbody></table>`);
    }

    // Runtime Annotations & Stored Data
    if (annotations.length > 0 || attachments.length > 0 || storedDataRows.length > 0) {
      htmlParts.push(`<h3 id="sec-stored-runtime">🗂️ Stored & Runtime Data</h3>`);

      if (annotations.length > 0) {
        htmlParts.push(`<h3>Annotations</h3><table><thead><tr><th>Type</th><th>Description</th></tr></thead><tbody>`);
        for (const a of annotations) {
          htmlParts.push(`<tr><td>${escapeHtml(a.type || '')}</td><td>${escapeHtml(a.description || a.value || '')}</td></tr>`);
        }
        htmlParts.push(`</tbody></table>`);
      }

      if (storedDataRows.length > 0) {
        htmlParts.push(`<h3>Captured Values (DOM)</h3><table><thead><tr><th>Key/Selector</th><th>Value</th></tr></thead><tbody>`);
        for (const s of storedDataRows) {
          htmlParts.push(`<tr><td>${escapeHtml(s.key)}</td><td>${escapeHtml(s.value)}</td></tr>`);
        }
        htmlParts.push(`</tbody></table>`);
      }

      if (attachmentsData.length > 0) {
      htmlParts.push(`<h4>Attachments (parsed)</h4>`);
        for (const ad of attachmentsData) {
          try {
            htmlParts.push(`<h4>${escapeHtml(ad.name)}</h4><pre>${escapeHtml(JSON.stringify(ad.content, null, 2))}</pre>`);
          } catch {
            htmlParts.push(`<h4>${escapeHtml(ad.name)}</h4><pre>attachment</pre>`);
          }
        }
      }
    }

    // Also include any persisted JSON files from src/data for traceability
    try {
      const dataDir = path.join(process.cwd(), 'src', 'data');
      if (fs.existsSync(dataDir)) {
        const files = fs.readdirSync(dataDir).filter(f => f.endsWith('.json'));
        if (files.length > 0) {
          htmlParts.push(`<h4 id="sec-persisted-data">💾 Persisted Data Files (src/data)</h4>`);
          for (const f of files) {
            try {
              const p = path.join(dataDir, f);
              const raw = fs.readFileSync(p, 'utf8');
              let parsed: any = null;
              try { parsed = JSON.parse(raw); } catch { parsed = raw; }
              htmlParts.push(`<h5>${escapeHtml(f)}</h5><pre>${escapeHtml(JSON.stringify(parsed, null, 2))}</pre>`);
            } catch (e) {}
          }
        }
      }
    } catch (e) {}

    // Close technical details collapsible
    htmlParts.push(`</div></details>`);

    // Summary table for common keys (PO, Costing Group, Avg Cost, Trx Qty)
    let summary: Record<string, any> = {};
    let keys: string[] = [];
    try {
      const summaryKeys = ['PO Number', 'PO', 'poNumber', 'Costing Group', 'costingGroup', 'Avg Cost', 'avgCost', 'Trx Qty', 'trxQty', 'TrxQty'];
      summary = {};
      // from DOM captures
      for (const s of storedDataRows) {
        for (const key of summaryKeys) if (s.key.toLowerCase().includes(key.toLowerCase()) || key.toLowerCase().includes(s.key.toLowerCase())) summary[key] = s.value;
      }
      // from attachments
      for (const ad of attachmentsData) {
        try {
          if (ad && ad.content && typeof ad.content === 'object') {
            for (const k of Object.keys(ad.content)) {
              for (const sk of summaryKeys) {
                if (k.toLowerCase().includes(sk.toLowerCase()) || sk.toLowerCase().includes(k.toLowerCase())) summary[sk] = ad.content[k];
              }
            }
          }
        } catch {}
      }
      keys = Object.keys(summary);
      if (keys.length > 0) {
        htmlParts.push(`<h2 id="sec-summary-keys">🔖 Summary of Captured Keys</h2><table><thead><tr><th>Key</th><th>Value</th><th>Source</th></tr></thead><tbody>`);
        for (const k of keys) {
          htmlParts.push(`<tr><td>${escapeHtml(k)}</td><td>${escapeHtml(summary[k])}</td><td>runtime/attachments</td></tr>`);
        }
        htmlParts.push(`</tbody></table>`);
      }
    } catch (e) {}

    // Find reference files where keys are used (search in tests and src)
    try {
      const searchDirs = [path.join(process.cwd(), 'tests'), path.join(process.cwd(), 'src'), path.join(process.cwd(), 'routines'), path.join(process.cwd(), 'output')];
      const findFilesContaining = (root: string, needle: string) => {
        const results: Array<{ file: string; line: number }> = [];
        try {
          const walk = (dir: string) => {
            if (!fs.existsSync(dir)) return;
            const items = fs.readdirSync(dir);
            for (const it of items) {
              const p = path.join(dir, it);
              const stat = fs.statSync(p);
              if (stat.isDirectory()) {
                walk(p);
              } else if (/\.(ts|js|json|md)$/.test(p)) {
                try {
                  const content = fs.readFileSync(p, 'utf8');
                  const idx = content.toLowerCase().indexOf(needle.toLowerCase());
                  if (idx >= 0) {
                    const before = content.slice(0, idx);
                    const line = before.split(/\r\n|\n/).length;
                    results.push({ file: path.relative(process.cwd(), p).replace(/\\\\/g, '/'), line });
                  }
                } catch {}
              }
            }
          };
          walk(root);
        } catch (e) {}
        return results;
      };

      if (keys.length > 0) {
        htmlParts.push(`<h2 id="sec-references">🔎 Referencias / Usos en el repo</h2>`);
        for (const k of keys) {
          const refs: Array<{ file: string; line: number }> = [];
          for (const d of searchDirs) {
            refs.push(...findFilesContaining(d, k));
          }
          if (refs.length > 0) {
            // Build clickable links that open files in VS Code using the vscode://file scheme including line numbers
            const linkHtml = refs.map((r: { file: string; line: number }) => {
              const rel = r.file.replace(/\\\\/g, '/');
              const abs = path.join(process.cwd(), rel).replace(/\\\\/g, '/');
              const href = 'vscode://file/' + encodeURI(abs) + ':' + String(r.line);
              return `<li><a href="${href}" target="_blank" rel="noopener">${escapeHtml(rel)}:${r.line}</a></li>`;
            }).join('');
            htmlParts.push(`<h4>${escapeHtml(k)}</h4><ul>${linkHtml}</ul>`);
          } else {
            htmlParts.push(`<h4>${escapeHtml(k)}</h4><p>No se encontraron referencias automáticas en ` +
              `<code>tests/</code>, <code>src/</code> o <code>routines/</code>.</p>`);
          }
        }
      }
    } catch (e) {}

    // Raw network metrics
    if (filteredNetwork.length > 0) {
      htmlParts.push(`<h3>📡 Network Requests (Filtered)</h3>
<table><thead><tr><th>Method</th><th>URL</th><th>Status</th><th>Duration (ms)</th><th>Timestamp</th></tr></thead><tbody>`);
      filteredNetwork.slice(0, 50).forEach((n:any)=>{
        htmlParts.push(`<tr><td>${escapeHtml(n.method)}</td><td>${escapeHtml(n.url)}</td><td>${n.status}</td><td>${Math.round(n.duration)}</td><td>${escapeHtml(n.timestamp)}</td></tr>`);
      });
      if (filteredNetwork.length > 50) {
        htmlParts.push(`<tr><td colspan="5" style="text-align:center;color:#666"><em>... and ${filteredNetwork.length - 50} more requests</em></td></tr>`);
      }
      htmlParts.push(`</tbody></table>`);
    }

    // add small script to control details toggle (no-op in PDF rendering but useful in HTML)
    htmlParts.push(`<script>
  (function(){
    const btn = document.getElementById('toggleDetailsBtn');
    if(!btn) return;
    const setLabel = (open) => btn.textContent = open ? 'Cerrar secciones técnicas' : 'Abrir secciones técnicas';
    btn.addEventListener('click', ()=>{
      const details = Array.from(document.querySelectorAll('details'));
      const anyClosed = details.some(d=>!d.open);
      details.forEach(d=>d.open = anyClosed);
      setLabel(!anyClosed);
    });
  })();
  // Image zoom overlay logic
  (function(){
    try {
      const img = document.getElementById('reportScreenshot');
      const overlay = document.getElementById('zoomOverlay');
      const zoomImg = document.getElementById('zoomImg');
      if(img && overlay) {
        img.addEventListener('click', ()=>{
          overlay.classList.add('open');
        });
        overlay.addEventListener('click', (e)=>{
          if(e.target === overlay || e.target === zoomImg) overlay.classList.remove('open');
        });
        document.addEventListener('keydown', (e)=>{ if(e.key === 'Escape') overlay.classList.remove('open'); });
      }
    } catch(e){}
  })();
</script>`);

    htmlParts.push(`</div></body></html>`);

    const html = htmlParts.join('\n');
    fs.writeFileSync(htmlPath, html, 'utf8');

    // Generate PDF for full report
    let generatedPdfPath: string | undefined = undefined;
    if (format.includes('pdf')) {
      try {
        const browser = await chromium.launch({ headless: true });
        const bpage = await browser.newPage();
        await bpage.setContent(html, { waitUntil: 'load' });
        await bpage.pdf({ path: pdfPath, format: 'A4', printBackground: true });
        await browser.close();
        generatedPdfPath = pdfPath;
        console.log(`✅ ReportGenerator: PDF generated at ${pdfPath}`);
      } catch (e) {
        console.warn('⚠️ Could not generate PDF:', (e as any)?.message || e);
      }
    }

    // Also generate an executive-only PDF (clean) containing KPIs, executive summary, screenshot and summary keys
    let generatedExecPdfPath: string | undefined = undefined;
    try {
      const execHtmlPath = path.join(testResultsDir, `${baseName}-executive.html`);
      const execPdfPath = path.join(testResultsDir, `${baseName}-executive.pdf`);
      const execParts: string[] = [];
      execParts.push(`<!doctype html><html><head><meta charset="utf-8"><title>Executive - ${escapeHtml(testName)}</title>`);
      execParts.push(`<style>body{font-family:Inter,system-ui,Arial;background:#fff;color:#111;margin:24px} .card{border-radius:8px;padding:16px;border:1px solid #eef2ff;margin-bottom:12px}</style>`);
      execParts.push(`</head><body>`);
      execParts.push(`<h1>📈 Executive Report: ${escapeHtml(testName)}</h1>`);
      execParts.push(`<div style="margin-top:8px;color:#6b7280">Environment: ${escapeHtml(env)} — ${escapeHtml(now.toLocaleString())}</div>`);
      execParts.push(`<div style="display:flex;gap:12px;margin-top:18px">`);
      execParts.push(`<div class="card"><div style="font-size:18px;font-weight:700">${pass? 'PASS' : 'FAIL'}</div><div style="font-size:12px;color:#6b7280">Test Result</div></div>`);
      execParts.push(`<div class="card"><div style="font-size:18px;font-weight:700">${duration||0} ms</div><div style="font-size:12px;color:#6b7280">Duration</div></div>`);
      execParts.push(`<div class="card"><div style="font-size:18px;font-weight:700">${totalRequests}</div><div style="font-size:12px;color:#6b7280">Total Requests</div></div>`);
      execParts.push(`<div class="card"><div style="font-size:18px;font-weight:700">${avgResp} ms</div><div style="font-size:12px;color:#6b7280">Avg Response</div></div>`);
      execParts.push(`</div>`);
      // Screenshot if available
      try {
        if (fs.existsSync(screenshotPath)) {
          const img = fs.readFileSync(screenshotPath).toString('base64');
          execParts.push(`<div style="margin-top:18px">
  <img src="data:image/png;base64,${img}" style="max-width:100%;border-radius:8px"/>
  <div style="margin-top:8px;font-size:13px"><a href="./${escapeHtml(screenshotName)}" target="_blank" rel="noopener">Open full-size image</a> · <a href="./${escapeHtml(screenshotName)}" download>Download PNG</a></div>
</div>`);
        }
      } catch {}
      // Summary keys
      if (keys.length > 0) {
        execParts.push(`<h2 style="margin-top:18px">Summary of Captured Keys</h2><table style="width:100%;border-collapse:collapse">`);
        execParts.push(`<thead><tr><th style="text-align:left;padding:8px;border-bottom:1px solid #eee">Key</th><th style="text-align:left;padding:8px;border-bottom:1px solid #eee">Value</th></tr></thead><tbody>`);
        for (const k of keys) execParts.push(`<tr><td style="padding:8px;border-bottom:1px solid #f5f5f5">${escapeHtml(k)}</td><td style="padding:8px;border-bottom:1px solid #f5f5f5">${escapeHtml(summary[k])}</td></tr>`);
        execParts.push(`</tbody></table>`);
      }
      execParts.push(`<div style="margin-top:18px"><a href="./${path.basename(htmlPath)}">Open full technical report</a></div>`);
      execParts.push(`</body></html>`);
      const execHtml = execParts.join('\n');
      fs.writeFileSync(execHtmlPath, execHtml, 'utf8');
      // generate exec PDF
      if (format.includes('pdf')) {
        try {
          const browser2 = await chromium.launch({ headless: true });
          const bpage2 = await browser2.newPage();
          await bpage2.setContent(execHtml, { waitUntil: 'load' });
          await bpage2.pdf({ path: execPdfPath, format: 'A4', printBackground: true });
          await browser2.close();
          generatedExecPdfPath = execPdfPath;
          console.log(`✅ ReportGenerator: Executive PDF generated at ${execPdfPath}`);
        } catch (e) {
          console.warn('⚠️ Could not generate executive PDF:', (e as any)?.message || e);
        }
      }
    } catch (e) {
      // best-effort
    }

    // Save perf JSON
    try {
      perfCollector.saveToFile(`${baseName}-perf.json`);
    } catch {}

    console.log(`✅ ReportGenerator: HTML generated at ${htmlPath}`);
    return { htmlPath, screenshotPath, pdfPath: generatedPdfPath };
  }
}

export { ReportGenerator };

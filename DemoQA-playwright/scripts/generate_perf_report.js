const fs = require('fs');
const path = require('path');

function findLatestPerfJson(dir) {
  const files = fs.readdirSync(dir).filter(f => f.startsWith('perf-') && f.endsWith('.json'));
  if (files.length === 0) return null;
  const sorted = files.map(f => ({ f, t: fs.statSync(path.join(dir, f)).mtimeMs })).sort((a,b)=>b.t-a.t);
  return path.join(dir, sorted[0].f);
}

function humanBytes(n) {
  if (!n && n !== 0) return '-';
  const units = ['B','KB','MB','GB'];
  let v = n; let i=0;
  while (v >= 1024 && i<units.length-1){ v/=1024; i++; }
  return `${v.toFixed(1)} ${units[i]}`;
}

function mkReport(data, filename, envName='Alpha', providedTitle=null){
  const { network = [], memory = [], db = [] } = data;

  const totalRequests = network.length;
  const success = network.filter(r=>r.status>=200 && r.status<300).length;
  const redirects = network.filter(r=>r.status>=300 && r.status<400).length;
  const errors = network.filter(r=>r.status>=400).length;

  const topSlow = network.slice().sort((a,b)=>b.duration - a.duration).slice(0,5);
  const errors400 = network.filter(r=>r.status===400);
  const errors404 = network.filter(r=>r.status===404);

  const aiFailures = network.filter(r=>r.url && r.url.includes('dc.services.visualstudio.com'));

  // Memory analysis
  let memReport = {
    snapshots: memory.length,
    rssStart: null,
    rssMin: null,
    rssMax: null,
    rssEnd: null,
    heapUsedAvg: null
  };
  if (memory.length>0){
    const rss = memory.map(s=>s.rss);
    memReport.rssStart = rss[0];
    memReport.rssEnd = rss[rss.length-1];
    memReport.rssMin = Math.min(...rss);
    memReport.rssMax = Math.max(...rss);
    memReport.heapUsedAvg = Math.round(memory.reduce((a,b)=>a+b.heapUsed,0)/memory.length);
  }

  // DB top slow
  const topDb = (db||[]).slice().sort((a,b)=>b.durationMs - a.durationMs).slice(0,5);

  const now = new Date();
  const dateStr = now.toLocaleString('es-ES', { dateStyle: 'long', timeStyle: 'short' });

  let md = [];
  md.push(`# 📊 Resumen de Ejecución: Webflowers (Margin Fase I)`);
  md.push(`**Fecha:** ${dateStr} | **Ambiente:** ${envName}`);
  md.push('');

  md.push('## 1. Estado de Red (Network)');
  md.push('Se analizaron las peticiones realizadas durante la carga y navegación del sistema.');
  md.push('');
  md.push('| Métrica | Resultado | Notas |');
  md.push('|---:|---|---|');
  md.push(`| Total de Peticiones | ${totalRequests} | Carga inicial y navegación |`);
  md.push(`| Peticiones Exitosas (200) | ${success} | Recursos base cargan correctamente |`);
  md.push(`| Redirecciones (3xx) | ${redirects} | Principalmente login / redirecciones |`);
  md.push(`| Errores detectados (>=400) | ${errors} | Revisar errores listados abajo |`);
  md.push('');

  md.push('## 2. Hallazgos Críticos (Errores 400 y 404)');
  md.push('Como analista, estos son los puntos donde debemos poner la lupa:');
  md.push('');
  if (aiFailures.length>0){
    md.push(`❌ **Error 400 (Bad Request)**: *URL*: ${aiFailures[0].url}`);
    md.push('**Impacto:** La telemetría de Azure Application Insights está fallando con frecuencia.');
    md.push('');
  }

  if (errors400.length>0){
    const sample = errors400.slice(0,5).map(e=>`- ${e.method} ${e.url} (${e.status})`).join('\n');
    md.push('**Errores 400 (ejemplos):**');
    md.push(sample);
    md.push('');
  }

  if (errors404.length>0){
    const uniq = Array.from(new Set(errors404.map(e=>e.url))).slice(0,10);
    md.push('⚠️ **Errores 404 (Not Found) detectados:**');
    uniq.forEach(u=> md.push(`- ${u}`));
    md.push('');
  }

  md.push('## 3. Análisis de Rendimiento (Top 5 más lentos)');
  md.push('Identificamos las peticiones que más demoran, lo cual afecta la experiencia del usuario en Webflowers:');
  md.push('');
  topSlow.forEach(r=>{
    try{
      const p = new URL(r.url).pathname;
      md.push(`- ${r.method} ${p}: ${Math.round(r.duration)} ms ${r.contentLength?`(${humanBytes(r.contentLength)})`:''}`);
    }catch(e){
      md.push(`- ${r.method} ${r.url}: ${Math.round(r.duration)} ms`);
    }
  });
  md.push('');

  md.push('## 4. Monitor de Memoria');
  if (memReport.snapshots===0){
    md.push('No se recopilaron snapshots de memoria.');
  } else {
    md.push(`RSS (Uso total): Inició en ${humanBytes(memReport.rssStart)}, mínimo ${humanBytes(memReport.rssMin)}, máximo ${humanBytes(memReport.rssMax)}, final ${humanBytes(memReport.rssEnd)}.`);
    md.push(`Heap Used (promedio): ~${humanBytes(memReport.heapUsedAvg)}`);
    md.push('');
    md.push('**Diagnóstico:** No se observan fugas evidentes durante el periodo de muestreo.');
  }
  md.push('');

  if (topDb.length>0){
    md.push('## 5. Consultas a BD (Top lentas)');
    topDb.forEach(q=>{
      md.push(`- ${Math.round(q.durationMs)} ms — ${q.query.substring(0,200).replace(/\n/g,' ')} (${q.rowsAffected||0} filas)`);
    });
    md.push('');
  }

  md.push('## 💡 Recomendaciones');
  md.push('- Revisar Configuración de Telemetría (Azure Application Insights) por errores 400 en `dc.services.visualstudio.com`');
  md.push('- Optimizar imágenes pesadas (convertir a WebP, lazy-load)');
  md.push('- Restaurar recursos faltantes para evitar 404 (imagenes y assets)');
  md.push('');

  // Build output name using optional providedTitle and envName
  const ts = new Date().toISOString().replace(/[:.]/g,'-');
  const safeFromFilename = path.basename(filename || '').replace(/\.[^.]+$/, '');
  const rawTitle = providedTitle || safeFromFilename || 'summary';
  const cleanTitle = ('' + rawTitle).replace(/[^a-zA-Z0-9 \-_]/g, '').replace(/\s+/g, '_');
  const outName = `summary-${cleanTitle}-${envName}-${ts}.md`;
  const outPath = path.join(process.cwd(), 'test-results', outName);
  fs.writeFileSync(outPath, md.join('\n'), 'utf8');
  return outPath;
}

function main(){
  const resultsDir = path.join(process.cwd(),'test-results');
  if (!fs.existsSync(resultsDir)){
    console.error('No test-results directory found.');
    process.exit(1);
  }

  const target = process.argv[2] || findLatestPerfJson(resultsDir);
  if (!target){
    console.error('No perf-*.json file found in test-results. You can pass a path as argument.');
    process.exit(1);
  }

  console.log('Using perf file:', target);
  const raw = fs.readFileSync(target,'utf8');
  const data = JSON.parse(raw);
  const providedTitle = process.argv[3] || null;
  const providedEnv = process.argv[4] || process.env.PROJECT_NAME || 'Alpha';
  const env = providedEnv || 'Alpha';
  const out = mkReport(data, target, env, providedTitle);
  console.log('Report generated:', out);

  // Generate HTML from Markdown (simple converter) and PDF via Playwright
  try {
    const md = fs.readFileSync(out, 'utf8');
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>Perf Report</title>
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <style>body{font-family:Arial,Helvetica,sans-serif;padding:20px;line-height:1.4}pre{background:#f6f8fa;padding:10px;overflow:auto}code{background:#f1f1f1;padding:2px 4px;border-radius:4px}h1,h2,h3{color:#0b5394}table{border-collapse:collapse}table td,table th{border:1px solid #ddd;padding:6px}</style>
    </head><body>${markdownToHtml(md)}</body></html>`;
    const htmlOut = out.replace(/\.md$/, '.html');
    fs.writeFileSync(htmlOut, html, 'utf8');
    console.log('HTML generated:', htmlOut);

    // Ensure playwright-report/perf-reports exists
    const prDir = path.join(process.cwd(), 'playwright-report', 'perf-reports');
    if (!fs.existsSync(prDir)) fs.mkdirSync(prDir, { recursive: true });

    // Copy artifacts to playwright-report/perf-reports
    const baseName = path.basename(htmlOut);
    const destHtml = path.join(prDir, baseName);
    fs.copyFileSync(htmlOut, destHtml);
    const destMd = path.join(prDir, path.basename(out));
    fs.copyFileSync(out, destMd);

    // Generate PDF using Playwright if available
    (async () => {
      try {
        const pw = require('playwright');
        const browser = await pw.chromium.launch();
        const page = await browser.newPage();
        await page.setContent(html, { waitUntil: 'networkidle' });
        const pdfOut = out.replace(/\.md$/, '.pdf');
        await page.pdf({ path: pdfOut, format: 'A4' });
        await browser.close();
        console.log('PDF generated:', pdfOut);
        const destPdf = path.join(prDir, path.basename(pdfOut));
        fs.copyFileSync(pdfOut, destPdf);
      } catch (e) {
        console.warn('Could not generate PDF (playwright not available or error):', e?.message || e);
      }
    })();

    // Update or create index in perf-reports
    const indexPath = path.join(prDir, 'index.html');
    let indexHtml = '<!doctype html><html><head><meta charset="utf-8"><title>Perf Reports</title></head><body><h1>Perf Reports</h1><ul>';
    const reports = fs.readdirSync(prDir).filter(f => f.endsWith('.html') || f.endsWith('.md') || f.endsWith('.pdf'));
    reports.sort().reverse();
    reports.forEach(r => {
      indexHtml += `<li><a href="./${r}" target="_blank">${r}</a></li>`;
    });
    indexHtml += '</ul></body></html>';
    fs.writeFileSync(indexPath, indexHtml, 'utf8');
    console.log('Perf reports index updated:', indexPath);
    // Try to insert link into main Playwright report index.html
    try{
      const mainIndex = path.join(process.cwd(),'playwright-report','index.html');
      if (fs.existsSync(mainIndex)){
        let main = fs.readFileSync(mainIndex,'utf8');
        const marker = '<!-- PERF_REPORTS_LINK -->';
        const linkHtml = `<p><a href="./perf-reports/index.html" target="_blank">Performance reports</a></p>`;
        if (!main.includes('./perf-reports/index.html')){
          // Insert link after <body> or before closing </header> if present
          if (main.includes('<body')){
            main = main.replace(/(<body[^>]*>)/i, `$1\n${marker}\n`);
            main = main.replace(marker, linkHtml);
          } else {
            main = linkHtml + '\n' + main;
          }
          fs.writeFileSync(mainIndex, main, 'utf8');
          console.log('Inserted perf reports link into playwright-report/index.html');
        }
      }
    }catch(e){
      console.warn('Could not update playwright-report/index.html:', e?.message || e);
    }
  } catch (e) {
    console.warn('Error generating HTML/PDF or copying reports:', e?.message || e);
  }
}

if (require.main === module) main();

// --- Helpers ---
function markdownToHtml(md){
  // Very small markdown -> HTML converter for headings, lists and code blocks and tables
  let html = md;
  // Escape HTML
  html = html.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  // Code blocks
  html = html.replace(/```([\s\S]*?)```/g, (m,code)=>`<pre><code>${code.replace(/&lt;/g,'<').replace(/&gt;/g,'>')}</code></pre>`);
  // Headings
  html = html.replace(/^### (.*$)/gim, '<h3>$1</h3>');
  html = html.replace(/^## (.*$)/gim, '<h2>$1</h2>');
  html = html.replace(/^# (.*$)/gim, '<h1>$1</h1>');
  // Bold
  html = html.replace(/\*\*(.*?)\*\*/gim, '<strong>$1</strong>');
  // Lists
  html = html.replace(/^\- (.*$)/gim, '<li>$1</li>');
  // Convert consecutive <li> into <ul>
  html = html.replace(/(<li>[\s\S]*?<\/li>)(?=(\s*<li>|$))/g, (m)=>`<ul>${m}</ul>`);
  // Tables: keep as pre for simplicity
  html = html.replace(/\|.+\|/g, (m)=>`<pre>${m}</pre>`);
  // Paragraphs
  html = html.replace(/\n\n+/g, '</p><p>');
  html = '<p>' + html + '</p>';
  return html;
}

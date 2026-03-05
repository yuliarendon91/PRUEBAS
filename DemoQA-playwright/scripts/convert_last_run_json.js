/**
 * Convert .last-run.json to human-readable HTML
 */
const fs = require('fs');
const path = require('path');

const testResultsDir = path.join(__dirname, '..', 'test-results');
const jsonFile = path.join(testResultsDir, '.last-run.json');
const outputFile = path.join(testResultsDir, 'last-run-report.html');

function convertLastRun() {
  if (!fs.existsSync(jsonFile)) {
    console.log('❌ .last-run.json not found');
    return;
  }

  const raw = fs.readFileSync(jsonFile, 'utf8');
  if (!raw.trim()) {
    console.log('⚠️ .last-run.json is empty');
    return;
  }

  let data;
  try {
    data = JSON.parse(raw);
  } catch (e) {
    console.log('❌ Invalid JSON in .last-run.json');
    return;
  }

  const status = data.status || 'unknown';
  const failedTests = data.failedTests || [];
  const duration = data.duration ? `${(data.duration / 1000).toFixed(2)}s` : 'N/A';

  const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>Last Test Run Report</title>
<style>
body{font-family:Arial,sans-serif;padding:20px;background:#f5f5f5}
.container{max-width:1000px;margin:0 auto;background:white;padding:30px;border-radius:8px;box-shadow:0 2px 4px rgba(0,0,0,0.1)}
h1{color:#0066cc;border-bottom:3px solid #0066cc;padding-bottom:10px}
.meta{background:#f8f9fa;padding:15px;border-radius:4px;margin:20px 0}
.badge{display:inline-block;padding:6px 12px;background:#28a745;color:white;border-radius:4px;font-weight:600}
.badge-danger{background:#dc3545}
pre{background:#f4f4f4;padding:15px;border-radius:4px;overflow-x:auto}
</style>
</head>
<body>
<div class="container">
<h1>🧪 Last Test Run</h1>
<div class="meta">
<p><strong>Status:</strong> <span class="badge ${status === 'passed' ? '' : 'badge-danger'}">${status.toUpperCase()}</span></p>
<p><strong>Duration:</strong> ${duration}</p>
<p><strong>Failed Tests:</strong> ${failedTests.length}</p>
</div>
${failedTests.length > 0 ? `<h2>❌ Failed Tests</h2><ul>${failedTests.map(t => `<li>${t}</li>`).join('')}</ul>` : '<p>✅ All tests passed</p>'}
<h2>📋 Raw JSON</h2>
<pre>${JSON.stringify(data, null, 2)}</pre>
</div>
</body>
</html>`;

  fs.writeFileSync(outputFile, html, 'utf8');
  console.log(`✅ Last run report generated: ${outputFile}`);
}

convertLastRun();

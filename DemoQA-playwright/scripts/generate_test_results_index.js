/**
 * Generate HTML index of all files in test-results/
 */
const fs = require('fs');
const path = require('path');

const testResultsDir = path.join(__dirname, '..', 'test-results');
const outputFile = path.join(testResultsDir, 'index.html');

function formatBytes(bytes) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

function generateIndex() {
  if (!fs.existsSync(testResultsDir)) {
    console.log('❌ test-results/ directory not found');
    return;
  }

  const files = fs.readdirSync(testResultsDir).filter(f => {
    const fullPath = path.join(testResultsDir, f);
    return fs.statSync(fullPath).isFile();
  });

  const rows = files.map(f => {
    const fullPath = path.join(testResultsDir, f);
    const stats = fs.statSync(fullPath);
    const ext = path.extname(f).toLowerCase();
    const icon = ext === '.pdf' ? '📄' : ext === '.html' ? '🌐' : ext === '.png' ? '📸' : '📁';
    
    return {
      name: f,
      icon,
      size: stats.size,
      sizeStr: formatBytes(stats.size),
      modified: stats.mtime.toLocaleString()
    };
  }).sort((a, b) => b.modified.localeCompare(a.modified));

  const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>Test Results Index</title>
<style>
body{font-family:Arial,sans-serif;padding:20px;background:#f5f5f5}
.container{max-width:1400px;margin:0 auto;background:white;padding:30px;border-radius:8px;box-shadow:0 2px 4px rgba(0,0,0,0.1)}
h1{color:#0066cc;border-bottom:3px solid #0066cc;padding-bottom:10px}
table{border-collapse:collapse;width:100%;margin:20px 0}
th,td{border:1px solid #ddd;padding:12px 8px;text-align:left}
th{background:#0066cc;color:white;font-weight:600}
tr:hover{background:#f0f8ff}
a{color:#0066cc;text-decoration:none}
a:hover{text-decoration:underline}
.badge{display:inline-block;padding:4px 8px;background:#28a745;color:white;border-radius:4px;font-size:11px}
</style>
</head>
<body>
<div class="container">
<h1>📁 Test Results Index</h1>
<p><span class="badge">${rows.length} files</span> Total: ${formatBytes(rows.reduce((sum, r) => sum + r.size, 0))}</p>
<table>
<thead>
<tr><th>Type</th><th>File Name</th><th>Size</th><th>Modified</th></tr>
</thead>
<tbody>
${rows.map(r => `<tr>
<td style="text-align:center;font-size:20px">${r.icon}</td>
<td><a href="./${encodeURIComponent(r.name)}" target="_blank">${r.name}</a></td>
<td>${r.sizeStr}</td>
<td>${r.modified}</td>
</tr>`).join('\n')}
</tbody>
</table>
</div>
</body>
</html>`;

  fs.writeFileSync(outputFile, html, 'utf8');
  console.log(`✅ Index generated: ${outputFile}`);
  console.log(`   Open: file:///${outputFile.replace(/\\/g, '/')}`);
}

generateIndex();

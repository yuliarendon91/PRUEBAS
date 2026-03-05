const { chromium } = require('playwright');
const path = require('path');

async function run() {
  const args = process.argv.slice(2);
  if (args.length < 2) {
    console.error('Usage: node html-to-pdf.js <input.html> <output.pdf>');
    process.exit(1);
  }
  const input = path.resolve(args[0]);
  const output = path.resolve(args[1]);
  const fileUrl = 'file:///' + input.replace(/\\/g, '/');
  console.log('Rendering', fileUrl, '->', output);

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await page.goto(fileUrl, { waitUntil: 'load' });
  await page.pdf({ path: output, format: 'A4', printBackground: true });
  await browser.close();
  console.log('PDF written to', output);
}

run().catch(e => { console.error(e); process.exit(2); });

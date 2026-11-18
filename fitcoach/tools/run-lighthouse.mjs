import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');
const distDir = path.resolve(projectRoot, 'dist/fitcoach/browser');
const indexHtml = fs.readFileSync(path.join(distDir, 'index.html'));

function startServer(port = 8088) {
  const mimeTypes = {
    '.js': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.svg': 'image/svg+xml',
    '.woff2': 'font/woff2',
    '.webmanifest': 'application/manifest+json'
  };

  const server = http.createServer((req, res) => {
    const parsed = new URL(req.url, `http://localhost:${port}`);
    let reqPath = parsed.pathname;
    if (reqPath === '/') reqPath = '/index.html';

    const filePath = path.join(distDir, reqPath);
    if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
      const ext = path.extname(filePath);
      const ct = mimeTypes[ext] || 'application/octet-stream';
      res.writeHead(200, { 'Content-Type': ct });
      return fs.createReadStream(filePath).pipe(res);
    }

    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(indexHtml);
  });

  return new Promise(resolve => server.listen(port, () => resolve(server)));
}

async function runLighthouse() {
  const server = await startServer(8088);
  console.log('Servidor iniciado en http://localhost:8088');

  const outputPath = path.join(projectRoot, 'docs/lighthouse-report.json');
  const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  process.env.CHROME_PATH = chromePath;

  const args = [
    'lighthouse@13.6.0',
    'http://localhost:8088/auth/login',
    '--chrome-flags="--headless --no-sandbox --disable-gpu"',
    '--output=json',
    `--output-path=${outputPath}`,
    '--only-categories=accessibility,best-practices,performance,seo'
  ];

  console.log('Ejecutando Lighthouse sobre http://localhost:8088/auth/login (preset mobile)...');

  await new Promise((resolve, reject) => {
    const child = spawn('npx.cmd', args, {
      cwd: projectRoot,
      env: { ...process.env, CHROME_PATH: chromePath },
      stdio: 'inherit',
      shell: true
    });

    child.on('close', code => {
      if (code === 0) resolve();
      else reject(new Error(`Lighthouse terminó con código ${code}`));
    });
  });

  server.close();

  if (fs.existsSync(outputPath)) {
    const report = JSON.parse(fs.readFileSync(outputPath, 'utf8'));
    const categories = report.categories;

    console.log('\n=========================================');
    console.log('       RESULTADOS LIGHTHOUSE (MOBILE)     ');
    console.log('=========================================');
    console.log(`Accesibilidad:    ${Math.round(categories.accessibility.score * 100)} / 100`);
    console.log(`Mejores Prácticas:${Math.round(categories['best-practices'].score * 100)} / 100`);
    console.log(`Rendimiento:      ${Math.round(categories.performance.score * 100)} / 100`);
    console.log(`SEO:              ${Math.round(categories.seo.score * 100)} / 100`);
    console.log('=========================================\n');

    const audits = report.audits;
    console.log('Métricas Clave:');
    console.log(` - FCP (First Contentful Paint): ${audits['first-contentful-paint']?.displayValue}`);
    console.log(` - LCP (Largest Contentful Paint): ${audits['largest-contentful-paint']?.displayValue}`);
    console.log(` - TBT (Total Blocking Time):     ${audits['total-blocking-time']?.displayValue}`);
    console.log(` - CLS (Cumulative Layout Shift):  ${audits['cumulative-layout-shift']?.displayValue}`);
    console.log(` - Speed Index:                   ${audits['speed-index']?.displayValue}`);
  }
}

runLighthouse().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');
const screenshotDir = path.join(projectRoot, 'public/assets/screenshots');

if (!fs.existsSync(screenshotDir)) {
  fs.mkdirSync(screenshotDir, { recursive: true });
}

function createScreenshotSvg(width, height, title, subtitle, isMobile = false) {
  const pad = isMobile ? 24 : 48;
  return `
  <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#0e131d"/>
        <stop offset="100%" stop-color="#080a0f"/>
      </linearGradient>
      <linearGradient id="accent" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#34D399"/>
        <stop offset="100%" stop-color="#059669"/>
      </linearGradient>
      <linearGradient id="cardGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#181d27"/>
        <stop offset="100%" stop-color="#11141b"/>
      </linearGradient>
    </defs>

    <rect width="${width}" height="${height}" fill="url(#bg)"/>

    <!-- App Header -->
    <rect x="0" y="0" width="${width}" height="${isMobile ? 64 : 72}" fill="rgba(17, 20, 27, 0.8)"/>
    <text x="${pad}" y="${isMobile ? 42 : 46}" font-family="system-ui, -apple-system, sans-serif" font-size="${isMobile ? 20 : 24}" font-weight="bold" fill="#ffffff">
      Fit<tspan fill="#10B981">Coach</tspan>
    </text>

    <!-- Content Title -->
    <text x="${pad}" y="${isMobile ? 120 : 140}" font-family="system-ui, -apple-system, sans-serif" font-size="${isMobile ? 24 : 32}" font-weight="bold" fill="#ffffff">
      ${title}
    </text>
    <text x="${pad}" y="${isMobile ? 150 : 180}" font-family="system-ui, -apple-system, sans-serif" font-size="${isMobile ? 14 : 16}" fill="#94A3B8">
      ${subtitle}
    </text>

    <!-- Main Card 1 -->
    <rect x="${pad}" y="${isMobile ? 180 : 220}" width="${width - (pad * 2)}" height="${isMobile ? 180 : 220}" rx="16" fill="url(#cardGrad)" stroke="rgba(255, 255, 255, 0.08)" stroke-width="1"/>
    <circle cx="${pad + 40}" cy="${isMobile ? 220 : 270}" r="20" fill="rgba(16, 185, 129, 0.2)"/>
    <rect x="${pad + 75}" y="${isMobile ? 212 : 262}" width="${isMobile ? 140 : 240}" height="16" rx="4" fill="#ffffff"/>
    <rect x="${pad + 40}" y="${isMobile ? 270 : 330}" width="${width - (pad * 2) - 80}" height="8" rx="4" fill="rgba(255, 255, 255, 0.1)"/>
    <rect x="${pad + 40}" y="${isMobile ? 270 : 330}" width="${(width - (pad * 2) - 80) * 0.7}" height="8" rx="4" fill="url(#accent)"/>

    <!-- Main Card 2 -->
    <rect x="${pad}" y="${isMobile ? 380 : 470}" width="${width - (pad * 2)}" height="${isMobile ? 180 : 180}" rx="16" fill="url(#cardGrad)" stroke="rgba(255, 255, 255, 0.08)" stroke-width="1"/>
    <rect x="${pad + 40}" y="${isMobile ? 415 : 510}" width="${isMobile ? 180 : 300}" height="16" rx="4" fill="#ffffff"/>
    <rect x="${pad + 40}" y="${isMobile ? 445 : 540}" width="${isMobile ? 120 : 200}" height="12" rx="4" fill="#94A3B8"/>

    <!-- Bottom Navigation Bar (Mobile) -->
    ${isMobile ? `
      <rect x="0" y="${height - 72}" width="${width}" height="72" fill="#11141b" stroke="rgba(255, 255, 255, 0.08)" stroke-width="1"/>
      <circle cx="60" cy="${height - 36}" r="12" fill="#10B981"/>
      <circle cx="145" cy="${height - 36}" r="12" fill="#94A3B8"/>
      <circle cx="230" cy="${height - 36}" r="12" fill="#94A3B8"/>
      <circle cx="315" cy="${height - 36}" r="12" fill="#94A3B8"/>
    ` : ''}
  </svg>`;
}

async function generateScreenshots() {
  console.log('=== Generando Screenshots PWA ===');

  // Narrow 1: Dashboard (375x812)
  const narrow1Svg = Buffer.from(createScreenshotSvg(375, 812, 'Panel de Control', 'Seguimiento de atleta y gamificación', true));
  const narrow1Path = path.join(screenshotDir, 'screenshot-narrow-1.png');
  await sharp(narrow1Svg).png().toFile(narrow1Path);
  console.log(` -> screenshot-narrow-1.png: 375x812 (${(fs.statSync(narrow1Path).size / 1024).toFixed(1)} KB)`);

  // Narrow 2: Workout (375x812)
  const narrow2Svg = Buffer.from(createScreenshotSvg(375, 812, 'Entrenamiento de Hoy', 'Registro de series y cronómetro de descanso', true));
  const narrow2Path = path.join(screenshotDir, 'screenshot-narrow-2.png');
  await sharp(narrow2Svg).png().toFile(narrow2Path);
  console.log(` -> screenshot-narrow-2.png: 375x812 (${(fs.statSync(narrow2Path).size / 1024).toFixed(1)} KB)`);

  // Wide 1: Desktop (1280x720)
  const wide1Svg = Buffer.from(createScreenshotSvg(1280, 720, 'FitCoach para Entrenadores y Atletas', 'Gestión de rutinas, métricas y analítica avanzada', false));
  const wide1Path = path.join(screenshotDir, 'screenshot-wide-1.png');
  await sharp(wide1Svg).png().toFile(wide1Path);
  console.log(` -> screenshot-wide-1.png: 1280x720 (${(fs.statSync(wide1Path).size / 1024).toFixed(1)} KB)`);
}

generateScreenshots().catch(err => {
  console.error('Error generando screenshots:', err);
  process.exit(1);
});

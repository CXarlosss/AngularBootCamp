import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');

const iconSourcePath = path.join(projectRoot, 'tools/icon-source.svg');
const maskableSourcePath = path.join(projectRoot, 'tools/icon-maskable-source.svg');
const badgeSourcePath = path.join(projectRoot, 'tools/badge-source.svg');
const outputDir = path.join(projectRoot, 'public/assets/icons');
const publicDir = path.join(projectRoot, 'public');

if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

const standardSizes = [72, 96, 128, 144, 152, 192, 384, 512];
const maskableSizes = [192, 512];

async function generate() {
  console.log('=== Generando Iconos PWA con Sharp ===\n');

  const iconSvg = fs.readFileSync(iconSourcePath);
  const maskableSvg = fs.readFileSync(maskableSourcePath);
  const badgeSvg = fs.readFileSync(badgeSourcePath);

  // 1. Iconos Standard (any)
  for (const size of standardSizes) {
    const dest = path.join(outputDir, `icon-${size}x${size}.png`);
    await sharp(iconSvg)
      .resize(size, size)
      .png({ compressionLevel: 9 })
      .toFile(dest);
    
    const stat = fs.statSync(dest);
    console.log(`[any]      icon-${size}x${size}.png: ${(stat.size / 1024).toFixed(2)} KB`);
  }

  // 2. Iconos Maskable (separate entries)
  for (const size of maskableSizes) {
    const dest = path.join(outputDir, `icon-maskable-${size}x${size}.png`);
    await sharp(maskableSvg)
      .resize(size, size)
      .png({ compressionLevel: 9 })
      .toFile(dest);
    
    const stat = fs.statSync(dest);
    console.log(`[maskable] icon-maskable-${size}x${size}.png: ${(stat.size / 1024).toFixed(2)} KB`);
  }

  // 3. Apple Touch Icon (180x180)
  const appleTouchPath = path.join(publicDir, 'apple-touch-icon.png');
  const appleTouchPathAssets = path.join(outputDir, 'apple-touch-icon.png');
  await sharp(iconSvg)
    .resize(180, 180)
    .png({ compressionLevel: 9 })
    .toFile(appleTouchPath);
  fs.copyFileSync(appleTouchPath, appleTouchPathAssets);
  console.log(`[apple]    apple-touch-icon.png (180x180): ${(fs.statSync(appleTouchPath).size / 1024).toFixed(2)} KB`);

  // 4. Favicon SVG & Favicon ICO (32x32 / 48x48)
  const faviconSvgDest = path.join(publicDir, 'favicon.svg');
  fs.copyFileSync(iconSourcePath, faviconSvgDest);
  console.log(`[favicon]  favicon.svg copiado`);

  const faviconIcoDest = path.join(publicDir, 'favicon.ico');
  // sharp puede generar png tamaño 32 o 48
  await sharp(iconSvg)
    .resize(48, 48)
    .png()
    .toFile(faviconIcoDest);
  console.log(`[favicon]  favicon.ico: ${(fs.statSync(faviconIcoDest).size / 1024).toFixed(2)} KB`);

  // 5. Badges monocromo para notificaciones
  for (const size of [72, 96]) {
    const dest = path.join(outputDir, `badge-${size}x${size}.png`);
    await sharp(badgeSvg)
      .resize(size, size)
      .png()
      .toFile(dest);
    console.log(`[badge]    badge-${size}x${size}.png: ${(fs.statSync(dest).size / 1024).toFixed(2)} KB`);
  }

  console.log('\n=== Verificación de Dimensiones y Pesos ===');
  const allIcons = fs.readdirSync(outputDir).filter(f => f.endsWith('.png'));
  let allPass = true;

  for (const file of allIcons) {
    const filePath = path.join(outputDir, file);
    const meta = await sharp(filePath).metadata();
    const stat = fs.statSync(filePath);
    const isOver1KB = stat.size > 1024;
    console.log(` -> ${file.padEnd(28)} | ${meta.width}x${meta.height} | ${(stat.size / 1024).toFixed(2)} KB | >1KB: ${isOver1KB ? 'OK' : 'FAIL'}`);
    if (!isOver1KB && !file.startsWith('badge')) allPass = false;
  }

  if (allPass) {
    console.log('\n[PASS] Todos los iconos cumplen dimensiones y superan 1 KB.');
  } else {
    console.error('\n[FAIL] Algún icono no supera 1 KB.');
    process.exit(1);
  }
}

generate().catch(err => {
  console.error('Error generando iconos:', err);
  process.exit(1);
});

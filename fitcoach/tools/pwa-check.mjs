import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');

const manifestPath = path.join(projectRoot, 'public/manifest.webmanifest');
const publicDir = path.join(projectRoot, 'public');

async function checkPwa() {
  console.log('=== Verificación PWA Automatizada (tools/pwa-check.mjs) ===\n');

  if (!fs.existsSync(manifestPath)) {
    console.error('[FAIL] No existe manifest.webmanifest en public/');
    process.exit(1);
  }

  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

  // 1. Verificación de propiedades de Manifest
  console.log('1. Comprobando propiedades clave del Web App Manifest:');
  console.log(` - id:                 ${manifest.id}`);
  console.log(` - name:               ${manifest.name}`);
  console.log(` - short_name:         ${manifest.short_name}`);
  console.log(` - lang:               ${manifest.lang}`);
  console.log(` - theme_color:        ${manifest.theme_color}`);
  console.log(` - background_color:   ${manifest.background_color}`);
  console.log(` - orientation:        ${manifest.orientation}`);
  console.log(` - display:            ${manifest.display}`);
  console.log(` - start_url:          ${manifest.start_url}`);

  if (manifest.id !== '/') throw new Error('id debe ser "/"');
  if (manifest.start_url !== '/?source=pwa') throw new Error('start_url debe ser "/?source=pwa"');
  if (manifest.lang !== 'es') throw new Error('lang debe ser "es"');
  if (manifest.theme_color !== '#080a0f') throw new Error('theme_color debe ser #080a0f');
  if (manifest.background_color !== '#080a0f') throw new Error('background_color debe ser #080a0f');
  if (manifest.orientation !== 'any') throw new Error('orientation debe ser "any"');

  // 2. Verificación de Iconos
  console.log('\n2. Comprobando entradas de iconos en Manifest y disco:');
  const icons = manifest.icons || [];
  const anyIcons = icons.filter(i => i.purpose === 'any');
  const maskableIcons = icons.filter(i => i.purpose === 'maskable');

  console.log(` - Total iconos declarados: ${icons.length}`);
  console.log(` - Iconos any:             ${anyIcons.length}`);
  console.log(` - Iconos maskable:        ${maskableIcons.length}`);

  if (anyIcons.length === 0) throw new Error('No hay iconos any');
  if (maskableIcons.length === 0) throw new Error('No hay iconos maskable');

  // Verificar que ninguno tiene "any maskable" juntos
  icons.forEach(i => {
    if (i.purpose && i.purpose.includes('any') && i.purpose.includes('maskable')) {
      throw new Error(`El icono ${i.src} tiene purpose combined "any maskable"`);
    }
  });

  const has192Any = anyIcons.some(i => i.sizes === '192x192');
  const has512Any = anyIcons.some(i => i.sizes === '512x512');
  const has192Mask = maskableIcons.some(i => i.sizes === '192x192');
  const has512Mask = maskableIcons.some(i => i.sizes === '512x512');

  if (!has192Any || !has512Any) throw new Error('Falta icono 192 o 512 en any');
  if (!has192Mask || !has512Mask) throw new Error('Falta icono 192 o 512 en maskable');

  for (const icon of icons) {
    const iconFilePath = path.join(publicDir, icon.src);
    if (!fs.existsSync(iconFilePath)) {
      throw new Error(`El archivo de icono no existe en disco: ${icon.src}`);
    }
    const meta = await sharp(iconFilePath).metadata();
    const stat = fs.statSync(iconFilePath);
    if (stat.size <= 1024) {
      throw new Error(`El icono ${icon.src} pesa <= 1 KB (${stat.size} bytes)`);
    }
    console.log(`   ✓ ${icon.src.padEnd(40)} | ${meta.width}x${meta.height} | ${(stat.size / 1024).toFixed(1)} KB [${icon.purpose}]`);
  }

  // 3. Verificación de Shortcuts
  console.log('\n3. Comprobando Shortcuts:');
  const shortcuts = manifest.shortcuts || [];
  console.log(` - Total shortcuts: ${shortcuts.length}`);
  shortcuts.forEach(s => {
    console.log(`   ✓ Shortcut: "${s.name}" -> ${s.url}`);
    if (!s.url || !s.icons || s.icons.length === 0) {
      throw new Error(`Shortcut inválido: ${s.name}`);
    }
  });

  // 4. Verificación de Screenshots
  console.log('\n4. Comprobando Screenshots:');
  const screenshots = manifest.screenshots || [];
  console.log(` - Total screenshots: ${screenshots.length}`);
  const narrowScreenshots = screenshots.filter(s => s.form_factor === 'narrow');
  const wideScreenshots = screenshots.filter(s => s.form_factor === 'wide');

  if (narrowScreenshots.length < 2) throw new Error('Se requieren al menos 2 screenshots narrow');
  if (wideScreenshots.length < 1) throw new Error('Se requiere al menos 1 screenshot wide');

  for (const ss of screenshots) {
    const ssPath = path.join(publicDir, ss.src);
    if (!fs.existsSync(ssPath)) throw new Error(`Screenshot no existe: ${ss.src}`);
    const meta = await sharp(ssPath).metadata();
    console.log(`   ✓ ${ss.src.padEnd(46)} | ${meta.width}x${meta.height} | form_factor: ${ss.form_factor}`);
  }

  // 5. Verificación de Service Worker en ngsw-config.json
  console.log('\n5. Comprobando ngsw-config.json:');
  const ngswPath = path.join(projectRoot, 'ngsw-config.json');
  const ngsw = JSON.parse(fs.readFileSync(ngswPath, 'utf8'));

  const navUrls = ngsw.navigationUrls || [];
  const excludesFcm = navUrls.includes('!/firebase-messaging-sw.js');
  const excludesPushScope = navUrls.some(u => u.includes('firebase-cloud-messaging-push-scope'));

  if (!excludesFcm || !excludesPushScope) {
    throw new Error('ngsw-config.json no excluye adecuadamente el service worker de FCM');
  }
  console.log('   ✓ Excluye /firebase-messaging-sw.js de navigationUrls');
  console.log('   ✓ Excluye /firebase-cloud-messaging-push-scope/** de navigationUrls');

  console.log('\n=============================================');
  console.log('   TODAS LAS COMPROBACIONES PWA PASARON (OK)  ');
  console.log('=============================================\n');
}

checkPwa().catch(err => {
  console.error('\n[ERROR]', err.message);
  process.exit(1);
});


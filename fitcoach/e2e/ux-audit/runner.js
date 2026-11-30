#!/usr/bin/env node

/**
 * Runner CLI para el Arnés de Verificación UX/UI comercial de FitCoach.
 * Uso:
 *   node e2e/ux-audit/runner.js --section=<nombre> [--phase=antes|despues] [--strict]
 *   npm run ux:audit -- --section=auth
 *   npm run ux:audit -- --section=0-primitives --phase=despues
 */

const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

// Parsing de argumentos CLI
const args = process.argv.slice(2);
let section = null;
let phase = 'antes';
let strict = false;
let stress = false;
let noScreenshots = false;
let keyRoutes = false;

for (const arg of args) {
  if (arg.startsWith('--section=')) {
    section = arg.replace('--section=', '').trim();
  } else if (arg.startsWith('--phase=')) {
    phase = arg.replace('--phase=', '').trim();
  } else if (arg === '--strict') {
    strict = true;
  } else if (arg === '--stress') {
    stress = true;
  } else if (arg === '--no-screenshots') {
    noScreenshots = true;
  } else if (arg === '--key-routes') {
    keyRoutes = true;
  }
}

console.log('\n======================================================');
console.log('🏋️ FITCOACH UX/UI COMMERCIAL AUDIT HARNESS');
console.log('======================================================');
console.log(`📌 Sección:     ${section || (keyRoutes ? 'RUTAS CLAVE (CI)' : 'TODAS (Completo)')}`);
console.log(`🔄 Fase:        ${phase.toUpperCase()}`);
console.log(`🛡️ Strict:      ${strict ? 'SI (Falla si no cumple Gate)' : 'NO (Modo Exploración / Línea Base)'}`);
console.log(`📸 Capturas:    ${noScreenshots ? 'DESACTIVADAS (--no-screenshots)' : 'ACTIVADAS'}`);
console.log('======================================================\n');

const env = {
  ...process.env,
  AUDIT_SECTION: section || '',
  AUDIT_PHASE: phase,
  AUDIT_STRICT: strict ? 'true' : 'false',
  AUDIT_SKIP_SCREENSHOTS: noScreenshots ? 'true' : 'false',
  AUDIT_KEY_ROUTES: keyRoutes ? 'true' : 'false'
};

const configPath = path.resolve(__dirname, 'playwright.config.ts');
const isWin = process.platform === 'win32';
const projectRoot = path.resolve(__dirname, '../../');

const specFile = stress ? 'e2e/ux-audit/stress.spec.ts' : 'e2e/ux-audit/audit.spec.ts';
const cmd = isWin ? 'cmd.exe' : 'npx';
const cmdArgs = isWin
  ? ['/c', 'npx', 'playwright', 'test', specFile, `--config=${configPath}`]
  : ['playwright', 'test', specFile, `--config=${configPath}`];

const child = spawn(cmd, cmdArgs, {
  cwd: projectRoot,
  env,
  stdio: 'inherit'
});

child.on('close', (code) => {
  console.log('\n------------------------------------------------------');
  if (code === 0) {
    console.log(`✅ Auditoría finalizada exitosamente (Código ${code}).`);
    console.log(`📁 Capturas y reportes guardados en: docs/ux-audit/`);
  } else {
    console.log(`⚠️ Proceso terminado con código ${code}.`);
    console.log(`Revisa las evidencias detalladas en docs/ux-audit/`);
  }
  console.log('------------------------------------------------------\n');
  process.exit(code);
});

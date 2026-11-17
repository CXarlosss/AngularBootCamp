import fs from 'node:fs';
import path from 'node:path';

function getFiles(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach(file => {
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);
    if (stat && stat.isDirectory()) {
      results = results.concat(getFiles(fullPath));
    } else if (file.endsWith('.ts') || file.endsWith('.html') || file.endsWith('.css') || file.endsWith('.scss')) {
      results.push(fullPath);
    }
  });
  return results;
}

const files = getFiles('src');

// Files to exclude from automated token replacement (data definitions, cosmetic game items)
const excludeFiles = [
  'tokens.css',
  'client-theme.css',
  'frames.css',
  'banner.types.ts',
  'frame-catalog.ts',
  'chart-theme.service.ts'
];

let replacedSmallFonts = 0;
let replacedHex = 0;
let modifiedFiles = 0;

files.forEach(f => {
  const baseName = path.basename(f);
  if (excludeFiles.includes(baseName)) return;

  let content = fs.readFileSync(f, 'utf8');
  let original = content;

  // 1. Minimum font size: replace 9px, 10px, 11px with var(--font-size-xs, 0.75rem)
  content = content.replace(/font-size:\s*(9|10|11)px/g, (match) => {
    replacedSmallFonts++;
    return 'font-size: var(--font-size-xs, 0.75rem)';
  });

  // 2. Replace #1D9E75 / #1d9e75
  // If in color/fill/stroke -> var(--accent-vibrant, #10B981)
  // If in background/border -> var(--accent, #0F6E56)
  content = content.replace(/(color|fill|stroke):\s*#1[Dd]9[Ee]75/g, (m, prop) => {
    replacedHex++;
    return `${prop}: var(--accent-vibrant, #10B981)`;
  });
  content = content.replace(/(background|background-color|border|border-color):\s*#1[Dd]9[Ee]75/g, (m, prop) => {
    replacedHex++;
    return `${prop}: var(--accent, #0F6E56)`;
  });
  content = content.replace(/#1[Dd]9[Ee]75/g, () => {
    replacedHex++;
    return 'var(--accent, #0F6E56)';
  });

  // 3. Replace non-compliant dark text #5F5E5A / #5f5e5a with var(--text-subtle)
  content = content.replace(/#5[Ff]5[Ee]5[Aa]/g, () => {
    replacedHex++;
    return 'var(--text-subtle)';
  });

  // 4. Replace non-compliant dark text #444441 with var(--text-subtle)
  content = content.replace(/#444441/g, () => {
    replacedHex++;
    return 'var(--text-subtle)';
  });

  // 5. Replace non-compliant red #E24B4A with var(--danger)
  content = content.replace(/#E24B4A/gi, () => {
    replacedHex++;
    return 'var(--danger, #B91C1C)';
  });

  // 6. Replace background #080a0f with var(--bg)
  content = content.replace(/#080a0f/gi, () => {
    replacedHex++;
    return 'var(--bg)';
  });

  // 7. Replace surface #11141b with var(--surface)
  content = content.replace(/#11141b/gi, () => {
    replacedHex++;
    return 'var(--surface)';
  });

  // 8. Replace surface-2 #181d27 with var(--surface-2)
  content = content.replace(/#181d27/gi, () => {
    replacedHex++;
    return 'var(--surface-2)';
  });

  // 9. Replace text-2 #e8e6df with var(--text-muted)
  content = content.replace(/#e8e6df/gi, () => {
    replacedHex++;
    return 'var(--text-muted)';
  });

  // 10. Replace borders containing #000 or black with var(--border)
  content = content.replace(/border:\s*2px\s+solid\s+(#000|#000000|black)/gi, () => {
    return 'border: 2px solid var(--border)';
  });
  content = content.replace(/border:\s*1px\s+solid\s+(#000|#000000|black)/gi, () => {
    return 'border: 1px solid var(--border)';
  });

  if (content !== original) {
    fs.writeFileSync(f, content, 'utf8');
    modifiedFiles++;
  }
});

console.log(`Migración completada:`);
console.log(`- Archivos modificados: ${modifiedFiles}`);
console.log(`- Declaraciones de font-size < 12px corregidas: ${replacedSmallFonts}`);
console.log(`- Colores hexadecimales reemplazados por tokens: ${replacedHex}`);


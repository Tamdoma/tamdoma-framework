const fs = require('fs');
const path = require('path');
const { walkFilesCached: walkFiles } = require('../walk-files.js');
const { splitFrontmatter } = require('./scan-helpers.js');

/**
 * Check 19: CSS Cascade Layer Discipline (Tailwind v4)
 * Detects unlayered first-party global selectors in stylesheets that would
 * silently override Tailwind utility classes due to CSS Cascade Layer priority.
 *
 * Context tracking via stack:
 *   'layer'       — inside @layer { }; selectors here are compliant
 *   'exempt'      — inside @theme/@keyframes/@font-face { }; no selectors expected
 *   'transparent' — inside @media/@supports { }; selectors still need @layer
 *   'selector'    — inside a CSS rule block { }; contains declarations, skip
 *
 * @media/@supports are cascade-transparent: they do NOT create a layer scope,
 * so selectors inside them (but outside @layer) are still unlayered violations.
 *
 * Fail fixtures:
 *   `a { color: inherit; }` at top level
 *   `* { box-sizing: border-box; }` at top level (universal selector)
 *   `@media (...) { a { color: inherit; } }` (media without enclosing layer)
 * Pass fixtures:
 *   `@layer base { a { color: inherit; } }`
 *   `@theme { --color-primary: #3b82f6; }` (top-level, allowed)
 *   `@import "tailwindcss";` (top-level, allowed)
 *   `@layer base { @media (...) { a { ... } } }` (media inside layer)
 */
function checkCascadeLayerDiscipline(projectPath) {
  const stylesDir = path.join(projectPath, 'src', 'styles');
  const cssFiles = walkFiles(stylesDir, '.css');

  if (cssFiles.length === 0) {
    return { ok: true, files: [], message: 'No stylesheets found in src/styles/' };
  }

  // Detect Tailwind v4 — multiline flag so @import can follow comments/@charset
  let isTailwindV4 = false;
  for (const file of cssFiles) {
    const content = fs.readFileSync(file, 'utf-8');
    if (/^\s*@import\s+["']tailwindcss["']/m.test(content)) {
      isTailwindV4 = true;
      break;
    }
  }

  if (!isTailwindV4) {
    return { ok: true, files: [], message: 'No Tailwind v4 stylesheets detected (skipped)' };
  }

  const violations = [];

  for (const file of cssFiles) {
    const raw = fs.readFileSync(file, 'utf-8');
    const relPath = path.relative(projectPath, file);

    // Strip block comments preserving line positions (replace non-newline chars with spaces)
    // Note: CSS has no single-line // comments — do NOT strip //, it corrupts URLs like https://
    const content = raw
      .replace(/\/\*[\s\S]*?\*\//g, match => match.replace(/[^\n]/g, ' '));

    const lines = content.split('\n');

    // Context stack tracks what kind of block we're inside
    const stack = [];
    // Buffer accumulates text between braces/semicolons to identify block openers
    let buffer = '';

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      for (let j = 0; j < line.length; j++) {
        const ch = line[j];

        if (ch === '{') {
          const text = buffer.trim();
          buffer = '';

          if (/^@layer\b/.test(text)) {
            stack.push('layer');
          } else if (/^@(theme|keyframes|font-face)\b/.test(text)) {
            stack.push('exempt');
          } else if (/^@(media|supports)\b/.test(text)) {
            stack.push('transparent');
          } else if (/^@/.test(text)) {
            // Unknown at-rules (@container, future at-rules) are cascade-transparent
            // like @media — selectors inside still need @layer
            stack.push('transparent');
          } else if (text) {
            // CSS selector — violation if not inside a layer or exempt block
            const isInsideLayer = stack.includes('layer');
            const isInsideExempt = stack.some(c => c === 'exempt');

            if (!isInsideLayer && !isInsideExempt) {
              violations.push({
                file: relPath,
                line: i + 1,
                content: text.length > 80 ? text.substring(0, 80) + '...' : text
              });
            }
            stack.push('selector');
          } else {
            stack.push('selector');
          }
        } else if (ch === '}') {
          buffer = '';
          if (stack.length > 0) stack.pop();
        } else if (ch === ';') {
          buffer = '';
        } else {
          buffer += ch;
        }
      }

      // Line break as space in buffer (selectors can span multiple lines)
      buffer += ' ';
    }
  }

  return {
    ok: violations.length === 0,
    files: violations,
    message: violations.length > 0
      ? `Found ${violations.length} unlayered CSS selector(s) in Tailwind v4 stylesheet(s). All global selectors must be inside @layer base/components/utilities.`
      : 'CSS cascade layer discipline verified (Tailwind v4)'
  };
}

// Check 20: No external font @import url() in source CSS (BLOCKING)
function checkExternalFontImports(projectPath) {
  const srcDir = path.join(projectPath, 'src');
  if (!fs.existsSync(srcDir)) {
    return { ok: true, files: [], message: 'No src directory found' };
  }

  const cssFiles = walkFiles(srcDir).filter(file => file.endsWith('.css'));
  const violations = [];
  const pattern = /@import\s+url\s*\(\s*["']https?:\/\/fonts\./gi;

  for (const file of cssFiles) {
    const content = fs.readFileSync(file, 'utf-8');
    let match;
    while ((match = pattern.exec(content))) {
      const line = content.slice(0, match.index).split(/\r?\n/).length;
      violations.push({
        file: path.relative(projectPath, file),
        line
      });
    }
    pattern.lastIndex = 0;
  }

  return {
    ok: violations.length === 0,
    files: violations,
    message: violations.length > 0
      ? 'External font @import url() found - use Fontsource or HTML <link> tags instead. See libraries/tailwind-integration.md section External Font Stylesheet Prohibition (CRITICAL).'
      : 'No external font @import url() found in source CSS'
  };
}

// Check 21: Font delivery evidence in built output (BLOCKING when @theme declares --font-heading)
function checkFontDeliveryEvidence(projectPath) {
  const appCssPath = path.join(projectPath, 'src', 'styles', 'app.css');
  if (!fs.existsSync(appCssPath)) {
    return { ok: true, files: [], message: 'No src/styles/app.css found' };
  }

  const appCss = fs.readFileSync(appCssPath, 'utf-8');
  const requiresFontDelivery = /@theme\b[\s\S]*?--font-heading\s*:/m.test(appCss);
  if (!requiresFontDelivery) {
    return { ok: true, files: [], message: 'No --font-heading declaration in @theme (skipped)' };
  }

  const distDir = path.join(projectPath, 'dist');
  if (!fs.existsSync(distDir)) {
    return { ok: true, files: [], message: 'No dist directory found (skipped until build output exists)' };
  }

  const evidence = [];
  const builtCssDir = path.join(distDir, '_astro');
  const builtCssFiles = walkFiles(builtCssDir, '.css');
  for (const file of builtCssFiles) {
    const content = fs.readFileSync(file, 'utf-8');
    if (/@font-face\b/.test(content)) {
      evidence.push({
        file: path.relative(projectPath, file),
        kind: '@font-face'
      });
      break;
    }
  }

  if (evidence.length === 0) {
    const htmlFiles = walkFiles(distDir, '.html');
    for (const file of htmlFiles) {
      const content = fs.readFileSync(file, 'utf-8');
      if (/href\s*=\s*["'][^"']*fonts\.googleapis\.com/i.test(content)) {
        evidence.push({
          file: path.relative(projectPath, file),
          kind: '<link> stylesheet'
        });
        break;
      }
    }
  }

  return {
    ok: evidence.length > 0,
    files: evidence,
    message: evidence.length > 0
      ? 'Font delivery evidence found in built output'
      : 'No font delivery mechanism found in built output - fonts declared in @theme but never loaded. Run font-setup subroutine.'
  };
}

// Check 22: Global CSS import contract in BaseLayout.astro (BLOCKING)
function checkGlobalCssImportMethod(projectPath) {
  const baseLayoutPath = path.join(projectPath, 'src', 'layouts', 'BaseLayout.astro');
  if (!fs.existsSync(baseLayoutPath)) {
    return { ok: true, files: [], message: 'No src/layouts/BaseLayout.astro found (skipped)' };
  }

  const relativeFile = path.relative(projectPath, baseLayoutPath);
  const content = fs.readFileSync(baseLayoutPath, 'utf-8');
  const { frontmatter, body } = splitFrontmatter(content);
  const violations = [];

  if (!/import\s+['"]\.\.\/styles\/app\.css['"]\s*;?/m.test(frontmatter)) {
    violations.push({
      file: relativeFile,
      line: 1,
      detail: "Missing frontmatter import `import '../styles/app.css';`"
    });
  }

  const styleBlockPattern = /<style\b[^>]*>([\s\S]*?)<\/style>/gi;
  const scopedImportPattern = /@import\s+(?:url\s*\(\s*)?['"][^'"]*\.\.\/styles\//i;
  const bodyOffset = content.length - body.length;

  let match;
  while ((match = styleBlockPattern.exec(body))) {
    if (!scopedImportPattern.test(match[1])) {
      continue;
    }

    violations.push({
      file: relativeFile,
      line: content.slice(0, bodyOffset + match.index).split(/\r?\n/).length,
      detail: 'Global stylesheet imported via a <style> tag instead of frontmatter'
    });
  }

  return {
    ok: violations.length === 0,
    files: violations,
    message: violations.length > 0
      ? "BaseLayout.astro must import `../styles/app.css` via frontmatter and must not import `../styles/` inside a `<style>` tag. See libraries/tailwind-integration.md section Import in Layout."
      : 'BaseLayout.astro imports global CSS via frontmatter (no scoped stylesheet import found)'
  };
}

module.exports = {
  checkCascadeLayerDiscipline,
  checkExternalFontImports,
  checkFontDeliveryEvidence,
  checkGlobalCssImportMethod,
};

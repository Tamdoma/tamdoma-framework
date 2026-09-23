const fs = require('fs');
const path = require('path');
const { walkFilesCached: walkFiles } = require('../walk-files.js');

// Check 23: Motion mount contract (BLOCKING)
function checkMotionMount(projectPath) {
  const violations = [];
  const baseLayoutPath = path.join(projectPath, 'src', 'layouts', 'BaseLayout.astro');
  const appCssPath = path.join(projectPath, 'src', 'styles', 'app.css');
  const motionCssPath = path.join(projectPath, 'src', 'styles', 'motion.css');
  const componentsDir = path.join(projectPath, 'src', 'components');

  if (!fs.existsSync(baseLayoutPath)) {
    violations.push({
      file: 'src/layouts/BaseLayout.astro',
      line: 1,
      detail: 'Missing BaseLayout.astro for layout-level motion observer mount'
    });
  } else {
    const layoutContent = fs.readFileSync(baseLayoutPath, 'utf-8');
    if (/import\s*\{[^}]*\b(ViewTransitions|ClientRouter)\b[^}]*\}\s*from\s*['"]astro:transitions['"]/m.test(layoutContent) || /<(ViewTransitions|ClientRouter)[\s>/]/m.test(layoutContent)) {
      violations.push({
        file: 'src/layouts/BaseLayout.astro',
        line: 1,
        detail: 'Router-based View Transitions must not be used in MPA layouts'
      });
    }
    if (!/import\s+\{\s*initMotion\s*,\s*teardownMotion\s*\}\s+from\s+['"]\.\.\/scripts\/motion-observer\.js['"]\s*;?/m.test(layoutContent)) {
      violations.push({
        file: 'src/layouts/BaseLayout.astro',
        line: 1,
        detail: 'Missing layout-level import from ../scripts/motion-observer.js'
      });
    }
    if (!/initMotion\(\s*\)/m.test(layoutContent)) {
      violations.push({
        file: 'src/layouts/BaseLayout.astro',
        line: 1,
        detail: 'Motion init must call initMotion()'
      });
    }
    if (!/document\.addEventListener\(\s*['"]DOMContentLoaded['"]\s*,\s*init\s*\)/m.test(layoutContent)) {
      violations.push({
        file: 'src/layouts/BaseLayout.astro',
        line: 1,
        detail: 'Motion init must run on DOMContentLoaded'
      });
    }
    if (!/document\.addEventListener\(\s*['"]pageshow['"]\s*,[\s\S]{0,800}?persisted[\s\S]{0,800}?init\s*\(/m.test(layoutContent)) {
      violations.push({
        file: 'src/layouts/BaseLayout.astro',
        line: 1,
        detail: 'Motion must re-run on pageshow when event.persisted is true'
      });
    }
    if (!/document\.addEventListener\(\s*['"]pagehide['"]\s*,\s*teardownMotion\s*\)/m.test(layoutContent)) {
      violations.push({
        file: 'src/layouts/BaseLayout.astro',
        line: 1,
        detail: 'Motion teardown must run on pagehide'
      });
    }
  }

  if (!fs.existsSync(appCssPath)) {
    violations.push({
      file: 'src/styles/app.css',
      line: 1,
      detail: 'Missing app.css for global motion CSS import'
    });
  } else {
    const appCss = fs.readFileSync(appCssPath, 'utf-8');
    const imports = appCss.match(/@import\s+['"]\.\/motion\.css['"](?:\s+layer\(\s*components\s*\))?\s*;?/g) || [];
    if (imports.length !== 1) {
      violations.push({
        file: 'src/styles/app.css',
        line: 1,
        detail: `Expected exactly one @import "./motion.css" layer(components); found ${imports.length}`
      });
    }
  }

  if (!fs.existsSync(motionCssPath)) {
    violations.push({
      file: 'src/styles/motion.css',
      line: 1,
      detail: 'Missing generated motion.css'
    });
  } else {
    const motionCss = fs.readFileSync(motionCssPath, 'utf-8');
    if (!/@media\s*\(\s*prefers-reduced-motion\s*:\s*reduce\s*\)/m.test(motionCss)) {
      violations.push({
        file: 'src/styles/motion.css',
        line: 1,
        detail: 'Missing prefers-reduced-motion reduce media query'
      });
    }
  }

  const variantCssPath = path.join(projectPath, 'src', 'styles', 'variant.css');
  const variantScriptsDir = path.join(projectPath, 'src', 'scripts', 'variant');
  const manifestPath = path.join(projectPath, '_variant-code', 'manifest.json');
  const manifest = fs.existsSync(manifestPath)
    ? JSON.parse(fs.readFileSync(manifestPath, 'utf-8'))
    : null;
  const manifestStyles = manifest ? (manifest.styles || []) : [];
  const manifestScripts = manifest ? (manifest.scripts || []).slice().sort((a, b) => a.order - b.order) : [];
  const variantScriptFiles = fs.existsSync(variantScriptsDir)
    ? walkFiles(variantScriptsDir).map(file => path.relative(variantScriptsDir, file))
    : [];
  const hasVariantCode = fs.existsSync(variantCssPath) || variantScriptFiles.length > 0
    || manifestStyles.length > 0 || manifestScripts.length > 0;

  if (hasVariantCode) {
    const layoutContent = fs.existsSync(baseLayoutPath) ? fs.readFileSync(baseLayoutPath, 'utf-8') : '';
    const scriptSrcs = [...layoutContent.matchAll(/<script\b[^>]*?\bsrc=["']([^"']+)["'][^>]*>/g)]
      .map(match => ({ src: match[1], tag: match[0] }));
    const normalizeSrc = src => src.replace(/^\.{1,2}\//, '');

    if (fs.existsSync(appCssPath) && (manifestStyles.length > 0 || fs.existsSync(variantCssPath))) {
      const appCss = fs.readFileSync(appCssPath, 'utf-8');
      const variantImports = appCss.match(/@import\s+['"]\.\/variant\.css['"](?:\s+layer\(\s*components\s*\))?\s*;?/g) || [];
      if (variantImports.length !== 1) {
        violations.push({
          file: 'src/styles/app.css',
          line: 1,
          detail: 'Expected exactly one @import "./variant.css" layer(components); found ' + variantImports.length
        });
      }
    }
    if (manifestStyles.length > 0 && !fs.existsSync(variantCssPath)) {
      violations.push({
        file: 'src/styles/variant.css',
        line: 1,
        detail: 'Manifest declares carried styles but src/styles/variant.css is missing'
      });
    }

    const mountedVariantSrcs = scriptSrcs
      .map(entry => entry.src.match(/scripts\/variant\/(.+)$/))
      .filter(Boolean)
      .map(match => match[1]);
    for (const file of variantScriptFiles) {
      if (!mountedVariantSrcs.includes(file)) {
        violations.push({
          file: 'src/scripts/variant/' + file,
          line: 1,
          detail: 'Variant script exists but is not mounted by a <script> tag in BaseLayout.astro'
        });
      }
    }

    if (manifestScripts.length > 0) {
      const expectedSrcs = [];
      for (const script of manifestScripts) {
        for (const dep of (manifest.dependencies || []).filter(d => (d.before || []).includes(script.file))) {
          expectedSrcs.push(dep.url);
        }
        expectedSrcs.push(script.file.replace(/^scripts\//, 'scripts/variant/'));
      }
      const actualSrcs = scriptSrcs
        .map(entry => normalizeSrc(entry.src))
        .filter(src => expectedSrcs.includes(src) || src.startsWith('scripts/variant/'));
      if (JSON.stringify(actualSrcs) !== JSON.stringify(expectedSrcs)) {
        violations.push({
          file: 'src/layouts/BaseLayout.astro',
          line: 1,
          detail: 'Variant scripts load out of manifest order; expected [' + expectedSrcs.join(', ') + '] but found [' + actualSrcs.join(', ') + ']'
        });
      }
      for (const script of manifestScripts) {
        const mountedPath = script.file.replace(/^scripts\//, 'scripts/variant/');
        const tag = scriptSrcs.find(entry => normalizeSrc(entry.src) === mountedPath);
        if (tag && script.kind === 'module' && !/\btype=["']module["']/.test(tag.tag)) {
          violations.push({
            file: 'src/layouts/BaseLayout.astro',
            line: 1,
            detail: 'Variant script ' + script.file + ' is kind "module" but its <script> tag lacks type="module"'
          });
        }
      }
    }
  }

  const componentObserverCalls = walkFiles(componentsDir, '.astro')
    .map(file => ({ file, content: fs.readFileSync(file, 'utf-8') }))
    .filter(item => /\bnew\s+IntersectionObserver\s*\(/.test(item.content) || /\bIntersectionObserver\s*\(/.test(item.content))
    .map(item => ({
      file: path.relative(projectPath, item.file),
      line: item.content.slice(0, item.content.search(/\b(?:new\s+)?IntersectionObserver\s*\(/)).split(/\r?\n/).length,
      detail: 'Component-tier IntersectionObserver duplicates the layout-level motion observer'
    }));

  violations.push(...componentObserverCalls);

  return {
    ok: violations.length === 0,
    files: violations,
    message: violations.length > 0
      ? `Found ${violations.length} motion mount contract violation(s)`
      : 'Motion observer mounted once with global CSS, reduced-motion CSS, and MPA lifecycle teardown'
  };
}

module.exports = { checkMotionMount };

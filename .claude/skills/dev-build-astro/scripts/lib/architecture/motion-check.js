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

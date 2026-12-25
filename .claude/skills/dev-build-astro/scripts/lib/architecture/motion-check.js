const fs = require('fs');
const path = require('path');
const { parse } = require('node-html-parser');
const { splitFrontmatter } = require('./scan-helpers.js');
const { walkFilesCached: walkFiles } = require('../walk-files.js');
const { componentMapCandidateDirs } = require('../component-map.js');

// Check 23: Motion mount contract (BLOCKING)
function checkMotionMount(projectPath, componentLibraryPath) {
  const violations = [];
  const baseLayoutPath = path.join(projectPath, 'src', 'layouts', 'BaseLayout.astro');
  const appCssPath = path.join(projectPath, 'src', 'styles', 'app.css');
  const motionCssPath = path.join(projectPath, 'src', 'styles', 'motion.css');
  const componentsDir = path.join(projectPath, 'src', 'components');

  const layoutContent = fs.existsSync(baseLayoutPath) ? fs.readFileSync(baseLayoutPath, 'utf-8') : null;
  if (layoutContent === null) {
    violations.push({
      file: 'src/layouts/BaseLayout.astro',
      line: 1,
      detail: 'Missing BaseLayout.astro for layout-level motion observer mount'
    });
  } else {
    if (/import\s*\{[^}]*\b(ViewTransitions|ClientRouter)\b[^}]*\}\s*from\s*['"]astro:transitions['"]/m.test(layoutContent) || /<(ViewTransitions|ClientRouter)[\s>/]/m.test(layoutContent)) {
      violations.push({
        file: 'src/layouts/BaseLayout.astro',
        line: 1,
        detail: 'Router-based View Transitions must not be used in MPA layouts'
      });
    }
    const documentBoundEvents = [...layoutContent.matchAll(/document\.addEventListener\(\s*['"](pageshow|pagehide)['"]/g)]
      .map(match => match[1]);
    if (documentBoundEvents.length > 0) {
      violations.push({
        file: 'src/layouts/BaseLayout.astro',
        line: 1,
        detail: "Bind pageshow/pagehide listeners on 'window', not 'document' (" + [...new Set(documentBoundEvents)].join(', ') + '); rewrite kit-shaped lines with migrate-to-baseline.js'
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
  const variantScriptsDir = path.join(projectPath, 'public', 'scripts', 'variant');
  const [libraryDir] = componentMapCandidateDirs(componentLibraryPath);
  const manifestPath = libraryDir
    ? path.join(libraryDir, '_variant-code', 'manifest.json')
    : null;
  const manifest = manifestPath && fs.existsSync(manifestPath)
    ? JSON.parse(fs.readFileSync(manifestPath, 'utf-8'))
    : null;
  const manifestStyles = manifest ? (manifest.styles || []) : [];
  const manifestScripts = manifest ? (manifest.scripts || []).slice().sort((a, b) => a.order - b.order) : [];
  const variantScriptFiles = walkFiles(variantScriptsDir).map(file => path.relative(variantScriptsDir, file));

  if (layoutContent !== null) {
    const { body } = splitFrontmatter(layoutContent);
    const scriptSrcs = parse(body.replace(/\{\/\*[\s\S]*?\*\/\}/g, '')).querySelectorAll('script[src]')
      .map(tag => ({
        src: tag.getAttribute('src'),
        inline: tag.hasAttribute('is:inline'),
        kind: tag.getAttribute('type')?.toLowerCase() === 'module' ? 'module' : 'classic',
        timed: ['defer', 'async'].filter(attr => tag.hasAttribute(attr))
      }));
    const toMountedSrc = file => '/scripts/variant/' + file.replace(/^scripts\//, '');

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

    const variantTags = scriptSrcs.filter(entry => /^(?:\/|(?:\.\.?\/)*)scripts\/variant\//.test(entry.src));
    const actualSrcs = variantTags.map(tag => tag.src);
    const publicSrcs = variantScriptFiles.map(file => '/scripts/variant/' + file);
    for (const src of publicSrcs) {
      if (!actualSrcs.includes(src)) {
        violations.push({
          file: 'public' + src,
          line: 1,
          detail: 'Variant script exists but is not mounted by a <script> tag in BaseLayout.astro'
        });
      }
    }

    const checkTag = (tag, kind) => {
      const report = detail => violations.push({ file: 'src/layouts/BaseLayout.astro', line: 1, detail });
      if (!tag.inline) report('Variant script ' + tag.src + ' is mounted without is:inline');
      if (tag.kind !== kind) {
        report('Variant script ' + tag.src + ' must be ' + kind + ' but is mounted as ' + tag.kind);
      }
      if (kind === 'classic' && tag.timed.length > 0) {
        report('Classic variant script ' + tag.src + ' must not carry ' + tag.timed.join('/'));
      }
    };

    if (manifestScripts.length > 0) {
      const expectedSrcs = manifestScripts.map(script => toMountedSrc(script.file));
      const sources = scriptSrcs.map(entry => entry.src);
      if (JSON.stringify(actualSrcs) !== JSON.stringify(expectedSrcs)) {
        violations.push({
          file: 'src/layouts/BaseLayout.astro',
          line: 1,
          detail: 'Variant scripts load out of manifest order; expected [' + expectedSrcs.join(', ') + '] but found [' + actualSrcs.join(', ') + ']'
        });
      }
      for (const script of manifestScripts) {
        const mountedPath = toMountedSrc(script.file);
        const tag = variantTags.find(entry => entry.src === mountedPath);
        if (tag) checkTag(tag, script.kind);
      }
      for (const dep of (manifest.dependencies || [])) {
        const consumers = manifestScripts.filter(script => dep.before.includes(script.file));
        if (!consumers.length) continue;
        const index = sources.indexOf(dep.url);
        if (index < 0 || index !== sources.lastIndexOf(dep.url) ||
            consumers.some(script => index >= sources.indexOf(toMountedSrc(script.file)))) {
          violations.push({
            file: 'src/layouts/BaseLayout.astro',
            line: 1,
            detail: 'Variant dependency ' + dep.url + ' must load once before ' + dep.before.join(', ')
          });
          continue;
        }
        checkTag(scriptSrcs[index], 'classic');
      }
    }
    for (const entry of variantTags) {
      if (!publicSrcs.includes(entry.src)) {
        violations.push({
          file: 'src/layouts/BaseLayout.astro',
          line: 1,
          detail: 'Mounted variant script ' + entry.src + ' must point to a file at /scripts/variant/<file> under public/'
        });
      }
      if (!manifestScripts.length) checkTag(entry, entry.kind);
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

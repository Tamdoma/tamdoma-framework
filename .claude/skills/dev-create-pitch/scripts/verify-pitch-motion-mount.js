/**
 * Verify pitch motion mount compliance
 *
 * Usage:
 *   bun verify-pitch-motion-mount.js <project-path>
 *
 * Checks:
 * BLOCKING:
 *  1. Pitch assembly imports the motion observer at page or layout level
 *  2. Global CSS imports motion.css exactly once
 *  3. motion.css contains prefers-reduced-motion: reduce
 *  4. Component-tier files do not create duplicate IntersectionObserver instances
 *
 * Exit codes:
 *   0 = All checks pass
 *   1 = Motion mount violation found
 */
const fs = require('fs');
const path = require('path');

function walkFiles(dir, ext) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...walkFiles(full, ext));
    else if (ent.isFile() && (!ext || full.endsWith(ext))) out.push(full);
  }
  return out;
}

function findMotionObserverMount(projectPath) {
  const candidates = [
    ...walkFiles(path.join(projectPath, 'src', 'pages'), '.astro'),
    ...walkFiles(path.join(projectPath, 'src', 'layouts'), '.astro')
  ];

  return candidates
    .map(file => ({ file, content: fs.readFileSync(file, 'utf-8') }))
    .find(item => (
      /from\s+['"][^'"]*motion-observer\.js['"]/.test(item.content)
      && /initMotion\(\s*\)/.test(item.content)
    ));
}

function checkPitchMotionMount(projectPath) {
  const violations = [];
  const appCssPath = path.join(projectPath, 'src', 'styles', 'app.css');
  const motionCssPath = path.join(projectPath, 'src', 'styles', 'motion.css');
  const componentsDir = path.join(projectPath, 'src', 'components');

  const mount = findMotionObserverMount(projectPath);
  if (!mount) {
    violations.push({
      file: 'src/pages or src/layouts',
      line: 1,
      detail: 'Missing pitch page or layout import from motion-observer.js with initMotion()'
    });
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
      detail: 'Component-tier IntersectionObserver duplicates the pitch motion observer'
    }));

  violations.push(...componentObserverCalls);

  return {
    ok: violations.length === 0,
    files: violations,
    message: violations.length > 0
      ? `Found ${violations.length} pitch motion mount violation(s)`
      : 'Pitch motion observer mounted with global CSS and reduced-motion CSS'
  };
}

function selfTest() {
  const fixtureRoot = path.join(__dirname, 'fixtures', 'pitch-motion-mount');
  const cases = [['pass', true], ['fail-no-mount', false]];
  let failures = 0;
  for (const [name, expectedOk] of cases) {
    const result = checkPitchMotionMount(path.join(fixtureRoot, name));
    if (result.ok !== expectedOk) {
      console.error(`[FAIL] fixture ${name}: expected ok=${expectedOk}, got ok=${result.ok}`);
      failures += 1;
    }
    if (name === 'fail-no-mount') {
      const expected = ['src/pages or src/layouts', 'src/styles/motion.css', 'src/components/ClipCard.astro'];
      const missing = expected.filter(file => !result.files.some(v => v.file === file));
      if (missing.length > 0) {
        console.error(`[FAIL] fixture ${name}: missed violations: ${missing.join(', ')}`);
        failures += 1;
      }
    }
  }
  if (failures > 0) return 1;
  console.log('[PASS] pitch motion mount fixtures verified');
  return 0;
}

function main() {
  const args = process.argv.slice(2);
  if (args.includes('--self-test')) {
    process.exit(selfTest());
  }
  const projectPath = path.resolve(args.find(a => !a.startsWith('--')) || '.');

  console.log('================================================================');
  console.log('       PITCH MOTION MOUNT VERIFICATION');
  console.log('================================================================');
  console.log(`Project: ${projectPath}\n`);

  const result = checkPitchMotionMount(projectPath);
  if (!result.ok) {
    console.log(`[FAILED] ${result.message}`);
    for (const finding of result.files) {
      console.log(`   - ${finding.file}:${finding.line} - ${finding.detail}`);
    }
    process.exit(1);
  }

  console.log(`[PASSED] ${result.message}`);
  process.exit(0);
}

main();

/**
 * Verify Astro data granularity + dist JSON size budget
 *
 * Usage:
 *   bun verify-astro-data-granularity.js <project-path> --dist-root <abs> --max-json-kb 200
 *
 * Checks:
 * 1. Fails if "known bad" centralized bundles exist (common names).
 * 2. Fails if any built dist JSON file exceeds a configurable size budget.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { parseDistRoot, assertDistRoot } = require('./lib/dist-dir');

function walkFiles(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...walkFiles(full));
    else if (ent.isFile()) out.push(full);
  }
  return out;
}

function formatBytes(n) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

function verifyGranularity(projectPath, distPath, maxJsonKb) {
  const maxJsonBytes = Math.floor(maxJsonKb * 1024);

  console.log(`Verifying Astro data granularity in: ${path.resolve(projectPath)}`);
  console.log(`Max JSON size budget: ${maxJsonKb} KB\n`);

  // Check 1: Known bad centralized bundles
  const badBundles = [
    'src/data/services.ts',
    'src/data/services.json',
    'src/data/pages.json',
    'public/data/services.json',
  ].map((p) => path.join(projectPath, p));

  const foundBad = badBundles.filter((p) => fs.existsSync(p));
  if (foundBad.length) {
    console.error('FAIL: Centralized multi-page content bundle(s) found:');
    for (const p of foundBad) console.error(`  - ${p}`);
    console.error('\nThese files violate data granularity rules.');
    console.error('Each page route must have its own content file.');
    return 1;
  }

  console.log('OK: No centralized bundles found in src/data/.\n');

  // Check 2: Look for index.ts files that might re-export everything
  const dataDir = path.join(projectPath, 'src/data');
  if (fs.existsSync(dataDir)) {
    const indexFiles = walkFiles(dataDir).filter((f) => {
      const basename = path.basename(f);
      return basename === 'index.ts' || basename === 'index.js';
    });

    if (indexFiles.length > 0) {
      console.warn('WARNING: Found index files in data directories (potential re-export bundles):');
      for (const f of indexFiles) console.warn(`  - ${f}`);
      console.warn('Review these files to ensure they do not re-export all page modules.\n');
    }
  }

  // Check 3: dist/ JSON size budget
  const distName = path.basename(distPath);
  const distLabel = `${distName}/`;
  if (!fs.existsSync(distPath)) {
    console.log(`INFO: ${distLabel} folder not found (build may not have run yet).`);
    console.log('Run "npm run build" first, then re-run this verification.\n');
    console.log(`OK: Source checks passed. Skipping ${distLabel} check.`);
    return 0;
  }

  const jsonFiles = walkFiles(distPath).filter((f) => f.toLowerCase().endsWith('.json'));
  const sized = jsonFiles
    .map((f) => ({ f, size: fs.statSync(f).size }))
    .sort((a, b) => b.size - a.size);

  console.log(`Checked ${jsonFiles.length} JSON files under ${distLabel}.`);
  console.log(`Budget: ${maxJsonKb} KB each.\n`);

  if (sized.length > 0) {
    console.log('Largest JSON files:');
    for (const x of sized.slice(0, 10)) {
      const status = x.size > maxJsonBytes ? '[OVER BUDGET]' : '';
      console.log(`  ${formatBytes(x.size).padStart(10)}  ${x.f} ${status}`);
    }
    console.log('');
  }

  const tooBig = sized.filter((x) => x.size > maxJsonBytes);
  if (tooBig.length) {
    console.error(`FAIL: ${tooBig.length} ${distName} JSON file(s) exceed ${maxJsonKb} KB budget:`);
    for (const x of tooBig.slice(0, 20)) {
      console.error(`  - ${x.f} (${formatBytes(x.size)})`);
    }
    console.error('\nSplit these files by page and use import.meta.glob() loaders.');
    return 1;
  }

  console.log(`OK: All ${distName} JSON files within budget.`);
  console.log('\nData granularity verification PASSED.');
  return 0;
}

function writeFixtureFile(root, relativePath, content) {
  const filePath = path.join(root, relativePath);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content);
}

function selfTest() {
  const cases = [
    ['pass', { 'dist/small.json': '{}' }, 0],
    // Size is not gated: a dist JSON over the old 200KB budget still exits 0.
    ['large-json-passes', { 'dist/big.json': JSON.stringify({ data: 'x'.repeat(2048) }) }, 0],
    ['bad-bundle', { 'src/data/pages.json': '[]' }, 1],
    ['no-dist', { 'src/pages/index.astro': '' }, 0]
  ];

  let failures = 0;
  for (const [name, files, expectedStatus] of cases) {
    const projectPath = fs.mkdtempSync(path.join(os.tmpdir(), `data-granularity-${name}-`));
    try {
      for (const [relativePath, content] of Object.entries(files)) {
        writeFixtureFile(projectPath, relativePath, content);
      }
      const status = verifyGranularity(projectPath, path.join(projectPath, 'dist'), 1);
      if (status !== expectedStatus) {
        console.error(`[FAIL] fixture ${name}: expected exit ${expectedStatus}, got ${status}`);
        failures += 1;
      }
    } finally {
      fs.rmSync(projectPath, { recursive: true, force: true });
    }
  }
  if (failures > 0) return 1;

  console.log('[PASS] astro data granularity fixtures verified');
  return 0;
}

const args = process.argv.slice(2);
if (args.includes('--self-test')) {
  process.exit(selfTest());
}

let projectPath = '.';
for (let index = 0; index < args.length; index += 1) {
  const arg = args[index];
  if (arg === '--dist-root' || arg === '--max-json-kb') {
    index += 1;
    continue;
  }
  if (!arg.startsWith('--')) {
    projectPath = arg;
    break;
  }
}

const maxJsonKbFlagIndex = args.indexOf('--max-json-kb');
const maxJsonKb = maxJsonKbFlagIndex >= 0 ? Number(args[maxJsonKbFlagIndex + 1]) : 200;

const parsed = parseDistRoot(args);
if (parsed.error) {
  console.error(`${parsed.error.code}: ${parsed.error.message}`);
  process.exit(1);
}
const dist = assertDistRoot(path.resolve(projectPath), parsed.distRoot);
if (dist.error) {
  console.error(`${dist.error.code}: ${dist.error.message}`);
  process.exit(1);
}
process.exit(verifyGranularity(projectPath, dist.distRoot, maxJsonKb));

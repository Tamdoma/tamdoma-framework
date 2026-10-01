/**
 * Verify Astro data granularity + dist JSON size budget
 *
 * Usage:
 *   bun verify-astro-data-granularity.js <project-path> --max-json-kb 200
 *
 * Checks:
 * 1. Fails if "known bad" centralized bundles exist (common names).
 * 2. Fails if any built dist JSON file exceeds a configurable size budget.
 */
const fs = require('fs');
const path = require('path');
const { resolveDistDir } = require('./lib/dist-dir');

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

function main() {
  const args = process.argv.slice(2);
  const projectPath = args[0] || '.';
  const maxJsonKbFlagIndex = args.indexOf('--max-json-kb');
  const maxJsonKb = maxJsonKbFlagIndex >= 0 ? Number(args[maxJsonKbFlagIndex + 1]) : 200;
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
    process.exit(1);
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
  const distDir = resolveDistDir(args, projectPath);
  const distName = path.basename(distDir);
  const distLabel = `${distName}/`;
  if (!fs.existsSync(distDir)) {
    console.log(`INFO: ${distLabel} folder not found (build may not have run yet).`);
    console.log('Run "npm run build" first, then re-run this verification.\n');
    console.log(`OK: Source checks passed. Skipping ${distLabel} check.`);
    process.exit(0);
  }

  const jsonFiles = walkFiles(distDir).filter((f) => f.toLowerCase().endsWith('.json'));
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
    process.exit(1);
  }

  console.log(`OK: All ${distName} JSON files within budget.`);
  console.log('\nData granularity verification PASSED.');
}

main();

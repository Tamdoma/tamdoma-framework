/**
 * Verify metadata boundary — no writer metadata in data files
 *
 * Usage:
 *   bun verify-metadata-boundary.js <project-path>
 *
 * Checks:
 * 1. Scans all .ts and .json files under src/data/ for forbidden metadata patterns.
 * 2. Reports contaminated files with line numbers.
 * 3. Exit 1 if any contamination found (CI gate).
 */
const fs = require('fs');
const path = require('path');

// Canonical heading patterns — see /.claude/skills/_shared/subroutines/conventions/deliverable-metadata-boundary.md
const constantsPath = path.join(__dirname, '..', '..', '_shared', 'constants', 'metadata-boundary.json');
const { fallback_headings } = JSON.parse(fs.readFileSync(constantsPath, 'utf-8'));
const FORBIDDEN_PATTERNS = fallback_headings.map(h => new RegExp(h, 'i'));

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

function main() {
  const args = process.argv.slice(2);
  const projectPath = args[0] || '.';
  const dataDir = path.join(projectPath, 'src/data');

  console.log(`Verifying metadata boundary in: ${path.resolve(dataDir)}\n`);

  if (!fs.existsSync(dataDir)) {
    console.log('INFO: src/data/ not found. Nothing to check.');
    process.exit(0);
  }

  const dataFiles = walkFiles(dataDir).filter((f) => {
    const ext = path.extname(f).toLowerCase();
    return ext === '.ts' || ext === '.json';
  });

  if (dataFiles.length === 0) {
    console.log('INFO: No .ts or .json files found under src/data/.');
    process.exit(0);
  }

  console.log(`Scanning ${dataFiles.length} data file(s) for writer metadata contamination...\n`);

  const violations = [];

  for (const filePath of dataFiles) {
    const content = fs.readFileSync(filePath, 'utf-8');
    const lines = content.split('\n');

    for (let i = 0; i < lines.length; i++) {
      for (const pattern of FORBIDDEN_PATTERNS) {
        if (pattern.test(lines[i])) {
          violations.push({
            file: filePath,
            line: i + 1,
            match: lines[i].trim().slice(0, 80),
            pattern: pattern.source,
          });
        }
      }
    }
  }

  if (violations.length === 0) {
    console.log('OK: No writer metadata found in data files.');
    console.log('\nMetadata boundary verification PASSED.');
    process.exit(0);
  }

  console.error(`FAIL: Found ${violations.length} metadata contamination(s):\n`);
  for (const v of violations) {
    console.error(`  ${v.file}:${v.line}`);
    console.error(`    Pattern: ${v.pattern}`);
    console.error(`    Content: ${v.match}`);
    console.error('');
  }

  console.error('Writer metadata (SEO Principles, Handoff Notes, Writing Notes) must NOT');
  console.error('appear in data files. Content should be truncated at <!-- METADATA --> delimiter');
  console.error('before generating data files.');
  process.exit(1);
}

main();

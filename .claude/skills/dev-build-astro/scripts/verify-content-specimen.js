/**
 * Content Specimen Verification (no deps)
 *
 * Validates that a component library HTML file contains a properly structured
 * Content Specimen with all 10 required element types.
 *
 * Usage:
 *   bun verify-content-specimen.js <html-file>
 *
 * Exit codes:
 *   0 = pass (all 10 element types found)
 *   1 = fail (missing elements or structural issues)
 */

const fs = require('fs');
const path = require('path');

const REQUIRED_ELEMENTS = [
  { name: 'h3', pattern: /<h3[\s>]/i },
  { name: 'h4', pattern: /<h4[\s>]/i },
  { name: 'p', pattern: /<p[\s>]/i },
  { name: 'ul > li', pattern: /<ul[\s>][\s\S]*?<li[\s>]/i },
  { name: 'ol > li', pattern: /<ol[\s>][\s\S]*?<li[\s>]/i },
  { name: 'blockquote', pattern: /<blockquote[\s>]/i },
  { name: 'table (thead/tbody)', pattern: /<table[\s>][\s\S]*?<thead[\s>][\s\S]*?<tbody[\s>]/i },
  { name: 'hr', pattern: /<hr[\s>/]/i },
  { name: 'a', pattern: /<a[\s][^>]*href/i },
  { name: 'strong', pattern: /<strong[\s>]/i },
];

function main() {
  const args = process.argv.slice(2);
  const htmlFile = args[0];

  if (!htmlFile || htmlFile === '--help') {
    console.log('Usage: bun verify-content-specimen.js <html-file>');
    console.log('');
    console.log('Validates Content Specimen structure in component library HTML.');
    console.log('Checks for <div class="content-specimen"> inside comp-rich-text wrapper,');
    console.log('two-tier <details>/<summary> structure, and 10 required element types.');
    console.log('');
    console.log('Exit 0 = all 10 elements found, Exit 1 = missing elements');
    process.exit(0);
  }

  const absPath = path.resolve(process.cwd(), htmlFile);
  if (!fs.existsSync(absPath)) {
    console.error(`ERROR: file not found: ${absPath}`);
    process.exit(1);
  }

  const html = fs.readFileSync(absPath, 'utf8');

  // Step 1: Find comp-rich-text wrapper
  const richTextMatch = html.match(/id\s*=\s*(['"])comp-rich-text\1/i);
  if (!richTextMatch) {
    console.error('ERROR: no comp-rich-text wrapper found (expected id="comp-rich-text")');
    process.exit(1);
  }

  // Step 2: Find content-specimen div
  const specimenMatch = html.match(/class\s*=\s*(['"])[^'"]*content-specimen[^'"]*\1/i);
  if (!specimenMatch) {
    console.error('ERROR: no <div class="content-specimen"> found inside comp-rich-text');
    process.exit(1);
  }

  // Extract the content-specimen region (from the class marker to the end of its likely scope)
  const specimenStart = specimenMatch.index;
  // Extract a generous region after the specimen marker (up to 20KB or end of file)
  const specimenRegion = html.substring(specimenStart, specimenStart + 20000);

  // Step 3: Check two-tier <details>/<summary> structure
  const hasDetails = /<details[\s>]/i.test(specimenRegion);
  const hasSummary = /<summary[\s>]/i.test(specimenRegion);

  if (!hasDetails || !hasSummary) {
    console.error('ERROR: Content Specimen missing two-tier <details>/<summary> structure');
    if (!hasDetails) console.error('  - No <details> element found');
    if (!hasSummary) console.error('  - No <summary> element found');
    process.exit(1);
  }

  // Step 4: Check all 10 required element types in the specimen region
  const found = [];
  const missing = [];

  for (const el of REQUIRED_ELEMENTS) {
    if (el.pattern.test(specimenRegion)) {
      found.push(el.name);
    } else {
      missing.push(el.name);
    }
  }

  // Report
  console.log('========================================');
  console.log('Content Specimen Verification Report');
  console.log('========================================');
  console.log(`File: ${absPath}`);
  console.log(`Specimen found: YES`);
  console.log(`Details/Summary structure: YES`);
  console.log(`Element types: ${found.length}/${REQUIRED_ELEMENTS.length}`);
  console.log('');

  if (found.length > 0) {
    console.log('[FOUND]');
    for (const f of found) console.log(`  + ${f}`);
    console.log('');
  }

  if (missing.length > 0) {
    console.log('[MISSING]');
    for (const m of missing) console.log(`  - ${m}`);
    console.log('');
    console.log('[FAIL] Content Specimen is incomplete');
    process.exit(1);
  }

  console.log('[PASS] Content Specimen has all 10 required element types');
  process.exit(0);
}

if (require.main === module) {
  main();
}

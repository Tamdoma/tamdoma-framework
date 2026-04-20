/**
 * CLAUSE SPLITTING UNIT TESTS
 *
 * Tests for splitIntentClauses(), generateQueryVariants() compound behavior,
 * deduplication, and variant cap.
 *
 * Run with: bun .claude/hooks/tests/test-clause-splitting.ts
 */

const { splitIntentClauses, generateQueryVariants } = require('../infrastructure/skill-registry');

interface TestResult {
  test: string;
  status: 'PASS' | 'FAIL';
  info: string;
}

const results: TestResult[] = [];

function assert(test: string, condition: boolean, info: string): void {
  results.push({ test, status: condition ? 'PASS' : 'FAIL', info });
}

// ============================================================
// splitIntentClauses tests
// ============================================================

// Single clause — returns just [original]
{
  const clauses = splitIntentClauses('create a new skill for email writing');
  assert(
    'single_clause_passthrough',
    clauses.length === 1 && clauses[0] === 'create a new skill for email writing',
    `Expected 1 clause, got ${clauses.length}: ${JSON.stringify(clauses)}`
  );
}

// Sentence boundary split (period + space)
{
  const clauses = splitIntentClauses('Check the framework update. Create a new admin skill for that.');
  assert(
    'sentence_boundary_split',
    clauses.length >= 2,
    `Expected >=2 clauses, got ${clauses.length}: ${JSON.stringify(clauses)}`
  );
  // First clause is always the original full prompt
  assert(
    'sentence_split_original_preserved',
    clauses[0].includes('Check the framework update'),
    `First clause should be original: ${clauses[0]}`
  );
}

// "In fact" split
{
  const clauses = splitIntentClauses('Review the code quality. In fact, we need to create a skill for testing.');
  assert(
    'in_fact_split',
    clauses.length >= 2,
    `Expected >=2 clauses from "in fact", got ${clauses.length}: ${JSON.stringify(clauses)}`
  );
}

// "and then" split
{
  const clauses = splitIntentClauses('check the workflow setup and then create a new admin skill');
  assert(
    'and_then_split',
    clauses.length >= 2,
    `Expected >=2 clauses from "and then", got ${clauses.length}: ${JSON.stringify(clauses)}`
  );
}

// Verb-less clause filtered out
{
  const clauses = splitIntentClauses('Build the Astro site. The quick brown fox.');
  // "The quick brown fox" has no known verb, should be filtered
  assert(
    'verbless_clause_filtered',
    clauses.length === 1, // only original
    `Expected 1 clause (verbless filtered), got ${clauses.length}: ${JSON.stringify(clauses)}`
  );
}

// Short clause filtered out (< 3 words)
{
  const clauses = splitIntentClauses('Build the Astro site. Fix it.');
  // "Fix it" has only 2 words, should be filtered
  assert(
    'short_clause_filtered',
    clauses.length === 1,
    `Expected 1 clause (short filtered), got ${clauses.length}: ${JSON.stringify(clauses)}`
  );
}

// "then build" — verb must be preserved in secondary clause (not consumed by split)
{
  const clauses = splitIntentClauses('audit the skill definitions then build a mockup for the homepage');
  assert(
    'then_verb_preserved',
    clauses.length >= 2,
    `Expected >=2 clauses from "then build", got ${clauses.length}: ${JSON.stringify(clauses)}`
  );
  if (clauses.length >= 2) {
    const secondary = clauses[1].toLowerCase();
    assert(
      'then_verb_in_clause',
      secondary.includes('build'),
      `Secondary clause should contain "build": "${clauses[1]}"`
    );
  }
}

// "and also" split
{
  const clauses = splitIntentClauses('write blog post content and also create a wireframe for the landing page');
  assert(
    'and_also_split',
    clauses.length >= 2,
    `Expected >=2 clauses from "and also", got ${clauses.length}: ${JSON.stringify(clauses)}`
  );
  if (clauses.length >= 2) {
    const secondary = clauses[1].toLowerCase();
    assert(
      'and_also_verb_preserved',
      secondary.includes('create'),
      `Secondary clause should contain "create": "${clauses[1]}"`
    );
  }
}

// Semicolon split
{
  const clauses = splitIntentClauses('review the hooks; then create a skill for deployment automation');
  assert(
    'semicolon_split',
    clauses.length >= 2,
    `Expected >=2 clauses from semicolon, got ${clauses.length}: ${JSON.stringify(clauses)}`
  );
}

// ============================================================
// generateQueryVariants tests (compound behavior)
// ============================================================

// Single-clause prompt: should produce 5-7 variants (baseline behavior)
{
  const variants = generateQueryVariants('create a new skill for email writing');
  assert(
    'single_clause_variant_count',
    variants.length >= 5 && variants.length <= 7,
    `Expected 5-7 variants for single clause, got ${variants.length}`
  );
}

// Compound prompt: should produce 8-11 variants
{
  const variants = generateQueryVariants(
    'check the framework update. In fact, we need to create an admin-skill for that.'
  );
  assert(
    'compound_variant_count',
    variants.length >= 8 && variants.length <= 11,
    `Expected 8-11 variants for compound, got ${variants.length}: ${JSON.stringify(variants)}`
  );
}

// No duplicate variants (case-insensitive)
{
  const variants = generateQueryVariants(
    'build the homepage layout in Astro and then write service page content'
  );
  const lower = variants.map((v: string) => v.toLowerCase().trim());
  const unique = new Set(lower);
  assert(
    'no_duplicate_variants',
    unique.size === lower.length,
    `Found ${lower.length - unique.size} duplicates in ${lower.length} variants`
  );
}

// Cap at 11 total
{
  // Very long compound prompt with many clauses
  const variants = generateQueryVariants(
    'check the system health. Review all skill definitions. Create a new admin skill. Build an Astro component. Write content for the homepage. Design a color palette.'
  );
  assert(
    'variant_cap_at_11',
    variants.length <= 11,
    `Expected <=11 variants, got ${variants.length}`
  );
}

// ============================================================
// Report
// ============================================================

console.log('=== CLAUSE SPLITTING UNIT TESTS ===\n');

let passed = 0;
let failed = 0;

for (const r of results) {
  const icon = r.status === 'PASS' ? '\x1b[32m✓\x1b[0m' : '\x1b[31m✗\x1b[0m';
  console.log(`  ${icon} ${r.test}: ${r.info}`);
  if (r.status === 'PASS') passed++;
  else failed++;
}

console.log(`\nResults: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);

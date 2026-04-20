#!/usr/bin/env bun
/**
 * Paragraph Rhythm Validator Tests
 *
 * Regression tests for the paragraph rhythm validation hook.
 * Tests the 45/3/1 rule: max 45 words, max 3 sentences, max 1 long sentence.
 */

import {
  validateParagraphRhythm,
  extractParagraphs,
  extractSentences,
  countWords,
  checkLongSentenceStacking,
  shouldValidate,
  THRESHOLDS
} from '../validation/validate-paragraph-rhythm';

// Test results
let passed = 0;
let failed = 0;
const results: Array<{ name: string; status: string; error?: string }> = [];

function test(name: string, fn: () => void): void {
  try {
    fn();
    passed++;
    results.push({ name, status: 'PASS' });
    console.log(`  ✓ ${name}`);
  } catch (e) {
    failed++;
    results.push({ name, status: 'FAIL', error: (e as Error).message });
    console.log(`  ✗ ${name}`);
    console.log(`    Error: ${(e as Error).message}`);
  }
}

function assertEqual(actual: any, expected: any, msg: string): void {
  if (actual !== expected) {
    throw new Error(`${msg}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

function assertTrue(actual: any, msg: string): void {
  if (!actual) {
    throw new Error(`${msg}: expected truthy value`);
  }
}

// Content path prefix that triggers validation
const CONTENT_PATH = '/.spec/writing/deliverables/pages/test/service-page.md';

// Helper to wrap content with minimal frontmatter
function wrapContent(paragraphText: string): string {
  return `---\nstatus: draft\n---\n\n## Test Section\n\n${paragraphText}\n`;
}

// Helper to generate a paragraph with N words
function generateWords(n: number): string {
  const words = ['the', 'quick', 'brown', 'fox', 'jumps', 'over', 'lazy', 'dog', 'near', 'big', 'red', 'barn', 'on', 'cold', 'winter', 'day', 'with', 'fresh', 'clean', 'snow', 'and', 'bright', 'warm', 'sun', 'above'];
  const result: string[] = [];
  for (let i = 0; i < n; i++) {
    result.push(words[i % words.length]);
  }
  // Capitalize first word, end with period
  result[0] = result[0].charAt(0).toUpperCase() + result[0].slice(1);
  return result.join(' ') + '.';
}

// ============================================================================
// Tests
// ============================================================================

console.log('\nParagraph Rhythm Validator Tests\n');

// Test 1: 46-word paragraph → blocked (max-words)
test('46-word paragraph is blocked', () => {
  const longParagraph = generateWords(46);
  const content = wrapContent(longParagraph);
  const result = validateParagraphRhythm(CONTENT_PATH, content);
  assertEqual(result.allowed, false, '46-word paragraph should be blocked');
  assertTrue(
    result.violations && result.violations.some(v => v.type === 'max-words'),
    'Should have max-words violation'
  );
});

// Test 2: 45-word paragraph → allowed
test('45-word paragraph is allowed', () => {
  const okParagraph = generateWords(45);
  const content = wrapContent(okParagraph);
  const result = validateParagraphRhythm(CONTENT_PATH, content);
  assertEqual(result.allowed, true, '45-word paragraph should be allowed');
});

// Test 3: 4-sentence paragraph → blocked (max-sentences)
test('4-sentence paragraph is blocked', () => {
  const fourSentences = 'First sentence here. Second sentence here. Third sentence here. Fourth sentence here.';
  const content = wrapContent(fourSentences);
  const result = validateParagraphRhythm(CONTENT_PATH, content);
  assertEqual(result.allowed, false, '4-sentence paragraph should be blocked');
  assertTrue(
    result.violations && result.violations.some(v => v.type === 'max-sentences'),
    'Should have max-sentences violation'
  );
});

// Test 4: 3-sentence paragraph → allowed
test('3-sentence paragraph is allowed', () => {
  const threeSentences = 'First sentence here. Second sentence here. Third sentence here.';
  const content = wrapContent(threeSentences);
  const result = validateParagraphRhythm(CONTENT_PATH, content);
  assertEqual(result.allowed, true, '3-sentence paragraph should be allowed');
});

// Test 5: 2 long sentences → blocked (sentence-stacking)
test('2 long sentences in one paragraph is blocked', () => {
  // Two sentences each over 21 words (22 words each)
  const longSent1 = 'We specialize in providing very comprehensive regenerative medicine treatments that carefully target damaged tissue and actively promote natural healing processes throughout the body.';
  const longSent2 = 'Our most advanced protocols leverage cutting edge stem cell therapy to effectively differentiate into multiple tissue types and fully rebuild damaged cellular structures.';
  const content = wrapContent(`${longSent1} ${longSent2}`);
  const result = validateParagraphRhythm(CONTENT_PATH, content);
  assertEqual(result.allowed, false, '2 long sentences should be blocked');
  assertTrue(
    result.violations && result.violations.some(v => v.type === 'sentence-stacking'),
    'Should have sentence-stacking violation'
  );
});

// Test 6: 1 long + 2 short (≤45 words) → allowed
test('1 long sentence plus 2 short sentences under 45 words is allowed', () => {
  // 1 long sentence (22 words) + 2 short sentences (~8 words each) = ~38 words total
  const paragraph = 'We specialize in comprehensive regenerative medicine treatments that target damaged tissue and promote natural healing processes throughout your body. Results are visible fast. Recovery takes minimal time.';
  const wc = countWords(paragraph);
  // Verify our test paragraph is actually under 45 words
  if (wc > 45) throw new Error(`Test setup: paragraph has ${wc} words, expected ≤45`);
  const content = wrapContent(paragraph);
  const result = validateParagraphRhythm(CONTENT_PATH, content);
  assertEqual(result.allowed, true, '1 long + 2 short under 45 words should be allowed');
});

// Test 7: Non-content file path → skipped (allowed)
test('Non-content file path is skipped', () => {
  const content = wrapContent(generateWords(60)); // Would fail if validated
  const result = validateParagraphRhythm('/some/random/path/file.md', content);
  assertEqual(result.allowed, true, 'Non-content path should be skipped');
  assertTrue(
    result.message.includes('skipping'),
    'Message should indicate skipping'
  );
});

// ============================================================================
// Summary
// ============================================================================

console.log(`\nResults: ${passed} passed, ${failed} failed out of ${passed + failed}`);

if (failed > 0) {
  console.log('\nFailed tests:');
  results.filter(r => r.status === 'FAIL').forEach(r => {
    console.log(`  - ${r.name}: ${r.error}`);
  });
  process.exit(1);
}

console.log('\nAll paragraph rhythm tests passed!');

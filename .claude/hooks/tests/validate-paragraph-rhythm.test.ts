import { expect, test } from 'bun:test';
import {
  validateParagraphRhythm,
  extractParagraphs,
  countWords
} from '../validation/validate-paragraph-rhythm';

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

test('46-word paragraph is blocked', () => {
  const longParagraph = generateWords(46);
  const content = wrapContent(longParagraph);
  const result = validateParagraphRhythm(CONTENT_PATH, content);
  expect(result.allowed, '46-word paragraph should be blocked').toBe(false);
  expect(
    result.violations && result.violations.some(v => v.type === 'max-words'),
    'Should have max-words violation'
  ).toBeTruthy();
});

test('45-word paragraph is allowed', () => {
  const okParagraph = generateWords(45);
  const content = wrapContent(okParagraph);
  const result = validateParagraphRhythm(CONTENT_PATH, content);
  expect(result.allowed, '45-word paragraph should be allowed').toBe(true);
});

test('4-sentence paragraph is blocked', () => {
  const fourSentences = 'First sentence here. Second sentence here. Third sentence here. Fourth sentence here.';
  const content = wrapContent(fourSentences);
  const result = validateParagraphRhythm(CONTENT_PATH, content);
  expect(result.allowed, '4-sentence paragraph should be blocked').toBe(false);
  expect(
    result.violations && result.violations.some(v => v.type === 'max-sentences'),
    'Should have max-sentences violation'
  ).toBeTruthy();
});

test('3-sentence paragraph is allowed', () => {
  const threeSentences = 'First sentence here. Second sentence here. Third sentence here.';
  const content = wrapContent(threeSentences);
  const result = validateParagraphRhythm(CONTENT_PATH, content);
  expect(result.allowed, '3-sentence paragraph should be allowed').toBe(true);
});

test('2 long sentences in one paragraph is blocked', () => {
  // Two sentences each over 21 words (22 words each)
  const longSent1 = 'We specialize in providing very comprehensive regenerative medicine treatments that carefully target damaged tissue and actively promote natural healing processes throughout the body.';
  const longSent2 = 'Our most advanced protocols leverage cutting edge stem cell therapy to effectively differentiate into multiple tissue types and fully rebuild damaged cellular structures.';
  const content = wrapContent(`${longSent1} ${longSent2}`);
  const result = validateParagraphRhythm(CONTENT_PATH, content);
  expect(result.allowed, '2 long sentences should be blocked').toBe(false);
  expect(
    result.violations && result.violations.some(v => v.type === 'sentence-stacking'),
    'Should have sentence-stacking violation'
  ).toBeTruthy();
});

test('1 long sentence plus 2 short sentences under 45 words is allowed', () => {
  // 1 long sentence (22 words) + 2 short sentences (~8 words each) = ~38 words total
  const paragraph = 'We specialize in comprehensive regenerative medicine treatments that target damaged tissue and promote natural healing processes throughout your body. Results are visible fast. Recovery takes minimal time.';
  const wc = countWords(paragraph);
  // Verify our test paragraph is actually under 45 words
  if (wc > 45) throw new Error(`Test setup: paragraph has ${wc} words, expected ≤45`);
  const content = wrapContent(paragraph);
  const result = validateParagraphRhythm(CONTENT_PATH, content);
  expect(result.allowed, '1 long + 2 short under 45 words should be allowed').toBe(true);
});

test('Non-content file path is skipped', () => {
  const content = wrapContent(generateWords(60)); // Would fail if validated
  const result = validateParagraphRhythm('/some/random/path/file.md', content);
  expect(result.allowed, 'Non-content path should be skipped').toBe(true);
  expect(result.message.includes('skipping'), 'Message should indicate skipping').toBeTruthy();
});

test('CRLF frontmatter removal preserves paragraph line reporting', () => {
  const content = '---\r\nstatus: draft\r\n---\r\n\r\n## Test Section\r\n\r\nShort paragraph.\r\n';
  const paragraphs = extractParagraphs(content);
  expect(paragraphs.length, 'one paragraph should remain').toBe(1);
  expect(paragraphs[0].lineNumber, 'paragraph line should remain stable').toBe(7);
});

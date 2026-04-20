import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  normalizeSelectOption,
  ActionFailedError,
} from '../../scripts/cdp-core.mjs';

function isActionFailedWith(messagePattern) {
  return (error) => error instanceof ActionFailedError && messagePattern.test(error.message);
}

test('normalizeSelectOption accepts value matching', () => {
  const result = normalizeSelectOption({ selector: '#x', value: 'a' });
  assert.deepEqual(result, { selector: '#x', matchBy: 'value', needle: 'a' });
});

test('normalizeSelectOption accepts label matching', () => {
  const result = normalizeSelectOption({ selector: '#x', label: 'A' });
  assert.deepEqual(result, { selector: '#x', matchBy: 'label', needle: 'A' });
});

test('normalizeSelectOption rejects value and label together', () => {
  assert.throws(
    () => normalizeSelectOption({ selector: '#x', value: 'a', label: 'A' }),
    isActionFailedWith(/exactly one of value or label is required/)
  );
});

test('normalizeSelectOption rejects missing value and label', () => {
  assert.throws(
    () => normalizeSelectOption({ selector: '#x' }),
    isActionFailedWith(/exactly one of value or label is required/)
  );
});

test('normalizeSelectOption rejects missing selector', () => {
  assert.throws(
    () => normalizeSelectOption({ value: 'a' }),
    isActionFailedWith(/selector required/)
  );
});

import { strict as assert } from 'node:assert';

export function assertGoldenText(actual, expected) {
  assert.equal(actual, expected);
}

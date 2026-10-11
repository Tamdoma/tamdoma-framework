import { expect, test } from 'bun:test';
import { runInNewContext } from 'node:vm';
import { SUBMIT_EVAL_FILL } from './run-formspark-build-wiring-proof';

test('generated fill executes the granted label and valid email', () => {
  const values: Map<string, { value: string }> = new Map([
    ['input[name="name"]', { value: '' }], ['input[name="email"]', { value: '' }],
    ['textarea[name="message"], input[name="message"]', { value: '' }],
  ]);
  const label: string = 'TAMDOMA VALIDATION TEST — ignore "quoted"';
  const email: string = 'akrogon-proof-f3-123@localhost.invalid';
  const context = { document: { querySelector: () => ({ querySelector: (selector: string) => values.get(selector) }) },
    window: {}, PerformanceObserver: class { observe(): void {} } };
  runInNewContext(SUBMIT_EVAL_FILL(label, email), context);
  expect(values.get('input[name="name"]')!.value).toBe(label);
  expect(values.get('input[name="email"]')!.value).toBe(email);
  expect(values.get('textarea[name="message"], input[name="message"]')!.value).toBe(label + ' body');
});

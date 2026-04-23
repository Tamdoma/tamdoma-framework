#!/usr/bin/env bun

import {
  isPackSecretEnvReference,
  redactInterceptedRequest,
  redactSecretBindings,
} from '../infrastructure/pack-manifest-shared';

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void): void {
  try {
    fn();
    passed++;
    console.log(`  \u2713 ${name}`);
  } catch (e) {
    failed++;
    console.log(`  \u2717 ${name}`);
    console.log(`    Error: ${(e as Error).message}`);
  }
}

function assert(cond: boolean, msg: string): void {
  if (!cond) throw new Error(msg);
}

console.log('\nSecret Env Redactor Tests');
console.log('='.repeat(50));

test('secret env guard accepts string and input forms', () => {
  assert(isPackSecretEnvReference({ secret_env: 'SITE_PASSWORD' }), 'expected string-form secret env reference');
  assert(isPackSecretEnvReference({ secret_env: { input: 'env_name' } }), 'expected input-form secret env reference');
});

test('secret env guard rejects lowercase and extra-key forms', () => {
  assert(!isPackSecretEnvReference({ secret_env: 'site_password' }), 'expected lowercase env name to fail');
  assert(!isPackSecretEnvReference({ secret_env: 'SITE_PASSWORD', extra: true }), 'expected extra-key form to fail');
});

test('redactSecretBindings returns undefined unchanged', () => {
  assert(redactSecretBindings(undefined) === undefined, 'expected undefined result');
});

test('redactSecretBindings replaces string-form secret env bindings', () => {
  const original = {
    text: { secret_env: 'SITE_PASSWORD' },
    selector: '#login',
  };
  const redacted = redactSecretBindings(original);
  assert(redacted !== undefined, 'expected defined redacted map');
  assert(redacted !== original, 'expected a shallow copy');
  assert(JSON.stringify(redacted?.text) === JSON.stringify({ secret_env: '<redacted>' }), 'expected redacted secret_env value');
  assert(redacted?.selector === original.selector, 'expected non-secret value to pass through by reference');
});

test('redactSecretBindings replaces input-form secret env bindings shallowly', () => {
  const nested = { selector: '#login' };
  const original = {
    password: { secret_env: { input: 'env_name' } },
    meta: nested,
  };
  const redacted = redactSecretBindings(original);
  assert(JSON.stringify(redacted?.password) === JSON.stringify({ secret_env: '<redacted>' }), 'expected input-form binding to be redacted');
  assert(redacted?.meta === nested, 'expected non-secret nested object to keep identity');
});

test('redactInterceptedRequest returns undefined unchanged', () => {
  assert(redactInterceptedRequest(undefined) === undefined, 'expected undefined result');
});

test('redactInterceptedRequest redacts sensitive headers and preserves safe headers', () => {
  const request = {
    url: 'https://api.example.com/v1/orders',
    method: 'POST',
    headers: {
      Authorization: 'Bearer token',
      'X-Trace-Id': 'trace-123',
    },
  };
  const redacted = redactInterceptedRequest(request);
  assert(redacted !== undefined, 'expected defined request');
  assert(redacted !== request, 'expected a shallow copy');
  assert(redacted?.headers?.Authorization === '<redacted>', 'expected Authorization header to be redacted');
  assert(redacted?.headers?.['X-Trace-Id'] === 'trace-123', 'expected non-sensitive header to remain visible');
});

test('redactInterceptedRequest delegates secret_env-shaped nested records to redactSecretBindings', () => {
  const request = {
    url: 'https://api.example.com/v1/orders',
    method: 'POST',
    body: {
      password: { secret_env: 'SITE_PASSWORD' },
      note: 'keep me',
    },
  };
  const redacted = redactInterceptedRequest(request);
  assert(redacted !== undefined, 'expected defined request');
  assert(
    JSON.stringify(redacted?.body) === JSON.stringify({ password: { secret_env: '<redacted>' }, note: 'keep me' }),
    `expected nested secret_env record to be redacted; got ${JSON.stringify(redacted?.body)}`
  );
});

console.log('\n' + '='.repeat(50));
console.log(`Secret Env Redactor Tests: ${passed} passed, ${failed} failed`);

if (failed > 0) {
  process.exit(1);
}

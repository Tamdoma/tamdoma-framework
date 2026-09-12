
import {
  isPackSecretEnvReference,
  redactInterceptedRequest,
  redactSecretBindings,
} from '../infrastructure/pack-manifest-shared';
import { test, expect } from 'bun:test';

console.log('\nSecret Env Redactor Tests');
console.log('='.repeat(50));

test('secret env guard accepts string and input forms', () => {
  expect(isPackSecretEnvReference({ secret_env: 'SITE_PASSWORD' }), 'expected string-form secret env reference').toBe(true);
  expect(isPackSecretEnvReference({ secret_env: { input: 'env_name' } }), 'expected input-form secret env reference').toBe(true);
});

test('secret env guard rejects lowercase and extra-key forms', () => {
  expect(!isPackSecretEnvReference({ secret_env: 'site_password' }), 'expected lowercase env name to fail').toBe(true);
  expect(!isPackSecretEnvReference({ secret_env: 'SITE_PASSWORD', extra: true }), 'expected extra-key form to fail').toBe(true);
});

test('redactSecretBindings returns undefined unchanged', () => {
  expect(redactSecretBindings(undefined) === undefined, 'expected undefined result').toBe(true);
});

test('redactSecretBindings replaces string-form secret env bindings', () => {
  const original = {
    text: { secret_env: 'SITE_PASSWORD' },
    selector: '#login',
  };
  const redacted = redactSecretBindings(original);
  expect(redacted !== undefined, 'expected defined redacted map').toBe(true);
  expect(redacted !== original, 'expected a shallow copy').toBe(true);
  expect(JSON.stringify(redacted?.text) === JSON.stringify({ secret_env: '<redacted>' }), 'expected redacted secret_env value').toBe(true);
  expect(redacted?.selector === original.selector, 'expected non-secret value to pass through by reference').toBe(true);
});

test('redactSecretBindings replaces input-form secret env bindings shallowly', () => {
  const nested = { selector: '#login' };
  const original = {
    password: { secret_env: { input: 'env_name' } },
    meta: nested,
  };
  const redacted = redactSecretBindings(original);
  expect(JSON.stringify(redacted?.password) === JSON.stringify({ secret_env: '<redacted>' }), 'expected input-form binding to be redacted').toBe(true);
  expect(redacted?.meta === nested, 'expected non-secret nested object to keep identity').toBe(true);
});

test('redactInterceptedRequest returns undefined unchanged', () => {
  expect(redactInterceptedRequest(undefined) === undefined, 'expected undefined result').toBe(true);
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
  expect(redacted !== undefined, 'expected defined request').toBe(true);
  expect(redacted !== request, 'expected a shallow copy').toBe(true);
  expect(redacted?.headers?.Authorization === '<redacted>', 'expected Authorization header to be redacted').toBe(true);
  expect(redacted?.headers?.['X-Trace-Id'] === 'trace-123', 'expected non-sensitive header to remain visible').toBe(true);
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
  expect(redacted !== undefined, 'expected defined request').toBe(true);
  expect(JSON.stringify(redacted?.body) === JSON.stringify({ password: { secret_env: '<redacted>' }, note: 'keep me' }), `expected nested secret_env record to be redacted; got ${JSON.stringify(redacted?.body)}`).toBe(true);
});


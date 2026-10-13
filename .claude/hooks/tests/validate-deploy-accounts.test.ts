import * as fs from 'fs';
import * as path from 'path';
import { afterAll, test, expect } from 'bun:test';
import { createTempProjectRoot } from './harness/temp-project-root';

const sourceRoot = path.resolve(__dirname, '../../..');
const project = createTempProjectRoot('validate-deploy-accounts-');
const tempRoot = project.root;
fs.cpSync(
  path.join(sourceRoot, '.claude', 'skills'),
  path.join(tempRoot, '.claude', 'skills'),
  { recursive: true }
);

const { preWriteValidation } = require('../index') as typeof import('../index');
const { decideSpecPath } = require('../validation/validate-spec-path') as typeof import('../validation/validate-spec-path');
const { PREFIX_TO_CATEGORY } = require('../infrastructure/skill-registry') as typeof import('../infrastructure/skill-registry');
const LOG_CATEGORIES: ReadonlySet<string> = new Set(Object.values(PREFIX_TO_CATEGORY));

afterAll(() => {
  project.cleanup();
});

const REGISTRY_PATH = '.spec/shared/infrastructure/deploy-accounts.yaml';

function buildDocument(overrides: Record<string, string> = {}): string {
  const entry: Record<string, string> = {
    label: 'production',
    cf_account_id_env: 'CF_ACCOUNT_ID_PROD',
    cf_api_token_env: 'CF_API_TOKEN_PROD',
    github_owner: 'my-org',
    github_provider_account_id: '12345',
    workers_dev_subdomain: 'my-subdomain',
    build_token_uuid_env: 'CF_BUILD_TOKEN_PROD',
    github_token_env: 'GH_TOKEN_PROD',
    ...overrides,
  };
  const lines = ['_schema_version: "1.0.0"', 'accounts:'];
  lines.push('  - label: "' + entry.label + '"');
  for (const key of ['cf_account_id_env', 'cf_api_token_env', 'github_owner', 'github_provider_account_id', 'workers_dev_subdomain', 'build_token_uuid_env', 'github_token_env']) {
    lines.push('    ' + key + ': "' + entry[key] + '"');
  }
  return lines.join('\n') + '\n';
}

function failedResult(result: { allowed: boolean; results: any[] }): any {
  return result.results.find((entry: any) => !entry.allowed);
}

test('registry path is admitted, sibling shared infrastructure path is blocked', () => {
  expect(decideSpecPath(REGISTRY_PATH, null, LOG_CATEGORIES).allowed).toBe(true);
  expect(decideSpecPath('.spec/shared/infrastructure/other.yaml', null, LOG_CATEGORIES).allowed).toBe(false);
});

test('schema-complete registry document is allowed', () => {
  const result = preWriteValidation(REGISTRY_PATH, buildDocument());
  expect(result.allowed).toBe(true);
});

test('lowercase cf_api_token_env blocks with field name and env-name rule', () => {
  const result = preWriteValidation(REGISTRY_PATH, buildDocument({ cf_api_token_env: 'cf-api-token' }));
  expect(result.allowed).toBe(false);
  const failed = failedResult(result);
  expect(failed).toBeDefined();
  expect(failed.message).toContain('cf_api_token_env');
  expect(failed.message).toContain('^[A-Z][A-Z0-9_]*$');
});

test('github_token_env with space blocks', () => {
  const result = preWriteValidation(REGISTRY_PATH, buildDocument({ github_token_env: 'MY TOKEN' }));
  expect(result.allowed).toBe(false);
  const failed = failedResult(result);
  expect(failed).toBeDefined();
  expect(failed.message).toContain('github_token_env');
  expect(failed.message).toContain('^[A-Z][A-Z0-9_]*$');
});

test('bracket token label blocks naming the field', () => {
  const result = preWriteValidation(REGISTRY_PATH, buildDocument({ label: '[account-label]' }));
  expect(result.allowed).toBe(false);
  const failed = failedResult(result);
  expect(failed).toBeDefined();
  expect(failed.message).toContain('label');
});

test('absent cf_account_id_env blocks naming the field', () => {
  const doc = [
    '_schema_version: "1.0.0"',
    'accounts:',
    '  - label: "production"',
    '    cf_api_token_env: "CF_API_TOKEN_PROD"',
    '    github_owner: "my-org"',
    '    github_provider_account_id: "12345"',
    '    workers_dev_subdomain: "my-subdomain"',
    ''
  ].join('\n');
  const result = preWriteValidation(REGISTRY_PATH, doc);
  expect(result.allowed).toBe(false);
  const failed = failedResult(result);
  expect(failed).toBeDefined();
  expect(failed.message).toContain('cf_account_id_env');
});

test('emdash entry without email_sender_domain_env blocks naming the field', () => {
  const result = preWriteValidation(
    REGISTRY_PATH,
    buildDocument() + '    emdash:\n      admin_email_env: "EMDASH_ADMIN_EMAIL"\n'
  );
  expect(result.allowed).toBe(false);
  const failed = failedResult(result);
  expect(failed).toBeDefined();
  expect(failed.message).toContain('emdash.email_sender_domain_env');
});

test('emdash entry with resolved email_sender_domain_env is allowed', () => {
  const result = preWriteValidation(
    REGISTRY_PATH,
    buildDocument() + '    emdash:\n      email_sender_domain_env: "EMDASH_SENDER_DOMAIN"\n'
  );
  expect(result.allowed).toBe(true);
});

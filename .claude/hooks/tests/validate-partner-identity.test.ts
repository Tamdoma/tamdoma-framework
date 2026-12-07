import { test, expect } from 'bun:test';
import { validatePartnerIdentity } from '../validation/validate-partner-identity';

const REGISTRY_PATH = '.spec/shared/infrastructure/partner.yaml';

function blocked(result: { allowed: boolean; message: string }): void {
  expect(result.allowed).toBe(false);
  expect(result.message).toContain('name');
}

test('non-registry path is allowed', () => {
  const result = validatePartnerIdentity('.spec/shared/infrastructure/other.yaml', 'not yaml: [');
  expect(result.allowed).toBe(true);
});

test('framework-style path is normalized to the registry path', () => {
  const result = validatePartnerIdentity('/.spec/shared/infrastructure/partner.yaml', 'name: master\n');
  blocked(result);
});

test('invalid YAML is blocked', () => {
  const result = validatePartnerIdentity(REGISTRY_PATH, 'name: "unclosed');
  expect(result.allowed).toBe(false);
});

test('absent name blocks naming the field', () => {
  const result = validatePartnerIdentity(REGISTRY_PATH, '_schema_version: "1.0.0"\n');
  blocked(result);
});

test('non-map document blocks naming the field', () => {
  const result = validatePartnerIdentity(REGISTRY_PATH, 'just a scalar\n');
  blocked(result);
});

test('reserved name master blocks naming the field', () => {
  const result = validatePartnerIdentity(REGISTRY_PATH, 'name: master\n');
  blocked(result);
});

test('bracket token name blocks naming the field', () => {
  const result = validatePartnerIdentity(REGISTRY_PATH, 'name: "[Client Name]"\n');
  blocked(result);
});

test('uppercase name blocks naming the field', () => {
  const result = validatePartnerIdentity(REGISTRY_PATH, 'name: MDConsultingNY\n');
  blocked(result);
});

test('one-character name blocks naming the field', () => {
  const result = validatePartnerIdentity(REGISTRY_PATH, 'name: x\n');
  blocked(result);
});

test('valid slug name is allowed', () => {
  const result = validatePartnerIdentity(REGISTRY_PATH, '_schema_version: "1.0.0"\nname: mdc\n');
  expect(result.allowed).toBe(true);
});

test('quoted placeholder wording outside name is allowed', () => {
  const result = validatePartnerIdentity(
    REGISTRY_PATH,
    '_schema_version: "1.0.0"\nname: mdc\nnote: "recorded for [Client Name]"\n'
  );
  expect(result.allowed).toBe(true);
});

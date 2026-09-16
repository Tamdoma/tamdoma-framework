/**
 * DEPLOY ACCOUNTS REGISTRY VALIDATION
 *
 * Enforces env-name-only values on credential-reference fields in the
 * deploy account registry (.spec/shared/infrastructure/deploy-accounts.yaml)
 * during Write. Document shape stays with the consumer JSON schema; this
 * check only guards the *_env value pattern.
 */

import { load as loadYaml } from 'js-yaml';
import { normalizeRepoRelative } from '../infrastructure/paths';

interface DeployAccountsResult {
  allowed: boolean;
  message: string;
}

const REGISTRY_PATH = '.spec/shared/infrastructure/deploy-accounts.yaml';
const ENV_NAME_PATTERN = /^[A-Z][A-Z0-9_]*$/;
const CREDENTIAL_ENV_FIELDS: string[] = [
  'cf_account_id_env',
  'cf_api_token_env',
  'build_token_uuid_env',
  'github_token_env'
];

export function validateDeployAccounts(filePath: string, content: string): DeployAccountsResult {
  if (normalizeRepoRelative(filePath) !== REGISTRY_PATH) {
    return { allowed: true, message: 'Not the deploy accounts registry' };
  }

  let doc: unknown;
  try {
    doc = loadYaml(content);
  } catch (error) {
    return {
      allowed: false,
      message: 'BLOCKED: ' + filePath + ' is not valid YAML: ' + (error as Error).message
    };
  }

  if (typeof doc !== 'object' || doc === null || Array.isArray(doc)) {
    return { allowed: true, message: 'Deploy accounts registry shape out of scope for env-name check' };
  }
  const accounts: unknown = (doc as Record<string, unknown>).accounts;
  if (!Array.isArray(accounts)) {
    return { allowed: true, message: 'Deploy accounts registry shape out of scope for env-name check' };
  }

  for (const entry of accounts) {
    if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) {
      continue;
    }
    const record: Record<string, unknown> = entry as Record<string, unknown>;
    for (const field of CREDENTIAL_ENV_FIELDS) {
      const value: unknown = record[field];
      if (value === undefined) {
        continue;
      }
      if (typeof value !== 'string' || !ENV_NAME_PATTERN.test(value)) {
        return {
          allowed: false,
          message: 'BLOCKED: ' + field + ' must be an environment variable name matching ^[A-Z][A-Z0-9_]*$ (got ' + JSON.stringify(value) + ')'
        };
      }
    }
  }

  return { allowed: true, message: 'Deploy accounts registry credential references valid' };
}

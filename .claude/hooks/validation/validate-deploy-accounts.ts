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
const UNRESOLVED_TOKEN_PATTERN = /^\s*\[.*\]\s*$/i;
const CREDENTIAL_ENV_FIELDS: string[] = [
  'cf_account_id_env',
  'cf_api_token_env',
  'build_token_uuid_env',
  'github_token_env'
];
const REQUIRED_ENV_FIELDS: string[] = ['cf_account_id_env', 'cf_api_token_env'];
const REQUIRED_ACCOUNT_FIELDS: string[] = [
  'label',
  'github_owner',
  'github_provider_account_id',
  'workers_dev_subdomain'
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
      if (value === undefined && !REQUIRED_ENV_FIELDS.includes(field)) {
        continue;
      }
      if (typeof value !== 'string' || !ENV_NAME_PATTERN.test(value)) {
        return {
          allowed: false,
          message: 'BLOCKED: ' + field + ' must be an environment variable name matching ^[A-Z][A-Z0-9_]*$ (got ' + JSON.stringify(value) + ')'
        };
      }
    }
    for (const field of REQUIRED_ACCOUNT_FIELDS) {
      const value: unknown = record[field];
      if (typeof value !== 'string' || value.trim() === '' || UNRESOLVED_TOKEN_PATTERN.test(value)) {
        return {
          allowed: false,
          message: 'BLOCKED: ' + field + ' must be a resolved non-empty string (got ' + JSON.stringify(value) + ')'
        };
      }
    }
    const emdash: unknown = record.emdash;
    if (emdash !== undefined && emdash !== null) {
      const senderDomain: unknown =
        typeof emdash === 'object' && !Array.isArray(emdash)
          ? (emdash as Record<string, unknown>).email_sender_domain_env
          : undefined;
      if (typeof senderDomain !== 'string' || !ENV_NAME_PATTERN.test(senderDomain)) {
        return {
          allowed: false,
          message: 'BLOCKED: emdash.email_sender_domain_env must be an environment variable name matching ^[A-Z][A-Z0-9_]*$ (got ' + JSON.stringify(senderDomain) + ')'
        };
      }
    }
  }

  return { allowed: true, message: 'Deploy accounts registry credential references valid' };
}

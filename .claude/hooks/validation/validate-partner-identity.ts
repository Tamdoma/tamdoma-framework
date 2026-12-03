/**
 * PARTNER IDENTITY REGISTRY VALIDATION
 *
 * Enforces the declared required `name` binding in the partner identity
 * registry (.spec/shared/infrastructure/partner.yaml) during Write. Document
 * shape stays with the admin-activate-partner skill schema; this check only
 * guards that `name` resolves to a valid lowercase-slug partner id.
 */

import { load as loadYaml } from 'js-yaml';
import { normalizeRepoRelative } from '../infrastructure/paths';

interface PartnerIdentityResult {
  allowed: boolean;
  message: string;
}

const REGISTRY_PATH = '.spec/shared/infrastructure/partner.yaml';
const NAME_PATTERN = /^[a-z0-9][a-z0-9-]{1,39}$/;
const UNRESOLVED_TOKEN_PATTERN = /^\s*\[.*\]\s*$/i;
const RESERVED_NAME = 'master';

export function validatePartnerIdentity(filePath: string, content: string): PartnerIdentityResult {
  if (normalizeRepoRelative(filePath) !== REGISTRY_PATH) {
    return { allowed: true, message: 'Not the partner identity registry' };
  }

  let doc: unknown;
  try {
    doc = loadYaml(content);
  } catch (error) {
    return {
      allowed: false,
      message: '[tamdoma][BLOCK][partner-identity] BLOCKED: ' + filePath + ' is not valid YAML: ' + (error as Error).message
    };
  }

  const name: unknown =
    typeof doc === 'object' && doc !== null && !Array.isArray(doc)
      ? (doc as Record<string, unknown>).name
      : undefined;

  if (name === undefined || name === null) {
    return {
      allowed: false,
      message: '[tamdoma][BLOCK][partner-identity] BLOCKED: name is a required binding in the partner identity registry'
    };
  }

  if (
    typeof name !== 'string' ||
    !NAME_PATTERN.test(name) ||
    name === RESERVED_NAME ||
    UNRESOLVED_TOKEN_PATTERN.test(name)
  ) {
    return {
      allowed: false,
      message: '[tamdoma][BLOCK][partner-identity] BLOCKED: name must be a resolved lowercase slug matching /^[a-z0-9][a-z0-9-]{1,39}$/ and must not be the reserved identifier master (got ' + JSON.stringify(name) + ')'
    };
  }

  return { allowed: true, message: 'Partner identity registry name binding valid' };
}

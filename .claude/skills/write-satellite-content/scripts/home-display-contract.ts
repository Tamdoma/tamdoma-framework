// home-display boundary parse: the pure contract half of the sidecar. It
// imports nothing, so the frozen renderer bundle may load it — every consumer
// that only needs parse/validation types must import this module, never
// home-display.ts (which pulls the heavy field-check imports the bundle
// cannot carry).

import type { ClaimBinding, ClaimBindingRefKind } from './content-weaver-contract';

export type HomeDisplayField = { text: string; claims: ClaimBinding[] };

export type HomeDisplay = {
  schema_version: 1;
  headline: HomeDisplayField;
  lines: HomeDisplayField[];
};

export class HomeDisplayHalt extends Error {
  readonly code = 'HOME_DISPLAY_INVALID';
  readonly siteId: string;
  readonly field: string;
  readonly detail: string;

  constructor(siteId: string, field: string, detail: string) {
    super(`HOME_DISPLAY_INVALID: ${siteId} ${field}: ${detail}`);
    this.siteId = siteId;
    this.field = field;
    this.detail = detail;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const CLAIM_BINDING_REF_KINDS: readonly ClaimBindingRefKind[] = ['fact', 'google_rating', 'google_review_count', 'ranking_evidence'];

function parseClaimBinding(value: unknown, siteId: string, field: string): ClaimBinding {
  if (!isRecord(value)) {
    throw new HomeDisplayHalt(siteId, field, 'not an object');
  }
  for (const key of ['claim', 'provider', 'source_url', 'observed_at'] as const) {
    if (typeof value[key] !== 'string') {
      throw new HomeDisplayHalt(siteId, `${field}.${key}`, 'must be a string');
    }
  }
  if (!isRecord(value.dossier_ref)
    || !CLAIM_BINDING_REF_KINDS.includes(value.dossier_ref.kind as ClaimBindingRefKind)
    || typeof value.dossier_ref.key !== 'string') {
    throw new HomeDisplayHalt(siteId, `${field}.dossier_ref`, 'kind must be one of ' + CLAIM_BINDING_REF_KINDS.join(', ') + ' and key must be a string');
  }
  return value as unknown as ClaimBinding;
}

function parseDisplayField(value: unknown, siteId: string, field: string): HomeDisplayField {
  if (!isRecord(value)) {
    throw new HomeDisplayHalt(siteId, field, 'not an object');
  }
  if (typeof value.text !== 'string') {
    throw new HomeDisplayHalt(siteId, `${field}.text`, 'must be a string');
  }
  if (!Array.isArray(value.claims)) {
    throw new HomeDisplayHalt(siteId, `${field}.claims`, 'must be an array');
  }
  return {
    text: value.text,
    claims: value.claims.map((claim, index) => parseClaimBinding(claim, siteId, `${field}.claims[${index}]`)),
  };
}

// The single boundary parse every consumer of the sidecar imports. The
// headline is the rendered page title, so an empty or blank one refuses here
// (the gate every consumer shares) rather than emitting an empty <title>.
export function parseHomeDisplay(value: unknown, siteId: string): HomeDisplay {
  if (!isRecord(value)) {
    throw new HomeDisplayHalt(siteId, 'root', 'not an object');
  }
  if (value.schema_version !== 1) {
    throw new HomeDisplayHalt(siteId, 'schema_version', 'must be 1');
  }
  const headline = parseDisplayField(value.headline, siteId, 'headline');
  if (headline.text.trim().length === 0) {
    throw new HomeDisplayHalt(siteId, 'headline', 'must be non-empty');
  }
  if (!Array.isArray(value.lines)) {
    throw new HomeDisplayHalt(siteId, 'lines', 'must be an array');
  }
  if (value.lines.length > 3) {
    throw new HomeDisplayHalt(siteId, 'lines', 'at most 3 lines');
  }
  return {
    schema_version: 1,
    headline,
    lines: value.lines.map((line, index) => parseDisplayField(line, siteId, `lines[${index}]`)),
  };
}

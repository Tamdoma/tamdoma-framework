// home-display sidecar contract: the one parser and field checker for
// 04-content/home-display.json. Display fields are link-free, so the check is
// the shared claim rule plus the proper-noun allowlist and a link ban; the
// page-only link checks never run here.

import { join } from 'node:path';
import {
  assertFieldClaimCoverage,
  buildPageProperNounAllowlist,
  buildReviewProperNounAllowlist,
  normalizeSuppliedFacts,
  scanPageLinks,
  type ClaimBinding,
  type ClaimBindingRefKind,
  type DossierGeography,
  type ProvidersDossier,
  type SuppliedFacts,
} from './content-weaver-contract';
import { EMPTY_GEOGRAPHY, unknownProperNoun } from './assemble-page';
import { loadSitemap } from '../../arch-differentiate-satellite-anatomy/scripts/sitemap-contract';
import { loadPersona } from '../../arch-define-entity/scripts/persona-contract';
import type { SatelliteNetworkConfig } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';

export const DISPLAY_COPY_RULE =
  'A display field is plain text: no markdown links, no images, no bare URLs. ' +
  'Every run of two or more capitalized words must appear in the proper-noun allowlist the check builds from the providers dossier, persona, supplied facts and the sitemap home page; a name that is not listed is rejected. ' +
  'Every number the dossier records (a provider rating, review count, fact-claim number or ranking-evidence value) that is printed in a field must be covered by a claim binding in that same field\'s claims[] whose provider, dossier_ref, source_url and observed_at match the dossier entry exactly. ' +
  'A number the dossier does not record needs no binding.';

export type HomeDisplayField = { text: string; claims: ClaimBinding[] };

export type HomeDisplay = {
  schema_version: 1;
  headline: HomeDisplayField;
  lines: HomeDisplayField[];
};

export type DisplayCheckCtx = {
  allowlist: string[];
  geography: DossierGeography | null;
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

// The single boundary parse every consumer of the sidecar imports.
export function parseHomeDisplay(value: unknown, siteId: string): HomeDisplay {
  if (!isRecord(value)) {
    throw new HomeDisplayHalt(siteId, 'root', 'not an object');
  }
  if (value.schema_version !== 1) {
    throw new HomeDisplayHalt(siteId, 'schema_version', 'must be 1');
  }
  const headline = parseDisplayField(value.headline, siteId, 'headline');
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

// Field check context shared by every display checker: the site allowlist is
// built exactly as verify-network's loadSite builds it, then widened with the
// sitemap home page's subject entities.
export function loadDisplayCheckCtx(
  siteRoot: string,
  siteId: string,
  config: SatelliteNetworkConfig,
  dossier: ProvidersDossier
): DisplayCheckCtx {
  const site = (config.sites ?? []).find((entry) => entry.site_id === siteId);
  const override = (config.per_site_overrides ?? []).find((entry) => entry.site_id === siteId)?.overrides;
  const city = override?.target_city ?? site?.target_city ?? '';
  const geography = dossier.geographies.find((candidate) => candidate.target_city === city) ?? null;
  const suppliedFacts = normalizeSuppliedFacts((site as { supplied_facts?: SuppliedFacts } | undefined)?.supplied_facts);
  const authorName = suppliedFacts?.author_name?.trim();
  const persona = loadPersona(join(siteRoot, '01-persona', 'persona.json'));
  const sitemap = loadSitemap(join(siteRoot, '03-ia', 'sitemap.json'));
  const siteAllowlist = geography === null
    ? [dossier.client.name, city, ...(authorName === undefined || authorName.length === 0 ? [] : [authorName])].sort()
    : buildReviewProperNounAllowlist(geography, persona, suppliedFacts);
  const homePage = sitemap.pages.find((page) => page.page_kind === 'home');
  return {
    allowlist: homePage === undefined
      ? siteAllowlist
      : buildPageProperNounAllowlist(siteAllowlist, homePage.display_title, homePage),
    geography,
  };
}

export type HomeDisplayFieldError = { code: string; detail: string };

const FIELD_CHECK_CODES: readonly string[] = ['RAW_URL_IN_TEXT', 'CLAIM_BINDING_MISSING', 'CLAIM_BINDING_UNKNOWN_FACT'];

// All failures of one field, in check order: links are forbidden, capitalized
// runs must be allowlisted, printed dossier numbers need in-field bindings.
export function homeDisplayFieldErrors(field: HomeDisplayField, ctx: DisplayCheckCtx): HomeDisplayFieldError[] {
  const errors: HomeDisplayFieldError[] = [];
  try {
    assertFieldClaimCoverage(field.text, field.claims, ctx.geography ?? EMPTY_GEOGRAPHY);
  } catch (error) {
    if (!(error instanceof Error) || !FIELD_CHECK_CODES.includes(error.message.split(':')[0])) {
      throw error;
    }
    const parts = error.message.split(': ');
    errors.push({ code: parts[0], detail: parts.slice(1).join(': ') });
  }
  const term = unknownProperNoun(field.text, ctx.allowlist);
  if (term !== null) {
    errors.push({ code: 'UNKNOWN_PROPER_NOUN', detail: term });
  }
  for (const link of scanPageLinks(field.text).links.filter((entry) => !entry.image)) {
    errors.push({ code: 'DISPLAY_LINK_FORBIDDEN', detail: `${link.anchor} -> ${link.target}` });
  }
  return errors;
}

export function assertHomeDisplayField(field: HomeDisplayField, ctx: DisplayCheckCtx): void {
  const first = homeDisplayFieldErrors(field, ctx)[0];
  if (first !== undefined) {
    throw new Error(`${first.code}: ${first.detail}`);
  }
}

// home-display sidecar contract: the one parser and field checker for
// 04-content/home-display.json. Display fields are link-free, so the check is
// the shared claim rule plus the proper-noun allowlist and a link ban; the
// page-only link checks never run here.

import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import {
  assertFieldClaimCoverage,
  buildPageProperNounAllowlist,
  buildReviewProperNounAllowlist,
  normalizeSuppliedFacts,
  scanPageLinks,
  unknownProperNoun,
  type DossierGeography,
  type ProvidersDossier,
  type SuppliedFacts,
} from './content-weaver-contract';
import { EMPTY_GEOGRAPHY } from './assemble-page';
import { loadSitemap } from '../../arch-differentiate-satellite-anatomy/scripts/sitemap-contract';
import { loadPersona } from '../../arch-define-entity/scripts/persona-contract';
import { loadDilutors } from '../../arch-plan-satellite-network/scripts/link-plan-contract';
import { readPlanCitations } from '../../_shared/scripts/site-draws';
import { siteRegionNames } from '../../../workspaces/seo/satellite-network/lib/pool-paths';
import type { SatelliteNetworkConfig } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import {
  HomeDisplayHalt,
  type HomeDisplay,
  type HomeDisplayField,
} from './home-display-contract';

export {
  HomeDisplayHalt,
  parseHomeDisplay,
} from './home-display-contract';
export type { HomeDisplay, HomeDisplayField } from './home-display-contract';

export const DISPLAY_COPY_RULE =
  'A display field is plain text: no markdown links, no images, no bare URLs. ' +
  'Every run of two or more capitalized words must appear in the proper-noun allowlist the check builds from the providers dossier, persona, supplied facts and the sitemap home page, the home page\'s dilutor titles, the recorded publishers of those dilutor URLs, and the site\'s region and service-area names; a name that is not listed is rejected. ' +
  'Every number the dossier records (a provider rating, review count, fact-claim number or ranking-evidence value) that is printed in a field must be covered by a claim binding in that same field\'s claims[] whose provider, dossier_ref, source_url and observed_at match the dossier entry exactly. ' +
  'A number the dossier does not record needs no binding.';

export type DisplayCheckCtx = {
  allowlist: string[];
  geography: DossierGeography | null;
};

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
  // Page-noun-builder named inputs for the home page: its recorded dilutors,
  // the network's recorded citation publishers, and the site/network region
  // names. Absent records contribute nothing; loadDilutors halts on a missing
  // file, so the guard is required.
  const dilutorsFile = join(siteRoot, '04-content', 'dilutors.json');
  const dilutorsBySlug: Map<string, { url: string; title: string }[]> = existsSync(dilutorsFile)
    ? new Map(loadDilutors(dilutorsFile).pages.map((page) => [page.slug, page.dilutors]))
    : new Map();
  const citationsFile = join(dirname(siteRoot), '00-network', 'citations.json');
  const citations = existsSync(citationsFile) ? readPlanCitations(citationsFile) : [];
  const regions = 'geography' in config ? siteRegionNames(config, siteId) : [];
  return {
    allowlist: homePage === undefined
      ? siteAllowlist
      : buildPageProperNounAllowlist(siteAllowlist, homePage.display_title, homePage, [], {
        dilutors: dilutorsBySlug.get(homePage.slug) ?? [],
        citations,
        regions,
      }),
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
  const term = unknownProperNoun(field.text, ctx.allowlist, { skipHeadings: false });
  if (term !== null) {
    errors.push({ code: 'UNKNOWN_PROPER_NOUN', detail: term });
  }
  for (const link of scanPageLinks(field.text).links) {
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

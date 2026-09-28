#!/usr/bin/env bun

import { normalizeRoute, PageMapError, readPageMap, type PageMapEntry } from '../../_shared/libraries/page-map/index.js';
import { ChangelogHalt, haltCodes } from './lib/halt-codes';
import { normalizeRepoPath, readHandoff, uniqueSorted, type ChangeClaim, type HandoffEnvelope, type ProofResult } from './lib/types';
import { deriveCanonicalDomain } from './derive-canonical';
import { renderChangelog } from './render-changelog';
import { reconcileProof } from './reconcile';

export function applyAndCheckLinks(handoff: HandoffEnvelope, claims: ChangeClaim[], proof: ProofResult): { claims: ChangeClaim[]; canonicalDomain?: string; deployGateNote?: string } {
  const linkRequired = claims.some((claim) => claim.urlPath !== undefined) || handoff.inputs.link_overrides !== undefined;
  const canonicalDomain = linkRequired ? deriveCanonicalDomain(handoff) : undefined;
  if (linkRequired && canonicalDomain === undefined) throw new ChangelogHalt(haltCodes.canonicalDomainMissing, 'links require canonical_domain or deploy-derived canonical host');
  const linkedClaims = claims.map((claim) => applyLink(handoff, claim, canonicalDomain));
  const pageMapEntries = linkedClaims.some((claim) => claim.url !== undefined) ? readLinkedPageMap(proof.workspaceRoot) : [];
  for (const claim of linkedClaims) checkClaimLink(claim, canonicalDomain, proof, pageMapEntries);
  return {
    claims: linkedClaims,
    ...(canonicalDomain === undefined ? {} : { canonicalDomain }),
    ...(linkRequired ? { deployGateNote: 'Links are structurally verified only; publish before sending.' } : {})
  };
}

function applyLink(handoff: HandoffEnvelope, claim: ChangeClaim, canonicalDomain: string | undefined): ChangeClaim {
  const override = handoff.inputs.link_overrides?.[claim.id];
  const rawLink = override || claim.urlPath;
  if (rawLink === undefined) return claim;
  const url = absoluteUrl(rawLink, canonicalDomain);
  return { ...claim, url };
}

function readLinkedPageMap(workspaceRoot: string): PageMapEntry[] {
  try {
    return readPageMap(workspaceRoot);
  } catch (error) {
    if (error instanceof PageMapError) throw new ChangelogHalt(error.code, error.message);
    throw error;
  }
}

function checkClaimLink(claim: ChangeClaim, canonicalDomain: string | undefined, proof: ProofResult, pageMapEntries: PageMapEntry[]): void {
  if (claim.url === undefined) return;
  let parsed: URL;
  try {
    parsed = new URL(claim.url);
  } catch {
    throw new ChangelogHalt(haltCodes.malformedLink, claim.url);
  }
  if (canonicalDomain === undefined || parsed.host !== canonicalDomain) throw new ChangelogHalt(haltCodes.nonCanonicalLink, claim.url);
  const linkRoute = normalizeRoute(parsed.pathname);
  const entry = pageMapEntries.find((candidate) => normalizeRoute(candidate.route) === linkRoute);
  if (entry === undefined) throw new ChangelogHalt(haltCodes.linkUnmappedToChangedPage, `${claim.id}:${parsed.pathname}`);
  const changedClaimFiles = uniqueSorted([...claim.sourceFiles, ...proof.changedFiles].map(normalizeRepoPath));
  const mapsToChangedPage = entry.sources.map(normalizeRepoPath).some((file) => changedClaimFiles.includes(file));
  if (!mapsToChangedPage) throw new ChangelogHalt(haltCodes.linkUnmappedToChangedPage, `${claim.id}:${parsed.pathname}`);
}

function absoluteUrl(rawLink: string, canonicalDomain: string | undefined): string {
  if (rawLink.startsWith('http://') || rawLink.startsWith('https://')) return rawLink;
  if (!rawLink.startsWith('/')) throw new ChangelogHalt(haltCodes.malformedLink, rawLink);
  if (canonicalDomain === undefined) throw new ChangelogHalt(haltCodes.canonicalDomainMissing, rawLink);
  return `https://${canonicalDomain}${rawLink}`;
}

if (import.meta.main) {
  const handoff = readHandoff(Bun.argv[2] || '');
  const rendered = renderChangelog(handoff);
  console.log(JSON.stringify(applyAndCheckLinks(handoff, rendered.claims, reconcileProof(handoff)), null, 2));
}

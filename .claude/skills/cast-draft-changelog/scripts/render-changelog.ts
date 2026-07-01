#!/usr/bin/env bun

import { ChangelogHalt, haltCodes } from './lib/halt-codes';
import { normalizeRepoPath, readHandoff, type ChangeClaim, type HandoffEnvelope, type RenderedChangelog } from './lib/types';

const tokenPattern = /\[(source|area|url):([^\]]+)\]/g;

export function renderChangelog(handoff: HandoffEnvelope): RenderedChangelog {
  const narrative = handoff.inputs.change_narrative || '';
  const claims = narrative.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).map(parseClaimLine);
  if (claims.length === 0) throw new ChangelogHalt(haltCodes.missingNarrative, 'No claim lines found in change_narrative.');
  const created = handoff.inputs.frozen_date || new Date().toISOString().slice(0, 10);
  const slug = handoff.inputs.slug || slugFromClaims(claims);
  return {
    title: 'Client Changelog',
    slug,
    created,
    claims,
    bodyMarkdown: renderBody(claims)
  };
}

export function renderBody(claims: ChangeClaim[]): string {
  const groups = new Map<string, ChangeClaim[]>();
  for (const claim of claims) groups.set(claim.area, [...(groups.get(claim.area) || []), claim]);
  return Array.from(groups.entries()).map(([area, areaClaims]) => [
    `## ${area}`,
    '',
    ...areaClaims.map((claim) => `- ${claim.url ? `[${claim.text}](${claim.url})` : claim.text}`)
  ].join('\n')).join('\n\n');
}

export function renderDocument(changelog: RenderedChangelog): string {
  const frontmatter = [
    '---',
    'deliverable_type: client-changelog',
    `created: ${changelog.created}`,
    `status: ${changelog.deployGateNote === undefined ? 'draft' : 'deploy-gated'}`,
    ...(changelog.canonicalDomain === undefined ? [] : [`canonical_domain: ${changelog.canonicalDomain}`]),
    '---'
  ].join('\n');
  const metadata = [
    '<!-- METADATA -->',
    `slug: ${changelog.slug}`,
    'claims:',
    ...changelog.claims.flatMap((claim) => [
      `  - id: ${claim.id}`,
      `    sources: ${claim.sourceFiles.join(', ')}`
    ]),
    ...(changelog.deployGateNote === undefined ? [] : [`deploy_gate: ${changelog.deployGateNote}`])
  ].join('\n');
  return `${frontmatter}\n\n# ${changelog.title}\n\n${changelog.bodyMarkdown}\n\n${metadata}\n`;
}

function parseClaimLine(line: string, index: number): ChangeClaim {
  const tokens = Array.from(line.matchAll(tokenPattern));
  const sources = tokens.filter((match) => match[1] === 'source').flatMap((match) => match[2].split(',').map((file) => normalizeRepoPath(file.trim())).filter(Boolean));
  if (sources.length === 0) throw new ChangelogHalt(haltCodes.unsourcedClaim, line);
  const area = tokens.find((match) => match[1] === 'area')?.[2].trim() || 'Product Updates';
  const urlPath = tokens.find((match) => match[1] === 'url')?.[2].trim();
  const text = line.replace(tokenPattern, '').replace(/^[-*]\s*/, '').trim();
  if (text.length === 0) throw new ChangelogHalt(haltCodes.unsourcedClaim, line);
  return {
    id: `claim-${index + 1}`,
    area,
    text,
    sourceFiles: sources,
    ...(urlPath === undefined ? {} : { urlPath })
  };
}

function slugFromClaims(claims: ChangeClaim[]): string {
  return claims[0].text.replace(/[^a-zA-Z0-9]+/g, ' ').trim().split(/\s+/).slice(0, 6).join('-').toLowerCase();
}

if (import.meta.main) {
  console.log(renderDocument(renderChangelog(readHandoff(Bun.argv[2] || ''))));
}

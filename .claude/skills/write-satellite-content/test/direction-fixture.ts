// Shared fixture for the editorial-direction artifact: one hand-written
// direction file per site at <site>/04-content/editorial-direction.json, the
// file the prep phase writes before prepare-briefs.ts. Intents carry the site
// id so the gate's cross-site sequence check stays green unless a test
// overrides them on purpose.

import * as fs from 'node:fs';
import * as path from 'node:path';
import { NO_DIRECTION_KINDS } from '../scripts/editorial-direction';

export interface DirectionDoc {
  _schema_version: string;
  site_id: string;
  reader_purpose: string;
  required_facts: string[];
  section_intents: Record<string, string[]>;
}

interface SitemapDoc {
  pages: { page_kind: string }[];
}

export function sitemapKinds(artifactRoot: string, siteId: string): string[] {
  const sitemap = JSON.parse(
    fs.readFileSync(path.join(artifactRoot, siteId, '03-ia', 'sitemap.json'), 'utf8')
  ) as SitemapDoc;
  return [...new Set(sitemap.pages.map((page) => page.page_kind))];
}

// A schema-valid direction covering exactly the kinds the site's sitemap
// uses. `overrides` merges over the defaults so a test can drop a kind or
// inject a colliding sequence.
export function defaultDirection(siteId: string, kinds: string[], overrides: Partial<DirectionDoc> = {}): DirectionDoc {
  return {
    _schema_version: '1.0.0',
    site_id: siteId,
    reader_purpose: 'A reader planning work in ' + siteId + ' can judge providers and next steps.',
    required_facts: ['the local pricing range for ' + siteId],
    section_intents: Object.fromEntries(
      kinds.map((kind) => [kind, [
        'open on the reader problem ' + kind + ' poses for ' + siteId,
        'show the evidence ' + siteId + ' gathered for ' + kind,
        'close on the next step a ' + siteId + ' reader takes'
      ]])
    ),
    ...overrides
  };
}

export function writeDirection(artifactRoot: string, siteId: string, direction: DirectionDoc): void {
  const file = path.join(artifactRoot, siteId, '04-content', 'editorial-direction.json');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(direction, null, 2) + '\n');
}

// The common case: read the sitemap, cover every kind prep writes intents
// for, write the file. brief-direction-kinds: prep's direction step writes no
// intents for NO_DIRECTION_KINDS, so the fixture that plays it drops them;
// a test needing the legacy stored shape writes it explicitly through
// defaultDirection/writeDirection.
export function writeDirectionForSite(artifactRoot: string, siteId: string, overrides: Partial<DirectionDoc> = {}): DirectionDoc {
  const kinds = sitemapKinds(artifactRoot, siteId).filter((kind) => !NO_DIRECTION_KINDS.has(kind));
  const direction = defaultDirection(siteId, kinds, overrides);
  writeDirection(artifactRoot, siteId, direction);
  return direction;
}

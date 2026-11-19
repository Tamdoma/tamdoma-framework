// The network About titles (network-about-titles): one title per config site
// in 00-network/pools/about-titles.json. A site that draws fresh takes its
// About title from this file. Scripts check function only: schema,
// config-site keys, a title per fresh site, no empty or formula title, and
// no two titles equal after normalization (file entries against each other
// and against the persona titles of sites that do not draw fresh).

import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020';
import type { ErrorObject } from 'ajv';
import { schemaErrorField } from '../../../../skills/_shared/libraries/artifact-contract';
import { aboutTitleRefusal, normalizeAboutTitle } from '../../../../skills/arch-define-entity/scripts/generate-persona';

export const ABOUT_TITLES_FILENAME = 'about-titles.json';

export interface AboutTitles {
  titles: Record<string, string>;
}

// A recorded persona title of a site that does not draw fresh: an unaffected
// peer or a snapshot-kept affected site.
export interface HeldAboutTitle {
  site_id: string;
  kind: 'peer' | 'kept';
  about_title: string;
}

export type AboutTitlesCode = 'ABOUT_TITLES_MISSING' | 'ABOUT_TITLES_INVALID';

export class AboutTitlesStop extends Error {
  readonly code: AboutTitlesCode;
  readonly file: string;
  readonly sites: string[];
  readonly detail: string;

  constructor(code: AboutTitlesCode, file: string, sites: string[], detail: string, networkDir: string) {
    super(`HALT: ${code}: ${file}: ${detail}; run arch-discover-providers discovery/about-titles with output_path ${networkDir}`);
    this.name = 'AboutTitlesStop';
    this.code = code;
    this.file = file;
    this.sites = sites;
    this.detail = detail;
  }
}

const ajv = new Ajv2020({ allErrors: true, strict: false });
const schemaPath = fileURLToPath(new URL('../../../../skills/arch-discover-providers/schemas/about-titles.schema.json', import.meta.url));
const validateAboutTitles = ajv.compile<AboutTitles>(JSON.parse(readFileSync(schemaPath, 'utf8')) as Record<string, unknown>);

// Reads and schema-checks a titles file (the frozen file or the research
// input); networkDir is the 00-network dir the remedy names.
export function loadAboutTitles(path: string, networkDir: string): AboutTitles {
  if (!existsSync(path)) throw new AboutTitlesStop('ABOUT_TITLES_MISSING', path, [], 'file is absent', networkDir);
  let value: unknown;
  try {
    value = JSON.parse(readFileSync(path, 'utf8'));
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    throw new AboutTitlesStop('ABOUT_TITLES_INVALID', path, [], error.message, networkDir);
  }
  if (validateAboutTitles(value)) return value;
  const errors = validateAboutTitles.errors as ErrorObject[];
  const fields = errors.map(schemaErrorField);
  const sites = [...new Set(fields.filter((field) => field.startsWith('/titles/')).map((field) => field.split('/')[2]))];
  throw new AboutTitlesStop('ABOUT_TITLES_INVALID', path, sites,
    errors.map((error, at) => `${fields[at]}: ${error.message ?? error.keyword}`).join('; '), networkDir);
}

// Refuses a key that is not a config site, then the title rule over the
// file's entries against the held titles. A held title equal to its own
// site's file entry is that entry, never a second holder.
export function assertAboutTitlesValid(file: string, titles: Record<string, string>, configSiteIds: readonly string[], held: readonly HeldAboutTitle[], networkDir: string): void {
  const configSites = new Set(configSiteIds);
  const unknown = Object.keys(titles).filter((siteId) => !configSites.has(siteId));
  if (unknown.length > 0) {
    throw new AboutTitlesStop('ABOUT_TITLES_INVALID', file, unknown, `not a config site: ${unknown.join(', ')}`, networkDir);
  }
  const fileTitles = new Map(Object.entries(titles));
  const refusal = aboutTitleRefusal(
    [...fileTitles].map(([siteId, title]) => ({ label: siteId, about_title: title })),
    held
      .filter((entry) => normalizeAboutTitle(fileTitles.get(entry.site_id) ?? '') !== normalizeAboutTitle(entry.about_title))
      .map((entry) => ({ label: `${entry.site_id} (${entry.kind} persona)`, about_title: entry.about_title }))
  );
  if (refusal !== null) throw new AboutTitlesStop('ABOUT_TITLES_INVALID', file, [], refusal, networkDir);
}

export interface ResolveAboutTitlesInput {
  poolsDir: string;
  configSiteIds: readonly string[];
  fresh: readonly string[];
  held: readonly HeldAboutTitle[];
}

// Each fresh site's title. The file is read only when a site draws fresh.
export function resolveAboutTitles(input: ResolveAboutTitlesInput): Map<string, string> {
  if (input.fresh.length === 0) return new Map();
  const file = join(input.poolsDir, ABOUT_TITLES_FILENAME);
  const networkDir = dirname(input.poolsDir);
  if (!existsSync(file)) {
    throw new AboutTitlesStop('ABOUT_TITLES_MISSING', file, [...input.fresh], input.fresh.join(', '), networkDir);
  }
  const { titles } = loadAboutTitles(file, networkDir);
  const fileTitles = new Map(Object.entries(titles));
  const missing = input.fresh.filter((siteId) => !fileTitles.has(siteId));
  if (missing.length > 0) {
    throw new AboutTitlesStop('ABOUT_TITLES_MISSING', file, missing, missing.join(', '), networkDir);
  }
  assertAboutTitlesValid(file, titles, input.configSiteIds, input.held, networkDir);
  return new Map(input.fresh.map((siteId) => [siteId, fileTitles.get(siteId) as string]));
}

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { CycleIdea } from '../../../workspaces/seo/satellite-network/lib/update-cycle';
import { bodyLinks, sha256 } from './content-weaver-contract';

export type ChoiceFile = {
  cycle_id: string;
  idea_id: string;
  candidate_urls: string[];
  judged_sources: { slug: string; body_sha256: string }[];
  dilutor_url: string | null;
  session_id?: string;
  tool_use_id?: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

// A judged source's current state: swapped wins over the hash check so a
// choice judged on an already-swapped body still resolves applied.
export function choiceSourceState(
  source: { slug: string; body_sha256: string },
  body: string | null,
  replaceUrl: string,
  dilutorUrl: string | null
): 'unchanged' | 'swapped' | 'unknown' {
  if (body === null) return 'unknown';
  const targets = new Set(bodyLinks(body).map((link) => link.target_url));
  if (dilutorUrl !== null && targets.has(dilutorUrl) && !targets.has(replaceUrl)) return 'swapped';
  if (sha256(body) === source.body_sha256) return 'unchanged';
  return 'unknown';
}

export function isValidChoiceFile(
  choice: unknown,
  idea: { cycle_id: string; idea_id: string; candidate_urls: string[]; replace_url: string; slugs?: string[] },
  bodyOf: (slug: string) => string | null
): boolean {
  if (!isRecord(choice)) return false;
  if (choice.cycle_id !== idea.cycle_id || choice.idea_id !== idea.idea_id) return false;
  const urls = choice.candidate_urls;
  if (
    !Array.isArray(urls) ||
    urls.length !== idea.candidate_urls.length ||
    urls.some((url, index) => url !== idea.candidate_urls[index])
  ) {
    return false;
  }
  const dilutorUrl = choice.dilutor_url;
  if (dilutorUrl !== null && (typeof dilutorUrl !== 'string' || !idea.candidate_urls.includes(dilutorUrl))) return false;
  const sources = choice.judged_sources;
  if (!Array.isArray(sources)) return false;
  if (idea.slugs !== undefined) {
    const group = new Set(idea.slugs);
    const judged = new Set(sources.map((source) => (isRecord(source) ? source.slug : null)));
    if (judged.size !== group.size || idea.slugs.some((slug) => !judged.has(slug))) return false;
  }
  return sources.every((source) => {
    if (!isRecord(source) || typeof source.slug !== 'string' || typeof source.body_sha256 !== 'string') return false;
    const state = choiceSourceState(
      { slug: source.slug, body_sha256: source.body_sha256 },
      bodyOf(source.slug),
      idea.replace_url,
      dilutorUrl === null ? null : dilutorUrl
    );
    return dilutorUrl === null ? state === 'unchanged' : state !== 'unknown';
  });
}

export interface ResolvedDilutorEntry {
  choice: ChoiceFile | null;
  swap: { page_slugs: string[]; replace_url: string; dilutor_url: string } | null;
  applied: boolean;
}

// One pending dilutor_refresh's choice file resolved against current bodies:
// absent, unparseable or invalid files resolve to the nulls; a valid non-null
// choice yields the swap, applied once every judged source reads swapped or
// stays unchanged while never linking replace_url.
export function resolveDilutorEntry(
  contentDir: string,
  cycleId: string,
  entry: CycleIdea,
  bodyOf: (slug: string) => string | null
): ResolvedDilutorEntry {
  const none: ResolvedDilutorEntry = { choice: null, swap: null, applied: false };
  if (entry.idea.kind !== 'dilutor_refresh') return none;
  const file = join(contentDir, 'update-choices', cycleId, entry.idea.idea_id + '.json');
  if (!existsSync(file)) return none;
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return none;
  }
  const idea = entry.idea;
  if (
    !isValidChoiceFile(
      parsed,
      { cycle_id: cycleId, idea_id: idea.idea_id, candidate_urls: idea.candidate_urls, replace_url: idea.replace_url, slugs: idea.slugs },
      bodyOf
    )
  ) {
    return none;
  }
  const choice = parsed as ChoiceFile;
  if (choice.dilutor_url === null) return { choice, swap: null, applied: false };
  const swap = { page_slugs: choice.judged_sources.map((source) => source.slug), replace_url: idea.replace_url, dilutor_url: choice.dilutor_url };
  const applied = choice.judged_sources.length > 0 && choice.judged_sources.every((source) => {
    const body = bodyOf(source.slug);
    const state = choiceSourceState(source, body, idea.replace_url, choice.dilutor_url);
    return (
      state === 'swapped' ||
      (state === 'unchanged' && body !== null && !bodyLinks(body).some((link) => link.target_url === idea.replace_url))
    );
  });
  return { choice, swap, applied };
}

export function slugify(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50);
}

// The slug a page idea resolves to; new articles plan or author theirs, the rest carry it.
export function ideaSlug(entry: CycleIdea): string {
  return entry.idea.kind === 'new_article'
    ? (entry.planned_slug ?? entry.idea.slug)
    : (entry.idea as { slug: string }).slug;
}

export function buildUpdateBlock(
  cycleId: string,
  ideas: CycleIdea[],
  boundHash: string | null
): { cycle_id: string; ideas: CycleIdea[]; bound_body_sha256: string | null } {
  return { cycle_id: cycleId, ideas, bound_body_sha256: boundHash };
}

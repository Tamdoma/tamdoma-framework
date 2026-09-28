import type { CycleIdea } from '../../../workspaces/seo/satellite-network/lib/update-cycle';

export type ChoiceFile = {
  cycle_id: string;
  idea_id: string;
  candidate_urls: string[];
  judged_sources: { slug: string; body_sha256: string }[];
  dilutor_url: string | null;
  session_id: string;
  tool_use_id: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isValidChoiceFile(
  choice: unknown,
  idea: { cycle_id: string; idea_id: string; candidate_urls: string[] },
  hashOf: (slug: string) => string | null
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
  if (choice.dilutor_url !== null && !idea.candidate_urls.includes(choice.dilutor_url as string)) return false;
  const sources = choice.judged_sources;
  if (!Array.isArray(sources)) return false;
  return sources.every(
    (source) =>
      isRecord(source) &&
      typeof source.slug === 'string' &&
      typeof source.body_sha256 === 'string' &&
      source.body_sha256 === hashOf(source.slug)
  );
}

export function slugify(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50);
}

// The slug a page idea resolves to; new articles plan or author theirs, the rest carry it.
export function ideaSlug(entry: CycleIdea): string {
  return entry.idea.kind === 'new_article'
    ? ((entry.planned_slug ?? entry.idea.slug) as string)
    : (entry.idea as { slug: string }).slug;
}

export function buildUpdateBlock(
  cycleId: string,
  ideas: CycleIdea[],
  boundHash: string | null
): { cycle_id: string; ideas: CycleIdea[]; bound_body_sha256: string | null } {
  return { cycle_id: cycleId, ideas, bound_body_sha256: boundHash };
}

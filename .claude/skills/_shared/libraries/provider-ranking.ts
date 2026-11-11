// Shared provider-ranking library: the one definition of the dossier's
// ranking-evidence rule. rankableProviderNames decides which providers owe an
// evidence entry under the criterion (google_rating needs a rating,
// google_review_count needs a count, any other criterion needs everyone),
// compareRanked is the evidence sort (value under direction, then review
// count descending on google_rating ties with a missing count as -Infinity,
// then name), and checkProviderRanking returns a reason string for the first
// violation found or null when the rule holds. Callers keep their own
// envelopes: each prefixes or maps the reason into its own error path.

export interface RankingProviderLike {
  name: string;
  google_rating: { value: number } | null;
  google_review_count: { value: number } | null;
}

export interface RankingEvidenceEntry {
  provider: string;
  value: number;
}

export interface RankingLike {
  criterion: string;
  direction: 'desc' | 'asc';
  evidence: RankingEvidenceEntry[];
  order: string[];
}

export function rankableProviderNames(providers: readonly RankingProviderLike[], criterion: string): string[] {
  if (criterion === 'google_rating') {
    return providers.filter((p) => p.google_rating !== null).map((p) => p.name);
  }
  if (criterion === 'google_review_count') {
    return providers.filter((p) => p.google_review_count !== null).map((p) => p.name);
  }
  return providers.map((p) => p.name);
}

export function compareRanked(
  left: RankingEvidenceEntry,
  right: RankingEvidenceEntry,
  direction: 'desc' | 'asc',
  secondary: (provider: string) => number
): number {
  const primary = direction === 'desc' ? right.value - left.value : left.value - right.value;
  if (primary !== 0) return primary;
  const tie = secondary(right.provider) - secondary(left.provider);
  if (tie !== 0) return tie;
  return left.provider.localeCompare(right.provider);
}

export function checkProviderRanking(providers: readonly RankingProviderLike[], ranking: RankingLike): string | null {
  const names = providers.map((p) => p.name);
  const seen = new Set<string>();
  for (const entry of ranking.evidence) {
    if (!names.includes(entry.provider)) {
      return `evidence for unknown provider ${entry.provider}`;
    }
    const key = entry.provider.toLowerCase();
    if (seen.has(key)) {
      return `duplicate evidence for ${entry.provider}`;
    }
    seen.add(key);
  }
  const expected = rankableProviderNames(providers, ranking.criterion);
  if (seen.size !== expected.length || !expected.every((n) => seen.has(n.toLowerCase()))) {
    return 'evidence must have exactly one numeric entry per rankable provider';
  }
  for (const entry of ranking.evidence) {
    if (!Number.isFinite(entry.value)) {
      return `evidence value for ${entry.provider} is not finite`;
    }
  }
  const order = ranking.order;
  if (new Set(order.map((n) => n.toLowerCase())).size !== order.length) {
    return 'ranking.order has duplicates';
  }
  if ([...order].sort().join('\n') !== [...names].sort().join('\n')) {
    return 'ranking.order is not a permutation of provider names';
  }
  const secondary = (provider: string): number => {
    if (ranking.criterion !== 'google_rating') return 0;
    const count = providers.find((p) => p.name === provider)?.google_review_count;
    return count === null || count === undefined ? Number.NEGATIVE_INFINITY : count.value;
  };
  const sorted = [...ranking.evidence].sort((a, b) => compareRanked(a, b, ranking.direction, secondary));
  const expectedOrder = [...sorted.map((e) => e.provider), ...order.filter((n) => !seen.has(n.toLowerCase()))];
  if (order.join('\n') !== expectedOrder.join('\n')) {
    return 'ranking.order does not equal evidence sorted under direction';
  }
  return null;
}

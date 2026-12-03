// selectSwapCandidates (brief done-criteria 1-5): pass 1 exact capacity
// matching gives every idea a candidate whenever an assignment exists, with a
// site already carrying a URL spending no capacity and no two ideas of one
// site sharing a candidate (including pending ideas); pass 2 extends lists
// round-robin from leftover capacity; exhausted ideas report per-filter
// counts.
import { describe, expect, test } from 'bun:test';
import {
  admitDilutorUrls,
  projectedDilutorTally,
  type DilutorTally,
} from '../../arch-plan-satellite-network/scripts/dilutor-contract';
import {
  groupCitingPages,
  repeatsRejectedCandidates,
  selectSwapCandidates,
  type CitingPage,
  type SwapCandidateIdea,
} from '../scripts/dilutor-opener';

const U = 'https://u.example/u';
const V = 'https://v.example/v';
const A = 'https://a.example/a';
const B = 'https://b.example/b';
const P = 'https://p.example/p';
const Q = 'https://q.example/q';
const T = 'https://t.example/t';

function tallyOf(entries: [string, string[]][]): DilutorTally {
  const tally: DilutorTally = new Map();
  for (const [url, sites] of entries) tally.set(url, new Set(sites));
  return tally;
}

function idea(siteId: string, replaceUrl: string, eligible: string[], slugs: string[] = ['page-a']): SwapCandidateIdea {
  return { site_id: siteId, replace_url: replaceUrl, slugs, eligible, linked: new Set() };
}

// Selector list keys carry the idea's group (site, replace URL, first slug).
const keyOf = (siteId: string, replaceUrl: string, slugs: string[]): string =>
  siteId + '/' + replaceUrl + '/' + slugs[0];

describe('selectSwapCandidates', () => {
  test('d1 capacity matching: a valid assignment greedy would block gives every idea a candidate', () => {
    // P and Q each hold one free slot; s4 takes either, s5 can only take P.
    // A greedy first-come list for s4 reserves both and starves s5.
    const tally = tallyOf([[P, ['s1', 's2']], [Q, ['s1', 's2']]]);
    const ideas = [
      idea('s4', U, [P, Q]),
      idea('s5', U, [P]),
    ];
    const result = selectSwapCandidates(ideas, new Map(), tally);
    expect(result.exhausted).toEqual([]);
    expect(result.lists.get(keyOf('s4', U, ['page-a']))).toEqual([Q]);
    expect(result.lists.get(keyOf('s5', U, ['page-a']))).toEqual([P]);
  });

  test('d2 carrier reuse: a carrier site takes its URL without spending the cap slot', () => {
    // U sits on three carriers (cap) including s4; W holds one free slot;
    // X is free. Each idea has exactly one option so the matching is forced.
    const W = 'https://w.example/w';
    const X = 'https://x.example/x';
    const tally = tallyOf([[U, ['s1', 's2', 's4']], [W, ['s1', 's2']]]);
    const ideas = [
      idea('s4', V, [U]),
      idea('s5', V, [W]),
      idea('s6', V, [X]),
    ];
    const result = selectSwapCandidates(ideas, new Map(), tally);
    expect(result.exhausted).toEqual([]);
    // A carrier-bypass edge: U is offered to s4 even though the cap is full.
    expect(result.lists.get(keyOf('s4', V, ['page-a']))).toEqual([U]);
    expect(result.lists.get(keyOf('s5', V, ['page-a']))).toEqual([W]);
    expect(result.lists.get(keyOf('s6', V, ['page-a']))).toEqual([X]);
  });

  test('d3 disjoint lists: two ideas on one site, and pending ideas from earlier runs, never share a candidate', () => {
    const tally = tallyOf([[U, ['s1', 's2', 's4']], [V, ['s1', 's2', 's4']], [A, []], [B, []]]);
    // s4 saved-carries U and V; its two ideas must not overlap.
    const ideas = [
      idea('s4', U, [V, A, B]),
      idea('s4', V, [U, A, B]),
    ];
    const result = selectSwapCandidates(ideas, new Map(), tally);
    expect(result.exhausted).toEqual([]);
    const first = result.lists.get(keyOf('s4', U, ['page-a']))!;
    const second = result.lists.get(keyOf('s4', V, ['page-a']))!;
    // Pass 1 picks the carrier-reuse URLs; pass 2 round-robin splits A and B
    // so the two lists on site s4 never share a candidate.
    expect(first).toEqual([V, A]);
    expect(second).toEqual([U, B]);

    // A pending idea's candidates are off-limits to a new idea on that site.
    const tally2 = tallyOf([[A, []], [T, []]]);
    const ideas2 = [idea('s4', U, [A, T])];
    const pending = new Map([['s4', [[A]]]]);
    const result2 = selectSwapCandidates(ideas2, pending, tally2);
    expect(result2.exhausted).toEqual([]);
    expect(result2.lists.get(keyOf('s4', U, ['page-a']))).toEqual([T]);
  });

  test('d4 exhaustion: uncovered ideas report counts after each filter, all uncovered named', () => {
    // A holds one free slot and B is at cap: s2 or s4 can take A, not both,
    // so the matching uncovers s4 while s2 stays covered.
    const tally = tallyOf([[A, ['s1', 's3']], [B, ['s1', 's3', 's5']]]);
    const ideas = [
      idea('s2', U, [A]),
      idea('s4', U, [A, B]),
    ];
    const result = selectSwapCandidates(ideas, new Map(), tally);
    expect(result.lists.has(keyOf('s4', U, ['page-a']))).toBe(false);
    const exhaustedSites = result.exhausted.map((entry) => entry.idea.site_id);
    expect(exhaustedSites).toEqual(['s4']);
    const counts = result.exhausted[0].counts;
    expect(counts.eligible_on_citing_pages).toBe(2);
    expect(counts.after_linked).toBe(2);
    expect(counts.after_cap).toBe(1);
    expect(counts.after_reserved).toBe(0);
  });

  test('d5 pass 2 extends lists from leftover capacity reserving every offer', () => {
    // P and Q each hold one slot, A is free: pass 1 splits P/Q, pass 2
    // extends both lists onto A's remaining capacity.
    const tally = tallyOf([[P, ['s1', 's2']], [Q, ['s1', 's2']]]);
    const ideas = [
      idea('s4', U, [P, A]),
      idea('s5', V, [Q, A]),
    ];
    const result = selectSwapCandidates(ideas, new Map(), tally);
    expect(result.exhausted).toEqual([]);
    expect(result.lists.get(keyOf('s4', U, ['page-a']))).toEqual([P, A]);
    expect(result.lists.get(keyOf('s5', V, ['page-a']))).toEqual([Q, A]);
  });

  test('dilutor-page-groups: two groups of one site and URL key separately and get disjoint lists', () => {
    const tally = tallyOf([[A, []], [B, []]]);
    const ideas = [
      idea('s4', U, [A, B], ['page-a', 'page-c']),
      idea('s4', U, [A, B], ['page-b']),
    ];
    const result = selectSwapCandidates(ideas, new Map(), tally);
    expect(result.exhausted).toEqual([]);
    const first = result.lists.get(keyOf('s4', U, ['page-a']))!;
    const second = result.lists.get(keyOf('s4', U, ['page-b']))!;
    expect(first).toEqual([A]);
    expect(second).toEqual([B]);
  });
});

// groupCitingPages (dilutor-page-groups): each citing page joins the first
// earlier group whose filtered intersection with it stays non-empty, else
// starts one; the page's filtered set drops replace_url, URLs already linked
// on the page and URLs the site may not newly take.
describe('groupCitingPages', () => {
  const page = (slug: string, eligible: string[], linked: string[] = []): CitingPage =>
    ({ slug, eligible, linked: new Set(linked) });

  test('first-fit over filtered sets: {A},{B},{A} forms [a,c] and [b]', () => {
    const groups = groupCitingPages(
      's4',
      U,
      [page('page-a', [U, A]), page('page-b', [U, B]), page('page-c', [U, A])],
      new Map()
    );
    expect(groups.map((group) => group.slugs)).toEqual([['page-a', 'page-c'], ['page-b']]);
    expect(groups[0].eligible).toEqual([U, A]);
    expect(groups[1].eligible).toEqual([U, B]);
  });

  test('a shared candidate keeps one group; linked and cap-rejected URLs leave the filtered set', () => {
    // {A,B} and {A,C} with A linked on page-a: filtered {B} vs {A,C} split.
    const split = groupCitingPages(
      's4',
      U,
      [page('page-a', [U, A, B], [A]), page('page-b', [U, A, 'https://c.example/c'])],
      new Map()
    );
    expect(split.map((group) => group.slugs)).toEqual([['page-a'], ['page-b']]);
    // The idea's linked set is the union over its group members.
    expect([...split[0].linked]).toEqual([A]);

    // Both pages share A and B unlinked: one group.
    const shared = groupCitingPages(
      's4',
      U,
      [page('page-a', [U, A, B]), page('page-b', [U, A, B])],
      new Map()
    );
    expect(shared.length).toBe(1);
    expect(shared[0].slugs).toEqual(['page-a', 'page-b']);

    // A at cap for s4 elsewhere: pages sharing only A split.
    const capped = groupCitingPages(
      's4',
      U,
      [page('page-a', [U, A]), page('page-b', [U, A, B])],
      tallyOf([[A, ['s1', 's2', 's3']]])
    );
    expect(capped.map((group) => group.slugs)).toEqual([['page-a'], ['page-b']]);

    // ...but A already carried by s4 stays takeable, keeping one group.
    const carried = groupCitingPages(
      's4',
      U,
      [page('page-a', [U, A]), page('page-b', [U, A, B])],
      tallyOf([[A, ['s1', 's2', 's4']]])
    );
    expect(carried.length).toBe(1);
  });

  test('a page with no takeable candidate starts its own group', () => {
    const groups = groupCitingPages(
      's4',
      U,
      [page('page-a', [U]), page('page-b', [U, B])],
      new Map()
    );
    expect(groups.map((group) => group.slugs)).toEqual([['page-a'], ['page-b']]);
  });
});

// withdrawn-dilutor-drop criterion 4: the identical-candidates refusal never
// fires for an idea whose replace_url is withdrawn — the predeploy rerun that
// opens the replacement idea treats the withdrawal as a fresh lane, while a
// non-withdrawn repeat keeps refusing.
describe('repeatsRejectedCandidates withdrawal exemption', () => {
  const rejectedEntry = (replaceUrl: string) => ({
    cycle_id: 'cycle-1',
    idea: { kind: 'dilutor_refresh' as const, idea_id: 'idea-rej', replace_url: replaceUrl, candidate_urls: [A, B], slugs: ['page-a'] },
    outcome: { status: 'rejected' },
  });

  test('a non-withdrawn repeat refuses; the same repeat with replace_url withdrawn does not', () => {
    const existing = [rejectedEntry(U)];
    const idea = { replace_url: U, slugs: ['page-a'], candidate_urls: [A, B] };
    expect(repeatsRejectedCandidates(existing, idea, ['page-a'])).toBe(true);
    expect(repeatsRejectedCandidates(existing, idea, ['page-a'], new Set([U]))).toBe(false);
    // A different replace_url is unaffected by the exemption set.
    expect(repeatsRejectedCandidates(existing, idea, ['page-a'], new Set([V]))).toBe(true);
    // The non-withdrawn behavior is unchanged when the set is passed.
    expect(repeatsRejectedCandidates(existing, { ...idea, candidate_urls: [A] }, ['page-a'], new Set([U]))).toBe(false);
  });
});

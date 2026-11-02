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
  selectSwapCandidates,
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

function idea(siteId: string, replaceUrl: string, eligible: string[]): SwapCandidateIdea {
  return { site_id: siteId, replace_url: replaceUrl, eligible, linked: new Set() };
}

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
    expect(result.lists.get('s4/' + U)).toEqual([Q]);
    expect(result.lists.get('s5/' + U)).toEqual([P]);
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
    expect(result.lists.get('s4/' + V)).toEqual([U]);
    expect(result.lists.get('s5/' + V)).toEqual([W]);
    expect(result.lists.get('s6/' + V)).toEqual([X]);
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
    const first = result.lists.get('s4/' + U)!;
    const second = result.lists.get('s4/' + V)!;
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
    expect(result2.lists.get('s4/' + U)).toEqual([T]);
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
    expect(result.lists.has('s4/' + U)).toBe(false);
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
    expect(result.lists.get('s4/' + U)).toEqual([P, A]);
    expect(result.lists.get('s5/' + V)).toEqual([Q, A]);
  });
});

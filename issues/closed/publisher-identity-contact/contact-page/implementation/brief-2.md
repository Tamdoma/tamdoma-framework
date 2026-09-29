# Brief 2: planner allocation and pool sizing

## 1. Goal

Allocate contact slugs and variant pairs per site without replacement with peer reservation, and size the contact pool to the network sum. Plan D1, D2, D11.

## 2. Numbered acceptance criteria

1. network-plan pre-scans every read-only peer sitemap, reserving peer contact slugs and peer contact pairs (from contact entries); peers without them contribute nothing.
2. Affected sites draw one contact slug each without replacement from the niche contact pool in config order under the network seed; each draw passes into the sitemap step via `GenerateInput.contact_slug`.
3. Affected sites draw one pair each without replacement from `contactPairs()` in config order under the network seed; each passes via `GenerateInput.contact_pair`.
4. Missing contact pool halts CONTACT_POOL_MISSING; short pool halts CONTACT_POOL_TOO_SMALL; both name pool path, required count, available count.
5. Network larger than the pair count halts naming both numbers.
6. Same inputs rerun to same slugs and pairs.
7. Update plans on existing networks pass existing sitemaps through unchanged (no new contact allocation for recorded sites).
8. build-pools sizes the contact pool to the sum of contact pages across the network (one per site).
9. Changed tests pass.

## 3. Read-first list

- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` (peer pre-scan near lines 560-600, identity reservation as the pattern)
- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` (GenerateInput options from brief 1)
- `.claude/skills/arch-discover-providers/scripts/build-pools.ts` (pool sizing)
- `.claude/workspaces/seo/satellite-network/lib/satellite-vocabulary.ts` (contactPairs from brief 1)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Pattern to copy: the identity_id peer reservation and retry in network-plan.

## 4. Change list and needed interfaces

Owned paths (this unit only):

- `arch-plan-satellite-network/scripts/network-plan.ts`
- `arch-discover-providers/scripts/build-pools.ts`

Prerequisites: brief 1 landed (GenerateInput.contact_slug, GenerateInput.contact_pair, contactPairs, sitemap contact_pair field). No shared test resource. Consumed pins verbatim from brief 1:

- `contactPairs(): ContactPair[]` ordered; key pairs as `profile:layout` for reservation sets.
- Peer reservation reads peer `03-ia/sitemap.json` contact entries only (slug plus contact_pair); no brief reads.
- Draws use the existing network seeded random in config order; affected-site draws exclude reserved plus earlier draws.

## 5. Do-not, reasons and exceptions

- Do not touch generate-sitemap, vocabulary, content, schema mapping, or renderer files. Reason: other briefs own them. Exception: none.
- Do not change the update drift guard semantics; recorded sites pass through. Reason: locked scope is newly planned networks. Exception: none.
- Do not widen the reservation set between draw and redraw (seed-fed blacklist lesson). Reason: widening changes the pick and trips drift guards. Exception: a revised brief from B.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Restated: planner plus pool sizing only, drift guard untouched, no mid-draw widening; mismatch back to B for anything else.

## 6. Ordered steps

1. Peer pre-scan for contact slugs and pairs beside the identity pre-scan (criterion 1).
2. Contact slug draw with halts per criterion 4, slug passed into the sitemap step (criteria 2, 4).
3. Pair draw with halt per criterion 5, pair passed into the sitemap step (criteria 3, 5).
4. Determinism: draws depend only on config order, seed, pool order (criterion 6).
5. Update path review: recorded sites keep sitemaps (criterion 7).
6. build-pools contact sizing (criterion 8).
7. Run section 7 command; fix failures inside owned paths.

Advisory size: about 2 files, under 16 turns.

## 7. Commands

Run `bun install` once first in this worktree, then:

```sh
export AKROGON_BASE=f79182091c11429755a51b822ce6e0030ec5f6c5; bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-9 hold with pasted command output. No e2e artifact from this unit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

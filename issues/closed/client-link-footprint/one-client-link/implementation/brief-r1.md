# Brief R1: check.fix round 1 (review-B F1/F2 + nits)

## 1. Goal

Repair review-B findings F1 (anchor fallback emits exact_match) and F2
(shutdown rejects footer plans with appended pages), plus nits N1/N2, without
weakening criteria. Plan notes 2026-09-28 (check.fix round 1) record the two
binding corrections; this brief implements them.

## 2. Numbered acceptance criteria

- AC1 (F1): `assignSiteAnchors` never emits `exact_match`: the leftover
  fallback cycles `branded`, `partial_match`, `naked` only. Regression test
  with the review's peer-skew repro (8 sites: 2 footer + 2 home peers used
  {branded: 4}, 4 affected homes, default mix) asserting the assigned set has
  no `exact_match` (expect the placeable remainder {branded, partial_match,
  naked} + one canonical fill, order by hashOrder).
- AC2 (F2): `parseLinkPlan020` resolves `footer` plans containing link-less
  (appended) pages: link-less pages resolve with the site's footer link taken
  from a linked page; shape-reject only when no plan page carries a link.
  Regression test in `link-resolution.test.ts` (footer plan + appended
  link-less page resolves both routes; footer plan with zero linked pages
  still shape-rejects). Proof-fixture extension attempted only if dist-hash
  re-baking is tractable — else report why not (criterion 7's three-plan
  proof already stands).
- AC3 (N1 = review-A N1): `finalize-network.ts` deletes `LinkPlanDoc`, types
  `plan` as the imported 0.2.0 `LinkPlanFile`, drops the `as` cast, and
  deletes the wrong "still types the 0.1.0 producer shape" comment. Writer
  finalize tests green.
- AC4 (N2): e2e test's dead `const sweep = (): void => undefined;
  afterAll(sweep)` lines + stale comment deleted; e2e still green.

## 3. Read-first list

- `review-B.md` F1/F2 (exact repros + suggested corrections) at
  `/home/ivan/Work/infra/tamdoma/framework/issues/open/client-link-footprint/one-client-link/review-B.md`
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts`
  (`assignSiteAnchors`, fallback near `:527`)
- `.claude/skills/admin-satellite-network-decommission/scripts/link-resolution.ts`
  (`parseLinkPlan020`, `linkedSlugs020`)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the index only for a gap in this list.

## 4. Change list and needed interfaces

Owned paths:

- `arch-plan-satellite-network/scripts/network-plan.ts` (AC1 fallback only —
  do not touch the token/deficit math otherwise) + its anchor regression test
  in `arch-plan-satellite-network/test/network-plan.test.ts`.
- `admin-satellite-network-decommission/scripts/link-resolution.ts` (AC2) +
  `test/link-resolution.test.ts`.
- `write-satellite-content/scripts/finalize-network.ts` (AC3 type-only).
- `arch-plan-satellite-network/test/one-client-link-e2e.test.ts` (AC4
  line deletion only).

Key facts: `AnchorType` includes `exact_match`; footer appended pages render
the site footer link, so resolving them with it is removal-complete;
`applyDilutorSwaps` ignores its linkPlan arg (AC3 cast drop is safe).

Chunks that must land first: none (repair round; lane has everything).

## 5. Do-not, reasons and exceptions

- Do not redesign the deficit/token math: only the fallback cycle changes.
  Exception: a revised brief from B.
- Do not change shutdown behavior for home/rank or 0.1.0: footer-only fix.
  Exception: a revised brief from B.
- Do not weaken any existing assertion to green. Exception: none.
- Do not touch workspace recorded fixtures or any other skill. Exception: a
  revised brief from B.
- Return a mismatch with evidence to the plan author instead of changing scope
  or an interface; the exception is a revised brief from B authorizing that
  change.
- Restated: fallback-only, footer-only, no weakened assertions, owned paths
  only — mismatch, not improvisation, when reality disagrees.

## 6. Ordered steps

1. F1 (AC1): regression test first (red: exact assigned), then fallback fix,
   then planner tests green.
2. F2 (AC2): regression tests first (red: shape rejection), then resolution
   fix, then shutdown tests green.
3. N1 (AC3) + N2 (AC4): edits, then finalize tests + e2e green.
4. Section 7 command.

Advisory size: about 6 files, under 20 turns.

## 7. Commands

Run `bun install` once in the worktree first. Then only:

```bash
AKROGON_BASE=c52e78ff52af8cadbfbdb4ccf6bb232e6bf4a27f bun run hooks:parity && AKROGON_BASE=c52e78ff52af8cadbfbdb4ccf6bb232e6bf4a27f bun run contracts:verify
```

plus targeted `bun test ./…` paths for the planner, shutdown, finalize, and
e2e tests. Never the full suite.

## 8. Done-when, evidence and report

Done when AC1–AC4 hold with pasted command results. Limitations and unverified
criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

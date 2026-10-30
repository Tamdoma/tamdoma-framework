# Plan: copy-repair-directions

## Read first

- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — `CopyVerdictPage`, `isCopyVerdictPage`, `loadCopyVerdict`, `routeCopyVerdict` (the only code surface).
- `.claude/skills/write-satellite-content/test/verify-network.test.ts` — `writeVerdict` helper, `runVerifyOnce`, `readRepairs`, `describe('network copy review')` fixtures.
- `.claude/skills/write-satellite-content/subroutines/phases/verify.md` — Verdict and Rerun steps.
- `.claude/skills/write-satellite-content/subroutines/targeted/repair-paragraphs.md` — item resolutions list.
- `.claude/skills/write-satellite-content/subroutines/shared/cross-site-copy-rule.md` — single rule source the docs point at, never restate.
- `.claude/skills/_shared/scripts/gate-repairs.ts` — `emitRepairs`: a `halt` findings doc writes no `repairs.json`.
- `learnings/LESSONS.md` — write leaf artifacts in the registered checkout, not the worktree (done: this file lives there); `bun install` required before any check in this worktree.

## Decisions

- D1. `CopyVerdictPage` gains `direction?: string`. `isCopyVerdictPage` accepts a member with no `direction` key or a string `direction`; a present non-string `direction` (number, object, null) keeps the verdict INVALID as wrong shape. A string is parsed; the empty/whitespace question is D3.
- D2. The non-empty requirement is enforced in `routeCopyVerdict` after routing is computed: first pass computes the routed members exactly as the existing loop does (evidence-covered member in an affected site — unknown pages already throw; peer members are skipped), second pass throws `haltErr('COPY_VERDICT_INVALID: finding routes to <site>/<slug> without a direction')` for the first routed member whose `direction` fails D3, naming the page's `site_id/slug` unit id. Items and repair briefs are written only after the check, so an invalid verdict leaves no `repairs.json` and no repair briefs (emit resolves `halt` to no envelope).
- D3. "Non-empty" means a string that trims to non-empty. A whitespace-only direction carries no target; it rejects like a missing one.
- D4. The routed member's `direction` is appended raw to its `cross_site_copy_review` item detail as ` direction: ` + direction text. Raw append, not `JSON.stringify`: the criterion requires the item to carry the text verbatim, and JSON quoting would alter inner quotes. Distinct from the repair brief's `direction` field, which stays the editorial direction — no name collision, different carrier (item text vs brief field).
- D5. Docs edits, one line each of contract: `verify.md` Verdict step gains `direction` in the `pages` example and a sentence stating the judge writes a distinct structure and shapes to avoid per page it routes a repair to (residual/unrouted members need none); Rerun step states a missing direction on a routed page rejects as `COPY_VERDICT_INVALID` naming the page. `repair-paragraphs.md` `cross_site_copy_review` entry gains: follow the verdict's direction for this page, in the site's own voice. No restatement of `cross-site-copy-rule.md`.
- D6. One wave, one unit (serial-solo): four touched surfaces, the test commit must land before the code change, and the doc lines are one-paragraph edits inside the same review surface. No workers.

No credential is named by the design; `akrogon status` reports no `Missing:` env names — no operator blocker.

## Units and waves

| Wave | Unit | Owned paths | Lands after |
|------|------|-------------|-------------|
| 1 | U1 (A itself, serial-solo) | `.claude/skills/write-satellite-content/scripts/verify-network.ts`, `.claude/skills/write-satellite-content/test/verify-network.test.ts`, `.claude/skills/write-satellite-content/subroutines/phases/verify.md`, `.claude/skills/write-satellite-content/subroutines/targeted/repair-paragraphs.md` | — |

Doc impact: `phases/verify.md` (judge contract), `targeted/repair-paragraphs.md` (writer contract). No agent doc affected.

## Criterion proofs

Boundary for C1/C2: `verify-network.ts` routing — verdict file in `00-network/`, `repairs.json` envelope out. Before: every affected member gets a `cross_site_copy_review` item with passages only. After: routed members need a direction, the item carries it. Product failure caught: parallel rewriters converge on a third shared shape because the verdict's distinct targets never reach them (issue #505).

Proof runner: `bun run test:satellite-content` (exists at AKROGON_BASE, package.json:130), run by the implementer; merge verify replays it. `checks.cheap` does not cover it (design-carried fact). Size: minutes. Rerun trigger: any change to `verify-network.ts` verdict parsing/routing, the test file, or the fixture helpers it uses; the whole suite is the replay, no recorded-output layer — inputs are hand-written verdict JSON. No restart boundaries (no slow run).

### C1 — missing direction on a routed page rejects, naming the page; present directions accept; unrouted members need none

- Test: `copy verdict direction: a routed page without a non-empty direction is invalid naming the page` in `verify-network.test.ts`. Fixture: one affected site, pages p1+p2 routed by one finding; runs assert — (a) no `direction` → exit 1, `VERIFY_COPY_VERDICT_INVALID`, stderr contains `site-1/p1`, no `repairs.json`, no `briefs/repairs` dir; (b) `direction: '   '` → same rejection (D3); (c) `direction: 5` → same rejection (D1 wrong-shape); (d) `verdict: 'pass'` + `findings: []` → exit 0, `repairs: []`.
- Command: `akrogon run-check --name <label> -- bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t 'copy verdict direction'`; full-criterion proof `bun run test:satellite-content`.
- Condition checks (decision → condition → case or traced reason):
  - D2 scope → "direction required exactly for members that receive a repair": case = V1 temp edit demanding `direction` on every finding member (peers included) makes the T2 acceptance run red on `peer-9` — recorded below; discarded.
  - D3 boundary → "non-empty": case = V2 temp edit testing `=== ''` only accepts `'   '`; T1 sub-case (b) goes red — recorded; discarded.
  - D2 message → "naming the page": case = V4 temp edit throwing without the unit id makes T1's `toContain('site-1/p1')` red — recorded; discarded.
  - D1 shape → "present non-string rejects": T1 sub-case (c) is naturally red pre-implementation (nothing checks `direction`), shown with T1's first red run.
  - Ordering → "reject before any repair/brief writes": T1's `!existsSync(repairsPath)` and `!existsSync(briefs/repairs)` assertions; red only if writes precede the check — cannot break under D2 since the throw runs in `routeCopyVerdict` before the brief/envelope loops, same invocation.
- Red evidence (committed test file, product code absent): `check direction-criterion-tests-red: 1` — T1 fails `missing direction` (exit 0, accepted without a direction); T2 fails `toContain(p1Direction)` (item carries passages only). `implementation/check-direction-criterion-tests-red-1793322660384-3544180.log`.
  - V1 (all members need direction): `check v1-direction-on-peers: 1` — acceptance run exit 1, `VERIFY_COPY_VERDICT_INVALID: member lacks direction: peer-9/q1`. `implementation/check-v1-direction-on-peers-1793322676738-3544552.log`. Edit discarded.
  - V2 (`=== ''` only): `check v2-empty-only-direction: 1` — whitespace `'   '` accepted, blank case exit 0. `implementation/check-v2-empty-only-direction-1793322686161-3544754.log`. Edit discarded.
  - V4 (rejection without page): `check v4-reject-without-page: 1` — `VERIFY_COPY_VERDICT_INVALID: routed member lacks a direction`, assertion `toContain('site-1/p1')` fails. `implementation/check-v4-reject-without-page-1793322701367-3545126.log`. Edit discarded.

### C2 — each routed repair item carries that page's direction verbatim, beside the passage detail

- Test: `copy verdict direction: routed items carry the page direction verbatim beside the passage detail` in `verify-network.test.ts`. Fixture: site-1 p1+p2 routed (distinct direction strings, one containing punctuation plus an inner double-quote to pin verbatim), peer-9 q1 member without `direction`. Asserts: exit 0; `site-1/p1` and `site-1/p2` items each start `cross_site_copy_review:`, contain the colliding-passage detail and their own direction verbatim, and do not contain the other page's direction; peer-9 briefs dir absent.
- Command: same run-check label + `bun run test:satellite-content`.
- Condition checks:
  - D4 carrier → "verbatim": case = V3 temp edit appending the finding's first member's direction to every item makes T2 red (p2's item loses its own direction, gains p1's) — recorded; discarded.
  - D4 label → "beside the existing colliding-passage detail": T2 asserts both `site-1 keeps field notes` (passage) and the direction on the same item; cannot break under D4 — the append adds to the existing detail string, no field moves.
  - D2 scope → peer member needs none: folded into T2's fixture (peer-9 carries no `direction` and the run accepts); the V1 red above is its violation case.
- Red evidence: T2 fails on `toContain(p1Direction)` in the criterion-tests-red run above (direction absent from the item). V3 (first member's direction appended to every item, JSON-quoted): `check v3-wrong-member-direction: 1` — fails on p1 with the direction escaped (`\"one visit\"`) and p2 carrying p1's direction, so a wrong-member copy and any quoting transform are both caught. `implementation/check-v3-wrong-member-direction-1793322694252-3544909.log`. Edit discarded.

### C3 — both docs state the direction contract

- Observation: `subroutines/phases/verify.md` states the judge writes a distinct structure and shapes to avoid per routed page; `subroutines/targeted/repair-paragraphs.md` tells the page writer to follow the verdict direction in the site's own voice. Agent-judged meaning by check.review; the mechanical floor is `grep -n 'direction: "' .claude/skills/write-satellite-content/subroutines/phases/verify.md && grep -n 'direction' .claude/skills/write-satellite-content/subroutines/targeted/repair-paragraphs.md` (red today on the first command — the verdict JSON has no `direction` key yet). Size: seconds. Rerun trigger: either doc edited.
- Product failure caught: judge and writer contracts drift from the script contract — judge omits directions (verdicts reject) or writer ignores them (convergence returns).
- No test asserts prose meaning (lesson 2026-10-01: no exact-prose assertions); review judges the wording.

## Notes for review

- `verify.md`'s `inputs`/`outputs` frontmatter is untouched; only procedure prose and the verdict example change.
- Design note: "directions are per-finding data in the verdict" — `cross-site-copy-rule.md` stays the single rule source; the docs point at it, never restate it.

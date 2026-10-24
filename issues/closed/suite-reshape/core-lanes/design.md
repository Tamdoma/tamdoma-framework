# Design: core-lanes

## Binding decisions, verbatim

### lanes (chart issues/chart/suite-reshape/forks/lanes.md)

Operator 2026-10-19: "1a | 2a | 3 - explain why in another chart? What's the catch?" (answered the plain-language round 3 after three "elid").

- 1a: meta-content-coverage becomes its own core member. The rest-b remnant becomes two lists balanced by measured post-fix duration, with the emdash-kit unit→e2e pair kept together in one list. Estimate: about 7.7 → 4.4 min after capture sharing.
- 2a: separate framework leaves in order: capture sharing first (no dependency), then session transport if kept here (blocked-by the blepsis leaf), then lanes last, balanced from the earlier leaves' merge logs.
- 3a (operator "3a", 2026-10-19, after asking why and what the catch is): the blepsis session transport leaves this chart. Fork spawn-cost and its slot notes moved to chart [capture-session](../../capture-session/CHART.md), queued last. Reason: after 1a it saves about 0 s of merge wall time (at most about 1 s through rest-a, B transport check), and its setup would hold this chart's handoff. Catch accepted: the waste stays until that chart runs, and the real-site gain is unmeasured. This chart keeps two framework leaves: capture sharing first, lanes last. B and C checked the count before recording (slots/transport-check-B.md, -C.md).

Binding avoidance mechanisms (1a): a lane move stays only if the merge verify is green and shorter; a red seen only under the new parallelism drops that move or is fixed at its source, never retried or relaxed; fast keeps running before core; lane times are recorded, with no ceiling.

Agreed findings carried (A,B,C): meta moves whole to one direct core member; fast stays before core; regrowth is recorded from existing logs, with no ceiling and no new collector. A demonstrated isolation defect can be fixed at its source and the repaired move rechecked (B). Practitioner basis: Buildkite and Playwright sharding docs (duration-balanced splits; the slowest lane sets the wall).

Foreclosed: meta kept in rest-b (rest-b stays the slowest lane at about 6.5 min); meta split by test file (more script names for no gain once it is shorter than the remnant); the remnant as one list (leaves about 0.8 min per merge); heavy members moved out one by one (A, conceded: same gain at best, more processes); fast run beside core (a cheap red would pay for a full core run, and hooks:selftest slows under browser load); a duration ceiling (host load becomes false reds).

### capture-cost (chart issues/chart/suite-reshape/forks/capture-cost.md)

Exclusion: capture-cost 1a and 2a (storefront capture sharing, both widths) and their mechanisms are owned by leaf `capture-share`. This leaf changes no test assertion and no capture code. capture-cost 3b was superseded by lanes 3a.

### Standing design

Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.

Interpretation for this leaf: the product is the verify layout in `package.json`. Its proof is the existing lane guards, run directly as the leaf's own tests (they belong to the merge suite, not to the repo's blocking `checks`), plus two measured core runs on the same host (base and after) recorded in the report. No new collector, runner or ceiling is built. Lane guards must read `package.json` and assert the property, such as each script reached once or the emdash pair in one lane in order. Where a guard keeps a hand-written lane list, it is changed to cover the new lane, preferably by deriving the lanes from core rather than extending the hand list. A red that appears only under the new layout is a found isolation bug. It gets a fail-first test in the owning code's own tests, or the move is undone.

## Leaf architecture

Owned surfaces:
- `package.json` scripts `framework:verify:core`, `framework:verify:rest-b` and one new lane alias with the `framework:verify:rest` prefix (for example `framework:verify:rest-c`).
- `.claude/hooks/tests/playback-lane.test.ts`: its playback-proof test checks `test:playback-probe` against a hand-written lane list (fast, rest-a, rest-b), which must cover the new lane.

Naming constraint (B): the balanced group that contains `test:backlink-promotion-map` keeps the name `framework:verify:rest-b`, and the other group takes the new name. Swapping names changes no duration or order. `.claude/skills/test-audit-backlink-portfolio/test/promotion-map.test.ts` pins `test:backlink-promotion-map` to `framework:verify:rest-b` in its "smoke-promotion.ts is deleted and its package lane replaced" test and so stays unchanged. The emdash rule accepts either rest-prefixed group.

Current shape (read 2026-10-19, package.json):
- `framework:verify` = guard wrapper around `run-verify-stages.ts`, stages fast then core. Its exact body is pinned by verify-aliases.test.ts and does not change.
- `framework:verify:core` = `bun run --parallel --no-exit-on-error` with 10 members, including rest-a and rest-b.
- `framework:verify:rest-b` = `bun run --sequential --no-exit-on-error` with 45 members. `test:meta-content-coverage` is member 33, `test:backlink-promotion-map` is member 29, and `test:emdash-kit` comes before `test:e2e:emdash-kit`.
- Bun's `--parallel` and `--sequential` output prefixes each member's lines with its lane and member and prints `Done in <t>` per member, so a core run log gives per-member times.

Consumers of the changed layout and what they rely on:
- `.claude/hooks/tests/verify-aliases.test.ts`:
  - Exactly-once across core lane roots, via `directTokens` of core: holds if each moved member appears in exactly one root.
  - Closure preservation against the base `package.json`: holds if no base script or test file is dropped.
  - No test file under two core scripts.
  - The emdash rule finds lanes by `startsWith('framework:verify:rest')`, so the new lane name must keep that prefix, and the pair must stay in one lane with unit first.
- Base reference, settled (B,C): verify-aliases reads `process.env.AKROGON_BASE ?? 'HEAD'` via `git show <ref>:package.json`. After the layout change is committed, HEAD compares the new layout with itself and proves nothing. The leaf runs its guard proof through akrogon's existing `run-check` path, which computes the tracked-branch merge-base and injects `AKROGON_BASE` (akrogon `src/run-check.ts`, `src/config.ts`), or sets `AKROGON_BASE` to the leaf's base commit explicitly. No guard-code change or new base helper is needed.
- `.claude/hooks/tests/playback-lane.test.ts`: covered above as an owned surface.
- `.claude/hooks/tests/run-with-root-state-guard.test.ts`, settled (B,C): its "framework core runs the parallel lanes without chained wrappers" test checks only the `--parallel --no-exit-on-error` prefix, no `&&` and no public wrapper or guard tokens. It names no members. Its `framework:verify:core not_run` expectation belongs to a temporary fixture. A new direct member and a new lane satisfy it unchanged.
- `.claude/skills/test-audit-backlink-portfolio/scripts/test/merge-wiring.test.ts`, settled (B,C): it follows `bun run` members recursively from `framework:verify` and asserts six scripts are reached. It has no lane membership expectation.
- `.claude/workflow/scripts/contracts-verify.ts` `reachableScriptNames` follows `bun run` tokens from `framework:verify` with no prefix matching, so a new lane is reached by construction.
- `.claude/hooks/tests/scratch-root-inventory.test.ts` (B): its `expandScripts` pattern accepts `--sequential` and `--no-exit-on-error` but not `--parallel`, and its seed is the parallel `framework:verify:core`, so expansion stops at core. It does not cover the existing rest lanes or the new one today. This is an existing blind spot that this leaf neither causes nor repairs. Recorded here, not claimed as coverage.

Open for the plan: the new lane's exact name, within the `framework:verify:rest` prefix.

Exclusions:
- `framework:verify`, `framework:verify:fast` and `framework:verify:rest-a` are unchanged. rest-a as the possible next slowest lane is a later chart.
- The duplicate `test:backlink-promotion-map` run in cheap stays (chart Off route: removing a test invocation is outside the lock).
- The scratch-root-inventory `--parallel` blind spot is not repaired here.
- Capture code, page-measure and the blepsis transport belong to `capture-share` and chart capture-session.

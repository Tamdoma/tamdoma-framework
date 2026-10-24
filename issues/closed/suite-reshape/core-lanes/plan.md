# Plan: core-lanes

Debate: off (`debate: "no"`). Synthesized directly from brief + design + live surfaces.
Leaf base: `23fc28a6a` (capture-share merged). Worktree: `/home/ivan/.akrogon/worktrees/framework/core-lanes`.

## Decisions

- D1 — New lane name: `framework:verify:rest-c` (answers the design's only open question; keeps the `framework:verify:rest` prefix required by the emdash rule and the playback guard).
- D2 — `test:meta-content-coverage` moves whole to a direct member of `framework:verify:core`, appended as the last token. No split, no new test script.
- D3 — Split method: longest-processing-time greedy over per-member `Done in` times from the capture-share merge verify at this exact base (run `463c380d`, `check-verify-1792424129133-741086.log`, `verify-stage framework:verify:core wall_time=417.8s`). `test:emdash-kit`+`test:e2e:emdash-kit` are fused as one 83.45s item so they land in one lane with unit first. Within each lane, members keep their base rest-b order.
- D4 — The lane containing `test:backlink-promotion-map` keeps the name `framework:verify:rest-b` (locked naming constraint; promotion-map.test.ts stays unchanged). The other lane is `framework:verify:rest-c`.
- D5 — Assignment from the measured times (remnant total 257.9s, target ≈129s per lane):
  - `framework:verify:rest-b` (≈129.0s), in order: `test:sb-offer-privacy test:sb-mpa-meta test:action-check test:e2e:hero-small-h1 test:e2e:action-activation test:version-migration test:variant-parity test:cf-domain-purchase test:migrate-deploy-workers:typecheck test:sb-cf-domain-meta test:sb-lens-meta test:backlink-coverage test:backlink-validation-fixtures test:backlink-promotion-map test:backlink-pull-rebuild test:backlink-pack-selection test:offer-import-gate test:offer-tracking test:verify-spec-contracts test:technical-page-inventory`
  - `framework:verify:rest-c` (≈129.0s), in order: `test:sb-offer-reservation test:sb-offer-scoping test:sb-pattern-page-url test:sb-pitch-selftests test:sb-bootstrap-image-slots test:emdash-kit test:e2e:emdash-kit test:hero-check test:mpa-navigation test:lead-trigger test:remote-image test:cf-pages-deploy test:cf-workers-setup test:sb-offer-reporting test:backlink-single-cohort-benchmark test:backlink-analysis-completion test:ecommerce-coverage test:stem-sampling test:data-led-pr-campaign test:journey-diffusion test:backlink-kit-smoke test:proper-noun-consistency test:cast-draft-changelog test:invariant-adherence`
- D6 — `package.json` edits only: `framework:verify:core` gains `test:meta-content-coverage` and `framework:verify:rest-c`; `framework:verify:rest-b` is replaced by its new member list; `framework:verify:rest-c` added next to it. `framework:verify`, `framework:verify:fast`, `framework:verify:cheap`, `framework:verify:rest-a` untouched.
- D7 — The playback-proof guard enumerates lanes from core members (already committed, see below), so `rest-c` is covered by construction rather than by extending a hand list.
- D8 — Verification scope: the leaf's own test files plus the configured `checks.cheap` and `merge_checks.verify`. No extra suite, no merge_checks additions the brief does not name.
- D9 — Expected result after the change: parallel members become rest-a 205.9s (new slowest), meta 159.9s, rest-b ≈129s, rest-c ≈129s, cf-workers-deploy 108.4s, playback-probe 106.6s, others <76s. Core wall should drop from 417.8s toward ≈205–210s. A member red only under the new layout is an isolation bug: fix at source or move back, never rerun-until-green.

## Read-first

- `package.json` lines 174–178 (verify stage/lane scripts).
- `.claude/hooks/tests/verify-aliases.test.ts` (planned tests + existing lane invariants).
- `.claude/hooks/tests/playback-lane.test.ts` (playback-proof lane coverage).
- `issues/open/suite-reshape/capture-share/implementation/check-verify-1792424129133-741086.log` (base run: per-member `Done in` times, `verify-stage` wall lines).
- `.claude/hooks/tests/run-with-root-state-guard.test.ts` (parallel-runner guard — passes unchanged, confirmed by design).
- `.claude/skills/test-audit-backlink-portfolio/test/promotion-map.test.ts` (pins `test:backlink-promotion-map` to `rest-b` — unchanged).
- Design-named blind spot, recorded not repaired: `scratch-root-inventory.test.ts` `expandScripts` does not expand `--parallel`, so sequential lanes inside core were never covered by it.

## Needed interfaces

None. The product is `package.json` script membership; consumers read scripts by name through `reachableScriptNames`/`directTokens`, which already handle a new lane.

## Units and waves

Single unit, serial-solo (A implements directly, no workers):

- U1 — `package.json`: apply D2/D5/D6. Owned paths: `package.json`. Shared test resources: none. Prerequisites: none.

Every wave holds exactly one unit → serial-solo run per the implement-issue rule.

## Planned tests (already written, committed before product code)

Commit `7dc26f5b0` on branch `core-lanes`:

- `.claude/hooks/tests/verify-aliases.test.ts`, new tests:
  1. `test:meta-content-coverage is a direct core member reached from no rest lane` — criterion 1.
  2. `the rest-b remnant is two sequential rest lanes and rest-b keeps backlink-promotion-map` — criterion 2.
  3. `the layout adds exactly framework:verify:rest-c and drops no script name` — criterion 3 (only-new-script-name clause).
- `.claude/hooks/tests/playback-lane.test.ts`: lane list in `the playback proof is its own framework:verify:core member, once` now derives from `framework:verify:fast` + core members with the `framework:verify:` prefix — covers `rest-c` automatically (criterion 3 playback clause).

Red evidence:

- `check verify-aliases-criteria: 1` — `implementation/check-verify-aliases-criteria-1792424379427-1805301.log`: 3 new tests red on base (`meta` reached via rest-b and absent from core; remnant in one lane; `rest-c` absent), 17 existing tests pass. Run through `akrogon run-check`, which injects `AKROGON_BASE` (merge-base), so base reads are real.
- `check playback-lane: 0` — `implementation/check-playback-lane-1792424381609-1824679.log`: derived-list guard green on base (its proof is structural — the enumerated lane set includes every lane core names).
- `check playback-lane-broken: 1` — `implementation/check-playback-lane-broken-1792424405720-1862814.log`: deliberate break (added `test:playback-probe` to `framework:verify:rest-b`, reverted uncommitted) turns the derived-list guard red, proving the guard fails when the probe reaches a rest lane, `rest-c` included.

## Done-criteria → proof map

C1 (meta direct core member, in no sequential rest lane):
- Observation: parsed `package.json` membership at the real boundary (script token lists). Before: meta absent from core tokens, present in rest-b. After: in core tokens once, in zero `framework:verify:rest*` lanes. Catches: meta left behind in a lane, or moved into a non-member script.
- Command: `akrogon run-check --name verify-aliases -- bun test ./.claude/hooks/tests/verify-aliases.test.ts` (test 1). Size: seconds. Rerun trigger: any `package.json` script edit or new lane.

C2 (remnant in two sequential `framework:verify:rest*` lanes; `rest-b` keeps `test:backlink-promotion-map`; balanced; emdash pair together in order):
- Observation: membership union/dedup of the two lanes equals base rest-b minus meta; both bodies start `bun run --sequential --no-exit-on-error`; promotion-map membership; emdash unit index < e2e index in the same lane. Catches: dropped member, wrong runner flag, name swap, pair split.
- Commands: `bun test ./.claude/hooks/tests/verify-aliases.test.ts` (tests 2 + existing `emdash-kit unit and e2e stay in one lane in order`); `bun test ./.claude/skills/test-audit-backlink-portfolio/test/promotion-map.test.ts`. Balance: per-member times table (above, from base log) recorded in the implementation report. Size: seconds. Rerun trigger: lane membership change.

C3 (same checks, same counts; exactly one lane root per member; only new script name is the lane alias; fast before core; no retry/skip/loosening; playback guard covers the new lane):
- Observation: `verify-aliases` closure-preservation test (base names/files vs current), exactly-once-per-lane-root test, no-test-file-under-two-core-scripts test, `framework:verify` body pin and red-fast-gates-core fixture tests, new script-name delta test; `playback-lane` derived-list coverage (with the recorded deliberate-break red). Catches: dropped check, duplicate run, extra new script, stage-order drift, uncovered lane.
- Commands: `bun test ./.claude/hooks/tests/verify-aliases.test.ts`, `bun test ./.claude/hooks/tests/playback-lane.test.ts`. Size: seconds. Rerun trigger: any verify script edit.

C4 (core wall lower than base on this host; both runs recorded per member):
- Observation: `verify-stage framework:verify:core wall_time=` line plus per-member `Done in` lines in run logs. Before: 417.8s at sha `23fc28a` (capture-share merge verify, `check-verify-1792424129133-741086.log`, this host). After: the leaf's own merge verify run (`merge_checks.verify`) plus, if a pre-merge sanity run is wanted, one direct `bun run framework:verify:core` run-check. Catches: the split failing to shrink the slowest lane, and (via per-member diff) a member that only slows/fails under the new layout.
- Command: `merge_checks.verify` (`bun run framework:verify` under `run-check`, log retained under `implementation/`). Size: minutes (~10–15). Rerun trigger: package.json lane change; consumers replaying the record are the implementation report table and `issues/verify-runs.jsonl`, which store the log path — no recording machinery is added.
- Restart boundary: the edit is atomic; a re-run of `framework:verify:core` is restartable from scratch with no state to rebuild.

## Report obligations

- Per-member time table used for the split (from the base log, above) and the resulting lane totals.
- Both `verify-stage framework:verify:core wall_time=` values with their log paths.

## Docs affected

None. `.claude/skills/AREA.md` says fixture suites are "wired into `framework:verify:core`", still true. No agent or human doc names lane membership.

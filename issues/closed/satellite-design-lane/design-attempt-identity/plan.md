# Plan: design-attempt-identity

## Scope

Design Q2 + Q2 correction: site handoff ids gain cycle (`-c<cycle>-r<revision>`), the plan handoff id carries a generation counter stored in `00-network/homepage-design-specs/network-plan.yaml`, and a completed generation's DONE log raises it. `pretool-skill.ts` log-collision unchanged; old logs never moved. Excluded per design: path coordinates (unit-path-authority), directions validation on the plan-admission branch (directions-revalidation).

## Decisions

- **D1.** Site id `homepage-design-<net>-<site>-c<cycle>-r<revision>`, built in `siteHandoff` from `unit.cycle`/`unit.revision` (values already computed for the spec at design-prep.ts ~:500-520); `outputs.log_path` derives from the id exactly as today. `log_path` stays `logDirRel + '/' + id + '.md'`.
- **D2.** Plan id `homepage-design-<net>-plan-<generation>`; `generation` is a number field of `00-network/homepage-design-specs/network-plan.yaml` that design-prep already writes on the plan-admission branch (`!existsSync(directionsPath)` — directions-revalidation, not this leaf, adds the invalid-directions route into the same branch). At admission, `generation` reads from the existing spec (absent or non-number → 1), then increments until the candidate id's resolved log path does not hold a DONE log. Design says raise "when the current generation's own log path holds a DONE log"; a plain `while` on the same condition also skips a DONE plan-2 log and is required by the criterion's "matches no existing log" (the DONE check must evaluate the candidate path, not only the stored generation's). No other bump trigger exists: repeated prep while the plan is outstanding finds no DONE log at the current generation path and reuses the id (staged run is already idempotent — the same spec/handoff is rewritten).
- **D3.** DONE test mirrors pretool-skill.ts:49-50: `extractFrontmatter` result ∈ {done, partial} or status ∈ {success, partial} (case-insensitive); non-existent, unreadable-frontmatter, FAILED, and running logs do not count. Implemented as a local `logIsDone` helper in design-prep.ts using `extractFrontmatter`/`isFrontmatterError` from `../../../hooks/infrastructure/frontmatter-utils` (same helpers pretool uses); the path resolves through `resolveRepoPathField` from `../../../hooks/infrastructure/paths` so `.spec/`-prefixed `logDirRel` lands under `TAMDOMA_TEST_SPEC_ROOT` in fixtures. No export, no pretool refactor.
- **D4.** `planHandoff(generation: number)` takes the resolved generation; `outputs.log_path` derives from the new id. Everything else in the plan handoff is unchanged.
- **D5.** No consumer parses the old formats — confirmed by grep: `record-homepage-chain.ts:463` and `run-satellite-live-replay.ts:988` use `/-(\d+)$/` only as a fallback revision hint (site manifest read wins; `-r<rev>` still ends in digits); `unit-outcomes.ts` (`attempt_id = handoff.id`, :453) and `pretool-skill.ts` (`outputs.log_path` opaque) treat ids opaquely; batch lane dispatches by filename. Nothing to change outside design-prep. `display-copy-<net>-<site>-1` is out of scope (not a design handoff; Q2 names plan and site design handoffs).
- **D6.** New tests extend the existing `design-prep.test.ts` fixture (`fixtureNetwork`, `run`) — same mkdtemp network + spawnSync boundary; the DONE-log seed needs a `TAMDOMA_TEST_SPEC_ROOT` env on the spawned script and a pretool spawn fixture (stub skill + blueprint copy + seated state) in the same file rather than duplicating the network fixture elsewhere. One unit, serial-solo: the product change and its proofs are one coupled surface (implement-issue's every-wave-one-unit rule).

## Read-first

- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` — `planHandoff` (:213), `siteHandoff` (:254), `logDirRel` (:80), plan-admission branch (:344-376), spec writer `writeSpec('network-plan', …)` (:348), `SiteUnit`/`unit.cycle`/`unit.revision` (:248-256, :500-520), `pruneHandoffs`/`consume`/`isConsumed` (unchanged semantics).
- `.claude/skills/design-satellite-homepage/test/design-prep.test.ts` — `fixtureNetwork`, `run`, `handoffs`, `spec` helpers; the file this leaf extends.
- `.claude/skills/design-satellite-homepage/test/repair-regressions.test.ts` — F2/F3/F5 already prove differing repair/redesign ids and byte-identical pending handoffs; C4's distinct-id assertions extend the same shape.
- `.claude/hooks/pretool/pretool-skill.ts` — DONE sets (:49-50), log-collision block (:370-415); read-only.
- `.claude/hooks/tests/pretool-skill.test.ts` — spawn fixture shape (:360-441: `CLAUDE_PROJECT_DIR`, `TAMDOMA_TEST_SPEC_ROOT`, `TAMDOMA_TEST_MODE`, stub SKILL.md, `writeWorkspaceState`), log-collision tests (:523-575).
- `.claude/workspaces/seo/satellite-network/test/chain-design-close.test.ts` — blueprint seating precedent (copy `blueprints/satellite-network-v2.md`, workspace `manifest.yaml`, `.spec/orchestrator/state.md` sentinel, phase-seated `state.md` index 9).
- `.claude/skills/_shared/scripts/unit-outcomes.ts` — `attempt_id = handoff.id` (:453), idempotence per attempt id (lesson 2026-10-18: new attempt ids per generation are what makes new work record fresh).
- `.claude/hooks/infrastructure/frontmatter-utils.ts`, `.claude/skills/_shared/libraries/repo-paths/index.ts` (`resolveRepoPathField`, `TEST_SPEC_ROOT_ENV`) — D3's dependencies.
- `issues/chart/satellite-design-lane/forks/design-lane.md` — Q2 binding + correction.
- `learnings/LESSONS.md` — 2026-10-18 outcome-store attempt-idempotence entries (new ids required for fresh outcome records and log paths).

## Needed interfaces

- `extractFrontmatter(content: string) → Record<string, unknown> | null` and `isFrontmatterError(fm) → boolean` from `hooks/infrastructure/frontmatter-utils` — same DONE evidence pretool reads.
- `resolveRepoPathField(logPathRel) → string` from `hooks/infrastructure/paths` — resolves the repo-relative declared log path under the spec root (test override-aware).
- Existing spec yaml (`loadYaml` on `homepage-design-specs/network-plan.yaml`) → `{ generation?: number }` read tolerantly; a non-number or absent field counts as generation 1 and is rewritten.

## Checklist (one wave, serial-solo)

### U1 — attempt identities in design-prep

- Owns: `.claude/skills/design-satellite-homepage/scripts/design-prep.ts`, `.claude/skills/design-satellite-homepage/test/design-prep.test.ts`.
- Shared test resource: none (mkdtemp fixtures; pretool spawned against the same temp root).
- Prerequisite: none.
- Doc surface: `design-satellite-homepage/SKILL.md` describes flow, not id formats — no doc is affected. `subroutines/units/` and `subroutines/repairs/` carry no id-format text (grep-verified). `verification-gates.json` keys on routes, not ids.

## Criterion proofs

### C1 — DONE plan-1 + legacy site logs → new ids, pretool accepts

- Observation: on one fixture network, seed spec-root logs `.spec/workspaces/seo/satellite-network/<net>/design-logs/homepage-design-<net>-plan-1.md` (frontmatter `result: DONE`) and `homepage-design-<net>-site-1-1.md` + `homepage-design-<net>-site-2-1.md` (`status: success` — legacy spelling, covering both DONE channels). Run real `design-prep.ts` (no directions) → plan handoff id `…-plan-2`, `outputs.log_path` hits no seeded file; then write `homepage-directions.json` and rerun → both site handoffs carry `…-c1-r1` ids whose log paths hit nothing. Then spawn the real `pretool-skill.ts` on each emitted handoff (copied to `/.spec/<n>.json` — absolute args resolve repo-rooted): each exits 0. Product failure caught: a new design generation reusing finished ids (#433's log-collision block).
- Test: new `test` in `design-prep.test.ts`. Fixture: `fixtureNetwork` gains `directions?: false` opt-out and `run` gains a spec-root env; the pretool spawn fixture writes `<root>/.claude/skills/design-satellite-homepage/SKILL.md` (name + `argument-kind: handoff` + `output-type: log` + `context: fork` + `model`/`effort` pin so the effort guard is exercised), copies `blueprints/satellite-network-v2.md` and the workspace `manifest.yaml`, seats `orchestrator/state.md` at `network-homepage-design` index 9 with `network_id` binding, writes `.spec/config.md` + root state sentinel — per chain-design-close/pretool-skill precedents.
- Command: `akrogon run-check --name c1-attempt-identity -- bun test .claude/skills/design-satellite-homepage/test/design-prep.test.ts`
- Size: seconds. Rerun trigger: `design-prep.ts` id/spec/log code, or `pretool-skill.ts` admission order.
- Conditions traced: (a) "log path matches no existing log" — D2's loop must evaluate the *candidate* path, not only the stored generation's; case proving it: seed DONE plan-1 **and** plan-2 logs, expect `plan-3`; a first-generation-check-then-stop implementation emits `plan-2`, which collides — red-at-base output recorded below (the natural red; the violation case itself is this seeded state, so no separate temp edit is needed to show the condition can fail). (b) "pretool admission accepts" — the emitted `outputs.log_path` is the same string the guard resolves through `resolveRepoPathField`; fixture and product share that resolver, so the assertion runs where the guard lives. (c) DONE detection accepts both channels pretool accepts: seeds cover `result: DONE` and `status: success`; a `status: partial` seeded log for `-site-3-1` extends the same case (site-3 emits `…-c1-r1`).

### C2 — repeated prep, no change → same ids and log paths

- Observation: run `design-prep.ts` twice over an unchanged fixture (plan stage: no directions; site stage: directions present, site outstanding); compare the emitted handoff documents byte-for-byte excluding nothing — `id` and `outputs.log_path` equal both times (existing code already rewrites identical bytes; the assertion is on the docs).
- Test: same new test file — plan stage: two runs, assert equal `network-plan.json` content and equal `generation` in `network-plan.yaml`; site stage (F3-shape: binding-repair pending): two runs, assert equal `site-1.json` (repair-regressions F3 already asserts `toEqual(pending)` — cite it; the plan-stage repeat is the uncovered half).
- Command: same `c1-attempt-identity` file run.
- Size: seconds. Rerun trigger: generation/id derivation.
- Conditions traced: "no change in between" means no DONE log appears at the current generation path — D2's only raise input. Violation case: temp-edit the bump condition to `generation >= 1` (always raise) → second run emits `plan-3`, red; output recorded below; edit discarded before commit.

### C3 — generation: next after DONE, kept while outstanding

- Observation: fixture with DONE `plan-1` log → first prep emits `plan-2` + `generation: 2` spec; second prep with nothing changed emits `plan-2` again (folds into C1's fixture: the plan-3-from-two-DONEs seed proves the raise; the immediate re-run proves the keep).
- Test: same file — assert `id === homepage-design-<net>-plan-2` and spec `generation === 2` after run 1, identical after run 2.
- Command: same `c1-attempt-identity`.
- Size: seconds.
- Conditions traced: "still outstanding" = current-generation path holds no DONE log — same raise input as C2; covered by its violation case (always-raise edit turns the keep into plan-3, red).

### C4 — redesign and repair ids differ from every earlier id of that site

- Observation: site with legacy `homepage-design` (revision 1) + legacy DONE `-site-1-1` log → create emits `…-c1-r1` ≠ `-site-1-1`; write package `{cycle:1, revision:1}` + operator-named → `…-c2-r2` ≠ both; package `{cycle:2, revision:2}` + review request → `…-c2-r3` ≠ all earlier. (repair-regressions F2/F5 already prove `repair.id !== initial.id`; this test adds the *legacy-format* distinctness the criterion's bug came from.)
- Test: same file, asserting the three emitted ids are pairwise distinct and none equals `homepage-design-<net>-site-1-<n>` for any plain n.
- Command: same `c1-attempt-identity`.
- Size: seconds. Rerun trigger: site id construction.
- Conditions traced: "every earlier id" includes pre-leaf formats — the legacy `…-<rev>` spelling is the one a revision-1 create could collide with; the seeded `hasHomepageDesign` fixture exercises exactly that path (revision 1 under the old format vs `-c1-r1`).

### C5 — DONE-log dispatch still blocked

- Observation: real `pretool-skill.ts` exit 2 + `[tamdoma][BLOCK][log-collision]` on a declared `log_path` holding a DONE log. Guard is untouched by this leaf, so the existing tests carry the criterion.
- Existing proof: `pretool-skill.test.ts` log-collision tests (:523-575: `result: DONE`, complete batch-log fixture, legacy `status: partial`; the blocked-owner exception stays).
- Command: `akrogon run-check --name c5-log-collision -- bun test ./.claude/hooks/tests/pretool-skill.test.ts` (whole file; the collision assertions run at the real admission boundary).
- Size: minutes. Rerun trigger: `pretool-skill.ts` edits anywhere on the lane.
- Conditions traced: the guard's behavior is unreachable from D1-D6 (no shared code, no call path from design-prep) — the condition cannot break; the rerun is a regression check, not a violation case. No new test; criterion already proved.

## Red evidence

Committed test run at base (`check c1-attempt-identity`, exit 1; `akrogon log <path>` for the captured output):

- C1 red: `design-prep attempt identities > a DONE plan-1 log raises the generation …` — expected `homepage-design-attempt-network-plan-3`, received `homepage-design-attempt-network-plan-1` (design-prep.test.ts:385). The criterion's exact defect: the emitted plan id still collides with the seeded DONE `plan-1` log.
- C4 red: `… a site create on a legacy design, a redesign and a repair each emit a new id` — `expect(ids.has('homepage-design-test-network-site-1-1')).toBe(false)` received `true` (:455); the legacy revision-only spelling is still emitted for a legacy-to-package create.
- Condition case C2/C3 (keep an outstanding plan's number): temporary edit — `network-plan.yaml` present → emit generation 99 (always re-raise). Red at design-prep.test.ts:396: rerun `log_path` expected `…-plan-3.md`, received `…-plan-99.md` (`check c2-outstanding-reraise`). Edit discarded.
- Condition case C4 (each earlier id differs): temporary edit — `siteHandoff` emits a fixed `…-c1-r1` for every unit. Red at design-prep.test.ts:456: id set collapsed to `{-c1-r1}` instead of `{-c1-r1, -c2-r2, -c2-r3}` (`check c4-reused-site-id`). Edit discarded.
- C1's own seeded state is the raise-condition violation case (DONE plan-1 + plan-2 must yield plan-3, not a colliding plan-2): at base the emit is `plan-1`, which collides — recorded above; no separate temp edit needed.
- C5 green at base: `check c5-log-collision` exit 0, 47 pass, including the three log-collision blocks (DONE result, complete batch log, legacy partial status).

## Notes for review

- Design/brief agreement: none in conflict; the `while` bump loop is D2's read of "matches no existing log" over the binding's single-raise wording (a DONE plan-2 must still yield plan-3).
- Human-only blockers: none — `akrogon status design-attempt-identity` shows `env_names: []`, no `Missing:` lines.
- directions-revalidation composability: the generation counter lives inside the plan-admission branch; that leaf's invalid-directions route lands in the same branch unchanged (its design names this leaf for ids only).
- Affected docs: none — SKILL.md and subroutines describe the lane flow, not id formats (grep-verified); manifest `unit_id`/`unit_type` are unchanged.

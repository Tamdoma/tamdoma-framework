# Plan: redesign-carries-reason

Base: `2bc76891e7d9e7f35cdfd7e91bc83cf9bf104fa3`. Worktree: `/home/ivan/.akrogon/worktrees/framework/redesign-carries-reason`. Source: Tamdoma/tamdoma-framework#726.

No credentials are named by the design. `akrogon status redesign-carries-reason` printed no `Missing:` lines. No grant, no paid or live call, nothing re-recorded.

## Read first

- `docs/reference-index.md` (Skills, Satellite fixture spine lines)
- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` (request read :515-516, gate filter :572-600, site loop :602-853, consume :243-250, same-id rule :780-786 and :841-844)
- `.claude/skills/_shared/libraries/site-design.ts:1131` (`isDesignRequestConsumed`)
- `.claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts:24-26,110-148`
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts:722` (`BlockedVarietyRow`)
- `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md`
- `.claude/skills/design-satellite-homepage/SKILL.md:49-60`, `.claude/workspaces/seo/satellite-network/runbook.md:74`
- `learnings/LESSONS.md:233` (each `Test-Change:` trailer on one line)

Gaps: none. `bun test` needs a `./` prefix for paths under `.claude/` (a bare path is read as a name filter and matches no file).

## Decisions

- **D1 `redesign` field names** (design Open question). `redesign: { replaced_revision?: number, operator_reason?: string, gate_reasons: string[] }`. `replaced_revision` only when a saved package exists. `operator_reason` only on the operator path. `gate_reasons` always present, possibly empty, ordered: surviving pending review-request reasons first, then current-revision blocked-row reasons, duplicates dropped keeping first position.
- **D2 Request parse at the boundary.** Replace the loose read at design-prep.ts:515-516 with one parse of `00-network/homepage-design-request.json` before the site loop and before any site handoff or spec write. Refuses with `DESIGN_REQUEST_INVALID: <path>: <field or site>: <problem>` on stderr and exit 1 when: `operator_reasons` is present and not a plain object (string, array, null); any key is outside `operator_named_sites`; any value is not a non-blank string (`trim() === ''`); or a named site whose request is not consumed for it (`isDesignRequestConsumed(request, site, readPackage(siteRoot)?.revision ?? 0)` is false) has no entry. Absent `operator_reasons` counts as `{}`. `operator_named_sites` stays a string list and network-plan.ts and run-satellite-live-replay.ts are untouched. The refusal happens before `consume`, so the request file stays byte-identical. The plan-only stage (no or invalid directions) never reaches the request read, as today.
- **D3 Gate reasons.** Factor the existing dead-reason filter (design-prep.ts:713-716) into one helper used by both the repair branch and the redesign object, so both read the same live set. For a redesign unit: pending `design-review-request.json` reasons when that request is not consumed for the site at `currentRevision`, after the filter; plus reasons of `homepage-design-blocked.json` rows with `site === siteId && revision === pkg.revision` (no package: no rows). The blocked file is read once at the top (it is rewritten only at the end by `writeBlockedRows`). Binding-repair text is not carried. Carrying happens before the existing `consume` calls, which stay unchanged.
- **D4 Which units carry `redesign`.** Every unit where `repair === null` and (`operatorRedesign` or `pkg !== null`). This covers operator-named over a package, operator-named with no package (create-shaped unit with `operator_reason`, no `replaced_revision`), and moved plan inputs (`replaced_revision`, no `operator_reason`). An unnamed create (no package) and every repair or rebind unit carry none. `SiteUnit` gains `redesign: Redesign | null`, set by one expression.
- **D5 Objective.** With `replaced_revision`: `Redesign the homepage for site <s> of network <n>, replacing saved revision <r>; spec.redesign lists the reasons the new package resolves.` Without it the create objective stays byte-identical (`Design the homepage for site <s> of network <n>.`). Repair objective unchanged. Reasons live only in the spec, so an edited reason never changes the handoff.
- **D6 Same-id rewrite** (design Open question, exact comparison). Handoff rule unchanged: written only when no previous file or the id differs. Spec: written when the handoff was rewritten, or when the unit carries `redesign`, the on-disk spec text differs from `yaml.dump(spec)` exactly (string equality on bytes read as UTF-8), and `logIsDone(handoff.outputs.log_path)` is false. A byte-identical rerun writes nothing. The rebind collision guard stays because a rebind never carries `redesign`.
- **D7 Spec check.** `SITE_KEYS` gains `redesign`. New `REDESIGN_KEYS = {replaced_revision, operator_reason, gate_reasons}`; `checkSpec` refuses a non-mapping `redesign` and any undeclared key inside it, mirroring the `repair` block.
- **D8 Unit text.** site-design.md: the Inputs field list names `redesign` and its three fields; a short section says that whenever `redesign` is present the new package resolves every listed reason (`operator_reason` and each `gate_reasons` entry), and that when `replaced_revision` is present the saved package in `output_dir` is being replaced and is read only to see what failed. The `repairs_used: 0` line for a redesign stays. No forbidden steering token (`layout:` etc.) in key position.
- **D9 Operator docs.** SKILL.md (Unit table row or the step that runs prep) and runbook.md:74 name `00-network/homepage-design-request.json` with `operator_named_sites` (site list) and `operator_reasons` (one non-blank reason per named site, required until the request is consumed for that site).

Design/brief conflicts: none found.

## Waves

Every unit depends only on the test commit. Paths are disjoint and no live fixture is shared, so all three share wave 1. Not serial-solo.

### Wave 1

- **U1 prep** (D1-D6). Owns `.claude/skills/design-satellite-homepage/scripts/design-prep.ts`. Proves criteria 1-5 (criterion 1's `--spec` part also needs U2).
- **U2 spec check** (D7). Owns `.claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts`. Proves the `--spec` part of criterion 1 and the redesign key case.
- **U3 text** (D8, D9). Owns `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md`, `.claude/skills/design-satellite-homepage/SKILL.md`, `.claude/workspaces/seo/satellite-network/runbook.md`. Proves criteria 6 and 7.

Docs affected: site-design.md (agent, U3), SKILL.md (agent, U3), runbook.md homepage-design row (human, U3). No other doc is affected.

Test files committed by this pass in `f3d434c8b` (no unit edits them): `design-prep.test.ts`, `design-instructions.test.ts`, and the old-shape request fixtures in `repair-regressions.test.ts`, `unit-path-authority.test.ts`, `record-design-step-timing.test.ts`, `chrome-gate.test.ts`, `network-plan.test.ts` (each now writes `operator_reasons`).

## Criteria, observations and tests

Boundary for 1-5: the prep CLI (`bun design-prep.ts <net> --root <tmp>`) on a tmp fixture network, reading the emitted handoff, spec, request and exit status. All sizes are seconds. Rerun trigger: any change to design-prep.ts, check-design-instructions.ts, `_shared/libraries/site-design.ts` (`isDesignRequestConsumed`) or the network-text gate.

Main command (criteria 1-5): `bun test ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts -t "redesign carries reason"`, run through `akrogon run-check`.

### Criterion 1: operator redesign of a packaged site carries everything

- Test: `criterion 1: an operator redesign of a packaged site carries revision, operator text, live review reasons and current blocked rows`.
- Before: spec has no `redesign`, objective is the create text. After: `redesign == {replaced_revision: 3, operator_reason, gate_reasons: [live review reason, current blocked reason]}`, objective contains "redesign", "revision 3" and "spec.redesign", and `check-design-instructions.ts --spec` exits 0 on the emitted spec.
- Product failure caught: the designer gets the generic create objective and no reason, and keeps the look-alike logo (#726).
- Conditions checked:
  - Dead-reason filter must apply (D3). Case: the review request holds a dead `SITE_PACKAGE_TEXT_REPEAT` reason beside a plain one, with schema-valid photos so the collector runs; expected `gate_reasons` excludes it.
  - Only this site's rows (D3). Case: a site-2 row at revision 3 must not appear.
  - Carry before consume (D3). Traced: `consume` runs after spec build (design-prep.ts:846-850) and is unchanged; criterion 5's rerun case also fails if a consumed review request stops supplying its reasons.
- Red on main (log `implementation/check-red-design-prep-criteria-1795110532601-3409026.log`): `(fail) ... criterion 1 ...` with `expect(received).toEqual(expected) - Expected - 8 + Received + 1` (received `undefined`).

### Criterion 2: earlier-revision blocked row not carried

- Test: `criterion 2: a blocked row at an earlier revision is not carried`. Rows at revision 2 and 3, package at 3; expected `gate_reasons == ["reason against revision 3"]`.
- Product failure caught: a reason already answered by a past revision steers the new design.
- Red on main (same log): `(fail) ... criterion 2 ...` `- Expected - 3 + Received + 1`.
- Deliberate break, owed at implement: drop `row.revision === pkg.revision` in U1; record the red output in `implementation/report.md` beside this criterion, then restore.

### Criterion 3: refusals

- Tests: six cases under `criterion 3: a request naming a pending site refuses without a usable reason` (no entry, no field, blank entry, string map, array map, key outside the list), each on a network with a packaged named site-1 and an unbuilt unnamed site-2. Expected: exit non-zero, output contains `DESIGN_REQUEST_INVALID` and the site or field (`site-1`, `operator_reasons` or `site-9`), no handoff file, no spec for either site, request file byte-identical.
- Conditions checked:
  - Refuse before any unit (D2). Case: site-2 is create-eligible and ordered after site-1; a per-site refusal inside the loop would still emit site-2.
  - Nothing consumed on refusal (D2). Case: request bytes unchanged.
  - A consumed request needs no reason (D2). Case: `a request already consumed for the site needs no reason for it` (consumed at revision 2, package at 2, no `operator_reasons`) exits 0. Passes on main by design (no refusal exists there). Deliberate break owed at implement: drop the `isDesignRequestConsumed` condition from the missing-entry rule; record red in report.md.
- Red on main (same log): all six `(fail) ... refuses DESIGN_REQUEST_INVALID and emits no unit` with `Expected: not 0`.

### Criterion 4: which units carry `redesign`

- Test: `criterion 4: moved inputs carry the replaced revision only, a package-less operator unit carries the text only, create and repair carry none`.
- Expected: moved inputs → `{replaced_revision: 2, gate_reasons: []}` and objective names revision 2; package-less operator → `{operator_reason, gate_reasons: []}` and the create objective unchanged byte for byte; unnamed create → no `redesign`; first review repair → `repair` present, no `redesign`.
- Red on main (same log): `(fail) ... criterion 4 ...` `- Expected - 4 + Received + 1` at the moved-inputs assertion.

### Criterion 5: edited reason, idempotent rerun, finished run

- Test: `criterion 5: an edited reason rewrites the outstanding spec only, an identical rerun writes nothing, a finished run is never re-tasked`. Uses `TAMDOMA_TEST_SPEC_ROOT` so `logIsDone` reads a seeded log.
- Steps: run; edit `operator_reasons`; rerun → spec carries the new reason and the handoff bytes are unchanged; set both files' mtime to 2026-01-01 and rerun → both mtimes unchanged; seed a DONE log at the handoff's log path, edit the reason again, rerun → spec bytes unchanged.
- Conditions checked:
  - Fresh while not finished (D6): second-run assertion.
  - Reasons not in the handoff (D5): handoff bytes unchanged after the edit.
  - Byte-identical rerun writes nothing (D6): mtime case.
  - Not re-tasked after the run finished (D6): DONE-log case. Deliberate break owed at implement: drop the `logIsDone` clause; record red in report.md.
  - Review reasons survive their own consumption on rerun (D3): the fixture holds a review request; the second-run `toEqual` includes its reason.
- Red on main (same log): `(fail) ... criterion 5 ...` `Matcher error: received value must be a non-null object`.

### Spec key check (criterion 1 support, D7)

- Test: `a redesign spec carrying declared redesign keys passes and an undeclared redesign key fails (redesign-carries-reason)` in `design-instructions.test.ts`. Command: `bun test ./.claude/skills/design-satellite-homepage/test/design-instructions.test.ts -t "redesign"`.
- Red on main (log `implementation/check-red-spec-redesign-keys-1795110532868-3410746.log`): `FAIL spec: ... undeclared spec key redesign`, `Expected: 0 Received: 1`.

### Criterion 6: unit text (model-facing)

- Record: site-design.md text. Function check: `bun .claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts --check-subroutines` exits 0, and the existing `design-instructions.test.ts` (whole file) stays green.
- The reviewing seat reads site-design.md for: every listed reason resolved whenever `redesign` is present; the replaced-package instruction tied to `replaced_revision`.
- Unproven: that the text changes what the designer does. No paid run, no package-byte comparison (standing-design). The rendered-review gate judges later runs.

### Criterion 7: operator docs

- The reviewing seat reads SKILL.md and runbook.md:74 for the request file path, `operator_named_sites` and `operator_reasons`. No test.

### Old-shape fixtures (guard for the refusal)

- Command: `bun test ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts ./.claude/skills/design-satellite-homepage/test/repair-regressions.test.ts ./.claude/skills/design-satellite-homepage/test/design-instructions.test.ts ./.claude/hooks/tests/unit-path-authority.test.ts ./.claude/hooks/tests/record-design-step-timing.test.ts ./.claude/skills/write-satellite-content/test/chrome-gate.test.ts` plus `bun test ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts -t "replan F1"`.
- On main with the fixture edits (excluding the new tests): green, 121 pass across 6 files (`check main-old-fixtures: 0 implementation/check-main-old-fixtures-1795110643631-3436107.log`) and 2 pass (`check main-old-fixtures-network-plan: 0 implementation/check-main-old-fixtures-network-plan-1795110645703-3458712.log`). After implement the same commands, without the name filter, must be green.

### Planning-time red note

The condition cases above prove decisions that do not exist on main, so each is red on main for missing behavior (except the consumed-request case). The deliberate-break reds for D2's consumption clause, D3's revision filter and D6's `logIsDone` clause are owed by the implementer in `implementation/report.md`, since no code exists yet to break temporarily.

## Verification at implement end

1. Criteria 1-5 command above: all 11 pass.
2. `design-instructions.test.ts` whole file: pass.
3. `check-design-instructions.ts --check-subroutines`: exit 0.
4. Old-shape fixture commands: pass.
5. `bun run hooks:typecheck` and `bun run skills:typecheck`: pass.
6. Configured `cheap` check.

## Grant count lines

None. No covered operation.

## Implementation notes

- 2026-11-19: Preserve revision ownership in the blocked-row merge shared by rendered review and prep. Brief criteria 1 and 2 and design's spec contract require current-revision blocked reasons to reach the redesign spec and earlier reasons to stay out.

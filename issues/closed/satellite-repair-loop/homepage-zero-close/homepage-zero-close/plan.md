# Plan: homepage-zero-close

## Decisions

- D1: The reproduction test joins the existing `design-phase close survives pruned handoffs` fixture family in `design-prep.test.ts` and runs the real chain: real `design-prep.ts` CLI, real `rewind-phase.ts` CLI, real `advance-phase.ts` CLI, real pretool admission for the design units, real hook-state stamping. The photo gate's completion is seeded as one completed dispatch record carrying stored `work_identity` (`mode: blueprint`, phase `network-photo-gate`, `units: []`). Reason: the plain-phase close reads only the presence of a completed record opened after the entry (`advance-phase.ts` `!needsGate && !needsManifest` branch); record content never enters the behavior under test, while every stamp the reproduction depends on is written by the real transition machinery. A fabricated photo-gate handoff admitted through pretool would add cost with zero fidelity gain.
- D2 (answers the design's open question): why the reported manifest kept the earlier entry's numeric `phase_entered_at` across rewind, photo gate and re-entry. On this head no mechanism produces it: `rewindChecked` writes a fresh `phase_entered_at` (`hook-state-checkpoint.ts` rewind write), and both advance paths write a fresh `phase_entered_at` (`advanceFromChecked`, used by `advance-phase.ts` and by the posttool auto-advance), so a re-entry's stamp always differs from the earlier entry's and `sameEntry` is false. C's `null === null` candidate is doubly disproven: the reported stamp is numeric, and a null live value would force a rewrite, not a keep. Verified by prototype at planning: the full reported sequence closes green on unmodified main code. The remaining explanations (hand-edited consumer state, a reconcile path, a release-specific defect) are not provable from the evidence in #919. The plan proceeds red-first per the brief: the test is written to fail on every mechanism in the same-entry misclassification family; if it is green the report records non-reproduction plus the entry stamps the run observed (brief criterion 1 branch B,C).
- D3: The deliberate break for criterion 1's red evidence is forcing `sameEntry` true in `design-prep.ts` (`const sameEntry: boolean = true || ...`). Prototype-verified at planning: the manifest keeps the stale pending site-1 row stamped with the earlier entry's `phase_entered_at`, and the close refuses with the exact #919 text `matches no admitted record's inputs.manifest_path for phase network-homepage-design`. This is the failure shape the test catches.
- D4: SKILL.md step 7 becomes one unconditional close command, `bun .claude/workflow/scripts/advance-phase.ts --from network-homepage-design --manifest <network_root>/00-network/homepage-design-manifest.yaml`. The `enter-blueprint ... --at network-build` branch and the zero-handoff conditional are deleted. The blueprint's `--at network-build` entry phase itself is untouched (a deliberate operator re-entry stays legal); only the documented bypass-as-close goes.
- D5: Fix branch. If the reproduction is red on the committed test, the fix lands where the diff points, in priority order: `design-prep.ts` same-entry/rewrite logic, then `advance-phase.ts` `checkManifestRule`, then `rewind-phase.ts`/`hook-state-checkpoint.ts` stamping — smallest change turning the test green, holding every existing test. If green (expected: prototype already ran green on this head), no product-code change ships; only the test and the SKILL.md edit land, and the report states the reported failure did not reproduce plus the entry stamps observed.
- D6: No change to `run-satellite-live-replay.ts` or `replay-no-design.test.ts` (design binding exclusion: the pooled shortcut skips design-prep on legacy fixtures and is not this route). No change to cadence scripts' own enter-blueprint uses.
- D7: Proof commands use the repo's runner form, the same shape the recorded baseline used: `bun test ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts` (optionally `-t <name>` for the single-test proof). No new proof machinery; the close-fixture harness already exists in the test file.

## Read-first paths

- `issues/open/satellite-repair-loop/homepage-zero-close/homepage-zero-close/brief.md` — done-criteria.
- `issues/open/satellite-repair-loop/homepage-zero-close/homepage-zero-close/design.md` — leaf architecture, exclusions.
- `issues/chart/satellite-repair-loop/forks/homepage-zero-close.md` — findings, taken option 1a, baseline record.
- GitHub `Tamdoma/tamdoma-framework#919` — the reported sequence and refusal text.
- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` — manifest rewrite / same-entry detection (the `priorGeneration` block near line 940).
- `.claude/workflow/scripts/advance-phase.ts` — `checkManifestRule` (zero-unit manifests skip the admitted-record rule), plain-phase close branch.
- `.claude/workflow/scripts/rewind-phase.ts` + `.claude/hooks/infrastructure/hook-state-checkpoint.ts` — `rewindChecked`/`advanceFromChecked` fresh-stamp writes.
- `.claude/skills/design-satellite-homepage/test/design-prep.test.ts` — the close-fixture family (`closeFixture`, `prep`, `admit`, `completeSiteDesign`, `close`, `manifestText`).
- `.claude/skills/design-satellite-homepage/SKILL.md` — step 7 bypass text.
- `.claude/workspaces/seo/blueprints/satellite-network-v2.md` — phase order (photo gate index 8, homepage design 9, build 10).

## Interfaces

No new interfaces. The test consumes existing surface only: `closeFixture`/`completeSiteDesign`/`close` helpers, `rewind-phase.ts` and `advance-phase.ts` CLIs, `mutateHookStateStrict` for the seeded photo-gate record (same pattern the family already uses for ghost records and `stampComplete`), and the workspace state file's `phase_entered_at` field.

## Units and waves

Wave 1 (2 units, independent):

- U1 — reproduction test plus conditional cause fix. Owns: `.claude/skills/design-satellite-homepage/test/design-prep.test.ts`, `.claude/skills/design-satellite-homepage/scripts/design-prep.ts`; reaches `.claude/workflow/scripts/advance-phase.ts`, `.claude/workflow/scripts/rewind-phase.ts`, `.claude/hooks/infrastructure/hook-state-checkpoint.ts` only if the red diff points there. No shared test resource (fixture sandboxes are per-test tempdirs).
- U2 — SKILL.md step 7 edit. Owns: `.claude/skills/design-satellite-homepage/SKILL.md`. No shared test resource; no dependency on U1 (the text change is locked by the brief regardless of the reproduction outcome).

Disjoint owned paths, no shared live fixture, no ordering dependency: same wave, 2 per wave (limit 3). Not serial-solo.

## Docs affected

- `.claude/skills/design-satellite-homepage/SKILL.md` (agent doc) — step 7 loses the enter-blueprint branch (U2).
- No human doc affected: the only other `--at network-build` mentions live in the excluded replay scripts and the blueprint's general entry-phase documentation, neither of which documents the bypass as a close.

## Criterion verification

### Criterion 1 — the reported sequence closes

- Boundary: real CLIs in the close-fixture sandbox (prep, rewind-phase, advance-phase) over the real blueprint copy and real hook-state.
- State before: original homepage-design entry completed — create admitted, DONE log evaluated, close advanced to network-build, manifest generation 1 holds `site-1 pending`. Rewind to `network-photo-gate` (exit 0, fresh stamp), seeded completed photo-gate record, bare advance re-enters homepage design (fresh stamp).
- State after: re-entry prep emits zero handoffs; manifest `units` is empty and `phase_entered_at` equals the re-entry stamp; `advance-phase --from network-homepage-design --manifest ...` exits 0 with `network-homepage-design -> network-build`.
- Product failure it catches: the stale-row keep plus the exact #919 refusal `matches no admitted record's inputs.manifest_path for phase network-homepage-design`.
- Command: `bun test ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts -t "#919 zero-close"` through `akrogon run-check`.
- Size: seconds (prototype: ~1.1 s for the test, ~1.4 s total run).
- Rerun trigger: any change to design-prep.ts manifest rewrite, advance-phase.ts manifest rule, rewind/checkpoint stamping, or the test file.
- Test shape: extends the `design-phase close survives pruned handoffs` describe with `#919 zero-close: a rewind past homepage design and a re-entry with nothing owed rewrites the manifest empty and closes through advance-phase`. Helpers added inside the describe: `readEnteredAt(fx)`, `rewind(fx)`, `seedCompletedPhotoGate(fx)`, `advanceBare(fx, phase)`. Assertions: original close 0; rewind 0 naming `network-build -> network-photo-gate`; `e2 > e1`; photo-gate advance 0 naming `network-photo-gate -> network-homepage-design`; re-entry stamp `e3 > e1`; re-entry prep emits `[]`; manifest `units` empty; manifest `phase_entered_at === e3`; final close 0 naming `network-homepage-design -> network-build`. The stamp assertions are fidelity guards: they fail loudly if the transition machinery ever stops writing fresh entry stamps, so the reproduction can never pass vacuously.

Condition trace:

- Condition: re-entry prep must not classify the new entry as the same entry — the criterion's "prep leaves the manifest with no pending unit". Decision exposing it: D1/D2. Case: the test's manifest assertions. Red evidence: temporary edit forcing `sameEntry` true (D3), run at planning — output recorded below under Red evidence.
- Condition: the close must refuse while the manifest still owes rows no admitted record covers — the criterion's close half. Case: the test's final close assertion. Red evidence: same break; the close exit 1 refusal text recorded below.
- Fidelity conditions `e2 > e1`, `e3 > e1`: traced, not broken — the assertions read the same state file the real machinery writes and fail loudly on any regression; they are test-integrity guards, not conditions the done-criterion states, so they take no deliberate break.

Red evidence (captured at planning, prototype identical in chain shape to the planned test):

```text
PROTO manifest after re-entry prep: units [{"unit_id":"site-1","unit_type":"site","path":"site-1/05-design-system/site-design/manifest.json","spec_path":"seo/satellite-network/attempt-network/00-network/homepage-design-specs/site-1.yaml","status":"pending"}] stamp <e1> gen 1
(fail) design-phase close survives pruned handoffs > PROTO #919: ... expect(received).toBe(0)
PROTO final close: 1 advance-phase: refused: --manifest seo/satellite-network/attempt-network/00-network/homepage-design-manifest.yaml matches no admitted record's inputs.manifest_path for phase network-homepage-design
```

The committed-test red run output is recorded here at synthesis time (below, Red run) after the same deliberate break is applied, shown, and reverted.

### Criterion 2 — owed units still write and the close still refuses until admitted

- Proof: the existing design-prep tests stay green. The covering tests: `criterion 3: an unfinished site design refuses the close naming the site` (same-entry owed-unit write plus refusal before admission) and `a later design entry closes after an unrelated site restores its prior package` (fresh entry rewrites the owed set and the close passes only after admission). No new test: the brief names the existing tests as the proof.
- Command: `bun test ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts` through `akrogon run-check` (whole file).
- Size: under a minute (baseline at head: 82 pass, 44 s).
- Rerun trigger: any leaf change; it is the implement end proof.
- Condition trace: the SKILL.md edit is documentation — traced reason it cannot break behavior: no consumer reads SKILL.md at runtime. The D5 fix branch, if taken, must hold these tests; the green suite is the case.

### Criterion 3 — step 7 names only the advance-phase close

- Proof: the reviewing seat's read of `.claude/skills/design-satellite-homepage/SKILL.md` step 7.
- Supporting mechanical observation (not the proof): `grep -c "enter-blueprint" .claude/skills/design-satellite-homepage/SKILL.md` prints `0` after the edit; the only pre-edit occurrence is step 7. Command: the grep, seconds.
- Rerun trigger: any edit of SKILL.md.

## Red run

The committed test `#919 zero-close` was shown red on the committed test code under the D3 deliberate break (forcing `sameEntry` true in design-prep.ts), exit 1: the re-entry manifest kept one unit (`Expected: 0 / Received: 1` at the units-empty assertion); the close half fails the same run downstream of the same keep, as the planning prototype showed verbatim (`refused: --manifest ... matches no admitted record's inputs.manifest_path for phase network-homepage-design`). The break was reverted before the test commit. Evidence citations:

- red: `check zero-close-red-deliberate-break: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-repair-loop/homepage-zero-close/homepage-zero-close/implementation/check-zero-close-red-deliberate-break-1795900754652-3777252.log`
- green on the clean tree (same run shape, recorded so implement starts from a verified test): `check zero-close-green-after-revert: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-repair-loop/homepage-zero-close/homepage-zero-close/implementation/check-zero-close-green-after-revert-1795900765802-3781023.log`
- baseline of the whole suite at leaf base before synthesis: `check design-prep-baseline: 0` (82 pass 0 fail, 44 s), log `implementation/check-design-prep-baseline-1795900456678-3683164.log`

## Implementation notes

(none yet)

## Out of scope

- `run-satellite-live-replay.ts` pooled shortcut and `replay-no-design.test.ts` (binding exclusion).
- Manifests already stuck on consumer networks (signposts 4a).
- Blueprint `entry_phases` changes; cadence scripts; any routing change (rejected 1c).
- `enter-blueprint` uses in the test family's recovery tests (criterion 4 / legacy recovery) — those exercise the documented recovery path for unresolvable records, not the step-7 bypass.

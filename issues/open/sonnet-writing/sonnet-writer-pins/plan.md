# Plan: sonnet-writer-pins (slot B synthesis, debate off)

Direct synthesis from brief + locked design + live tree. No positions or rebuttals exist (`debate: no` in state.yaml).

The job: move exactly 6 direct writing skills to `claude-sonnet-5-5` / `high`, teach `contracts-verify.ts` a per-skill expected model, and make the batch-lane trace check each dispatch against its own declared pin.

## Decisions

- D1: `ExpectedAssignment` gains `model`. New `ExpectedModel = 'claude-opus-5-5' | 'claude-sonnet-5-5'`. Keep `EXPECTED_MODEL` as the default (Opus) and add `DEFAULT_MODEL = EXPECTED_MODEL` only if the code reads better; otherwise keep the existing name as default. Non-oracle skills expect Opus/medium.
- D2: New basis `{ kind: 'operator-2026-09-29'; decision: 'S1-A/E1' }` plus frozen `OPERATOR_2026_09_29: Record<string, { model, effort }>` with exactly the 6 moved skills. Validation compares oracle entries against this frozen list inside the shipped contract. No `issues/` read at runtime.
- D3: Oracle surgery in `contracts-verify.ts`: delete the 3 stale 2026-09-23 entries (`write-draft-landing-copy`, `write-satellite-content`, `write-satellite-publish-cadence`), add 6 entries at Sonnet/high with the D2 basis, keep the other 9 at 2026-09-23. 15 oracle entries total. `collectEffortOracleFindings` checks `model` per skill (moved expect Sonnet, rest expect Opus) and `effort` per oracle-or-default as today.
- D4: `skill-effort-pins.test.ts` becomes per-skill: `SONNET_HIGH` set = the 6 moved skills; `EXPECTED_HIGH` drops `write-draft-landing-copy` (now in `SONNET_HIGH`); `EXPECTED_LOW` drops the 2 moved low skills, leaving 4; live counts become `{ high: 11, low: 4, medium: 63 }` with the same 8 unpinned and 86 total. Fixture test uses a moved skill at medium expecting `effort high` mismatch wording updated, plus a Sonnet-vs-Opus model case. Slot regen test still asserts Opus/medium on slots 1-5.
- D5: `contracts-verify.test.ts` gains 4 negative cases: moved skill pinned Opus gives `model-mismatch`; unmoved skill pinned Sonnet gives `model-mismatch`; moved skill at medium gives `effort-mismatch`; oracle missing a required moved-skill entry fails (live `verifyContracts` without override on a fixture tree missing the entry, or a dedicated `expected-assignment-missing` finding if the checker needs one — prefer reusing `effort-mismatch`/`model-mismatch` against the frozen D2 list over inventing a new code). Update the old-low `write-satellite-content` fixture to Sonnet/high. Keep all unrelated Opus fixtures byte-identical.
- D6: `validateV2SkillPins` in `test-satellite-network-blueprint.ts` is directly affected (it pins `write-satellite-content` against `AKROGON_BASE` drift). Change it to expect Sonnet/high for `write-satellite-content` and unchanged-vs-base for the other 8 v2 skills. This is a moved-skill update, not an unrelated rewrite.
- D7: Batch-lane receipt drops single `pinned_tier`. `run-batch-lane-trace.ts` reads declared pins from the consumer checkout (`write-content` and `write-batch` frontmatter) into `declared_pins: { skill: { model, effort, source } }`. `check-batch-lane-trace.ts` maps each dispatch to its expected pin the same way hooks do: slot dispatch → worker pin (`write-batch` Opus/medium), direct dispatch → its own skill pin (`write-content` Sonnet/high). Handoff `skill === 'write-batch'` check stays. Wrong observed model or effort still fails with the same `model-mismatch` / `effort-mismatch` codes. Expected values come only from committed skill files, never transcripts.
- D8: Trace runs sequentially. Replace `Promise.all` over the 5 slot sessions with a serial loop; between orchestration sessions release the lease with the shipped `bun .claude/workflow/scripts/release-session-lease.ts` in the consumer (run with cwd = consumer). Never disable hooks or the lease. Checker keeps `overlap-mismatch` (recorded must equal measured) but `no-slot-overlap` no longer fails; overlap is recorded from dispatch/stop mtimes and is not a prerequisite. Launcher `--model sonnet --effort high` stays as the contrasting host session.
- D9: Unchanged pins: the 3 batch workers (`write-batch`, `write-satellite-batch`, `test-meta-tag-batch`), slots 1-5, and `_template` stay Opus/medium. `slot-worker-pin-mismatch`, runtime admission, completion evidence, and `provider-capabilities.json` untouched. No global `CLAUDE_CODE_EFFORT_LEVEL` change.
- D10: Overlap with `inline-effort-unpin` and `effort-failure-heal` (also touch `contracts-verify.ts`) is rebase-only. No ordering dependency; this leaf merges independently once its own criteria pass.

## Read-first

- `docs/reference-index.md`, `.claude/skills/AREA.md`, `.claude/hooks/AREA.md`, `.claude/workflow/AREA.md`
- `.claude/workflow/scripts/contracts-verify.ts` (oracle + `collectEffortOracleFindings`)
- `.claude/hooks/tests/skill-effort-pins.test.ts`, `.claude/hooks/tests/contracts-verify.test.ts`
- `.claude/workflow/scripts/run-batch-lane-trace.ts`, `.claude/workflow/scripts/check-batch-lane-trace.ts`, `.claude/workflow/scripts/lib/session-trace.ts`
- `.claude/hooks/infrastructure/effort-guard.ts`, `.claude/hooks/infrastructure/skill-registry.ts` (`getSkillEffortPin`), `.claude/hooks/infrastructure/session-lease.ts`
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts` (`validateV2SkillPins`)
- `learnings/LESSONS.md` (notably 2026-09-13 `bun test ./` prefix, 2026-09-26 doc-gate second claim, 2026-09-27 grep self-match, 2026-09-13 leaf artifacts in authoritative checkout)

## Needed interfaces

- `ExpectedModel`, `ExpectedAssignment { model: ExpectedModel; effort: Effort; basis: AssignmentBasis }`, `AssignmentBasis` extended with `{ kind: 'operator-2026-09-29'; decision: 'S1-A/E1' }`.
- `OPERATOR_2026_09_29` frozen map (6 entries, Sonnet/high) and updated `EFFORT_ORACLE` (15 entries).
- `collectEffortOracleFindings(root, oracle, operatorList, operator29List?)` with per-skill model check; keep the override params used by fixture tests.
- Trace receipt `extension.declared_pins` replacing `extension.pinned_tier`; `readDeclaredPins(consumer)` returning write-content + write-batch pins with file sources; `checkTier` per dispatch against the mapped pin.

## Acceptance criteria (implementation derives tests from these, in order)

- AC1: Frontmatter of exactly the 6 skills (`write-content`, `write-draft-landing-copy`, `write-draft-pitch-copy`, `write-satellite-content`, `write-network-link-plan`, `write-satellite-publish-cadence`) reads Sonnet/high; `git diff main -- '.claude/skills/*/SKILL.md'` touches those 6 only.
- AC2: Oracle holds 6 Sonnet/high `operator-2026-09-29` entries; the 3 old 2026-09-23 entries are gone; no `stale-oracle-entry`; `_template` stays Opus/medium.
- AC3: The 4 negative fixture cases from D5 fail with their named codes; unrelated Opus fixtures untouched.
- AC4: Live pins test asserts exactly the 6 as Sonnet/high, workers and slots 1-5 as Opus/medium, counts 11/4/63.
- AC5: `bun run hooks:typecheck && bun run hooks:verify && bun run contracts:verify` pass.
- AC6: Live trace from a clean committed checkout passes the updated checker: prep/finalize `write-content` verified at Sonnet/high, initial/repair `write-batch` at Opus/medium, every child assistant message checked, completion evidence verified, receipt + checker output paths recorded. Sequential execution accepted; overlap recorded from timestamps, not required.

## Ordered file / criterion checklist

1. `.claude/workflow/scripts/contracts-verify.ts` — D1/D2/D3; AC2, AC3. Add model to assignment type, new basis kind + frozen list, oracle surgery, per-skill model check.
2. The 6 `.claude/skills/<name>/SKILL.md` frontmatter files — AC1. Flip `model`/`effort` lines only.
3. `.claude/hooks/tests/skill-effort-pins.test.ts` — D4; AC4. Per-skill sets, counts, fixture + regen updates.
4. `.claude/hooks/tests/contracts-verify.test.ts` — D5; AC3. 4 new negatives, old-low fixture update.
5. `.claude/workflow/scripts/test-satellite-network-blueprint.ts` (`validateV2SkillPins`) — D6; AC5-adjacent. Expect Sonnet/high for `write-satellite-content`, base-drift for the other 8.
6. `.claude/workflow/scripts/run-batch-lane-trace.ts` + `check-batch-lane-trace.ts` (+ `lib/session-trace.ts` only if the tier helper needs the per-skill map) — D7/D8; AC6. Declared pins, per-dispatch tier check, serial sessions with lease release, overlap optional.
7. `.claude/hooks/tests/check-batch-lane-trace.test.ts` — AC6. Passing fixture uses declared per-skill pins; model/effort mismatch cases cover both a Sonnet dispatch and an Opus dispatch; sequential-timestamp fixture passes without overlap; `overlap-mismatch` negative stays.
8. `.claude/workspaces/seo/blueprints/satellite-network-v2.md` — one line: Verification paragraph notes `write-satellite-content` moved to Sonnet/high per operator-2026-09-29 while pins on the remaining named skills stay unchanged (D6 companion).
9. Run AC5 command set, then the live AC6 trace from a clean checkout; record receipt and checker output paths in the implementation report.

Docs: the blueprint line in checklist item 8 is the only agent/human doc change.

## Concrete verification

- `git diff main -- '.claude/skills/*/SKILL.md'` shows model/effort changes on exactly the 6.
- `bun run hooks:typecheck && bun run hooks:verify && bun run contracts:verify`.
- `bun test ././.claude/hooks/tests/skill-effort-pins.test.ts ././.claude/hooks/tests/contracts-verify.test.ts ././.claude/hooks/tests/check-batch-lane-trace.test.ts` (note `./` prefix per 2026-09-13 lesson) plus `bun run test:satellite-network-blueprint`.
- From a clean committed checkout of the tested commit, artifacts in scratch: `bun .claude/workflow/scripts/run-batch-lane-trace.ts --out-dir <artifact-root>`, then `bun .claude/workflow/scripts/check-batch-lane-trace.ts --receipt <emitted-trace-receipt.json>` at the same revision. Confirm checker output `{"pass":true,"failure":null}` and per-dispatch Sonnet/high (write-content) + Opus/medium (write-batch) evidence.

## Open limitation

`write-network-link-plan` and `write-satellite-publish-cadence` rise to high with no measured gain for those planning tasks (accepted cost of S1-A). Overlap between slots is recorded but not proven in this migration check.

## Credentials

Design names zero `.env` variables, so no `bun --env-file` presence check ran. The live trace uses the operator's existing `claude` CLI session with access to `claude-sonnet-5-5` and `claude-opus-5-5` (present: chart probe 2026-09-29). No human-only blocker.

## Notes

- Brief vs design: none in conflict; design scope (6 of 9 here, batch workers in sonnet-slot-group) followed verbatim.
- `check-slot-scratch-run.ts` keeps its Opus/medium expectation; it covers slot/worker pairs that stay on Opus and is out of this leaf.

## Implementation notes (2026-09-29)

- Units: U1 = checklist items 1+2+8 (contract core, 6 frontmatter flips, blueprint doc line) lands first alone; U2 = items 3+4+5 (contract tests, v2 pins) and U3 = items 6+7 (trace scripts + trace tests) run as wave 2 after U1. Refines checklist order; changes no decision.
- Changed-test command for all workers (refines concrete verification): `export AKROGON_BASE=12a6bd0a015a99cb0120af58116c50a1adb9de94 && bun run hooks:parity && bun run contracts:verify`. Workers also run their own targeted `bun test ./...` files for red/green evidence.
- B runs the live AC6 trace after all workers land, from a clean committed checkout with artifacts under scratch (never under `issues/` on the branch). Refines checklist item 9.
- Worker worktrees: `<worktree_store>/sonnet-writer-pins-u<N>`; each worker commits only its chunk.

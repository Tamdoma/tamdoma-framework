# Plan: deliverable-obligations

Direct synthesis (debate: no, no positions/rebuttals). Blockers log-facts-reader and residue-triage are merged; their APIs are live at base 495ef8138. No brief/design conflict; design line numbers drifted since 09f8b8047, current locations cited below. Design names no credentials; `akrogon status` shows no Missing lines: no human-only blockers.

## Decisions

- D1: Verification checks resolved obligations: route `outputs_written` (via `resolveHandoffRouteEntries` + `loadSubroutineOutputsWrittenResult` + `substituteTemplateSegments`), `work.items[].output_path` only, existing `handoff.outputs` checks, log-facts `units[].outputs` + `inventory[]` via `readLogFacts(logPath, contextFromHandoff(handoff, skill))`, log-exists, legacy top-level `deliverable_dir` (kept). `extractDeliverablePathFromListItem`, `readDeliverablesCreatedPaths`, `MAX_DELIVERABLE_SCAN_FILES` deleted.
- D2: Directory-shape declarations (trailing `/`, per `declaredOutputShape`) pass on exists plus `isDirectory`; contents never listed. File-shape passes on exists. Unresolved `[template]` after substitution is an unknown check, not a skip.
- D3: `runDeliverableVerification(logPath, handoff, skillName)` takes required skillName and returns structured `failed[]`/`unknown[]` beside `checks`. `findPlaceholderPattern` and the placeholder loop stay, retargeted to obligation paths; placeholder-scope owns future rule changes.
- D4: Recording lives in `recordDeliverableOutcome()` in deliverable-verification.ts. One kind=checker problem per failed check (gateId `deliverable-verification`, obligation = failed path, location `checker:deliverable-verification:<finding>`, evidence_revision = finding = sha16(dispatchKey + path), skill set, no bindings, acceptable true). Unknown checks are kind=unknown (acceptable false). Pass deletes only records with dispatch = current dispatch. Deterministic ids make re-record idempotent.
- D5: `evaluateVerificationDisposition` returns the verification detail. Blocked-by-verification-failure at a checkpoint phase arms the gate without advancing (the #130 fix); all other blocks behave as today. The background notice on verification failure says failed, names phase/skill/failed paths, points at the log path, never says complete; blueprint and direct share `finalizeDispatchRecord`.
- D6: A-path in `handleCheckpoint`, approve action only: re-verify the latest completed dispatch for (blueprint, phase), record the outcome, then refuse with a plain BLOCK reply naming phase plus failed checks when its deliverable problems are still open, else resolve as today. No latest dispatch or unparsable handoff: fail closed on recorded open problems for (phase, skill), else as today. No gate or non-approve: unchanged.
- D7: `drainCompletionNotices` moves last in `dispatchPrompt`; control handlers run first.
- D8: A-blocking means an open deliverable problem for the latest dispatch with disposition other than accepted (open, fix, void block). Older dispatches' records persist but never block A.
- D9: No bindings on deliverable problems, no `failure_evidence` write, no pending-gate reuse. No outputType exemption exists in verification (confirmed in code); nothing to remove.
- D10: Rewrite deliverable-verification.test.ts; new notice and A-path test files driven through `completeDispatch` and `runHook` stdin payloads; bullet-parser tests deleted. Criterion 5 is verified by a `git grep` command at check time, no committed grep test.
- D11: Docs: rewrite the check list in verification.md, qualify A-approval in interaction-checkpoints.md; skill log templates untouched.
- D12: Latest-completed-dispatch helper `latestCompletedPhaseDispatch(state, blueprint, phase)` lives pure in walk-receipt.ts beside `blueprintHandoffForRecord`, so U2/U3 need no hook-state-checkpoint edits.

## Read-first

- `issues/open/log-contract/deliverable-obligations/brief.md`, `design.md`
- `.claude/hooks/infrastructure/deliverable-verification.ts`
- `.claude/hooks/infrastructure/log-facts.ts` (`readLogFacts`, `contextFromHandoff`)
- `.claude/hooks/infrastructure/residue-triage.ts` (`buildTriageProblems`, `saveTriageProblems`, `residueDisposition`, `readResidueFreshness`)
- `.claude/hooks/infrastructure/subroutine-registry.ts`, `handoff-route.ts`, `walk-receipt.ts`
- `.claude/hooks/posttool/posttool-core.ts`, `.claude/hooks/posttool/skill-completion.ts`
- `.claude/hooks/userprompt/userprompt-controls.ts`
- `.claude/hooks/tests/harness/run-hook.ts`, `.claude/hooks/tests/phase-advance-replays.test.ts` (UserPromptSubmit precedent)
- `docs/reference-index.md`, `.claude/hooks/AREA.md`
- Lessons: 2026-09-27 grep-absence self-match; 2026-09-26 doc-gate second claim; 2026-09-26 bun-test shared process (`--isolate` selftest is authoritative); 2026-10-07 checksums after edits; 2026-09-13 bun-test `./` prefix; 2026-09-12 never spawn real hooks against the checkout cwd.

## Interfaces consumed (landed)

- `readLogFacts(logPath, context)` / `contextFromHandoff(handoff, skill)` from log-facts-reader.
- `buildTriageProblems` / `saveTriageProblems` / `residueDisposition` / `readResidueFreshness` / `recordAnswer` from residue-triage; this leaf adds no store.
- `resolveHandoffRouteEntries`, `loadSubroutineOutputsWrittenResult`, `substituteTemplateSegments`, `declaredOutputShape` for route resolution.

## Units

### Wave 1

- U1 core verification and record API. Owns `.claude/hooks/infrastructure/deliverable-verification.ts`, `.claude/hooks/infrastructure/walk-receipt.ts` (helper only), `.claude/hooks/tests/deliverable-verification.test.ts`. Prereqs: none. Shared test resources: none.
  - Implement D1-D4, D12.
  - Tests: exact #130 bullets (two files exist) plus a missing declared output fails and names that path; same obligations under #130 vs #182 vs no bullets give the same verdict; #182 bare backticked names with all obligations present pass; log-only batch passes only when every unit output exists; nested missing output fails naming it; directory obligation passes empty and fails when missing; two failed dispatches yield two records with distinct revisions; dispatch-scoped recheck clears only its own.

### Wave 2 (prereq: U1 landed)

- U2 completion path and notice. Owns `.claude/hooks/posttool/posttool-core.ts`, `.claude/hooks/posttool/skill-completion.ts`, `.claude/hooks/tests/deliverable-notice.test.ts` (new). Prereqs: U1. Shared test resources: none.
  - Implement D5: thread skillName and the verification detail through `evaluateVerificationDisposition` into `processVerifiedSkillCompletion`/`processDirectSkillCompletion`; arm the checkpoint gate on verification-failure blocks; failure notice text via `finalizeDispatchRecord`.
  - Tests through `completeDispatch` with forked dispatches: blueprint and direct failure notices say failed, name phase/skill/paths, give the log path, never say complete; passing completion keeps the current notice.
- U3 A-path and drain order. Owns `.claude/hooks/userprompt/userprompt-controls.ts`, `.claude/hooks/tests/userprompt-deliverable-gate.test.ts` (new). Prereqs: U1. Shared test resources: none.
  - Implement D6-D8.
  - Tests through `runHook` UserPromptSubmit: A with an unresolved failure replies naming phase plus check with state.md unchanged; A with no armed checkpoint falls through as today; A after the files are fixed clears and advances; accepted failure lets A proceed; A resolves with a notice pending and the notice still drains after.

### Wave 3 (prereq: U2, U3 landed)

- U4 docs and fallout. Owns `.claude/workflow/orchestrator/verification.md`, `.claude/workflow/orchestrator/interaction-checkpoints.md`, plus test fallout in existing files. Prereqs: U2, U3. Shared test resources: none.
  - Implement D11; run the full selftest and fix reds in place (production regressions go back to the owning unit).
  - If any touched file is covered by checksums.json, regenerate after the final edit.

## Docs

- `.claude/workflow/orchestrator/verification.md` (agent and human): rewrite the deterministic check list to declared obligations.
- `.claude/workflow/orchestrator/interaction-checkpoints.md` (agent and human): qualify A-approval with the verification-failure refusal.
- Checked only, no change expected: concepts.md, phase-lifecycle.md, system-diagrams.md, validation.md, batching.md, parallel.md, handoff-schema.md, extension-composition.md (grep every claim about verification per the doc-gate lesson); all skill log templates untouched.

## Verification

- C1 obligations decide (brief criterion 1): `bun run hooks:selftest`. Catches bullet-format dependence, missing-obligation passes, directory overchecks. Size: minutes. Rerun on any hooks edit.
- C2 failure notice (criterion 2): `bun run hooks:selftest` (U2 tests). Catches complete-on-failure, unnamed paths, missing evidence. Size: minutes. Rerun on posttool edits.
- C3 A behavior (criterion 3): `bun run hooks:selftest` (U3 tests). Catches advance-on-failure, changed no-gate behavior. Size: minutes. Rerun on userprompt edits.
- C4 two records plus scoped clear (criterion 4): `bun run hooks:selftest` (U1 record tests). Catches merged records, overbroad clear. Size: minutes. Rerun on deliverable-verification edits.
- C5 retirement (criterion 5): `git grep -n "extractDeliverablePathFromListItem\|readDeliverablesCreatedPaths\|MAX_DELIVERABLE_SCAN_FILES" .claude/hooks/` exits 1 with empty output. Catches leftover parser or scan. Size: seconds. Rerun on deliverable-verification edits.
- Hygiene: `bun run hooks:typecheck`. Size: about a minute. Rerun on any TS edit.

## Open limitations

- L1: completed dispatch records prune one hour after completion; past that, A cannot recheck and fails closed on recorded (phase, skill) problems until scoped acceptance.
- L2: the D6 no-dispatch fallback matches problems by (phase, skill) without blueprint, so a stale open problem from another blueprint with the same skill plus phase could refuse A; the operator accepts the stale record.

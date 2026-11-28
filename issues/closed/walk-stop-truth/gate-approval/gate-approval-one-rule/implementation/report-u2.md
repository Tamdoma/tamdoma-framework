# Worker report — U2: hooks tests approve-proof updates

## Result
- Commit: 48cd1bcf0c5490f3b2ce45ec6e0f9a556589fa1e (one commit on detached HEAD, parent 2d5247045b809cc71eaf68b3eee2dd2b43fe7317)
- Worktree creation HEAD: 2d5247045b809cc71eaf68b3eee2dd2b43fe7317
- Scope: all 9 owned test files; 8 edited, checkpoint-skip.test.ts verified already compliant (its approvals go through the real UserPromptSubmit stamp + approve-checkpoint script, which already carries the proof; it has no in-process resolveCheckpointGate call site).

## Implementation
- Every resolveCheckpointGate({action:'approve', ...}) call in owned files now carries proof:
  - resolving legs: runPrompt('approve') spawns bun .claude/hooks/userprompt/userprompt-controls.ts with {hook_event_name:'UserPromptSubmit', session_id:<file-slug>, prompt}, env {...process.env}, cwd:<tempRoot>, timeout:30000; the hook stamps the live awaiting_user gate, then stampedGateProof() (fresh getCheckpointGate() after invalidateCache() or readHookState(true), prompt_stamp required) is passed as {kind:'stamp', stampedGate}.
  - refusing / no-gate legs: proof: {kind:'recorded_intent', recordedAt:'2026-05-11T00:00:00.000Z'}.
- hook-state.test.ts: facade resolveCheckpointGate retyped to the real signature (the @ts-expect-error proofless-approve test still errors); checkpoint-gate describe now seeds a resolvable phase context and copies workspaces/website, extensions, schemas into the temp root in its own beforeAll.

## Deviations from brief text (required for existing assertions to run)
- D1: The seeded checkpoint-gate phase is 'wireframing' at blueprintPhaseIndex('local-business-website','wireframing') = 7, not 'wireframes' at 4. 'wireframes' is not a phase in the current local-business-website blueprint, so no phase/current_phase_index/checkpoint_gate.phaseIndex tuple can satisfy the checked gate-vs-snapshot equality under it; the gate fixtures in the two approve tests use the real name/index and only assert the gate clears and a new gate can be set. Assertions unchanged.
- D2: The resolvable local-business-website context needs the 'website' workspace sentinel (bare names do not resolve cross-package under resolveBlueprint when no workspace is active). writeCheckpointGateState() therefore writes a 'workspace: website' root sentinel plus the website-scoped state.md bound mode: blueprint / blueprint: local-business-website / phase: wireframing / current_phase_index: <real index> / phase_entered_at / blueprint_bindings: {} / selected_extension_ids: []. The live hook-state file is the website-scoped .spec/workspaces/website/orchestrator/.hook-state.json, not the ROOT one stated in the brief; the spawned hook stamps the same file because it inherits CLAUDE_PROJECT_DIR/TAMDOMA_TEST_SPEC_ROOT.

## Commands and results (all run via akrogon run-check)
- flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile' -> check install: 0 (check-install-1795471767805-3315920.log)
- bun run hooks:typecheck (baseline) -> check baseline-typecheck: 2 (expected proof errors incl. sibling-owned files)
- bun test --isolate ./.claude/hooks/tests/hook-state.test.ts -> check hook-state: 0 (check-hook-state-1795472135412-4159822.log), 34 pass
- bun test --isolate ./.claude/hooks/tests/manual-phase-close.test.ts -> check manual-phase-close: 0 (check-manual-phase-close-1795472138304-4170206.log), 26 pass
- bun test --isolate ./.claude/hooks/tests/checkpoint-skip.test.ts -> check checkpoint-skip: 0 (check-checkpoint-skip-1795472149810-4178860.log), 17 pass
- bun test --isolate ./.claude/hooks/tests/progression-field-write.test.ts -> check progression-field-write: 0 (check-progression-field-write-1795472151732-4183845.log), 11 pass
- bun test --isolate ./.claude/hooks/tests/step-commit-baseline.test.ts ./.claude/hooks/tests/step-commit-retry-ownership.test.ts -> check step-commits: 0 (check-step-commits-1795472154397-4186932.log), 28 pass
- bun test --isolate ./.claude/hooks/tests/validate-photo-intake.test.ts ./.claude/hooks/tests/validate-video-intake.test.ts -> check intakes: 0 (check-intakes-1795472158015-4189293.log), 26 pass
- bun test --isolate -t 'checkpoint approval' ./.claude/hooks/tests/phase-advance-decisions.test.ts -> check phase-advance-decisions: 0 (check-phase-advance-decisions-1795472160344-4192716.log), 2 pass
- bun test --isolate ./.claude/hooks/tests/phase-advance-decisions.test.ts (extra, shared helper) -> check phase-advance-full: 0 (check-phase-advance-full-1795472164286-1741.log), 131 pass
- bun run hooks:typecheck -> check typecheck: 2 (check-typecheck-1795472174221-4525.log); zero errors in owned files; remaining errors all in sibling-owned files (resolve-gate.test.ts TS2554 x14, manual-gate-entry.test.ts TS2554 x2 + TS2345 x1, .claude/workflow/scripts/test-satellite-network-blueprint.ts TS2554 x1).

## Changed files and reasons
- .claude/hooks/tests/hook-state.test.ts — facade type to real signature; shared runPrompt/stampedGateProof/recorded-intent helpers; phase-advancement + checkpoint-gate + effective-phases approve call sites proofed; checkpoint-gate describe reseeded (website sentinel + wireframing-bound workspace state.md, real blueprint index) and made self-sufficient on the website/extensions/schemas fixture copies.
- .claude/hooks/tests/manual-phase-close.test.ts — approve() helper stamps via spawned hook, stamp proof.
- .claude/hooks/tests/phase-advance-decisions.test.ts — runApprove() stamps; new runApproveRefusing() for the stale-tuple refusal leg.
- .claude/hooks/tests/progression-field-write.test.ts — runApprove() stamps.
- .claude/hooks/tests/step-commit-baseline.test.ts — two approve call sites stamp (C3a, C2b).
- .claude/hooks/tests/step-commit-retry-ownership.test.ts — approve call site stamps (T4).
- .claude/hooks/tests/validate-photo-intake.test.ts — helpers added; 10 resolving legs stamp, 17 refusing legs use recorded_intent.
- .claude/hooks/tests/validate-video-intake.test.ts — approve() helper parameterized by proof kind; 4 resolving legs stamp, 12 refusing legs recorded_intent.

## Brief fill-in lines
Changed files and reasons: 8 test files under .claude/hooks/tests/ — approve call sites now pass stamp proofs (spawned UserPromptSubmit on the live gate) or recorded_intent proofs on refusal legs; hook-state.test.ts additionally reseeds the checkpoint-gate describe's state.md (website workspace, wireframing tuple) and facade type; checkpoint-skip.test.ts needed no edit.
Tests run: all section-7 commands green (check hook-state: 0, check manual-phase-close: 0, check checkpoint-skip: 0, check progression-field-write: 0, check step-commits: 0, check intakes: 0, check phase-advance-decisions: 0) plus full phase-advance-decisions (131 pass); hooks:typecheck clean in owned files (check typecheck: 2, sibling files only).
Known limitations: hooks:typecheck still reports sibling-owned errors (resolve-gate.test.ts, manual-gate-entry.test.ts, test-satellite-network-blueprint.ts) — sibling unit scope; checkpoint-gate state is workspace-scoped and uses wireframing/index 7 (brief's wireframes/index 4 is not a real blueprint tuple), see D1/D2.
Unverified criteria: none — all acceptance criteria verified; AC3/AC4 required the deviations D1/D2 to make the existing assertions runnable under the checked transition.

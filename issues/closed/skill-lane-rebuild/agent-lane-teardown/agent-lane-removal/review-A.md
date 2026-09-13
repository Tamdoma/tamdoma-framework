# Review A: agent-lane-removal

Base: `7ea1523ee` · Reviewed head: `97b6e550a` (108 files, +274/−7900)

## Verification evidence

- `bun run hooks:typecheck` → exit 0
- `bun run hooks:selftest` → 1308 pass / 0 fail (88 files)
- `AKROGON_BASE=7ea1523ee… bun run hooks:parity` → 13/13
- `bun run contracts:verify` → ok (pre-existing `outputs_written` warnings only)
- `bun run docs:check-merge-recipe-coverage` → 9 failing fixtures = baseline (criterion 5)
- `bun .claude/hooks/scripts/scan-skill-shape.ts` → compliant=78, failures=0, no `cross_skill_lane` (criterion 7)
- AC1 grep (`parallel_phase_tracker|\.libraries\.md|spawn-gate|library-injection|SubagentStart` over hooks/workflow/skills/settings.json) → only the 3 plan-sanctioned `.libraries.md` test literals (`handoff.test.ts` non-match guard per L4, `write-lane-reachability.test.ts` blocked-path assertions per D13); zero live references
- AC2: all 9 named files absent; `subagentstart/` dir gone; `settings.json` has no `SubagentStart` and no `Agent` matchers
- AC3 ledger grep over `.claude/hooks` → empty; wider grep over workflow/skills/schemas/docs → empty
- `checksums.json`: no deleted-file entries; re-running `generate-checksums.ts` produces only `_generated` timestamp drift (reverted)
- `RULE_PRIORITIES` → 12 surviving rules, all 4 deleted rule IDs gone; `rules/` dir holds exactly those 12 files
- `docs/reference-index.md` → no pointers to any deleted file or ledger term
- No `AREA.md` files in the diff — area check not applicable
- `debate: "no"` — no positions/rebuttal artifacts, as expected

## Spot-check evidence (diff read in full)

- D1–D2: deletions and settings.json blocks verified absent.
- D3: `appliesTo.tools` → `['Skill']` on all 10 surviving rules; Agent-only branches removed from `handoff-schema.ts`, `checkpoint-gate.ts`, `parallel-execution.ts` (`taskContent: ''`).
- D4: `case 'Agent'`, `detectSkillNameFromText`, `isAllowedSkillSubagentType` gone from `normalize.ts` + `enforcement/index.ts`; `skillNameFromText`/`taskPrompt`/`subagentType`/`model` remain on `NormalizedInvocation` (L3).
- D5–D6: spawn ledger functions, state fields, types, normalizers, and `preserveStrictOwnedState` arms all removed; `hook-state-gates.ts` retains only pending-halt + parallel-override surface; `gates.ts`/`types/index.ts` drop `spawn_gate`/`SubagentStart`.
- D7: `userprompt-controls.ts` drops PROCEED/SPAWN GRANT/SPAWN OVERRIDE handlers + `damerauLevenshteinDistance`/`stripTokenPunctuation`; checkpoint/RESUME/PARALLEL OVERRIDE/compact-boundary/task-notification kept; `dispatchPrompt` signature correctly drops `sessionId`. `posttool-skill.ts` drops `setSpawnGate` (HALT still sets `pending_halt`).
- D8: `reentry_reference` removed from schema enum, `freshness-predicates.ts` (ledger imports + role arm), `validate-orchestrator-work.ts` (`matchesParkedReentryHandoff` + re-dispatch block), `admin-create-resume-state` SKILL.md + quickref, and all named docs. `armed_gate`/`empty` paths verified intact in `evaluateResumeReadiness` and `validateResumeDispatch`.
- D9–D11: sidecar lane removed from `validate-spec-path.ts`; `library-injection` removed from all 3 profiles + `VALIDATOR_CATEGORIES`; all D10/D11 prose flips verified verbatim.
- D13: 8 test files + 7 fixtures deleted; rewrites preserve surviving-behavior coverage (Skill-lane equivalents, `parallel_override` as the consumed-gate fixture, blocked sidecar assertions).
- D14–D15: checksums regenerated (195 entries); leaf log records dispositions verbatim, `.claude/agents/` retention rationale (confirmed: `check-skill-deps-sync.ts` `AGENTS_DIR`, `validate-yaml-frontmatter.ts` `agent.md` mapping), Agent-only-docs "none", both coverage counts (9/9).

## Findings

### Nits

- N1: `validateResumeDispatch(handoffPath, skillName)` keeps a now-dead `handoffPath` parameter — nothing consumes it after the reentry block removal. Cosmetic; removing it would churn the signature for no behavior change.
- N2: `parallel-execution.ts` passes `taskContent: ''` unconditionally, leaving `promptClaimsParallel` in `validate-parallel-execution.ts` unreachable. Correct behavior (mandate enforced via `parallelState`/override), dead parameter. Cosmetic.
- N3: `workflow-forbidden-phrases.test.ts` still guards 'Skip PROCEED Gate'/'Skip waiting for PROCEED' though the PROCEED gate is gone. Harmless stale regression net. Cosmetic.
- N4: AC1's literal "returns nothing" wording vs the 3 `.libraries.md` test literals — the plan itself prescribes those literals (D13 rewrite + L4 regression guard), so the criterion's intent (no live references) is met. Noted for the record, not a defect.

### Fixes

None. All D1–D15 decisions verified against the diff; every acceptance criterion has command evidence; surviving behavior (pending_halt, parallel_override, checkpoint, compact-boundary, task-notification, armed_gate/empty resume) confirmed intact.

## Verdict

`nits` — implementation is complete and correct; findings are cosmetic leftovers consistent with recorded limitations.

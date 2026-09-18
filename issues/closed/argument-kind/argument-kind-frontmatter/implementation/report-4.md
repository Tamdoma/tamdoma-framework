# Report 4: test fixtures and new coverage

## 8. Done-when, evidence and report

All registry fixtures carry the field, new coverage green, parity/contracts green.

Changed files and reasons:
- .claude/hooks/tests/skill-registry.test.ts — writeSkill defaults argument-kind handoff, adds test-kind-positional/missing/invalid fixtures, late probe gains handoff kind, probe reports 4 kinds, new test asserts handoff/positional/null/null.
- .claude/hooks/tests/skill-invocation-guard.test.ts — adds positional-allowed test (admin-project-init no args) and invalid-kind-blocked test (test-kind-invalid bogus).
- .claude/hooks/tests/harness/fixtures/pretool-skill-baseline.json — adds allowed_positional_no_args case (admin-project-init, no args, exit 0).
- .claude/hooks/tests/registry-path-normalization.test.ts — fixture gains argument-kind handoff.
- .claude/hooks/tests/rule-pipeline-order.test.ts — TEST_SKILL fixture gains handoff.
- .claude/hooks/tests/pretool-skill.test.ts — test-resume-gate fixture gains handoff.
- .claude/hooks/tests/posttool-skill.test.ts — test-pending-log fixture gains handoff.
- .claude/hooks/tests/ensure-spec-exists.test.ts — write-content fixture gains handoff.
- .claude/hooks/tests/hook-state.test.ts — write-content fixture gains handoff.
- .claude/hooks/tests/manifest-enforcement.test.ts — both write-content fixtures gain handoff.
- .claude/hooks/tests/shared-promotion.test.ts — test-workspace-default fixture gains handoff.
- .claude/hooks/tests/validate-handoff-schema.test.ts — ROUTE_FIXTURE plus 2 WRITE_CONTENT_SKILL_FIXTURE gain handoff.
- .claude/hooks/tests/validate-log-route.test.ts — dev-test-skill and dev-nosub-skill fixtures gain handoff.
- .claude/hooks/tests/validate-orchestrator-work.test.ts — write-content fixture gains handoff.
- .claude/hooks/tests/validate-phase-sequence.test.ts — write-content fixture gains handoff.
- .claude/hooks/tests/validate-spec-path.test.ts — write-content fixture gains handoff.
- .claude/hooks/tests/declared-output-window.test.ts — 3 fixtures gain handoff.
- .claude/hooks/tests/producer-consumer-bindings.test.ts — MALFORMED_PRODUCER fixture gains handoff.
- .claude/hooks/tests/phase-actor.test.ts — write-content fixture gains handoff.

Tests run:
- bun test ./skill-registry ./skill-invocation-guard ./posttool-skill — 12 pass, 0 fail.
- bun test --isolate (same 3 + validate-log-route + declared-output-window) — 56 pass, 0 fail.
- bun test --isolate registry-path + rule-pipeline + pretool-skill + ensure-spec + hook-state — 86 pass, 0 fail.
- bun test --isolate manifest + shared-promotion + validate-orchestrator + validate-phase-sequence + validate-spec-path — 35 pass, 0 fail.
- bun test --isolate producer-consumer + phase-actor — 46 pass, 0 fail.
- bun test --isolate validate-handoff-schema — 286 pass, 0 fail.
- bun test --isolate validate-parallel-execution (unchanged, not registry input) — 22 pass, 0 fail.
- bun run hooks:parity — 14 pass including allowed_positional_no_args.
- bun run contracts:verify — ok.
- Section 7 combined 5-file without --isolate: 19 fail from cross-file pollution; stashed original gives 28 fail, proving pre-existing. With --isolate: 56 pass.

Known limitations:
- validate-parallel-execution TEMP_SKILL lives under .temp, not .claude/skills, so out of criterion 1 scope; left unchanged, still green.
- scan-skill-shape / contracts-verify / frontmatter-fence / browser-core / orchestrator-wrapper / fork-probe / context-embed / scan-context-loading fixtures are scanner input or non-registry paths, left unchanged per section 4. Adding one line to T24 manual fixture would push 530 lines past budget 530, so not harmless there.
- write-lane-reachability malformed-YAML fixture unchanged per section 5.

Unverified criteria: none.

# Design: selftest-green-and-blocking

## Binding decisions, verbatim

### Is info-gathering in local-business-website a system phase or a user phase?
Operator 2026-09-12, verbatim: "1b - the user has to do it. It's sometimes the system".
Answer: restore `actor: user` on info-gathering in local-business-website.md. Reason: the phase is user-owned; the system only sometimes acts in it, which is delegation, not ownership. The four test assertions stay as written.
Foreclosed: ratifying `system` and moving tests (Q1-A). Not settled here: the delegation mechanism for the "sometimes the system" case, tracked in Not Yet Specified and by the transcription report in this chart's intake.

### How should content-writing-execution satisfy both the batch subroutine requirement and the authored-dispatch test?
Operator 2026-09-12: "2a". Keep `subroutines: [batch/batch-writer]` on content-writing-execution; exempt batch-route phases from the authored-dispatch check in test-parallel-execution-mandate.ts. Reason: test-only change, live dispatch keeps working, and the Skill-lane rebuild deletes the declaration and the exemption together. Foreclosed: fixturing batch inputs in the test (asserts an impossible live shape); removing the declaration (re-breaks L18 while the April exact-match rule exists). Carry to the rebuild chart: delete both the blueprint declaration and this exemption when batch/* subroutines go.

### How does hooks:selftest become blocking once green?
Operator 2026-09-12: "3a". The fix leaf edits `issues/config.yaml`: hooks:selftest moves from `advisory` to a named entry under `checks`; `test` and `test_changed` unchanged. Foreclosed: operator edit after merge.

### Which reviewed-list entry is missing from the vocabulary snapshot?
Settled by inspection 2026-09-12: commit 9df4cffb8 added `project_path` with `path_class: workspace-artifact-root` to `dev-build-astro/phases/font-setup` and the sweep list in test-input-manifest-vocabulary.ts was not refreshed. Add `dev-build-astro/phases/font-setup.inputs.required.project_path` to the reviewed list. Foreclosed: changing the binding itself.

### Standing creation-locked design lines
- Never mock auth.
- Server-side authorization on every non-public path.
- State changes as real backend mutations.
- No hardcoded secrets.
- No vanity tests.
- Mandatory negative and edge-case tests.
- Any chunk touching a user-visible flow must carry at least one verification command that exercises the flow end to end and leaves an artifact. Browser flows use Playwright only: headless Chromium, trace on, no video, installed as a consumer-repo dev dependency by the first chunk needing it. Non-browser flows use a real request or invocation. The gate judges the exit code and the completion half records the artifact path as evidence.
- Chunk ownership defaults to agent-owned. Only a step physically requiring the operator makes its chunk operator-owned, which parks at dispatch before any seat spawns. Credential access alone never qualifies.
- Every secret including production lives in the consumer repo's gitignored .env. The operator explicitly accepts that agents can read it. No secret vault, broker, or off-machine credential pile exists.

Current interpretation: the chunk terminology refers to this leaf's owned work. No user-visible flow is touched, so the end-to-end verification is the selftest chain itself. No human-only prerequisite exists.

## Leaf architecture
Owned surfaces:
- `.claude/workspaces/website/blueprints/local-business-website.md` line 18: `actor: system` becomes `actor: user`. Nothing else in the file changes.
- `.claude/hooks/tests/test-parallel-execution-mandate.ts` test at line 593: filter the authored phases before dispatch. A phase is batch-route when any entry of its declared `subroutines` starts with `batch/`. Use the blueprint parsing already in the test, no new helper module.
- `.claude/hooks/tests/test-input-manifest-vocabulary.ts` reviewed list near lines 52-88: one added string.
- `issues/config.yaml`: move the selftest command from `advisory` to `checks.selftest`. Remove the `advisory` key only if it becomes empty.

Exclusions:
- No change to validate-parallel-execution.ts, validate-handoff-schema.ts, phase-actor.ts, user-phase-gate.ts or any hook source. The suite goes green by aligning the fixtures with the resolved facts.
- No delegation mechanism for the "sometimes the system" case (chart Not Yet Specified).
- The pre-existing failure of `docs:check-merge-recipe-coverage` is not this leaf's.

Verification: run each of the four files alone with the preload, then the full `hooks:selftest` chain, then parity and contracts. The chain is a single `&&` list, so a pass proves every file.

Dependencies: none.

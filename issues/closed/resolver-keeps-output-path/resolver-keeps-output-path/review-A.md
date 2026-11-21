# Review A: resolver-keeps-output-path

Base: `7556d9d9b`. Reviewed head: `3736eea52`.
Verdict: `ready`.

## Scope checked

- Plan D1–D7 against the diff: D1 `handoff-resolver.ts:146`, D2 `:826` (path security at `:821` unchanged and first), D3 three SKILL.md manifests, D4 `orchestrator-wrapper.test.ts:204`, D7 `input-manifests.md:125` and `handoff-drafting.md:51,74`. D5 and D6 need no code and none was added.
- Design exclusions held: no `outputs.deliverable_dir` swap, no draft-time `validateSpecPath`, no directory creation, `design_system_path` and other consumed paths stay unclassed.
- Every other `path_class` reader (`grep path_class|write-destination` over `.claude/hooks` and `.claude/workflow/scripts`): `validate-handoff-schema.ts:395-400` (manifest shape, accepts it), `:739` (optional inputs only; the three `output_path` entries are required), `:772` (workspace placement only for `workspace-artifact-root`), `validate-producer-consumer-bindings.ts:405` (`output-destination`, D6). No unplanned consumer.
- No `AREA.md` in the diff. No lesson line touched.

## Docs

Opened `input-manifests.md` and `handoff-drafting.md` around the changed behavior. Both now state the write-destination exception and no other claim there contradicts the code.

## Tests vs criteria

- Criterion 1: `<skill> keeps a not-yet-created overlay output_path ...` × 3, real manifests through `getSkillInputs`, red on base (`check-c1-red-1795096294125-4144514.log`), green on head.
- Criterion 2: unsafe `..` and `/etc/...` cases × 3 and the missing consumed-input case × 3. Deliberate breaks red (`check-c2-break-security-…`, `check-c2-break-existence-…`).
- No mock of the unit under test; `fileExists` is the resolver's own injection seam.
- Test-Change trailers on `94e25bd95`: handoff-resolver adds cases only; orchestrator-wrapper narrows the forbidden class with the locked design as source. Both match the change.

## Verification evidence

- Report proofs on `3736eea52`: `c1-c2` 12 pass, `ow` 2 pass, `regression` 476 pass, `typecheck` 0, `akrogon verify` green.
- Specific concern (cheap checks do not run the hooks suite, and design-create-mockup fixtures carry `output_path`): `akrogon run-check --name review-a-handoff-suite -- bun test ./.claude/hooks/tests/validate-handoff-fixtures.test.ts ./.claude/hooks/tests/handoff-input-contract.test.ts ./.claude/hooks/tests/handoff-fit.test.ts ./.claude/hooks/tests/handoff.test.ts ./.claude/hooks/tests/apply-change-routes.test.ts ./.claude/hooks/tests/phase-capture.test.ts` → `check review-a-handoff-suite: 0 implementation/check-review-a-handoff-suite-1795096600084-264122.log`, 43 pass 0 fail.

## Fixes

None.

## Nits

None.

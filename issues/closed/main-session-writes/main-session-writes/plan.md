# Plan: main-session-writes

Seed #661. Recovery-shape 6a. Design and brief agree; no conflict notes.

## Decisions

- D1: `declaredOutputWindowKeysForPath(normalizedPath, now)` in `hook-state-tracking.ts`, beside `matchDeclaredOutputWindow`, returns the keys of the live windows covering the path (same prune loop, same `windowCoversPath` predicate) instead of a boolean. A window's dispatch skill is `resolveDispatchByWindowKey(key)?.skill`, the existing lookup over `state.skill_dispatches`, which shares the normalized handoff key.
- D2: `validate-orchestrator-work.ts` admission splits by caller: agent-id caller keeps `matchDeclaredOutputWindow(path)`; main caller (no agentId) needs at least one covering live window and every covering window's dispatch skill satisfying `isInlineSkill` from `skill-registry.ts`. A covering window with no resolvable dispatch skill is not registry-inline, so it refuses the main caller; the worker path is unchanged there. The header comment's `Admission requires a live window AND a non-empty agent_id` line is updated to state the rule.
- D3: `materializeMappingDecisions` treats an absent authoring file as `{ version: '1.0.0', decisions: [] }`, fed through the same normalize/validate/write path, so the canonical JSON is always produced. A present-but-invalid authoring file keeps throwing. `propose-map.md` gains one sentence stating the first-run case and that the authoring YAML is the durable decisions record the rerun extends; `mapping-decisions.json` is regenerated on every materialize call, so the YAML file, not the JSON, is what the agent keeps.
- D4: `technical-seo-fix.md` moves the manual plan to `.spec/workspaces/website/user/technical-seo-fix/<site-slug>/execution-plan.md` in review-and-plan step 5 and the Review and Plan handoff; deliverable-discovery reads the pack root `.spec/shared/deliverables/seo/technical-seo-audit/promotion.yaml` and enumerates the site packs beneath it; the `consumers:` append in consumption-finalize and its flow-line are deleted. `shared-promotion.ts` keeps seeding and carrying `consumers: []` per the design.
- D5: proof layout — window cases live in `declared-output-window.test.ts`, the write-verdict case in `validate-orchestrator-work.test.ts`, blueprint section checks in `blueprint-checkpoint-cadence.test.ts` (the file that already reads blueprint bodies), and the propose-map case in `verify-redirect-continuity-fixtures.ts` (which `redirect-region` also edits — merge-order only).

## Read-first

- `docs/reference-index.md` (grounding index) and `learnings/LESSONS.md`
- `.claude/hooks/infrastructure/hook-state-tracking.ts` (window state, `openDeclaredOutputWindow`, `resolveDispatchByWindowKey`, `anyLiveDeclaredOutputWindow`)
- `.claude/hooks/validation/validate-orchestrator-work.ts` (`validateWritePath` admission)
- `.claude/hooks/infrastructure/skill-registry.ts` (`isInlineSkill`)
- `.claude/hooks/tests/declared-output-window.test.ts` (fixture shape: `openDeclaredOutputWindow`, `authority`, `runWriteLane`)
- `.claude/skills/dev-build-redirects/scripts/propose-map.ts` and `redirect-contract.ts` (`materializeMappingDecisions`, `parseDocument`, `readSchemaValidated`)
- `.claude/skills/dev-build-redirects/subroutines/phases/propose-map.md`, `review-and-freeze.md`
- `.claude/workspaces/website/blueprints/technical-seo-fix.md`
- `.claude/hooks/infrastructure/shared-promotion.ts` (`writePromotionMetadata` writes one root `promotion.yaml` at `deliverables/seo/technical-seo-audit/`; site slugs are `rel` subtrees)

## Needed interfaces

- New: `declaredOutputWindowKeysForPath(normalizedPath: string, now?: number): string[]` exported from `hook-state-tracking.ts` and re-exported through `hook-state.ts`.
- Existing: `resolveDispatchByWindowKey(windowKey): SkillDispatch | null`, `isInlineSkill(skillName): boolean`, `openDeclaredOutputWindow(key, authority, now, dispatch?: DispatchIdentity)` for tests.
- `MappingDecisions` `{ version: '1.0.0', decisions: [] }` already validates against `schemas/mapping-decisions.schema.json`.

## Waves

Every unit owns disjoint paths, shares no test resource, and has no intra-wave dependency: one wave of three.

- U1 window admission: `.claude/hooks/infrastructure/hook-state-tracking.ts`, `.claude/hooks/infrastructure/hook-state.ts` (re-export), `.claude/hooks/validation/validate-orchestrator-work.ts`. Criterion tests committed in `20d845761` on `.claude/hooks/tests/declared-output-window.test.ts`.
- U2 propose-map absent authoring: `.claude/skills/dev-build-redirects/scripts/propose-map.ts`, `.claude/skills/dev-build-redirects/subroutines/phases/propose-map.md`. Criterion test committed in `20d845761` on `.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts`.
- U3 technical-seo-fix blueprint: `.claude/workspaces/website/blueprints/technical-seo-fix.md`. Criterion tests committed in `20d845761` on `.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts` and `.claude/hooks/tests/validate-orchestrator-work.test.ts`.

## Done-criteria proofs

### C1 — main writes `mapping-decisions.yaml` inside an inline dispatch's window

- Observation: `validateOrchestratorWork('Write', {file_path: inside})` returns `allowed: true` with a live window whose `skill_dispatches` record names an inline skill.
- Test: `main caller is admitted only inside a live window whose dispatch skill is inline` in `declared-output-window.test.ts`.
- Command: `bun test --isolate ./.claude/hooks/tests/declared-output-window.test.ts`
- Red at base: `check c1-c2-window-admission: 1 ...check-c1-c2-window-admission-1794993524265-3405331.log` — `main inside inline-skill window admitted` expected true, got false (main refused everywhere today).
- Size: seconds. Rerun trigger: any edit to `hook-state-tracking.ts`, `validate-orchestrator-work.ts`, `skill-registry.ts`, or the test.
- Condition check: D2's admission must not admit a window whose dispatch record is absent (covered by the unrecorded-window assert), must not admit when a covering window is forked (covering-window assert), and must not change worker admission (worker asserts). No other decision reaches this condition.

### C2 — main refused inside a forked window and outside any window

- Observation: same call returns `allowed: false` with `caller=main` inside a window whose dispatch skill is `context: fork`, inside a window with no dispatch record, and when a second covering window is forked; outside-window refusal is the existing `caller identity gates window admission` case in the same file.
- Test: same new case plus the existing caller-matrix case.
- Command: `bun test --isolate ./.claude/hooks/tests/declared-output-window.test.ts`
- Deliberate break: relaxed the admission to `matchDeclaredOutputWindow(path)` for every caller; `check c2-break-any-window: 1 ...check-c2-break-any-window-1794993555940-3410514.log` — forked and unrecorded refusal asserts go red. Reverted.
- Size: seconds. Rerun trigger: as C1.

### C3 — absent authoring file: static-route sources `live-route`, others `unresolved`; existing file keeps decisions

- Observation: `propose-map.ts` exits 0 with no authoring file, writes a canonical `decisions: []`, and the proposal marks `/about` `live-route` and `/gone` `unresolved`; an authored decision survives materialize; a schema-invalid authoring file throws.
- Test: `propose-map materializes an absent authoring file as zero decisions and keeps an existing file's decisions` in `verify-redirect-continuity-fixtures.ts`.
- Command: `bun .claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts` (the file's own runner; `bun test` does not run it).
- Red at base: `check c3-propose-absent: 1 ...check-c3-propose-absent-1794993530690-3406804.log` — `ENOENT` inside `parseDocument`, exit 1.
- Deliberate break: absent file reads as empty but schema validation is swallowed; `check c3-break-swallow2: 1 ...check-c3-break-swallow2-1794993601922-3424223.log` — the invalid-file refusal fails, and the existing `excluded row without reason` case fails the same way, proving the boundary distinguishes absent from invalid. Reverted.
- Condition check: D3 must only treat absence as empty, never a malformed file (invalid-file assert and existing schema-validation cases catch both swallows); must still write canonical JSON so `buildProposedMap` reads it (canonical-file assert); existing-file decisions kept (authored-decision assert; rerun chain `list inventory runs the real propose freeze emit verify chain` stays green).
- Size: minutes (the fixture file is a long suite; the case itself is seconds). Rerun trigger: edits to `propose-map.ts` or `redirect-contract.ts`.

### C4 — review-and-plan and handoff name the `user/` path; main can write it

- Observations: (a) the blueprint sections name `.spec/workspaces/website/user/technical-seo-fix/<site-slug>/execution-plan.md` and drop `deliverables/seo/technical-seo-fix`; (b) `validateSpecPath` and `validateOrchestratorWork` admit a main-caller Write of that path under the `website` workspace.
- Tests: `website/technical-seo-fix names the user execution plan in review-and-plan and its handoff` in `blueprint-checkpoint-cadence.test.ts`; `main session writes the technical-seo-fix execution plan under the workspace user lane` in `validate-orchestrator-work.test.ts`.
- Commands: `bun test --isolate ./.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts`; `bun test --isolate ./.claude/hooks/tests/validate-orchestrator-work.test.ts`
- Doc test red at base: `check c4-c5-docs2: 1 ...check-c4-c5-docs2-1794993687720-3531040.log` — section still names `deliverables/seo/technical-seo-fix`.
- Verdict test green at base (`check c4-verdict-user-lane: 0 ...check-c4-verdict-user-lane-1794993634334-3459699.log`), shown discriminating by pointing it at the old deliverables path under an active workspace: `check c4-break-old-path2: 1 ...check-c4-break-old-path2-1794993628795-3452619.log`. The `user/` lane needs no window.
- Size: seconds each. Rerun trigger: blueprint edit or write-guard edit.

### C5 — discovery lists a promoted pack from the root `promotion.yaml`; finalize writes nothing under `.spec/shared/`

- Observation: the `deliverable-discovery` section names the literal record path `.spec/shared/deliverables/seo/technical-seo-audit/promotion.yaml` and `.spec/shared/deliverables/seo/technical-seo-audit/`; the `consumption-finalize` section contains no `consumers:`, `.spec/shared/`, or `promotion.yaml` text. The root-record instruction is a literal contract value (the promotion record's fixed path), not a model choice; the discovery instruction's semantic fit stays with the reviewing seat's reading of the section.
- Tests: `website/technical-seo-fix discovery reads the root promotion record and lists site packs` and `website/technical-seo-fix consumption-finalize appends no consumer record and writes nothing shared`.
- Command: `bun test --isolate ./.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts`
- Red at base: `check c4-c5-docs2: 1 ...check-c4-c5-docs2-1794993687720-3531040.log` — discovery reads per-candidate `promotion.yaml` with no root record named; finalize still carries the `consumers:` append.
- Repair correction (2026-11-18, review-B F1): the discovery expectation now asserts the literal record path instead of an English-keyword regex; corrected expectation shown red on the reviewed head before the blueprint change (`check f1-corrected-red: 1 .../check-f1-corrected-red-1794994310041-3815250.log`) and green after (`check f1-corrected-green: 0 .../check-f1-corrected-green-1794994318703-3815487.log`).
- Condition check: D4 must not leave the `consumers:` append anywhere in the finalize section (the `not.toContain` assertions); `shared-promotion.ts` keeps `consumers: []` untouched per the design exclusion — the finalize section's `not.toContain('promotion.yaml')` catches a doc that still teaches an append.
- Size: seconds. Rerun trigger: blueprint edit.

## Docs affected

- `.claude/skills/dev-build-redirects/subroutines/phases/propose-map.md`: first-run case sentence (D3).
- `.claude/hooks/validation/validate-orchestrator-work.ts` header comment: admission rule line (D2).
- `.claude/workspaces/website/blueprints/technical-seo-fix.md`: plan path, discovery record, finalize append removal (D4).
- No other agent or human doc names the changed surfaces; `consumer-design-notes.md` keeps its promoted-pack description, which the new discovery text matches.

## Open limitations

- A stale `mapping-decisions.json` is always regenerated from the authoring YAML; the authoring file is the durable record (D3 note for review).
- `verify-redirect-continuity-fixtures.ts` is a long suite; its criterion case is a small tail of it, so its proof command reruns the whole file (minutes), not a slice.

## Grants

- None. `akrogon status` prints no `Missing:` lines, `readiness.yaml` carries no `inputs`, `produces` or `grants`, and all proofs are local test runs.

## Test commit

- `20d845761` `test: main-session-writes criterion proofs (#661 fail-first)` — four test files, trailers per touched file.

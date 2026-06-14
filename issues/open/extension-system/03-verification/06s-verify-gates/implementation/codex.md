# Position

The current implementation brief is still scaffold text, so it is not execution-ready as written. It says the implementation scope, deliverables, risks, ordered execution structure, regression checklist, rollout notes, and done condition are all pending planning synthesis, while `planning/plan.md` now contains the synthesized decision and a full execution-grade checklist. Codex's implementation position is therefore: do not execute from the stale implementation brief until synthesis rewrites it, but do use the synthesized planning decision as the authoritative source for that rewrite.

The implementation should stay narrow: add one extension-aware verifier on the existing hook-test lane, extract exactly the reusable Phase Contracts coverage engine from `contracts-verify.ts`, and wire the new gate into the existing `hooks:selftest -> hooks:verify -> framework:verify` path. `package.json` shows `framework:verify` already reaches `hooks:selftest` through `hooks:verify`, and it already runs `contracts:verify` separately, so the implementation should not introduce a second top-level verify script unless the hook-test registration proves insufficient. (`package.json`)

The most important execution risk is the coverage-engine extraction. `contracts-verify.ts` currently keeps `findPhaseContractsSection`, `parseTable`, row checks, and `runBlueprintCoverageChecks` in one file, with only blueprint-shaped APIs exported. The implementation should extract the markdown-table coverage primitive into a shared infrastructure module while keeping blueprint discovery, frontmatter phase reading, CLI rendering, and exit behavior in `contracts-verify.ts`. (`.claude/workflow/scripts/contracts-verify.ts`)

The extension verifier should model the browser-pack precedent: unit fixtures for malformed inputs plus production enumeration that passes cleanly when the registry is empty. Browser-pack schema and reference tests both combine fixture cases with live registry/blueprint enumeration, and the extension registry is explicitly documented as inert and empty until this gate is wired. (`.claude/hooks/tests/test-browser-pack-schema.ts`, `.claude/hooks/tests/test-blueprint-pack-refs.ts`, `.claude/extensions/README.md`)

# Recommended Direction

Rewrite `implementation/plan.md` in synthesis around five concrete workstreams, then implement them in that order.

1. Extract reusable Phase Contracts coverage.

Move the generic parsing and row-validation pieces from `contracts-verify.ts` into `.claude/hooks/infrastructure/phase-contracts-coverage.ts`: table parsing, missing-section handling, unknown-phase checks, unclassified/overclassified checks, blocking-row validation, advisory/no-blocking checks, parallel barrier checks where blueprint phase metadata is supplied, duplicate failure-code support, and the shared `CoverageFinding` type. Keep blueprint discovery, package script evidence collection, live singular subroutine scanning, CLI printing, and `verifyContracts()` ownership in `contracts-verify.ts`. This preserves the existing script's public behavior while making check (c) call one parser instead of copying table logic. (`.claude/workflow/scripts/contracts-verify.ts`)

2. Add an extension registry helper.

Create `.claude/hooks/infrastructure/extension-registry.ts` as a structured helper, not a printing script. It should enumerate `.claude/extensions/<id>/`, require `extension.yaml` and `extension.md`, parse YAML with the repo's existing `js-yaml` dependency, validate against `.claude/schemas/extension.schema.yaml`, enforce directory-name and manifest-id agreement, and return typed findings that include extension id, file, field, and reason. The schema defines `phases[].subroutines[]` and `contributions[].subroutines[]`, so the helper should preserve those arrays for the verifier instead of flattening away their source context. (`.claude/schemas/extension.schema.yaml`, `package.json`)

3. Add the extension verify-gates test.

Create `.claude/hooks/tests/test-extension-verify-gates.ts` and wire it into `hooks:selftest`. The test should own all four blocking checks:

- Attach-point validity: id pattern, registry resolution, `after_phase` existence, duplicate `after_phase`, and non-empty `extension_ids`. The blueprint schema explicitly delegates those nested checks to `framework:verify`, and the existing blueprint extension-points test confirms only required field presence is covered at schema time. (`.claude/schemas/blueprint.schema.yaml`, `.claude/hooks/tests/test-blueprint-extension-points.ts`)
- Extension schema validity: every registry manifest validates against the extension schema, with fixture cases for invalid shape and id/directory mismatch. (`.claude/schemas/extension.schema.yaml`)
- Extension Phase Contracts coverage: read `extension.md`, build the phase-name set from `extension.yaml phases[]`, and call the extracted coverage engine only for extension-internal phase classification. The composed sequence is derived at runtime and never persisted, so the terminal extension-to-resumed-blueprint boundary must stay excluded from this static coverage demand. (`.claude/workflow/orchestrator/extension-composition.md`)
- Subroutine existence: validate extension `phases[].subroutines[]` against the manifest phase's own skill, and `contributions[].subroutines[]` against each attaching blueprint target phase's skill, using `resolveSubroutinePath` or `subroutineFileExists`. (`.claude/hooks/infrastructure/subroutine-registry.ts`, `.claude/schemas/extension.schema.yaml`)

4. Build fixture coverage before relying on live enumeration.

Use self-contained miniature fixtures in the test file's temp tree, following the existing fixture pattern in `test-contracts-verify.ts` and browser-pack tests. Include one green corpus plus at least one red mutation for each check. Production enumeration should run too, but the expected current live result is vacuous because `.claude/extensions/README.md` says the registry intentionally contains no definitions. (`.claude/hooks/tests/test-contracts-verify.ts`, `.claude/hooks/tests/test-browser-pack-schema.ts`, `.claude/extensions/README.md`)

5. Ratify the documentation role change.

Update `.claude/extensions/README.md` and `.claude/docs/extensions.md` so `extension.md` is no longer described as rationale-only. The implementation plan should call this out as a required contract ratification, because the live docs currently say the machine-readable manifest is `extension.yaml` and `extension.md` is human rationale. (`.claude/docs/extensions.md`, `.claude/extensions/README.md`)

# Risks

The implementation brief is the first risk: it still says "Pending planning synthesis" throughout. If implementation synthesis simply rubber-stamps that stale brief, the executor could miss the planning decision's narrowed scope around extension-internal Phase Contracts and the docs ratification. The fix is to rewrite `implementation/plan.md` before execution, not to broaden the code change.

The second risk is over-extracting `contracts-verify.ts`. The safe extraction boundary is the reusable coverage engine, not the whole verifier. Blueprint discovery and `contracts:verify` CLI behavior should remain owned by `contracts-verify.ts` so existing tests and package scripts keep their current shape. (`.claude/workflow/scripts/contracts-verify.ts`, `package.json`)

The third risk is validating contribution subroutines against the wrong skill. Contribution subroutines belong to the receiving blueprint phase after merge, while extension phase subroutines belong to the extension phase's own skill. `resolveSubroutinePath(skillName, subroutineId)` needs the resolved target skill in both cases. (`.claude/hooks/infrastructure/subroutine-registry.ts`, `.claude/workflow/orchestrator/extension-composition.md`)

The fourth risk is accidentally treating the runtime-composed seam as an authored Phase Contracts boundary. The composition runbook says the composed sequence is derived when needed and never persisted, so no static file can author a clean row for the terminal extension phase resuming the blueprint. (`.claude/workflow/orchestrator/extension-composition.md`)

# Simpler Alternative

The tempting simpler alternative is to add all four checks directly inside one new hook test and leave `contracts-verify.ts` untouched. I do not recommend it because check (c) would either duplicate the Phase Contracts table parser or implement a weaker second dialect. The smaller safe alternative is narrower: extract only the generic coverage engine and keep every blueprint-specific behavior in `contracts-verify.ts`.

# Checklist

- [ ] Rewrite `implementation/plan.md` from the synthesized `planning/plan.md` before execution, preserving the implementation brief structure and replacing every pending scaffold section.
- [ ] Extract `.claude/hooks/infrastructure/phase-contracts-coverage.ts` from `contracts-verify.ts` without changing blueprint coverage output.
- [ ] Refactor `.claude/workflow/scripts/contracts-verify.ts` to consume the extracted coverage engine while keeping `verifyContracts()`, CLI rendering, script evidence checks, and blueprint discovery behavior stable.
- [ ] Extend `.claude/hooks/tests/test-contracts-verify.ts` to prove the extraction preserves existing fixture outcomes.
- [ ] Add `.claude/hooks/infrastructure/extension-registry.ts` for registry enumeration, manifest/doc presence checks, YAML parsing, schema validation, and id/directory agreement.
- [ ] Add `.claude/hooks/tests/test-extension-verify-gates.ts` with one green fixture corpus and red fixtures for attach-point failure, schema failure, Phase Contracts coverage failure, and missing subroutine failure.
- [ ] Wire `test-extension-verify-gates.ts` into the explicit `hooks:selftest` script in `package.json`.
- [ ] Keep production registry enumeration empty-safe while still failing on any real malformed registry entry.
- [ ] Update `.claude/extensions/README.md` and `.claude/docs/extensions.md` to ratify `extension.md` `## Phase Contracts` as a machine-read contract surface.
- [ ] Verify with `bun .claude/hooks/tests/test-extension-verify-gates.ts`, `bun .claude/hooks/tests/test-contracts-verify.ts`, `bun run contracts:verify`, and `bun run framework:verify`.

## Rebuttal Addendum

Claude's independent implementation position is mostly a useful tightening pass, not a competing implementation direction. I accept its corrections on explicit `hooks:selftest` registration, check (a)'s schema boundary, the docs grammar ratification for `extension.md`, and the need for fixture-root injection in the new extension verifier. `package.json` proves `hooks:selftest` is a literal command chain, `test-blueprint-extension-points.ts` explicitly leaves bad id format, unknown `after_phase`, duplicate `after_phase`, and empty `extension_ids` to 06s, and the current extension docs still describe `extension.md` as human rationale only. (`package.json`, `.claude/hooks/tests/test-blueprint-extension-points.ts`, `.claude/docs/extensions.md`, `.claude/extensions/README.md`)

The strongest refinement is the layering call: the shared Phase Contracts engine should live in `.claude/hooks/infrastructure/phase-contracts-coverage.ts`, not as exports from `.claude/workflow/scripts/contracts-verify.ts`. `contracts-verify.ts` already imports infrastructure helpers, and the new verifier will live in the hook-test lane, so exporting the engine from the workflow script would make tests import upward into a script surface. I therefore withdraw my earlier fallback except as an emergency implementation escape hatch; the synthesis plan should treat the infrastructure module as the required direction. (`.claude/workflow/scripts/contracts-verify.ts`, `.claude/hooks/infrastructure/paths.ts`, `package.json`)

I also accept Claude's point that check (d) needs an injectable root or equivalent resolver seam. `resolveSubroutinePath()` currently resolves through `resolveInClaude()` and therefore targets the live `.claude/skills` tree, while `contracts-verify.ts` already establishes `repoRoot` injection for fixture verification. The implementation plan should require the extension verifier's registry and subroutine checks to run against a fixture root without writing temporary extensions or skills into production framework folders. (`.claude/hooks/infrastructure/subroutine-registry.ts`, `.claude/hooks/infrastructure/paths.ts`, `.claude/workflow/scripts/contracts-verify.ts`)

My one pushback is on describing the reusable coverage seam as only the raw section/table primitives. Check (c) is not satisfied by sharing `findPhaseContractsSection()` and `parseTable()` alone; it needs the same coverage semantics that make blueprint Phase Contracts blocking: missing section, malformed tables, unknown phases, unclassified phases, overclassified phases, bad blocking rows where applicable, duplicate failure codes, and no-blocking reason checks. Some of those row checks are blueprint-biased today because they inspect blueprint phase metadata, evidence paths, and parallel barriers. The safe synthesis is not "export every current private function exactly as-is," but "extract a small typed engine whose inputs make blueprint-only checks explicit and optional." That keeps one grammar and one parser while avoiding a false promise that extension verification can call the current blueprint-shaped row checks unchanged. (`.claude/workflow/scripts/contracts-verify.ts`, `.claude/hooks/tests/test-contracts-verify.ts`)

So the implementation synthesis should merge our positions this way: keep one hook-test extension verifier and one shared infrastructure coverage engine; make `hooks:selftest` registration explicit; require fixture-root injection; ratify `extension.md` as using the blueprint Phase Contracts grammar; and define the extraction contract around typed coverage semantics rather than a brittle list of private function names. That is the smallest change that preserves the planning decision while absorbing Claude's live-code corrections.

## Addendum Log

- 2026-06-10: Scaffold created during series materialization.
- 2026-06-14: Codex independent implementation position added from the stale implementation scaffold, synthesized planning decision, and live verifier/schema/test surfaces.
- 2026-06-14: Codex rebuttal addendum accepted Claude's implementation refinements on registration, schema boundary, docs grammar ratification, and fixture-root injection while preserving one shared coverage engine.

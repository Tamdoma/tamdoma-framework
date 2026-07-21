# Implementation Brief

Status: Implemented and verified — awaiting independent review.

## Inherited Intent Snapshot

- **Requested change:** Retype `output_dir` and `root_directory` in the `dev-cf-workers-deploy` `prep` manifest from `type: path` to `type: string` so the skill's documented Cloudflare values validate and dispatch.
- **Execution outcome sought:** Prep handoff with `root_directory: "/"`, `output_dir: "dist"` validates; all genuinely-local `type: path` guards unchanged; regression coverage in place.
- **Why this implementation matters now:** Consumers are hard-blocked at `deployment-prep`; the canonical spawn lane cannot dispatch the phase at all.
- **Constraints and exclusions:** No relaxation of the generic `type: path` check; no `project_root` change; no fabricated local folders; no consumer-app remediation.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger:** Operator approval of this implementation synthesis (`I-synth → I-ready`).

## Implementation Scope

- Two manifest lines in the `prep` variant of `.claude/skills/dev-cf-workers-deploy/SKILL.md` (`output_dir`, `root_directory`: `type: path` → `type: string`) plus rewritten one-line descriptions.
- One extension to the already-registered `.claude/hooks/tests/test-input-manifest-vocabulary.ts`: a `prepDeployHandoff(overrides)` builder plus four test cases.
- Verification via the sandboxed focused test run, `bun run hooks:typecheck`, and `bun run hooks:verify`; a `reference-index.md` spot-check expected to be a no-op.

## Non-Goals

- No edits to `validate-handoff-schema.ts`, `paths.ts`, `path-security.ts`, `deploy-core.ts`, `cf-workers-deploy/index.ts`, or `package.json`.
- No edit to `createFixture` — the existing fixture already provides every local path a prep handoff needs (settled at synthesis; corrects the planning checklist's "extend `createFixture`" item).
- No new test file, no `hooks:selftest` wiring, no new `reference-index.md` row.
- No change to `bring_up`/`go_live` variants, optional entries, or any other skill's manifest.
- No hard-coded required-entry count and no manifest-derived auto-fill in the fixture.

## Deliverables

- Retyped `output_dir` and `root_directory` `prep` entries with Cloudflare Workers Builds descriptor-semantics descriptions.
- `prepDeployHandoff(overrides)` builder and four diagnostic-asserting test cases in `test-input-manifest-vocabulary.ts`, proven red before the manifest edit and green after.
- Passing `bun run hooks:typecheck` and `bun run hooks:verify`.

## Judge Synthesis

Both independent positions matched on all production decisions: prep-only retype, dual-semantics descriptions, an explicit seventeen-entry prep builder beside `deployHandoff`, `verified_inputs` limited to `project_root` and `project_config_path`, exact validator diagnostics in the failing assertions, and untouched validator/runtime/package surfaces. Three execution-mechanics forks arose and every one closed by concession inside the rebuttal round:

- **Focused-test invocation (resolved to Codex):** the registered `hooks:selftest` chain runs the vocabulary file through `spec-sandbox-preload.ts`, which redirects framework-owned `.spec/` fixture state to a temporary root. Both the red and the green run use `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-input-manifest-vocabulary.ts`; Claude's bare invocation is dropped.
- **`createFixture` posture (resolved to Claude):** `createFixture()` already creates `FIXTURE_ROOT_RELATIVE` as a directory (`project_root`) and `deploy.yaml` inside it (`project_config_path`) — the same reuse `deployHandoff` performs for `go_live`. Codex's conditional "extend only as needed" hardens into a preservation constraint: `createFixture` is untouched.
- **Execution ordering (resolved to Claude):** tests are written first and run once against the unedited manifest; the canonical prep case must fail (path-security rejects `"/"`, existence check rejects `dist`) before the retype lands. This is the only proof the passing test exercises the change, and it surfaces any unexpected fixture diagnostic before the manifest is touched.
- **Canonical-case assertion strength (Codex refinement, adopted):** the passing case asserts `valid: true` **and** that no error mentions `output_dir`, `root_directory`, or descriptor `verified_inputs` membership, keeping the boundary visible against any future non-blocking warning path.

Nothing in either file was discarded for cause; no fork needed a user call.

## Risks

- **Low — hidden required-field friction:** a prep handoff may trip validations beyond the seventeen inputs (outputs shape, `user_confirmation`). Mitigated structurally by red-first ordering: unexpected diagnostics surface on the first sandboxed red run against the real validator and are resolved in the builder, never in validator code.
- **Low — count drift:** the builder hard-codes no count and auto-fills nothing; a future required prep entry makes the canonical case fail loudly until the builder deliberately names the new value.
- **Negligible — description drift:** descriptions are prose only; `MANIFEST_VALUE_VALIDATORS` dispatches on `type` alone.

## Ordered Execution Structure

1. **Test extension (red).** In `test-input-manifest-vocabulary.ts`:
   - Add `prepDeployHandoff(overrides)` beside `deployHandoff`: `deploy_action: 'prep'`, `project_root: FIXTURE_ROOT_RELATIVE`, `project_config_path: PROJECT_CONFIG_RELATIVE`, explicit literals for the remaining required entries (`workspace`, `account_label`, `repo_owner`, `repo_name`, `repo_id`, `worker_name`, `production_branch`, `compatibility_date`, `build_command`, `workers_dev_url`, `zone_id`, `canonical_host` as strings; `custom_domains` as a string array), `root_directory: '/'`, `output_dir: 'dist'`, `verified_inputs: ['project_root', 'project_config_path']`, outputs per the existing pattern; `overrides` spreads into `inputs`.
   - Add four cases: canonical prep handoff → `valid: true` with no error mentioning `output_dir`, `root_directory`, or their `verified_inputs` membership; `project_root: '.spec/_does-not-exist'` → invalid with `references non-existent file`; `output_dir: ''` → invalid with `string cannot be empty`; `root_directory: ''` → same. Assert diagnostics by substring on the joined errors.
   - Run `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-input-manifest-vocabulary.ts`; the canonical case must fail against the unedited manifest.
2. **Manifest edit (green).** In `SKILL.md` `prep` variant only: both fields `type: path` → `type: string`; one-line sibling-style descriptions — `output_dir`: "Cloudflare Workers Builds static-assets directory inside the connected repo clone; written verbatim into wrangler assets.directory." — `root_directory`: "Cloudflare Workers Builds root-directory descriptor; '/' means the connected repo root containing the finalizer pair and package script."
3. **Verify.** Re-run the sandboxed focused test (all green), then `bun run hooks:typecheck` and `bun run hooks:verify`.
4. **Index spot-check (expected no-op).** Confirm the `reference-index.md` rows for the deploy skill and the vocabulary test name neither field's type; edit only if row text contradicts the retype.

## Review Addendum

Degraded self-QA completed because this environment exposes no reviewer-agent spawn tool. The review found no contract omissions, missed files, regressions, overscope, unnecessary duplication, naming drift, or unresolved verification gaps. It confirmed the two-file diff, the explicit prep fixture, the four required boundary tests, the unchanged preservation surfaces, and the no-op reference-index spot-check. The first full verification run reached the final root-state guard but failed because the new worktree's ignored root sentinel began absent and was materialized by the suite; retaining that standard generated sentinel and rerunning the same command passed.

### Quality Self-Check

- AQ-INVENTORY-01 — severity: none — Assessed `.claude/skills/dev-cf-workers-deploy/SKILL.md` as Agent Markdown (217 lines) and `.claude/hooks/tests/test-input-manifest-vocabulary.ts` as TypeScript (324 lines) using `git diff --numstat` and `wc -l`; the diff is 4 replacements in the manifest and 74 added test lines, with no new files, dependencies, exports, or clone relationships.
- AQ-COMPLEXITY-01 — severity: none — Manual McCabe count over `prepDeployHandoff` and the four added test callbacks measured cyclomatic complexity 1 each versus the advisory maximum 10; the counted constructs contain no branches, loops, catches, cases, conditionals, or short-circuit control flow. Maximum lexical nesting is 0 versus 4, maximum declared parameters is 1 versus 3, and the largest added function body is 36 physical lines versus 50.
- AQ-COGNITIVE-01 — severity: none — Cognitive complexity was not measured because the repository does not provide a Sonar-compatible analyzer in this execution contract; the smallest optional analyzer is `eslint-plugin-sonarjs`. The manual control-flow inventory above found no added control-flow constructs.
- AQ-DRY-01 — severity: none — Numeric duplicate-line density was not measured because no duplicate-code analyzer is installed; the smallest optional analyzer is `jscpd`. Manual diff inspection found no clone family meeting 100 tokens and 10 lines, and the four cases reuse the single `prepDeployHandoff` fixture instead of re-inlining the seventeen-entry handoff.
- AQ-MAINTAINABILITY-01 — severity: none — Maintainability Index was not measured because Halstead Volume is not produced by the repository's verification tooling; the smallest optional remedy is a TypeScript Halstead/MI analyzer. No new production function or runtime dependency was introduced.
- AQ-DEAD-CODE-01 — severity: none — Reference inspection found the new local helper used by all four added tests, with zero new exports, files, dependencies, or representable runtime states.
- AQ-CHURN-01 — severity: none — The diff adds one four-call-site fixture helper and four boundary tests, introduces no single-call-site abstraction or information-free comment, and changes only the two manifest entries required by the contract.
- AQ-MARKDOWN-01 — severity: none — The modified skill remains below the 500-line Agent Markdown threshold at 217 lines; the edit preserves heading structure and changes only the four intended machine-parsed frontmatter lines.
- AQ-SPEED-01 — low — No execution-time budget is declared; the focused green test completed in approximately 0.57 seconds, and the diff adds no production hot loop or repeated I/O path. The smallest remedy, if a budget becomes necessary, is a timed focused-test gate.

## Regression Checklist

- [x] Canonical prep handoff (`root_directory: "/"`, `output_dir: "dist"`) → `valid: true`; no error mentions either descriptor or its `verified_inputs` membership.
- [x] Non-existent `project_root` → `valid: false` with `references non-existent file` (proves the genuine `type: path` guard is intact).
- [x] Empty `output_dir` → `valid: false` with `string cannot be empty`.
- [x] Empty `root_directory` → `valid: false` with `string cannot be empty`.
- [x] Red run confirmed before the manifest edit; green run after.
- [x] `bun run hooks:typecheck` passes.
- [x] `bun run hooks:verify` passes (includes `hooks:selftest` with the extended vocabulary file and `hooks:parity`).
- [x] Preservation: `validate-handoff-schema.ts`, `paths.ts`, `path-security.ts`, `deploy-core.ts`, `cf-workers-deploy/index.ts`, `package.json`, and `createFixture` all untouched.
- [x] `project_root`/`project_config_path` remain `type: path` in all variants; `bring_up`/`go_live` unchanged.

## Rollout Notes

No rollout risk: the change relaxes validation only for two prep descriptor fields and is guarded downstream by deploy-core's pre-mutation `INVALID_CONFIG` preflight halts. No migration residue; no consumer action required beyond re-dispatching the previously blocked prep handoff.

## Done Means

The extended vocabulary test proves the four boundaries (red-then-green), the full hook verification chain passes, and a prep handoff carrying the skill's documented Cloudflare values dispatches through the canonical spawn lane.

## Grounding Anchors

- `.claude/skills/dev-cf-workers-deploy/SKILL.md` - live `prep` manifest; the two retype targets among seventeen required entries.
- `.claude/hooks/validation/validate-handoff-schema.ts` - `validatePathInput`, `validateStringInput`, `requiresVerification` diagnostic contracts the tests assert.
- `.claude/hooks/tests/test-input-manifest-vocabulary.ts` - `deployHandoff`, `createFixture`, `FIXTURE_ROOT_RELATIVE`, `PROJECT_CONFIG_RELATIVE`; regression home.
- `.claude/hooks/tests/harness/spec-sandbox-preload.ts` - fixture-isolation preload required for focused runs.
- `package.json` - `hooks:selftest` explicit per-file chain invoking the vocabulary file with the preload; `hooks:typecheck`/`hooks:verify` gates.
- `.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json` - prep branch already types both fields as JSON strings; corroborates the manifest as the mismatched layer.

## Doc/Code Tensions

1. **Planning checklist vs live fixture (diverged, resolved):** planning Workstream 2 instructed extending `createFixture` for prep local files; live `createFixture()` already creates the `project_root` directory and `project_config_path` file. Resolved: no fixture-helper edit; `createFixture` moves to the preservation list.
2. **Bare vs preloaded test invocation (diverged, resolved):** running the vocabulary file without `spec-sandbox-preload.ts` diverges from the registered `hooks:selftest` execution environment and its `.spec/` redirection contract. Resolved: both focused runs use the preloaded command.

## Addendum Log

- Scaffolded at import from portable seed `issues/open/deploy-descriptor-path.md`.
- Implementation synthesis: both positions plus round-1 rebuttals judged; production content unanimous; invocation fork resolved to Codex's preloaded command, fixture and ordering forks resolved to Claude's no-edit and red-then-green posture, Codex's stronger canonical assertion adopted; brief rewritten as the execution contract.
- Implementation pass: completed the two-file patch, red/green descriptor regression proof, full hook verification, proportional quality self-check, and degraded self-QA review.

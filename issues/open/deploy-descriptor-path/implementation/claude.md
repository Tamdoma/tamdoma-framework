# Position

The approved planning synthesis is execution-complete on the what; this position settles the how. The change is two manifest lines plus one test-file extension, and the live surfaces confirm the plan's shape with one correction: the planning checklist's "extend `createFixture`" item is unnecessary. The existing fixture already creates every local path a prep handoff needs — `FIXTURE_ROOT_RELATIVE` (`.spec/_test-input-manifest-vocabulary`) is a real directory usable as `project_root`, and `deploy.yaml` inside it is a real file usable as `project_config_path` (`.claude/hooks/tests/test-input-manifest-vocabulary.ts` `createFixture`, `FIXTURE_ROOT_RELATIVE`, `PROJECT_CONFIG_RELATIVE`). The existing `deployHandoff` helper already demonstrates exactly this reuse for the `go_live` variant (`.claude/hooks/tests/test-input-manifest-vocabulary.ts` `deployHandoff`). The prep extension therefore adds a handoff builder and test cases, and touches no fixture plumbing.

The retype target is confirmed live: `output_dir` and `root_directory` are `type: path` at lines 57-62 of the `prep` variant only, among seventeen required entries — fourteen `string`/`path` scalars, plus `custom_domains` as `array` (`.claude/skills/dev-cf-workers-deploy/SKILL.md` `inputs.variants[deploy_action=prep].required`). The validator contracts the tests will assert are live: `validatePathInput` emits `references non-existent file` on a missing local path, `validateStringInput` emits `string cannot be empty`, and `requiresVerification` keys on `type === 'path' || source === 'deliverable'` (`.claude/hooks/validation/validate-handoff-schema.ts` `validatePathInput`, `validateStringInput`, `requiresVerification`).

# Recommended Direction

Execute in red-then-green order so the test demonstrably exercises the manifest change:

1. **Test extension first (red).** Add to `test-input-manifest-vocabulary.ts`:
   - A `prepDeployHandoff(overrides)` builder modeled on `deployHandoff`: `deploy_action: 'prep'`, `project_root: FIXTURE_ROOT_RELATIVE`, `project_config_path: PROJECT_CONFIG_RELATIVE`, explicit literal values for all remaining required entries (`workspace`, `account_label`, `repo_owner`, `repo_name`, `repo_id`, `worker_name`, `production_branch`, `compatibility_date`, `build_command`, `workers_dev_url`, `zone_id`, `canonical_host` as strings; `custom_domains` as a string array), `root_directory: '/'`, `output_dir: 'dist'`, `verified_inputs: ['project_root', 'project_config_path']`, and `outputs` following the existing pattern. An `overrides` parameter (spread into `inputs`) keeps the failing cases one-liners without a second builder (`.claude/hooks/tests/test-input-manifest-vocabulary.ts` `deployHandoff`).
   - Four `test()` cases: canonical prep handoff → `valid: true` (this also proves the descriptors are not forced into `verified_inputs`, since the fixture omits them there); `project_root: '.spec/_does-not-exist'` → invalid with `references non-existent file` in the joined errors; `output_dir: ''` → invalid with `string cannot be empty`; `root_directory: ''` → same. Assert diagnostics via substring on `result.errors`, per the plan's diagnostic-assertion rule.
   - Run the file directly (`bun .claude/hooks/tests/test-input-manifest-vocabulary.ts`): the canonical case must FAIL against the unedited manifest (path-security rejects `"/"`, existence check rejects `dist`), proving coverage is real.
2. **Manifest edit (green).** Flip the two `type: path` lines to `type: string` and rewrite the descriptions in sibling style — one line each, stating Cloudflare Workers Builds descriptor semantics; `root_directory`'s keeps the `"/"` repo-root convention and does not claim the field is remote-only (`.claude/skills/dev-cf-workers-deploy/SKILL.md` `inputs.variants[deploy_action=prep].required[output_dir,root_directory]`). Suggested wording: `output_dir`: "Cloudflare Workers Builds static-assets directory inside the connected repo clone; written verbatim into wrangler assets.directory." — `root_directory`: "Cloudflare Workers Builds root-directory descriptor; '/' means the connected repo root containing the finalizer pair and package script."
3. **Verify.** Re-run the focused test file (all cases green), then `bun run hooks:typecheck` and `bun run hooks:verify` (`package.json` `hooks:typecheck`, `hooks:verify`).
4. **Index spot-check (expected no-op).** Confirm the `reference-index.md` rows for the deploy skill and the vocabulary test name neither field's type.

No `hooks:selftest` edit: the vocabulary file is already in the chain (`package.json` `hooks:selftest`).

# Risks

- **Low — hidden required-field friction:** a prep handoff may trip validations beyond the seventeen inputs (outputs shape, `user_confirmation`). Mitigation is inherent to red-first ordering: any unexpected diagnostic surfaces on the first red run against the real validator, not after the manifest edit, and is resolved in the fixture, never by touching validator code.
- **Low — count drift:** the builder intentionally hard-codes no count and auto-fills nothing; if the manifest later gains a required prep entry, the canonical case fails loudly until the builder names the new value (plan-locked posture).
- **Negligible — description drift:** wording is prose only; no runtime consumer parses descriptions (`.claude/hooks/validation/validate-handoff-schema.ts` `MANIFEST_VALUE_VALIDATORS` dispatches on `type` alone).

# Simpler Alternative

The plan is already minimal; the only further trim would be dropping the red-first step and editing the manifest before writing the tests. Rejected: it costs one command execution and is the only proof that the passing test exercises the retype rather than passing vacuously. Everything else — no new file, no fixture plumbing, no wiring — is already the trimmed shape.

# Checklist

- [ ] Add `prepDeployHandoff(overrides)` to `test-input-manifest-vocabulary.ts`, filling all seventeen live prep required entries explicitly; `verified_inputs: ['project_root', 'project_config_path']`.
- [ ] Add four test cases: canonical pass, non-existent `project_root` (assert `references non-existent file`), empty `output_dir`, empty `root_directory` (assert `string cannot be empty`).
- [ ] Run the file directly; confirm the canonical case is red against the unedited manifest.
- [ ] Edit `SKILL.md` prep variant: both fields `type: path` → `type: string`; descriptor-semantics descriptions in sibling one-line style; `"/"` convention retained for `root_directory`.
- [ ] Re-run the focused file: all green.
- [ ] `bun run hooks:typecheck` and `bun run hooks:verify` pass.
- [ ] Spot-check `reference-index.md` deploy and vocabulary-test rows (expected no-op).
- [ ] Preservation: no edits to `validate-handoff-schema.ts`, `paths.ts`, `path-security.ts`, `deploy-core.ts`, `cf-workers-deploy/index.ts`, `package.json`, or `createFixture`.

## Rebuttal Addendum

Codex's independent position and mine converge on every production decision: prep-only retype, descriptor-plus-local-preflight descriptions, the same four test assertions with exact validator diagnostics, `verified_inputs` limited to the two real paths, and no edits to validator, runtime, or `package.json`. Three points of divergence remain, one of which corrects my own position.

1. **Codex's focused-test command is right and mine was wrong — adopt Codex's.** Codex runs the file as `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-input-manifest-vocabulary.ts`; my position ran it bare. The `hooks:selftest` chain invokes every test file, including this one, through that preload, so the preload form is the canonical invocation and the bare form risks diverging from selftest behavior for a fixture that writes under `.spec/` (`package.json` `hooks:selftest`). The synthesis should carry Codex's command verbatim.

2. **Codex's `createFixture` checklist item should be tightened from "only as needed" to "no extension".** Codex hedges with "Extend `createFixture` only as needed for a valid prep handoff's local files." The need is decidable now, and the answer is none: `FIXTURE_ROOT_RELATIVE` already exists as a directory usable as `project_root`, and `deploy.yaml` inside it is a real file usable as `project_config_path` — the same reuse `deployHandoff` already performs for `go_live` (`.claude/hooks/tests/test-input-manifest-vocabulary.ts` `createFixture`, `deployHandoff`, `FIXTURE_ROOT_RELATIVE`, `PROJECT_CONFIG_RELATIVE`). Leaving the item conditional invites an unnecessary fixture edit; the synthesis should state `createFixture` is untouched and list it under preservation.

3. **Codex's ordering leaves the coverage proof implicit — adopt red-then-green.** Codex sequences manifest edit first, tests second. That order can never observe the canonical prep case failing under the unedited manifest, so nothing demonstrates the passing test actually exercises the retype rather than passing vacuously. Writing the tests first and running one red pass (canonical case fails on path-security rejection of `"/"` and existence rejection of `dist`, per `validatePathInput`) costs a single command and converts "the test passes" into "the test guards the change" (`.claude/hooks/validation/validate-handoff-schema.ts` `validatePathInput`). Codex's own fixture-false-negative risk is also mitigated by this: unexpected non-descriptor diagnostics surface on the red run, before the manifest is touched.

One confirmation rather than a challenge: Codex's citation that the skill-local JSON schema already models both fields as strings is accurate — `deploy-handoff.schema.json` declares `output_dir` and `root_directory` as `"type": "string"` in the prep branch, which independently corroborates that the manifest is the mismatched layer (`.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json` prep branch).

Net: adopt Codex's test invocation, my no-fixture-edit and red-then-green refinements, and the shared position everywhere else.

## Addendum Log

- Scaffolded at import from portable seed `issues/open/deploy-descriptor-path.md`.
- Independent implementation position written against the approved planning synthesis; phase confirmed `I-draft` via lifecycle read; corrected the plan's `createFixture` extension item (existing fixture paths already suffice) and set red-then-green execution order.
- Implementation rebuttal round 1 written against Codex's independent position: adopted Codex's preload test invocation as canonical, tightened the `createFixture` item to a no-edit preservation constraint, and pressed red-then-green ordering; confirmed Codex's `deploy-handoff.schema.json` corroboration.

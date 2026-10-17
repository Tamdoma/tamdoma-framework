# Brief 1: U-ADM thin admission

## 1. Goal
Admission validates a Skill handoff only against its receiving procedure's own declared inputs. It drops `verified_inputs`, the route flatten, in-phase provenance and admission-time path existence. A receiving contract that cannot load fails with a named error. Plan decisions D1, D2, D3, D4, D15.

## 2. Numbered acceptance criteria
1. The receiving manifest is chosen as follows (D1):
   - When the route lists subroutines, it is the first route entry's frontmatter `inputs:`.
   - When the route lists none, it is SKILL.md `inputs:`.
   - No union is built across entries.
   - Single-entry routes keep today's behavior, so no `deploy_action` pin widens.
2. Kept checks (D2):
   - envelope, skill match, log path, goal not blank;
   - each declared input's type, enum, bounds, one-of group and action selector;
   - `validatePathSecurity`.
3. Removed checks (D3):
   - `verified_inputs`: no longer read or required. A handoff carrying the key is still admitted.
   - `requiresVerification`, `manifestHasVerifiableEntries`, `validateVerifiedInputs`, `resolveEffectiveInputManifest`, `resolveInPhaseInputProvenance`, `resolveInPhaseInputKeys`, and the catch that returned an empty result.
   - In `validatePathInput`: the `existsSync`, `nonempty`, `statSync` and `accessSync` checks.
   - The exemptions that only fed the existence check: provenance, absent-by-decision, write-destination, equals-`deliverable_dir`.
   - The PCC-DLPR-003 re-check of `verified_inputs` and file existence.
   - Kept: `blueprintFileKey`, `INV_DECLARATION_NOT_FOUND`, and the write-content `unit_spec_path` fit read.
4. Named contract failure (D4). Refuse with `RECEIVING_CONTRACT_UNLOADABLE: <skill> <route> <file>: <cause>` in these cases:
   - the receiving procedure's file is missing for a declared route entry;
   - its frontmatter does not parse;
   - manifest validation throws.

   This replaces the `loadEffectiveManifest` warn-and-null, the `validateManifestInputs` early return when no manifest and its `console.warn` catch. A skill with no `inputs:` is admitted on the envelope checks.
5. Planned tests (written by A, do not edit):
   - `.claude/hooks/tests/thin-admission.test.ts` goes green (currently 4 red, 3 green).
   - The D15-edited files go green: `validate-handoff-schema.test.ts`, `handoff-resolver.test.ts`, `validate-handoff-schema-variant-inputs.test.ts`, `validate-handoff-schema-landing.test.ts`, `apply-change-routes.test.ts`. Currently 20 red. `deploy routes pair each route with its own deploy_action` stays green.
   - The rest of `.claude/hooks/tests` that imports the validator stays green.
6. Docs drop the `verified_inputs` instructions and existence-at-admission wording, one place each:
   - `.claude/workflow/orchestrator/handoff-drafting.md`, `handoff-schema.md`, `input-resolution.md`, `invoke-contract.md`, `parallel.md`, `kit/input-verification-prompts.md`;
   - `.claude/docs/input-manifests.md`, `.claude/docs/validation.md`.

   Leave each doc's `pending_halt` text alone. U-HALT owns it.

## 3. Read-first list
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/agent-latitude/new-rules-pilot/plan.md` (D1-D4, D15)
- `.claude/hooks/validation/validate-handoff-schema.ts`:
  - `validateHandoffSchema` 1830-1907, `loadEffectiveManifest` 1721-1728, `resolveEffectiveInputManifest` 1319-1339;
  - `resolveInPhaseInputProvenance` 408-439, `validateVerifiedInputs` 1088-1183, `validatePathInput` 858-881, `validateManifestInput` 995-1021, `validateManifestInputs` 1744-1767;
  - the PCC-DLPR-003 block near 1290-1310.
- `.claude/hooks/infrastructure/subroutine-registry.ts` `loadSubroutineInputs` 168-187 and the frontmatter read 107-125
- `.claude/hooks/infrastructure/skill-registry.ts` `getSkillInputs`, `parseRoutes`
- `.claude/hooks/infrastructure/enforcement/rules/handoff-schema.ts:93`
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces
- `subroutine-registry.ts`: add `readSubroutineInputs(skill, id): {kind:'inputs'; manifest: InputManifest} | {kind:'no-inputs'} | {kind:'missing'; file: string} | {kind:'unparseable'; file: string; cause: string}`. Keep `loadSubroutineInputs` for existing callers; tests call it on the first entry. Remove its parse warn only if every caller moves to the new function.
- `validate-handoff-schema.ts`:
  - export `resolveReceivingManifest(skill: string, route: string | null): {kind:'manifest'; manifest: InputManifest; file: string} | {kind:'none'}`;
  - throw `class ReceivingContractError extends Error {code='RECEIVING_CONTRACT_UNLOADABLE'; skill; route; file}`, which `validateHandoffSchema` turns into its error string;
  - remove the functions in criterion 3 and their exports.
  - Callers that must keep compiling: `scripts/validate-handoff.ts:13`, `validation/validate-handoff-fixtures.ts:106`, `dev-lens-connector/scripts/verify-connector-fixtures.ts:154`, `workflow/scripts/check-apply-change-proof.ts:243`, `workflow/scripts/run-residue-triage-proof.ts:295`. Grep for every importer of the removed exports and fix it.
- Owned paths:
  - `.claude/hooks/validation/validate-handoff-schema.ts`;
  - `.claude/hooks/infrastructure/subroutine-registry.ts`;
  - the docs in criterion 6;
  - any importer of removed exports outside test files.
- Prerequisites: none. Shared test resource: none.

## 5. Do-not, reasons and exceptions
- Do not edit any test file. Tests are locked after planning. A wrong or still-red planned test is a mismatch you return with evidence. Exception: none for workers.
- Do not touch `advance-phase.ts`, `skill-completion.ts`, `pending-halt` code or satellite skill scripts. Other units own them in this wave, and overlapping edits break the cherry-pick.
- Do not change `pretool-skill.ts` `runAdmission` or the enforcement rules. Admission 1.2 keeps them unchanged.
- Do not add a skill list, flag or env switch. Design admission 1.6 makes the git revision the only switch.
- Do not remove path security. It guards traversal, not existence.
- Do not run hooks with cwd set to this worktree in a way that commits or resets it (lesson 2026-09-12).

Reasons and exceptions restated: tests are A's, with no exception. Other units' paths stay untouched so the picks stay clean. Kept checks stay because the design keeps them. No switch, because the revision is the switch.

## 6. Ordered steps
1. Add `readSubroutineInputs` and `resolveReceivingManifest` with `ReceivingContractError` (criteria 1, 4). Run `thin-admission.test.ts`.
2. Remove the `verified_inputs` path, the flatten and provenance (criterion 3). Run the D15 files.
3. Remove the existence checks and exemptions in `validatePathInput` and `validateManifestInput`, and the PCC-DLPR-003 re-check (criterion 3). Run the D15 files.
4. Fix importers of removed exports, then run `bun run hooks:typecheck`.
5. Run the validator-importing tests listed in section 7.
6. Edit the docs (criterion 6).
7. Commit.

Advisory size: about 12 files and under 50 turns.

## 7. Commands
Run from the worktree root, each through `akrogon run-check --name <label> -- <cmd>`:
- `bun test ./.claude/hooks/tests/thin-admission.test.ts`
- `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts ./.claude/hooks/tests/handoff-resolver.test.ts ./.claude/hooks/tests/validate-handoff-schema-variant-inputs.test.ts ./.claude/hooks/tests/validate-handoff-schema-landing.test.ts ./.claude/hooks/tests/apply-change-routes.test.ts`
- `bun test ./.claude/hooks/tests/validate-handoff-schema-at-most-one.test.ts ./.claude/hooks/tests/audit-phase-inputs.test.ts ./.claude/hooks/tests/backlink-run-identity.test.ts ./.claude/hooks/tests/analytics-config-contracts.test.ts ./.claude/hooks/tests/blueprint-resolution.test.ts ./.claude/hooks/tests/declared-output-window.test.ts ./.claude/hooks/tests/handoff-fit.test.ts ./.claude/hooks/tests/validate-phase-sequence.test.ts`
- `bun run hooks:typecheck`

Install first: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.

## 8. Done-when, evidence and report
- Done when every criterion holds, each command above is green with its `check <label>: <exit> <path>` line cited, and one or more commits sit on your detached HEAD.
- A pre-existing red in the section 7 third command that your diff did not cause: report it with its log and do not fix it.
- Do not commit test files.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

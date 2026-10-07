# Brief 2 (U2): Required-binding value checks at existing owners

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/placeholder-binding-scope-u2`
Base commit: `09f8b8047c826a5cc98d1d02b925427b3afcc062` (AKROGON_BASE)

## 1. Goal

With the lexical scanner gone (other unit), unresolved required bindings must still be rejected by their owners (plan D4, D6, D7; implementation notes N1–N3 in plan.md are binding). Three owners get value-resolution checks; no general wording scan is added anywhere.

## 2. Acceptance criteria

1. `validateYamlFrontmatter` on `.spec/config.md`:
   - `mode: blueprint` with `blueprint` absent → blocked, error names `blueprint`.
   - `mode: blueprint` with `blueprint: "[blueprint-name]"` (or any `^[.*]$` bracket token) → blocked, names `blueprint`.
   - A required field holding an unresolved bracket token → blocked, names the field (`mode`/`started` already reject via enum/datetime — keep that behavior; the token rule is the named guard for required fields whose rules don't already reject the token).
   - `mode: blueprint` with a real `blueprint` value, and `mode: direct` config → allowed.
   - A config body containing quoted wording (`"Coming Soon"` in prose) → still allowed (no lexical scan).
2. `validateDeployAccounts` on `.spec/shared/infrastructure/deploy-accounts.yaml`: each required non-env account field (`label`, `github_owner`, `github_provider_account_id`, `workers_dev_subdomain`) must be present, a non-empty string, and not a bracket token — violations blocked naming the field. `cf_account_id_env`, `cf_api_token_env` absent → blocked naming the field (they are required bindings). `emdash.email_sender_domain_env` is required only when `emdash` is present. All existing `*_env` `^[A-Z][A-Z0-9_]*$` checks keep working.
3. `validateHandoffSchema` on a `write-content` handoff with `inputs.unit_spec_path`:
   - Spec file unreadable/missing → error naming `unit_spec_path` (fail closed).
   - `inputs.business.name` absent, empty, or a bracket token → error naming `inputs.business.name` (any `unit_type`).
   - `inputs.business.usps` absent or empty-array/all-token for `service-page`, `location-page`, `solution-page`, `industry-page`, `resource-page`, `case-study-page`, `core-pricing` → error naming `inputs.business.usps`.
   - `usps` elements that are bracket tokens or empty strings → error naming `inputs.business.usps`.
   - Valid spec → no new error.
4. `bun test --isolate ./.claude/hooks/tests` passes; each new check has one negative case through the owner's real exported function and one positive case, in the existing test files.

## 3. Read-first

- `.claude/hooks/validation/validate-yaml-frontmatter.ts` — `validateFrontmatter` conditional-required lane (`required_unless` exists; `required_when` is declared by `config.schema.yaml:18` but never implemented — N1).
- `.claude/schemas/config.schema.yaml` — required `mode`, `started`; `blueprint.required_when`.
- `.claude/hooks/validation/validate-deploy-accounts.ts` and `.claude/skills/dev-cf-workers-deploy/data/deploy-accounts.schema.json` — required field list.
- `.claude/hooks/validation/validate-handoff-schema.ts` (esp. `validateBusinessDataPath` ~:1608 and the `validateHandoffSchema` sequence ~:1625-1660) — the new check runs after `validateBusinessDataPath`.
- `.claude/skills/write-content/kit/contracts.md` — unit-type → required `inputs.business.*` map (`usps` required in the local and national blocks only).
- `.claude/hooks/tests/validate-yaml-frontmatter.test.ts`, `validate-deploy-accounts.test.ts`, `validate-handoff-schema.test.ts` — existing test patterns to extend (fixtures for unit specs already exist near `SHARED_BUSINESS_DIR`/`unit_spec_path` tests; reuse them).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

Owned paths:
- `.claude/hooks/validation/validate-yaml-frontmatter.ts` — implement `required_when: "<field> == <value>"` parsing parallel to `required_unless` (string equality on `frontmatter[field]`); when it fires, absent or non-string/empty/bracket-token value errors naming the field. Also add the bracket-token (`^\[.*\]$`, case-insensitive, trimmed) rejection for `required_fields` string values.
- `.claude/hooks/validation/validate-deploy-accounts.ts` — presence + non-empty + non-token for the required non-env fields; presence for `cf_account_id_env`/`cf_api_token_env`; same shape for `emdash.email_sender_domain_env` when `emdash` exists.
- `.claude/hooks/validation/validate-handoff-schema.ts` — new private check `validateBusinessBindings(h, errors)` called in the existing sequence after `validateBusinessDataPath`; fires only when `h.skill === 'write-content'` (or a `write-content` subroutine dispatch shape — match how the file already resolves `h.skill`) and `h.inputs.unit_spec_path` is a string; parse YAML spec via `js-yaml` (already a dep; see `validate-deploy-accounts.ts` for import pattern), resolve path with the file's existing `normalizeRepoRelativePath`/resolve helpers (`resolveHandoffPath` pattern near :1660).
- `.claude/hooks/tests/validate-yaml-frontmatter.test.ts`, `.claude/hooks/tests/validate-deploy-accounts.test.ts`, `.claude/hooks/tests/validate-handoff-schema.test.ts` — new cases only.

Error messages follow the file's existing style and name the binding key exactly (`blueprint`, `label`, `inputs.business.name`).

## 5. Do-not

- No bracket/wording scan on free-text or non-required fields — only declared required bindings are rejected; a quoted-wording value in a free-text field must still pass.
- Do not touch `index.ts`, `validate-placeholders.ts`, `validation-profile.ts`, skill docs, or fixtures owned by other units.
- Do not validate `unit_type` against new enums or add checks beyond the listed keys.
- Do not create new validators or files; extend the three existing owners.
- A commit changing an existing test-matched file ends with `Test-Change: <exact path> <reason>` trailers, one per file; added cases only, note that no existing expectation changed.
- Scope/interface conflicts return as mismatch with evidence.

## 6. Ordered steps

1. `bun install` in the worktree.
2. Write the failing test cases first in the three test files; run each file (`bun test --isolate ./.claude/hooks/tests/<file>`) → red for the new assertions.
3. Implement D4 (yaml-frontmatter), D6 (deploy-accounts), D7 (handoff-schema).
4. Re-run the three test files → green; then `bun test --isolate ./.claude/hooks/tests`.
5. Run the section-7 command.
6. Commit on the leaf branch with `Test-Change:` trailers.

Advisory size: ~6 files, under 35 turns.

## 7. Commands

`AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062 bun run hooks:parity && bun run contracts:verify`

## 8. Done-when

All acceptance criteria green, pasted results, commit SHA reported.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

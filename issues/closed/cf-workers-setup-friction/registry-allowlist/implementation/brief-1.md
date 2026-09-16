# Brief 1: registry-allowlist — spec-path entry, env-name validator, wiring, tests

## 1. Goal

Implement plan.md D1–D6 for leaf `registry-allowlist`: admit `.spec/shared/infrastructure/deploy-accounts.yaml` in the spec-path lane and enforce env-name-only values on its credential-reference fields during Write.

## 2. Numbered acceptance criteria

1. `decideSpecPath('.spec/shared/infrastructure/deploy-accounts.yaml', null)` returns `allowed: true`; `decideSpecPath('.spec/shared/infrastructure/other.yaml', null)` returns `allowed: false`.
2. `preWriteValidation` on the registry path with a schema-complete document (per `deploy-accounts.schema.json`: `_schema_version: "1.0.0"`, one `accounts` entry with all required fields, `*_env` values like `CF_API_TOKEN_PROD`, free-string `label`/`github_owner`/`workers_dev_subdomain`) returns `allowed: true`.
3. Same document with `cf_api_token_env: "cf-api-token"` returns `allowed: false` and the failing result's `message` contains `cf_api_token_env` and the env-name rule text; a second row with `github_token_env: "MY TOKEN"` (space) also blocks.
4. `bun run hooks:parity && bun run contracts:verify` exit 0 (run as the changed-tests command in section 7).

## 3. Read-first list

- `.claude/hooks/validation/validate-spec-path.ts:320-360` — `buildRootControlPatterns`; copy the `partner.yaml` `prefixedPattern` entry (:340-343).
- `.claude/hooks/index.ts:48-86` — `validatePathStateAndBatch` insertion point after the spec-path gate; `runProfiledCheck` for contrast (do not use it, see D3).
- `.claude/hooks/validation/validate-yaml-frontmatter.ts:349-400` — why SCHEMA_MAP cannot serve a plain-YAML file.
- `.claude/hooks/infrastructure/paths.ts:84` — `normalizeRepoRelative`.
- `.claude/skills/dev-cf-workers-deploy/data/deploy-accounts.schema.json` — document shape; `cf_account_id_env`, `cf_api_token_env` required; `build_token_uuid_env`, `github_token_env` optional.
- `.claude/hooks/tests/write-lane-reachability.test.ts:1-35,565-570` — temp-root + in-process `preWriteValidation` pattern to copy.
- `.claude/hooks/tests/harness/temp-project-root.ts` — `createTempProjectRoot` sets `CLAUDE_PROJECT_DIR` + `TAMDOMA_TEST_SPEC_ROOT`.
- `.claude/hooks/infrastructure/validation-profile.ts:28-75` — pinned tables; do not touch.
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

1. `.claude/hooks/validation/validate-spec-path.ts` — add one `prefixedPattern` in `buildRootControlPatterns` immediately after the `partner.yaml` entry: `pattern: /shared\/infrastructure\/deploy-accounts\.yaml/`, `description: 'deploy account registry file'`, `displayPattern: '.spec/shared/infrastructure/deploy-accounts.yaml'`, `scope: 'root'`, `family: 'control-plane'`, `extractAgent: () => null`.
2. `.claude/hooks/validation/validate-deploy-accounts.ts` — NEW. Export `validateDeployAccounts(filePath: string, content: string): { allowed: boolean; message: string }`. Return `{ allowed: true, message: 'Not the deploy accounts registry' }` when `normalizeRepoRelative(filePath)` is not `.spec/shared/infrastructure/deploy-accounts.yaml`. Otherwise `load` the full content with `js-yaml`; parse failure → `{ allowed: false, message: 'BLOCKED: ...' }` naming the file and parse error. For each object entry of `doc.accounts` (when `accounts` is an array), check present fields `cf_account_id_env`, `cf_api_token_env`, `build_token_uuid_env`, `github_token_env` against `/^[A-Z][A-Z0-9_]*$/`; any present value that is not a string or fails the pattern → block with a message naming the field and the env-name-only rule (e.g. `cf_api_token_env must be an environment variable name matching ^[A-Z][A-Z0-9_]*$`). `accounts` absent/non-array/non-object entries: out of scope, allow — document shape stays with the consumer JSON schema.
3. `.claude/hooks/index.ts` — import `validateDeployAccounts`; in `validatePathStateAndBatch`, after the spec-path block and before the `state.md` transition check, call it directly (NOT via `runProfiledCheck` — registering a new profile id would force edits to the pinned `EXPECTED`/`CANONICAL_ORDER` tables in `validation-profile.test.ts`). Push `{ hook: 'deploy-accounts', ...result }` into `results`; on `!result.allowed` return `{ allowed: false, results }`.
4. `.claude/hooks/tests/validate-deploy-accounts.test.ts` — NEW owner test file. Setup: `createTempProjectRoot('validate-deploy-accounts-')`, `cpSync` `.claude/skills` into the temp root, then `require('../index')` for `preWriteValidation` and `../validation/validate-spec-path` for `decideSpecPath`; `afterAll` cleanup via `project.cleanup()`. Cases per criterion 1–3.
5. `.claude/hooks/checksums.json` — regenerate LAST via `bun .claude/hooks/scripts/generate-checksums.ts` after all hook-tree edits.

## 5. Do-not, reasons and exceptions

- Do NOT add a `SCHEMA_MAP` entry or a `.claude/schemas/` file for this check — `validateYamlFrontmatter` requires `---` frontmatter; `deploy-accounts.yaml` is a plain YAML document and would always fail "requires YAML frontmatter".
- Do NOT register a new validator id in `SAFETY_BASE`/`VALIDATOR_CATEGORIES`/`PROFILES` — `validation-profile.test.ts` pins those tables verbatim; the check must block always, so it is invoked directly.
- Do NOT enforce required fields, `additionalProperties`, or non-credential field shapes — the design limits this check to the env-name pattern on `*_env` fields; full shape stays with `deploy-accounts.schema.json` consumers.
- Do NOT touch `quickref.md`, other `shared/` lanes, or any file outside the change list.
- Do NOT write any file under `issues/` in the worktree, and do not commit — B owns artifacts and the commit.
- If a binding fact here conflicts with the live code, return a mismatch naming the conflict, the evidence, and the smallest brief correction — do not change scope or interfaces yourself; the exception is a revised brief from B.

Restated: the exclusions above exist because the frontmatter path is structurally incompatible, the profile tables are pinned by tests, the design scopes the check narrowly, and issue artifacts live only in the registered checkout; the only exception is a revised brief from B.

## 6. Ordered steps

1. Write the test file first (`.claude/hooks/tests/validate-deploy-accounts.test.ts`) covering criteria 1–3; run `bun test --isolate ./.claude/hooks/tests/validate-deploy-accounts.test.ts` and capture the red output (criterion 1 fails: path currently blocked).
2. Add the `prefixedPattern` entry in `validate-spec-path.ts` (criterion 1).
3. Create `validate-deploy-accounts.ts` and wire it into `index.ts` (criteria 2–3).
4. Re-run the test file; capture green output.
5. Regenerate `.claude/hooks/checksums.json` (must be the last hook-tree write).
6. Run the section-7 command; paste results.

Advisory size: about 4 files plus checksums, under 20 turns.

## 7. Commands

Changed-tests command (run from the worktree root):

```bash
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

with `AKROGON_BASE=d6e72a03015913ca91dd87ffcc5e7f7af1b064ac` exported. The targeted test command `bun test --isolate ./.claude/hooks/tests/validate-deploy-accounts.test.ts` (note the `./` prefix) is the derived red/green evidence for criteria 1–3.

## 8. Done-when, evidence and report

All four criteria hold with pasted command output: red-then-green for the new test file, and the section-7 command exiting 0. Report limitations explicitly (e.g. the check does not enforce document shape beyond `*_env` fields — that is intended scope, not a defect).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

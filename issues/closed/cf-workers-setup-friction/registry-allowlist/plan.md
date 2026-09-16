# Plan: registry-allowlist (slot B, direct synthesis — debate off)

## Decisions

- **D1 — Spec-path entry.** Add one `prefixedPattern` to `buildRootControlPatterns` in `.claude/hooks/validation/validate-spec-path.ts`, immediately after the `partner.yaml` entry (:340-343): `pattern: /shared\/infrastructure\/deploy-accounts\.yaml/`, `description: 'deploy account registry file'`, `displayPattern: '.spec/shared/infrastructure/deploy-accounts.yaml'`, `scope: 'root'`, `family: 'control-plane'`, `extractAgent: () => null`. Verified live: today `decideSpecPath('.spec/shared/infrastructure/deploy-accounts.yaml', null)` returns `BLOCKED: Malformed framework-owned control-plane path`; the entry flips it to allowed while `.spec/shared/infrastructure/other.yaml` stays blocked (the family check rejects unmatched control-plane paths).
- **D2 — Content check is a new validator, not SCHEMA_MAP.** The design's preferred surface is unusable: `validateYamlFrontmatter` requires `---` frontmatter (`extractFrontmatter` returns null without it → "requires YAML frontmatter"), and `deploy-accounts.yaml` is a plain YAML document. So the check lands on the design's fallback: a path-scoped check where Write content is available. New module `.claude/hooks/validation/validate-deploy-accounts.ts` exporting `validateDeployAccounts(filePath: string, content: string): { allowed: boolean; message: string }`. It returns `{ allowed: true }` for any path that does not normalize (via `normalizeRepoRelative`) to `.spec/shared/infrastructure/deploy-accounts.yaml`; otherwise `js-yaml` `load`s the whole content (parse failure → block naming the file and the parse error), then for each object entry of `doc.accounts` checks the four credential-reference fields `cf_account_id_env`, `cf_api_token_env`, `build_token_uuid_env`, `github_token_env`: when present, each must be a string matching `^[A-Z][A-Z0-9_]*$`; failures block with a message naming the field and the env-name-only rule. `accounts` absent, non-array, or containing non-object entries is out of scope — the design limits this check to the env-name pattern on `*_env` fields only; full document shape stays with the consumer schema (`dev-cf-workers-deploy/data/deploy-accounts.schema.json`).
- **D3 — Call site: direct invocation in `validatePathStateAndBatch`, after the spec-path gate.** In `.claude/hooks/index.ts`, inside `validatePathStateAndBatch` (:70-86), after `validateSpecPath` succeeds and before the `state.md` transition check, call `validateDeployAccounts(filePath, content)` directly — not via `runProfiledCheck`. Reason: `validation-profile.test.ts` pins `EXPECTED` severities and `CANONICAL_ORDER` for every profile; registering a new validator id in `SAFETY_BASE`/`VALIDATOR_CATEGORIES` would force edits to that pinned table and a CLI-dump order change. A direct call keeps the check BLOCK-always (matching the secret rule's intent) with zero profile-table churn. Push `{ hook: 'deploy-accounts', ...result }` into `results` and return `{ allowed: false, results }` on failure, mirroring the spec-path block shape.
- **D4 — Owner test file.** Create `.claude/hooks/tests/validate-deploy-accounts.test.ts` (owner for the new module; also covers the spec-path entry). Setup mirrors `write-lane-reachability.test.ts`: `createTempProjectRoot('validate-deploy-accounts-')` (sets `CLAUDE_PROJECT_DIR` + `TAMDOMA_TEST_SPEC_ROOT`), `cpSync` the `.claude/skills` subtree into the temp root, then `require` `../index` (`preWriteValidation`) and `../validation/validate-spec-path` (`decideSpecPath`). `preWriteValidation` already runs in-process in that suite (:567), and `updateToolCallCount` mkdirs the state dir under the temp `.spec`. Never spawn a hook against the checkout cwd (lesson 2026-09-12).
- **D5 — Test cases map to criteria 1–3.** (a) `decideSpecPath('.spec/shared/infrastructure/deploy-accounts.yaml', null)` → `allowed: true`; `decideSpecPath('.spec/shared/infrastructure/other.yaml', null)` → `allowed: false`. (b) `preWriteValidation` on the registry path with a schema-complete document (`_schema_version: "1.0.0"`, one `accounts` entry with all required fields, `*_env` values like `CF_API_TOKEN_PROD`, free-string `label`/`github_owner`/`workers_dev_subdomain`) → `allowed: true`. (c) Same document with `cf_api_token_env: "cf-api-token"` (lowercase/punctuation) → `allowed: false`, and the failing result's `message` contains `cf_api_token_env` and the env-name rule text — assert message content, not only the flag. Add a second negative row (`github_token_env: "MY TOKEN"` with a space) to cover the space case the criterion names.
- **D6 — Checksums last.** Regenerate `.claude/hooks/checksums.json` via `bun .claude/hooks/scripts/generate-checksums.ts` after all hook-tree edits (it pins `validation/validate-spec-path.ts`, `index.ts`, and the new validator + test files). Per lesson 2026-09-13, checksum regeneration is the last write to the hook tree; re-run after any post-generation edit or rebase.

## Read first

1. `.claude/hooks/validation/validate-spec-path.ts:320-360` — `buildRootControlPatterns`; the `partner.yaml` entry being mirrored.
2. `.claude/hooks/index.ts:48-86` — `runProfiledCheck`, `validateProfiledFrontmatter`, `validatePathStateAndBatch` (insertion point after the spec-path gate).
3. `.claude/hooks/validation/validate-yaml-frontmatter.ts:349-400` — why SCHEMA_MAP cannot serve a plain-YAML file (frontmatter requirement).
4. `.claude/hooks/infrastructure/paths.ts:84` — `normalizeRepoRelative` for the path gate inside the new validator.
5. `.claude/skills/dev-cf-workers-deploy/data/deploy-accounts.schema.json` — document shape; the four `*_env` fields; which fields are required vs optional.
6. `.claude/skills/dev-cf-workers-setup/kit/quickref.md` — Secret Rule (env var names only) and the `repair_registry` write this unblocks.
7. `.claude/hooks/tests/write-lane-reachability.test.ts:1-35,565-570` — temp-root + in-process `preWriteValidation` pattern to copy.
8. `.claude/hooks/tests/harness/temp-project-root.ts` — `createTempProjectRoot` env handling.
9. `.claude/hooks/infrastructure/validation-profile.ts:28-75` — the pinned tables D3 avoids touching.
10. `learnings/LESSONS.md` — 2026-09-12 checkpoint-gate worktree destruction; 2026-09-13 checksums-after-post-generation-edits; 2026-09-13 leaf-artifacts-authoritative-checkout.

## Required interfaces

- `decideSpecPath(normalized: string, workspace: string | null): { allowed: boolean; message: string }` — already exported.
- `preWriteValidation(filePath: string, content: string, context?): { allowed: boolean; results: any[] }` — already exported from `index.ts`.
- `normalizeRepoRelative(filePath: string): string` — from `infrastructure/paths`.
- `load` from `js-yaml` — already a hooks dependency.
- New: `validateDeployAccounts(filePath: string, content: string): { allowed: boolean; message: string }` in `validation/validate-deploy-accounts.ts`.

## Ordered checklist

- [ ] 1. Add the `deploy-accounts.yaml` `prefixedPattern` entry in `buildRootControlPatterns` (D1).
- [ ] 2. Create `.claude/hooks/validation/validate-deploy-accounts.ts` (D2).
- [ ] 3. Wire the direct call into `validatePathStateAndBatch` in `index.ts` (D3).
- [ ] 4. Create `.claude/hooks/tests/validate-deploy-accounts.test.ts` with the D5 cases (D4).
- [ ] 5. `bun test --isolate ./.claude/hooks/tests/validate-deploy-accounts.test.ts` exits 0 (note the `./` prefix — lesson 2026-09-13).
- [ ] 6. Regenerate `.claude/hooks/checksums.json` (D6).
- [ ] 7. `bun run hooks:parity && bun run contracts:verify` exit 0 (criterion 4).

## Acceptance criteria (from brief)

1. `decideSpecPath` allows `.spec/shared/infrastructure/deploy-accounts.yaml` and still blocks `.spec/shared/infrastructure/other.yaml`.
2. A complete registry document valid against `deploy-accounts.schema.json` is allowed on Write.
3. A registry document whose `cf_api_token_env` is not an env variable name (lowercase, spaces, or punctuation other than underscore) is blocked with a message naming the field and the env-name-only rule.
4. `bun run hooks:parity && bun run contracts:verify` exit 0.

## Open limitation

The content check enforces only the env-name pattern on present `*_env` fields; it does not enforce the document's required-field or `additionalProperties` shape (that stays with the consumer JSON schema and `repair_registry`). A document missing `accounts` or carrying extra fields passes the hook. This matches the design's explicit scoping ("the content check adds only the env-name pattern") and is flagged for review rather than expanded.

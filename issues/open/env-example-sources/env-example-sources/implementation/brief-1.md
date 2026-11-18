# Unit 1 sub-brief: shared secret name and .env.example rows

Worktree: `/home/ivan/.akrogon/worktrees/framework/env-example-sources-u1` (created at leaf HEAD `77f7d1c9b0c6591f6db916a5860e03c07ab436fc`; dependencies: `bun install --frozen-lockfile --backend=copyfile` if your test commands need node_modules).
Unit-owned paths: `.env.example`, `.claude/skills/_shared/libraries/secret-env/index.ts`, `.claude/skills/dev-build-emdash/scripts/setup-claim.playwright.ts`, `.claude/skills/dev-build-emdash/scripts/admin-session.ts`. Prerequisite: none.

## 1. Goal

Implement plan decisions D4, D5, D6, D7: `.env.example` gets the `*_env` note, the empty `EMDASH_ADMIN_PASSKEY=` row, and loses the two "Used by" lines; `FRAMEWORK_DEFAULT_SECRET_NAMES` gains `emdashAdminPasskey` and the passkey writer/reader/refresher take the name from that constant.

## 2. Numbered acceptance criteria

1. `FRAMEWORK_DEFAULT_SECRET_NAMES` in `.claude/skills/_shared/libraries/secret-env/index.ts` carries `emdashAdminPasskey: "EMDASH_ADMIN_PASSKEY"` (keep the existing two entries, same `as const` shape).
2. `.env.example` under "# Per client site:" carries, directly beside the `EMDASH_TOKEN=` row, a comment `# Site admin passkey: written by the launch setup claim.` followed by an empty `EMDASH_ADMIN_PASSKEY=` row.
3. `.env.example` EmDash section replaces the line `Names follow the accounts registry: <LABEL>_ matches the account's label.` with exactly one sentence: `Names come from each account's *_env fields in deploy-accounts.yaml.` Keep it a comment line.
4. `.env.example` Lens section: the line `Used by mint-key, rotate-key, and the ensure-* provisioning commands.` is deleted; the `issued via the partner bootstrap chain in integrations/lens/README.md.` line stays. Portal section: the line `Used by create-info-request and list-modules.` is deleted; the `issued by the portal operator.` line stays. The three other `Used by` lines in the file (Ahrefs, PageSpeed, Monkey Indexer) stay.
5. `setup-claim.playwright.ts` upsert uses `[FRAMEWORK_DEFAULT_SECRET_NAMES.emdashAdminPasskey]: JSON.stringify(savedCredential)` as the key; `EMDASH_TOKEN` stays a literal key.
6. `admin-session.ts`: `readEnvValue(envPath, "EMDASH_ADMIN_PASSKEY")` takes the constant; the `missing` error message names the constant's value (e.g. `` `openAdminSession: missing ${FRAMEWORK_DEFAULT_SECRET_NAMES.emdashAdminPasskey}` `` or equivalent); the `upsertEnvValues` refresh call uses the computed key.
7. After the edits, the only `EMDASH_ADMIN_PASSKEY` occurrences in the two scripts are the doc comments at `setup-claim.playwright.ts` line ~11 and `admin-session.ts` line ~4. Do not edit those comments.
8. `bun run validators:verify-secret-env-index` exits 0 (run from the worktree root).
9. Typecheck stays clean: `bunx tsc -p tsconfig.json --noEmit` need not run; instead `bun run skills:typecheck` if present — see Commands.

## 3. Read-first list

- `.env.example` (sections: EmDash ~line 25-35, "Per client site" ~line 50-60, Lens ~60-70, Portal ~70-80)
- `.claude/skills/_shared/libraries/secret-env/index.ts` (whole file, ~60 lines)
- `.claude/skills/dev-build-emdash/scripts/setup-claim.playwright.ts` (imports ~15-20, upsert ~285-291)
- `.claude/skills/dev-build-emdash/scripts/admin-session.ts` (doc comment ~4, imports ~20-28, read ~345, message ~347, refresh upsert ~409)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

Existing pattern to copy for the constant import: `admin-session.ts` already imports `../../_shared/libraries/browser-owner/index.mjs` dynamically; `emdash-profile.ts` under `scripts/libraries/` imports `../../../_shared/libraries/secret-env`. From `dev-build-emdash/scripts/` the correct relative path is `../../_shared/libraries/secret-env` — verify it resolves (the file is `secret-env/index.ts`).

## 4. Change list and needed interfaces

- `.claude/skills/_shared/libraries/secret-env/index.ts`: add `emdashAdminPasskey: "EMDASH_ADMIN_PASSKEY",` inside `FRAMEWORK_DEFAULT_SECRET_NAMES`.
- `setup-claim.playwright.ts`: add `import { FRAMEWORK_DEFAULT_SECRET_NAMES } from "../../_shared/libraries/secret-env";` with the other imports; change the `EMDASH_ADMIN_PASSKEY: JSON.stringify(savedCredential),` line to `[FRAMEWORK_DEFAULT_SECRET_NAMES.emdashAdminPasskey]: JSON.stringify(savedCredential),`.
- `admin-session.ts`: same import; `readEnvValue(envPath, FRAMEWORK_DEFAULT_SECRET_NAMES.emdashAdminPasskey)`; error message interpolates `FRAMEWORK_DEFAULT_SECRET_NAMES.emdashAdminPasskey`; `{ [FRAMEWORK_DEFAULT_SECRET_NAMES.emdashAdminPasskey]: JSON.stringify(fresh) }`.
- `.env.example`: edits per criteria 2-4.

Interface facts: `FRAMEWORK_DEFAULT_SECRET_NAMES` is `as const`; the verifier (`verify-secret-env-index.ts`) reads `Object.values(FRAMEWORK_DEFAULT_SECRET_NAMES)` — no edit needed there. `readEnvValue(envPath: string, key: string)` and `upsertEnvValues(envPath: string, updates: Record<string, string>)` take strings already.

## 5. Do-not, reasons and exceptions

- Do not add `EMDASH_ADMIN_PASSKEY` rows or prose anywhere but `.env.example`; the client's real `.env` and `.emdash-client.env` are never touched.
- Do not change `EMDASH_TOKEN` to the constant; the locked scope names only the passkey.
- Do not touch the doc comments mentioning `EMDASH_ADMIN_PASSKEY` (lines ~4 and ~11); they are prose, not a name source.
- Do not edit any test file or `verify-secret-env-index*.ts`; the verifier picks the name up through the constant.
- Do not run `git stash` in any form: every worktree of this repo shares one stash. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft 77f7d1c9b0c6591f6db916a5860e03c07ab436fc` and make the unit's returned commit once.
- Do not stop processes by command-line pattern; `akrogon stop-run <run-id>` only.
- A conflict with these requirements or a red planned check returns a mismatch with evidence, not a scope or interface change; the exception is a revised brief from A.
- Restated: keep the diff inside the four owned files, take the constant path exactly as given, return mismatches instead of improvising.

## 6. Ordered steps

1. `index.ts`: add the constant entry (criterion 1).
2. `setup-claim.playwright.ts`: import + computed key (criterion 5).
3. `admin-session.ts`: import + read key + message + refresh key (criterion 6, 7).
4. `.env.example`: note sentence, passkey row, two `Used by` deletions (criteria 2-4).
5. Run the Commands below; paste results.

Advisory size: 4 files, under ~20 turns.

## 7. Commands

- `bun run validators:verify-secret-env-index` — must exit 0 (proves the new constant lands in the index and the `.env.example` row satisfies it).
- `grep -n "EMDASH_ADMIN_PASSKEY" .claude/skills/dev-build-emdash/scripts/setup-claim.playwright.ts .claude/skills/dev-build-emdash/scripts/admin-session.ts` — must show only the two doc-comment lines.
- `grep -n "FRAMEWORK_DEFAULT_SECRET_NAMES.emdashAdminPasskey" .claude/skills/dev-build-emdash/scripts/setup-claim.playwright.ts .claude/skills/dev-build-emdash/scripts/admin-session.ts` — must show the upsert, read and refresh sites.
- `bun run skills:typecheck` — must exit 0 (typecovers the edited .ts files).
- `bun test --isolate ./.claude/skills/dev-build-emdash/test/launch-sequence.test.ts ./.claude/skills/dev-build-emdash/test/route-cli.test.ts ./.claude/skills/dev-build-emdash/test/first-boot.test.ts` — must pass (they exercise the writer/reader path shapes through stubs and fixtures that hardcode `EMDASH_ADMIN_PASSKEY=`).

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite each `check <label>: <exit> <path>` line; read back with `akrogon log <path>`.

## 8. Done-when, evidence and report

All acceptance criteria hold, all commands pass, and your commit lands all four file edits as ONE commit on the detached HEAD (message like `refactor(env-example): route emdash admin passkey through the shared secret name`). No `Test-Change:` trailer needed — your owned files are not test files.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

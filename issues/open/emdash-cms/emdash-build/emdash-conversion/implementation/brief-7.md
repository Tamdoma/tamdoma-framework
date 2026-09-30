# Brief U7: export and import (emdash-conversion)

## 1. Goal

Implement `scripts/export.ts` (brief C8) and `scripts/import.ts` with exported `runSiteImport` (brief C9), proven by a real export plus a real local-to-local import on the filled fixture. Plan decisions: D1, D8, D9.

## 2. Numbered acceptance criteria

1. `export.ts --project <path>` starts the converted filled project via `startLocalEmDash` (local ID `emdash-src`), runs `bunx emdash site export --url <local> --output .emdash/site-package.emdash --json` with the dev token in the child env only, and writes `conversion-receipt.json` under the evidence dir with `packageDigest`, the step list with exit codes, `started_at`, `ended_at`, `run_seconds`, and `written_paths` (every committed project path the conversion wrote, from the U4/U6 reports).
2. A test fails when a file written by `write-profile.ts` or `fill-local.ts` is missing from `written_paths`, or when a gitignored path is in it.
3. `import.ts` exports `runSiteImport({projectRoot, siteUrl, packagePath, token, emdashHeaders?}): Promise<ImportReceipt>`; the CLI reads `EMDASH_TOKEN` and optional `EMDASH_HEADERS` from env and calls it. Steps: fail `TARGET_NOT_EMPTY` when `GET /_emdash/api/redirects` lists any (deletes nothing); first `--analyze --json` reads `plan.principals[].id`; `GET /_emdash/api/admin/users` must hold exactly one role-50 user; per principal `--analyze --map-principal <pkg>=<admin> --json` requiring no `principal_unmapped`, 0 blockers, mappings in `plan.decisions.principalMappings` (`principals: []` skips and records it); `--plan <digest> --confirm --json` on the last digest with no `--map-principal` in argv; require `state: complete`, `verification: verified`, `receiptDigestValid: true`; write `import-receipt.json` with both argvs and no token; resolve every `entry-ids.json` ID via `GET /_emdash/api/content/{c}/{id}`. Token/headers go only to the child env and the function's own REST reads, never printed.
4. Real local-to-local test: same fixture project after `fill-local` removed `.emdash/seed.json`, started with a new local ID, filled with `dev-bypass?token=1&content=0`, then `runSiteImport` loads the real C1 package; receipt verifies and every entry resolves. No `node_modules` copy.
5. A test package with one authored entry (non-empty `plan.principals`) covers the mapping path; if no local flow yields non-empty principals, return a mismatch with the probe evidence instead of faking it.
6. Negatives fail `PRINCIPAL_UNMAPPED` before `--confirm`, `TARGET_NOT_EMPTY` before analyze, `IMPORT_BLOCKED`, `IMPORT_NOT_VERIFIED`, `ENTRY_ID_MISSING`.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Landed U4/U6 scripts + reports (convert chain, `written_paths` sources, entry-ids), U3 fixture + helpers
- Design verification S5/S9 rules: `--map-principal` on analyze only, confirm takes only `--plan <digest> --confirm`, `principals: []` needs no mapping, setup seed has no redirects/content
- `.claude/skills/dev-build-astro/test/emdash-kit/e2e.spec.ts` (local-run and token patterns)

## 4. Change list and needed interfaces

Owned paths: `scripts/export.ts`, `scripts/import.ts`, `test/export.test.ts`, `test/import.test.ts`, `test/negative/` dirs for C9 codes only.
Landed prerequisites: U3, U4, U6. Consumed output: U4/U6 `written_paths` file lists; U6 fill chain.
Binding facts: package lands at `<project>/.emdash/site-package.emdash`; receipts live under `/.spec/workspaces/<ws>/deliverables/development/emdash/<project>/` (tests use a scratch evidence root); target local ID is `emdash-dst-<run>`; `emdash-launch` calls `runSiteImport` in-process with the Access header value in memory, so the signature is frozen.

## 5. Do-not, reasons and exceptions

- Do not put `--map-principal` on the confirm call; EmDash rejects it with `INVALID_ARGUMENT`. Exception: none.
- Do not delete target redirects or alter the target before the guard; the guard must fail first. Exception: none.
- Do not print token or headers; they are live credentials. Exception: none.
- Do not fake a principals mapping test with fixtures; only a real analyze output counts. Exception: mismatch with evidence.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: mapping on analyze only, guard before anything, no credential output, real analyze only; mismatches come back to A.

## 6. Ordered steps

1. `bun install` in the worktree; read U4/U6/U3 reports and the S5/S9 rules (all criteria).
2. export test first (real chain through fill-local, then export; receipt assertions + `written_paths` test); implement (C1, C2).
3. import tests first (real local-to-local + authored-entry mapping path + 5 negatives); implement `runSiteImport` + CLI (C3-C6).
4. Run `bun test` on owned paths plus the section 7 command.
Advisory size: about 8 files plus negatives, under 40 turns. Local runs take minutes; record wall time per command.

## 7. Commands

```sh
export AKROGON_BASE=3ba38d7d8c563f033026a14cf6dba91110c9dcc7
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-6 hold with pasted `bun test` results (with wall time) and the section 7 command. Commit only owned paths; return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

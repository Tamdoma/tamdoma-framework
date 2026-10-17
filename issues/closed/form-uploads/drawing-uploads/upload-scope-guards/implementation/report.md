# Implementation report: upload-scope-guards

Delegated run (`implement: subagents`), one wave of two units.

## Base and head

- Refresh: fetched `origin`; leaf branch `upload-scope-guards` was already on `origin/main` tip `84a74f148` (`AKROGON_BASE: 84a74f148`), rebase up-to-date, no conflicts.
- Base: `84a74f148` (origin/main). Head: `d6231cde2` (`82577ae34` code + `d6231cde2` quickref, tests `42aa33782`).

## Units

- **U1** (worker, worktree `upload-scope-guards-u1`, removed): commit `d22a2c194` → cherry-picked `82577ae34`. Files: `scripts/libraries/halt-codes.ts` (`UPLOAD_SCOPE_UNSUPPORTED` between `UPLOAD_KIT_MISMATCH`/`UPLOAD_DECLARATION_MISSING`), `data/deploy-error.schema.json` (same enum slot), `scripts/deploy-core.ts` (`assertUploadScope` helper beside `readUploadDeclaration`; call sites in `runPrep` after the declaration/projection reads and before the stale-record halt and `_headers` write; `runJoinPrep` first statement ahead of `assertUploadKitWorkingBytes`; `runEmdashBringUp` first statement). Phase `validation/upload-scope`, context `{ mode, offer_slug, bucket_name }`, join rule first.
- **U2** (worker, worktree `upload-scope-guards-u2`, removed): commit `71f5a61b5` → cherry-picked `d6231cde2`. File: `kit/quickref.md`, one bullet after `UPLOAD_KIT_MISMATCH`.
- Worker check citation: `check upload-scope-unit1: 0 .../check-upload-scope-unit1-1792107668066-4052604.log` (5 pass, 0 fail on `-t "upload scope"` in the u1 worktree).

## Proofs (on head `d6231cde2`)

- C1-C4 targeted: `akrogon run-check --name "upload-scope-tests" -- bun test --timeout=120000 -t "upload scope" ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — `check upload-scope-tests: 0 .../check-upload-scope-tests-1792107823728-212087.log`, 5 pass 0 fail.
- C4 regression (plain joins, `join_stage: draft`, `HUB_CHECK_FAILED` no fallback, stale-record halts): `akrogon run-check --name "deploy-core-file" -- bun test --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — `check deploy-core-file: 0 .../check-deploy-core-file-1792107901907-216372.log`, 299 pass 0 fail, wall time 72.84s (minutes: ~1.2 min).
- `akrogon verify` on `d6231cde2`: green — `verify leaf d6231cde23025b19bb7af4926405ed6ec3cbe748: green`, receipt `verify cheap: 0 .../check-cheap-1792107935460-290607.log`.
- Pre-implementation red evidence (plan): `check upload-scope-tests-red: 1 .../check-upload-scope-tests-red-1792107231774-3161108.log` — declared-only and recorded-bucket emdash prep resolved where the halt was expected, bring_up reached `EMDASH_RESOURCE_CREATE_FAILED`, join prep hit `UPLOAD_KIT_MISMATCH` first.

## Changed files and reasons

- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` — register `UPLOAD_SCOPE_UNSUPPORTED`.
- `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json` — same enum member.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `assertUploadScope` + three call sites.
- `.claude/skills/dev-cf-workers-deploy/kit/quickref.md` — halt-code list entry (U2).
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — five planned criterion tests plus hoisted shared helpers (commit `42aa33782`, `Test-Change` trailer).

## Known limitations

- `runEmdashBringUp` fires only on a recorded `worker.uploads`: the bring-up handoff has no `workspace` input, so forms.yaml is unreadable there (plan D6). Declaration-only hand-edited emdash at bring_up is unreachable via the normal flow (prep records or halts first).

## Unverified criteria

- None. `merge_checks` deferred to merge per rule.

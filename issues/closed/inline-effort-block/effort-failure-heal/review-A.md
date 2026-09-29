# Review A: effort-failure-heal

Base: `67f9c6f64ecdaa0ff577e7197f82fee6f063df53`. Reviewed head: `cb0dcf235d04028797a11c0b9ce8a0b53fb6b949` (branch `effort-failure-heal`, clean tree). Debate: no — no positions/rebuttal artifacts expected or present.

## Findings

None.

## Verification evidence

- Rule diff (`verification-gate-failure.ts`): pin filter added after the mismatch filter exactly as D1/D2 specify; filtered `entries` feed the existing `isEffortFailureRerun` check and the block message/payload unchanged (D3). `listEffortFailures` results are never mutated; `skill-completion.ts` untouched (D8).
- `getSkillEffortPin` is the only registry read; it returns null for unpinned (missing/empty `model` or `effort`) and registry-absent skills, so both heal paths in D2 are covered. `toLowerCase` is harmless: `getSkillByName` matches `nameMap` keys that are already lowercase under `SKILL_NAME_PATTERN`.
- Checksums verified mechanically: `sha256sum` of all three changed files equals the recorded `checksums.json` entries (`e2319dc…`, `575a8e3…`, `629a645…`); `_generated`, `_version`, and all other entries untouched (D7 surgical).
- Unit tests: pinned `dev-a`/`dev-b`/`dev-c` fixtures restore prior blocking expectations (D4); `invalidateCache()` runs in `beforeAll` after fixture writes (D5). AC1 (unpinned allows), AC2 (absent allows), AC3 (pinned blocks, same skill/phase/handoff rerun allows), AC5 (state and `effort-evidence.jsonl` byte-unchanged; mixed message lists only `dev-a`) each have a concrete case.
- E2e (AC4): real `bun pretool-skill.ts` spawn against a temp project whose `.spec/workspaces/website/orchestrator/.hook-state.json` holds a `mismatch` for unpinned `test-heal-free`; asserts exit 0 and entry-level identity of `effort_failures` plus byte-identity of the evidence file. In-run artifact `<tempRoot>/effort-heal-e2e-output.txt` is inside the deleted temp root, but the test also copies it under `os.tmpdir()` and logs the path; the report's named copy `/tmp/effort-heal-e2e-MbyN8V/effort-heal-e2e-output.txt` exists and contains `exit=0` plus hook stdout. A fresh rerun produced `/tmp/effort-heal-e2e-RoaAWr/…` — the named path is per-run, which is consistent with brief criterion 4 (report names a path).
- AC5 scope note verified: entry-level (not whole-file) `effort_failures` identity is correct, since an allowed spawn legitimately writes a declared-output window into the same `.hook-state.json`.
- Docs: no doc outside the changed files mentions the effort-failure block; `docs/reference-index.md` and `.claude/hooks/AREA.md` name no affected paths. No documented behavior changed. No `AREA.md` files in the diff.

## Checks rerun (code change)

- `bun test --isolate ./.claude/hooks/tests/effort-failures.test.ts` → 27 pass, 0 fail, 87 expects.
- `bun test --isolate ./.claude/hooks/tests/pretool-skill.test.ts` → 25 pass, 0 fail, 129 expects; e2e case passes and writes its artifact.
- `bun run hooks:verify` → exit 0 (full log `/tmp/heal-verify.log`; only pre-existing warnings, no failures). Covers AC6.

## Nit

- The block message continues to list all pinned entries rather than only `unmatched` ones; this preserves pre-existing shape per D3, noted for awareness only.

## Verdict

ready — all acceptance criteria AC1–AC6 verified against the live surface; no Fix or Nit requiring repair.

## Merge record (phase=merge, slot A)

- Rebase: `cb0dcf235` rebased onto `origin/main` `8a8219d827e8c9155895659b68498e97b0c496f0` cleanly, no conflicts; resolved head `4dab3aa776c555fee9207799dda991e6037e53fb`. Range-diff unnecessary (clean rebase).
- Checks at rebased head (all configured `checks` commands):
  - `bun run hooks:parity` → exit 0 (17 pass, 0 fail; `/tmp/heal-merge-parity.log`).
  - `bun run contracts:verify` → exit 0, `contracts: ok` (pre-existing `test-audit-backlink-portfolio` malformed-outputs warnings only; `/tmp/heal-merge-contracts.log`).
  - `test` (parity + contracts) → exit 0.
  - `test_changed` with `AKROGON_BASE=8a8219d8…` → exit 0 (`/tmp/heal-merge-changed.log`).
  - `bun run hooks:selftest` → exit 0 (1855 pass, 0 fail; `/tmp/heal-merge-selftest.log`).
- Checksums re-verified post-rebase: sha256 of all three changed files equals recorded `checksums.json` entries.
- Push: `git push origin HEAD:main` fast-forwarded `8a8219d82..4dab3aa77`, no rejection.
- Advisory checks: none configured.

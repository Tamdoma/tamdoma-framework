# Review A: typed-parallel-validation

Base: `4d503b6780a0b230986ead2cdc54952634c9fac0` (AKROGON_BASE)
Reviewed head: `49629d6224ccbd09f51b2504d01ba4212019a6b7`
Diff: 4 files, +146/-27. Debate off; no positions/rebuttal artifacts expected.

## Verification evidence

- `bun run hooks:typecheck` — exit 0.
- `bun test ./.claude/hooks/tests/parallel-execution-rule.test.ts` — 6 pass, 0 fail.
- `bun test` on `parallel-execution-mandate.test.ts`, `validate-parallel-execution.test.ts`, `registry-path-normalization.test.ts` — 48 pass, 0 fail; files unedited in the diff.
- `AKROGON_BASE=4d503b6 bun run hooks:parity` — 13 pass, 0 fail.
- `bun run contracts:verify` — `contracts: ok` (pre-existing test-audit-backlink-portfolio warnings only).
- Checksums: recomputed SHA-256 of the three touched files matches `checksums.json` entries exactly.
- Base capture `implementation/base-diagnostics.txt` matches the literals embedded in the new test (F1–F6 formatResult + JSON).
- No `as`, `!`, or `any` added in the diff (grep of added lines clean).
- No AREA.md files in the diff; the AREA path check is vacuous.

## Findings

### Fix

None.

### Nit

- N1 — `checksums.json` reorders six pre-existing entries (generator directory-walk order, not sorted output). Disclosed in leaf-log known limitations; nothing in the repo consumes `.claude/hooks/checksums.json` order (the runtime registry is `.spec/checksums.json` via `checksum-utils.ts`). Cosmetic noise, not a defect.
- N2 — `parseHandoffOptions` returns `null` for non-object `options` but `{ parallel_override: undefined }` for objects; both resolve to no-override downstream, so the asymmetry is harmless but slightly uneven.

## Behavior review notes

- D1–D10 implemented as planned. `run()` guard untouched; no new early allow/block.
- `parseHandoffOptions` preserves base semantics: `hasValidParallelOverride` remains the authority on non-empty values; missing/incomplete/extra fields resolve to no override exactly as `handoff?.options || null` did.
- `readSkillFrontmatterResult(null)` → `not-found` reproduces base `existsSync(null) === false`; the `frontmatterFailureResult` null early-return is required for `path.basename` type narrowing, not redundant.
- D6 `skillName || fm.name` fallback replaces a latent `skillName.toLowerCase()` crash reachable only with a live `state.md`; disclosed in plan open limitation and leaf-log.
- `ParallelValidationResult` union verified against all return sites: every `allowed:false` sets `message`; no `allowed:true` sets it. Removes the TS2345 at `pushBlock` without a fallback message.
- Test drives the real `runEnforcement` engine against the real `test-audit-technical-seo` skill; no mocks of the unit under test. Byte-for-byte `formatResult` assertions implement acceptance criterion 2 (captured-not-authored expectations), which is the point of this leaf.
- Report (leaf-log) is complete: changed files, tests, limitations, unverified criteria all present and accurate.

## Verdict

`ready` — all acceptance criteria verified, no defects found.

## Merge evidence (slot A)

- Rebased onto `origin/main` `e79298c3d` (moved twice during merge; two `checksums.json` walk-order conflicts resolved by regenerating, one `LESSONS.md` same-line conflict resolved keeping both entries).
- Post-rebase `AKROGON_BASE`: `e79298c3dddcd3e43f8ee28056ff4f0e0bf0ddb0`.
- `bun run hooks:parity` — 13 pass, 0 fail.
- `bun run contracts:verify` — `contracts: ok` (pre-existing warnings only).
- `AKROGON_BASE=e79298c3d bun run hooks:parity && bun run contracts:verify` — green.
- `bun run hooks:selftest` — 1408 pass, 0 fail, 97 files.

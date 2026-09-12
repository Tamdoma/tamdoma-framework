# Review A: bun-only-lockfile

- Base: `e83d6a7a3b5254ae4724f999edb124c6690ee545` (AKROGON_BASE)
- Reviewed head: `e2d76b2dc` (`feat(bun-only-lockfile): drop npm lockfile ...`)
- Debate: `no` — no positions/rebuttal artifacts expected or present.

## Verification evidence

- `bun run test:fetchmerge-root-artifacts` → `125 assertions passed` (includes new failing-bun stub-PATH fixture and clean-commit subset assertion).
- `AKROGON_BASE=e83d6a7… bun run hooks:parity` → 35 pass / 0 fail.
- `bun run contracts:verify` → `contracts: ok` (pre-existing warnings only, unrelated files).
- `bun run hooks:selftest` → 1454 pass / 0 fail.
- `grep -rn "package-lock" .claude/skills/admin-fetchmerge package.json` → empty; `ls package-lock.json` → absent.
- `grep -rn "six protected\|both lockfiles\|merge --abort" .claude/skills/admin-fetchmerge/SKILL.md` → empty; step 8 names `git reset --hard <pre_merge_sha>` (sha captured at section 2 step 1).
- `architecture.md` protected list = five entries matching `PROTECTED_ROOT_ARTIFACTS`; `commands.md` :72 says five.

## Criteria check

1. package-lock gone from skill + package.json + repo root — pass.
2. `PROTECTED_ROOT_ARTIFACTS` = five entries; `LOCKFILE_COMMANDS` = bun only; `CommandRequest` narrowed to `"bun.lock"`/`"bun"` — pass.
3. Failing-bun fixture present: stub `bun` on PATH exits 1, connector exits non-zero, `LockfileCommandError` evidence, `bun.lock` reported `halted`, HEAD unchanged — pass (verified live).
4. Clean-commit subset assertion present: `git diff HEAD^ HEAD` paths ⊆ five protected paths — pass.
5. SKILL.md step 8 reset --hard recovery, no merge --abort restore claim, five-artifact list — pass.

## Findings

### Nits

- **N1 — `commands.md` :73 still claims `git merge --abort` for failures.** SKILL.md step 8 now directs `git reset --hard <pre_merge_sha>` because a connector halt that wrote manifests is not fully restored by `merge --abort` (non-conflicted connector-written files stay modified). `commands.md` :73 ("failures remain abortable with `git merge --abort`") is now inconsistent with the sibling doc. Plan D7 scoped `commands.md` to the count change only, so this is a residual plan gap, not an implementation defect. Worth a follow-up doc line.

## Verdict

`nits` — all acceptance criteria and blocking checks pass; one doc-consistency nit.

## Re-check after check.fix (round 1)

- Repair diff: `e2d76b2dc..b45cedec1` — single-line edit to `commands.md` :73.
- N1 confirmed fixed: line now reads "a connector halt after manifests are written is recovered with `git reset --hard <pre_merge_sha>` per the skill's step 8" — accurate and consistent with SKILL.md.
- No code changed; no checks rerun (doc-only repair). No new defects introduced.
- All earlier findings stand as verified.

### Verdict

`ready`

## Merge evidence (slot A)

- Rebased onto `origin/main` = `228e92c24`; new head `34ea69e26` (3 leaf commits: feat, commands.md fix, lesson).
- `AKROGON_BASE` refreshed to `228e92c2478fded235379c785f15a60e18e06b0d`.
- `bun run hooks:parity` → 35 pass / 0 fail.
- `bun run contracts:verify` → contracts: ok (pre-existing warnings only).
- `bun run hooks:selftest` → 1454 pass / 0 fail.
- `test_changed` (parity + contracts) → ok.

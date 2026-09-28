# Implementation report: root-files

Base: `d7d4d0b4f4ba948e6e2f1b0a6d80b0673a9084d7` (file-ownership merged).
Head: `63d38d556` on branch `root-files` ("root-files: shared-root block, seed, package and lock updater policies").
Mode: delegated, five sequential sub-briefs (`implementation/brief-1.md` … `brief-5.md`).

## Changed files and reasons

Prod code:
- `.claude/skills/admin-factory-update/scripts/root-files.ts` (new): `SHARED_ROOT_PATHS`, `splitBlock`, `planSharedRoot` (blocks, seed-once, package key merge, lock choice), `buildStagedLock`. Pure, node builtins only.
- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` (wire): `excluded` shared set, blob text reads, single widened `readShippedTuples` walk, shared worktree checks, staging before writes, `needsInstall` via staged lock diff, D8 outputs, commit body lines.
- `.claude/skills/admin-factory-update/scripts/print-framework-block.ts` (new): prints the release `CLAUDE.md` block bytes.
- `package.json`: `skills:typecheck` file list gains the two new scripts.

New fixtures (`test/`): `root-registry.ts` (Worker-hosted `Bun.serve` npm registry helper), `root-gitignore`, `root-claude`, `root-seed`, `root-worktree`, `root-markerless`, `root-package-keep`, `root-package-conflict`, `root-package-fields`, `root-lock`, `root-check`, `root-meta` (A1-A16 coverage).

Migrated fixtures: `fixture-harness.ts` (marked default `.gitignore`, `type`+`engines` default package, `ownedFiles` excludes shared), `install` (registry pairs, lock-edit rewrite), `marker-atomicity`/`recovery`/`markerless-failed-adoption` (delegating `bun` PATH shim), `check-output` (shared lines), `transition-single`/`transition-five` (marked incoming `.gitignore`, extended owned asserts).

Repo files: root `.gitignore` wrapped in markers (middle bytes identical to base), `admin-project-init/SKILL.md` Step 2 (prepend script output), `admin-factory-update/SKILL.md` `--check` line (`shared:` outcomes).

Lesson: `learnings/LESSONS.md` + `learnings/history/2026-09-26-fixture-serve-worker-thread.md` (fixture server must live in a `Worker` thread across blocking spawns).

## Repairs inside frozen interfaces

- R1 (brief-2): staging manifest falls back to HEAD `package.json` when the merge result is `unchanged` (found red via A8b `ENOENT`).
- R2/R3/R4 (brief-3): engines check hoisted above the no-lock early return; marked rule-1 lock equality false when installed lacks the lock; skipped seeds report `seed-skipped`. Each with red/green fixture evidence.
- R5/R6 (brief-5, full-suite reds): equal-block short-circuit in `planBlock` (seven `never shipped` reds fixed by rule, zero fixture edits); walk set narrowed to `differing ∪ sharedDiffering` (clean first adoption exits 0 with no walk).

## Commands run with results

B, final state (all green):
- `bun run test:factory-update` → `all 46 fixture files passed`, log `/tmp/factory-update-tests/2026-09-26T15-39-25.793Z.log`.
- `bun run skills:typecheck` → clean, no errors.
- `bun run hooks:typecheck` → clean.
- `bun run hooks:verify` → all scans pass (selftest, parity 17/17, context-loading, mojibake, image-prop-wiring).
- `AKROGON_BASE=d7d4d0b4… bun run hooks:parity && bun run contracts:verify` → 17/17, `contracts: ok` (two pre-existing anti-ai-smell warnings).
- `diff <(git show HEAD:.gitignore) <(sed '1d;$d' .gitignore)` → empty (middle-identical).
- `git check-ignore .spec/x .temp/x node_modules/x .env .claude/settings.local.json` → all five ignored; `.claude/skills/_template/SKILL.md` → not ignored (matches pre-wrap recording in `/tmp/brief4-checkignore-pre.txt`).
- `grep -c print-framework-block admin-project-init/SKILL.md` → 1; `between the markers` → 0.

Workers (folded): every brief ran its targeted `bun <file>.fixtures.ts` set (red/green pasted in returns, sensitivity flips for first-try-green files), `skills:typecheck`, and the §7 changed-test command — all green. Full worker logs: `/tmp/brief3-SAdk/logs/`, `/tmp/tamdoma-brief5/*.log`, `.pi-command-logs/`.

## Known limitations

- Plan L1/L2 stand: staging re-resolves consumer-only deps within ranges; adoption keeps old framework lines below the block (noted in `--check` output).
- `--check` never runs staging (preview only); rebuild previews print `lock-rebuilt` without validating.
- Shim shape for forced install failure must delegate non-`install` calls (the outer runner resolves `bun` through the same `PATH`).
- `markerless-failed-adoption` uses an unmarked consumer `.gitignore` (adoption path) rather than the identical-marked shape; identical-marked coverage comes from the unmodified markerless adoption files.

## Unverified criteria

None. A1-A17 all verified: A1-A16 by the named fixture files in the green full suite, A17 by the four checks above. No credentials involved; no ordering dependency remained (file-ownership merged at base).

## Repair round 1 (review-A F1, plan note R7)

Before: `63d38d556`. After: `dc8a8e91b` ("root-files: repair F1 verbatim-shipped markerless provenance (R7)", 2 files, +47/-7).

Defect: `shippedTexts` skipped the HEAD blob even when that blob was a shipped tuple, so a markerless consumer holding a verbatim old-release shared file was refused (`CLAUDE.md block differs`, `scripts.build consumer value never shipped`) instead of adopted per D5/A12. Fix: dropped the HEAD-blob and incoming-blob skips; walked tuples are the sole provenance filter. Added the verbatim three-release case to `root-markerless.fixtures.ts` (red pre-fix with the exact quoted refusals, green post-fix); never-shipped block/key cases still exit 1.

B verification on `dc8a8e91b`: `bun run test:factory-update` → all 46 passed (`/tmp/factory-update-tests/2026-09-26T16-08-44.380Z.log`); `skills:typecheck`, `hooks:typecheck`, `hooks:verify` clean; `hooks:parity` 17/17; `contracts:verify` ok. No criteria weakened, no other files touched.

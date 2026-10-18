# Review A: upgrade-replay

- Base: `e8668e9fc9fceb661695d1297989c2de3748478f`
- Reviewed head: `c71de8a17c172c9292455a6d12db95093ad863ba`
- Diff: one file, `.claude/skills/dev-build-emdash/test/upgrade.test.ts` (+92/-5).

## Findings

F-N1 (nit): `expectedSql` in the recovery test hardcodes the `wrangler-4.143.1` directory in its path while `EMDASH_PIN` is read from the pin file. A pin bump would need both touched. Fails loudly (ENOENT) with a clear name; deferred as a one-line duplication, no consequence today. Promotes to a Fix only if a second consumer duplicates the path.

F-N2 (nit): `exportCalls` is tracked but asserted by no test (unlike `runnerTextCalls`, which the never-restore proof reads). Kept for parity with the design's "call and order tracking stay"; harmless bookkeeping, no consequence today.

No Fixes.

## Checks

- C1: recovery test asserts `record.recovery.bookmark` = recorded literal and uploaded `*/d1.sql` = `p3-d1-export/files/export.sql` byte-for-byte — catches hand-typed answers and export short-circuits.
- C2: rollback output checked for the recorded bookmark — catches any non-recorded bookmark reaching the record.
- C3: `\u002d` escapes defeat the `parseBookmark` text regex (`u` is in-class but `-` becomes `\u002d`, so the regex yields a wrong bookmark); deleting the JSON branch makes the test fail with `UPGRADE_RECOVERY_FAILED`. Proves the JSON branch is what runs against real Wrangler output.
- C4a: appended flag → `recording-missing` propagates, `record.error` asserts `UPGRADE_STEP_FAILED` + name, no upload.
- C4b: `exportCase: "p3-d1-export-fts5"` (recorded exit 1) → `exportToFile` throws naming `d1 export`, `record.error` carries it, no upload.
- C5: unchanged never-restore assertions over `gitCalls`/`runnerTextCalls`/`spawnCalls` — `runnerTextCalls` still recorded before the inject, tracking preserved per design taken 1.
- Changed expectations cited: `bk-1` → recorded bookmark cites the locked design (taken 1–2); the trailer names added cases. Exclusions respected: `run-upgrade.ts`, recordings and fixtures untouched.

## Evidence

- `check upgrade-replay-suite: 0` (30 pass / 0 fail) on `c71de8a17`.
- `verify leaf c71de8a17c172c9292455a6d12db95093ad863ba: green` — `check-cheap-1792274316916-2820385.log`.
- Red-first logs per criterion: `check-upgrade-replay-red-c1`, `-c2`, `-c3`, `-c4a`, `-c4b` (in `implementation/`).
- Biome lint: 2 warnings / 13 infos, identical to baseline.
- Docs: `.claude/skills/dev-build-emdash/subroutines/upgrade.md:65-68` documents run-upgrade behavior (Time Travel printed, never executed) — unchanged and still accurate; no doc describes the test's injected answers, so no documented behavior changed. `.claude/skills/AREA.md` paths verified present from repo root.

## Verdict

ready

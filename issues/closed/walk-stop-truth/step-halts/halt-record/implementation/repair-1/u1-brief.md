# Worker brief U1: verify shape-matched halt logging + prep unmasked halt (check.fix F1, F3)

Leaf: halt-record at /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-stop-truth/step-halts/halt-record

## 1. Scope and owned files

You repair two concrete review defects in your worktree (the path given at spawn). You own exactly:

- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts`
- `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts`

You write and edit NO test file. Reproduction tests are already committed on your base commit; they are RED right now and must turn green through your product edits alone.

## 2. Defect F1 — verify's exit path drops non-GateHalt halts

`.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts`, in the `verifyRenderedReview` wrapper's catch (around line 843), tests `error instanceof GateHalt`. Shared-reader halts are plain Errors carrying the canonical message shape `HALT: <CODE>: <detail>` and are never instances of the script's own class:

- `deployed-snapshot.ts` throws `new Error('HALT: SNAPSHOT_INVALID: …')`, reachable through `hasApprovedHomePhotos` → `currentSnapshot` in the convergence check.
- `update-cycle.ts` throws `new Error('HALT: LEDGER_SCHEMA_INVALID: …')`, reachable through the STATUS render.
- `satellite-ledger.ts` `readSatelliteConfig` throws `new Error('HALT: SATELLITE_CONFIG_SCHEMA_MISMATCH: …')`, reachable through `rerunComparison`.

Today those halts propagate with no log written, so completion records the run as returned-without-log instead of surfacing the halt code — the exact misreport this leaf exists to kill.

Repair: recognize halts in the catch by the canonical message shape. The script already defines `HALT_MESSAGE` (line ~821) and `parseHaltMessage` — they exist but are never called; `prepare-rendered-review.ts` already uses its own copy of the same helper in exactly this way. Use the shape parse: write the FAILED log with `halt: <parsed code>` and the error message as body whenever the shape matches, inside the same best-effort write that swallows write failures; rethrow the original error. Errors not matching the shape write no log, unchanged from today. Do not change `runVerifyRenderedReview` or any finding/collect logic.

## 3. Defect F3 — prep's stale-log cleanup can mask the domain halt

`.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts` `initializePrepLog` (around line 886) runs `rmSync(logPathAbs, { force: true })` on the declared log path before the wrapper's try. When a directory occupies that path, `rmSync` throws `EISDIR` and the run reports the cleanup error instead of the domain halt (`HALT: SITEMAP_PAGE_MISSING: …` in the reproduction) — the halt's own code and message are replaced, violating design D2 ("a failed log write never replaces the halt's message and exit code").

Repair: make the cleanup tolerant the same way the exit-path log write already is — a cleanup failure must never propagate out of `initializePrepLog`. When the path cannot be removed, the later `writeFileSync` fails on its own and the wrapper's swallowed write failure keeps the halt's own message and exit code. Use an empty catch consistent with the existing `catch (writeError) {}` style in this file. Do not use `recursive: true` — a directory at the path must never be deleted. Do not change any prep logic beyond the cleanup tolerance.

## 4. Committed reproduction tests (RED now, must go green, do not edit them)

In `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`:

- `halt-record: a shared-reader halt writes a FAILED log carrying its halt code` — corrupts a staged network config, expects the SATELLITE_CONFIG_SCHEMA_MISMATCH halt to write a FAILED log carrying `halt: SATELLITE_CONFIG_SCHEMA_MISMATCH` and the halt message in the body. Currently fails with "shared-reader halt wrote no log".
- `halt-record: a halted prep whose log path is unwritable still exits with its own code and message` — occupies prep's declared log path with a directory, expects stderr carrying `HALT: SITEMAP_PAGE_MISSING` and exit 1. Currently fails with stderr "rm returned EISDIR".

## 5. Required work

1. `cd` into your worktree and run `bun install --frozen-lockfile --backend=copyfile` first.
2. Confirm both reproductions red with the commands in section 6 (they may take several minutes each).
3. Make the two repairs in the two owned files only.
4. Rerun the reproduction commands until green. Also run the neighboring halt-record cases to prove no regression:
   - `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only "a halted gate writes"` (once, keep output)
   - `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only "clears an earlier DONE"` (once, keep output)
5. Also run `timeout 500 bun test --isolate ./.claude/hooks/tests/log-facts.test.ts` (untouched, sanity).
6. Run `bun run hooks:typecheck` — must pass.
7. Keep every test/typecheck output through `akrogon run-check --name <label> -- <cmd>` run from the worktree root, and cite the printed `check <label>: <exit> <path>` lines.
8. Commit your product edits in exactly ONE commit (both repairs together; they are one exit-path correctness fix) with a message naming F1 and F3. Commit nothing else.
9. Reread section 8 and fill its report before returning.

## 6. Reproduction commands

```
bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only "shared-reader halt writes"
bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only "unwritable still exits"
```

Each run takes several minutes. Run them serially, never in parallel — the fixture runner uses a fixed relative temp root. Use generous timeouts (600s+).

## 7. Boundaries

- Edit only the two owned files. Never touch run-fixtures.ts or any other test.
- Never kill processes by command-line pattern.
- The reproduction tests must pass through product edits alone. If you believe a test expectation is wrong, return it as a mismatch with evidence — do not edit the test.

## 8. Report (fill before returning)

- Commit ID and full diff stat of your commit
- Every `check <label>: <exit> <path>` line, with one-line meaning of each
- Confirmation both reproductions flipped red→green, and the two regression cases still pass
- Changed files and the reason for each change
- Known limitations or unverified parts

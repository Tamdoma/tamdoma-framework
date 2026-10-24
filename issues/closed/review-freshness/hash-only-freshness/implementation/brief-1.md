# Brief 1: satellite-review-records hash-only freshness

Worktree: /home/ivan/.akrogon/worktrees/framework/hash-only-freshness-u1

## 1. Goal

Plan decisions D1 and D4 (union half). `ReviewFreshness` loses `"failed"`; `reviewFreshness` and `reviewFreshnessSync` compare the recorded build-record, dist-tree and capture-manifest hashes plus every `compared_with` peer capture manifest for pass and fail reviews alike. Verdict stays in `result.result`; callers read it there.

## 2. Acceptance criteria

- `reviewFreshness` returns `stale` for a `fail` review whose own hashes or a compared peer manifest drifted, `fresh` when all match, `missing` on null result or absent review file. `reviewFreshnessSync` identical.
- `export type ReviewFreshness = "fresh" | "missing" | "stale"`; no `"failed"` member anywhere in the file.
- `bun test ./.claude/skills/_shared/libraries/satellite-review-records.test.ts` passes all 32 tests.

## 3. Read-first list

- `.claude/skills/_shared/libraries/satellite-review-records.ts` — the union and both functions (the early returns are `if (result.result === "fail") return "failed";` in each).
- `.claude/skills/_shared/libraries/satellite-review-records.test.ts` — planned tests (committed; do not edit).
- ponytail.md in the implement-issue skill folder.

## 4. Change list and needed interfaces

- `satellite-review-records.ts`: narrow the union; delete the two `return "failed"` lines so the hash path runs unconditionally.
- No signature changes; consumers land in other units.
- Owns: `satellite-review-records.ts` only. Nothing must land first. No shared test resource.

## 5. Do-not, reasons and exceptions

- Do not edit the test file: planned tests are red at base and belong to A; a wrong or red test returns a mismatch with evidence.
- Do not touch callers (`verify-rendered-review.ts`, `resolve-gate.ts`, `check-satellite-live-replay.ts`, `gather-network-state.ts`): other units own them; keep the diff inside `satellite-review-records.ts`.
- Do not add helpers or rename: the two functions already share `freshnessFromHashes`, `comparedPeerHashes`, `peerManifestsFresh`.
- Any conflict with this scope returns a mismatch with evidence; the exception is a revised brief from A.

## 6. Ordered steps

1. Install deps: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` in the worktree.
2. Edit `satellite-review-records.ts` per section 4. About 1 file, under 10 turns.
3. Run the section-7 command; all 32 tests pass.
4. Commit only `satellite-review-records.ts`; return the commit id.

## 7. Commands

`bun test ./.claude/skills/_shared/libraries/satellite-review-records.test.ts`

## 8. Done-when, evidence and report

All criteria green and committed. Keep command output via `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line; cite only a short excerpt in the report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

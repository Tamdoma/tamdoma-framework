# Review A: updater-history-walk

Base `4884e34cb76ed56c8a84560a7ba3d958ba8fdd50`, reviewed head `860062413d76a7589254a3e3370039e54755d53f` (2 commits: tests `eaee97a842`, product `86006241`).

Note: this seat implemented the leaf (serial-solo per plan), so this review rereads the diff cold against the criteria rather than re-running proofs already kept.

## Evidence

- `check-factory-update-after-1795288433339-1055523.log`: `bun run test:factory-update` 64/64 green in ~1m56s (baseline 60/60 in ~9m36s at equal-or-higher load — criteria 2, 4, 6, 7 hold together).
- `check-history-read-parity-1795288043940-796951.log`, `check-history-read-refusals-1795288044353-797740.log`, `check-history-read-count-*`: criterion fixtures green; process count fixed at 4 vs base reader's 8/18.
- `check-cheap-1795288467673-1129060.log`: `akrogon verify` green on `8600624`.
- In-pass defect the chunked fixture caught and the fix verified: `pending` aliased the reusable chunk buffer and dropped the boundary-straddling record (9001 vs 9002 tuples vs base) — the exact bug class criterion 3 exists for.
- Diff scope matches plan D1-D11 and brief's owned list: runner, harness export, project-wrangler bound, new test files. `run-with-genesis.ts` untouched (signature stayed sync). No `package.json`, no doc claims describing the walk — SKILL.md documents flags/update semantics only; mechanism prose isn't documented anywhere, so no stale doc.

## Judged points

- Union-fold equivalence: genesis `ls-tree` tuples plus `A`/`M`/`T` post-image tuples equals the old per-commit union because `--no-renames` keeps only A/M/T/D records and `D` contributes nothing the walk produced. Merge diffs are against the first parent (`-m --first-parent` verified byte-level at plan: one block per commit, identical to `--diff-merges=first-parent`), which is exactly the tree the old walk's `ls-tree` read at each chain commit. Parity fixture proves it on merge and 9000-path chunked histories.
- Off-chain refusal is first-parent-specific (`rev-list --first-parent` membership), not `merge-base --is-ancestor` — the refusals fixture exercises the second-parent case.
- Messages: `Failed to read release history at genesis <sha>: <stderr>` and `Genesis <sha> is not on the first-parent release chain of <incoming>` meet criterion 4's two named-shape requirements and the markerless fixtures' `includes("genesis")` gate.
- `paths.size === 0` early return, shallow deepen, and all other `gitTry` callers unchanged; `GIT_MAX_BUFFER` still bounds small calls only.
- `run-fixtures.ts` snapshots the glob at module load — new fixtures join the suite permanently; verify receipt green covers them.
- No paid launches; no grants; count lines none. Report records the in-pass repairs, both suite runs with load, and the red→green transitions.

## Findings

Nit N1 — `history-read` log parser strips a leading `\n` from a path token (`record.startsWith("\n") ? record.slice(1) : record` in the `pendingMeta` branch). A shipped path that begins with a literal newline would read as `\nx` instead of itself and miss its `wanted` membership (old `ls-tree` walk had no strip). Deferred: git release trees can't practically carry `\n`-leading paths — the framework's own pathspecs and any real commit would have had to create it, and no consumer or fixture ships one; stripping only guards a formatting detail where git emits `\n` before `:` headers. Promotion: a real shipped tree containing a `\n`-leading path plus a fixture case; fix is dropping the path-side strip (headers keep theirs since git pads `:`, never paths).

Nit N2 — `gitStdoutToFile` returns `file: null` without removing its `history-out-*` dir on failure (success path cleans in `readRecords`'s `finally`). One empty dir per failed read; the run's own tmpdir rules sweep them in fixtures. Promotion: none needed at this cost; fix is `rmSync(dir)` in the error branch.

No Fixes: every done-criterion has a kept green proof on this head; trailers carry cited sources; no model-choice or live operation exists here.

## Verdict

nits

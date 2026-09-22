# Review A: update-replay-harness

Base: `205484726769ddfaa2b5fe2aff711e9ec52e502b`. Reviewed head: `cb261a41b8ec550847bffedf41755616b3040966`. Debate: no, so no positions/rebuttal artifacts exist (expected).

## Diff

3 files: `test/replay-consumer.ts` (new, 969 lines), `scripts/run-factory-update.ts` (+14/-4, I7 `-F` commit-body transport), `package.json` (`replay:factory-update` key + typecheck entry). No spec/`issues/` paths, no consumer data, no `.env` contents (V5 holds; only literal is synthetic `REPLAY_SENTINEL=1`).

## Verification evidence

- `bun run hooks:parity`: 17 pass, 0 fail (rerun by A).
- `bun run contracts:verify`: `contracts: ok` (rerun by A; pre-existing warnings in unrelated skills).
- `bun run skills:typecheck`: exit 0, harness file included in the list (rerun by A).
- `bun run test:factory-update`: all 12 fixture files pass (rerun by A).
- Acceptance report `implementation/acceptance/report.md` is byte-identical to canonical `/tmp/replay-factory-update/2026-09-22T00-55-17-564Z/report.md` (9315 lines): baseline `single-skill runner (halted, exit 1)` 0.603 s / 0 spec writes, observed 19-min interval labeled observed, cold n=5 median 1.511 s, warm n=5 median 1.426 s, no-op n=10 median 0.147 s, prompts 0 / model calls 0 with method, integrity identical, inventory unchanged, owned tree equal to release, commit count 1. All AC1 fields present; AC2 targets 4/4 PASS.
- AC3 (I8/N4 form): five pinned owned paths verified present in the verbatim stop list (lines ~84-88 and in the 4591-line block) and in the verbatim `--overwrite` commit body; `wrangler.jsonc` absent from both, sha256-identical across overwrite. Matches the plan's revised reading of "six" (five owned + consumer-owned sixth excluded), recorded as N4.
- AC4: integrity head `61c0b8a2…` and 694-byte status byte-identical before/after; consumer path reaches only the clone (line 205) and the two `GIT_OPTIONAL_LOCKS=0` reads (lines 155, 158). Grep confirms no other use.
- AC5: manual observation recorded verbatim (resume halts at index check, stale blueprint drift, per startup.md).
- Release build matches `release-branch.yml:30-38` transform (read-tree, `git rm --cached issues`, write-tree, commit-tree) in a disposable bare repo with `GIT_INDEX_FILE` in temp; framework checkout status asserted unchanged.
- SSH-wrapper serve matches the transition-single pattern (canonical HTTPS remote + `insteadOf` to SSH + `core.sshCommand` wrapper running `git-upload-pack` on the bare repo); fetched `tamdomasource/release` asserted equal to built sha.
- Refusals 8/8 exit 1 with tree unchanged, covering all D13 cases; incoming-tree cases use synthetic release refs, not consumer data.
- Old-runner flags verified against `5234db466` source (`--confirm-at-risk`, `--confirm-unbumped`, `--confirm-minor`, `--major-decisions` all exist).
- Updater `-F` change: message bytes identical to the `-m` form (subject, blank, body); temp file removed in `finally`. Justified by measured E2BIG (D1 allowance), recorded in report.
- SKILL.md line 28 ("Overwritten edits are listed in the commit body") still true under `-F`. No documented behavior changed; plan says docs affected: none. Confirmed.

## Findings

### Nits

- N1: `specPaths`/`runBaseline` counts only paths new after the run (`filter((p) => !specBefore.has(p))`); D9 says "new or changed paths under `.spec/`". A baseline that modifies an existing tracked `.spec` file would undercount. Recorded value (0 at halt) is unaffected; the old runner never reached spec writes on this history.
- N2: `materializeOldRunner` writes `content + NL`, adding a trailing blank line to each overlaid file. Harmless for TS sources; noted only because the overlay is meant to reproduce `OLD_BASE` content.
- N3: `runBaseline` builds a `flags` array that is never used for the spawn (the spawn args are a separate literal); it is report-only. Cosmetic duplication, not a defect.

## Verdict

nits

## Merge evidence (slot A)

- Rebase: `origin/main` `a85540c0ef5d47887360870f779e1e472f3f8901`, clean, no conflicts. Prior reviewed head `cb261a41b8ec550847bffedf41755616b3040966`, rebased head `9d1879553a9ab2e00c8358c57a976dfe1ffdc016`.
- Post-rebase `AKROGON_BASE`: `a85540c0ef5d47887360870f779e1e472f3f8901`.
- Checks on rebased head: `hooks:parity` 17 pass / 0 fail; `contracts:verify` ok (pre-existing warnings unrelated); `test_changed` body (parity + contracts) green; `hooks:selftest` 1544 pass / 0 fail.
- Learning recorded (B Nit-1, reusable): `learnings/LESSONS.md` line + `learnings/history/2026-09-22-predictable-tmpfile-symlink.md` in the registered checkout, left uncommitted for the operator.

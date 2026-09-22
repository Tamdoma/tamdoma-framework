# Implementation report: update-replay-harness

Base: `205484726769ddfaa2b5fe2aff711e9ec52e502b`. Head: `cb261a41b8ec550847bffedf41755616b3040966` (leaf branch `update-replay-harness`). Mode: delegated, five sequential workers (brief-1, brief-2, brief-3, brief-3b, brief-4).

## Changed files and reasons

- `.claude/skills/admin-factory-update/test/replay-consumer.ts` (new, 969 lines): the replay harness. Setup (arg parse, integrity reads, secret-name refusal, shared-clone scratch, tar snapshot/restore), release build with the `release-branch.yml` transform into a disposable bare repo, SSH-wrapper serve at the canonical URL, protected inventory via `fixture-harness.ts` imports, candidate assertions (owned tree equals release, inventory unchanged, one commit), 5234db466 baseline, cold/warm/no-op timing loop with scenario JSON, eight refusal replays, adoption case, Markdown report writer with exit rule.
- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` (I7, 14 lines): `--overwrite` commit body via `git commit -F <tempfile>` instead of `-m`. Measured failure: 4590-path body (393KB) exceeded MAX_ARG_STRLEN, E2BIG before git spawned, candidate could not complete adoption. No other behavior change; message shape identical (subject, blank, body).
- `package.json`: `replay:factory-update` key plus the harness in the `skills:typecheck` file list (I1).

## Acceptance results (brief-4, exit 0)

Command: `bun run replay:factory-update -- "/home/ivan/Work/personal/Net Reach Consulting/All American Carpet Cleaning" 22c894bc9 <note-file>`

- Baseline `single-skill runner (halted, exit 1)`: 0.603 s, 0 spec writes at halt (I7/N3: old runner cannot complete on this history; 174 modify/delete conflicts its own `checkout --theirs` cannot resolve). Observed agent interval recorded as observed: 19 minutes of reflog between fetch and commit.
- Cold n=5 median 1.511 s; warm n=5 median 1.426 s; no-op n=10 median 0.147 s. Prompts 0, model calls 0 (stdin closed, no TTY, local-only fetch). Targets table: 4/4 PASS.
- Inventory unchanged, owned tree equal to release, commit count 1 on every candidate run (21/21 samples).
- Refusals 8/8 exit 1 with tree unchanged (dirty-owned, nonempty-index, paused-merge, cherry-pick, rebase, bad-remote, incoming-spec, incoming-issues).
- Adoption (I8/N4): five verified owned paths in the 4591-line stop list and in the `--overwrite` commit body, both quoted verbatim; `wrangler.jsonc` absent from the stop list and sha256-identical across overwrite (`6a35f5ee…`). Discovery: range `git log --name-only`, no path filter.
- Source integrity: `GIT_OPTIONAL_LOCKS=0` head `61c0b8a22db5438acd2e8c6c9b970dfc600cf735` and 694-byte status byte-identical before and after (`cmp` clean); consumer path reaches only the clone and the two reads (lines 155, 158, 205).
- Manual observation (verbatim outcome): resume of `website` workspace halts at the index check — `current_phase_index: 36` points at `deployment-prep` while the blueprint indexes `url-indexing` at 45 (stale blueprint drift); per startup.md the resume stops for state repair. Full note: `implementation/acceptance/observation-note.md`.

## Commands run with results

- `bun run test:factory-update`: all 12 fixture files passed, log `/tmp/factory-update-tests/2026-09-22T00-59-33.593Z.log`.
- `bun run skills:typecheck`: exit 0 (harness included).
- `bun run hooks:parity`: 17 pass, 0 fail.
- `bun run contracts:verify`: `contracts: ok` (pre-existing malformed-frontmatter warnings in unrelated skills).
- `bun run hooks:selftest`: 1540 pass, 0 fail.
- V5: diff is exactly the 3 files above; no spec/`issues/` paths; no consumer data; only `.env` literal is synthetic `REPLAY_SENTINEL=1`.

## Artifact paths

- Leaf copies: `implementation/acceptance/report.md` (9315 lines), `cold.json`, `warm.json`, `noop.json`, `observation-note.md`, integrity head files, `changed-tests.log`.
- Canonical: `/tmp/replay-factory-update/2026-09-22T00-55-17-564Z/report.md`.

## Iterations recorded

1. I7 runner `-F` fix (brief-2): E2BIG red on real history, green after fix, `test:factory-update` green. Recorded in the harness report under Updater repairs.
2. I8 adoption revision (brief-3b): L1 stop on the false six-path premise, revised to five-plus-exclusion, exit 0.

## Known limitations

- Baseline is time-to-halt, not completion (I7/N3); the 19-minute operator interval stays unmeasured by construction.
- Cold/warm samples include `bun install` inside the timed span (consumer `bun.lock` differs from release); both still beat the targets.
- Report is ~800KB from the verbatim stop list and commit body quotes the brief requires.

## Unverified criteria

None. AC1-AC5 hold in the I7/I8 measured forms; N3/N4 conflicts are recorded in `plan.md` for review.

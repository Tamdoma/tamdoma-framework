# Implementation report: consumer-path-take

Serial-solo run (plan: every wave holds one unit), no workers, no paid operations, no grants used.

Base: `5c6a01bc14f1a11d1760487965fce835bb553587` (unchanged at implement — `origin/main` still equals the merge-base; no rebase was needed). Committed head: `f694f3b19f1af4bafcf081b2b3161cc51d1f9101`.

## Changed files and reasons

- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` (commit `f694f3b19f`, product): deleted the `consumer-path` refusal row and its `Refusal` union member (D1); widened the write row to `n !== undefined` with the local-edit condition `h === undefined || i === undefined || !entriesEqual(h, i)` (D2); `failBoth` and the top-level catch write once to stderr only (D4). +8/-11 lines.
- `.claude/skills/admin-factory-update/SKILL.md` (same commit, D10): `## Stopped runs` now says the exit-2 list includes consumer files at paths the release newly ships and `--overwrite` takes them. `--overwrite` flag wording unchanged (still accurate).
- Test files: committed at planning in `c9e48edaa0`, unchanged since; no implementation-time test edits.

## Commands run and results

| command | result | wall time | log |
| --- | --- | --- | --- |
| `bun .claude/skills/admin-factory-update/test/consumer-path.fixtures.ts` (targeted proof as work landed, on `f694f3b19f`) | exit 0, all six cases print ok | ~35 s | terminal, not kept (targeted smoke; the kept proof is the suite below) |
| `akrogon run-check --name impl-suite -- bun run test:factory-update` on `f694f3b19f` | exit 0: **65 passed, 0 skipped, 0 failed** | ~100 s | `implementation/check-impl-suite-1795689280553-421790.log` |
| `akrogon run-check --name impl-cheap -- bun run framework:verify:cheap` on `f694f3b19f` | exit 0 | ~20 s | `implementation/check-impl-cheap-1795689307658-462100.log` |
| `akrogon verify` on `f694f3b19f` | `verify leaf f694f3b19f1af4bafcf081b2b3161cc51d1f9101: green` — setup exit 0, cheap exit 0 on a fresh checkout | ~20 s | `implementation/check-setup-1795689312838-475778.log`, `implementation/check-cheap-1795689332189-475778.log` |

## Done-criteria proofs

All six criteria ride `bun run test:factory-update` per the brief; green above on the committed head:

1. Differing bytes: `criterion-1-differing-bytes` — plain exit 2, exact stderr `custom/p.md` + seed line, empty stdout, tree/marker untouched; `--check` prints `write:`/`local-edit:`; `--overwrite` exit 0, release bytes, commit body lists the path under `Overwrote local edits:`, marker names the release. PASS.
2. Identical bytes: `criterion-2-identical-bytes` (no operation, no body entry) and `criterion-2-retirement` (the R2 drop removes the file, inventory delta exactly `removed:custom/p.md`). PASS.
3. #932 rename shape: `criterion-3-rename-shape` — one `--overwrite` run exits 0, both X and Y hold release bytes. PASS.
4. Dirty at a claimed path: `criterion-4-dirty` — exit 1 `refusal: custom/p.md dirty` exactly, with and without `--overwrite`, nothing written. PASS.
5. One write, stderr only: `criterion-5-streams` plus the exact-stderr/empty-stdout assertions inside criteria 1 and 4. PASS.
6. Markerless `unmatched-overlap`/`file-dir-clash` unchanged: the existing fixtures (reads moved to stderr at planning) all pass in the same suite run. PASS.

## Deliberate breaks

Per plan D8 the design's two named breaks (restore the refusal row, restore the stdout write) are the natural reds recorded at planning in `check plan-red-suite2: 1 implementation/check-plan-red-suite2-1795688874698-379779.log` — the unmodified product is exactly those two break states, and all six cases fail there for the right reasons. No additional implement-time break was needed.

## Deviations and locked-means replacements

None. The implementation matches D1–D10 exactly; no locked-means replacement, no proof-command correction, no mismatch, no model-choice readings.

## Known limitations

- `test/replay-consumer.ts` `runAdoption` now reads the exit-2 stop list from stderr but runs in no check (design `## Unproven`: needs a real consumer checkout); the reviewing seat reads that one-line stream change.
- `test/run-with-genesis.ts`'s own catch still writes unexpected-error text to both streams; it is test machinery outside the design's owned surfaces and fires on no refusal or stop shape.
- Gitlink entries at a consumer path are not covered (design `## Unproven`).

## Refresh record

`git fetch origin` at implement start: `origin/main` still `5c6a01bc14`, equal to the branch merge-base. No rebase, no movement. No conflicts, no stash.

## check.fix round 1 (2026-11-26, slot A)

Input: `Handed to A` items F1 and F2 from `review-B.md` (B's check.repair entry). F3/F4 were B's own test corrections, already landed as `b52aadde22`/`2544a7fbdb` before this pass. Refresh: `origin/main` still `5c6a01bc14`, equal to the merge-base — no rebase; base unchanged, committed head after this round `0b13fb2302fde12e807ddcc313c1cabe5332fe75`.

### Reproduction tests (A-written, red-first, commit `5b1dfe049b`)

- F1: extended `.claude/skills/admin-factory-update/test/release-runner.fixtures.ts` with a real-delegation streams case (the release ships a differing copy of the real runner plus `root-files.ts`; the parent hands off for exit-2 stop and exit-1 dirty refusal; stdout must be empty, stderr carries banner plus stop/refusal text exactly once).
- F2: added `result.stdout === ""` to the failed-install case in `.claude/skills/admin-factory-update/test/install.fixtures.ts`.
- Red evidence on the pre-fix commit `5b1dfe049b`: `check checkfix-red-rr: 1 implementation/check-checkfix-red-rr-1795692045756-685527.log` (`delegated stop: non-empty stdout: "Running the release updater from …"`) and `check checkfix-red-inst: 1 implementation/check-checkfix-red-inst-1795692050127-686031.log` (`failed install: non-empty stdout: "bun install v1.4.5 …"`). `Test-Change` trailers on the commit cite the F1/F2 traces in review-B.md.

### Product repair (delegated wave 1, worker u1, cherry-picked as `0b13fb2302`)

One unit (both findings touch `run-factory-update.ts`), one worker at `consumer-path-take-u1` created at `5b1dfe049b`, brief `implementation/brief-1.md`. The worker returned a planned-brief contradiction before editing: the brief's drop-child-stdout-on-non-zero rule cannot coexist with the locked exit-7 stub case that asserts stdout forwarding. Ruling (revised brief, recorded in the worker transcript): F1's repair is the banner move alone — `process.stderr.write` instead of `outLine` — with `stdio: "inherit"` unchanged, because the handoff must stay stream-transparent by design, the empty-stdout contract belongs to each generation itself, and a fixed parent only ever hands to same-or-newer children in the mainline path (pre-fix children beneath pre-fix parents are the rollout boundary review-B excluded). F2 stands as briefed: piped `bun install` (64 MB maxBuffer), both captured streams re-emitted to stderr on failure, re-emitted to their original streams on success so the exit-0 surface is byte-identical.

Worker evidence: `check u1-release-runner: 0 implementation/check-u1-release-runner-1795691751376-610795.log` (all four `-ok` lines), `check u1-install: 0 implementation/check-u1-install-1795691756890-611320.log` (all three `-ok` lines), `check u1-typecheck2: 0 implementation/check-u1-typecheck2-1795691782091-612562.log`. Cherry-pick applied cleanly; worker worktree removed.

### End-of-pass proof on `0b13fb2302`

- `check checkfix-suite: 0 implementation/check-checkfix-suite-1795691957595-616939.log` — `bun run test:factory-update`, 65 passed, 0 skipped, 0 failed (every done-criterion proof rides this suite; the suite inputs changed since the last green run, so this is the full rerun).
- `check checkfix-cheap: 0 implementation/check-checkfix-cheap-1795691980145-656684.log` — `bun run framework:verify:cheap` exit 0.
- `akrogon verify` on the committed head: `verify leaf 0b13fb2302fde12e807ddcc313c1cabe5332fe75: green` — `implementation/check-cheap-1795692006643-669912.log` plus the setup capture pair.

Deviations in this round: the brief revision above (a narrowed repair, not a weakened criterion — the locked tests pass unmodified, including the exit-7 forwarding case). No operator actions, no paid operations, no grant use.

## check.fix round 2 (2026-11-26, slot A)

Input: `Handed to A` items from B's round-2 repair entry: F1 (kept open — an explicit older release ref delegates to older-generation children that write failure text to both streams, and the banner moved unconditionally had changed the exit-0 surface) and F5 (the round-1 piping repair closed bun's stdin, breaking root postinstall scripts that read caller input). Refresh: `origin/main` still `5c6a01bc14` — no rebase. Committed head after this round `35c086b10c7eb4c02eeca539ccc19979be0f1e41`.

### Reproduction tests (A-written, red-first, commit `6e1f8685b3`)

- F1 round 2: new `release-runner-older-ref` case in `release-runner.fixtures.ts` — the release ships the real runner with `failBoth`'s stdout write reintroduced (the exact pre-`f694f3b19f` generation); assertions: successful `--check` keeps banner+preview on stdout with stderr empty, plain stop and dirty refusal keep stdout empty with the stop/seed and refusal lines exactly once on stderr. The exit-7 stub case was corrected to write its marker to stderr (decision 3a drops child stdout on non-zero exits, contradicting the old stdout expectation).
- F5: new `install-stdin-forwarding` case in `install-scripts.fixtures.ts` — root postinstall reads piped stdin; the update must complete exit 0. Harness `spawnRunner` gained an optional `input` pass-through.
- Red on the pre-repair head (terminal, confirmed before commit): `older-ref --check: stdout missing banner or preview lines` and `stdin-forwarding update failed: exit=1` (postinstall received EOF). `Test-Change` trailers cite the round-2 traces.

### Product repair (delegated wave 1, worker u1, cherry-picked as `35c086b10c`)

Worker evidence: `check u1r2-release-runner: 0 implementation/check-u1r2-release-runner-1795693371138-727094.log`, `check u1r2-install-scripts: 0 implementation/check-u1r2-install-scripts-1795693375546-727922.log`, `check u1r2-install: 0 implementation/check-u1r2-install-1795693380556-728417.log`, `check u1r2-typecheck: 0 implementation/check-u1r2-typecheck-1795693387883-729066.log`.

The repair pipes both child streams in `runReleaseRunner` (stdin inherited) and places output by outcome: exit 0 → banner plus captured stdout on stdout, captured stderr on stderr; non-zero → banner plus captured stderr on stderr, child stdout dropped. The brief's "both captured streams" non-zero wording was corrected by the worker with evidence (recorded in its report and commit body): older-generation children duplicate failure text across both streams, so forwarding both would print the failure twice and violate exactly-once; every historical generation carries full failure text on stderr, so nothing is lost. This matches review-B's requirement verbatim ("stop lines once on stderr, empty stdout on failure"). `runInstall` gained `stdio: ["inherit", "pipe", "pipe"]`, restoring caller-input forwarding to lifecycle scripts while keeping the round-1 stdout/stderr handling.

### End-of-pass proof on `35c086b10c7eb4c02eeca539ccc19979be0f1e41`

- `check checkfix2-suite: 0 implementation/check-checkfix2-suite-1795693541618-731322.log` — 65 passed, 0 skipped, 0 failed.
- `akrogon verify` green on the committed head: `implementation/check-cheap-1795693568802-767324.log` plus the setup capture pair.

Deviations in this round: the both-streams correction above (implements the review requirement exactly). No operator actions, no paid operations.

## check.fix round 3 (2026-11-26, slot A)

Input: F6 from B's round-3 repair entry — the round-2 non-zero branch dropped child stdout wholesale, losing unique diagnostics (real source: an older-generation delegated updater whose inherited bun install surfaces a root postinstall's stdout-only diagnosis). Refresh: `origin/main` still `5c6a01bc14`. Committed head after this round `0c64f004569e1784aa03c90712646338140cfc30`.

### Reproduction test (A-written, red-first, commit `884419b185`)

New `install-delegated-diag` case in `install-scripts.fixtures.ts`: the release ships a pre-pipe runner variant (failBoth mirrored, bun install inherited, reverted whole `runInstall` body) whose root postinstall writes `Cannot build assets: generated input missing` to stdout alone — the script lives in a shipped file because an inline `-e` text would echo the diagnostic onto stderr itself and make the count vacuous (verified directly). Assertions: exit 1, parent stdout empty, diagnosis exactly once on stderr, mirrored `bun install failed (exit 1)` exactly once, recovery text present. Red on the head before the repair: `delegated install failure: diagnostic line count 0 on stderr` (terminal run, and the same log text visible in the round-3 suite's pre-cherry-pick state). During authoring, an earlier inline-script version passed vacuously and was corrected before commit — the committed form is the red-proven one. `Test-Change` trailer cites the F6 trace.

### Product repair (delegated wave 1, worker u1, cherry-picked as `0c64f00456`)

`runReleaseRunner`'s non-zero branch now forwards child stdout lines absent from the captured stderr line set: banner, then the filtered unique stdout lines, then the captured stderr verbatim — mirrored failure text stays once, unique diagnostics survive, parent stdout stays empty. Worker evidence: `check install-scripts-fixtures: 0 implementation/check-install-scripts-fixtures-1795694262102-811765.log`, `check release-runner-fixtures: 0 implementation/check-release-runner-fixtures-1795694268089-812355.log` (all five `-ok` lines, round-2 behavior intact), `check install-fixtures: 0 implementation/check-install-fixtures-1795694273097-813085.log`, `check skills-typecheck: 0 implementation/check-skills-typecheck-1795694287480-814245.log`.

### End-of-pass proof on `0c64f004569e1784aa03c90712646338140cfc30`

- `check checkfix3-suite: 0 implementation/check-checkfix3-suite-1795694429802-816952.log` — 65 passed, 0 skipped, 0 failed.
- `akrogon verify` green on the committed head: `implementation/check-cheap-1795694453256-852324.log` plus the setup capture pair.

No deviations, no operator actions, no paid operations.

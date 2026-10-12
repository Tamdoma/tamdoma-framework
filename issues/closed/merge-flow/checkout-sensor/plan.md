# Plan: checkout-sensor

Debate is off (`debate: "no"`); this is direct synthesis from brief.md + design.md against the live checkout at leaf head.

## Notes on design vs live surface

- design.md cites `package.json:8`, `framework:verify` at `:167`, `hooks:verify` at `:178`, `.gitignore:4` — all accurate at leaf head `7100f918c` after check-scratch merged.
- check-scratch already landed: `hooks:selftest` currently wraps `run-with-root-state-guard.ts -- --check-scratch`. The new guard replaces this line and carries the ignored-entry sensor over unchanged (D4), so no check-scratch guarantee is lost.
- `sandboxGuard` in `run-with-root-state-guard.test.ts` rewrites the guard's `'../infrastructure/paths'` and `'../../workflow/scripts/lib/context-acceptance-consumer'` import specifiers in-source. Extraction (D2) keeps those imports inside `run-with-root-state-guard.ts` so the rewrites keep matching; only the new `'./checkout-guard-shared'` specifier is added and rewritten to an absolute path (D9).

## Decisions

- D1 — New entry script `.claude/hooks/scripts/run-with-checkout-guard.ts`; `hooks:selftest` becomes `bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate ./.claude/hooks/tests`. `--check-scratch` flag is dropped from the selftest line; the flag itself stays on the sentinel guard (D4).
- D2 — Shared module `.claude/hooks/scripts/checkout-guard-shared.ts` imports node built-ins only. It exports `sweepGuardLanes(consumerParent, repoTempParent)`, `runGuardedChild(command, commandArgs, cwd, env)`, `describeChildFailure(status, signal, error)`, and `snapshotIgnoredEntries(cwd)`. Callers pass values; the module holds no repo-root or consumer imports, so no existing test rewrite breaks (D9).
- D3 — Guarded root is `detectRepoRoot()` (CLAUDE_PROJECT_DIR ahead of cwd's checkout), same source the sentinel uses. Git runs `cwd: repoRoot`; the `.spec/` walk is `<repoRoot>/.spec`; child inherits `process.cwd()` and `process.env` unchanged — a child env built from scratch is caught only because the baseline root never moved.
- D4 — `run-with-root-state-guard.ts` keeps sentinel + `--check-scratch` and its callers (`framework:verify`, `hooks:verify`) unchanged; the ignored-entry snapshot moves verbatim into the shared module and the new guard also runs it unconditionally, so the check-scratch guarantee selftest had is preserved.
- D5 — Snapshots are taken after the lane sweep, before and after the child:
  - tracked: parse `git status --porcelain=v1 -z` (default `--untracked-files=normal` still lists `??` rows, ignored rows are absent without `--ignored`); for every non-`??` path, hash file content (`sha256`; `deleted` when `lstat` fails). The tracked map is keyed by path; a path absent from before but present after (staged `A`, rename) is a violation.
  - untracked: `git status --porcelain=v1 -z --untracked-files=all` → the `??` set (each path, not collapsed).
  - `.spec/`: recursive `withFileTypes` walk of `<repoRoot>/.spec`, every relative path (dirs and files); a new entry is a violation. `.spec/` is gitignored so git never sees it.
  - ignored: `snapshotIgnoredEntries(repoRoot)` before/after; new entries violate (D4).
- D6 — Violation classes: `tracked file changed: <path>`, `new untracked file: <path>`, `new path under .spec: <path>`, `new ignored entries under <root>: <paths>`. Diagnostic prefix `[checkout-guard]`; when violations exist, exit 1 with the child fact appended (`; child exited successfully` / `; child exited with code N`), mirroring the sentinel format.
- D7 — Git failures: a non-zero `git status`/`rev-parse` exit throws with command, cwd, exit code and stderr. Before the child: exit 1 without spawning. After the child: recorded as a violation, exit 1, child fact appended.
- D8 — Untracked deletion is not a criterion (brief asks for creation only); same for `.spec/` deletion. Tracked deletion is caught via the `deleted` hash.

## Read-first

- `.claude/hooks/scripts/run-with-root-state-guard.ts` — sentinel guard; source of extraction and the arg/child/exit conventions to mirror.
- `.claude/hooks/tests/run-with-root-state-guard.test.ts` — harness patterns (`withScratchRepo`, `sandboxGuard`, porcelain-fixture repos) and the tests that pin sentinel + check-scratch behavior.
- `.claude/hooks/infrastructure/paths.ts` → `.claude/skills/_shared/libraries/repo-paths/index.ts` — `detectRepoRoot` (env-vs-cwd checkout mismatch throws; env wins when cwd is not a checkout).
- `.claude/workflow/scripts/lib/context-acceptance-consumer.ts` — `sweepAbandonedLanes`, `CONSUMER_ROOT`.
- `package.json` — `hooks:selftest` (:8), `framework:verify` (:167), `hooks:verify` (:178), `hooks:verify:core` (:179).
- `.gitignore` — `.spec/`, `.temp/` ignored; drives which sensor sees which write.
- `.claude/hooks/AREA.md`, `.claude/docs/framework-overview.md` — selftest sandbox context; no doc text names the guard script.
- `learnings/LESSONS.md` — env/cwd root-pin lesson (2026-10-10): deliberate root reads use module binding or `CLAUDE_PROJECT_DIR`, matching the fixture style used here.

## Interfaces

- `sweepGuardLanes(consumerParent: string, repoTempParent: string): string[]`
- `runGuardedChild(command: string, args: string[], cwd: string, env: NodeJS.ProcessEnv): SpawnSyncReturns<Buffer>`
- `describeChildFailure(status: number | null, signal: NodeJS.Signals | null, error: Error | undefined): string | null`
- `snapshotIgnoredEntries(cwd: string): Set<string>`
- `run-with-checkout-guard.ts` internal: `checkoutSnapshot(repoRoot) → { tracked: Map<string,string>, untracked: Set<string>, spec: Set<string>, ignored: Set<string> }`, `diffSnapshots(before, after) → string[]`.

## Waves

### Wave 1

| Unit | Owns | Depends on |
|---|---|---|
| U1 | `.claude/hooks/scripts/checkout-guard-shared.ts` (new), `.claude/hooks/scripts/run-with-root-state-guard.ts` (extract into shared), `.claude/hooks/tests/run-with-root-state-guard.test.ts` (sandboxGuard gains one rewrite for `'./checkout-guard-shared'` → absolute path) | — |

### Wave 2

| Unit | Owns | Depends on |
|---|---|---|
| U2 | `.claude/hooks/scripts/run-with-checkout-guard.ts` (new), `package.json` `hooks:selftest` line | U1 |

U2 needs U1's shared module landed; the package.json line and script ride together because each is dead without the other.

## Acceptance criteria → tests

New test file (committed red): `.claude/hooks/tests/run-with-checkout-guard.test.ts`. Fixtures init real temp git repos (`git init` + commit via `-c user.*`, `.gitignore` mirroring the real `.spec/`,`.temp/`); the guard runs as a real spawned `bun` process with `cwd` and `CLAUDE_PROJECT_DIR` on the fixture root; children are `bun -e` writes. No git mock, per the standing design.

| Criterion | Test | Proof command | Failure it catches | Size | Rerun |
|---|---|---|---|---|---|
| 1 tracked change fails, naming path, incl. pre-modified | `a child write to a tracked file…`, `a second write to an already modified…`, `a deleted tracked file…` | `bun test ./.claude/hooks/tests/run-with-checkout-guard.test.ts` | status snapshot misses writes to already-dirty or deleted tracked files | seconds | guard/snapshot change |
| 2 new untracked file fails, naming path, incl. inside new dir | `a new untracked file fails…` | same | `-uall` missing or dir-collapse hiding nested paths | seconds | same |
| 3 new `.spec/` file fails, naming path | `a new file under .spec/…` | same | walk missing or git-reliant `.spec` read | seconds | same |
| 4 clean run passes child exit; pre-existing drift not blamed | `a clean child exit status…`, `pre-existing drift is not blamed…`, `a new ignored file fails…` | same | false positives on pre-run drift; swallowed child codes; lost ignored sensor | seconds | same |
| 5 failed git read fails naming git command + error | `a failed git read on the checkout…` | same | silent pass on non-repo cwd or swallowed git errors | seconds | same |
| wiring: selftest under new guard | `hooks:selftest runs under the checkout guard` | same | package line left on old wrapper | seconds | package.json change |
| suite owns no checkout writes | n/a (whole run) | `bun run hooks:selftest` on leaf head (design: proof, not a criterion) | a test writing into the real checkout | minutes | any hooks test change |
| leaf checks | n/a | `akrogon run-check --name 'selftest'` (leaf checks entry `selftest`) | regression across hooks suite | minutes | any change |

Red evidence recorded 2026-10-11 (before product code): `bun test ./.claude/hooks/tests/run-with-checkout-guard.test.ts` → `0 pass / 10 fail`, every failure `Module not found ".../run-with-checkout-guard.ts"` except the wiring test, which received the current `run-with-root-state-guard.ts -- --check-scratch` selftest body. Full log shape: `10 fail, 17 expect() calls, Ran 10 tests across 1 file. [90.00ms]`.

Full `bun run hooks:selftest` on the test commit: `3630 pass / 18 fail`. The 10 planned reds above plus 8 pre-existing head failures that reproduce standalone on this head without the new file (`bun test` on the five owning files alone → same 7+1 reds): `capture-stage-4-pitch.ts --case accept keeps named failure evidence at the caller holder` and `names the default evidence root as the failure holder` (pitch-capture-cleanup/capture-failure-mode), `stage 5: runPrep ships the built _headers byte-equal` ×2 (csp-spine), `fixture lane has no direct control-root spec construction` (hooks-selftest-hermeticity), `create emits only unfinished units (#158/#159)` and `sync sources status from the outcome store` (unit-outcome-consumers). They name scratch lanes under `/home/ivan/.akrogon/scratch/` and are outside this leaf's scope; implement leaves them and review treats them as baseline noise.

## Docs

No agent or human doc is affected: `.claude/hooks/AREA.md` names commands (`hooks:selftest`) not wrapper scripts; `framework-overview.md` and `validation.md` describe behavior, not the guard binary. Doc check: `grep -rn "root-state-guard\|hooks:selftest" .claude/hooks/AREA.md .claude/docs/` returns only behavioral descriptions — re-verify at implement time.

## Open limitations

- Ignored-file deletes inside `.spec/` are unobservable (creation-only rule, D8) — consistent with the brief's creation wording.
- `snapshotIgnoredEntries` swallows git errors (returns empty set); the git-failure criterion is carried by the tracked/untracked porcelain reads, which throw.
- The `.temp/proof-34b` sweep target is hardcoded into `sweepGuardLanes`' caller list, same as today.

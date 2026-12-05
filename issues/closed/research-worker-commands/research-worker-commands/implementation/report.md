# Implementation report: research-worker-commands

Base `87591dd71310911267dfd847daef0a34e339ca2a` (AKROGON_BASE after the second refresh). Committed head `0d92082740eb870e6925df73a87774755d727a2e`. Verify receipt: `verify leaf 0d92082740eb870e6925df73a87774755d727a2e: green` (check-cheap-1796344641235-3360255.log). An earlier green verify covered `f089db23e1` before the doc-only commit.

## Refresh record

1. Pass-open refresh: base `c2340677dfa7315656de672843f18b6ce7808846`, head rebased clean onto it; plan-time tests at `2c3682d600` became `4ccb8e420a`.
2. Post-unit refresh (before final proofs): base moved to `87591dd713`; 20 upstream commits, none touching the leaf's proof inputs (`git diff c2340677df 87591dd713 --stat` empty for every hooked/tested path). Branch rebased clean; the criterion proofs were rerun on the rebased head. The final head adds one doc-only commit (hooks AREA.md) on top of the lint repair.

## Wave execution

Plan wave regrouping (recorded as plan note N2): the plan's wave 1 (U1+U2) / wave 2 (U3) was collapsed to one three-worker wave because U1's engine cannot verify green without U3's declaration and U3's content depends only on the locked spelling — the wave split serialized the leaf on a verification artifact, not a prerequisite. Workers: U1 `aac7df0ed4` (hook enforcement), U2 `deed505033` (scripts + cutover), U3 `2a4228ccaa` (declaration + doc normalization). All cherry-picked clean; all three worker worktrees removed after picking. Rebased head hashes: `3c25bc9319`, `e60aa9be01`, `c62fdc9716`.

A's own commits on the lane: `8c96a90aee` (extraction-test expectation correction, cited), `49f01c87f2` (write-scope fixture correction, cited), `f089db23e1` (lint repair, cited). No other edits.

## Changed files and reasons (37 files, +1620/-312 vs base)

- `.claude/hooks/infrastructure/worker-scope.ts` (new) — shared scope module: the read-scope helpers moved verbatim out of `pretool-read.ts` plus the synchronous declaring-candidate resolution both hooks share (mirrors `running-dispatches.ts`; `validateWritePath` is synchronous so the async facade cannot be used — duplication documented in the module header).
- `.claude/hooks/pretool/pretool-bash-lease.ts` — the Bash/Monitor command rule: POSIX-quoting lexer refusing every expansion and metacharacter per design decision 2, slot-for-slot entry matching (`<text>`, `<url>` http/https any case, trailing `<args>`), `canonicalTail` cwd-equals-repoRoot, intersection over declaring candidates, lookup failure refuses only under `agent_id`.
- `.claude/hooks/pretool/pretool-read.ts` — helpers moved out, imported back; behaviour unchanged (10/10 regression).
- `.claude/hooks/infrastructure/skill-registry.ts` — `getSkillWorkerContract` (fork-skills only, null when absent/malformed/unreadable).
- `.claude/hooks/validation/validate-orchestrator-work.ts` + `.claude/hooks/index.ts` — write-key rule at the top of `validateWritePath`: write-key handoff values (canonicalized), canonical `outputs.log_path` equality, session folders; never consults output windows; `WriteCaller` gained `sessionId`/`transcriptPath`.
- `.claude/settings.json` — PreToolUse `Bash` matcher entry became `Bash|Monitor`, one hook, timeout 8.
- `.claude/skills/arch-discover-providers/SKILL.md` — the `worker_contract` declaration (five scripts + predeploy-dilutor-swap + blepsis ops incl. `eval` under the measured refusal, `write_keys: [output_path]`); steps normalized.
- `.claude/skills/arch-discover-providers/subroutines/finalize/build-pools-file.md`, `build-providers-file.md`, `kit/quickref.md` — doc normalization: real predeploy-dilutor-swap path with `bun` prefix, mktemp dropped for a Write of `<output_path>/operator-ranking.json` (design decision 7 verbatim), bracket-notation segments removed from command blocks, bare script mentions carry invariant flags.
- `.claude/skills/arch-discover-providers/scripts/{path-args,build-pools,probe-source,topic-facts}.ts` — scope refusal `INPUT_PATH_REFUSED` (canonicalize through nearest existing ancestor, refuse outside project/spec roots, symlink-aware), `INPUT_URL_REFUSED` scheme refusal, one-segment `site_id` refusal.
- Test migrations under design decision 3 (each cited in commit trailers): the three pass-through flips in `provider-paths-cwd.test.ts`; seven tmpdir test files re-staged under `createTempProjectRoot` (`build-pools`, `build-providers`, `dilutor-fit`, `topic-facts`, `topic-facts-snapshot`, `provider-exclusion`, `provider-paths` — matching the design's seven; the sixth beyond my §3 list was `provider-paths.test.ts`); satellite consumers (`run-fixture-network.ts`, `three-theme-network.test.ts`, `topic-ownership-fixtures.test.ts`, `fixture-network-bookstore.test.ts`); census-added callers (`write-satellite-content/test/recorded-fit-pages.test.ts`, `readable-outbound-links-e2e.test.ts`, `arch-differentiate-satellite-anatomy/test/page-records-e2e.test.ts`).
- `.claude/workflow/scripts/run-satellite-live-replay.ts`, `run-satellite-cadence-capture.ts`, `record-topic-ownership.ts` — framework fixture inputs staged under `consumer.root/.temp/` (or inside the run root) before script calls, per design decision 3.
- Plan-time tests committed at plan time: `worker-command-scope.test.ts`, `worker-write-scope.test.ts`, `path-scope.test.ts`, the matcher assertion in `browser-policy-hooks.test.ts`.

## Commands run with results (all `akrogon run-check` unless noted; exit status in the check line)

Done-criterion proofs on the rebased head `f089db23e1` (or the pre-repair head where noted):

- Criterion 1: `check-c1-command-scope-1796344407947-3322288.log` exit 0 (17/17 pass — every Bash/Monitor refusal, declared forms, extraction, selection); `check-c1-write-scope-1796344408459-3323146.log` exit 0 (10/10 pass — write refusals naming paths, output/log writes window-independent, selection); `check-c1-browser-policy-1796342363496-2528509.log` exit 0 (3/3 incl. the `Bash|Monitor` matcher).
- Criterion 2: `check-c2-provider-discovery-1796344426541-3323438.log` exit 0 (full `arch-discover-providers/test/` directory green, path-scope 7/7 inside it).
- Criterion 3: covered inside the criterion-1 runs (declared-forms, extraction with 22 commands matched, output/log writes incl. expired-window cases).
- Criterion 4: `check-c4-read-scope-1796342368333-2528874.log` exit 0 (10/10), `check-c4-bash-lease-1796342368677-2529391.log` exit 0 (7/7), `check-c4-satellite-network-1796343646447-2666992.log` exit 0 (218 pass / 1 pre-existing live-seam skip / 0 fail), `check-c4-satellite-fixture-network-1796344241600-3157959.log` exit 0, `check-c4-hooks-selftest-1796344374808-3209063.log` exit 0 (6294 tests across 411 files, 0 fail, wall time 115 s), `check-c4-hooks-typecheck-1796342392928-2530418.log` exit 0 (after `bun install` refresh — the first run was red on a stale `node_modules` for `@tailwindcss/node`, unrelated to the leaf).
- `framework:verify:cheap` coverage: the `cheap` lane inside `akrogon verify` is exactly `framework:verify:cheap` plus install and guard; final receipt green: `check-cheap-1796344511092-3341493.log` exit 0. An earlier cheap run was red on the `noRedeclare` lint defect; repair verified by `check-repair-recorded-fit-pages-1796344480733-3340838.log` exit 0 and the final green verify.
- Wall time for commands sized minutes: hooks:selftest ~2 min (115 s internal), satellite-network suite ~5 min, satellite-fixture-network ~8 min (first attempt exceeded the 300 s tool timeout at fixture install and was rerun to completion), akrogon verify cheap lane ~11 min per run, two full verify invocations.

## Violation demonstrations (temporary, reverted, never committed)

1. Command rule neutered (`if (false &&` the candidate gate): `worker-command-scope` went from 17/17 to 6 pass / 11 fail — every refusal test red. Reverted; green re-confirmed.
2. One entry removed from the declaration (`blepsis snapshot <text>`): the declared-forms test failed as predicted. Reverted; green re-confirmed.
3. Write rule neutered (refusal call replaced): `worker-write-scope` went from 10/10 to 5 pass / 5 fail — every write-refusal test red. Reverted; green re-confirmed.

## Red-first evidence

Recorded at plan time in `implementation/check-c1-command-scope-red-*`, `check-c1-write-scope-red-*` (three iterations during fixture correction), `check-c2-path-scope-red-*` (inside `check-baseline-provider-discovery-red-*`), `check-c1-matcher-red-*`: every rule-dependent test fails on the pre-change base and the preservation controls pass on both sides.

## The eval measurement (design decision 1's condition, verbatim record)

Run by U3 in `/tmp/tmp.LtXDsyo6p0`: `blepsis launch` (headless, pid 1910301) → `blepsis list_tabs` → `blepsis navigate A21D0708 file:///tmp/tmp.LtXDsyo6p0/eval-measure.html` → **refused**: `action navigate failed: Only http/https URLs allowed` (exit 1, tab stayed on `about:blank`) → `blepsis quit` (the browser the measurement launched). Outcome: the `file:` navigation is refused, the design's condition is met, and `blepsis eval <text> <text>` is declared — the one entry beyond the brief's floor. Since the batch tab can never sit on a `file:` page, eval cannot read local files.

## Deviations and judgment notes

1. U2 self-reported one `git stash push/pop` cycle mid-leaf to verify a failure pre-dated its change — a violation of the standing exclusion. State was restored intact, the single returned commit unaffected, and no other worker shared the stash at that moment (U1/U3 had returned). Recorded, not repeated; the reviewer judges.
2. U2 ran plain `bun install` instead of the flock form once. No contention occurred.
3. `page-records-e2e.test.ts` was failing 6/9 before U2's re-staging (pre-existing red in that file); it passes green after. Whether the pre-existing red was caused by the same out-of-root inputs the leaf closes is plausible but unproven — the leaf makes no claim either way.
4. The two replay drivers are verified by reading and typecheck only: every path they pass is now consumer-rooted or staged under `consumer.root/.temp/`; their live replay needs operator sessions the leaf cannot run.
5. `runningDispatches` is async-only through dynamic imports; the write path is synchronous, so `worker-scope.ts` mirrors the selection logic synchronously (documented in its header). Same semantics, one more copy of the lookup — the reviewer judges.
6. Plan corrections recorded in `plan.md` implementation notes: N1 (intersection semantics per design decision 6 over the plan's union wording), N2 (wave regrouping), N3 (eval measurement delegation to U3), N4 corrected by N7 (the ten `!` inject-context lines do exist; they are harness prompt-assembly injections outside the command rule), N6 (plan criterion 5 was planner scaffolding never written as a test and not a brief criterion — conformance verified statically instead).

## Known limitations and unverified criteria

- No live or paid run was needed or performed; every proof is local per signpost 4a.
- Unverified criteria: none. All four done-criteria carry green proofs on the committed head.
- The `eval` declaration depends on blepsis's own http/https URL enforcement at the blepsis layer (measured), not on the hook — consistent with the design's own condition.

## check.fix pass (2026-12-04, after review verdicts fix/fix)

Prior reviewed base `87591dd71310911267dfd847daef0a34e339ca2a`, prior reviewed head `0d92082740eb870e6925df73a87774755d727a2e`. B repaired F3 in check.repair (eval entry removed, commit `94330c1ce9` pre-rebase) and handed F1+F2 to A.

Refresh: base `87591dd713` → `ce270c16b2cf1228be44c50bf13c49896bd11fe8` (`AKROGON_BASE`); upstream commits touch no leaf surface (empty overlap verified). Handed-off head after rebase: `081ef1b303` (B's F3 repair rebased). Final head: `a68771f027cb807fdd90e9891556d4f9f59483f2`. Verify receipt: `verify leaf a68771f027cb807fdd90e9891556d4f9f59483f2: green` (`check-cheap-1796369345593-3416014.log`).

### Repairs

- F1 (newline smuggles a second command into trailing `<args>`): reproduction tests committed red-first at `1e4d7f190c` (newline second-command refusal through Bash and Monitor, trailing newline refusal, plus the two carve-out controls design decision 2 keeps — backslash-newline continuation and quoted literal newlines; `check-fix-f1-f2-tests-red-1796368759090-3256447.log` shows 2 new failures red on the unfixed head). Worker U4 repaired the lexer in one commit `7d7ea2a2b6` (raw unquoted newline refused; carve-outs intact, proven by the carve-out control test). Lane green: `check-c1-command-scope-1796369106394-3288067.log` 20/20. End-to-end: the review reproduction script re-run on the repaired head (`check-fix-newline-bypass-after-1796369116537-3289293.log`) — the same command that exited 0 allowed in review now exits 2 refused.
- F2 (`predeploy-dilutor-swap.ts` `network_id` traversal reaching outside the consumer repo): reproduction test committed red-first at `1e4d7f190c` (`check-fix-f1-f2-tests-red` same log, 1 new failure). Worker U5 repaired in one commit `66c22f8baf`: `network_id` must be one path segment (mirroring the `site_id` rule), refused before any read with `HALT: INPUT_PATH_REFUSED`. Lane green: `check-fix-u5-lane-1796369038383-3278250.log` 51/51.

Both repairs were one wave of two workers (delegated mode) at creation commit `1e4d7f190c`; each returned exactly one commit touching exactly its owned file with no test edits and no `Test-Change` trailer needed. Both workers needed `bun install` in their fresh worktrees before the first targeted run.

### Proofs rerun on the final head

`check-c1-command-scope-1796369106394-3288067.log` 20/20, `check-c1-write-scope-1796369121210-3289550.log` 10/10, `check-c1-browser-policy-1796369122446-3290639.log` 3/3, `check-c2-provider-discovery-1796369145801-3291043.log` green, `check-c4-read-scope-1796369121835-3289846.log` 10/10, `check-c4-bash-lease-1796369122180-3290410.log` 7/7, `check-c4-write-satellite-content-1796369177604-3294039.log` green, `check-c4-hooks-selftest-1796369298300-3300515.log` 6387 tests / 0 fail, and the verify receipt above. The satellite suites were not rerun in this pass: neither repair touches script argument parsing, fixtures, drivers or the satellite test inputs — the lexer change is hook-side and the network_id check adds one refusal branch exercised by its own suite, which passed green.

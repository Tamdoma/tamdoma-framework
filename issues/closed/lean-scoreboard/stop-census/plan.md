# Plan: stop-census

Synthesis from `brief.md` and `design.md` in this folder, 2026-12-03. Read those first; they are the contract. This plan resolves every `Open for the plan:` in the design.

## Decisions

- **D1 Transcript scan shapes.** One pass per `.jsonl` file (session files and `<session>/subagents/*.jsonl` alike, the same parser) reading these row types only: `user`, `assistant`, `system`, `cost-state`. A transcript stop is counted only when:
  - a `user` row `message.content[]` entry has `type: tool_result`, `is_error: true`, and content starting with `<Hook>:<Tool> hook error:` (`<Hook>` is `PreToolUse` or `PostToolUse`); the code is the first `[tamdoma][BLOCK][<code>]` bracket inside, and for `log-route` the second bracket becomes the code (`log-facts-*`, `log-route-*` sub-codes); evidence on this machine: 352 envelopes of this exact shape (`PreToolUse:Bash/Write/Skill/Edit/Agent hook error:`), while Bash/Read tool output carrying `[tamdoma][BLOCK]` text does not start with the hook-error prefix;
  - a `system` row with `subtype: informational` has content starting `<Event> operation blocked by hook:` where `<Event>` is `UserPromptExpansion`, `Stop` or `SubagentStop`; the code is the first `[tamdoma][BLOCK][<code>]` bracket if present, otherwise `userpromptexpansion-hook-block` / `stop-hook-block` / `subagentstop-hook-block` (the only real local specimen, a `typed-entry` refusal, carries no bracket code because `typed-entry.ts` prints the prefix only on stderr — this lands on the unlabelled line, which is correct reporting of the ledger gap readers fork 3a fixes);
  - never from any other row type (`api-request-blob` replays, `queue-operation`, `attachment`, `assistant` text echoing the block line), never from `is_error` false or absent tool results, never from Bash stdout/Read content.
- **D2 Ledger scan.** Rows with `test_run` set are skipped. `source !== 'hook'` rows (all `contracts-verify` rows, including the one null-code/null-kind row dated 2026-11-10) are never hook stops: they are counted on their own `non-hook` line keyed by `kind` (null kind counted as `unclassed`). Required fields on hook rows are `ts`, `source`; `code` may be null only in an attempt-null-crash row shape that carries a bracket code in `diagnostic`; a missing `ts` or `source` or an unresolvable hook row is a loud error naming the ledger file (the design's loud-failure rule), never a zero. `attempt` may be null legitimately (`pretool-agent.ts` hardcodes null; `index.ts` crash and manual paths write null) — 56 of 137 real framework rows are `pretool-write-error` attempt-null rows.
- **D3 Effective codes on ledger rows.** A row already carrying a post-block-ledger-codes code (a `code` starting `spec-path-`) is counted by that code verbatim. Old rows resolve by message, using disjoint substring match on `diagnostic`, exactly the six families of the brief: `Path traversal segment ".."` → `spec-path-traversal`; `Cross-workspace write targets` → `spec-path-cross-workspace`; `Workspace runtime path targets` + `while no workspace is active` → `spec-path-no-active-workspace`; `Malformed framework-owned` → `spec-path-framework-owned`; `Malformed structured`/`Malformed workspace runtime namespace`/`Known structured-path typo`/`Category-first workspace runtime layout` → `spec-path-malformed`; `Unregistered category` → `spec-path-unregistered-category`. `orchestrator-work` rows resolve to the bracket code inside `diagnostic` (`user-phase-write`, `unconfirmed-termination` → protection; `orchestrator-write` stays); a row with no bracket keeps the literal code `orchestrator-work` and lands unlabelled. `log-route` rows resolve to the second bracket sub-code. All other rows count by `code` verbatim. Verified against all 5 local ledgers: every real `spec-path` row hits one family; `orchestrator-work` rows carry `user-phase-write` (2) or `orchestrator-write` (3).
- **D4 Dedupe.** Transcript-internal: same `(toolUseId, code)` twice in one file counts once (blob/replay rows), plus same `(sessionId, code, ts)` once for id-less stops. Cross-source: a transcript stop is suppressed when a ledger row exists with `attempt` equal to its `tool_use_id` (tool-use ids are global), or with `attempt: null`, same `sessionId`, same effective code and `|Δts| ≤ 2 s` (design open question, C 5's fallback). Ledger rows with equal non-null `attempt` count once. Ledger rows never suppress each other beyond that: two same-code stops 5 s apart both count. A ledger row with `session: null` and `attempt: null` cannot dedupe its transcript twin and counts in addition — a real-data limitation, recorded. The census total is deduped stops; transcript-only and ledger-only stops count once each.
- **D5 Consumers.** A consumer is a consumer **git repo**, not a transcript folder: transcript folders under `~/.claude/projects/` are scanned, each session file's `cwd` resolves its git root (`git -C <cwd> rev-parse --show-toplevel`), and all folders/files mapping to one root merge into one numbered consumer. Folders whose `cwd` no longer resolves (gone repo, `/tmp` scratch) merge into one `unresolved` consumer that falls in the oldest group. Each resolved repo's ledger (`<git-common-dir>/tamdoma-blocks.jsonl`, via `git rev-parse --git-common-dir` so worktrees share it) is attributed to that repo's consumer; a ledger-bearing repo with no transcript consumer becomes its own numbered consumer. Output prints consumers numbered 1..n sorted by event volume, never named. A consumer prints only when it holds at least one stop or dispatch (the criterion's "holding framework hook refusals").
- **D6 Release grouping.** Per repo, `git log --format='%H%x09%aI%x09%s' --grep='framework: update to release '` yields marker commits; the sha in the subject is the release. Groups are the sorted marker commit dates: group 0 ("oldest") covers events before the first marker and every event of a markerless or unresolved consumer; group k covers events in `[markerK.date, markerK+1.date)`. Every stop and every dispatch is placed by its own timestamp. Output labels groups `release <index> marker <sha8>` or `release 0 marker none` — sha prefixes are codes, not paths; live-code rates compare inside one group, one group per block.
- **D7 Dispatch counting.** A dispatch is every `Skill` `tool_use` in `assistant` rows (deduped by tool_use id), refused ones included — a refused dispatch is real friction the session paid for; the overlap between a refused dispatch counted both as a stop and inside the dispatch denominator is intentional and recorded for review. A **repeat dispatch** is, per `(sessionId, skill, normalized handoff)`, every dispatch after the first; normalization strips trailing `-r<d+>(-b<d+>)?` from the handoff basename, so round-2 batch redispatches count here too (the fork's "two numbers, not merged"). **Batch rounds above 1** counts distinct `(sessionId, handoff basename with the round segment)` round values `> 1` parsed by `-r(\d+)-b` — a round-2 batch round counts once per round, however many batches it fans into.
- **D8 Class table embedding.** The final class table of `forks/false-stop.md` (table plus corrections plus leaf-review additions) is embedded as a typed constant in `.claude/scoreboard/class-table.ts` with `CLASS_TABLE_VERSION = '2026-12-03'`. Classes: protection never false; crash = the hook failed; form counted false; mixed awaiting the read; retired frozen at this date. `personal-browser-forbidden` protection, `state-transition`/`deploy-accounts`/`partner-identity` protection, `batch`/`selection-fields` mixed, spec-path sub-codes per family, log-route sub-codes split form/mixed — the full mapping from the fork verbatim. Any code outside the table reports on the `unlabelled` line.
- **D9 Output shape and privacy.** One text block per consumer, one section per release group inside it: per-code lines `stops <code>: <n> (<r> per 100 dispatches)`; class subtotal lines `protection`/`form`/`mixed`; the special lines `unlabelled`, `retired`, `crash`, `non-hook`; `dispatches: <n>`, `repeat dispatches: <n> (<r>)`, `batch rounds above 1: <n> (<r>)`. Header: `run date`, `class table version`, `retired list frozen at <date>`. Privacy is mechanical and provable: **no output line contains `/`**, so no file path, consumer folder or transcript text can print (codes contain no slashes; `non-hook` kinds are keyed verbatim — verified all five ledgers' kinds are slash-free). The committed census is this same output plus the header.
- **D10 step-bench boundary.** `scan.ts` is the single transcript reader step-bench imports (`import { scanSessionFile } from '../../.claude/scoreboard/scan'`); it exports per file: `stops` (with class-resolved codes), `dispatches`, `cwd`, `firstTs`/`lastTs`, `tokens` (`output`, `cacheRead`, `cacheCreation` summed once per `message.id`), `costUSD` (the file's final `cost-state` `totalCostUSD` snapshot, max over rows). step-bench sums `costUSD` once per session file (main + resumes) and computes minutes from `firstTs`/`lastTs` across main and subagent files — no second reader exists. This is the design's interface line resolved at the narrowest useful boundary.
- **D11 Typecheck/lint/test wiring.** `.claude/scoreboard/**/*.ts` is added to `tsconfig.hooks.json` include and `biome.json` files (both are the include lists the brief's "inside the paths the existing type-check and lint already cover" points at); `package.json` gains `test:stop-census: bun test --isolate ./.claude/scoreboard/` and that script is added to `framework:verify:cheap`. Conflict note for review: no existing include covers `.claude/scoreboard/` today, so fulfilling the brief requires extending those lists — the design itself leaves this open (B L10).
- **D12 Live census run.** Implementation runs `bun .claude/scoreboard/census.ts` once on this machine (read-only; scans `~/.claude/projects/`, ~12 GB line-filtered before JSON parse — minutes-scale, streamed) and commits the output as `.claude/scoreboard/census.md` with the header. The artifact is committed data, refreshed by rerunning the script in later charts; not a golden assertion.
- **D13 Mixed-code read.** Implementation runs the census scan once, then `sample-mixed.ts` writes scratch files under `.temp/stop-census-sample/<code>/<i>.json` (gitignored) holding, per sampled stop, its timestamp, code, session id, transcript path and a window of surrounding rows for the implementing seat to read in place. Selection (mechanical, tested): up to 30 evenly spaced by timestamp for every mixed code, fewer rows read whole — this generalizes the brief's split (the four named codes sampled to 30; under-10 codes whole) to every mixed code, covering both wordings. The implementing seat labels each `right` or `wrong` with a reason naming what the check caught or blocked, written into `.claude/scoreboard/mixed-read.md` (no client text — the function check forbids `/home/` strings). A real limitation: the seat reading its own machine's stops judges framework behavior it may have authored; labels carry reasons so review can re-judge.
- **D14 Model-choice reading.** Criterion 5's labels are a model's choice by the implementing seat, recorded in the committed read; tests assert function only (label ∈ {right, wrong}, non-blank reason, coverage of every mixed code). No test holds an expected label. What stays unproven: whether each label is correct — the reviewing seat reads the artifact.
- **D15 No new machinery.** All proofs are `bun test` files run by the repo's existing runner plus one direct script invocation; synthetic fixtures are temp-dir repos/transcripts built inside tests. No fixture factory, no harness beyond `mkdtempSync`/`execFileSync git`.

## Interface contracts

```ts
// .claude/scoreboard/scan.ts — the single transcript+ledger reader
export interface ScanStop { code: string; sessionId: string; ts: string; toolUseId: string | null; file: string }
export interface ScanDispatch { skill: string; args: string; ts: string; sessionId: string; toolUseId: string }
export type ScanRow =
  | { kind: 'stop'; ts: string; source: 'hook'; code: string; session: string | null; attempt: string | null; ledgerFile: string }
  | { kind: 'non-hook'; ts: string; nonHookKind: string; ledgerFile: string };
export interface SessionScan {
  stops: ScanStop[]; dispatches: ScanDispatch[]; cwd: string | null;
  firstTs: string | null; lastTs: string | null;
  tokens: { output: number; cacheRead: number; cacheCreation: number };
  costUSD: number;
}
export function scanSessionFile(file: string): SessionScan
export function scanLedgerFile(file: string): ScanRow[]   // throws naming the file on a missing required field

// .claude/scoreboard/census.ts — CLI + composable core
export interface CensusGroup { marker: string | null; stops: number; dispatches: number }
export interface CensusResult { totals: { stops: number }; groups: CensusGroup[] /* …full per-consumer/per-group detail… */ }
export function collectCensus(opts: { projectsRoot: string; ledgerRoots: string[] }): CensusResult
export function renderCensus(result: CensusResult): string

// .claude/scoreboard/class-table.ts
export const CLASS_TABLE_VERSION: '2026-12-03'
export function classTableMixedCodes(): readonly string[]
// classify(code) → 'protection' | 'crash' | 'form' | 'mixed' | 'retired' | null(unlabelled)

// .claude/scoreboard/sample-mixed.ts — sampler CLI + selection
export function selectMixedStops(stops: ScanStop[], code: string, cap?: number): ScanStop[]
```

## Read-first list

- `.claude/hooks/infrastructure/block-ledger.ts` — ledger row shape, common-dir resolution, `test_run`
- `.claude/hooks/infrastructure/hook-logger.ts` — `[tamdoma][BLOCK][code]` format, `exitBlock`
- `.claude/hooks/index.ts` (the `exitBlock` call sites, `attempt` sources) and `.claude/hooks/pretool/pretool-agent.ts` (`attempt: null`)
- `.claude/hooks/validation/validate-spec-path.ts` and `validate-log-route.ts` — the exact refusal message strings and sub-codes
- `.claude/skills/admin-factory-update/scripts/release-build.ts` + `test/fixture-harness.ts` — `RELEASE_DROPS`, `buildReleaseCommit`, `cloneShared` pattern
- `.claude/skills/_shared/scripts/batch-size-fit.ts` — the `-r<round>-b<batch>` handoff id construction
- `issues/chart/lean-scoreboard/forks/false-stop.md` — the class table (source for the embedded copy)
- `docs/reference-index.md` grounding; `learnings/LESSONS.md` consulted — relevant: 2026-11-17 transcript blob replay lines (dedupe by tool_use id), 2026-10-03 bun hidden-directory test paths need `./` prefix, 2026-09-13 bun test path needs dot-slash
- Real inputs on this machine: `~/.claude/projects/` (486 folders), the 5 ledgers (`tamdoma-blocks.jsonl` in `framework`, `website`, `Buffalo Exterminators`, `Yale Pest`, `Stopsol` git common dirs)

## File/criterion checklist and waves

### Wave 1

**Unit 1 — the census itself.** Owns `.claude/scoreboard/scan.ts`, `class-table.ts`, `census.ts`, `sample-mixed.ts`; edits `tsconfig.hooks.json`, `biome.json`, `package.json` (D11). Makes `stop-census.test.ts` groups scan/ledger/dedupe/grouping/render/sampler green. No dependency. No shared test resource.

**Unit 2 — the release drop.** Owns `RELEASE_DROPS` in `.claude/skills/admin-factory-update/scripts/release-build.ts` (one array entry). Makes `release-drop.test.ts` green. No dependency on unit 1 for editing, but its proof test clones HEAD and stages its own probe file, so it passes independently of unit 1. Disjoint paths from unit 1 → same wave.

### Wave 2 (needs unit 1 landed)

**Unit 3 — census artifact.** Runs the script on this machine, commits `.claude/scoreboard/census.md`; makes the census-artifact function checks green. Shares the live machine scan with unit 4 (same read-only input, but two independent read-only runs — no write contention; they can share the wave because neither writes the other's inputs. Sequenced inside the wave anyway by implement-issue since both need the same one scan: A may fold 3+4 into one pass). Depends on unit 1.

**Unit 4 — mixed-code read.** Runs the sampler, reads each sampled stop in place, writes `.claude/scoreboard/mixed-read.md`; makes the mixed-read function checks green. Depends on unit 1. Shares the live scan resource with unit 3 — they run in one wave but strictly after each other or merged; there is no third parallel unit.

Wave shape: wave 1 has two independent units; wave 2 has two scan-sharing units. Not serial-solo.

### Checklist (file → criterion)

| Path | Criterion |
|---|---|
| `.claude/scoreboard/scan.ts` | 1, 2, 3 (input reading) |
| `.claude/scoreboard/class-table.ts` | 2, 5 (coverage codes) |
| `.claude/scoreboard/census.ts` | 1, 2, 3, 4 (output) |
| `.claude/scoreboard/sample-mixed.ts` | 5 (selection) |
| `.claude/scoreboard/census.md` | 4 |
| `.claude/scoreboard/mixed-read.md` | 5 |
| `.claude/skills/admin-factory-update/scripts/release-build.ts` | 6 |
| `tsconfig.hooks.json`, `biome.json`, `package.json` | 1's "inside the paths" clause (brief What) |

Docs affected: none — the census folder is self-describing code; no agent or human doc names it yet (one line, per the synthesis rule).

## Criterion proofs

### Criterion 1 — script prints per consumer and release group, privacy holds

- Observation: run `bun test --isolate ./.claude/scoreboard/stop-census.test.ts` — the render test drives a full synthetic census (stops by code/class, unlabelled/retired/crash/non-hook lines, dispatches, repeats, batch rounds, per-100 rates) and asserts the privacy invariant on every output line. Real boundary: the CLI render path end to end from fixture inputs. Size: seconds. Rerun trigger: any edit under `.claude/scoreboard/`.
- Live run evidence (implementation, recorded in report): `akrogon run-check` of `bun .claude/scoreboard/census.ts` on this machine — a run the leaf makes anyway for criterion 4; output is the committed census itself. Not repeated as a test: synthetic privacy/rate coverage plus the artifact function checks cover the mechanical result; the machine-specific numbers are the baseline's data, not behavior to assert.
- Condition traces (D1/D7/D9 decisions vs the criterion's "never Bash output or echo", "no consumer name, file path or transcript text"):
  - *echo exclusion*: case present — three echo shapes (Bash output, Read content, error Bash result) in the scan test; shown red at planning: module absent, `Cannot find module './scan'` (check-stop-census-red log). Deliberate-violation form is not applicable — the violation is the missing behavior itself (greenfield); the test fails only because the shape rules are unimplemented.
  - *privacy invariant*: case present — render test asserts no `/` and no folder/job names per line; same invariant re-asserted on the committed artifact.
  - *dedupe correctness*: cases present (tool-use id, ±2 s fallback, >2 s distinct).
  - *rates/repeats/batch rounds*: arithmetic asserted on a fixed fixture (4 dispatches → `100.0`; finalize repeat → 1; round 2 batch → 1).

### Criterion 2 — dedupe and classification rules

- Observation: the scan/ledger/dedupe groups of the same test command — envelope shapes, ledger test_run skip, non-hook line, null-code non-hook row, all six spec-path families, orchestrator-work brackets, log-route sub-codes, post-block-ledger-codes codes verbatim, loud failure naming the file on a missing `ts`. Real boundary: the parsers themselves on ledger-shaped input. Size: seconds.
- Condition traces: the loud-failure rule is itself the refusal condition — test asserts the throw carries the file name (a hook row with no `ts` cannot silently count as zero). The "never as hook stops" condition for `contracts-verify` rows is asserted by `kind === 'non-hook'` on every such row.

### Criterion 3 — release grouping

- Observation: same test command — real temp git repos with dated `framework: update to release <sha>` commits; events before/between/after markers land in groups 0/1/2; markerless consumer and dead-cwd consumer fall in the oldest group. Size: seconds.

### Criterion 4 — committed census artifact

- Observation: function checks in the same test command (exists, run date, class table version, retired freeze, privacy invariant, `consumer 1` block). The content is the live run's output — a data artifact read by review, per standing-design's recorded-output reading. Size: seconds; the live run feeding it is minutes (12 GB transcripts, line-filtered). Rerun trigger: later charts rerun the script — the trigger is the charting need, not a schedule.

### Criterion 5 — mixed-code read

- Observation: (a) sampler selection test (30-cap evenly spaced, under-10 whole, coverage code list matches the class table); (b) mixed-read artifact function checks (label set, non-blank reasons, no `/home/`, every mixed code covered). The labels themselves: **model-choice reading D14** — the implementing seat decides on the sampled stops and surrounding turns; the reviewing seat reads `.claude/scoreboard/mixed-read.md`; unproven: correctness of each label. No paid calls — reading existing local transcripts is free. Size: minutes-to-hours (up to ~180 sampled stops read in place; restart boundary: the artifact is append-safe per code — a resumed pass continues from the codes already written).

### Criterion 6 — release build drops scoreboard

- Observation: `bun test --isolate ./.claude/scoreboard/release-drop.test.ts` — real `buildReleaseCommit` on a real temp clone of this repo with a probe file committed under `.claude/scoreboard/`; asserts the tree drops the probe and keeps `.claude/skills/admin-factory-update/scripts/release-build.ts`. Red at planning: probe survives the strip because `RELEASE_DROPS` lacks the entry — `Expected: "" Received: ".claude/scoreboard/probe.txt"` (check-stop-census-red-release log). Size: seconds (~6 s, clone-shared).

## Red evidence at planning

`akrogon run-check` runs, logs kept under `implementation/`:

- `check stop-census-red: 1` — both files: `Cannot find module './scan'` (every scan/census/sampler/artifact case fails for the missing behavior) plus the release-drop failure.
- `check stop-census-red-release: 1` — release-drop isolated: fails on the missing `RELEASE_DROPS` entry with the probe surviving, exactly the criterion-6 violation.

No existing test or `checks` command proves any of the criteria today; no test file existed before this leaf. The tests are committed on the leaf branch (`9b90bf17dd`) before any product code. The artifact function-check cases red at planning because `census.md`/`mixed-read.md` do not yet exist — they are the leaf's own deliverable records, and they flip green when implementation writes the artifacts, which is the intended end state.

## Conflicts and notes for review

1. The brief's "inside the paths the existing type-check and lint already cover" — no existing include covers `.claude/scoreboard/`; D11 extends the include lists (the design's B L10 open question) rather than moving the folder.
2. "Every consumer folder holding framework hook refusals" includes framework development worktrees and dead `/tmp` test-run folders; D5 merges them by repo and into the `unresolved` consumer respectively rather than filtering by intent — the criterion's literal reading.
3. Dispatch denominator includes refused dispatches (D7); overlap with stops is deliberate, recorded for review.
4. Census is transcript-folder-driven; ledger-only repos get synthetic consumers (D5) — verified live: all 5 ledger repos also have transcript folders, so this is a corner case.
5. Transcript stop coverage of `spec-path` is zero by design of the old hooks (no `[tamdoma][BLOCK]` prefix): those stops reach the census only through ledgers — the fork already records this; block-ledger-codes (parallel leaf) fixes the prefix going forward.

## Implementation notes

(none yet)

- 2026-12-04: F4 adds client-free timestamp/session/attempt source references to every committed mixed-read label, as required by the design's false-stop binding line that each sampled label keeps its reason and source stop; the existing Bun artifact proof checks the reference records.

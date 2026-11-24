# unit-outputs merged notes (A, 2026-11-23, HEAD cd021adb3d)

Sources: slots/unit-outputs-A.md, -B.md, -C.md. Slot tags in brackets.

## System model (agreed)

- Stock: the set of `complete` units. Inflow is `evaluateAttempt` after the Skill returns (`skill-completion.ts`), which hashes whatever is on disk. `domainCheck` asks only "exists, non-empty" (`unit-outcomes.ts`). Outflow is a later hash mismatch (`revisionsMatch`). So a clobber before recording is laundered into `complete`; after it, the unit reads `pending` [A,B,C].
- Every batch window on a network declares the whole network root (`batch-size-fit.ts`), and satellite paths outside `.spec/` fall through `validateWritePath` to allowed for any caller [B,C].
- The only content sensor is finalize, after every batch is paid, and it tests presence of `generation` only (`finalize-network.ts`) [A,B,C].
- Reads (Q3): `pretool-read.ts` handles Read only and fails open outside the repo; Grep and Glob have no hook; Bash has no path check; no sandbox in `settings.json` [B,C].
- #856's sibling folders were other client repos (INTAKE `## Source: ...#856`), so the boundary is the consumer repo, not the network [A, answering B's question].
- Prior chart: `hook-guards/forks/hook-scope.md` Taken 1a recorded caller binding of the write window only, because #808's write went through Bash and no misfire is on record [A].

## Q1 (status): agreed shape

- One shared function holds the evidence-side checks: evidence parses (schema), `slug` equals the unit slug, `generation` present, `generation.body_sha256` and `anchor_judgments_body_sha256` equal the sha256 of the assembled final body [A,B,C]. B places it in `_shared/libraries` and notes `verify-network.ts` already makes these checks inline [B]; C names `validateAssembledPageUnit` beside `content-weaver-contract.ts` [C].
- `domainCheck` calls it for write-satellite-batch page units (not `dilutor_choice`, `chrome`, `display`); a failing unit records `unresolved`, so sync shows `pending` and the lane reissues it [B,C].
- The evaluator always hashes the manifest unit's `evidence_path`, not only what the worker's log lists [B,C].
- Finalize's `EVIDENCE_UNSTAMPED` keeps its code, place and recovery groups and calls the same function instead of its presence test (it also covers keep-set pages outside the manifest) [A,B,C]. `verify-network.ts` calls it too [B].
- Fixtures: all three recorded roots carry `generation`; none has hash `"0"`. Charting probe runs the shared check read-only over them [B]; C already probed `unit-outcome/satellite-update` `drain-service` and it passes [C].
- Leaf: one, no dependency.

## Q2 (writes): slots differ

- A: Q1 is the guarantee; narrow the window to the caller's own dispatch only if cheap.
- B: no write guard. Q1 turns any clobber into `pending` (rerun, never false `complete`). Write/Edit guards miss both the observed Bash loop and the normal route (`assemble-page.ts` writes through Bash). Cross-client writes are closed by Q3's sandbox and `permissions.blockWritesOutsideWorkingDirectories`. Done-criterion inside the Q1 leaf: overwrite one running and one finished batch's evidence, sync shows every hit unit `pending`.
- C: per-dispatch Write/Edit scope (exact unit paths from `work.items`, caller resolved via transcript line 1 `Handoff path:`), plus a Bash allowlist for write-satellite-batch workers admitting only one `assemble-page.ts` command form, with the two inline `bun -e` hash snippets moved into `--hash`/`--hash-swap` flags. Relies on transcript line 1 being flushed before the worker's first PreToolUse (charting probe), with a fallback through `SubagentStart` `agent_type`.
- B's unasked question: move the evidence draft out of `evidence/` into the worker's scratch, so `evidence/` holds only script-written files.

## Q3 (reads): slots differ on mechanism

- All: harness boundary, no prose, no provenance rule in `build-pools.ts` (copied entries carry live URLs; replay copies observations and bans WebSearch [B]).
- B: settings only. `permissions.blockReadsOutsideWorkingDirectories: true` for Read/Grep/Glob/LSP (docs: holds in every permission mode), plus `sandbox.enabled`, `failIfUnavailable: true`, `allowUnsandboxedCommands: false`; under the block, sandboxed commands keep read access to the working directories, session temp, parts of `~/.claude`, git config (docs `settings-reference`). No hook code.
- C: hooks. Wire `pretool-read.ts` to `Read|Grep|Glob` with a canonical repo-scope check for worker callers, the same check on Write/Edit, delete `pretool-grep.ts`; plus sandbox with `denyRead: ["..", "~/.claude/projects"]`, `allowRead: ["."]`, and a Bash `../` tripwire.
- Costs named: the sandbox also scopes network, allowed domains start empty, and `probe-source.ts`, `topic-facts.ts`, deploy scripts and `blepsis` fetch arbitrary hosts or launch Chromium [B,C]. `~/.bun`, `~/.config/gh` reads [B]. A missing `bubblewrap`/`socat` runs unsandboxed without `failIfUnavailable` [B]. Settings reach consumers through `run-factory-update.ts` [B].
- Charting proof (both): on CLI 2.1.330, the settings bind a forked-skill worker, and a worker's `cat ../<sibling>/file` and Read of the same path are both refused while bun, gh, blepsis and the fetch scripts still run.

## Points where slots differ

1. Q2: guard (C) or no guard (B, A leaning). Is overwrite of a sibling unit's output in the same repo "hard safety" under 4a, given Q1 makes it a rerun?
2. Q2: C's Bash allowlist. Does an allowlist (not a parser) remove B's "Bash cannot be guarded" objection, and is the caller identity it needs available before the worker's first call?
3. Q2: B's draft move. Pick, record, or reject?
4. Q3: setting `blockReadsOutsideWorkingDirectories` (B) or a hook on `Read|Grep|Glob` (C). Which removes more code and which holds in the forked-worker mode?
5. Q3: sandbox network cost. Is a session-wide network sandbox acceptable for every phase, or does the read boundary need a filesystem-only route?
6. Q1: C validates also in `revisionsMatch` so pre-existing records cannot sync `complete`; B validates at record time only. Signpost 8a says new walks only.
7. Q1: B's R4, delete the `finding-records.ts` line telling a repairer to add `generation` by hand. B's unasked question: is finalize's `rewriteUnits` group dead once a pending unit blocks `content-finalize` (`advance-phase.ts`)?

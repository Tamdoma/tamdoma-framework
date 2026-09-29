# Brief-1: replay consumer lib + fetch trap

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/live-replay`. Brief path: `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-network-simplify/satellite-route/live-replay/implementation/brief-1.md`.

## 1. Goal

Implement plan D1/D2 (C1): `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` with the exact design interface, plus the fetch-trap preload it loads. One lasting `bun:test` file proves it.

## 2. Numbered acceptance criteria

- AC1: `createReplayConsumer` on a dirty tree throws a stable `dirty-worktree` error naming the top status lines (run script maps it to exit 2). Test first: red (module missing), then green.
- AC2: on a clean tree the consumer holds HEAD's bytes: consumer `package.json`/`bun.lock` sha256 equal the HEAD blobs; `tracked_bytes` records both; install ran as `bun install --frozen-lockfile` (prove the exact argv via a `PATH` shim for `bun` that logs argv, `chmod 0755`, real `git`). No network install in tests.
- AC3: returned `env` has no `ANTHROPIC_API_KEY` even when the parent process has one; `BUN_OPTIONS` carries `--preload <trap abs path>` and that file exists in the consumer; launcher-affecting vars (`CLAUDE_PROJECT_DIR`, `TAMDOMA_TEST_SPEC_ROOT`, `CLAUDE_CODE_EFFORT_LEVEL`) are absent.
- AC4: trap verified live: with the consumer `env` applied, `bun -e "await fetch('https://api.anthropic.com/v1/x')"` throws and appends `{url, at}` to the trap log; `fetch('http://127.0.0.1:9/')` (refused, no external network) appends nothing.
- AC5: `seedFixtureNetwork` writes config + inputs into the consumer and returns `{network_id, config_path}`; `readTrapHits` parses the log. Test with a scratch config.
- AC6: `bun test` on the new test file passes; changed-test command (section 7) passes.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/live-replay/.claude/workflow/scripts/run-batch-lane-trace.ts` lines 330-400 (`runGit`, `assertCleanTree`, `rewriteInjectors`, `buildConsumer`) — the pattern to copy.
- `ponytail.md` in this skill folder (`/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).
- `bun --help` + a live preload experiment before writing the trap (section 6 step 1).
- Open the reference index only for a gap in this list.

## 4. Change list and needed interfaces

New files (nothing else):

1. `.claude/workflow/scripts/lib/satellite-replay-consumer.ts`:

```ts
export interface ReplayConsumer {
  root: string;
  revision: string;
  env: Record<string, string>;
  trap_log_path: string;
}
export async function createReplayConsumer(evidenceDir: string): Promise<ReplayConsumer>;
export async function seedFixtureNetwork(consumer: ReplayConsumer, config: SatelliteNetworkConfig): Promise<{ network_id: string; config_path: string }>;
export async function readTrapHits(consumer: ReplayConsumer): Promise<{ url: string; at: string }[]>;
```

`SatelliteNetworkConfig` is imported from the live satellite-ledger module (verify path; do not redefine). Materialize via `git archive HEAD | tar -x -C <evidence>/consumer`, then `git init -q` in the consumer, copy `.claude` injector rewrite from the precedent, copy the trap file in, run `bun install --frozen-lockfile` with cwd=consumer. `seedFixtureNetwork` default config source: `.claude/workspaces/seo/satellite-network/test/fixture-network/control/satellite-network-config.json` (`network_id` `fixture-network-2026-q1`); it writes the config and fixture inputs under the consumer and never touches the framework's recorded-output dir. You may add an optional second/test param object (e.g. `{root?: string}`) without changing the required params. Handoff note for the run script: it must apply `consumer.env` onto `process.env` (delete named keys, set the rest) before any `launchSkillSession`.

2. `.claude/workflow/scripts/lib/satellite-replay-fetch-trap.ts`: preload module. Wraps `globalThis.fetch`; reads the log path from env `SATELLITE_REPLAY_TRAP_LOG` (binding name; set in `consumer.env`); on hostname `api.anthropic.com` appends one JSON line `{url, at}` then throws; otherwise forwards untouched.

3. `.claude/hooks/tests/satellite-replay-consumer.test.ts`: `bun:test` file proving AC1-AC6 with scratch repos under `os.tmpdir()/mkdtemp` (never the worktree). Precedent location for workflow-script tests.

## 5. Do-not, reasons and exceptions

- Do not run the live replay or any `claude -p` session (N1: subscription spend belongs to B's final run only). No exception.
- Do not dirty the worktree (B must commit a clean, reviewable diff; `akrogon phase` refuses anything else). Exception: the three new files only.
- Do not change the design's required signatures (brief-2 consumes them verbatim). Exception: a revised brief from B.
- Do not invent a fallback if `BUN_OPTIONS` preload is unsupported: verify live first (section 6 step 1); on failure stop and return a mismatch with the experiment evidence. Exception: a revised brief from B authorizing the fallback.
- Do not hit the network in tests (hermetic, fast). Exception: none; `127.0.0.1:9` refusal is the non-matching fetch.
- Restated: dirty-tree refusal stays a thrown stable error; signatures stay verbatim; unsupported `BUN_OPTIONS` is a mismatch with evidence, not a workaround; tests stay hermetic in tmp. Only a revised brief from B authorizes a change.

## 6. Ordered steps

1. `BUN_OPTIONS` experiment: write a scratch preload that logs a marker; run `BUN_OPTIONS='--preload <file>' bun -e '...'`; confirm the marker. AC4 precondition; on failure return mismatch.
2. Write the test file first (AC1-AC6), run it red: `bun test ./.claude/hooks/tests/satellite-replay-consumer.test.ts`.
3. Write the trap file (AC4), rerun green for AC4.
4. Write the consumer lib (AC1-AC3, AC5), full file green.
5. Run the section-7 command. Paste all results in the report.

Advisory size: 3 files, under 16 turns (each file costs a read, an edit and a test run). Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Run from the worktree:

```bash
AKROGON_BASE=d72d70c2fe50b9c3add18a46d9d0731a4b35a96f
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Plus the targeted `bun test` invocation from step 2 for red/green evidence. B runs the full suite separately.

## 8. Done-when, evidence and report

Done when AC1-AC6 hold with pasted red then green `bun test` output and a passing section-7 run. No end-to-end artifact is owed by this brief. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

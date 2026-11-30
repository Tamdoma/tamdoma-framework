# Cleared: timed-out c1-r2-cursor-proof run-check (2026-11-29)

The command `akrogon run-check --name 'c1-r2-cursor-proof' -- bun test --isolate --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts` (2026-11-29 ~09:13, harness log `.pi-command-logs/command-cedc2326-3f7d-4687-8367-5c9322f34970.log`, which held only the preceding install output) hit the 300s tool timeout without printing any output, no `run <id>` line and no `check c1-r2-cursor-proof:` line.

Recovery findings:

- No capture pair exists in this leaf's implementation folder for that invocation (`ls implementation/ | grep capture` empty for it), so there is no abandoned capture to read.
- The leaf declares `grants: []` and `env_names: []`; the run is a purely local Bun test process driving a stubbed fetch, creating no cloud or live resource, so the grant discovery and authenticated absence read have nothing to act on.
- Cleanup: process discovery after the kill found no process matching `c1-r2-cursor` or a `bun test` invocation of this leaf's worktree; `/tmp/akr-run` holds no directory for the killed invocation. Nothing alive, nothing left behind, nothing to clean.
- Most plausible cause: the tool timeout cut a wait on a repo land hold (other leaves' runs were active on the host at the same minute, and `akrogon verify` minutes earlier had itself waited on `framework/excerpt-allowlist-names land`); the hold line never reached the harness log before the kill. Treated as an interrupted wait, not a red.

# Review A: resolver-synopsis

Base `f00123a1a3dafd9af4c131e78b65db7a0b23cadf`, reviewed head `ff3728a9f97b3a34486d079746ddc73a0c07dd47`. One commit, 4 files, +4/−18.

## Evidence read

- `plan.md` (D1–D5, one unit), `design.md` locked decisions, `brief.md` criteria, `implementation/report.md` and kept logs: `check-c1-stale-json-flags` (exit 1, no `<json>` operand), `check-c1-synopsis-homes` (only `handoff-drafting.md`), `check-c1-overlay-run` (exit 0, `target_url` from overlay file), `check-c2-resolver-test` (125 pass on head), `check-cheap`/`check-setup` from `akrogon verify` (green receipt on head).
- Live surface: `grep -rn -- "--overlay <\|--existing-handoff <\|--delta-scope <\|--state <" .claude/workflow/orchestrator/` → only `handoff-drafting.md:11` (all `<json-file>`) and `parallel.md:108` (`<that file>` worked example, retained by criterion 1). `grep "Resolver Command"` → heading in `handoff-drafting.md`, pointer lines in `input-resolution.md:51`, `invoke-contract.md:38`. `delegation.md:42` mentions the script path with no flag synopsis — fine.

## Criteria

- C1: synopsis names `<json-file>` for all four file flags, matching resolver `readJsonFile` reads at `handoff-resolver.ts:1284–1287` and usage `:1244`. Real run on head carried `{"inputs":{"target_url":...}}` into `draft_handoff.inputs` (RESOLVED, `user_overlay`). Single full flag synopsis confirmed; `parallel.md` example untouched.
- C2: renamed test keeps all three spawn assertions (non-zero exit, empty stdout, `--project` in stderr usage); `bun test --isolate` green on head.

## Findings

- Doc-literal loop removal cites the brief/design outcome directly (no duplicated synopsis, behaviour check stays) — sanctioned by locked design; kept assertions unchanged.
- Pointer wording "synopsized in [handoff-drafting.md](./handoff-drafting.md) `## Resolver Command`" is slightly awkward vs sibling link style (`See [handoff-drafting.md]... for the resolver report contract`) — cosmetic, no consequence today. No Nit worth recording.
- No AREA.md in diff; documented behavior unchanged elsewhere. Grants empty; count audit clean (no paid ops; run-check logs match report).

## Verdict

ready

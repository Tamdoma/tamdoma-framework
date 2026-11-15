# Review A: selection-writer-message

Base: `cafcde718c` (origin/main). Reviewed head: `8fcfb0dfc`. Diff: 3 files, +14/-2.

## Evidence

- `git diff origin/main...HEAD` inspected whole: one const change in `pretool-bash-lease.ts`, two test-file additions.
- `check criterion-proof: 0` on `8fcfb0dfc` — 22/22 pass in `selection-fields.test.ts` + `block-ledger.test.ts` (`implementation/check-criterion-proof-1794602262408-3342004.log`).
- `akrogon verify` green on `8fcfb0dfc` (`checks.cheap` = `bun run framework:verify:cheap`).
- Report `implementation/report.md` consistent with branch and logs.

## Criterion check

1. Refused Bash + `agent_id` + `select-mockup.ts` keeps code `selection-writer`, the `[tamdoma][BLOCK][selection-writer]` prefix, exit path and ledger row; message names Read and Grep and names no copy/rename/move/run path. Confirmed: only the `message` literal changed; `rule`, `code`, `attempt`, `diagnostic` shape, regex, `agentId` condition and `exitAllow()` tail are byte-identical. New message text is exactly plan D1, names Read and Grep only — no "keep its name out of Bash", no "ask the main session" (locked wording honored).
2. No-`agent_id` pass and helper call not naming the script pass — both cases green.

## Consumers

- `exitBlock` writes `diagnostic` to `.git/tamdoma-blocks.jsonl` and prints `message` to stderr; unchanged.
- `satellite-trial-ledger` copies `diagnostic` verbatim, never matches its text (design, spot-confirmed in test fixtures).
- `refusal-no-break.test.ts` matches other codes only.
- Fixture transcripts under `.claude/hooks/tests/fixtures/mockup-{bundle,video}/recordings/mockups-finalize/transcript.jsonl` carry the old refusal text. `driver-failure-mode.test.ts` asserts `claude exited 1` on stub failure and never parses the refusal; `media-intake-spine.test.ts` parses `session.json`/`transcript.jsonl` for session structure only. No consequence today — recordings document what a past real run saw; no Nit.

## Docs / AREA.md

No `AREA.md` in the diff; no doc names the message text (grep). No documented behavior changed beyond the criterion itself; `apply-change.md` Post-Edit Obligations already say the writer is fork-refused — still accurate.

## Findings

None. Fix bar: no wrong behavior, no broken contract, no missing criterion test, no report gap.

## Verdict

ready

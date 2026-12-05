# Brief 4 — stop-census check.fix W1: repair scan.ts/census.ts for F1, F2, F5

## 1. Goal

Repair three proven product defects in `.claude/scoreboard/` so the three reproduction tests A already committed turn green. Plan D4/D7/D10 hold unchanged; the reproductions are the contract.

## 2. Numbered acceptance criteria

1. `a transcript stop in a dead cwd dedupes against a resolved repo ledger row by tool-use id` passes — cross-pool dedupe, F1.
2. `counts the final usage snapshot once per message when snapshots grow inside one message id` passes — usage accounting, F2.
3. `prints per consumer and group with rates, holds no slash or consumer name` passes — repeat normalization, F5.
4. Every other case in `stop-census.test.ts` still passes (including the older dedupe, usage and sampling cases — their semantics must survive: identical-snapshot dedupe still counts once; two same-code ledger rows 5 s apart both count; batch rounds above 1 still count separately).
5. `bun run hooks:typecheck` and `bun run lint` exit 0.

## 3. Read-first list

- `.claude/scoreboard/census.ts` (the collector — your main file)
- `.claude/scoreboard/scan.ts` (the reader — usage accounting)
- `.claude/scoreboard/stop-census.test.ts` (the three reproduction tests and every test whose behavior you must not break)
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-scoreboard/stop-census/plan.md` decisions D4, D7 (the locked semantics)
- This skill folder's `ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

**F1 — cross-pool dedupe.** Today each consumer pool dedupes transcript stops only against its own ledger rows. D4 makes dedupe identity-based: tool-use ids are global. Repair: collect deduped ledger stop rows across ALL ledger roots first (ledger-internal dedupe by equal non-null `attempt` as today, but globally, once), then suppress each pool's transcript stops against that global set (attempt equality, or attempt-null fallback by session + code + |Δts| ≤ 2 s). Attribution of ledger rows to consumers stays as today. Do not change the scan cache shape beyond what the repair needs.

**F2 — final usage snapshot per message.** Today `scan.ts` counts only the first usage snapshot per `message.id`. Real Claude rows carry growing cumulative snapshots inside one message (real evidence: `msg_011Cfmd43Mwi4CBdFQx24hwb` snapshots 10, 10, 299). Repair: track the latest usage snapshot per message id in one pass and sum per-message finals at end of scan, for `output_tokens`, `cache_read_input_tokens`, `cache_creation_input_tokens` alike. Identical-snapshot replays must still count once (the existing test's `output` 14, `cacheRead` 400, `cacheCreation` 200 across two deduped messages must survive — reason out why before editing).

**F5 — round normalization.** Today `normalizedOf` anchors `-r\d+(-b\d+)?$` on the whole basename, so real handoffs ending `.json` never normalize. Repair: strip a trailing `.json` before applying the round-segment strip (exactly that — handoffs are `.json` files per `.claude/skills/meta-*/scripts/batch-lane.ts`). Rounds above 1 keep counting separately under `batch rounds above 1` (the regex `-r(\d+)-b` is already extension-agnostic — verify, don't duplicate).

Paths this unit owns: `.claude/scoreboard/census.ts`, `.claude/scoreboard/scan.ts`. You edit nothing else. Creation commit: c2e73f20a2ee2ba8d674648de7a153ae1608df45

## 5. Do-not, reasons and exceptions

- Do not edit any test file — tests are locked; a red or wrong planned test returns as a mismatch with evidence. Exception: none.
- Do not touch `sample-mixed.ts`, `class-table.ts`, `mixed-read.md`, `census.md` — census refresh is A's job after your return. Exception: none.
- Do not weaken criteria or broaden what the reproduction tests accept. Exception: none.
- Do not run `git stash` — every worktree shares one stash. To set work aside: commit it as WIP and before returning `git reset --soft <creation commit>` into the unit's one returned commit. Exception: none.
- Run commands unattended: no human waits, no poll or sleep loops, slow commands run once in the foreground with the timeout above their expected time; a harness denial is re-expressed inside the same grant, never routed around; a value you need that is undeclared is a mismatch. Exception: none.

## 6. Ordered steps

1. Read the three reproduction tests and the locked semantics in plan D4/D7/D10.
2. Repair `scan.ts` for F2; run the targeted test command until the F2 case and the older usage case both pass.
3. Repair `census.ts` for F1 and F5; run the targeted test command until all cases pass.
4. Run typecheck and lint.
5. Commit everything as ONE commit on top of the creation commit with message `fix(stop-census): cross-pool dedupe, final usage snapshots, round normalization` — or three sequential commits squashed into one via the reset rule if you prefer to work stepwise.

Advisory size: 2 files, under 30 turns.

## 7. Commands

- `akrogon run-check --name fix-w1-tests -- bun test --isolate ./.claude/scoreboard/stop-census.test.ts`
- `akrogon run-check --name fix-w1-typecheck -- bun run hooks:typecheck`
- `akrogon run-check --name fix-w1-lint -- bun run lint`
Never `akrogon verify`, never the release/factory suites.

## 8. Done-when, evidence and report

All criteria green with cited `check <label>: <exit> <path>` lines. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

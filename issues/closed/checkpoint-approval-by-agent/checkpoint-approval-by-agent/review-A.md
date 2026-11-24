# Review A: checkpoint-approval-by-agent

- Base: `2b53b7fb3c8c9162cf44c2b0ccaf176962d2db42` (AKROGON_BASE after the in-flight refresh)
- Reviewed head: `2eb7433c5c0e07dafc812a2245b0af5a6533c76d`
- Scope: whole initial diff `2b53b7fb3c..HEAD`, blind (B's review unread)

## Judgment walk

- **D1/D2 stamp**: `stampCheckpointPrompt` runs non-exiting after `handleTaskNotification`, stamps only on `<task-notification`-free prompts when the gate re-checks `awaiting_user` inside `mutateHookStateStrict`. Task-notification exclusion holds both by the early return in `handleTaskNotification` and the explicit tag check. `text` is the verbatim prompt (plan D1), not truncated.
- **D3–D6 resolver**: `approve` requires `phase`; phase-mismatch and `approval_skill` refusals sit in `resolveGateTransition` reading state only; `prompt_stamp` is copied into the outcome inside the resolving mutation; `origin` = `opts.owner ?? 'user-command'`; `actionMap` gone, `review`/`changes`/`reviewing`/`changes_requested` unreachable. `grep -rnE "\breviewing\b|\bchanges_requested\b"` over owned surfaces: clean (only unrelated prose and `latest_review.verdict`, a different field).
- **D5**: `deliverableRefusal`/`formatDeliverableRefusal` moved verbatim to `hook-state-checkpoint.ts`, run in `approveCheckpoint`/`skipCheckpoint` before the transition and outside the lock; `deliverable-verification`/`walk-receipt`/`shared-promotion` lazy-required (cycle avoided). `readResidueFreshness` static import is safe: `residue-triage` does not import `hook-state-checkpoint`. `handleCheckpointOverride` copies dropped.
- **D7**: script enforces `--phase <phase>` strictly (exit 2), runs the five prechecks in plan order, delegates to `resolveCheckpointGate`, prints approval + grouped held lines via `renderHeldPrint(readLiveHeldFiles().entries)`.
- **D8**: lease regex `(select-mockup|approve-checkpoint)\.ts` + `agent_id`, refusal names the script.
- **D9**: approve satellite resolves before ledger/state writes and throws on non-`resolved`; reject passes `phase`+`owner` on approve branch, `owner` on both stop branches, halts `SATELLITE_RESOLVE_REFUSED` on non-`resolved` before `writeHaltReasons`.
- **D11**: replay drivers send the prompt (now a stamp) then run the script; the race case now runs two script calls and asserts the second is refused — advance-once proven at the real boundary, weaker than concurrent hooks by necessity (the hook no longer resolves).
- **D12**: fixtures are transcript-derived; substitution recorded in plan notes.
- **C7 prose**: read all five owned prose files plus `checkpoint-gate.ts` and the `hook-state*` comments. No fixed-word/menu/deleted-status residue (`grep` over `.claude/` excluding fixtures: zero A/B/C/D or letter-menu references). New wording is coherent: menus survive as bullets, approval is the orchestrator's judgment + the script call, SKIP/RESUME preserved.
- **Live contract**: all `approve` callers (script + both satellites) pass `phase` and `owner`; no dead `AREA.md` pointers; `checkpoint-approval-by-agent.test.ts` drives the real PROMPT_HOOK spawn, the real script and the real lease hook on temp roots — no mocks of the unit under test.
- **checks**: `verify leaf 2eb7433c5: green` (cheap, log `check-cheap-1795363799969`). Earlier schema-bump red fixed by `2eb7433c5`; combined-4-file `intent-approve` module-load failure proven red at base (`check-c5-base-direct.log`, detached worktree at `2b53b7fb3c`); step-commit timeouts are load flakes, green serially. Known-red judgment agrees with the report's dispositions.
- **Count**: no paid/live operations; every run cited with `check <label>:` lines under `implementation/`.

## Nits

- **N1** — report names `origin: 'checkpoint-approval'`; the code and the asserting test write `'approve-checkpoint'` (`hook-state-checkpoint.ts` `opts?.owner`, test line ~330). Why deferred: the asserting test and code agree; the wrong word lives only in report prose and is contradicted by the cited C2 log. Promotion: any consumer reading `origin` values from the report rather than the record.
- **N2** — report deviation bullet claims `--phase` is accepted "anywhere"; the shipped script exits 2 unless `args[0] === '--phase'` (plan D7's literal shape). Why deferred: code matches plan; only the report sentence is wrong. Promotion: a caller relying on the report's claim.
- **N3** — report opening says stamp text is "first 160 chars"; `stampCheckpointPrompt` stores the verbatim prompt (plan D1). Same report-provenance class as N1.
- **N4** — `resolveCheckpointGate` enforces `phase` on `approve` but not `owner` (plan D3/Interface say approve requires both). A phase-only approve would resolve with `origin: 'user-command'`, mislabeling provenance. Why deferred: every shipped caller passes owner; no reachable source produces the mislabeled record today. Promotion: a new caller added that omits owner, or an audit reading `origin` on such a record.
- **N5** — `checkpoint-gate.ts` block message instructs `approve-checkpoint.ts --phase` unconditionally, including `approval_skill` gates (`network-human-gate`), which the script then refuses naming the owner. One self-correcting refusal round-trip; the refusal text carries the needed direction. Promotion: observed confused retry loops on skill-owned gates.

## Operator actions

None.

## Verdict

`nits` — the diff implements every plan decision and criterion; findings are report-prose misstatements or unreachable-by-construction cases.

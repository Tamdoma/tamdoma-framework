# Brief 7: verify-network script and gate-repairs route

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/content-batch`. Run all commands from the worktree root.

## 1. Goal

Ship `scripts/verify-network.ts <network_id> <gate_handoff_path>` re-checking every finalized page and writing the gate-repairs envelope, plus the one `content-verify` route row (plan D7; AC6 plus verify slices of AC4, AC14, AC15).

## 2. Numbered acceptance criteria

- AC7.1 Full pass writes `repairs.json` with `repairs: []`; any content finding writes one repair entry per page with `group` set to the site id, `kind` the first present in order `paragraphs`, `review`, `links`, and `items` listing every finding of that page.
- AC7.2 A finding with no mapped kind blocks: no envelope file is written and the error names the finding.
- AC7.3 HALT on missing or unreadable required inputs writes no file.
- AC7.4 A page with both banned prose and stale anchor judgments yields exactly one repair entry (kind `paragraphs`, both findings in `items`); after that one repair, finalize plus verify rerun clean.
- AC7.5 Update findings: a page idea still `pending` after finalize is a `paragraphs` finding; an invalid choice file is a `links` finding `dilutor_choice_stale` on the choice unit; a source page still linking `replace_url` after its swap is a `links` finding `dilutor_swap_pending` carrying replace and dilutor URLs.
- AC7.6 The `content-verify` route with kinds `[paragraphs, review, links]` is added to `ROUTE_KINDS`; verify shells to `gate-repairs.ts emit` and never hand-builds the envelope.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Leaf `plan.md` D7, leaf `design.md` "Repair kinds", "One repair entry per page", "Verify findings"
- `.claude/skills/_shared/scripts/gate-repairs.ts` (emit, verdicts, `ROUTE_KINDS`) and `repairs-envelope.ts`
- `scripts/content-weaver-contract.ts` (review checks, `validateAnchorJudgments`, `pageBodySha256`), `scripts/update-units.ts` (`isValidChoiceFile`)
- Pattern to copy: assembly's check set (verify reruns the same checks over finalized pages; reuse the helpers, do not duplicate logic).

## 4. Change list and needed interfaces

- `scripts/verify-network.ts` (new): resolve roots; read `gate_handoff_id` from the gate handoff; run assembly-equivalent checks over every finalized page plus update findings; write one repair brief per repair unit (copy of the prep brief with the `update` block refreshed from `effectiveIdeas` outcomes plus pre-repair source bodies under `update.sources`) to `<site>/04-content/briefs/repairs/<unit>.json`; build the findings doc (`route: content-verify`, `verdict`, `blueprint: satellite-network-v2`, `output_dir`, `units_per_batch: 8`, `gate_handoff_id`, findings with `unit_id`, `kind`, `path`, `items`, `group`, `spec_path` pointing at the repair brief); shell to `gate-repairs.ts emit`. (Repair-brief requirement added 2026-09-27: assembly keys swap-repair mode off applied dilutor outcomes plus sources in its brief.)
- `_shared/scripts/gate-repairs.ts`: add the one route row only.
- `test/verify-network.test.ts` (new, `bun:test`): hermetic tmp fixtures; AC7.1-AC7.5 (AC7.4 drives real finalize plus verify scripts for the rerun).
- Confirm exact helper signatures in the worktree on arrival; on conflict return a mismatch.

## 5. Do-not, reasons and exceptions

- Do not hand-build the repairs envelope; emit owns the fail-closed write rules. Exception: none.
- Do not change any other gate-repairs route or behavior; the row is additive. Exception: none.
- Do not duplicate check logic from assembly; import the same helpers. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. Reasons restated: single envelope writer, additive route table, and shared checks stay intact unless B revises this brief.

## 6. Ordered steps

1. Write `test/verify-network.test.ts` for AC7.1-AC7.5; run red.
2. Add the route row; write `verify-network.ts` in order: checks, findings mapping, emit call; run green per group.
3. Run existing skill tests plus the section 7 command.

Advisory size: about 3 files and under 16 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

```bash
export AKROGON_BASE=a96cd9eaf48495ec5b1bf7285256752d650adfed
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when AC7.1-AC7.6 hold with pasted red/green output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

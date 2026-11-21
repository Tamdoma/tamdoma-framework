# Review A: ledger-fact-order

Base: 34b0efd19f41bb15bc33701e17fcfb9b052d7048
Reviewed head: aab7479d98f0b5cd1ece648f32ae3ea0c1938feb

## Scope

Diff: one line, `.claude/hooks/tests/agent-ledger.test.ts:101`, `factNames` adds `.sort()`. Matches plan D1. Design exclusion held: the agent-ledger code under test is untouched. Test-Change trailer present and accurate: no expectation changed, cites the real tmpfs failure.

## Criterion 1

- Red on base under tmpfs: `check-red-base-ledger-tmpfs-1/2` exit 1 at `:211` (plan.md).
- Green on reviewed head under tmpfs: `check review-a-ledger-tmpfs: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/review-cost-groundwork/ledger-fact-order/implementation/check-review-a-ledger-tmpfs-1795100896535-2601092.log` (17 pass, 0 fail).
- Other `factNames` callers (`:141`, `:145`, `:148-155`, `:206-207`, `:552`, `:568`, `:606`) compare single-entry lists or use `toContain`, so sorting cannot change their result. All pass in the same run.

## Checks

`akrogon verify` on aab7479d9: green (report.md).

## Docs

`.claude/hooks/AREA.md:19,31` describe the agent ledger. No documented behavior changed. No AREA.md in the diff.

## Findings

None.

Verdict: ready

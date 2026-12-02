# Residue Triage

## Scope

**Read this when:** a step ends with problems (worker leftovers, failed checker complaints, unrun checks, hard breaks), after `halt.md`'s producer-defect step has run; it reports only what remains, with its repair rounds.
**Skip this when:** the step is clean.

## Report every problem in plain words

When a step ends with problems, report every problem. One item per problem, each with:

1. what failed
2. where: artifact path, checker id, or residue line
3. downstream effect: what it affects if left as is
4. recommendation: `fix` or `harmless`, with the evidence and uncertainty behind it

Unproven harmlessness means recommending `fix`. Never compress problems away: every observed problem is listed.

A finished rerun of the same gate for the same work (same skill, gate, phase and unit set) retires its earlier findings: they leave the active set and stay readable in triage state and the retired-signals log as history, on pass or fail. A finding that cannot be attributed to a unit set stays live until an unscoped run retires it. The rerun also retires a complaint that has no pending record at all: an orphaned complaint carries no entry window, so a completed current run covering its unit scope retires it whenever the run entered, removing its acceptance.

## The operator decides per problem

Only the operator's per-problem answer creates acceptance: `good enough` accepts one problem, `fix` routes it to the normal repair or rerun path. Batched replies map onto the listed problems; an ambiguous reply leaves the unmatched problems open. Never record acceptance without an operator answer.

Accepted residue is its own terminal outcome, scoped to the named obligations, the artifact revision, and the accepting operator. It never impersonates `Coverage: complete` and never skips unrelated gates. An accepted checker complaint is recorded as operator-accepted, never as passed. Skipped required checks run against the accepted revision before close. Acceptance is never recorded as retirement.

An accepted problem keeps admitting after the walk advances. Residue of a named phase outside the current slot is history: it blocks nothing, an accepted item keeps admitting whatever changed since, and a completed walk leaves every walk phase's residue quiet. Items attributed to `direct-mode`, `unknown` or a name the walk does not hold stay open under today's rules, including their rerun admission. With a known current entry time, a missing or different acceptance stamp voids the acceptance only for problems in the current phase or cohort slot, so re-entering that slot voids earlier acceptances. If the current slot cannot be derived, the entry-time check applies to every problem.

Editing the input manifest a complaint was recorded against never voids its acceptance — the manifest is not a currency binding. What still voids an acceptance is drift in the artifact bytes or in the attempt, evaluator or build binding. Re-answering `good enough` on an acceptance voided only by re-entering the phase records again and reads accepted. An answer that cannot take effect is refused instead of recorded: a `good enough` on a complaint whose artifact or attempt, evaluator or build binding no longer matches is listed under `refused` with the first failing check named, writes no acceptance, leaves the complaint's pending gate entry in place, and never overwrites an earlier acceptance.

## Hard breaks are reported, never offered

Failed context delivery, execution failure, and effort veto are hard breaks. Report them with the same fields, but never offer them as acceptable. An acceptance attempt for a hard break is refused. A refused dispatch leaves its block-ledger line only.

## Recording answers

Answers are recorded with the real acceptance script, which writes the acceptance and prints `recheck_command` for it:

```sh
bun .claude/workflow/scripts/record-residue-acceptance.ts --report <triage-report.json> --answers <operator-answers.txt> [--operator <id>]
```

Running that printed `recheck-completion.ts` command is the close: it runs the skipped required checks against the accepted revision, shared promotion and the step commit. A bare `advance-phase.ts --from` runs no route-bound verification gates and no shared promotion.

Use `--print-report` to dump the current triage report as JSON. The answers file carries one `problem_id: good enough|fix` per line.

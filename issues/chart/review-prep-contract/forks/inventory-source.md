# Inventory source

## Question

Q1. Who writes review-prep's log inventory so it holds literal paths?

### Carries

- Fork [parked-digest-recovery](parked-digest-recovery.md): no new recovery route, so the producer fix must make the rerun pass.
- Map lines (A,B): `prepare-rendered-review.ts` prints its concrete produced paths, the refusal at `deliverable-verification.ts:238` names the literal-path rule, the `log-facts` and `execution-log.md` contracts say entries are literal.

## Findings

- better-than-training · `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts:864-886`, read 2026-10-22 · the sibling route's script writes its handoff's `outputs.log_path` as a log-facts log itself, and its route doc says the worker writes no second log (`subroutines/phases/rendered-review-verify.md:18`, `:48`). (A)
- better-than-training · `prepare-rendered-review.ts:449-457` · the script takes only `<network_id>` and prints `units=<n> handoffs=<n>` plus handoff paths. The worker writes the log by hand and turned "per site" into a `site-*` glob 2 of 2 times (#359). (A)
- better-than-training · `.claude/hooks/infrastructure/deliverable-verification.ts:238-255` · `obligationSatisfied` already refuses a pattern entry because `fs.existsSync` finds no such file. The check works; only the cause is unnamed. (A)
- better-than-training · inventory contract text lives in `.claude/hooks/infrastructure/log-facts.ts:462`, `.claude/skills/_shared/log-facts-contract.md:11` and `.claude/workflow/templates/skill-log-template.md:10`, each "dynamic output paths" with no literal rule. `execution-log.md:41` points at the contract and restates nothing. (A)
- Options:
  - 1a: the script writes the log with literal inventory, like the sibling route. Removes the hand copy for this route.
  - 1b: the script prints the paths and the worker copies them (map line, A,B). Keeps the hand copy that failed.
  - 1c: the hook expands globs. Makes a pattern count as proof of files it never named, and a later partial run passes on one match.
- Hook message naming the glob rule: dropped. The existing existence check already refuses, and the contract text now states the rule once.

## Taken

A's autopilot pick, 2026-10-22: 1a. `prepare-rendered-review.ts` takes the review-prep handoff path, and after `batch-lane.ts create` succeeds it writes the handoff's `outputs.log_path` as a log-facts log (`skill`, `result: DONE`, `coverage: complete`, `inventory` listing each affected site's `08-review/capture/manifest.json`, `08-review/review-manifest.yaml`, `_batch-assignments.yaml` and each created handoff, all literal). The route doc says the worker writes no second log. The inventory contract states entries are literal repo paths, with no patterns.

- Rejected 1b: the worker copy is the step that failed twice.
- Rejected 1c: a glob proves nothing about which files exist.
- Rejected hook message change: the existing check already catches the failure.
- Consultant B has not seen this reshape. It reaches B in the leaf review exchange.
- Leaf review (`slots/leaf-review-B.md`), A's pick under autopilot, 2026-10-22: B1, the handoff path is an optional second argument. Four replay-harness calls (`run-satellite-live-replay.ts`, `run-satellite-update-replay.ts` twice, `run-satellite-cadence-capture.ts`) run review-prep as a bare script phase with no dispatched handoff and stay unchanged. Requiring the argument would pull live-run harnesses into the leaf. Standing dissent (B): own and migrate those callers. B2 (A,B): the log is written on every successful return, including the zero-work resume.

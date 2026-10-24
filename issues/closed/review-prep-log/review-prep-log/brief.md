# Brief: review-prep-log

## What

`.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts` takes the review-prep handoff path as an optional second argument (`<network_id> [<handoff_path>]`). When it is given, every successful run, including a resume with no unit left to dispatch, writes the handoff's `outputs.log_path` as a log-facts log: `skill`, `result: DONE`, `coverage: complete`, and an `inventory` of literal repo paths for every file the run produced or reused, meaning each affected site's `08-review/capture/manifest.json`, `08-review/review-manifest.yaml`, `08-review/_batch-assignments.yaml` and each batch handoff created in this run. (A,B) A run called with only `<network_id>`, as the satellite replay harnesses do, behaves as today and writes no log. (A) The route doc `subroutines/phases/rendered-review-prep.md` shows the new command and says the worker writes no second log, as `rendered-review-verify.md` already does. The inventory contract states that entries are literal repo paths and never patterns.

## Why

Today the worker writes the review-prep log by hand. On 2 of 2 runs it listed the per-site capture manifests as one `site-*` glob. `obligationSatisfied` in `.claude/hooks/infrastructure/deliverable-verification.ts` checks each entry with `fs.existsSync`, finds no file named `site-*`, and refuses with `VERIFICATION_FAILED field: obligation` although every manifest exists. The rerun allowed after that refusal hands the worker the same instructions, so it fails the same way and the phase deadlocks (#359). The inventory contract only says "dynamic output paths", so nothing tells the worker that entries must be literal. The script already knows every path it wrote, so it writes the log itself and no hand copy remains.

## Done-criteria

1. A review-prep run over a network with more than one affected site leaves at the handoff's `outputs.log_path` a log-facts log with `result: DONE`, `coverage: complete` and an inventory listing each affected site's capture manifest, the review manifest, the batch assignments and each created batch handoff as a literal path. `obligationSatisfied` accepts every entry. Shown by the skill's own fixture, which fails on main.
2. A resumed run, where `08-review/request.json`'s fingerprint matches and capture is skipped, writes the same kind of log listing only paths that exist after the run. This includes a resume where every unit is already finished and no batch is created, whose inventory lists the existing request artifacts and no new handoff. (A,B)
3. A run that halts leaves no `result: DONE` log at `outputs.log_path`. A run called with only `<network_id>` writes no log and returns the same output as on main. (A)
4. The inventory contract says entries are literal repo paths with no patterns, in `.claude/hooks/infrastructure/log-facts.ts` and in every copy of that sentence (`.claude/skills/_shared/log-facts-contract.md`, `.claude/workflow/templates/skill-log-template.md`).

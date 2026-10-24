# Brief: handoff-path-lines

## What

`batch-lane.ts` (`create`, `rewrite`, `repair`) prints each emitted handoff's absolute path alone on its stdout line, with no trailing count. Every reader of that stdout under `.claude/` takes the whole line of each `.json` line instead of cutting it at a space. `prepare-rendered-review.ts` then returns and prints each full handoff path when the repo path contains a space.

## Why

Tamdoma/tamdoma-framework#345: from a consumer at `/home/rudi/Work/Erica/Sun Aesthetic Clinic`, `prepare-rendered-review.ts` printed `/home/rudi/Work/Erica/Sun` because it kept the text before the first space of `<path> <count>`. Eight workflow drivers and three fixture capture scripts read the same output the same way. No reader uses the count.

## Done-criteria

1. Run in a scratch consumer whose root path contains a space, `batch-lane.ts create`, `rewrite` and `repair` each print one stdout line ending `.json` per handoff emitted by that invocation, and each such line equals that handoff file's existing absolute path; `repair` still prints its `OPERATOR_DISPOSITION:` lines. Proven by the leaf's own test of the real CLI, red on the base. (B,C)
2. Run in a scratch root whose path contains a space, `prepareRenderedReview` returns, and `prepare-rendered-review.ts` `main` prints after its `units=<n> handoffs=<n>` line, every handoff path emitted by that invocation, each complete and naming an existing file under `08-review/handoffs/`, and none from earlier invocations. Proven by the leaf's own test, red on the base. (B,C)
3. No reader of batch-lane handoff stdout under `.claude/` selects or cuts lines by a space or a trailing count (`split(' ')[0]`, `lastIndexOf(' ')`, `/\.json \d+$/`); each listed reader in the design takes the whole trimmed `.json` line. Proven by the grep recorded in the report over all listed sites, `hooks:typecheck` for the `.claude/workflow/scripts/` readers and `skills:typecheck` for `prepare-rendered-review.ts`; the fixture capture scripts are grep-only, and `batch-lane.ts` is exercised by criterion 1. (C)

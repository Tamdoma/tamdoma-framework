# rendered-review / nav-wrap

Recorded live run of the rendered re-judgment unit-outcome kind (review_only unit). One real
`test-rendered-satellite-batch` worker was dispatched through `meta-batch-slot-1` (claude-opus-5-5
medium) inside the acceptance consumer, together with its batch log and the evaluator dispositions
that run recorded. It was seeded from the committed case at `../case`. That case's reviewed site,
`u7-judge`, wraps its inline bar labels and header CTA between words at 1024 (`header_fit.label_lines`
lists all four) and fits them on one line at 1440. The case expects `fail`.

## Source

- Captured by: `bun .claude/workflow/scripts/run-unit-outcome-proof.ts --kind rendered-review --case .claude/hooks/tests/fixtures/unit-outcome/rendered-review/nav-wrap/case` (label-lines implement, 2026-11-12 UTC, operator grant N1)
- Source revision: `source_revision` in evidence.json (the consumer HEAD at capture)

## Result

The session failed only the home `header` P1 entry at 1024. It emitted one `design` finding naming
the `.site-nav a, .cta` max-width rule and each wrapped label.

## Contents

- `evidence.json`: session metadata, re-derived facts, evaluator dispositions and the slot pin.
- `handoff.json`: the exact handoff the driver dispatched.
- `log.md`: the worker's batch log.
- `seeded-files.json` + `files/`: post-run snapshot of every path the evaluator resolves.
- `agent-*.jsonl`: child transcript copy used for the tier check.

## Replay

`bun test .claude/workflow/scripts/check-unit-outcome-proof.test.ts` replays this snapshot. It
checks the result against `../case/case.yaml` and checks that the 1024 header fail names every
`label_lines` entry in a `design` finding. An intentional rubric edit fails the
recording pin (`rubric_blob` in evidence.json) until the recording is
re-derived and `rubric_blob` updated, or re-recorded live via the capture
command above when the edit changes the judgment.

Merge re-derivation (2026-11-13): after the rebase onto main's photo-carry rubric
text (258bc65a48), `re_derived` binds the combined rubric at 97d9a9ebb5. This
case has no photos.json entries, no carry file, an empty `photos` array and no
`photo` finding, so the photo-carry lines cannot change its judgment. No other
file changed and no model call ran.

Rubric pin (rubric-content-pin): the pin reads `rubric_blob` in
evidence.json — a content id (git blob id) of the rubric bytes — instead of
the commit bindings the notes above record; `source_revision` and
`re_derived` stay provenance. This recording carries the current rubric's
id, c3b6e4e18895dad26b9838b61fb03c225b0f9c43.

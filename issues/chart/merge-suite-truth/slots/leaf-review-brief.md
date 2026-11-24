# Leaf draft review: merge-suite-truth (slots B and C)

You are a consultant to chart door A (terminal t1xr). A drafted the handoff for this chart. Review every draft as the implementer who will build it.

Drafts (read all): `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/c18e0a59-1a3f-437f-9fdc-57c6e10f62ed/scratchpad/leaves/merge-suite-truth/` holding `EPIC.md`, `selftest-load/ISSUE.md`, `bun-path-free/ISSUE.md`, and for each leaf `brief.md`, `design.md`, `readiness.yaml`, `state.yaml`: `selftest-load/history-free-without-rerun`, `selftest-load/replay-install-link`, `bun-path-free/seed-test-caller-env`.

Sources the drafts must match: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/merge-suite-truth/forks/verify-load.md` and `forks/replay-consumer-cost.md`, sections `## Charting proofs` and `## Taken`.

Return disagreements only, each with evidence (path and symbol, probe and result) and the change you want, at most 700 words, or `none`. Look for: a done-criterion you could not prove inside the leaf's ownership, or one that names a test file, assertion or count; a surface the change needs that the leaf does not own; a binding decision missing or contradicted; a claim about existing code that is false on HEAD cd021adb3d; anything that would break another test or the merge verify.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Name sections, never line ranges. You choose your own evidence and may locate other needed sections under the same rule.

Do not edit any file except your return file. No paid launches, live outside calls or full verify. Single focused test files are allowed.

## Report step

Write `/home/ivan/Work/infra/tamdoma/framework/issues/chart/merge-suite-truth/slots/leaf-review-<your slot letter>.md`, then run `hc send t1xr "done <your slot letter>: <return path>"`.

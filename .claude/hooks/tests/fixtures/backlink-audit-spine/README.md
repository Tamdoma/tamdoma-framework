# backlink-audit-spine fixtures

Captured by `scripts/capture-audit.ts` in this directory (leaf
backlink-audit-spine; parameterized by leaf prior-pack-diff). One real
`claude -p` session dispatches `test-audit-backlink-portfolio` on route
`analysis` over a run folder seeded from a `kit/fixtures/pull-slice*` tree
inside a `createReplayConsumer` built from the committed HEAD.

`recordings/analysis-happy/` (default case, pull-slice run
2026-10-13T00-00-00Z) holds `input/` (seeded run tree), `output/` (run-tree
diff after the session), `site-input/`/`site-output/` (seeded and
session-changed files under `seo/<site>/`, relative to the site dir —
the `target-vocabulary.yaml` the analysis extraction step rewrites),
`session.json`, `transcript-child.jsonl`,
`handoff.json`, `meta.json`.

`recordings/analysis-second/` (`--case analysis-second`, pull-slice-second
run 2026-10-14T00-00-00Z) holds the same layout plus `prior-pack/`: before
launching the session the driver materializes the recorded run-1 tree inside
the consumer, promotes it with the real `promote-deliverable.ts`, and
snapshots the produced pack; the run-2 `diff-vs-prior-run.ts` then diffs
against it for real.

`recordings/review-promote/` (captured by `scripts/capture-review.ts`) holds
the review-route recording: `pack/` the promoted nine artifacts,
`review-log.md` the written review log. Its reseeded run folder was
byte-identical to analysis-happy's `input/`+`output/` union
(leaf backlink-spine-trim, sha256-verified 40/40 files), so the redundant
copy is deleted and the spine reconstructs that listing from the union.

Transcripts are stripped to compact tool-event JSONL (leaf
backlink-spine-trim): `agentId`/`sessionId`/`type` per entry, assistant
entries keep `message.model` and `effort`, Bash `tool_use` blocks keep
`input.command`, `uuid`/`timestamp` optionally kept; attachments, thinking,
text bodies, tool results and non-Bash content drop. The capture scripts
still write `captures/` and `return.txt` plus the seeded tech-pack's
`tech-pack/findings.json` on re-capture; nothing reads them, so a
re-capture re-trims them.

Consumer paths are tokenized as
`<consumer>`; the consumer dir and its `~/.claude.json` trust key are removed
at run end. `no-network.ts` is the preload the spine test puts on every
script spawn. Deterministic-owned run files include the disavow builder's
outputs (`raw/toxic-links.csv`, `raw/toxic-links-summary.json`,
`disavow*.txt`), replayed by a real `build-disavow.ts` run after the agent
overlay; re-recorded by leaf disavow-evidence-scope.

Re-capture: commit the tree, then
`bun .claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-audit.ts`
(optionally `--case analysis-second`; run analysis-happy first so the second
case can materialize run-1), then
`bun .claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-review.ts`.
Replay: `bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts`.

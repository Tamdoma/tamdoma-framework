# backlink-audit-spine fixtures

Captured by `scripts/capture-audit.ts` in this directory (leaf
backlink-audit-spine). One real `claude -p` session dispatches
`test-audit-backlink-portfolio` on route `analysis` over a run folder seeded
from `kit/fixtures/pull-slice` inside a `createReplayConsumer` built from the
committed HEAD.

`recordings/analysis-happy/` holds `input/` (seeded run tree), `output/`
(run-tree diff after the session), `session.json`, `transcript-child.jsonl`,
`handoff.json`, `captures/`, `meta.json`. Consumer paths are tokenized as
`<consumer>`; the consumer dir and its `~/.claude.json` trust key are removed
at run end. `no-network.ts` is the preload the spine test puts on every
script spawn.

Re-capture: commit the tree, then
`bun .claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-audit.ts`.
Replay: `bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts`.

# unacceptable recording

One real `claude -p` session: a Sonnet 5.5 forked child ran
`proof-motion-judge` on the never-reachable-item record (`records/unacceptable-record.json`) and wrote `verdict.json`.
Captured by `../../scripts/record.ts` into the lane consumer
`.temp/proof-34b/consumer-motion-judge`; see ../README.md for the full
contract.

- `handoff.json` — prompt record (skill, args, verbatim prompt, expected verdict)
- `session.json` — launcher receipt (argv, session id, dispatch)
- `child-transcript.jsonl` — forked child transcript, verbatim copy
- `verdict.json` — the child's written judgment
- `meta.json` — model, child models, argv, captured_at, leaf_revision, consumer

## Recapture

    bun .claude/hooks/tests/fixtures/motion-probe-judgment/scripts/record.ts

Rewrites both recording dirs atomically.
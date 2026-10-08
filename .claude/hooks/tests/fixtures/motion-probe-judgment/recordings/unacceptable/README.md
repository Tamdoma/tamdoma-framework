# unacceptable judgment recording

Real `claude -p` session judging the committed page `pages/unacceptable.html`
under the shipped rendered-variant-review probe/judge instructions. The
child ran the product probe over the staged page+map, verified artifact
binding, and wrote `verdict.json` (unacceptable).

- `probe-record.json`: the child-generated motion-probe-v1 record.
- `child-transcript.jsonl`: forked skill transcript, verbatim.
- `meta.json`: model, argv, captured_at, leaf_revision, page sha.

Re-record wholesale via `scripts/record.ts`; never hand-patch.

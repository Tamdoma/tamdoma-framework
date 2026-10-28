# Issue: local-verify-parsers

- [schema-gate-default-base](schema-gate-default-base/brief.md): the schema producer gate takes `origin/HEAD` as its base when no `--base` or `AKROGON_BASE` is supplied, so a bare root-checkout cheap verify can pass.
- [spam-list-markdown](spam-list-markdown/brief.md): spam-signal detection lists are read with markdown-it and an empty list is refused, so CRLF kit files classify the same as LF.
- [staged-run-argv](staged-run-argv/brief.md): the staged-run verify-aliases fixtures launch the runner as argv, so a checkout path with a space passes.
- [prose-sentence-split](prose-sentence-split/brief.md): the cross-site copy floor splits Markdown prose with markdown-it and sentence-splitter, so list markers, decimals and bare domains stop becoming repeated sentences.
- [sync-units-node-path](sync-units-node-path/brief.md): `batch-lane.ts sync` binds each root unit's status by YAML node path, so template units with nested members get their status.

# Brief: leaf review (slots B and C), capture-sw-settle

You are a consultant to door A (hc address t1xr) in `/home/ivan/Work/infra/tamdoma/framework`. Write only your return file. Run no load.

Read the draft leaf (scratch, not yet written to the repo): `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/ae921c00-786e-48c2-91f0-fd22576c3994/scratchpad/leaf-capture/capture-sw-settle/brief.md`, `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/ae921c00-786e-48c2-91f0-fd22576c3994/scratchpad/leaf-capture/capture-sw-settle/design.md`, `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/ae921c00-786e-48c2-91f0-fd22576c3994/scratchpad/leaf-capture/capture-sw-settle/readiness.yaml`, and `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/ae921c00-786e-48c2-91f0-fd22576c3994/scratchpad/leaf-capture/ISSUE.md`. Locks: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/capture-sw-settle/forks/` (each file's `## Taken`).

Task: review as the implementer. Report only concrete defects: a done-criterion that cannot pass within the owned surfaces, a binding decision missing or changed from its fork, a criterion naming a test file, assertion or test count, a consumer of changed state not named, or a red-first proof that cannot be red on the base. Give the fact and the fix. Write "no finding" when there is none.

Reading rule: read process text by named section only, locate a section before reading it, batch independent reads with bounded output, read content you already hold at most once; a section you have not read, content that changed, or content lost to compaction stays readable, and the full source is allowed when it is the subject of the work. Name sections, never line ranges.

Return file: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/capture-sw-settle/slots/leaf-review-<b or c>.md`.

Report step: after writing the return file run `hc send t1xr "done <X>: <return path>"`.

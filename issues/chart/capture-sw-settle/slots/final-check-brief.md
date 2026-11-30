# Brief: focused final-shape check (slots B and C), round: capture-sw-settle picks

You are a consultant to door A (hc address t1xr) in `/home/ivan/Work/infra/tamdoma/framework`. Write only your return file. Run no load; short single reads only.

Read the `## Taken` section of these two files. A's picks add mechanisms to the merged options:
- `/home/ivan/Work/infra/tamdoma/framework/issues/chart/capture-sw-settle/forks/registration-signal.md` (1a: the init script wraps `register()`, pending entries hold settle and are named in the bound message, resolved entries refuse; 2a: test coverage guard)
- `/home/ivan/Work/infra/tamdoma/framework/issues/chart/capture-sw-settle/forks/failed-exit.md` (1a: abort flag, loops stop, await `navigate()` after close)

Task: one focused check. For each pick, say only whether the shape as written would break a contract, hide a real failure, or fail its stated red-first proof, with the code fact (file and function) behind it. Write "no finding" when there is none. Do not re-argue picks already answered in the Taken text.

Reading rule: read process text by named section only, locate a section before reading it, batch independent reads with bounded output, read content you already hold at most once; a section you have not read, content that changed, or content lost to compaction stays readable, and the full source is allowed when it is the subject of the work. Name sections, never line ranges.

Return file: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/capture-sw-settle/slots/final-check-<b or c>.md`.

Report step: after writing the return file run `hc send t1xr "done <X>: <return path>"`.

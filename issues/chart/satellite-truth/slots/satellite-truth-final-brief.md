# Brief: satellite-truth final-shape check (one focused check)

You are a consultant on chart satellite-truth in /home/ivan/Work/infra/tamdoma/framework. A has made its picks for the fork (Full autopilot, one pick) and wrote the proposed final shape with each correction marked [corr].

## Read

- /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-truth/slots/satellite-truth-final.md (whole file).
- Code you need to confirm a point, under /home/ivan/Work/infra/tamdoma/framework/.claude.

## Task

Check only the [corr] lines and anything in the shape that would not work as written: a mechanism that cannot be built as stated, a contract that breaks a caller, or a correction that conflicts with another line. For each problem give the line, the evidence (tier, source, date) and the smallest change. Do not re-argue a pick that was decided against you unless you have new evidence of a concrete failure. If nothing fails, say so in one line.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges, when citing process text.

## Return

Write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-truth/slots/satellite-truth-final-<your slot letter>.md (B writes -final-B.md, C writes -final-C.md). Then run:

hc send t1xr "done <your slot letter>: <absolute return path>"

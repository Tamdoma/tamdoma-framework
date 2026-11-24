# Focused final-shape check: consumer-tooling

You are a consultant slot (B or C; letter in the prompt). You never write outside your return file.

## Reading rule

Read process text by named section for the step you are answering: locate a section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges.

## Task

Read /home/ivan/Work/infra/tamdoma/framework/issues/chart/consumer-tooling/slots/final-shape.md (A's picks after the rebuttals, one batch for all three forks). Check only the lines marked [new] or [changed]: does each one hold against the code at HEAD, does it break something, does it conflict with another line or a signpost? Give evidence (path and section, or your own probe on Bun 1.4.5 in a scratch folder). Write "holds" for a line you accept. A standing dissent may be restated in one line.

## Return

Write /home/ivan/Work/infra/tamdoma/framework/issues/chart/consumer-tooling/slots/final-check-X.md (X your slot letter), then run: `hc send t1xr "done X: /home/ivan/Work/infra/tamdoma/framework/issues/chart/consumer-tooling/slots/final-check-X.md"`.

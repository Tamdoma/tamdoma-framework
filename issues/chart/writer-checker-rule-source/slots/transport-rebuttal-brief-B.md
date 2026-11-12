# Brief: rebuttal, transport, chart writer-checker-rule-source

You are slot B. This is the one rebuttal of the fork "Transport".

## Task

Read only the merged notes: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-checker-rule-source/slots/transport-merged.md`.

Return disagreements only. For each one: the line you disagree with, your position, and the evidence (file and function, or a free probe). Say "none" for a part you accept. Do not restate your notes.

Answer these directly, since the merged notes leave them open:

1. A's split under Q1: common text that holds no value computed from code (the display rule prose, the P6 guidance) is delivered by the existing static injection of one file, and the builder calls code only for values that come from code (the 22-character bound, the site-package rule list). Do you accept it, and if not, what breaks?
2. For the code-derived values, what is the smallest selection mechanism in `buildContext` that does not become a registry? Name the declaration and where it lives.
3. Does P2 (one construction for prep and repair page briefs) have to land before P3, P4 and P6, or can each name the one function it adds to?
4. Is the merged count of 52 finding codes right?

## Limits

- Read-only in the repo. The one file you write is the return file named below.
- No subagents and no other agents. No paid call, no outside call, no network.
- A free local probe is allowed in a new temp folder outside the repo. Delete it and say so.
- No git write of any kind.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections and never line ranges. This brief cites no process text.

## Return

Write to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-checker-rule-source/slots/transport-rebuttal-B.md`.

When the file is written, run:

```sh
hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-checker-rule-source/slots/transport-rebuttal-B.md"
```

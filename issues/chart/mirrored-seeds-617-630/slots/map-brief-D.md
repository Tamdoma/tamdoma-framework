# Map brief: mirrored-seeds-617-630 (slot D)

You are slot D in a chart door's blind opening map. Map independently: do not read any other slot's map file under this folder (map-A.md, map-B.md, map-C.md, map-D.md) until you have written yours.

## Task

The intake holds 13 unrelated mirrored reports (#617 to #625, #627 to #630). Write a proportional territory map:

1. For each report: does it still reproduce at framework HEAD (`git -C /home/ivan/Work/infra/tamdoma/framework log -1`)? Every report was filed from a consumer's vendored copy, so check the current code path and, where cheap and safe, run the failing test or command at HEAD (read-only; no paid or live calls; no writes outside a scratch dir under /tmp/claude-1000/). State reproduced, fixed already (name the commit), or not checkable and why.
2. Group the reports into charts by destination and shared mechanism (a group shares a fix, not just a theme). Say which reports could be one leaf, which need their own leaf, and any real dependency between them. Check whether any report is already covered by an open leaf under /home/ivan/Work/infra/tamdoma/framework/issues/open/ (run `akrogon status` from the repo root).
3. For each group: the material forks (each one precise question with its options), the questions a practitioner would ask, and pitfalls over the work's lifetime, including what each option could break or invite later.
4. Name every external operation a leaf would call (API, CLI, paid call) and the cheapest real observation that would prove it before handoff.

Ground every claim in inspected files (path and function, no line numbers needed) or a named outside source with URL and date read; mark model-knowledge claims as such together with the searches you ran. Keep it compact: numbered findings (F1, F2, ...), then groups with forks (Q1, Q2, ...), pitfalls, and the proposed split.

## Intake (verbatim)

/home/ivan/Work/infra/tamdoma/framework/issues/chart/mirrored-seeds-617-630/INTAKE.md (sections Scope and every Source section; the reports carry their own Location sections pointing at the live code).

## Locks (binding; do not reopen)

- Session signposts: /home/ivan/Work/infra/tamdoma/framework/issues/chart/mirrored-seeds-617-630/forks/signposts.md, section Taken (picks 1a to 7a). In short: remove whole failure classes, silent production loss first, then late run stops, then run time, then tokens; a fix other fixes depend on goes first (a red test on main, the update path); fewer parts win; replace a fragile or duplicated part with one simpler part doing the same job; fix producers before adding checks, and every change to what blocks is the operator's (needs sheet); outside behavior proven by recorded real replies; fix forward, no migration of live sites; check outside prerequisites at the first cheap point with the same code the late step uses; one named record per internal fact.
- Same file, section Needs: N1 paid budget USD 15 (most already used by earlier charts), N2 Cloudflare registrar token unavailable (work without it), N6 anonymize client data in fixtures.
- Operator 2026-11-12, whole session: "The goal is to always do more with less, even if it means removing redundant and overcomplicated part of the system that creates issues. But the functionality shouldn't be sacrificed, only if it's redundant."
- Operator 2026-11-13: "yes, run everything you need to. Chart everything you need to. I told Yalepest about the forms, don't worry about it. Find the best solution for the future."
- SECURITY (operator, whole session): never read .env files (.env.example included) or any token value. Name keys only.
- Do not edit any file in the repo. Charting only.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Name sections, never line ranges.

## Return

Write your map to /home/ivan/Work/infra/tamdoma/framework/issues/chart/mirrored-seeds-617-630/slots/map-D.md, then run:

hc send t3k "done D: /home/ivan/Work/infra/tamdoma/framework/issues/chart/mirrored-seeds-617-630/slots/map-D.md"

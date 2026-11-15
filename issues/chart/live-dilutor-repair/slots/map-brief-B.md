# Map brief: live-dilutor-repair (slot B)

You are slot B in a chart door's blind opening map. Map independently: do not read any other slot's map file under this chart's slots/ folder (map-A.md, map-B.md, map-C.md, map-D.md) until you have written yours. Earlier charts' map files (for example issues/chart/mirrored-seeds-617-630/slots/map-*.md) are also excluded.

## Task

The intake is one report, Tamdoma/tamdoma-framework#624: a live satellite network re-entered at `network-build` for a renderer upgrade halts `DILUTOR_LIVENESS_UNVERIFIED` on one dilutor URL whose host now answers the audit fetch with a Cloudflare challenge, and no narrow repair exists for a deployed site. Write a proportional territory map:

1. Confirm at framework HEAD (`git -C /home/ivan/Work/infra/tamdoma/framework log -1`) which parts of the report still reproduce: the withdrawal write order in `predeploy-dilutor-swap.ts`, the deployed/never-deployed split in `dilutor-opener.ts`, the challenge halt in `audit-core.ts`, the per-site loop break in `render-sites.ts`, and what `admin-satellite-republish` and `write-satellite-publish-cadence` can do for one URL on one live site. Read-only; no paid or live calls except free unauthenticated GETs to public pages; no writes outside a scratch dir under /tmp/claude-1000/.
2. Read the closed charts that locked the current behavior: issues/chart/dilutor-liveness, issues/chart/swap-candidate-drain, issues/chart/dilutor-rebalance-fit, issues/chart/dilutor-overlap (CHART.md Destination, Forks taken, Off route). Name each lock that constrains this chart and whether any option here would reopen it.
3. The material forks (each one precise question with its options), the questions a practitioner would ask, and pitfalls over the work's lifetime, including what each option could break or invite later (for example a liveness skip that lets a dead link ship, a swap route that leaves a withdrawal with no idea, a new parallel route that duplicates publish cadence). Say what the smallest change is that unblocks the reported rebuild and also removes the failure class for future live networks.
4. Whether the work is one leaf or several, and any real dependency between them. Check open leaves with `akrogon status` from the repo root for overlap.
5. Name every external operation a leaf would call (API, CLI, paid call) and the cheapest real observation that would prove it before handoff.

Ground every claim in inspected files (path and function, no line numbers needed) or a named outside source with URL and date read; mark model-knowledge claims as such together with the searches you ran. Keep it compact: numbered findings (F1, F2, ...), then forks (Q1, Q2, ...), pitfalls, and the proposed split.

## Intake (verbatim)

/home/ivan/Work/infra/tamdoma/framework/issues/chart/live-dilutor-repair/INTAKE.md (all sections; the report's Location section points at the live code). The section Agent findings is from an earlier four-slot map that grouped reports; treat it as leads to verify, not as settled.

## Locks (binding; do not reopen)

- Session signposts: /home/ivan/Work/infra/tamdoma/framework/issues/chart/live-dilutor-repair/forks/signposts.md, section Taken (picks 1a to 7a). In short: remove whole failure classes, silent production loss first, then late run stops, then run time, then tokens; a fix other fixes depend on goes first; fewer parts win; replace a fragile or duplicated part with one simpler part doing the same job; fix producers before adding checks, and every change to what blocks is the operator's (needs sheet, N4); outside behavior proven by recorded real replies; fix forward, no migration of live sites (6a: each leaf names the existing path that carries its fix to a built network); check outside prerequisites at the first cheap point with the same code the late step uses; one named record per internal fact.
- Same file, section Needs: N1 paid budget USD 15 (mostly used by earlier charts), N6 anonymize client data in fixtures.
- Operator 2026-11-12, whole session: "The goal is to always do more with less, even if it means removing redundant and overcomplicated part of the system that creates issues. But the functionality shouldn't be sacrificed, only if it's redundant."
- Operator 2026-11-13: "yes, run everything you need to. Chart everything you need to. I told Yalepest about the forms, don't worry about it. Find the best solution for the future."
- SECURITY (operator, whole session): never read .env files (.env.example included) or any token value. Name keys only.
- Do not edit any file in the repo. Charting only.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Name sections, never line ranges.

## Return

Write your map to /home/ivan/Work/infra/tamdoma/framework/issues/chart/live-dilutor-repair/slots/map-B.md, then run:

hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/live-dilutor-repair/slots/map-B.md"

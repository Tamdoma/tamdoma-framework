# Fable review

## Question
Operator-requested Fable review (CHART.md Before handoff). Findings: slots/fable-review.md. B's disagreement-only check: slots/fable-rebuttal-B.md (D1-D6), merged into the options below.

V1 · Variant file layout. V2 · Browser switches for the P1 checks. V3 · Builder self-testing. V4 · Kit review script. V5 · Repair input. V6 · Effort in the cost record.

## Taken
Operator 2026-09-23: "1a | 2a | 3a | 4a | 5a | 6a | effort chart: | 1a | 2a | Build: | 1a"

- V1-A: one self-contained HTML file per variant (`variant-NN-[slug].html`, motion CSS/JS inline), shared binary assets (logo copies, SVG textures, local fonts) in one sibling `assets/` folder referenced relatively. The assembler and content-verify globs ignore `assets/`. Evidence: generate-gallery.ts:14-17 lists top-level .html only. Other consumers are listed in slots/fable-review.md FB1. Foreclosed: folder per variant.
- V2-A: add `emulate_media <target> <reduced-motion|none>` and `set_script_enabled <target> <true|false>` to browser-core's control path (next to the existing Emulation overrides in cdp-core.mjs), plus real wheel scrolling if `scroll` does not send wheel events. Foreclosed: source reading as the evidence for those checks.
- V3-A: builders do not use a browser or run their own tests. This is enforced on the real execution path: the meta-batch slot carrier grants Bash (meta-batch-slot-1/SKILL.md:7) and inject-context strips worker frontmatter (inject-context.ts:227-238), so the worker's `[Read, Write]` alone does not enforce it (B D1). The shared review is the only browser pass. Foreclosed: builder self-testing.
- V4-A: one kit-owned review script on browser-core emits JSON per variant (overflow at 360 and 1440, console errors, request hosts, focus order, contrast pairs, reduced-motion and JS-off visibility, structure signature: section order and per-section layout shape) plus screenshots. The reviewer still judges, and inspects interaction or source where the evidence is not enough (B D2). Shared G1 hard requirements and industry-frame conventions are not repair targets.
- V5-A: the repair worker gets its own previous files plus the revised brief, never sibling files. The recheck runs P1 on the rebuilt variant and P2 across all 3.
- V6-A: the implementation's K4 record carries effective model and effort per worker. Prototype numbers are labelled high-effort (prototype/review/measurements.md). Savings are estimates (B D5).

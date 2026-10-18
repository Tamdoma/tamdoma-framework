# Intake: seo-crawl-exports

## Scope
The full Screaming Frog export tier writes every CSV the technical SEO audit ingests (images, content, pagination, JavaScript and per-header security), proven by a real crawl under the approved profile.

Grouping approved by operator 2026-10-15 ("1a | 2a |").

Autopilot split 2026-10-17, A's pick "1a 2a 3a" (not an operator answer), recorded in [sysmap-merged](../framework-update-clean/slots/sysmap-merged.md): no new seed. Stays its own chart and shares one real Screaming Frog crawl as proof with redirect-inventory, with no folder merge (2a).

## Provenance
- GitHub: Tamdoma/tamdoma-framework#257
- Operator: 2026-10-15 chart-issues door, "I want to chart all the pulled issues." Grouping answer "1a | 2a |".
- Operator: 2026-10-17 chart-issues door, autopilot switch-on (verbatim under Source: operator 2026-10-17 autopilot).

## Source: Tamdoma/tamdoma-framework#257
# seo-spider full export tier omits the exports the technical SEO audit handlers need (images, content, pagination, JavaScript, security headers)

Source: Tamdoma/tamdoma-framework#257
URL: https://github.com/Tamdoma/tamdoma-framework/issues/257

Unverified intake.

## Observation
A technical-seo-audit run on ampauto.hr (crawl run `2026-10-14T10-54-35Z-4d808005`, full export tier) reported 4 data classes as missing, and the matching handlers produced no findings. The crawl itself completed.

`EXPORT_TIER_FLAGS.full` in `integrations/seo-spider/shared.ts:136-176` does not request `Images:All`, any `Content` tab, any `Pagination` tab or any `JavaScript` tab. `Security:All` is requested but carries no per-URL security header columns.

The skill's `.claude/skills/test-audit-technical-seo/docs/consumer-design-notes.md` lists handlers that consume these: `content-quality` (:54), `javascript-rendering` (:68), `pagination` (:72), `security-header` (:76).

Related: #218 (structured data always `not_captured`), #219 (no PageSpeed data). Not OS-specific.

## Location
`integrations/seo-spider/shared.ts` export tiers, consumed by the `test-audit-technical-seo` skill / technical-seo-audit blueprint.

## Reproduction
1. Run the technical-seo-audit blueprint with a full-tier seo-spider crawl.
2. Check the analysis output: image, content, pagination, JavaScript and security-header data are reported missing.

Happens on every full-tier crawl, per the export list.

## Expected behavior
The full export tier requests every export the audit handlers consume, so those handlers receive data.

## Urgency
Audits silently skip image, content, pagination, JavaScript rendering and security header checks. Workaround: Not provided.

## Source: operator 2026-10-15
I want to chart all the pulled issues. Consolidate them and use slot B and C, they're already active agents, codex and anti-gravity. Find the simplest, easiest solution to implement that don't harm the system, that make it more efficient and faster.

Grouping answer: "1a | 2a |" (eight new charts with #257 in its own chart, four fold-ins into open charts, #244 closed as already delivered).

## Source: operator 2026-10-17 autopilot
Before we continue charting onI pulled another series of issues. I want you to use autopilot mode from now on for these charts. Make sure you consolidate everything and do systemic fixes without changing or the framework or breaking anything. Look at these issues as systemic issues and think like a system stinker. Look at all the reinforcing loops and all of the balancing loops and fix all the issues. What are the wrong inflows and outflows and what actually makes the stock and flow analysis go wrong? Also look at the sensors for balancing loops and look at if the targets are wrong in the balancing loops. Consult with slot B (codex)

## Agent findings
Opening map by A, B and C at 176e96f2d, 2026-10-15, covering seeds #232 to #259: [map-merged](../walk-resume/slots/map-merged.md), [map-A](../walk-resume/slots/map-A.md), [map-B](../walk-resume/slots/map-B.md), [map-C](../walk-resume/slots/map-C.md), rebuttals [B](../walk-resume/slots/map-rebuttal-B.md) and [C](../walk-resume/slots/map-rebuttal-C.md).
- #257 (A,B,C): the full tier at `integrations/seo-spider/shared.ts:158-177` omits Images:All, Content:All, Pagination:All and JavaScript:All, which `spider-findings-ingest.md:100-121` reads (C). Per-header security findings come from the Security missing-header filters, not Security:All (C). Tab names alone cannot prove per-URL columns or rendered JavaScript, so consumer columns and crawl settings must be named and proven with same-run provenance (B). seo-crawl-evidence locks: approved profile bound by digest, run-id output folder (`issues/chart/seo-crawl-evidence/CHART.md:9-11`).
- Proof before handoff: one real crawl with the installed Screaming Frog version and the approved profile (A,B). Grouped alone so the local check fixes do not wait for it (operator 1a).

Systems map by A and B at ef896529d, 2026-10-17, covering the autopilot handed list (seeds #269 to #298 except #296, and the 17 open charts): [sysmap-merged](../framework-update-clean/slots/sysmap-merged.md), [sysmap-A](../framework-update-clean/slots/sysmap-A.md), [sysmap-B](../framework-update-clean/slots/sysmap-B.md), rebuttal [B](../framework-update-clean/slots/sysmap-rebuttal-B.md), handed list [sysmap-index](../framework-update-clean/slots/sysmap-index.md). The cross-chart rules are in sysmap-merged under `## Cross-chart rules`, as corrected by rebuttal R2 and R3.
- Shared proof (A,B): one real crawl under the approved profile proves both this chart and redirect-inventory. Export names are fixed only after that crawl, with an immutable run id (B).

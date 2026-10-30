# Opening map brief, slot C

You are consultant slot C for a chart door (slot A is the door). Produce an independent territory map. Do not read other slots' maps; none exist yet.

Return path (write your whole answer here, nothing else): /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/fe0cd6a0-0d0f-448d-a85c-63d74f96c053/scratchpad/open-map/map-C.md

## Reading rule
Read process text by named section for the step you answer: locate the section first, batch independent reads in one call with bounded output, read content you already hold at most once per session. Sections you have not read, content that changed since you read it, and content lost to compaction stay readable. The full source stays allowed when the source is the subject of the work (here: the code and docs the reports name). Name sections, never line ranges, when citing process text. You choose your own evidence.

## Intake (read each in full; copy nothing back)
/home/ivan/Work/infra/tamdoma/framework/issues/seeds/496-a-second-homepage-design-cycle-cannot.md
/home/ivan/Work/infra/tamdoma/framework/issues/seeds/497-rendered-review-capture-fails-on-site.md
/home/ivan/Work/infra/tamdoma/framework/issues/seeds/498-rendered-review-fails-every-deliberate.md
/home/ivan/Work/infra/tamdoma/framework/issues/seeds/499-re-running-design-prep-after-design.md
/home/ivan/Work/infra/tamdoma/framework/issues/seeds/500-satellite-renderer-emits-only-a.md
/home/ivan/Work/infra/tamdoma/framework/issues/seeds/501-satellite-local-qa-json-ld-attributes.md
/home/ivan/Work/infra/tamdoma/framework/issues/seeds/502-satellite-sites-in-one-network-carry.md
/home/ivan/Work/infra/tamdoma/framework/issues/seeds/503-satellite-renderer-emits-the-same-css.md
/home/ivan/Work/infra/tamdoma/framework/issues/seeds/504-satellite-sites-of-one-archetype-share.md
Reports are unverified and were read in consumer repos' vendored copies. Verify against this repo (/home/ivan/Work/infra/tamdoma/framework).

## Live surfaces (start points, not limits)
- /home/ivan/Work/infra/tamdoma/framework/.claude/skills/design-satellite-homepage/scripts/design-prep.ts (+ design-prep.test.ts, record-design-step.ts)
- /home/ivan/Work/infra/tamdoma/framework/.claude/skills/_shared/libraries/page-measure.mjs, /home/ivan/Work/infra/tamdoma/framework/.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts, verify-rendered-review.ts, /home/ivan/Work/infra/tamdoma/framework/.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md
- /home/ivan/Work/infra/tamdoma/framework/.claude/skills/dev-render-satellite/ (renderers/<version>/ frozen bundles, source, RENDERER_VERSION, chrome.html contract)
- /home/ivan/Work/infra/tamdoma/framework/.claude/skills/arch-discover-page-schema/, /home/ivan/Work/infra/tamdoma/framework/.claude/skills/arch-plan-satellite-network/scripts/ (schema-mapper.ts, link-allocator.ts, network-plan.ts), /home/ivan/Work/infra/tamdoma/framework/.claude/skills/arch-discover-providers/, /home/ivan/Work/infra/tamdoma/framework/.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts, /home/ivan/Work/infra/tamdoma/framework/.claude/skills/write-satellite-content/scripts/page-kind-parts.ts and predeploy-dilutor-swap.ts
- /home/ivan/Work/infra/tamdoma/framework/.claude/skills/test-audit-satellite-network/scripts/audit-core.ts (network checks, similarity)

## Existing locks and history (observations, not rules)
- /home/ivan/Work/infra/tamdoma/framework/learnings/LESSONS.md lines mentioning "drift-locked" (network-plan checkDrift halts PLAN_DRIFT on changed recorded plan values; fix at the consumer or state existing networks stay) and "integration deferred to the last leaf".
- Earlier handed-off charts on the same family (read Destination and Off route only): /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-sameness, satellite-copy-variety, satellite-identity-spread, satellite-review-render, satellite-generated-design, satellite-homepage-design, satellite-content-output.
- Operator values for this autopilot run: simplicity, function over form, removing over adding, systems thinking (find the feedback loop that keeps these reports coming and redundant parts that can be removed, not stacked code), speed and price.

## What to return (markdown, compact)
1. Per report: confirmed / partly / disproved against this repo, with file:function evidence.
2. Proposed charts: group reports by destination (an observable outcome). Name each chart slug, its reports, and why grouped or split. Say which outcomes are independent.
3. Per chart: the material forks (one-line question each, with the options you see and what each could break or invite later), practitioner questions, pitfalls and what removes each.
4. The feedback loop: why this class keeps being reported, and whether one mechanism removes the class (name what already exists that could carry it).
5. Anything surprising or contradicting the reports.
Evidence lines carry tier (better-than-training for inspected code/docs, practitioner, model-knowledge with the searches run), source and date.

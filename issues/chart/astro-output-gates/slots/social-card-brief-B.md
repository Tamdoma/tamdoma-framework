# Brief for slot B: fork social-card (chart astro-output-gates)

You are slot B. Write blind notes on one new fork. Do not read slot A's notes for this fork or any file under this chart's slots/ named social-card-* other than this brief.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content changed since you read it, and content lost to compaction stay readable. The full source stays allowed when the source is the subject of the work (here: the dev-build-astro and dev-build-emdash files). Reads name sections, never line ranges.

## Context you receive

- Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/astro-output-gates/INTAKE.md, source #570.
- Locks: signposts /home/ivan/Work/infra/tamdoma/framework/issues/chart/astro-output-gates/forks/signposts.md (Taken: 1a 2a 3a 4a 5a 6a 7a); taken fork /home/ivan/Work/infra/tamdoma/framework/issues/chart/astro-output-gates/forks/raster-rule.md, section Taken (D1-D4: a dist check in verify-astro-architecture.js; you co-wrote it).
- Opening map: /home/ivan/Work/infra/tamdoma/framework/issues/chart/ended-child-launches/slots/map-merged.md, section "astro-output-gates (#569, #570)".
- Live surface: /home/ivan/Work/infra/tamdoma/framework/.claude/skills/dev-build-astro/ (kit/pattern-layout-template.astro, kit/emdash/pattern-emdash-layout.astro, libraries/seo-structured-data.md "OpenGraph Images", scripts/verify-sitemap.js head-tag checks, verification-gates.json, scripts/site-media-publisher.ts, subroutines/phases/site-media-map.md), /home/ivan/Work/infra/tamdoma/framework/.claude/skills/dev-build-emdash/, package.json (sharp).
- Operator corrections: none.

## Question

Which step produces the default social card, and which dist gate checks og:image and twitter:image (#570)? Cover: what the default card is made from (no paid image, signpost 3a), which phase or script produces it and where it lands, the dist rule (absolute, same-site existing file or allowed remote, PNG/JPG, og:image equal to twitter:image, size), which existing gate owns the check, how the EmDash layout is covered, how it is split into leaves (one leaf or producer plus gate, with blocked-by only for a real dependency), and what proves each part.

## Return

Blind notes per the "Blind peer exchange" section of /home/ivan/.claude/skills/chart-issues/assets/questions.md (five parts).

Return file: /home/ivan/Work/infra/tamdoma/framework/issues/chart/astro-output-gates/slots/social-card-B.md

When the return file is written, run: hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/astro-output-gates/slots/social-card-B.md"

# Opening map, chart ecommerce-keywords, slot B

You are slot B, a consultant to the chart door (slot A, hc terminal t3k) in /home/ivan/Work/infra/tamdoma/framework. Think like a systems thinker: find the mechanism that lets e-commerce IA give a category, its product and its buying guide the same primary keyword, so the built site competes with itself. Report #603 (seen on Flexadur, 9 groups): ECOM-6 assigns keywords from page-type templates and never compares across pages; single-product categories collide by construction; the IA checklist checks duplicate URLs but not duplicate keywords; meta planning dedupes only exact title strings; the HR localization mirror copied the EN collisions. Do not stop at the reported lines. The session prefers fixing the producer so the bad output cannot be made (signposts 4a); a new blocking check only where no producer can guarantee the property and the failure would reach production silently; judgments of intent stay with the producing agent's instructions, not word lists or fixed thresholds (4a); fewer parts, merge duplicated rules into one shared part (1a, 3a); no live migration of built sites, each fix names the path that carries it to built projects (6a); model-facing changes are proven with recorded real output where needed (5a).

## Inputs

- Intake (operator words and report #603 verbatim): /home/ivan/Work/infra/tamdoma/framework/issues/chart/ecommerce-keywords/INTAKE.md
- Session direction: /home/ivan/Work/infra/tamdoma/framework/issues/chart/ecommerce-keywords/forks/signposts.md, sections "## Taken" and "## Needs". Row N4 ecommerce-keywords item (A's direction): IA refuses two indexable URLs with the exact same normalized primary keyword; intent overlap stays with the IA writer's instructions. Row N1: paid proof budget (pending). No live or paid call is approved.
- Live surfaces at HEAD 970a4c8d42 (the report cites a vendored consumer copy at release b2f823b6b, so re-check each claim):
  - .claude/skills/arch-create-ia/: SKILL.md, kit/process-ecommerce.md (ECOM-6, checklist), kit/process-ecommerce-addon.md, kit/contracts.md (keyword column), kit/quickref.md, kit/architecture-template-ecommerce.md, libraries/ecommerce-ia-guide.md, libraries/national-keyword-guide.md, libraries/product-page-guide.md, scripts/ and subroutines/; also process-local.md and process-national.md (does the same defect exist there, and is there a shared keyword rule to merge into?)
  - .claude/skills/test-audit-technical-seo/subroutines/planning/ecommerce-meta-tag-generation.md, meta-tag-generation.md, national-meta-tag-generation.md, subroutines/finalize/audit-merge.md
  - .claude/skills/test-verify/ meta-content-coverage (subroutine, script, tests) and .claude/skills/_shared/libraries/meta-slice/
  - Downstream consumers of the IA keyword column: write-content (kit/contracts.md, quickref.md), design-create-compositions, dev-build-astro, any localization/meta mirror route (grep "LOCALIZATION MIRROR" and "mirror")
  - .claude/workspaces/website/blueprints/ecommerce-website.md (phase order; where IA, meta planning, writing and localization run)
  - Consumer evidence on this machine (read only, change nothing): /home/ivan/Work/mutual/flexadur, its .spec/workspaces/website/deliverables/architecture/ia/flexadur.md and meta-mapping files
  - History: git log on the files above; related #187, #583
- Practitioner references, with date read: keyword cannibalization and keyword mapping practice for e-commerce (category vs product vs guide intent), e.g. Ahrefs, Aleyda Solis, Kevin Indig, Google Search Central on duplicate content/canonical; how keyword maps assign one primary keyword per URL and what normalization they use.
- Locks: the operator decides every change to what blocks (row N4). Never read .env files or token values (operator instruction, whole session).

Do not read other slots' map files.

## Return

A territory map, under 100 lines:
1. Verified at HEAD: each report claim still true or not, with file and section.
2. The underlying mechanism in two or three sentences. One shared cause across IA, meta and localization?
3. Material forks: each a question whose answer changes the outcome, with options, what each could break or invite later, and your pick with reason. Include: intent-per-page-type rules in ECOM-6 vs a shared keyword-ownership rule across scopes; what happens to a single-product category (broader keyword, merge, noindex, drop); whether a mechanical exact-duplicate check is needed and where it attaches (IA artifact, meta map, both) and how it normalizes; whether meta planning and the localization mirror re-derive keywords or inherit them; what the IA artifact's keyword column must hold (primary + intent?) so downstream steps cannot drift; what gets removed.
4. Practitioner questions and pitfalls over the work's lifetime (language variants and diacritics, plurals, translation collapse, homepage head term, faceted/filter URLs, blog vs guide, later catalog growth turning a single-product category into many), with sources: tier, URL or path, date read.
5. Proposed split: leaves, each an independently checkable outcome, real dependencies only.
6. Outside operations the leaves would name (likely none), and whether any model-facing change needs a recorded run as proof.
7. Anything redundant that can go with the fix.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges. You choose your own evidence and may locate other needed sections under the same rule.

## Report

Write your return to /home/ivan/Work/infra/tamdoma/framework/issues/chart/ecommerce-keywords/slots/map-B.md, then run:

hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/ecommerce-keywords/slots/map-B.md"

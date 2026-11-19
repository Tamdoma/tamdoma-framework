---
name: targeted/apply-change
parent_skill: arch-create-ia
version: "2.0.0"
description: |
  Focused modification to an existing information architecture artifact without rerunning the full IA discovery and mapping process.
inputs:
  required:
    - key: ia_path
      type: path
      description: "Existing IA artifact to modify"
outputs:
  - key: affected_files
    type: array
    description: "Modified IA artifact paths"
---

# Subroutine: targeted/apply-change

This is a thin wrapper over `/.claude/skills/_shared/subroutines/targeted/apply-change.md`.

## Domain Notes

- Read the IA frontmatter, then read only the libraries of its scope:
  - local (`business-type` PLB or SAB): `libraries/location-page-guide.md`, `libraries/geo-hierarchy-guide.md`
  - national: `libraries/content-hub-guide.md`, `libraries/national-keyword-guide.md`, `libraries/industry-page-guide.md`
  - e-commerce: `libraries/ecommerce-ia-guide.md`, `libraries/product-page-guide.md`
- Read `_principles/principles-arch.md` before editing.
- Preserve page taxonomy, URL hierarchy, navigation structure, and `pageType` classifications.
- Do not write page content; IA remains structural authority only.
- Edit `ia/[project].md`, `navigation.md` and `page-plan.yaml` together, so every tree row keeps one page plan entry.

## Local Preflight

Before editing IA or starting the accepted-title workflow for a local project, run the Page Plan Check's selection command from SKILL.md without `--suggestions`, using the existing phrases, competition report and competitor marks. If it reports `FIELD_INVALID` for missing `main_keywords`, halt and have the full local keyword research route rebuild `phrases.yaml` before retrying the targeted edit. A one-office run keeps the existing site-wide list.

## Accepted Title Suggestion

The operator picks a suggestion at the information-architecture checkpoint. The chain runs in this order:

1. The keyword skill (`arch-research-keywords`) runs its `targeted` route with `office` and `head_terms` (service to accepted term). It pins the term and rewrites that office's phrases.
2. The competition skill (`arch-extract-competition-data`) runs its `targeted` route. It reads only the new read, and `report.yaml` drops the superseded read.
3. This route then:
   - marks every result of the new read in `competitors.yaml` per `detection/competitors`,
   - removes every mark of the superseded read (its read file stays in `reads/` as history),
   - reruns `plan-pages.ts` (the selection command in the SKILL.md Page Plan Check),
   - edits only that service's routes, rows and Handoff Notes lines. Every other route stays.

## First Article

The first RESOURCE article of a site adds, in one change: the `/resources` or `/blog` hub row, the article row, their page plan entries, their navigation entries, and the hub link in `navigation.md` `## Footer Navigation`. A hub never ships without its article.

## Checks

After editing, follow SKILL.md in order. Run the Keyword Duplicate Check, then the Page Identity Stamp, then the Page Plan Check. After any tree or plan edit, repeat that sequence before returning.

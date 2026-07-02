---
type: methodology
title: Brief Intake
description: Normalize a raw client brief into seven structured intake categories, marking every gap as unknown to gather in R0 intel rather than fabricating values.
tags: [r0, intake, brief, intel, gaps, methodology]
timestamp: 2026-06-18
---

# Brief Intake

Normalize a raw client brief (any format) into a structured parsed brief. This is the first R0 stage; every downstream phase reasons from this clean structure instead of the raw document. Intake only normalizes what the client supplied — it does not gather external intelligence (that is the rest of R0).

## The seven intake categories

Read the brief (plus any pasted extra notes) and extract, with a short verbatim evidence quote where possible — verbatim wording resists the interpretation drift that paraphrase invites (Fitzpatrick, *The Mom Test*, 2013):

| Category | What to pull |
|---|---|
| **Business identity** | name, what it does, category, stage |
| **Offerings** | products / services, pricing posture |
| **Audience** | segments, jobs-to-be-done (captured as progress-in-circumstance statements, not demographic labels — Christensen et al., "Know Your Customers' 'Jobs to Be Done'", *HBR*, 2016), pains |
| **Goals** | business and marketing objectives, time horizon |
| **Constraints** | budget, brand rules, channels in / out, compliance |
| **Differentiators** | claimed and credible |
| **Known assets** | existing site, socials, lists, content, data sources (Ahrefs / Google Search Console access?) |

## The unknown rule (hypothesis-with-label)

For anything the brief does not state, write the literal marker `unknown — to gather in R0 intel` rather than inventing it. Never fabricate a value to fill a category. A labelled gap is a directive to the later R0 stages (recon, sweep, VOC) to close it; an invented value is a silent error that propagates through the whole journey.

## Source provenance

Record a `## Source` note carrying the brief file name and the date it was parsed. Mark each gap explicitly in its category so the gap list is auditable.

## Output shape

The parsed brief is a markdown file with one `##` section per category above, each gap marked, and the `## Source` note at the top:

```markdown
# Parsed Brief — <client>
## Source
- <brief file name> · <date>
## Business identity
- name: "<evidence quote>" — <where in the brief>
- category: unknown — to gather in R0 intel
## Offerings
...
```

The set of `unknown — to gather in R0 intel` markers becomes the explicit gap backlog the later R0 stages are responsible for closing.

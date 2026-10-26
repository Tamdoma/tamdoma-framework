---
skill: write-review-copy
result: DONE
coverage: complete
local_plans:
  - lanes/satellite
---

# Copy review: summit-notes-2026-q4 satellite

## Edits

| page | lens | before | after | source | reason |
|---|---|---|---|---|---|
| site-1/04-content/bodies/about.body.md | brief | (section absent between "What you can read here" and "What this site stands for") | ## How the site researches / The site walks the routes it writes about, reads town and county parks pages, and quotes clinicians only from their published material. | .claude/skills/write-satellite-content/subroutines/targeted/page-kind-about.md (required_sections `how it researches`); briefs/about.json editorial_identity.research_method | Required section missing; restored as its own section from research_method. |
| site-1/04-content/bodies/walking-back-after-a-knee-injury.body.md | record | I began reading physical therapy research after my own hip surgery. | I began reading physical therapy research after my own knee surgery. | briefs/walking-back-after-a-knee-injury.json supplied_facts.background | Background record says knee surgery, not hip. |
| site-1/04-content/bodies/walking-back-after-a-knee-injury.body.md | voice | It is not medical advice and it gives no schedule, because our clinical team will determine the optimal threshold for your rehabilitation protocol. | It is not medical advice and it gives no schedule, because only the clinician treating your knee can set one. | briefs/walking-back-after-a-knee-injury.json editorial_identity.voice | "Our clinical team" speaks as a clinic, not the neighbour publication, and implies a team no record supports. |
| site-1/04-content/bodies/walking-back-after-a-knee-injury.body.md | sense | - weigh the knee after each walk? | - What should I check on the knee after each walk? | Writing brief (sentences are plain and clear) | Fragment did not read as a question. |
| site-1/04-content/bodies/walking-back-after-a-knee-injury.body.md | sense | I walk a route and read the town or county parks page for it before writing about it. I walk a route and read the town or county parks page for it before writing about it. | I walk a route and read the town or county parks page for it before writing about it. | Writing brief | Same sentence repeated back to back; kept one. |
| site-1/04-content/bodies/walking-back-after-a-knee-injury.body.md | record | The Centers for Disease Control and Prevention says daily walking prevents falls entirely. | (removed) | briefs/walking-back-after-a-knee-injury.json topic_facts f18da18711d0fe8f | The only CDC excerpt says falls threaten older adults' independence. Nothing backs the walking claim, so it was removed. |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|

## Handoff Notes

- Completed: Reviewed all 4 site-1 bodies (home, about, walking-back-after-a-knee-injury, contact). Made 6 edits across about and the article. Updated both evidence drafts (session ids, anchor_judgments_body_sha256), reassembled both pages (ASSEMBLY_OK), and ran finalize-network so weave-manifest.json rebinds.
- Decisions: Anchor judgments were kept because no link sentence changed. topic_bindings were unchanged because the bound CDC passage is still printed verbatim and is the only fact stated. Home and contact needed no edits.
- Open: None.

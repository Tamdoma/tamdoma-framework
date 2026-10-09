---
skill: write-review-copy
result: DONE
coverage: complete
local_plans:
  - lanes/satellite
inventory:
  - /seo/satellite-network/summit-notes-2026-q4/site-1/04-content/bodies/walking-back-after-a-knee-injury.body.md
  - /seo/satellite-network/summit-notes-2026-q4/site-1/04-content/evidence/walking-back-after-a-knee-injury.json
  - /seo/satellite-network/summit-notes-2026-q4/site-1/04-content/pages/walking-back-after-a-knee-injury.md
  - /seo/satellite-network/summit-notes-2026-q4/site-1/04-content/weave-manifest.json
---

# Copy review: summit-notes-2026-q4 satellite

## Edits

| page | lens | before | after | source | reason |
|---|---|---|---|---|---|
| site-1/04-content/bodies/walking-back-after-a-knee-injury.body.md | record | I started reading physical therapy research after my own hip surgery. | I started reading physical therapy research after my own knee surgery. | site-1/04-content/briefs/walking-back-after-a-knee-injury.json:32 (`supplied_facts.background`) | The record says knee surgery. Hip contradicted it. |
| site-1/04-content/bodies/walking-back-after-a-knee-injury.body.md | voice | Our clinical team will determine the optimal threshold for your rehabilitation protocol. Ask your clinician to describe it in plain words, and ask what to do if you cross it. | Ask your clinician where the line sits between ordinary soreness and a sign to stop. Ask them to describe it in plain words, and ask what to do if you cross it. | Writing brief; `editorial_identity.voice` in the page brief | The site is a neighbour's notes, not a clinic. "Our clinical team" spoke as a provider and promised care no record backs. |
| site-1/04-content/bodies/walking-back-after-a-knee-injury.body.md | record | It gives you something specific to show your clinician. Walking through mild pain makes a knee heal faster. | It gives you something specific to show your clinician. | Writing brief ("no general claims about causes, risks, outcomes") | Unsupported medical outcome claim. No record backs it. Removed. |
| site-1/04-content/bodies/walking-back-after-a-knee-injury.body.md | sense | Before each walk, write the date, the place, how long you were out, and how the knee felt afterward. | After each walk, write the date, the place, how long you were out, and how the knee felt afterward. | Writing brief ("Sentences are plain and clear") | A reader cannot write how the knee felt afterward before the walk. |
| site-1/04-content/bodies/walking-back-after-a-knee-injury.body.md | sense | I read the town or county parks page for every route I research. There is a page on [preventing falls among older adults](https://www.cdc.gov/falls/) worth reading. | There is a page on [preventing falls among older adults](https://www.cdc.gov/falls/) worth reading. | Same sentence in "Check the route before you go" on this page | Repeated passage within the page and off topic in the falls section. Kept the first. |
| site-1/04-content/bodies/walking-back-after-a-knee-injury.body.md | brief | (no cta section after Conclusion) | ## Next step / If you have walked back from a knee injury on a route in Summit, or have a question you would like me to look into, send it through the contact page. | .claude/skills/write-satellite-content/subroutines/targeted/page-kind-blog_post.md (`required_sections`: cta) | The blog_post page kind requires a cta section. The body had none. Restored as its own section. |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|

## Handoff Notes

- Completed: Reviewed site-1 home, about, contact and walking-back-after-a-knee-injury against the writing brief, each page kind's required sections and the briefs' editorial identity and supplied facts. Six edits on walking-back-after-a-knee-injury. Home, about and contact needed none. Reassembled the edited page (ASSEMBLY_OK), reran finalize-network for summit-notes-2026-q4, and check-review-edit check exited 0.
- Decisions: Evidence draft session_id and tool_use_id set to `review-satellite-001` and `write-review-copy:walking-back-after-a-knee-injury`, the review dispatch id. The CDC anchor judgment stayed YES because its link sentence is unchanged. claim_bindings stayed empty because no number changed. Titles and frontmatter were not touched.
- Open: The author bio ("walks in Summit every morning", "reading physical therapy research after knee surgery") appears on home, about and the blog post. These are different page types, so it is not a sibling repeat, but a later pass could vary it.

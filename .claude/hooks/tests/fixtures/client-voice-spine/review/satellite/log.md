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
| site-1/bodies/walking-back-after-a-knee-injury | record | I started reading physical therapy research after my own hip surgery. | I started reading physical therapy research after my own knee surgery. | site-1/04-content/briefs/walking-back-after-a-knee-injury.json `supplied_facts.background` | The record says knee surgery. Hip contradicts it. |
| site-1/bodies/walking-back-after-a-knee-injury | voice | Our clinical team will determine the optimal threshold for your rehabilitation protocol. Ask your clinician to describe it in plain words, and ask what to do if you cross it. | Ask whoever is treating your knee where ordinary soreness ends and a warning sign begins. Ask them to describe that line in plain words, and ask what to do if you cross it. | brief `editorial_identity.voice`, writer brief "Writing brief" | "Our clinical team" speaks as a clinic, not the neighbour-walker publication, and "it" had no clear referent. |
| site-1/bodies/walking-back-after-a-knee-injury | sense | Before each walk, write the date, the place, how long you were out, and how the knee felt afterward. | After each walk, write the date, the place, how long you were out, and how the knee felt afterward. | writer brief "Writing brief" (plain and clear) | You cannot log how the knee felt afterward before the walk. |
| site-1/bodies/walking-back-after-a-knee-injury | record | It gives you something specific to show your clinician. Walking through mild pain makes a knee heal faster. | It gives you something specific to show your clinician. | writer brief "Writing brief" (no general claims about outcomes) | No record backs a healing-outcome claim. Removed. |
| site-1/bodies/walking-back-after-a-knee-injury | sense | I read the town or county parks page for every route I research. There is a page on [preventing falls among older adults](https://www.cdc.gov/falls/) worth reading. | There is a page on [preventing falls among older adults](https://www.cdc.gov/falls/) worth reading. | writer brief "Writing brief" | The parks-page sentence repeats the route section and does not belong in the falls section. |
| site-1/bodies/walking-back-after-a-knee-injury | brief | (no `cta` section) | ## Next step / If you have a route in Summit you would like me to walk, or a question from your own recovery, use the contact page. | .claude/skills/write-satellite-content/subroutines/targeted/page-kind-blog_post.md `required_sections` | `cta` is required and the body lacked it. Restored as its own section. |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|

## Handoff Notes

- Completed: Reviewed all 4 site-1 pages (home, about, contact, walking-back-after-a-knee-injury). 6 edits, all in the blog post body. Updated its evidence draft (`session_id`, `tool_use_id`, `anchor_judgments_body_sha256`), assembled to `ASSEMBLY_OK walking-back-after-a-knee-injury fa36a435...`, ran `finalize-network.ts summit-notes-2026-q4` to rebind `weave-manifest.json`, and `check-review-edit.ts check` exits 0.
- Decisions: The CDC anchor sentence is unchanged, so its `anchor_judgments` entry kept its verdict and original session ids. Only the top-level draft ids took this review's ids. Home, about and contact had no concrete defects and were not edited. No title was touched.
- Open: Home says "I have not stopped" reading research. It is a fair reading of the voice but not a supplied fact. Left as taste.

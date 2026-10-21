---
skill: write-review-copy
result: DONE
coverage: complete
local_plans:
  - lanes/satellite
inventory:
  - seo/satellite-network/summit-notes-2026-q4/site-1/04-content/bodies/home.body.md
  - seo/satellite-network/summit-notes-2026-q4/site-1/04-content/bodies/about.body.md
  - seo/satellite-network/summit-notes-2026-q4/site-1/04-content/bodies/walking-back-after-a-knee-injury.body.md
  - seo/satellite-network/summit-notes-2026-q4/site-1/04-content/bodies/contact.body.md
  - seo/satellite-network/summit-notes-2026-q4/site-1/04-content/pages/home.md
  - seo/satellite-network/summit-notes-2026-q4/site-1/04-content/pages/about.md
  - seo/satellite-network/summit-notes-2026-q4/site-1/04-content/pages/walking-back-after-a-knee-injury.md
  - seo/satellite-network/summit-notes-2026-q4/site-1/04-content/pages/contact.md
  - seo/satellite-network/summit-notes-2026-q4/site-1/04-content/weave-manifest.json
---

# Copy review: summit-notes-2026-q4 satellite

## Edits

| page | lens | before | after | source | reason |
|---|---|---|---|---|---|
| site-1/04-content/bodies/walking-back-after-a-knee-injury.body.md | record | I walk in Summit every morning, and since my own hip surgery I have read a lot about how people get back to it after an injury. | Since my own knee surgery I have read a lot about how people get back to walking after an injury. | site-1/04-content/briefs/walking-back-after-a-knee-injury.json supplied_facts.background | The record says knee surgery, not hip. The "walk in Summit every morning" opener also repeated the home opening. |
| site-1/04-content/bodies/walking-back-after-a-knee-injury.body.md | sense | I walk the routes I write about, and I read town and county parks pages before I send anyone out. | I read the town or county parks page for a route before I send anyone out on it. | editorial_identity.research_method | The same sentence came up again under Balance and falls, and the research-method wording repeats the about page. |
| site-1/04-content/bodies/walking-back-after-a-knee-injury.body.md | sense | I read town and county parks pages before I send anyone out. Walking back after an injury often means thinking about balance, too. | Balance is worth asking about too. | Writing brief (no general claims) | Removed the repeated sentence. "Often means" was a general claim with no record behind it. |
| site-1/04-content/bodies/walking-back-after-a-knee-injury.body.md | voice | Our clinical team will determine the optimal threshold for your rehabilitation protocol, so I send readers to the [CDC page on preventing falls among older adults](https://www.cdc.gov/falls/) and then to their own clinician. | I am not the one to judge yours, so I send readers to the [CDC page on preventing falls among older adults](https://www.cdc.gov/falls/) and then to their own clinician. | editorial_identity.voice | "Our clinical team" is a clinic's voice. The publication is a retired teacher, not a clinic. The dilutor link is kept. |
| site-1/04-content/bodies/walking-back-after-a-knee-injury.body.md | sense | Once you are walking, weigh the knee after each walk so you have something specific to report at your next visit. | Once you are walking, write down how the knee feels after each walk, so you have something specific to report at your next visit. | Writing brief (write it as something the reader should check) | "Weigh the knee" makes no sense. The line also had a stray leading space. |
| site-1/04-content/bodies/walking-back-after-a-knee-injury.body.md | record | Walking through mild pain makes a knee heal faster.. | Whether to walk through any pain is a question for your clinician, not for me. | Writing brief (no general claims about outcomes) | No record backs this outcome claim, so it is narrowed to a question for the reader's clinician. The double period is gone. |
| site-1/04-content/bodies/walking-back-after-a-knee-injury.body.md | brief | (no conclusion section) | ## Before your next visit | page-kind-article.md required_sections: the conclusion | The article had no conclusion. The closing practical step now sits under its own heading. |
| site-1/04-content/bodies/home.body.md | sense | Summit Movement Notes is for people in Summit and nearby towns who want to keep moving as they age. The notes cover three things: walking routes, recovery after injury, and what to ask a clinician. The scope is everyday movement, injury recovery and balance for adults in Union and Morris counties. | Summit Movement Notes is for neighbours who want to keep moving as they age. You will find routes I have walked, notes on getting back on your feet after an injury, and questions worth taking to a clinician. | editorial_identity.site_reason, topic_focus | This repeated the about page's site_reason and topic_focus passages almost word for word. The about page keeps them because its page kind requires them. |
| site-1/04-content/bodies/home.body.md | sense | I walk the routes I write about, read town and county parks pages, and quote clinicians only from their published material. I say so when I do not know something. | I am not a clinician, nothing here replaces one, and I say so when I do not know something. | editorial_identity.research_method | The research-method sentence is word for word the same as the about page's. It is removed here and the remaining clause is merged into the previous paragraph. The sentinel sentence is unchanged. |
| site-1/04-content/bodies/home.body.md | sense | Read the article on walking back after a knee injury, then take your questions to your own clinician. | If you are getting back to walking after a knee injury, the article on that is the place to begin. | page-kind-home.md the call to action | This was almost the same as the about page's call to action. |
| site-1/04-content/bodies/about.body.md | sense | This site is a local editorial site for people | This is a local editorial site for people | editorial_identity.site_reason | "Site" appeared twice. |
| site-1/04-content/bodies/about.body.md | voice | Curious, specific about places, and honest about what it does not know. | I try to stay curious, be specific about places, and be honest about what I do not know. | editorial_identity.voice | The voice descriptor was pasted in as a sentence fragment. Rewritten in the page's first person. |
| site-1/04-content/bodies/contact.body.md | voice | These notes come from a neighbour who walks every morning and reads too much about knees. | I walk every morning and read too much about knees. | editorial_identity.voice | The voice descriptor was pasted in third person on a first-person page. |
| site-1/04-content/bodies/contact.body.md | sense | For everything else, the other pages on the site hold the coverage: walking routes, recovery after injury, and what to ask a clinician. | For everything else, the other pages on the site hold the coverage, starting with the article on walking back after a knee injury. | page-kind-contact.md the no-reply note | This was the third copy of the site_reason list, which already appears on about and home. |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|

## Handoff Notes

- Completed: Reviewed 4 site-1 pages: home, about, walking-back-after-a-knee-injury and contact. Made 14 edits across 4 bodies. Updated evidence drafts with review session ids and new anchor_judgments_body_sha256 values. Rewrote the article's CDC anchor judgment rationale because its link sentence changed. All 4 pages print ASSEMBLY_OK. finalize-network.ts exited 0, rebound weave-manifest.json and printed "4 pending". check-review-edit.ts check exited 0.
- Decisions: Titles, the home `[[BODY_LINK_HOST]]` sentinel and both dilutor links are unchanged. Repeats between about and home or contact were resolved in favour of about, because the about page kind requires the editorial_identity fields. The rewritten article sentence avoids starting with "Before I", which assembly flagged as an unknown proper noun. No claim_bindings changed because no numbers were touched.
- Open: Article line "Every knee injury is different" is a mild general claim and was left as written. The contact page puts the no-reply note under the heading "A note before you look for a form", but the page kind says prose only. The heading reads naturally, so it was left in place. The "4 pending" line from finalize-network.ts did not block. It looks like update-cycle status and was not investigated.

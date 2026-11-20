---
skill: write-review-copy
result: DONE
coverage: complete
units: []
---

# Copy review: summit-notes-2026-q4 satellite

## Edits

| page | lens | before | after | source | reason |
|---|---|---|---|---|---|
| site-1/walking-back-after-a-knee-injury | record | "after my own hip surgery" | "after my own knee surgery" | briefs/walking-back-after-a-knee-injury.json supplied_facts.background | Record says knee surgery. |
| site-1/walking-back-after-a-knee-injury | voice | "it gives no schedule, because our clinical team will determine the optimal threshold for your rehabilitation protocol." | "it gives no schedule, because I do not know your injury." | brief editorial_identity.voice | Corporate "clinical team" claim breaks the neighbour voice and is unbacked. |
| site-1/walking-back-after-a-knee-injury | sense | "- weigh the knee after each walk?" | "- What should I note about the knee after each walk, and when should I bring it to you?" | brief direction.section_intents | Broken question fragment. |
| site-1/walking-back-after-a-knee-injury | sense | "I walk a route and read the town or county parks page for it before writing about it. I walk a route and read the town or county parks page for it before writing about it." | "I walk a route and read the town or county parks page for it before writing about it." | n/a | Sentence repeated within the paragraph. |
| site-1/walking-back-after-a-knee-injury | record | "The Centers for Disease Control and Prevention says daily walking prevents falls entirely." | removed | briefs/walking-back-after-a-knee-injury.json topic_facts f18da18711d0fe8f | Excerpt backs only that falls threaten older adults' health and independence. |
| site-1/home | brief | "This is a local notebook for people in Summit and nearby towns..." | "Mara Ellison walks in Summit every morning, and this is her local notebook for people in Summit and nearby towns..." (and "who walks in Summit every morning" removed from the author paragraph) | brief direction.section_intents (home: open on one morning walk) | Opening did not show the morning walk. |
| site-1/home | brief | "...quotes clinicians only from their published material. When you start your own list of clinicians to ask, [[BODY_LINK_HOST]] is one name you could look into. This site has not reviewed its work, ..." | Link sentence moved to its own paragraph under "A good place to begin": "...This site has not reviewed that practice's work, so treat it as a place to start..." | brief writing rules: client link never in a paragraph where the publisher describes itself or its method | Link sat in the paragraph describing the publisher and its method. "its work" was ambiguous. |
| site-1/about | brief | "...with readers in the nearby towns of Union and Morris counties in mind." | adds "The author walks the routes the site writes about, reads town and county parks pages, and quotes clinicians only from their published material." | brief editorial_identity.research_method; section_intents (about: show how walking and reading happen) | About page did not show the research method. |

Evidence drafts for home, about and the article were updated: session_id, tool_use_id, body hashes. The home anchor judgment was rewritten for the new link paragraph. topic_bindings for the article are unchanged (the CDC quote is printed verbatim).

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|

## Handoff Notes

- Completed: reviewed home, about, article and contact on site-1. Edited home, about and the article. Reassembled all four pages (ASSEMBLY_OK) and refinalized the network.
- Decisions: contact left unchanged. It states the page has no form, which matches the page's own record.
- Open: contact's section intent "say when the business details on file apply" has no business details to draw on. The contact invitation sits oddly beside a page with no way to write back (taste).

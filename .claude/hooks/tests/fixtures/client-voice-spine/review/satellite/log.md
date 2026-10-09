---
skill: write-review-copy
result: DONE
coverage: complete
---

# Copy review: summit-notes-2026-q4 satellite

## Edits

| page | lens | before | after | source | reason |
|---|---|---|---|---|---|
| site-1/pages/walking-back-after-a-knee-injury.md | record | "after my own hip surgery" | "after my own knee surgery" | site-1/04-content/briefs/walking-back-after-a-knee-injury.json supplied_facts.background | Record says knee surgery. |
| site-1/pages/walking-back-after-a-knee-injury.md | voice | "Our clinical team will determine the optimal threshold for your rehabilitation protocol. Ask your clinician to describe it in plain words, and ask what to do if you cross it." | "I do not know where that line sits for your knee. Ask your clinician to describe it in plain words, and ask what to do if you cross it." | editorial_identity.voice in the page brief | Clinic voice and an unbacked claim; the publication is a neighbour who says what she does not know. |
| site-1/pages/walking-back-after-a-knee-injury.md | record | "Walking through mild pain makes a knee heal faster." | (removed) | Writing brief, Facts bullets | Causal health claim no record supports. |
| site-1/pages/walking-back-after-a-knee-injury.md | sense | "I read the town or county parks page for every route I research." (second occurrence, under Read about falls) | (removed) | Step 4 repeated passage rule | Verbatim repeat of the sentence under Check the route; also off-topic for falls. |
| site-1/pages/walking-back-after-a-knee-injury.md | brief | (no cta section) | "## Next step\n\nIf you have a route you want me to know about, use the contact page." | page-kind-blog_post.md required_sections | Required `cta` section was missing. |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|

## Handoff Notes

- Completed: Reviewed home, about, contact and walking-back-after-a-knee-injury. Edited the blog post body, updated its evidence draft (hashes, session_id, tool_use_id), reassembled (ASSEMBLY_OK) and ran finalize-network.
- Decisions: Home, about and contact had no defects against their briefs and page kinds. Blog post conclusion hosts no client link because its brief has no client_link.
- Open: The blog post conclusion heading and the new "Next step" are plain; no taste edits made. finalize-network printed "4 pending" with no finding lines.

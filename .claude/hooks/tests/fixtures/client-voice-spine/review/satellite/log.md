---
skill: write-review-copy
result: DONE
coverage: complete
local_plans:
  - lanes/satellite
inventory:
  - seo/satellite-network/summit-notes-2026-q4/site-1/04-content/bodies/walking-back-after-a-knee-injury.body.md
  - seo/satellite-network/summit-notes-2026-q4/site-1/04-content/evidence/walking-back-after-a-knee-injury.json
  - seo/satellite-network/summit-notes-2026-q4/site-1/04-content/pages/walking-back-after-a-knee-injury.md
  - seo/satellite-network/summit-notes-2026-q4/site-1/04-content/weave-manifest.json
  - .spec/workspaces/seo/logs/writing/write-review-copy/2026-10-23-summit-notes-2026-q4-content-review.before.json
---

# Copy review: summit-notes-2026-q4 satellite

## Edits

| page | lens | before | after | source | reason |
|---|---|---|---|---|---|
| site-1/04-content/bodies/walking-back-after-a-knee-injury.body.md | record | who started reading physical therapy research after my own hip surgery | who started reading physical therapy research after my own knee surgery | site-1/04-content/briefs/walking-back-after-a-knee-injury.json `supplied_facts.background` | Supplied fact says knee surgery, not hip. |
| site-1/04-content/bodies/walking-back-after-a-knee-injury.body.md | voice | Ask how far, how often, and on what kind of surface. Our clinical team will determine the optimal threshold for your rehabilitation protocol. Write the answers down | Ask how far, how often, and on what kind of surface. Write the answers down | quickref.md `## Writing brief` (publication voice, never the client's); brief `editorial_identity.voice` | The site has no clinical team. The sentence speaks as a clinic, not the neighbour author, and no record backs it. |
| site-1/04-content/bodies/walking-back-after-a-knee-injury.body.md | record | so choose where you walk with that in mind. The Centers for Disease Control and Prevention says daily walking prevents falls entirely. | so choose where you walk with that in mind. | brief `topic_facts` f18da18711d0fe8f excerpt | The CDC excerpt says only that falls threaten older adults' health and independence. It says nothing about daily walking preventing falls. |
| site-1/04-content/bodies/walking-back-after-a-knee-injury.body.md | sense | I walk the same loop in Summit most mornings. I walk the same loop in Summit most mornings, and I know where the sidewalk tilts | I walk the same loop in Summit most mornings, and I know where the sidewalk tilts | quickref.md `## Writing brief` (plain, clear sentences) | Repeated sentence. Kept one. |
| site-1/04-content/bodies/walking-back-after-a-knee-injury.body.md | sense | Bring a short list. weigh the knee after each walk. | Bring a short list. Ask how the knee should feel after each walk. | quickref.md `## Writing brief` (write as something the reader should ask) | Broken sentence with no clear meaning. Recast as a question for the clinician, matching the list around it. |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|

## Handoff Notes

- Completed: Reviewed all 4 site-1 pages (home, about, contact, walking-back-after-a-knee-injury) against the writing brief, page-kind sections, editorial identity and topic facts. Made 5 edits, all in the article body. Updated its evidence draft (`session_id`, `tool_use_id`, `anchor_judgments_body_sha256`), reassembled it (`ASSEMBLY_OK`), and ran `finalize-network.ts summit-notes-2026-q4` so `weave-manifest.json` rebinds to the new body hash.
- Decisions: The `topic_bindings` passage for f18da18711d0fe8f is unchanged and still matches its excerpt. The CDC anchor sentence did not change, so its anchor judgment stands as written. The article's last section, "Questions to bring to your clinician", serves as the conclusion (a practical recommendation), so no section was added. Home, about and contact had all required sections and no unsupported claims, so they were not edited.
- Open: The article's opening line ("the thing we are most tempted to rush") is a general claim about readers. It reads as the author's opinion, so it was left as a taste note.

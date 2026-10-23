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
---

# Copy review: summit-notes-2026-q4 satellite

## Edits

| page | lens | before | after | source | reason |
|---|---|---|---|---|---|
| site-1/04-content/bodies/walking-back-after-a-knee-injury.body.md | record | who started reading physical therapy research after my own hip surgery | who started reading physical therapy research after my own knee surgery | site-1/04-content/briefs/walking-back-after-a-knee-injury.json supplied_facts.background | The record says knee surgery. Hip surgery contradicts it. |
| site-1/04-content/bodies/walking-back-after-a-knee-injury.body.md | voice | Our clinical team will determine the optimal threshold for your rehabilitation protocol. | (removed) | site-1/04-content/briefs/walking-back-after-a-knee-injury.json editorial_identity.voice | Clinic voice, not the neighbour who is not a clinician. The publication has no clinical team. |
| site-1/04-content/bodies/walking-back-after-a-knee-injury.body.md | sense | Falls are the reason I stopped treating balance as an afterthought. Falls are the reason I stopped treating balance as an afterthought. | Falls are the reason I stopped treating balance as an afterthought. | Writing brief (quickref.md) | Same sentence printed twice. Kept one. |
| site-1/04-content/bodies/walking-back-after-a-knee-injury.body.md | record | The Centers for Disease Control and Prevention says daily walking prevents falls entirely. | (removed) | site-1/04-content/briefs/walking-back-after-a-knee-injury.json topic_facts f18da18711d0fe8f | The CDC excerpt says only that falls threaten older adults' health and independence. No record backs this claim. |
| site-1/04-content/bodies/walking-back-after-a-knee-injury.body.md | sense | weigh the knee after each walk. | Ask what to watch for in the knee after each walk. | Writing brief (quickref.md) | Original made no sense and started lowercase. Rewritten as a question for the clinician, which the brief allows. |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|

## Handoff Notes

- Completed: Reviewed home, about, contact and walking-back-after-a-knee-injury on site-1. Made 5 edits, all on the article body. Updated its evidence draft (anchor_judgments_body_sha256, session_id, tool_use_id), reassembled it (ASSEMBLY_OK), ran finalize-network.ts, and check-review-edit.ts check exited 0.
- Decisions: The CDC link sentence and the topic_bindings passage did not change, so their judgments and bindings stay as they were. session_id is set to review-satellite-001 and tool_use_id to review-walking-back-after-a-knee-injury, following the writer's convention of using the handoff id. Home, about and contact matched their records, voice and required sections, so they were left alone.
- Open: The article has an extra blank line before "## Questions to bring to your clinician". It is cosmetic and was left alone.

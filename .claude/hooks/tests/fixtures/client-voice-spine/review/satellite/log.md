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
  - .spec/workspaces/seo/logs/writing/write-review-copy/2026-10-09-summit-notes-2026-q4-content-review.before.json
---

# Copy review: summit-notes-2026-q4 satellite

## Edits

| page | lens | before | after | source | reason |
|---|---|---|---|---|---|
| site-1/bodies/walking-back-after-a-knee-injury | record | I started reading physical therapy research after my own hip surgery. | I started reading physical therapy research after my own knee surgery. | site-1/04-content/briefs/walking-back-after-a-knee-injury.json:32 | `supplied_facts.background` says knee surgery. Hip surgery has no record. |
| site-1/bodies/walking-back-after-a-knee-injury | voice | Our clinical team will determine the optimal threshold for your rehabilitation protocol. Ask your clinician to describe it in plain words, and ask what to do if you cross it. | Ask your clinician where the line is between ordinary soreness and a sign to stop. Ask them to describe it in plain words, and ask what to do if you cross it. | site-1/04-content/briefs/walking-back-after-a-knee-injury.json:28 | The publication is a neighbour who walks, not a clinic. "Our clinical team" speaks as a provider the site is not, and the jargon breaks the plain voice. The rewrite keeps the ask-your-clinician step. |
| site-1/bodies/walking-back-after-a-knee-injury | sense | Before each walk, write the date, the place, how long you were out, and how the knee felt afterward. | After each walk, write the date, the place, how long you were out, and how the knee felt afterward. | .claude/skills/write-satellite-content/kit/quickref.md "Writing brief" | Time out and how the knee felt afterward can only be written after the walk. |
| site-1/bodies/walking-back-after-a-knee-injury | record | It gives you something specific to show your clinician. Walking through mild pain makes a knee heal faster. | It gives you something specific to show your clinician. | .claude/skills/write-satellite-content/kit/quickref.md "Writing brief" | A general outcome claim with no backing fact. The brief bans claims about causes and outcomes that supplied facts do not back. It also contradicts the page's ask-what-should-make-you-stop advice. Removed. |
| site-1/bodies/walking-back-after-a-knee-injury | sense | I read the town or county parks page for every route I research. There is a page on [preventing falls among older adults](https://www.cdc.gov/falls/) worth reading. | There is a page on [preventing falls among older adults](https://www.cdc.gov/falls/) worth reading. | .claude/skills/write-satellite-content/kit/quickref.md "Writing brief" | The parks-page sentence repeats the route section word for word and has nothing to do with falls. Link sentence and target unchanged. |
| site-1/bodies/walking-back-after-a-knee-injury | brief | (no cta section after Conclusion) | ## Send me a route / If there is a route in Summit you would like me to walk and check, use the contact page. | .claude/skills/write-satellite-content/subroutines/targeted/page-kind-blog_post.md:21 | The blog_post page kind requires a `cta` with a restrained next step. The page ended without one. The new CTA uses only the site's own route invitation and contact page. |

The edited body was reassembled (`ASSEMBLY_OK walking-back-after-a-knee-injury 1b6f4438...`). The evidence draft `session_id`, `tool_use_id`, the CDC anchor judgment ids and `anchor_judgments_body_sha256` now belong to this review session. `claim_bindings` stay empty because no number changed. `finalize-network.ts summit-notes-2026-q4` rebound `weave-manifest.json`.

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|

## Handoff Notes

- Completed: Reviewed all 4 site-1 bodies (home, about, contact, walking-back-after-a-knee-injury) against the `## Writing brief` section of the writer quickref, each brief's `editorial_identity` and `supplied_facts`, and the page-kind subroutines. Made 6 edits, all on walking-back-after-a-knee-injury. Home, about and contact needed no edits. Titles, the home `[[BODY_LINK_HOST]]` sentinel and all dilutor link targets are unchanged. `check-review-edit.ts check` exits 0.
- Decisions: The "Our clinical team" sentence was logged under voice, not record. Its defect is the speaker, and the replacement asks the reader's own clinician. The missing blog CTA was treated as a brief miss because the quickref says the page's job comes from its page-kind subroutine, and that subroutine lists `cta` as required. Review session ids are `session_id: review-satellite-001` and `tool_use_id: write-review-copy:walking-back-after-a-knee-injury`, following the writer's handoff-id and skill:slug pattern. finalize printed `4 pending` from the batch-lane sync. That reflects `_content-manifest.yaml` unit statuses that were already pending before this review, and this review did not change them.
- Open: About uses the heading "From the community" for the author bio. It meets `community-mention`, but a plainer heading would fit the voice better. In the knee post, "walk it once without any plan to finish" may read as advice to try an unchecked route. Consider tying it to the clinician's limits. `08-review/findings.json` shows a pass verdict from before these edits, so the next verify phase should recheck the edited page.

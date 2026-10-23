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
| site-1/04-content/bodies/walking-back-after-a-knee-injury.body.md | record | who started reading physical therapy research after my own hip surgery | who started reading physical therapy research after my own knee surgery | site-1/04-content/briefs/walking-back-after-a-knee-injury.json supplied_facts.background | Background says knee surgery. Hip contradicts the record. |
| site-1/04-content/bodies/walking-back-after-a-knee-injury.body.md | voice | Ask how far, how often, and on what kind of surface. Our clinical team will determine the optimal threshold for your rehabilitation protocol. Write the answers down | Ask how far, how often, and on what kind of surface. Write the answers down | Writing brief (voice is the publication's, never the client's) and editorial_identity.voice | Clinic-voice sentence with no backing record. The site has no clinical team. |
| site-1/04-content/bodies/walking-back-after-a-knee-injury.body.md | sense | Falls are the reason I stopped treating balance as an afterthought. Falls are the reason I stopped treating balance as an afterthought. | Falls are the reason I stopped treating balance as an afterthought. | Writing brief | Same sentence printed twice in a row. |
| site-1/04-content/bodies/walking-back-after-a-knee-injury.body.md | record | The Centers for Disease Control and Prevention says daily walking prevents falls entirely. | (removed) | briefs/walking-back-after-a-knee-injury.json topic_facts f18da18711d0fe8f | The only CDC excerpt says falls threaten older adults' health and independence. Nothing backs walking preventing falls. |
| site-1/04-content/bodies/walking-back-after-a-knee-injury.body.md | sense | weigh the knee after each walk. | Ask what to check in the knee after each walk. | Writing brief (write unbacked advice as something to ask) | Broken sentence with no capital and no meaning. Rewritten as a question for the clinician to match the list. |
| site-1/04-content/bodies/home.body.md | sense | I am Mara Ellison, a retired middle-school science teacher. I walk in Summit every morning, and after my own knee surgery I began reading | I am Mara Ellison, a retired middle-school science teacher. After my own knee surgery I began reading | Writing brief | "I walk in Summit every morning" already opens the page. Repeat within the page removed. |
| site-1/04-content/bodies/about.body.md | brief | it belongs here. (no research section) | it belongs here. ## How it researches The site walks the routes it writes about, reads town and county parks pages, and quotes clinicians only from their published material. It is written by Mara Ellison, a retired middle-school science teacher who walks in Summit every morning and began reading physical therapy research after her own knee surgery. | page-kind-about.md required_sections `how it researches`, briefs/about.json editorial_identity.research_method and supplied_facts | Required section was missing. Author facts the brief carries were never spliced. |

Evidence drafts for home, about and the article now carry session_id `review-satellite-001` and the new `anchor_judgments_body_sha256`. No link sentence changed. The article's single topic binding still matches its printed passage. All three pages print `ASSEMBLY_OK`, and `finalize-network.ts` rebound `weave-manifest.json`.

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|

## Handoff Notes

- Completed: Reviewed home, about, contact and walking-back-after-a-knee-injury on site-1. Made 7 edits across home, about and the article. Contact needed none.
- Decisions: The topic_focus sentence appears on home, about and contact. Each page kind requires stating it, so it was kept. The home "does not offer medical advice" line and the article "I am not a clinician" line were left as written since assembly accepts them.
- Open: The article opening ("the thing we are most tempted to rush") is a general claim in the author's voice. It reads as opinion, so it was left for the editor's taste.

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
| site-1/walking-back-after-a-knee-injury | record | since my own hip surgery I have read a lot | since my own knee surgery I have read a lot | site-1/04-content/briefs/walking-back-after-a-knee-injury.json supplied_facts.background | The record says knee surgery, not hip surgery. |
| site-1/walking-back-after-a-knee-injury | record | Every knee injury is different, and I do not know yours. | I do not know your knee. | quickref.md Writing brief | General claim about injuries that no record backs. Narrowed to what the author can say. |
| site-1/walking-back-after-a-knee-injury | record | Write the answers down. I have found that I forget half of what I am told in the room. | Write the answers down so you have them after the appointment. | site-1/04-content/briefs/walking-back-after-a-knee-injury.json supplied_facts | Personal anecdote that supplied_facts does not back. |
| site-1/walking-back-after-a-knee-injury | sense | I read town and county parks pages before I send anyone out. Walking back after an injury often means thinking about balance, too. | Balance keeps coming up in what I read about walking back after an injury. | quickref.md Writing brief | The parks sentence repeats the previous section. The balance sentence was a general claim, now written as what the author read. |
| site-1/walking-back-after-a-knee-injury | voice | Our clinical team will determine the optimal threshold for your rehabilitation protocol, so I send readers to the | I cannot judge yours, so I send readers to the | site-1/04-content/briefs/walking-back-after-a-knee-injury.json editorial_identity.voice | Clinic voice ("our clinical team") on a publication voiced by a non-clinician neighbour, and an unbacked claim. |
| site-1/walking-back-after-a-knee-injury | sense | Once you are walking, weigh the knee after each walk so you have something specific to report at your next visit. | Once you are walking, note how the knee feels after each walk so you have something specific to report at your next visit. | quickref.md Writing brief | "Weigh the knee" makes no sense. Also moved out of the balance paragraph (it sat on a stray indented line) into the conclusion. |
| site-1/walking-back-after-a-knee-injury | record | Walking through mild pain makes a knee heal faster.. | (removed) | quickref.md Writing brief | Unbacked claim about recovery outcomes, and possibly harmful advice. |
| site-1/walking-back-after-a-knee-injury | brief | (no conclusion section) | ## Before your next walk / Take the questions above to the person who examined you before you plan a route. Once you are walking, note how the knee feels after each walk so you have something specific to report at your next visit. | .claude/skills/write-satellite-content/subroutines/targeted/page-kind-article.md | `the conclusion` is a required section with heading and practical recommendation. The body had none. |
| site-1/home | sense | Summit Movement Notes is for people in Summit and nearby towns who want to keep moving as they age. The notes cover three things: walking routes, recovery after injury, and what to ask a clinician. The scope is everyday movement, injury recovery and balance for adults in Union and Morris counties. | Summit Movement Notes follows three threads: where to walk, how to get moving again after an injury, and which questions to take to a clinician. It is written for adults in Summit and the nearby towns of Union and Morris counties, and it covers balance too. | site-1/04-content/bodies/about.body.md (Why this site exists, What it covers) | Repeated the about page's site-reason and scope sentences nearly word for word. About keeps them because its page kind requires them. |
| site-1/home | sense | I am Mara Ellison. I am a retired middle-school science teacher, and I began reading physical therapy research after my own knee surgery. I am not a clinician | I am Mara Ellison. I am not a clinician | site-1/04-content/bodies/about.body.md (Why this site exists) | Background sentence repeated the about page. About keeps it as its page kind splices `background`. |
| site-1/home | sense | I walk the routes I write about, read town and county parks pages, and quote clinicians only from their published material. I say so when I do not know something. | I say so when I do not know something. (joined to the Who writes it paragraph) | site-1/04-content/bodies/about.body.md (How it researches) | Research-method sentence repeated the about page word for word. About keeps it as its required `how it researches` part. |
| site-1/about | sense | This site is a local editorial site for people in Summit | This is a local editorial site for people in Summit | quickref.md Writing brief | "site is a ... site" reads badly. |
| site-1/about | sense | Curious, specific about places, and honest about what it does not know. | The notes try to be curious, specific about places, and honest about what it does not know. | quickref.md Writing brief | The sentence was a fragment pasted from the voice field. |
| site-1/contact | sense | the other pages on the site hold the coverage: walking routes, recovery after injury, and what to ask a clinician. | the other pages on the site hold the rest of the coverage. | site-1/04-content/bodies/about.body.md (Why this site exists) | Repeated the site-reason list already on home and about. |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|

## Handoff Notes

- Completed: Reviewed all 4 site-1 pages (home, about, walking-back-after-a-knee-injury, contact). Made 14 edits to the bodies. Updated the evidence drafts with this session's id and the new `anchor_judgments_body_sha256`, and the article's CDC anchor judgment because its sentence changed. All 4 pages printed `ASSEMBLY_OK`, and `finalize-network.ts summit-notes-2026-q4` exited 0.
- Decisions: When a passage repeated across sibling pages, about kept it because the about page kind requires site_reason, topic_focus, research_method and background, and home or contact was reworded. The article's CDC link stays in the balance section. The article now ends with its own conclusion section. It hosts no `[[BODY_LINK_HOST]]` because the article brief has no `client_link`. "I am a retired science teacher" in the article lead-in is kept: it narrows "middle-school science teacher" and stays true.
- Open: The home, about and contact calls to action all send readers to their clinician in similar words. That is a taste point, not an exact repeat. The contact invitation quotes the voice field ("a neighbour who walks every morning and reads too much about knees") in the third person. That is a taste point for the writer.

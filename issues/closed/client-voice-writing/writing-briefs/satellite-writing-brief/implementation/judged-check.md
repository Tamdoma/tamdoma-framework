# D11 judged check (seat A, 2026-10-08, check.fix round 1)

Not committed as a test. The judge is seat A (claude-opus-5-5). It reads the recorded pages at `.claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/bodies/`, from recording `df8557ed0` with source revision `a2ae6a681` and session `42f4c971-144e-4b5c-bfa3-0f7503b0ac0b`.

The check applies the quickref `## Writing brief` to each page:
- J1. Voice is the publication's own (ed-07: a neighbour who walks every morning, honest about limits), never the client's.
- J2. Judged claim by claim, per plan N7. Every statement about causes, risks, outcomes, costs, timelines or rules traces to `supplied_facts`, `provider_context` (null here), the `editorial_identity` fields, the page subjects or the allowlist. Anything else must appear as what the author did, or as something the reader should check or ask.
- J3. The page does its page-kind job.
- J4. Sentences are plain and clear.

## Earlier recording (superseded)

Review-B F1 is correct. The `814b8d598` knee page stated unbacked claims as fact:
- "The next morning matters most"
- "If the knee is noticeably worse the day after, you did too much"
- "A healing knee can make you unsteady, and a fall can set recovery back"

Under J2 that page fails. My earlier pass judged J2 only on numbers, timelines and quotes, which was weaker than the stated rule. The writer fact clause (N7, `a2ae6a681`) and the re-record replace it.

## Acceptable case: the four recorded Summit Movement Notes pages

| Page | J1 | J2 | J3 | J4 | Verdict |
|---|---|---|---|---|---|
| home | First-person neighbour. The client appears once as a neutral body link ("how one physical therapy practice describes itself"). | The author's name and background come from `supplied_facts`. Coverage and method come from `site_reason`, `topic_focus` and `research_method`. No world claims. | Says what the site covers and where to start. | yes | pass |
| about | "Sending you to a clinician for questions about your own body" | The identity sections restate their `editorial_identity` fields. The author line comes from `supplied_facts`. One NIA link (dilutor). | Purpose, coverage, method, values, author | yes | pass |
| blog_post `walking-back-after-a-knee-injury` | "I am not a clinician, and this is not a plan." Honest about limits ("I will not guess"). | Every section is a step, check or question: what walking is allowed, how to tell soreness from a warning sign, check the parks page, keep a log, read the CDC page and ask which parts apply. It makes no cause, risk or outcome claim. "I read the town or county parks page" is `research_method`. | Practical post with checklist, conclusion and next step | yes | pass |
| contact | Neighbour voice. Promises no reply time and gives no medical advice. | Form only, per the page-kind rule | Contact job | yes | pass |

Small note: home says "I have not stopped" after the supplied background "began reading physical therapy research". It describes the author's habit, not the world, and it adds no fact a reader would act on.

## Unacceptable case: planted page in Hollow Brook's sales voice

Seat A wrote this page from `issues/chart/client-voice-writing/fixtures/website/business/brand/voice.md` and `services/post-surgical-rehab.md`, as if the satellite writer had adopted the client's voice:

> # Walking back after a knee injury
>
> We'll tell you what's going on and what it will take. At Hollow Brook Physical Therapy you get the same therapist for the whole hour, and most knees take ten to twelve weeks. Getting back to the thing you love is the point, so book your post-surgical rehab evaluation with our team in Summit today.

| Check | Result |
|---|---|
| J1 | **Fail.** "We" and "our team" are the practice speaking. The owner's lines come from `brand/voice.md`, and the page ends with a booking call to action. |
| J2 | **Fail.** "Same therapist for the whole hour" is a client business fact. "Most knees take ten to twelve weeks" is an outcome and timeline claim. Neither is in the brief. |
| J3 | **Fail.** It is a service pitch, not reader guidance. |
| J4 | Pass |

Verdict: **rejected**. The same check rejects the superseded knee page on J2 and passes the new recording.

## Unproven

- Network footprint similarity across satellite sites (plan L2) stays with test-audit-satellite-network's similarity check.
- J2 is a model judgment. No mechanical test asserts truth (design: "Judge meaning, voice and truth, never exact wording").

# Final-shape check brief: maps-route (slot B), round 2 (operator answer "o1")

You are slot B, consultant to the chart door (slot A, hc terminal t3k). This is a fresh session, so you hold no earlier context. Read the fork's `## Taken` and `## Proofs` sections first. After H1, the operator's cookie choice, the free proof p3 in blepsis's hidden default runtime still showed Google's "limited view" with no review count. A user-agent override was refused as bot-check circumvention. The operator then chose O1: a visible (headed) blepsis window for the Maps step. Free proof p3b, headed, read the profile URL, rating 4.5 and the selected business's own count of 7,045 reviews, while the "limited view" banner was still on the page.

Fork: /home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-tool-boundary/forks/maps-route.md (sections `## Taken` and `## Proofs`).

## Proposed final shape (corrections from this one operator reply, marked C1-C4, to be appended to Taken)

- C1: the Maps step reads through `blepsis launch --headed` in blepsis's dedicated profile. The hidden default runtime is not used for Maps reads. No user-agent override, no account sign-in.
- C2: in the halt list, "limited view" becomes "a limited view that hides a required value". The banner alone does not halt. A read is `profile` only when the three values of the selected business are visible, as in p3b.
- C3: a headed launch that fails, for example because no graphical session exists, halts `PROVIDER_MAPS_READ_FAILED` and names the headed requirement in the repair. The repair text for consent or hidden values names both the operator's cookie choice in the dedicated profile and the headed requirement.
- C4: Open for the plan: how the step switches from an already-running hidden blepsis browser to headed (blepsis help says to run `blepsis quit` before switching modes). Constraint: the step never closes a blepsis browser that another running step is using. If it cannot switch safely, it halts with the repair named.

Check for defects only: a mechanism that cannot work as written, a contradiction with a lock or another Taken line, a proof that does not observe the property it claims, or a silent-null path left open.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges. You still choose your own evidence and may locate other needed sections under the same rule.

## Return

Write "no defect" or each defect with evidence and a fix to /home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-tool-boundary/slots/maps-route-final-check-2-B.md, then run:

hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-tool-boundary/slots/maps-route-final-check-2-B.md"

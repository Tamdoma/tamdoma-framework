# Fog notes A

Written 2026-11-11 by the door before reading B's notes. Evidence tier is better-than-training (inspected code and recorded figures, 2026-11-11). Lines marked (agent) came from a read-only fact agent. Lines marked (A) were read by the door. Skill paths are under `.claude/skills/`.

## F1 Paid proof per leaf

Position: five paid runs in four leaves. The rest prove their property with no model stage.

Recorded figures:

- One `write-satellite-batch` session, sonnet 5.5 high, 4 pages: USD 0.5177 (`.claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/meta.json`, agent).
- One satellite copy review, `write-review-copy`, opus 5.5 medium: USD 0.6769 including its parent session (`.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/meta.json`, agent). Other recorded review sessions: USD 0.568 and 0.67 (`issues/closed/client-voice-writing/copy-review/copy-review-step/implementation/report.md`, agent).
- No recorded cost for a single repair, chrome or display dispatch (agent).

Per leaf:

- P1 #584: no model input changes. Free.
- P2 one brief construction: the repair brief content changes (assigned dilutors today are `[]` in a synthesized repair brief). The property is that prep and repair build the same brief for one unit. A script proves it. Free.
- P3 remedies in the repair brief: the repair writer's input changes in shape and place. Property under test is model behavior: the writer repairs from the brief's remedy. One real repair dispatch on fixture content. Paid. Transport Taken binds it.
- P4 chrome label: the word rule goes, the cap is printed from code. One real chrome repair dispatch. Paid. Intended-rule Taken binds it. Chrome create is the prep session, a far larger run, and is proven on the real builder for free.
- P5 display and design text from one owner: the words stay, the delivery changes (once, not twice or by reference). Property is delivery, proven on the real builder. Free.
- P6 writer guidance once, citation text corrected, hub text: the page writer's instructions change in meaning. One real create dispatch whose units cover a ranked page and a hub page. Paid.
- P7 three refusals retired: the property is that the script accepts a page it refused. Hand-written pages prove it. Free.
- P8 unknown names: the proof is the leaf. Two review runs, one on a created page and one on a repaired page, each with a planted name and a legitimate name. Paid.
- Slug leaf: no model input changes. Free.

Sum by recorded figures: 3 writes at 0.52 and 2 reviews at 0.68 is USD 2.92. That fits USD 3 with no retry. One retry in any leaf breaks the cap.

Pick: ask the operator at the handoff review for a per-leaf bound of one run plus one retry, about USD 6 for the chart, inside N1's USD 15. Nothing is recorded as spent in this session so far. Cost: a larger number than the operator said. Alternative: keep USD 3 and write each grant with no retry, so a failed run ends the leaf's attempt and comes back to the operator.

Rejected: dropping P4's paid run. The operator was told in round 4 that 1a gets one real run.

Rejected: one shared proof run for all leaves. No leaf depends on another, so no leaf's branch holds the others' text.

## F2 Regrowth

Position: nothing new is added.

- A value printed from the owner's export has no second copy to drift.
- Prose in one included file can be copied again by a later change. The only thing that would stop that is a new checker, and the Taken decisions and the operator's direction rule that out.
- What already exists: the door's standing design line "Writer and checker share one rule definition" applies to every later leaf at charting and review.
- Each leaf's own proof is delivery "once" on the real builder, which fails if that leaf leaves a second copy in a file the route includes.
- The word-for-word guard `check-design-instructions.ts --check-subroutines` goes only with the copies it guards (scope Taken).

Residual risk accepted: a later change pastes a rule into a second file that is not on a proven route. It shows up as the same class of report, and the fix is a deletion.

## F3 #584 boundary

Facts:

- Three scripts hold the rule, not two. `arch-discover-providers/scripts/build-providers.ts` `expectedEvidenceProviders` and `validateProviders` accept the tail (A). `arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` (near "evidence is not exactly one finite-number entry per provider name") has its own copy: evidence for exactly the providers with a non-null criterion, and a null rating legal only for a recorded `no_listing` or zero reviews (A). `write-satellite-content/scripts/content-weaver-contract.ts` `validateDossierGeography` wants evidence for every name and sorts the whole order (A).
- Readers of the dossier loader: `prepare-briefs.ts`, `verify-network.ts`, `check-home-display.ts`, `workflow/scripts/record-fixture-weave.ts` (A grep).
- Downstream of the load: `prepare-briefs.ts` and `verify-network.ts` `rankedDataRows` read `ranking.order` by name. `assemble-page.ts` runs `checkRankedList` over a window of `ranking.order`, by name and rank, with no number per item (A). The `ranking_evidence` binding fails for a provider with no entry, so a stated rating for an unrated provider is refused (A). `dossierNumberSet` iterates evidence only (A grep). The renderer does not read ranking order or evidence (A grep).
- So a writer can print an unrated provider at its true rank with no number and pass. A writer who states a number for it is refused.
- Recorded intent: `issues/closed/fork-tool-boundary/providers-maps-read/plan.md` "count 0 + null rating builds (count-0 profile reads are recorded, ranked nullTail, drawable)" and its review "an unranked provider tails order and enters only topn_list.providers, not provider_review slices" (agent). Who decided is not recorded in the lines read.
- No writer text says how to present an unrated provider (agent, `page-kind-topn_list.md`).

Position: P1 proves three things.

1. One shared function holds "which providers must carry evidence, and what order is valid", with three callers: the producer, the sitemap generator and the content contract. Each keeps its own error name.
2. The real producer output for a city with an unrated provider loads through `loadProvidersDossier`, and prep writes its briefs on a fixture seed with one unrated provider.
3. A hand-written ranked page that prints the unrated provider at its true rank with no number passes assembly and verify, and the same page with a rating stated for it is refused.

Negatives kept: a rankable provider without evidence fails, a wrong order fails, and a null rating with reviews counted fails where it fails today.

Outside P1: how the writer words an unrated entry. That is judgment. No new instruction line and no new check.

## F4 Split

Position: the slug change is its own leaf, a ninth. It touches `assemble-page.ts` and `finalize-network.ts`, its proof is the real finalizer with an old and a new draft, and it changes no writer text. P7's three retirements sit in `content-weaver-contract.ts` and carry mandatory wording to delete. P6 is text.

P1 to P8 stay. No leaf waits on another. Known overlaps are files, not dependencies: P3, P6, P7 and P8 all edit the `targeted/repair-*.md` files and `ITEM_KIND`.

One open point for B: P3 turns `ITEM_KIND` into typed records with remedies, while P7 and P8 delete codes from it. Whichever merges second rebases. Neither needs the other's output to prove its own criterion.

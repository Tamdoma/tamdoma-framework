# Map C: form-copy-stance (#549)

Read 2026-11-04. Locks honoured: 3a (remove the formula at the producer contract, no new model judge, truthfulness stays), 5a (no client .spec edits).

## Cause in one line

`contact_form_fact` hands the writer the sentence "messages are not delivered" as a fact to splice, so writers state it; the thank-you validation line reads as "claim no delivery"; the design worker reads every body (site-design.md "Read the sitemap... every page body under bodies_dir") and mirrors the stance into template notes. No lane names "what the form does" as off-topic. #474 (contact-vendor-line) was the same mechanism one step earlier.

## Forks

- F1 Producer removal depth. O1 delete the `contact_form_fact` emission in prepare-briefs.ts, the "Inputs to splice" line and the fact sentence in page-kind-contact.md, and the three pinning tests, but keep the optional schema key. O2 also delete the schema key. Pick O1. Reason: assemble-page.ts validates every brief against page-brief.schema.json with `additionalProperties: false` (assemble-page.ts validateBriefSchema, line ~314), and repair briefs spread the stored prep brief (#440 plan D4), so O2 halts `BRIEF_SCHEMA_INVALID` on the next repair of any live network's contact page. Cost of O1: one dead optional key until briefs are regenerated. Later: O1 invites someone to re-emit the key; the test in prepare-briefs.test.ts should flip to assert absence on the contact brief, which closes that.
- F2 What replaces the fact. O1 a topic-silence rule: the contact body, headings and `meta_description` say nothing about whether a message is sent, delivered, stored, read or answered and nothing about what the form does or does not do, plus the kept prohibitions (never "no form", never "sent/received/answered"). O2 prohibitions only. Pick O1. Reason: a prohibition list names the topic and writers write around it (the observed pages are exactly that); naming the topic as out of bounds is the only wording that removes the class. Cost: wording only. Later: the invitation still needs the form ("use the form below" is fine, "we reply within a day" is a delivery claim); the rule must say the invitation may point at the form and may not promise what happens after.
- F3 Thank-you validation line. O1 rewrite "The confirmation claims no delivery, receipt, or reading" as "does not say a message was delivered, received or read, and does not say it was not; it says nothing about what the form did". O2 delete the line. Pick O1 (truthfulness stays, lock 3a). Cost: direction-instructions.test.ts only checks `/noindex/` for thank_you, so no test change. Later: the openings "converged on one shape" per intake; cross-site judge already covers that (verify.md Judge section), nothing extra.
- F4 Design templates. O1 one instruction line in site-design.md beside SITE_PACKAGE_CONTACT_FORM: the contact and thank_you templates carry field labels, a submit label and bindings, and no sentence about what the form does; the renderer owns the form's action. O2 also a mechanical rule in site-design.ts refusing any literal sentence (the SITE_PACKAGE_TEXT_REPEAT normalizer, 4+ words with end punctuation) in contact/thank_you templates. Pick O1 now. Reason: the source the design worker copies from is the body, which F2 removes; O2 would refuse legitimate lines ("Fields marked * are required.") and fail every saved live package on its next save pass. Cost of O1: nothing mechanical catches a recurrence. Later: if it recurs after F2, O2 is the next step and should be scoped to sentences, not labels.
- F5 Review lanes. O1 sharpen verify.md Judge line "never narrates the writer's drafting inputs... or drafting constraints" to name "what the contact form does or does not do" as such a constraint. O2 leave review alone. Pick O1. Reason: it is an existing judge, not a new one (lock 3a), and the fix is five words; the lane passed 20 pages because the rule did not name the case. Cost: none mechanical; the judge is a session. Later: a single-site stance finding routes as cross_site_copy_review, which is the only finding type the judge has; acceptable because the observed failure was network-wide.
- F6 Live network. O1 no framework action; the operator's workaround already landed. O2 a regenerate step. Pick O1 (5a, and F1-O1 keeps old briefs valid).

## Practitioner notes

- The "no action attribute" rule is a package rule; site-dist.ts says the renderer emits `action=<contact>/thank-you`. So the browser does send a request. "Nothing is sent" was false as well as off-topic; the silence rule is the only truthful stance.
- Test touch list: prepare-briefs.test.ts 596-617 (flip to absence), contact-no-reply.test.ts 187-196 (assert the silence rule, drop the exact-sentence assertion), direction-instructions.test.ts line 57 `contact: [/contact_form_fact/]` (replace with the silence-rule pattern). contact-no-reply.test.ts runs livePrepRun over a fixture network, no model; minutes.
- No external operation. No proof call beyond `bun test` on those three files plus site-design.test.ts if F4 touches site-design.ts (it should not under O1).
- Pitfall: page-kind-contact.md is the one copy of the rule for create and repair renders (contact-vendor-line leaf); edit it once, do not add a repair-side copy.
- Pitfall: `meta_description` lives in the evidence draft, not the body; a rule that says "body" leaves 18 of 20 meta descriptions uncovered. Name it.

## Evidence

- Operator: INTAKE.md observation and workaround, 2026-11-04.
- Better-than-training (inspected): prepare-briefs.ts briefJson spread line 975; page-kind-contact.md whole file; page-kind-thank_you.md Validation; site-design.md lines 47, 66, 70; site-design.ts 175, 526-527; site-dist.ts 292-305; assemble-page.ts 68-69, 314-315; page-brief.schema.json line 6 and 123; verify.md Judge section line 59; tests named above; issues/closed/satellite-design-lane/contact-form-fact brief and plan D2, D4; contact-form-copy and contact-vendor-line briefs.
- Model-knowledge: writers treat a named "fact" input as content to print; a prohibition on X draws prose about X.

## Fog

- Renderer 1.14.0 is not in this checkout (renderers/ stops at 1.9.2 here), so I could not read how the form posts; a POST to a static thank-you route may 405 on the host, which would make the page broken in fact, not only in copy. Out of this chart's scope but changes what "truthful" copy can say about the thank-you page.
- The rendered-review unit rules were not readable (test-audit-satellite-network has no units/ folder; only prep and verify phases). Whether that lane could ever judge copy stance is unknown.

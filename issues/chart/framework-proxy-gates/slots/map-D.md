# Map D: framework-proxy-gates

Prefixes: `S/` = `.claude/skills/`, `A/` = `S/dev-build-astro/`, `I/` = `issues/`. Code read at HEAD 5de547004a (2026-11-17). Five Haiku readers did the reading. I spot-checked 35 cited lines and all matched. No check was run.

Result: 7 groups have a recorded refusal now (P1, P2, P3, P4, P6, P10, C6). Only 3 of them are sourceless proxies (P1 unbound-unit, P3 checks 10, 12, 13, C6). The other 4 have a named source and the refusal is a plain bug in it.

## E: evidence, one line per item

- E1 P1: yes. #643, #644, #645 open, 2026-11-16, korvat. `I/seeds/643-check-extracted-entries-js-reports.md:12` "The data is correct", `645-…:19` save not run, `645-…:38` residue accepted. Same class closed five times before: #278, #288, #448, #449, #455.
- E2 P2: yes. #658, #659 open, 2026-11-17. `I/seeds/658-…:38` "Blocking strict gate on 332 correct sections", `659-…:38` "no data fix can clear".
- E3 P3: yes for checks 10, 12, 13 only. #647 open, 2026-11-17, `I/seeds/647-…:12` and `:39` (residue). Check 8 is already fixed at HEAD (fc2581f596). Checks 9, 11, 17, 24: none (17 was #483, closed, fixed 70d69f067f).
- E4 P4: yes for checks 2, 3 only. #656 open, `I/seeds/656-…:12,37`. Same class before: #167, #247 closed. Checks 1, 4, 18 and data granularity: none.
- E5 P5: no. None. Check 7 is skipped in the blocking gate (`A/verification-gates.json:39` passes no `--mockup-path`).
- E6 P6: yes, the ambiguous-root rule only. #641 open, 2026-11-16, `I/seeds/641-…:31,33`.
- E7 P7: no. None.
- E8 P8: no. #170 closed and fixed (7f923efb71). It was analytics detection, not the lifecycle regexes.
- E9 P9: no. None. #536 and #596 say the rule was too lax.
- E10 P10: yes. #635 open, 2026-11-14, `I/seeds/635-…:12,27`. Earlier: #318, #319, #559 closed.
- E11 P11: no. #554, #566 closed and delivered. Audit error: the `Source:` line and the "of " form are exemptions (`S/write-satellite-content/scripts/content-weaver-contract.ts:917,1153`).
- E12 P12: no. None. #535 was the COPY_BOUND accept path, delivered.
- E13 P13: no. None. See M7 for two corrections to the pending step.
- E14 P14: no. One refusal, ruled bad data (`I/chart/pool-smell-freeze/CHART.md:7`).
- E15 P15: no. The THIN_READ cited from #650 was a prep gate in arch-create-wireframe. It is removed and its leaf merged 2026-11-17 (`I/open/serp-wireframing/wireframe-skill-revamp/state.yaml:2`). No record names `ia-plan.ts`.
- E16 P16: no. None. E17 P17: no. None. Records say those checks were too lax (#282, #285, #310).
- E18 P18: no. #557 broken-relation closed 2026-11-04. The suffix rule stays in `candidate-binding.js`, which S1 touches, so the touch rule covers it. `'local-area'`: none.
- E19 C1: owned, leaf judgment-unit-close. E20 C2: off route. E27 C9: owned, operator lesson pass.
- E21 C3: no. #674 body says "No record yet shows this path produced a check that blocked valid work."
- E22 C4: no. None. It only warns in the default profile (`.claude/hooks/infrastructure/validation-profile.ts:50`), so "blocks the write" is outdated.
- E23 C5: no. None. E25 C7: no. None. E28 C10: no. None.
- E24 C6: yes, but only in merged leaves, no open issue. Three correct guidance rewrites went red on prose pins: `I/closed/sameness-contracts/writer-part-lists/review-B.md:79` (2026-11-03), `I/closed/sameness-contracts/earned-rank/implementation/report.md:83` (2026-11-03), `I/closed/home-about-formula/writer-move-duties/implementation/report.md:53` (2026-11-04). Red rows: `I/merge-attempts.jsonl:668,670,696`. The audit's cited evidence (#650 item 2, #115, #640) does not contain these.
- E26 C8: no. The humanizer refusals were delivered 2026-11-13. Nothing on the design audit.

## M: material forks

- M1 What "recorded refusal now" means.
  - O1 (pick): an open record, and the refusing code is unchanged at HEAD. O2: any record ever. O3: open issues only.
  - Reason: O2 pulls in P8, P11, P14, P18, which is the sweep the signposts gave up. O3 drops C6, where the same mechanism refused three correct edits in two days.
  - Cost: none. Pitfall: C6 has no open issue. Q1 removes it.
- M2 Proxy or bug. t126's split treats all six groups as proxy removal.
  - Finding: #643, P2, P4, P6 and P10 each have a named source. Their refusals are bugs in that source.
  - O1 (pick): five leaves S1 to S5 for the open issues. #635 and #656 go as ordinary issues. O2: t126's six groups.
  - Rejected O2: its groups 3, 4 and 6 have no recorded refusal (E9 to E17, E21).
- M3 P1 coverage. The text match is `sourceFitsValue` in `synthesize`, not `auditCoverage` (`A/scripts/check-extracted-entries.js:209`, exit at `:1040`). Tier: code read plus unverified intake.
  - O1 (pick): the script prints unmatched units as evidence and stops failing on them. The finalize session records one choice per page in the log it already writes.
  - O2: match against the whole page's stored text. Rejected: `645-…:15` names units "which the data correctly does not store".
  - O3: accept one more stored shape. Rejected: five closed rounds already did that.
  - Keep as function checks: blank-shown, missing-unit, unresolved-ref, placeholder-target, binding-missing.
  - #643 is a bug, not a proxy: the action marker set holds only `formspark` (`S/design-create-compositions/scripts/lib/candidate-binding.js:122`).
  - Pitfall: dropped copy passes. Removed by naming the surviving catcher in the design, as the operator required on 2026-11-11 (`I/chart/writer-checker-rule-source/forks/check-reduction.md`, Taken).
- M4 P2 field names. Not a sourceless pin. Names come from a schema (`S/_shared/schemas/section-shape-contract.ts:90,138,155`) with a real consumer (`A/scripts/generate-emdash-block-map.ts:138`).
  - The bug: two naming authorities. `A/kit/contracts.md:357` takes required fields from `binding.shown` (component prop names) and collections from the shape names.
  - O1 (pick): the binding is the one authority. `shownFieldErrors` already checks it resolves and is not blank (`A/scripts/lib/composition/section-contract.js:264-273`). Drop the name-keyed test at `:278` where a binding exists.
  - O2: keep the shape names and call #658 an extraction defect. Rejected: both lists stay and the next component with other prop names fails again.
  - Cost: the emdash block map must read names through the binding. Pitfall: #659's lists are empty in the data file. Removed by a declared external source on the section, checked to exist. Without the declaration, blank stays a failure.
- M5 P3 checks 10, 12, 13. Source-text regexes on model code (`A/scripts/lib/architecture/rendering-checks.js:90-93,440`).
  - Check 10 fails the framework's own prescribed code (`A/libraries/content-separation-patterns.md:459`). The exception exists only in prose (`A/libraries/prohibitions.md:156`).
  - O1 (pick): remove 13, because the `markdown-leak-dist` gate measures the built page (`A/verification-gates.json:44`). Print 10 and 12 as non-blocking evidence.
  - O2: add an exemption comment. Rejected: one more text marker like `// plain-text`. O3: leave and accept residue. Rejected: `647-…:39`.
  - Pitfall: truncated content ships. No dist gate in `verification-gates.json` measures paragraph coverage. The design names the catcher or states the gap.
- M6 P6. Keep the root tag match (the library HTML is the literal reference). The bug is `ambiguous root` (`A/scripts/verify-mockup-fidelity.js:357`).
  - O1 (pick): the built root must match one specimen. O2: forbid several specimens in the contract. Rejected: 11 of 12 had identical roots, and states are design content.
- M7 P10 and P13, no leaf.
  - P10: keep. The operator kept `unknown_proper_noun` as a script refusal on 2026-11-11 because a repaired page gets no truth review. #635's cause is data: topic-facts stores a hostname where the publisher name belongs (`635-…:57`). Ordinary issue.
  - P13: `WORD_FLOOR = 4` is an exemption (`S/_shared/libraries/network-text/index.ts:626,1098`). Dropping it adds refusals, so it leaves the pending step. The file cited as the reason for 22 (`measure-header-offsets.ts`) does not exist.
- M8 C6. Delete the prose pins in five satellite test files. Keep assertions on structured fields and behavior.
  - Example pins: `S/write-satellite-content/test/contact-no-reply.test.ts:26`, `chrome-label-context.test.ts:277`.
  - `keyword-intent.test.ts` has no sentence pin. It leaves C6.
  - Rejected: fixing each pin when it fires. That is what the three merged leaves did.

## S: proposed leaves, destination framework

- S1 extraction-coverage-evidence. Sources: #643, #644, #645. Blocked-by: none.
  - Delivers: `check-extracted-entries.js` exits on function findings only. Unmatched units print as evidence. A declared provider action resolves.
  - Done 1: on the three stored shapes from #644 and #645, the script exits 0 and lists the units. Proof: own test.
  - Done 2 (model choice): the finalize session decides per page whether the data carries the writer copy, on the printed list plus the writer and data files. It records choice and reason in the finalize log. The script checks the record exists and the reason is not blank. The reviewing seat reads it on a run the leaf makes anyway. No paid call.
  - Done 3: `action=shopify-cart-add` passes when its provider is declared. Open for the plan: where that declaration lives.
- S2 section-field-authority. Sources: #658, #659. Blocked-by: none.
  - Done 1: a section whose bound props resolve non-blank passes `composition-coverage` whatever its data key names. Done 2: a section with a declared external item source passes with an empty list, and fails without the declaration. Done 3: the emdash block map still builds from the same composition. Proof: own tests.
- S3 architecture-source-checks. Sources: #647. Blocked-by: none.
  - Done 1: the overflow code from `content-separation-patterns.md` passes the architecture gate. Done 2: check 13 is gone and a raw markdown field still fails `markdown-leak-dist`. Done 3: checks 16, 18, 19 do not fail before page assembly, so #647 closes whole. Proof: own tests.
- S4 fidelity-state-specimens. Sources: #641. Blocked-by: none.
  - Done 1: a wrapper with several state specimens passes when the built root matches one. Done 2: a root that matches none still fails. Proof: own test.
- S5 satellite-prose-pins. Sources: none. Blocked-by: none. Waits on Q1.
  - Done 1: rewording a guidance sentence in the five instruction files leaves `test:satellite-content` green. Done 2: the structured and behavior assertions in those files still run. States unproven: nothing mechanical checks the guidance wording after this.
- Outside the chart: #635 (topic-facts publisher name), #656 (the kit 404 template breaks the kit's own checks 2 and 3, verified at `A/subroutines/finalize/page-assembly-finalize.md:117-129`).

## Q: operator only

- Q1 C6 has refusals on record only in merged leaves. Count it now (S5), or wait for a new report?
- Q2 Your 2026-10-16 rule says you decide every change to what blocks. Approve by name: `unbound-unit` becomes evidence (M3), check 13 removed, checks 10 and 12 become evidence (M5), the name-keyed `SECTION_FIELD_EMPTY` dropped where a binding exists (M4).
- Q3 #635 is the fourth open-or-closed report against `unknown_proper_noun` since 2026-10-20. Keep it as you decided on 2026-11-11 and fix the data (my pick), or reopen?
- Q4 C3 and #674 have no blocked run on record. Does it join this chart anyway, as the intake allows?
- Q5 P13: name a source for the 22-character label cap and the 3-line display cap, or drop them.

## Limits

- Every open report is marked "Unverified intake" and was written from an installed snapshot, not HEAD. All dev-build-astro evidence is one build (korvat).
- Not verified: whether paragraph coverage runs on the dev-build-astro route (M5), and whether the emdash block map can read through the binding (M4).
- One reader found a likely live false warning in C4 (a section whose only line starts with `**` or a number). No record exists, so it is out of scope under D3.

# Resolver guidance prose tests

Case: resolver-missing-outputs review B, 2026-09-30.

Evidence: handoff-resolver.test.ts:1887 duplicates the provide_output guidance sentence and line 1948 asserts complete byte equality. The current implementation passes. A harmless wording change would fail the parity rows despite preserving the workflow. This remains a Nit, with no current functional failure.

Learning: validate structured next-step fields and the required guidance meaning. Reserve exact text checks for commands, numbers, and fixed references that execute literally.

## writer-move-duties review B, 2026-11-04

Case: at head 02cfae2d35fbf155fa043a23ba9813aabdc528a1, direction-instructions.test.ts:106 stores the complete section-plan sentence in SECTION_PLAN_LINE and the new home/about tests require that wording. Equivalent instructions sourcing the plan from direction.section_intents would fail those assertions. The current prose meets the brief and the suite passes, so this remains judgment Nit N1.

Evidence: issues/open/home-about-formula/writer-move-duties/review-B.md and implementation/check-b-current-instructions-1793802882065-3543768.log, 32 pass and 0 fail. No current behavior defect or new issue was established. This case repeats the existing learning about testing literal interfaces mechanically and reviewing prose meaning.

Transferred 2026-11-25 to /home/ivan/.akrogon/releases/4325f9ce566c5d8588f84b7a214422e1dffe62a0/skills/chart-issues/assets/standing-design.md § Standing design lines "A script decides only what has one right answer" at release 4325f9ce566c5d8588f84b7a214422e1dffe62a0, approved by Ivan Juras

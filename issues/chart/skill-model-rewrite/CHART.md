# Chart: skill-model-rewrite

## Destination
Contradictions, stale facts and wrong facts in the skills are fixed, each in its own evidenced commit, with all existing tests passing. The bulk rewrite for Opus 5.5 and Sonnet 5.5 is dropped (operator 2026-10-05, after round 11).

## Forks taken
- Target (operator 2026-10-04): 20-30% smaller with no information loss, modernised for Opus 5.5 and Sonnet 5.5, is acceptable. Evidence: slots/proto-arch-create-ia/report.md.
- Contradictions (operator 2026-10-04): every contradiction found inside a skill is fixed, not kept. Each needs the correct side chosen.
- No personal approvals (operator 2026-10-05): the operator gives standing approval. No step in this process waits for an operator answer.
- [Conservation and proof](forks/conservation-proof.md) (operator 2026-10-05, rounds 1-2): every proposition stays, no-loss beats the percentage, independent diff audit loop until clean, 3+3 runs on the named set with scripted judges, a new IA checker for the pilot.
- [Scope](forks/scope.md) (operator 2026-10-05, round 3): skills, `_shared`, `_principles` and the authoring surface are rewritten. Blueprints and workflow docs are reference only. Client-facing text and descriptions stay byte-stable. Stale facts are fixed in their own sourced commits from one operator-approved list.

- [Contradictions](forks/contradictions.md) (operator 2026-10-05, rounds 4-6): scan before each rewrite, evidence first, then a scored judge agent, ties by count. One commit per row before the base commit. No personal operator approval anywhere. Tests change only in fix commits under scripted red-green proof. C10 settled.
- [Protected text](forks/protected-text.md) (operator 2026-10-05, round 7): frontmatter blocks byte-stable, full per-skill register checked by count or hash, reader snapshot and findings compare. Two silent readers and the fake-passing and size-sensitive tests are fixed in code leaves first under a four-part proof. No protected text or skill file moves in rewrite commits. Subcommands (the `routes:` map, the `!` inject lines and the subroutine files routes name) are never touched (operator amendment).
- [Leaf shape, pilot and order](forks/leaf-shape.md) (operator 2026-10-05, round 8): subcommand files frozen in content, about 35% of text, size reported on eligible text. Units grouped by eligible size up to about 200K, workers with parents. A prep leaf then a rewrite leaf per unit. Tooling handed off early from `issues/chart/skill-rewrite-tooling/`. Auditor must find 90% of the prototype's known losses before rollout past the pilot.
- [Model style and rule set](forks/model-style.md) (operator 2026-10-05, round 9): modernise is a no-loss dense rewrite plus a ban on the patterns Anthropic's 5.5 pages name. Emphasis words byte-stable. Steps, pseudo-code, checklists, examples and negations keep their form. One body for both models, written so Sonnet follows it. G5, G7, G8 dropped. No reordering for compaction, rendered size gap carried to K11.
- [Shared text](forks/shared-text.md) (operator 2026-10-05, round 10): duplicates removed only inside one file. Shared files rewritten in any order as ordinary units, linked headings locked as register rows. No text moves between files.
- [Audit calibration](forks/audit-calibration.md) (operator 2026-10-05, round 11): the register's second checker is the prep leaf's check.review. Calibration passes at 90% of cases found and 80% of findings real. A third of the cases is held back for any rerun.

- Rewrite dropped (operator 2026-10-05, "o1"): no bulk rewrite. Reason: Anthropic says existing prompts work on 5.5 unchanged, no 5.5-harmful pattern exists in the skills (forks/model-style.md), and under rounds 1-11 the rewrite only shortens wording (estimate 10-15%, unmeasured) at about 110 leaves and 10M-55M tokens with a real risk of silent loss. Kept: contradiction, stale-fact and wrong-fact fixes, the tooling leaves that repair real tests and silent readers, the components verifier code leaf. Dropped: rewrite and prep leaves, IA checker, auditor calibration, taught-style leaf, `rewrite-proof-harness` (removed from issues/open by the operator), `model-run-harness` (left failed, not resumed). Forks above that govern only the rewrite (conservation-proof, protected-text register enforcement, leaf-shape, model-style, shared-text, audit-calibration) stay as record and bind no leaf. Contradiction rules (forks/contradictions.md) still bind fix commits.
- [Fix scope](forks/fix-scope.md) (operator 2026-10-05, round 12): written rows plus a re-scan of five sampled skills, about 70 rows, later finds become seeds. One issue, one leaf per skill or cross-skill row group, all parallel.
- [Components verifier field](forks/components-verifier.md) (operator 2026-10-05, round 13): the local-business check fires on any `SERVICE` page, with no homepage or industry condition and no handoff format change. Blocked-by L2.

## Open forks
None.

## Contradictions found (fix all)
Corrections from the map (B): C3 live templates use SECONDARY with 📄, not CUSTOM. C4 TYPE and pageType are separate columns. C6 and C7 may be two concepts (taxonomy vs URL depth, standard vs maximum). C9 may be intentional aliases, re-check after #122. More tensions: audit F14, F23, F29, F30, detection order (quickref vs business-scope). C1-C9 is not the full list.

arch-create-ia, from the prototype (report.md U1):
- C1 Policy pages FUNCTIONAL in one file, SECONDARY in another.
- C2 Pillar length 2,000-5,000 words vs 2,000-4,000.
- C3 About page has CUSTOM type with the 📄 icon in the templates.
- C4 Home is CUSTOM in PLB-4 but HOME in the checklist.
- C5 business-type says "Step 1", SKILL.md says Step 2.
- C6 Two e-commerce depth tables differ.
- C7 E-commerce max depth "3, exception 4-5" vs "3, max 5".
- C8 B2C nav last item differs between two files.
- C9 arch-create-analytics-config `default` and `plan` routes list the same subroutines (SKILL.md:157,163). Found in fork-context-size direct-mode round (slots/direct-C.md M2).
- C10 pageType has three forms: CUSTOM/SECONDARY/TYPE in `kit/contracts.md:135-137`, lowercase `*-page` in all five architecture templates (31 rows). Blocks the IA checker's pageType rule (slots/ia-check-B.md IC1, ia-check-C.md I1).
- C11 Four of five tracked canned files in `write-satellite-publish-cadence` no longer match their prompt template hashes. `test/run-fixture.ts:105` regenerates before checking, so it never fails. The real pin is `workflow/scripts/fixtures/satellite-update-replay/fixtures-verify.test.ts:75-78` (slots/protected-C.md V6, protected-rebuttal-B.md D7).

## Stale facts found (fix per forks/scope.md 5a)
- S1 `rel="next"`/`rel="prev"` called a Google signal: `arch-create-ia/libraries/ecommerce-ia-guide.md:227,237-238`, audit check `test-audit-technical-seo/subroutines/validation/ecommerce-seo-validation.md:190`, blueprint `workspaces/website/blueprints/ecommerce-website.md:691,1033`. Source: Google Search Central pagination page, updated 2025-12-10.
- S2 "duplicate content penalty" as a reason: `arch-create-ia/libraries/product-page-guide.md:21`. Source: Google SEO Starter Guide, updated 2025-12-10.

## Fog

## Off route
- Full `framework:verify` baseline on main (operator 2026-10-05): not run. Rewrite-era need. Each fix leaf instead treats a check already failing at its own base commit as not its own, and the akrogon merge check runs `framework:verify`.
- Per-skill test commands: resolved into each fix leaf design (blocking checks plus the skill's package scripts and unwired tests).
- Rendered size above the compaction keep limit (forks/model-style.md 6b) and unused-looking text records (forks/contradictions.md round 5, 2a) were carried to K11, which ended with the rewrite. Seed if wanted.
- Silent frontmatter readers return empty or drop data instead of failing: `hooks/infrastructure/skill-registry.ts:297-306`, `subroutine-registry.ts:150-152,169-175`, `skills/_shared/scripts/context-build.ts:69-72`, `check-batch-reads.ts:39-51` (forks/protected-text.md 2a). Separate seed, not this chart.

## Territory map
2026-10-05, slots/map-merged.md (A,B,C blind maps, B ledger audit, rebuttals in section 6). Main facts:
- 5.3 MB of markdown, 92 skills. Pins already name Opus 5.5 (78) and Sonnet 5.5 (14). Model and effort stay unchanged.
- No test runs a model. 55 skills have no test folder. The prototype lost 30 facts and 14 checklists with every test green.
- Code parses body text. One parser fails silently (`render-ready-core.ts:56-77`).
- Batch workers do not get the parent SKILL.md body automatically.
- #122 leaves have landed on main `852bf22ef` (checked 2026-10-05).
- Real saving on the pilot under the no-loss rule: about 15% (probe 6a), not 20-30%.
- Anthropic says existing prompts "should perform well without changes" on 5.5. The 20-30% target is the operator's.

Handed off 2026-10-05

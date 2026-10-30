# Slot B final-shape findings, round 1

## F1. C3/C4 omit a test that requires the deleted exemption

**File:** `.claude/skills/write-satellite-content/test/reader-focused-copy.test.ts:159`.

**Evidence:** Better-than-training, source and executed baseline, 2026-10-29. The test “the mechanical floor heading exemption stays unchanged” explicitly requires `A markdown heading or section-root display title (conventional interface labels).` in both the shared rule and verify.md. C3 deletes that phrase, so editing only the proposed instruction files leaves this test inconsistent. The adjacent test also requires the unique reader-useful method/source heading allowance. Ran the existing heading/framing group with pinned Bun: 3 pass, 0 fail. This is baseline evidence, not a test of the proposed edits.

**Fix:** Include this test in the same leaf. Replace its obsolete requirement with checks for the intended judgment exemption policy and shared-rule/judge agreement. Keep the existing runtime heading exclusion from the prose-sentence floor unchanged, with its existing verify-network coverage. Retain the adjacent unique-heading allowance test and the legacy Source-line claim-binding test. No paid model call is needed for these checks. Update C2's description of the change size to include the test and the residual instruction in F2.

## F2. C3 leaves a top-N instruction asking for source lines

**File:** `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-topn_list.md:28`.

**Evidence:** Better-than-training, inspected 2026-10-29. Outside the citation-rule bullets, the rank-item rule says: “Put profile source lines and dilutor links outside rank-item lines, in intro or blurb prose.” C3 names removal from the citation rule and examples, so this separate instruction can survive and continue requesting the removed page-level form. C4.2 would still pass if checked only within the citation-rule paragraph.

**Fix:** In the same leaf, replace “profile source lines” with inline profile citations in explanatory prose, preserving the prohibition on profile/dilutor links inside numbered rank items. Extend C4.2 to cover every authoring instruction in the three page-kind subroutines, not only their citation-rule bullets. Check the injected top-N writer context for the same consistency. Preserve legacy body fixtures used to prove parser compatibility rather than rewriting them merely because they contain Source lines.

## F3. C4.1 forbids an exemption C3 explicitly preserves

**Files:** `issues/chart/archetype-templates/slots/archetype-templates-final-shape.md`, C3 and C4.1; `.claude/skills/write-satellite-content/subroutines/shared/cross-site-copy-rule.md`, Exempt matches.

**Evidence:** Better-than-training, inspected 2026-10-29. C4.1 says neither rule “exempts authored body headings,” while C3 preserves the exemption for a “unique, reader-useful heading about a ranking or review method or the site's sources.” That heading can be an authored body heading. A literal reading of the done-criterion conflicts with the intended retained allowance.

**Fix:** State that neither rule gives authored body headings a **blanket** exemption merely because they are headings. Explicitly retain the narrow unique reader-useful method/source allowance, section-root display-title exemption, and repeated-heading/pattern finding rule. This makes the acceptance criterion consistent without changing the selected mechanism or requiring a model-quality claim.

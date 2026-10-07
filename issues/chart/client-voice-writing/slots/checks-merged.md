# Checks fork: merged view (A merge of checks-A view, checks-B.md, checks-C.md), 2026-10-07

A view built independently from: content-quality phase local-business-website.md:53-58, test-content-quality/SKILL.md:1-40, test-verify/SKILL.md:92-110 (writing route already runs content-writing-coverage and proper-noun-consistency), advance-phase.ts:375-391, Copyhackers Seven Sweeps.

## Frame
Checks are sensors on page copy. Today's sensors measure form and feed L3 through advance-phase.ts:385-388. The wanted sensors (sense, truth, voice) do not exist. The consumer's last run had zero violations, three depth advisories, and ran twice (consumer report.md:7-13) (C).

## Agreed
1. Delete `content-quality-check` in LBW, NBW, ECOM. Its kept checks move into the writing gate `content-writing-verify` (test-verify route `writing`), which already owns coverage and proper-noun-consistency and already writes repairs to write-batch (A,B,C).
   - Cost removed: one opus dispatch, one handoff, one repairs resolution, one L3 entry per failure (C F Q1-P, B F2). Measure tokens, minutes and repair rounds in each lane's acceptance run (B F2).
   - Breakage to carry: phase declarations, flow, index, PCC rows (LBW:53,493,510,1489 and NBW/ECOM) (B F3), phase-decomposition-rules.test.ts:149-172,227-232 (C), patterns.md:82-84 (C), fixtures move with kept scripts (C). Derive phase lists from YAML in the same change (C Q5-1).
   - Depends on gate-run-receipts (criterion 4, brief.md:13), now in implement (A,B,C).
2. Humanizer and paragraph rule families leave the writing lanes with the phase. Remove writing invocations, never pass rules=[] (rule-loader.ts:11 loads all). Delete paragraph-structure.yaml with its dead contract_source. Shared humanizer packages stay for changelog and backlink consumers (A,B,C).
3. Remove the methodology-word check and its prep pair (meta-jargon-core.ts, meta-jargon-prohibitions.json, extract-unit-specs.md:117,308,398). It blocks legitimate words like "SEO" for an SEO client and forces benefit rewrites Wiebe rejects (B F5, F14, C Q2-1, A). This reverses the scope-merged note calling it a truth sensor (B F5).
4. Remove depth floors and target_word_count pressure. Keep spec-index helpers source checks still use (B F8, C Q2-4, A).
5. Keep and move proper-noun validation into the writing route next to proper-noun-consistency (A,B,C).
6. Keep structure (frontmatter page_type/slug/route, section markers, heading roles, METADATA delimiter, manifest bindings) and coverage (IA sections with real non-placeholder copy). Remove sentence and paragraph shape requirements, not these fields (A,B,C). Hero hook, value proposition and CTA stay under composition and hero locks.
7. Research file checks run at the research skill's exit: every entry has URL, date, source tag and bucket, and the snapshot matches the folder. Prep checks for usable quotes, not file existence, and halts for the operator when there are none (voice-voc 2a). No check compares copy against research, and no VOC coverage metric (A,B,C).
8. test-audit-deliverable writing.md loses its page-copy mechanics under scope 2a (density, geography, paragraph caps, evidence tables, scoring for absent patterns, writing.md:25-49,84, quality-criteria.md:42-46,64-69). It is used only in Direct and mini-blueprint routing (orchestrator.md, domain-routing.md, mini-blueprint-plan.md), never in a blueprint (A,C). Ad hoc copy audits use the same brief as the writer (B F17, C Q3-R1).

## Differences for the operator
- Q2 title keyword: remove the substring requirement now (A,B) vs keep it in test-verify until the SEO framework (C).
- Q2 meta description 160: remove the hard failure, Google Search Central says there is no fixed limit (A,B, developers.google.com/search/docs/appearance/snippet) vs carry it as one test-verify line until the SEO framework (C).
- Q2 render-ready: keep only real leaked-label detection judged by section purpose (B F11) vs keep the five-prefix script (C).
- Q3 nonsense and false-claim sensor:
  - 3a (A, B F13-F16): one read of the affected pages inside the writing gate, against the writer's brief, approved copy, voice.md, research and the fact sources. A finding blocks only when it names the passage, the conflicting source or brief line, and the correction. One automatic fix and one recheck of those passages, then anything left goes to the operator. Taste remarks are observations.
  - 3b (C Q3-P): one read in content-writing-finalize, report only. Findings go to Handoff Notes, never repairs.json. The operator decides fixes through the rewrite round.
  - Practitioner: Copyhackers Seven Sweeps (clarity, voice and tone, so what, prove it, specificity, heightened emotion, zero risk), copyhackers.com/edit-believability-sweeps-3-4, copyhackers.com/ai-prompt/how-to-use-chatgpt-to-edit, read 2026-10-07. Used as the reader's lens bounded to three questions: does it make sense, is each claim backed by a record, does it sound like the owner (C). Not seven mandatory checklist items (B F14).

## Rebuttals applied
- B removed from "no check compares copy against research". The reviewer uses supplied VOC provenance to catch invented quotes or competitor evidence presented as client proof. Phrase quotas and coverage metrics stay rejected (B R1).
- B's gate location is a changed position. B originally picked the deliverable audit and now favors one brief-aligned read inside the existing writing gate (B R2).
- 3a carries the Taken rule: a finding in approved copy goes to the operator with the text unchanged (B R3, voice-voc Q5-5a).
- Meta description 160: C drops its carry option. Remove the hard failure (A,B,C) (C R1). No longer a question.
- Title keyword: C keeps its position, the check already lives in content-writing-coverage.md:51,58 with a pinned failure code (C R2).
- Render-ready: the five literal labels (render-ready-prohibitions.json) and the taxonomy-particle heading rule (render-ready-core.ts:156-172) are separate. B F11 keeps leaked-label detection and removes taxonomy-prefix rejection (A,B). C keeps the script as is (C R3).
- C holds 3b: 3a is still L3 with a model sensor and a round cap (C R4). C accepts that a finding must name the passage and the conflicting source or brief line, or it is an observation.
- rule-loader.ts:11 loads every rule only when the selected list is empty (C R5).

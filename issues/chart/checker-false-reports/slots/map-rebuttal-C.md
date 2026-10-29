# Rebuttal C: checker-false-reports merged map

Disagreements only. Evidence checked 2026-10-28 on HEAD `867f672f9`; tiers as in map-C (T1 ran code, T2 read code, T3 field report in INTAKE, 2026-10-27).

## Header

Wrong, small: "B and C reproduced each one by running the real code (T1)" overstates C for #449. Map-C's #449 evidence was T2 code reading plus a T1 inventory probe (`buildInventory` showing link containers under the last heading); C never ran check-extracted-entries end to end on the two-link case. The #449 mechanism stands (B ran it, T3 field report), but C's tier for it is lower than the header claims.

## Evidence corrections

- E1: none.
- E2: none. C's claim was wrong; B and the code are right (`normalizeComponentPath`, scan-helpers.js:36-38, strips only backslashes and a leading `./`; T2 today).
- E3: none.
- E4: one wording correction with a consequence. check-extracted-entries does not discard only ref-binding misfits: it discards every `checkBinding` props-misfit finding (:932) and re-judges with its own literal pass (:979 onward) (T2 today). Same correction applies to the system-view line counting #455 as "one rule kept in two places": #455 is one shared `propsMisfit` called at two stages, with the later stage already discarding the earlier stage's verdicts and re-judging real values. That makes D5 a stage-gating change, not a deduplication, and it means the extraction side needs no change at all.
- E5: none.
- E6: none.
- E7: none. C missed the hooks:selftest proof home; A is right (package.json:8 runs the whole `.claude/hooks/tests` dir; composition-spine.test.ts uses checkBinding; T2 today).

## System view

Covered by the E4 correction above. Otherwise none.

## Decisions

- D1: none.
- D2: the merged cost line for O1 understates a concrete break. O1 as stated (stop the overwrite in `assignContainers`) creates new false reports: heading-target expansion in `resolveRefTargets` claims only units whose `container` equals the heading directly (binding-resolution/index.js:36-41), one level, and checkBinding's unbound-unit skip requires an unclaimed container (candidate-binding.js:1039). With link containers set to their paragraph, a heading-frag ref claims the paragraph but not its links, and the links then report as unbound-unit. T1 probe today (scratch, real `buildInventory` + `checkBinding`, binding `s#head` over a linked paragraph): current containers give zero findings; rewriting only the link containers to the paragraph gives `unbound-unit:s#link-1`, `unbound-unit:s#link-2`. So O1 is incomplete without transitive claim expansion in the shared binding-resolution library, a second shared change the merged map does not name. That flips C's pick to O2 (B): the fix stays inside `auditCoverage`, no claim semantics move.
- D3: none.
- D4: none on the merged statement. On the open fork, the "refuse `src/components/` as off-contract" option only works if refusal is a loud component-map error; refusal implemented as today's silent miss is the bug itself. Forms in the framework's own fixtures already vary (bare, components-relative, `components/...`, `../../components/...`; T2 grep today), and the reporting consumer's map uses the project-relative form (T3, INTAKE #453). Accepting the prefix in the one shared matcher is the cheaper correct read of a path that identifies the file unambiguously.
- D5: none (see E4 correction on mechanism).
- D6: one missing fact, both ways: data-extractor.ts already reads another skill's kit file at runtime (`ARCHETYPE_KIT_PATH`, :48), so A's runtime schema read is feasible, not a new pattern. C still does not pick it: the sink path is a schema `const`, so a literal plus a gate agreement test (the hooks contracts test already pins the const) catches divergence before release, and if the const ever changed, already-built consumer sites keep their committed sink at the old path, which a runtime read of the new schema would then miss anyway.

## Pitfalls

None.

## Final positions

- D2: O2 (B) — parse the paragraph's own links inside `auditCoverage`, inventory untouched; C withdraws O1 on the probe evidence above.
- D4 (`src/components/` prefix): accept it in the shared matcher (B); refusal without a loud map error is the current bug.
- D6 (path source): literal in the extractor plus an agreement test reading the schema const (B), matched as an exact project-relative path; runtime read rejected.
- Leaf split: A's 4 leaves — under D2 O2, candidate-binding is touched only by the #448+#455 leaf, so bundling by checker file removes all cross-leaf overlap in that file and saves two lifecycle cycles over B's 6.

# Slot B disagreement-only rebuttal

Basis: `map-merged.md` only for this round. Evidence below is retained from B's prior examination of HEAD `867f672f99e92e22e2489c2060563b73a6aecaf0`, dated 2026-10-28. No new source reads or measurements were made.

## Opening evidence attribution

**F1:** “B and C reproduced each one ... (T1)” misstates B's evidence tiers. Under B's definitions, T1 means a real CLI invocation and T2 means a real exported-function invocation. B's #452, #453, and #458 reproductions were T2. B's #455 composition failure was T2, with T1 evidence separately proving that the extraction CLI accepts a concrete object and rejects a string for that prop. This changes the attribution, not the defect findings. C's classifications are not assessed here.

Source: B's retained CLI/function invocation results, 2026-10-28.

## Evidence corrections

E1, E3–E6: none.

**F2, E2:** B did not directly invoke `findComponentMapEntryForFile`. B invoked Check 12 with the three declaration forms, then read the helper's implementation. Check 12 currently does not call that helper, so its runtime failure cannot establish the helper's behavior. Attribute the helper conclusion to **T3**, `rendering-checks.js:289` and `scan-helpers.js:normalizeComponentPath`, 2026-10-28. The conclusion remains correct: the helper does not match the reported project-relative prefix.

**F7, E7:** “every `.claude/hooks/tests/*.test.ts` runs under `hooks:selftest`” is too broad. The retained `package.json:8` command explicitly excludes `backlink-audit-spine.test.ts`, which has a separate test command. The composition and analytics test files relevant here do run under `hooks:selftest`, so the proposed proof homes remain valid. Evidence: **T3**, the previously read package scripts, 2026-10-28.

## System view

**F3:** “the fix landing in one (#448, #455)” implies a repair history not established for #455. Current code proves that extraction discards synthetic ref misfits and checks actual values, while composition judges the synthetic value. Describe that as inconsistent enforcement boundaries. Do not claim a previous fix landed in only one copy without history evidence.

Evidence: **T3**, `binding-resolution/index.js:80` and `check-extracted-entries.js:932–979`, 2026-10-28. B's **T1** valid-object/string-for-object extraction probes confirm the downstream behavior, not its history.

## Decisions

D1, D3, D5: none.

**F4, D2:** O2's placement in `auditCoverage` is insufficient for the stated order requirement. That function receives `direct` and `siblingDirect` sets. Matching paragraph links against covered inventory units in writer order does not prove their order or multiplicity in the extracted records. Both facts were already lost before the audit.

Keep O2's unchanged inventory, but establish paragraph coverage during `synthesize`, where the actual ordered values are available, then let the audit consume that coverage fact. Require the paragraph's own link pairs and separator-only remainder. Do not claim output order or multiplicity is proven by set membership.

Evidence: **T3**, `check-extracted-entries.js:synthesize` and `auditCoverage`; **T2**, B's inventory probe showing overwritten paragraph containment, 2026-10-28. No reordered-output reproduction was run, so the audit limitation is source evidence.

**F5, D4:** Accept the exact `src/components/` prefix as well as the existing component-relative and bare forms. It names the same component under the checker's known project root. Rejecting it leaves the reported consumer case unresolved. Normalize that prefix in the shared lookup instead of flattening paths to basenames. This is a design recommendation based on **T2** Check 12 path probes and **T3** helper behavior, 2026-10-28. It does not establish that the writer contract currently permits the prefix.

**F6, D6:** Prefer the exact project-relative literal plus a functional agreement test reading the schema const. Runtime schema loading adds a cross-skill file dependency to a deterministic census exclusion. The standing design explicitly permits a justified second copy with an agreement test. Preserve the producer path as authority without making every coverage run parse its authoring schema.

Evidence: **T3**, `config-schema.yaml:44`, `analytics-config-contracts.test.ts:427`, and the installed standing-design rule on shared definitions, 2026-10-28. The runtime dependency cost is a design consequence, not a measured failure.

## Pitfalls

None.

## Leaf split

None. Revise B's earlier recommendation to A's four leaves by checker ownership. Keep independently proven criteria within the combined leaves and no dependency edges between leaves.

Final position: D2 = O2, establish ordered coverage during synthesis; D4 = accept the exact `src/components/` prefix; D6 = exact literal plus schema agreement test; leaf split = A's four independent leaves.

# Design: binding-checks

## Binding decisions, verbatim

### checker-rules (issues/chart/checker-false-reports/forks/checker-rules.md)

#### Taken

A's picks under autopilot, 2026-10-28. No standing consultant dissent; B and C final positions match each pick.

- Q1: one scheme rule `^[a-z][a-z0-9+.-]*:\S` (case-insensitive) exported from candidate-binding.js; check-extracted-entries.js imports it and deletes `EXTERNAL_SCHEME_RE` (A,B,C). href, action and media props stay always-checked; `javascript:`, `data:` and unsupported real scheme tokens (e.g. `ftp:files`) stay rejected. Reason: removes the copy that let #288's fix miss the library. Rejected: patching the library regex only (two copies remain).
- Q5: `propsMisfit` shape judgments (object shape, array `itemFields`, scalar `tsType`) apply only to literal bindings in `checkBinding`; ref bindings keep membership, resolution, dangling, claims and shown checks; the extraction stage, which already judges real values, is unchanged (A,B,C; itemFields twin C). Reason: a ref carries provenance, not the projected value, so the earlier stage cannot judge shape. Rejected: a per-field binding form or object projector (new contract surface); a non-counting warning (residue stays).
- Q7: four parallel leaves by checker file, one issue holding all six sources, no blocked-by (A,B,C): binding-checks (#448, #455), link-paragraph-coverage (#449), architecture-gate (#452, #453), analytics-sink-skip (#458). Reason: candidate-binding.js is touched by one leaf only, and two fewer lifecycle cycles than one leaf per issue. Rejected: six leaves (B's map, withdrawn).

Ownership here: Q1, Q5; Q7 for the split. Excluded: Q2 (link-paragraph-coverage), Q3 (architecture-gate), Q4 (architecture-gate), Q6 (analytics-sink-skip).

### Correction after leaf review (A, 2026-10-28, from slots/leaf-review-B.md F8-F14 and leaf-review-C.md)

- Q5 scope restated (C): scalar `tsType` is in the literal-only gate and gets its own criterion cases.
- Red-first scope (B F8, C): only repaired false reports are shown red on the base; preserved negatives and already-passing forms stay green.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

- Both are bug fixes: the repaired false reports (criteria 1 and 4) and the single scheme definition (criterion 3) are shown red on the base and green after; the preserved negatives and controls in criteria 2 and 5 pass on the base and stay green (B F8).
- Writer and checker share one rule definition: the scheme rule has one definition (criterion 3); the extraction-stage shape judgment is the existing real-value check, not a second copy.
- Cheapest real boundary: `checkBinding` over `buildInventory` in a bun test under `.claude/hooks/tests/` (reached by `hooks:selftest`; composition-spine.test.ts and landing-composition.test.ts already call it this way), and the check-extracted-entries fixture runner (`test:check-extracted-entries`, in `framework:verify`) for the finalize path. No new runner or script.

## Leaf architecture

Owned surfaces: `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js` (`EXTERNAL_SCHEME`, `looksLikeRef`, `refValueResolves`, `propsMisfit` call in `checkBinding`, exports); `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` (`EXTERNAL_SCHEME_RE` removed, its uses in `checkLeafTargets` and `leafTargetVerdict` switched to the export (B F9)); tests in `.claude/hooks/tests/` and fixtures under `.claude/skills/dev-build-astro/test/check-extracted-entries/`.

State changed and its consumers:

- Scheme classification: consumers are `looksLikeRef` and `refValueResolves` (both inside `checkBinding`, reached by check-candidate-bindings.js and check-extracted-entries.js) and `checkLeafTargets` and `leafTargetVerdict` in check-extracted-entries.js (B F9). With `:\S`, "Dvojnica: muhara" in an href prop still fails in `refValueResolves` because it does not start with `/` (C's map), so href/action/media props stay always-checked.
- Shape gating: the misfit loop in `checkBinding` sees only resolved values; it needs the bound kind from `propBound` to skip shape for ref-bound props. Membership misfit (bound or shown prop missing from Props) is unchanged. check-extracted-entries.js already drops `props-misfit` from its synthesized-ref `checkBinding` call and re-judges through its literal `valueBinding` pass; that pass is unchanged and is the stage that judges real values.
- Other `checkBinding` callers (landing composition paths, hooks tests) see fewer `props-misfit` findings only for ref bindings. Open for the plan: list every `checkBinding`/`propsMisfit` caller and confirm none relies on ref shape misfits; any test that expected one is a false expectation, deleted with its reason.

Exclusions: link-only paragraph coverage (link-paragraph-coverage); per-field binding syntax; the binding-resolution library's value resolution (unchanged).

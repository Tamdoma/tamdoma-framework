# Design: analytics-sink-skip

## Binding decisions, verbatim

### checker-rules (issues/chart/checker-false-reports/forks/checker-rules.md)

#### Taken

A's picks under autopilot, 2026-10-28. No standing consultant dissent; B and C final positions match each pick.

- Q6: `extractDataFiles` skips exactly `src/data/analytics.public.json` (project-relative, not basename) with a reason naming the analytics contract, listed in `skippedFiles`; an unmapped real page JSON still halts `PAIRING_UNMATCHED_FILE`; an agreement test reads the sink `const` from arch-create-analytics-config config-schema.yaml (B,C; A switched). Reason: deterministic census, no cross-skill runtime read; built consumer sites keep the committed path. Rejected: reading the schema at runtime (A's map); census of page-map-named files only (drops the halt for unmapped page data); `*.public.json` pattern (one user).
- Q7: four parallel leaves by checker file, one issue holding all six sources, no blocked-by (A,B,C): binding-checks (#448, #455), link-paragraph-coverage (#449), architecture-gate (#452, #453), analytics-sink-skip (#458). Reason: candidate-binding.js is touched by one leaf only, and two fewer lifecycle cycles than one leaf per issue. Rejected: six leaves (B's map, withdrawn).

Ownership here: Q6; Q7 for the split. Excluded: Q1 (binding-checks), Q2 (link-paragraph-coverage), Q3 (architecture-gate), Q4 (architecture-gate), Q5 (binding-checks).

### Correction after leaf review (A, 2026-10-28, from slots/leaf-review-B.md F8-F14 and leaf-review-C.md)

- Q6 scope (B F14, C): the analytics rule matches only the exact path in the census tree; a same-named file elsewhere in the tree still needs a page-map entry. Runner fixtures prove status, halt code and skipped count; a direct bun test proves reason, named file and schema agreement.
- Red-first scope (B F8, C): only repaired false reports are shown red on the base; preserved negatives and already-passing forms stay green.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

- Bug fix: criterion 1 is shown red on the base and green after; criteria 2 and 3 are the consequential negatives.
- A kept second copy says why and has an agreement test: the literal path in the extractor names the analytics contract as its reason, and criterion 4 reads `container.public_id_sink.path.const` from `.claude/skills/arch-create-analytics-config/kit/config-schema.yaml` rather than a hand copy.
- Proof home, fixed (C): render-coverage runner fixtures (`validators:verify-render-coverage-fixtures`, in `framework:verify`) carry status, halt code and skipped count, as its `ExpectedFixture` already supports; a direct bun test under `.claude/hooks/tests/` (reached by `hooks:selftest`) over `extractDataFiles` and `pairDataFilesToRoutes` carries the skip reason, the named halting file and the schema agreement. The runner's expectation matching is not extended. No new script.

## Leaf architecture

Owned surfaces: `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor.ts` (`extractDataFiles`); render-coverage fixtures and their runner cases; the agreement test.

State relied on: when `src/data/_approved` exists, `extractDataFiles` walks only `_approved` and the sink is outside the walk; the skip matters only for the `src/data` root walk. The match is on the project-relative path, not the basename. `pairDataFilesToRoutes` in route-pairing.ts is unchanged and keeps its halt for every data file it receives.

Exclusions: moving the sink (fixed by the analytics contract); page-map-only discovery; any general ignore list.

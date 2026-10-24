# Overlap threshold (#306)

## Question

### Q1

What should the network-build audit do when `cross_site_content_overlap_threshold` still holds `RECOMMENDED_DEFAULT_PENDING_CALIBRATION`, given that no phase sets it and an in-flight network cannot edit its config without failing identity binding?

### Carries

- Whole-config hash binding: planner `network-plan.ts:525-533` hashes the whole config at plan time and halts `CONFIG_HASH_MISMATCH` on change; the audit re-derives the binding from the current config (`audit-core.ts:1682-1686`). So the reporter's workaround (hand-set 0.3 at network-build) only works on a config edited before init.
- Prior lock: no migration walk for existing configs (`issues/chart/satellite-network-operations/forks/config-migration.md:12-13`, operator 4a, 2026-09-13).
- Prior decision: content overlap keeps blocking authority while the DOM near-similarity metric is advisory (`issues/chart/satellite-network-simplify/forks/quality-proof.md:29` Q11; fixture case "content overlap is text-sensitive and retains blocking authority", `test/run-fixtures.ts:1526`).
- Documented rule under change: `kit/quickref.md:39` "Keep the recommended starts below as calibration inputs, not hidden runtime fallbacks"; `:45` content overlap "calibration required".
- Operator value from the report: 0.3 (workaround in #306).
- Autopilot: A answers, recorded as A's pick.

## Findings

- Halt at `audit-core.ts:349-350` runs in every mode, but the value is used only by the network pairwise step (`:1858`, `pair()` at `:1866` with `>`). Per-site mode halting on it is a defect under every option.
- Schema default is the placeholder (`satellite-network-config.schema.json:721-732`); both shipped examples carry it (`examples/satellite-network-config.example.json:164`, `.local-qa.example.json:142`). The other two thresholds ship numbers (0.6, 0.7). Four other schema fields also default to the placeholder (`:745,:758,:775,:787`).
- `pair()` already records the threshold used in each pairwise row of network-comparison.json, so a default used is visible in the output.
- Fixtures with threshold 1 never exercise the gate (`run-fixtures.ts:439`); the 0.3 fixture cases exist (`:1529-1617`).

## Taken
- Q1 (2026-10-19, A's pick under autopilot, not operator words): 1a. 0.3 becomes the explicit default policy, defined once as the config schema `default` for `cross_site_content_overlap_threshold`; shipped examples carry 0.3. The audit resolves only the exact legacy marker `RECOMMENDED_DEFAULT_PENDING_CALIBRATION` to that schema default at the overlap gate (raw config untouched, so hashes hold), keeps explicit numbers, and keeps validation failures for missing or other invalid values (B, R1). Per-site mode stops halting on the marker for this field only. Network comparison output records the effective threshold and that the default policy (with its version) supplied it (A,B). `kit/quickref.md` Calibration Halt Workflow and Threshold Reference are updated in the same change (B).
  - Reason: blocking authority stays (Q11), in-flight networks pass without a config edit (X1), one definition removes drift.
  - Rejected: advisory on marker (drops Q11 blocking authority); calibration phase or config edit (breaks identity binding, strands in-flight networks); numeric example/schema default alone (in-flight networks stay stuck).
  - Avoidance carried as binding: one definition (schema default); done-criterion where a marker config with a near-copy pair above 0.3 still halts and a distinct pair passes; other placeholder fields keep their rules.
  - Standing dissent: none. B notes 0.3 is policy, not calibration; recorded here.

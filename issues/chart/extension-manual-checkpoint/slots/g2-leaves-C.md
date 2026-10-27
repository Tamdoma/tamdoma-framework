# G2 leaf review, slot C

All inspection on main 472a63edb, practitioner tier, 2026-10-25.

## ISSUE.md

No disagreement.

## brief.md

- F1 Criterion 2 requires a finding "naming that extension and phase", but the design's literal interface cannot name the phase. `finding()` in `extension-registry.ts` carries `extension_id`, `file`, `field` and `reason`, and the design fixes only the field path `phases[<i>].checkpoint`. An index is not a phase name. The existing way a phase name reaches a finding is the reject branch in `validateArrayItems`, which appends `on phase "<name>"` to the reason. The design never specifies the reason text, so the implementer must guess where the phase name goes. State it in the design (reason naming the phase, following the reject pattern), or weaken the criterion to the index.
- F2 Criterion 2 covers `checkpoint` absent, and the design rule (`skill: manual` with `checkpoint` not `true`, over `raw.phases` after the schema loop) does not say how it interacts with findings that already exist. In `.claude/schemas/extension.schema.yaml` the `checkpoint` item field has no `required: false`, so `validateArrayItems` already reports a required-field finding when it is absent, and `validateBooleanRule` already reports a non-boolean value. The new rule double-reports both cases unless it is scoped to a present boolean `false`. Skill casing is also unstated: `phaseIdentity` in `phase-actor.ts` lowercases `skill` during composition, so a manifest with `skill: Manual` and `checkpoint: false` becomes an unclosable manual phase at compose time while an exact-match validator rule passes it. The design must state the rule's input semantics: which raw values fire it, and whether the skill comparison uses the normalized (lowercased) value.

## design.md

- F3 The Open-for-the-plan fixture list misses a confirmed break. `.claude/hooks/tests/blueprint-call-refs.test.ts` writes a synthetic extension manifest via `writeSyntheticExtension` with phase `ext-local-call` as `skill: manual`, `checkpoint: false`. Under the new rule `readExtensionRegistry` excludes that extension, `parseAllSelectablePhases` returns invalid-selection, `collectBlueprintCallRefErrors` records `parse_failed` instead of `same_package`, and that test fails. The file is not among the design's candidates. The one confirmed fixture the design does list, `user-phase-gate.test.ts` (`test-shift-ext`, inserted phase manual + false), is listed only as a candidate. Both fixtures keep explicit `actor: system` and assert properties that do not depend on `checkpoint` (index shift, same-package), so flipping each to `checkpoint: true` is safe. Name both as confirmed corrections so the plan does not have to rediscover them.
- F4 A standing-design rule has no home. `standing-design.md` requires that writer and checker share one rule definition, and that a model writer's instructions state the checker's rule. The model writer for extension manifests is `meta-create-extension`, and its `subroutines/analysis/intent-normalization.md` states only that `checkpoint` is a Boolean and that every inserted phase has `name`, `skill` and `checkpoint`. It does not state manual → `checkpoint: true`. Generated manifests will keep being produced and then refused at selection. The design's standing-design interpretation does not address the writer side. Add that checklist to the owned surfaces or record an explicit exclusion with an owner.

The Taken copy matches `forks/manual-close.md` section Taken. No other disagreement with design.md.

## readiness.yaml

No disagreement.

## state.yaml

No disagreement.

## Overall

Four disagreements: F1 (phase naming has no specified channel), F2 (rule semantics for absent, non-boolean and cased values unspecified), F3 (one confirmed fixture break missing from the plan list), F4 (writer-side rule has no home). The settled decisions stand as copied.

# Design: literal-settings

## Binding decisions, verbatim

### Signposts (issues/chart/site-check-truth/forks/signposts.md `## Taken`)

A's picks under Full autopilot, 2026-12-17, not operator words: 1a 2a 3a 4a 5a.

1a by the operator's word "consolidate". 2a by the evidence. 3a and 4a by the operator's words quoted in Q3. 5a by the operator's words quoted in Q5. Rejected: 1b, 2b, 3b, 4b, 5b for the costs above.

Traps avoided: 1a a full process for a half-fixed report; 2a evidence lost while small work lands; 3a one more exception per token; 4a a second path kept in step forever; 5a leftovers at an outside service.

Nothing dropped.

What they mean here: 3a, remove the cause with what the repo has and prefer deleting over adding. 5a, new runs only and free local proofs. 1a, 2a and 4a order or close other work and do not bind this leaf.

### literal-settings (issues/chart/site-check-truth/forks/literal-settings.md `## Taken`)

A's pick under Full autopilot, 2026-12-17, not operator words: 1a, by signpost 3a.

- `binding.settings` is an optional list of field paths in the vocabulary's own form, such as `linkTarget` or `items[].icon`.
- A listed path must hold a value the composer wrote, as a binding literal or in `section.props`. `candidate-binding.js` reports `binding-invalid` for a path that resolves to neither. A ref can never be listed, so writer copy cannot be excused.
- Coverage treats a leaf as `structure` only when both its path and its value match a listed setting. A different value at the same path is still checked.
- The vocabulary lookup runs first, so a field it calls copy stays copy.
- `kit/contracts.md` defines the field. Both composer procedures say to list values that only set an icon, attribute, style, schema or behaviour.

Accepted costs: a composer can mark a custom visible label wrongly, and the rendered page review is what is left to catch it. Compositions written before this keep reporting until they are composed again (signpost 5a).

Rejected: 1b, 1c, 1d, 1e for the costs above.

Correction 2026-12-17, A's, from leaf review (B F2): "still checked" means the value keeps the class it has today. A link stays a link and an action ID stays structure.

### Standing design

/home/ivan/.akrogon/releases/e4a87d1efc3fc89763cbde21d5485540f4d1f4c8/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the render coverage fixtures prove criteria 1 to 4. Extend `pass-action-ids` and `fail-action-ids` before adding a fixture. Keep reason: a later edit to the classifier could drop visible copy or bring the false misses back with every kept test green. Criterion 5 is at most one step in a kept test that already runs the binding check, `composition-spine.test.ts`. Criteria 6 and 7 are read by the reviewing seat. Which values are settings is the composer model's choice, recorded in the composition. No script judges it.

## Held disagreements

- Not a decision, the decision stands. Against `binding.settings`: a composer can mark a label that visitors read, and coverage would then not miss it. Raised by seat B, issues/chart/site-check-truth, batch map-rebuttal, P18. Decided by A under autopilot on 2026-12-17: writer copy and vocabulary copy cannot be marked, the choice is written in the composition, and the rendered page review still looks at the page. Every other option found hides more or fails again on the next token.
- Not a decision, the decision stands. Against cutting the leaf before the site shows paired examples. Raised by seat B, same batch, P17. Decided by A under autopilot on 2026-12-17: the rule takes path and value from the composition itself, so it does not depend on which fields the site has.

## Leaf architecture

Owned surfaces, under `.claude/skills/`:
- `_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor.ts`: `EntryBinding` and `EntryScope` carry the listed settings, `loadCompositionBindings` reads them, `classifyLeaf` returns `structure` in the bound branch before the copy default.
- `_shared/libraries/render-paragraph-coverage/INDEX.md`, Copy Projection.
- `design-create-compositions/scripts/lib/candidate-binding.js`, `checkBinding`, beside the `outside` check, and its header comment. It sees the binding only, so `section.props` reaches it as a new option.
- `design-create-compositions/scripts/check-candidate-bindings.js`, which passes `entry.section.binding` and adds that option.
- `design-create-compositions/kit/contracts.md`, Candidate Binding, beside `outside`.
- `design-create-compositions/subroutines/build/page-composition.md` and `template-composition.md`, where each states what a binding holds.
- `design-create-compositions/subroutines/finalize/composition-validator.md`, the `binding-invalid` definition.

Literal rule: a path is the field path inside the section entry in the form `field_roles` uses, with `[]` for a list item. Coverage collects the scalar values at that path from `binding.props` literals and `section.props`. A leaf is `structure` when its path is listed and its value is one of them. Any other value at that path keeps the class it has today, so a link stays a link and an action ID stays structure.

Consumers of the changed state:
- `appendLiteralValues` walks shown literals through the same `classifyLeaf`, so both walks follow the rule.
- `extract-template-family.ts` copies `section.props` and literals into page data by name and reads no `settings`.
- `check-extracted-entries.js` builds its own binding from page data and copies no `settings` into it, so it needs no change. `check-candidate-bindings.js` is the one caller that passes the composition's binding.
- The existing `action` and `...Action` rule stays. It is a taken decision of an earlier chart.

Exclusions:
- Existing compositions. They report as before until they are composed again.
- The mockup coverage check.

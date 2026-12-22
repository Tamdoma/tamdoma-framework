# Setting values counted as visitor copy (#1081)

## Question

Q1. Who says a composed value is a setting and not visitor copy?
Research: better-than-training, `data-extractor.ts` `classifyLeaf`, `derive.ts` `PROP_NOT_IN_ROLE`, `extract-template-family.ts` `applyPropsPassthrough`, `kit/contracts.md` Candidate Binding, and a scan of 949 local composition files, read 2026-12-17. Writer copy cannot reach the failing default on derived pages. Values the composer wrote can. In the scan those are mixed: `followUp` and `credentials` are visible, `formAction` is not. So neither the name nor the kind of source decides it.
- 1a. The composer, in an optional `binding.settings` list of field paths. Cost: one optional field and one line of composer instruction.
- 1b. A list of token shapes in the checker. Cost: #766 was fixed this way and the problem returned with new tokens.
- 1c. Leave such props out of `binding.shown`. Cost: cannot name one field inside a list item, and does not cover `section.props`.
- 1d. Count a value found in an attribute as delivered. Cost: real copy sitting only in a component's data would pass.
- 1e. Treat composed values as settings by default. Cost: hides real omissions such as `followUp`.

## Findings

- slots/merged/map.md P13 to P19 and its rebuttal section.
- Dissent, B in map-rebuttal (P17, P18): a composer can mark a visible label as a setting, and the rule should wait for paired examples from the site. The site's repo cannot be read from here.

- Final check slots/literal-settings-final-check-1-B.md (seat B, t6q4): nothing against the changed shape.

## Charting proofs

2026-12-17, local, free, scratch copy of 09af4f9289. `pass-action-ids` passes. With `linkTarget: "_blank"` and `perks: [{icon: "wifi", label: "Send the request"}]` added as shown literals, `verify-fixtures.ts` reports that fixture as failed on `/`. Limits: field names are invented, the consumer's are unknown.

## Taken

A's pick under Full autopilot, 2026-12-17, not operator words: 1a, by signpost 3a.

- `binding.settings` is an optional list of field paths in the vocabulary's own form, such as `linkTarget` or `items[].icon`.
- A listed path must hold a value the composer wrote, as a binding literal or in `section.props`. `candidate-binding.js` reports `binding-invalid` for a path that resolves to neither. A ref can never be listed, so writer copy cannot be excused.
- Coverage treats a leaf as `structure` only when both its path and its value match a listed setting. A different value at the same path is still checked.
- The vocabulary lookup runs first, so a field it calls copy stays copy.
- `kit/contracts.md` defines the field. Both composer procedures say to list values that only set an icon, attribute, style, schema or behaviour.

Accepted costs: a composer can mark a custom visible label wrongly, and the rendered page review is what is left to catch it. Compositions written before this keep reporting until they are composed again (signpost 5a).

Rejected: 1b, 1c, 1d, 1e for the costs above.

Correction 2026-12-17, A's, from leaf review (B F2): "still checked" means the value keeps the class it has today. A link stays a link and an action ID stays structure.

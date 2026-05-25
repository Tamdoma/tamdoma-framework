# Position

The fix should be a producer contract, not a renderer sanitation pass. The leaked values were rendered correctly by downstream components: the failure was that `write-content` and its prep/unit surfaces allowed author-facing labels and IA taxonomy particles to become visible-copy field values before `dev-build-astro` ever consumed them.

The narrowest useful issue is to define a "render-ready visible-copy field" class inside `write-content` and then make the unit/prep instructions and fixtures enforce that class. A field is in this class when downstream components render it as a heading, link label, CTA label, anchor label, section label, or similarly visible string without editorial transformation.

# Recommended Direction

Update `.claude/skills/write-content/kit/contracts.md` as the durable contract source, and add a short pointer in `.claude/skills/write-content/SKILL.md` so the rule is discoverable from the skill front door. The contract should say that render-ready visible-copy fields must not contain producer-internal labels, section organization labels, draft markers, handoff notes, taxonomy identifiers, or route-family prefixes that are not intended as user-facing copy.

For slug-to-display derivation, prefer explicit display inputs from IA/writer prep over deriving from `unit_id` or `route`. Where derivation is unavoidable, it must be based on the IA page taxonomy: strip the parent route family (`services`, `locations`, `service-areas`, etc.) before title-casing. The rule should be written generally, not as a one-off ban on the word `Services`.

For verification, add a small `write-content`-owned fixture/check rather than hiding this inside a renderer gate. The fixture should include at least one failing author-label example and one failing taxonomy-particle example. If implementation discovers an existing framework fixture runner that naturally fits, reuse it; otherwise a new minimal `write-content/scripts/verify-render-ready-fields.*` plus fixture directory is justified because `write-content` currently has no content-shape verifier primitive beyond unrelated competitor metrics.

# Risks

The main risk is overfitting the check to the exact leaked strings. A useful verifier should encode the field class and derivation rule, not just a blacklist for `Local anchor:` and `Services `. Those strings belong in fixtures as examples, not as the whole contract.

A second risk is making the writer responsible for IA decisions. The writer should not infer taxonomy hierarchy from scratch; prep should project enough IA context into unit specs for writers to choose or derive display labels deterministically.

A third risk is broadening this into content-quality taste enforcement. This issue is not about whether copy is good. It is about whether an internal producer artifact appears in a rendered field.

# Simpler Alternative

The simpler alternative is documentation-only wording in `write-content/kit/contracts.md`. I do not recommend that alone because the bug survived multiple stated structural rules already. At minimum, the implementation needs fixture coverage that proves the two observed leak classes fail deterministically.

# Checklist

- [ ] Add a named render-ready visible-copy field class to `write-content/kit/contracts.md`.
- [ ] Add a top-level discoverability pointer in `write-content/SKILL.md`.
- [ ] Update prep or unit instructions so display labels prefer IA/editorial display fields over raw slugs.
- [ ] Define the slug-parent stripping rule for unavoidable slug-to-display derivation.
- [ ] Add a positive fixture with clean visible-copy heading and anchor-label fields.
- [ ] Add a failing fixture for authoring-label leakage.
- [ ] Add a failing fixture for IA taxonomy slug-particle leakage.
- [ ] Verify the fixture runner fails closed and is wired into the narrowest relevant package script or documented command.
- [ ] Keep renderer cleanup and consumer data sweeps out of scope.

## Rebuttal Addendum

Pending rebuttal addendum. The rebuttal pass runs after Claude's independent planning position exists.

## Addendum Log

- (initial) Codex independent planning position written during real issue creation.

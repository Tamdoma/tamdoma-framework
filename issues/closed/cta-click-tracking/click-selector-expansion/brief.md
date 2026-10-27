# Brief: click-selector-expansion

## What

Every `click` (All Elements) trigger in a serialized GTM import file matches its target or any descendant: each branch of the goal's `cssSelector` on `{{Click Element}}` gains a `<branch> *` partner, so `a[href*="maps.google"]` becomes `a[href*="maps.google"], a[href*="maps.google"] *`. One shared function does this and both the serializer and the import verifier use it. Just Links (`linkClick`) triggers in the import emit `waitForTags` false and `checkValidation` false. The two mapping templates state the same flags and that the serializer expands All Elements selectors.

## Why

#149: a `cta_click` goal on Google Maps links used a Click - All Elements trigger with the raw selector, so clicks on an icon or span inside the link did not match and the conversion silently undercounted. The operator applies GTM by exporting this import JSON and importing it manually, so the import file is where the fix must land.

## Done-criteria

1. Serializing a desired state whose `click` trigger has `a[href*="maps.google"], a[href*="google.com/maps"]` writes `a[href*="maps.google"], a[href*="maps.google"] *, a[href*="google.com/maps"], a[href*="google.com/maps"] *` into the import file, through both the standard import and the offer import path; proven by the skill's own bun test.
2. A selector with a comma inside `:is(...)` or inside a quoted attribute value expands per real branch. A branch whose `<branch> *` partner is already in the list gains none, a branch that is another branch's partner gains none, and an already expanded selector comes back as the same string. A selector that does not parse, has an empty branch or ends in a dangling combinator stops serialization with an error naming the trigger and the selector, and no import file is written; proven by the same test. (A,B,C)
3. `linkClick` triggers and non-selector conditions (offer `{{Page Path}}`, page conditions) are left as given except that `waitForTags` and `checkValidation` are false in the import file; proven by the same test.
4. `verify-gtm-import.js` passes a correctly serialized standard and offer import whose click selectors were expanded, and still reports drift when a click trigger's intent selector differs from the import; proven by its own test.
5. `goal-to-gtm.md` and `goal-event-mapping.md` both show Just Links templates with `waitForTags` and `checkValidation` false and state that the serializer expands All Elements selectors. (C)

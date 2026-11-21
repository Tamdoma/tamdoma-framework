# Final-shape check D: composition-contracts

Slot D, 2026-11-21, framework main 0977bcd96b. Checked: `slots/contracts-final-shape.md` against main. Every line below was inspected on main today unless marked. Paths are relative to `.claude/skills/`.

Eight defects. L3 has none.

## L5 built-fragment-targets

### C1. "slash form" and the done line "trailing-slash target page resolves" contradict main

The gate never accepts a slash variant. `dev-build-astro/scripts/lib/link-resolution.js` `resolveHref` returns `{ status: 'missing', detail: 'variant-of' }` for it, and self-test case `ok-variations` pins `/about/` failing as `variant-of:/about`. So a slash-variant href already fails before any fragment question, and there is no resolved page to read ids from.

This came from my own R23, which was wrong.

Fix: drop "slash form" and drop that done line. The fragment check runs only when the href's outcome is `ok`.

### C2. "200 rewrite terminal" has no mechanism as written

`resolveHref` returns a bare `{ status: 'ok' }`. The terminal pathname exists only inside `redirectOutcome` (`resolved.pathname`) in `lib/link-resolution.js`. `verify-href-gate.js` cannot learn which page a rewrite landed on.

Fix, pick one:
- Name `lib/link-resolution.js` in the leaf: the `ok` outcome carries the page pathname. It is additive. `verify-nav-closure.js` also reads `resolveHref`.
- Or state it as a limit: a fragment on a rewritten href is not checked.

The "existing DOM parse" is `pageAnchors` in the same lib file, not in `verify-href-gate.js`.

### C3. A fragment on a non-HTML target must pass

`resolveHref` also returns `ok` for `context.builtFiles.has(decoded)`, a non-HTML built file. `/docs/spec.pdf#page=2` has no element ids. As written the line could fail it or crash on a missing page.

Fix: add to the mechanism and to Done: a fragment on a non-HTML built file passes.

### C4. The EmDash limit line is wrong

"EmDash server pages have no built file and are skipped" came from my R25. `dev-build-emdash/verification-gates.json` runs the same script over a crawl output, and its description says "an exact fileUrl pathname of a crawled page". Crawled pages are HTML files, so the fragment check applies there. Only hrefs that match a server pattern stay `unproven`. Tier: read from the gate description, no run.

Consequence: dev-build-emdash gets the new finding with no remediation text. Grep finds `HREF_TARGET_MISSING` in no markdown file of that skill.

Fix: replace the limit line with "applies to the EmDash crawl too. dev-build-emdash has no remediation row for this finding, as for every other href finding today." Do not widen the leaf.

## L2 recorded-photo-identity

### C5. "identity equal to a photo-map entry's path" fails on the leading slash

- Photo-map paths have no leading slash: `.spec/shared/business/media/web/photos/...` (`_shared/scripts/photo-intake-optimizer.ts` `MANAGED_PHOTOS_REL`, and Buffalo's `photo-map.json`, practitioner tier).
- Composition identities have one: `/.spec/...`. `design-create-compositions/scripts/lib/candidate-binding.js` `refValueResolves` requires the `/.spec/` prefix for media values. Buffalo's halt line shows the slash form.
- The brand lane already strips it: `brandByPath.get(identity.replace(/^\/+/, ''))` in `site-media-publisher.ts`.

Fix: "equal after stripping leading slashes, as the brand lane does". Done cases cover both forms.

Related, outside L2: `targeted/missing-slots.md` writes `<assigned.source_identity>` verbatim, which for a pool pick is `pick.source_path` with no leading slash. That value breaks the `/.spec/` prefix rule wherever the rule reads it. I did not trace whether the rule reads `images[].media_path`. Seed it. Do not fix it in L2.

### C6. The hash check proves the wrong bytes for a `source_path` identity

For a `source_path` identity, the assignment hash equals `source_hash`. That proves the original. The published bytes are the derivative at `output_path`. The pool lane checks the live derivative too: `hash !== assigned.derivative_hash || entry.output_hash !== assigned.derivative_hash` in `site-media-publisher.ts`.

Fix: for both path kinds, the bytes at `output_path` must hash to `output_hash`, else fail by name. Add it to Done as "a derivative that drifted from the photo-map fails by name".

## L1 office-phone-set

### C7. An empty office set must not arm the rule

`GbpOffice.phone` is `string | null` (`admin-add-business-records/scripts/business-facts.ts`). A record whose offices all have a null phone gives an empty set. With "the record arms the contact rule without `--phone`", an empty set then fails every phone on the site.

Fix: an empty expected set skips, the same as an absent record. Add it to Done.

Low confidence, same leaf: the landing command also gains the flag. Landing copy carries its own optional `phone` field (`write-draft-landing-copy/SKILL.md` field table). A campaign number that is in no office row then fails where the rule was skipped before. The union lets the agent pass it as `--phone`, so no loop, but the new sentence calls `--phone` "the main number". Fix: the landing sentence says `--phone` carries the landing copy's phone when it has one.

## L4 binding-form-rule

### C8. No done line protects the recorded verdicts

`.claude/hooks/tests/composition-spine.test.ts` runs the live `check-candidate-bindings.js` over recorded compositions twice and expects no finding. L4 can add findings in two ways: the link branch now runs for formless bindings of form-capable components, and the required sweep now runs when `isForm` is false.

Fix: add the line that `shown-rule-one-definition` criterion 3 already uses. The live-check replays (`composition-spine.test.ts`, `writer-proof.test.ts`, `internal-gate-function.test.ts`) still exit 0 with no finding, and a flipped verdict is a finding returned to the operator, not a recording edit.

Note, not a defect: `required` comes from `_shared/libraries/component-loader/index.js` (`required: !member.optional`). `loader-props-forms` changes which Props forms are readable. L4 fixtures should use `interface Props` so they do not depend on that leaf.

## No defect

- L3. I scanned every `templates/*.json` on disk that carries a `templateType`. The 27 files whose basename differs from the lowercased type all belong to `_shared/libraries/render-paragraph-coverage`, which does not import `family-membership.ts`. Every template that an importer of the resolver reads has basename equal to lowercased type, so "existing replays pass unchanged" holds. `image-slot-assignment.ts` check mode walks wired data by route, not by family folder.
- L1 `readGbpProfiles` throws when the file is absent, so the "when the file exists" guard through `factsFileExists` is required and is in the shape. A subroutine-only `business_data_path` input has precedent (`design-create-components/subroutines/phases/whole-skill-default.md`).
- Recordings: the three blocked-by additions and the stage order are right. L2 and L4 change no model-facing text.

## What matters most

C1 and C4 remove two lines I caused. C5 is the one that would make L2 fail on Buffalo's exact case: the stored paths have no leading slash and the composition's have one.

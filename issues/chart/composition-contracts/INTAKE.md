# Intake: composition-contracts

## Scope

Chart 8 of 14 in the 2026-11-20 full-autopilot session (signposts Taken 1 in forks/signposts.md, original in issues/chart/verify-red-tests). Seeds #742, #743, #744, #748: composition and media contracts (check-candidate-bindings phone, mockup-enriched composition images, family-membership keys, composition form rule). Buffalo's #742 and #748 hunks in `design-create-compositions/scripts/lib/candidate-binding.js` belong here (extraction-lane Off route); extraction-lane's `path-like-copy` owns only the `looksLikeRef` hunk. #748 item 2 is a lead-agent pick that adds a check, bounded by signpost 4a (signposts Findings, D Q3). No seed mirror holds a `## Operator decision` heading (checked 2026-11-21).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#742
- GitHub: Tamdoma/tamdoma-framework#743
- GitHub: Tamdoma/tamdoma-framework#744
- GitHub: Tamdoma/tamdoma-framework#748
- Operator: door message 2026-11-20 (A's terminal t1xr, /chart-issues args)

## Source: Tamdoma/tamdoma-framework#742

# check-candidate-bindings --phone takes one number, so multi-office pages (contact, locations hub) always fail contact-mismatch on the second office's real phone

Source: Tamdoma/tamdoma-framework#742
URL: https://github.com/Tamdoma/tamdoma-framework/issues/742

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Observation

On 2026-11-19, the design-create-compositions finalize (blueprint phase composition-maps-finalize) for a two-office PLB business ran the action check with `--phone 716-800-2847`, the main office. It failed on the two custom pages that show both offices:

```
contact location-details contact-mismatch prop=location-details#link-5 expected=7168002847 found=7162474090
locations location-details contact-mismatch prop=location-details#link-2 expected=7168002847 found=7162474090
```

`716-247-4090` is the second (Niagara Falls) office's phone in the business records, so both pages are correct. The run reported FAILED and left the call to the orchestrator.

## Location

- `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js`: flag parsing (around line 329) stores one `--phone` value. `businessContact` is built around line 376.
- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js`: the contact-mismatch rule (around lines 951-993) compares every `tel:` href and phone prop to that one `expectedPhone`.

## Reproduction

Run the checker on a composition that shows two offices' phone numbers, passing either office's phone as `--phone`. Exactly one `contact-mismatch` line is printed for the other office's number. Frequency: every multi-office page (2 of 2 here).

## Expected behavior

A page may show every business-record phone it is meant to show, and only numbers outside that set are mismatches.

## Urgency

Medium. Finalize fails on every multi-office business. The only ways around it are dropping `--phone`, which skips the rule, or operator residue acceptance.

Local workaround, verified in this repo: `--phone` accepts a comma-separated list, and the rule checks membership in that set. With `--phone 716-800-2847`, contact and locations each print 1 contact-mismatch. With `--phone 716-800-2847,716-247-4090`, they print 0. `verify-composition-rules-fixtures.js`, `binding-checks.test.ts`, `composition-spine.test.ts` and `landing-composition.test.ts` pass (123 tests).

## Suspected cause

Supported hypothesis: the contact rule's input is a single business contact, which assumes one phone per site. Multi-office PLB businesses have one phone per office, and the hub and contact pages show all of them.

Whose view: agent.

Files read: `check-candidate-bindings.js` (header lines 30-48, flag parsing 325-340, 372-384), `candidate-binding.js` 951-1000, and the finalize log `_composition-notes.md` "Action Function" section.

Not inspected: whether the finalize subroutine's instructions for choosing `--phone` per template mention multi-office pages.

Related reports: none found. Searched Tamdoma/tamdoma-framework, all states: "contact-mismatch" (limit 6, unrelated hits) and "check-candidate-bindings phone" (limit 6, no hits). Also searched the filer's reports since 2026-11-17.

## Source: Tamdoma/tamdoma-framework#743

# Mockup-enriched composition images name the managed media tree instead of the mockup bundle copy, so site-media-map halts SITE_MEDIA_DERIVATIVE_MISSING

Source: Tamdoma/tamdoma-framework#743
URL: https://github.com/Tamdoma/tamdoma-framework/issues/743

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Observation

On 2026-11-19, dev-build-astro `data-extraction-prep` (local-business-website blueprint, phase development-data-extraction-prep) halted at `phases/site-media-map`:

```
SITE_MEDIA_DERIVATIVE_MISSING:/.spec/shared/business/media/web/photos/hero/home-hero-buffalo-skyline-8b7d94f9.webp reviewed assignment is not in the reviewed bundle (or no --bundle-root was given)
```

- `custom/homepage.json`, written by design-compose-batch with `mockup_path` set to the approved `final.html`, has 4 image slots. Their `media_path` points at the managed tree, `/.spec/shared/business/media/web/photos/...`.
- `image-slot-assignment.ts assign` recorded all 4 slots in `assignment-manifest.json` as `pool_revision: 'reviewed'` with those managed-tree identities.
- The approved mockup uses the bundle copies, for example `src="assets/photos/hero/home-hero-buffalo-skyline-8b7d94f9.webp"`. The bundle manifest lists `.spec/workspaces/website/deliverables/design/mockups/assets/photos/hero/home-hero-buffalo-skyline-8b7d94f9.webp`, and its bytes are identical.
- The halt reproduces both without `--bundle-root` and with `--bundle-root .spec/workspaces/website/deliverables/design/mockups`.

## Location

- `.claude/skills/design-create-compositions/subroutines/build/page-composition.md`, Step 2 line 116 and Step 6b "Mockup Enrichment" around lines 120-150. These steps say image slots come from the approved mockup, but not how the mockup's relative `src` becomes a `media_path`.
- `.claude/skills/_shared/scripts/image-slot-assignment.ts` around lines 368-380: every custom-page fill becomes `pool_revision: 'reviewed'`, whatever tree it names.
- `.claude/skills/dev-build-astro/scripts/site-media-publisher.ts` around lines 552-572: a reviewed identity must resolve inside the bundle (`containedIdentity`) or the brand assets lane, otherwise `derivativeMissing`.

## Reproduction

Compose a custom page against a mockup whose images were copied from `.spec/shared/business/media/web/photos/` into the mockup's `assets/photos/`, with the composer recording the managed-tree origin as `media_path`. Then run `image-slot-assignment.ts assign` and `site-media-publisher.ts map`. Frequency: 4 of 4 mockup-enriched slots on the homepage composition here.

## Expected behavior

A mockup-enriched image slot names the reviewed bundle copy, meaning the mockup `src` resolved against the mockup's folder. Alternatively, the assigner and the publisher agree on one identity for a reviewed photo, so the map resolves.

## Urgency

High for every PLB build whose homepage composition copies mockup images. data-extraction-prep ends PARTIAL with no `site-media-map.json`, and later media publishing cannot run.

Workaround in progress: a targeted design-create-compositions apply-change repoints the 4 `media_path` values at the bundle copies.

## Suspected cause

Supported hypothesis: the composition contract leaves the `media_path` form for mockup-carried images unstated. A composer that knows the media came from the managed tree records that origin, which is a valid repo-relative path that passes the path-safety rule (`kit/quickref.md` Path Safety). The assigner then labels it 'reviewed', and the publisher only honors 'reviewed' inside the bundle.

Whose view: agent.

Files read: the three locations above, `assignment-manifest.json` (4 reviewed slots), and the mockups `manifest.yaml` bundle list.

Not inspected: whether design-variant-batch records a source-to-bundle mapping the composer could read, and whether the photo-map pool lane would accept these files if they were not labeled 'reviewed'.

Related reports: Tamdoma/tamdoma-framework#286 (closed). It covers the same halt code, but its cause was the bundle-path form of a repo-relative identity, which the later `containedIdentity` fix handles. Here the identity is outside the bundle. Searched Tamdoma/tamdoma-framework, all states: "site-media-publisher reviewed bundle" and "SITE_MEDIA_DERIVATIVE_MISSING" (limit 6 each), plus the filer's reports since 2026-11-17.

## Source: Tamdoma/tamdoma-framework#744

# family-membership.ts check keys families by templateType, so templates sharing a type overwrite each other in the printed families map

Source: Tamdoma/tamdoma-framework#744
URL: https://github.com/Tamdoma/tamdoma-framework/issues/744

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Observation

On 2026-11-19, dev-build-astro `data-extraction-prep` ran `family-membership.ts check` against a compositions dir with 10 template compositions. Their `templateType` values are SERVICE-LOCATION x6, LOCATION x2, HOME and INDUSTRY. The printed `families` map had 4 keys and listed 58 of the 123 template member pages. The check still exited 0. The worker noticed the gap and took each page's template from the 10 template files instead.

## Location

`.claude/skills/_shared/scripts/family-membership.ts`:
- Line 177: `families: Object.fromEntries(templates.map((t) => [t.templateType, [...t.pages].sort()]))`. Later templates with the same `templateType` overwrite earlier ones.
- Line 118 records `familyOf` per page by `templateType` too, so membership checks pass while the printed map loses pages.
- Line 196 notes "templateType (lowercased) wins over basename".

## Reproduction

Run `family-membership.ts check` on a compositions dir where two template files share `templateType`, for example `templates/service-location.json` and `templates/service-location-sanborn.json`, both `SERVICE-LOCATION`. Frequency: every project with wireframe-group templates sharing a type. Here 10 templates collapsed to 4.

## Expected behavior

Each template composition is its own family in the output, keyed by a unique template identity such as the file basename. All member pages are listed, or the check fails on the ambiguity.

## Urgency

Medium. Readers that trust the printed `families` map (page assembly, data extraction) see under half of the template pages, with no error. Workaround: read pages[] from each template file directly.

## Suspected cause

Supported hypothesis: the resolver assumes one template composition per `templateType`. The composition prep now plans one template unit per wireframe group (here `service-location`, `service-location-bed-bugs`, `service-location-sanborn` and more), and several groups share one `templateType`.

Whose view: both. The dev-build-astro worker reported it, and the agent confirmed lines 115-120 and 177 plus the 10 `templateType` values.

Not inspected: which downstream readers consume the `families` map, and whether `_composition-plan.yaml` carries a unique unit id that should be the key.

Related reports: none found. Searched Tamdoma/tamdoma-framework, all states: "family-membership templateType" (limit 6, no hits), plus the filer's reports since 2026-11-17.

## Source: Tamdoma/tamdoma-framework#748

# Composition form rule keys on the component's Props, not the binding, so optional form props fail every hero; and no post-build check catches a #fragment link whose form never renders

Source: Tamdoma/tamdoma-framework#748
URL: https://github.com/Tamdoma/tamdoma-framework/issues/748

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Decisions (lead agent, delegated by Ivan Juras, 2026-11-19)

The operator said: "consult with the consultants (agy neon and claude code fable 5.2 high) and start implementing. Seed the issues with your decisions. Think about it from the systems perspective." Consultants: AGY (gemini-4-neon-high) and Claude Fable 5.2 high. Decisions applied locally and verified:

1. Form-ness comes from the binding: the props a section's `binding.shown` lists or binds. It no longer comes from the component's Props. The Props-wide action/submit sweep in `candidate-binding.js` is deleted. The existing `shown` loop already checks every shown prop and honors `outside`.
2. Add the basic guardrail on built output. `verify-href-gate.js` fails an href with a fragment (`#id`, or `/route#id`) when the target built page has no element with that id (`missing-fragment`). This catches any "link to a form/section that never renders", however the composition expressed it.

Not in scope: a composition-time anchor check that knows which variant renders the id.
Done when: an optional `action?`/`submitLabel?` on a component that a binding never shows gives 0 findings; a shown, blank `submitLabel` still fails; a fragment link to a missing id fails href-gate.

## Observation

On the 2026-11-19 data-extraction-finalize run, `check-extracted-entries.js` reported 115 `blank-shown action` and 32 `blank-shown submitLabel`. The extracted data was correct.

- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js` around line 790: `isForm = Object.keys(props).some(ACTION_PROP or SUBMIT_PROP)`, where props = the component's Props.
- Around lines 898-905, every action/submit prop in Props then had to be bound and non-blank unless it was in `outside`.
- The built `SectionHero.astro` serves several hero variants with optional `formTitle?`, `submitLabel?`, `action?` and `formAction?`.
- Templates bind `formAction` as outside. The custom homepage binds `action`. So every hero failed on the alias it did not use.
- The same rule hid a real defect, which AGY found. Templates `home`, `location`, `location-sanborn` and `service-location-bed-bugs-niagara-falls` (32 pages) say in their rationale that the hero form card owns `id="inspection-form"`, and their cta-banner links to `#inspection-form`. The hero binding has no `formTitle`/`submitLabel`, so the component renders no form and the link is dead.
- Composition finalize passed. Its fragment check resolves anchors against the component library specimen, which has the id whatever the variant renders.

## Location

- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js` (`isForm`, CTA/form rule)
- `.claude/skills/dev-build-astro/scripts/verify-href-gate.js`
- Fixtures: `design-create-compositions` action-check case `form-optional-unshown`; href-gate fixture `fragment-targets`.

## Reproduction

Any component whose Props carry optional form props for some variants, bound by a composition that does not show them. Frequency: every page using that component (115 + 32 here).

## Expected behavior

Form props are required only where the section shows a form. A link to `#id` fails when the built page has no such id.

## Urgency

High. It produced 147 false findings and hid 32 pages with a dead "request an inspection" link. Local fix verified. Gate 12 rerun against the built components went from 150 findings to 2 (both real). The action-check fixtures (47), composition-rules fixtures (26) and the href-gate self-test pass.

## Suspected cause

Supported hypothesis: the form test reads the component's Props, a property of the component, instead of what this section shows, a property of the binding. The file's own comment near line 791 says Props must stay out of this test. Contributing condition: the only anchor check runs at composition time against library specimens, not against built pages.

Whose view: agent and both consultants (AGY found the dead-link defect).

Not inspected: landing-page and satellite lanes that share the library.

Related reports:
- Tamdoma/tamdoma-framework#248 (closed): Gate 12 and the forms action marker, a different mechanism.
- Tamdoma/tamdoma-framework#557 (closed): ecommerce cart action.
- Searched "candidate-binding form" and "href-gate fragment", all states, limit 6, plus the filer's reports since 2026-11-17.

## Source: operator door message 2026-11-20 (A's terminal t1xr, /chart-issues args)

I need you to take a look at all the pulled issues.I need you to consolidate them and categorize them into their own charts. You will use the following consultants to resolve them: codex astra 6.2 high, agy neon high and claude code fable 5.2 high  You and the consultants will take a look at every issue from the systems perspective. Figure out how to resolve every problem without adding additional complexity by making everything elegant and smooth. Look at all the stock and flow analysis flows, all of the reinforcing and balancing loops in the system, and see where something is stuck. Anticipate potential breakages so nothing breaks. Full autopilot mode Even the signposts. The solutions that I marked as complete in the consumer repos should go like that, unless you find a mistake. Then you can fix it yourself in the chart. When you're done with every individual chart, nudge the w-framework to start the new "akrogon next".

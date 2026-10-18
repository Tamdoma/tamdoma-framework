Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/blueprint-walk/EPIC.md

# Epic: blueprint-walk

- [phase-capture](phase-capture/ISSUE.md): captures draft each blueprint phase through the real resolver and launch only a resolved draft (prerequisite, no seed)
- [receiving-contract-draft](receiving-contract-draft/ISSUE.md): the resolver drafts from the route-aware receiving contract, and composition inputs use one name (#277)
- [landing-copy-sequence](landing-copy-sequence/ISSUE.md): landing copy prep and execution run from the section sequence instead of a wireframe (#259)
- [landing-verify](landing-verify/ISSUE.md): one landing census, and copy verify checks landing pages through it (#260)
- [landing-composition](landing-composition/ISSUE.md): composition maps plan landing pages from the census instead of IA and a writer manifest (#273)
- [producer-walk-check](producer-walk-check/ISSUE.md): the producer-consumer check covers every blueprint in both directions and owns the combined landing proof (no seed)


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/blueprint-walk/landing-composition/landing-composition/brief.md

# Brief: landing-composition

## What
design-create-compositions has a landing route. Page planning takes the page set from the census of landing-census instead of IA, keeps component inventory, batching and the composer manifest, and plans one CUSTOM base page and the legal pages as SECONDARY. Routes come from the existing offer route calculation in `reserve-offer.ts`, shared as a pure function called with the bound offer slug, so composition never reserves (A,B). Gate 0, Gate 12 and extraction prep take the same census: Gate 0 and extraction through the existing family rule, Gate 12 through a census input to its checker, so landing links and fragments resolve without IA or route frontmatter (A,B). The landing route requires no IA file and no writer manifest, and website routes are unchanged. This leaf consumes the census, the route-aware drafting of receiving-contract-draft, the fresh copy recordings of landing-copy-sequence, the capture entry of phase-capture, and the state-aware component loader of check-accuracy's component-loader leaf (#276), which lets Gate 12 read a producer map whose unbuilt entries have empty paths (A,B).

## Why
Composition maps require `ia_path` and a write-content manifest that the landing walk never produces (`design-create-compositions/SKILL.md:50`, `:184`, `:194`, `page-planner.md:11`, `:53`), so every landing run blocks there (#273). Gate 0 and extraction prep read the same manifest (`composition-validator.md:63`, `:67`, `dev-build-astro/subroutines/prep/compute-content-batch-assignments.md:83`, `:95`), and Gate 12 finds routes only in writer frontmatter or IA (`check-candidate-bindings.js:228-238`).

## Done-criteria
1. A resolver draft for advertising-landing-page composition-maps passes admission with no IA file and no writer manifest.
2. A real composition run on the fresh copy from landing-copy-sequence, captured through phase-capture, plans the base page as CUSTOM and the legal pages as SECONDARY on the offer routes, and Gate 0 and Gate 12 pass on its output. The recording names the copy recording it consumed (A,B).
3. Gate 12 resolves a link to a known landing or legal route and fails a broken link or fragment (A,B).
4. Extraction prep assigns the landing pages through the family rule from the same census.
5. A missing base page or section sequence halts naming it.
6. Reservation writes the same routes as before for the same slug and variants (A).
7. The recorded website composition (stage 2) and extraction keep their results.


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/blueprint-walk/landing-copy-sequence/ISSUE.md

# Issue: landing-copy-sequence

- [landing-copy-sequence](landing-copy-sequence/brief.md): landing copy prep and execution run from the section sequence instead of a wireframe (#259)


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/blueprint-walk/landing-copy-sequence/landing-copy-sequence/brief.md

# Brief: landing-copy-sequence

## What
write-draft-landing-copy's prep entry declares the campaign, business and research inputs, and its execution entry declares the prep packet including `prep/section-sequence.md`. Section drafting, named-proof checks and repair read that sequence as the one section authority. A direct call with a wireframe stays an explicit mode. The advertising-landing-page blueprint binds the prep and execution inputs. This leaf consumes the route-aware drafting from receiving-contract-draft and the capture entry of phase-capture.

## Why
The skill requires `wireframe_path` (`write-draft-landing-copy/SKILL.md:21`, `:163`, `:201`, `sections/hero.md:19`) while the blueprint replaces wireframing with copy-prep sequencing (`advertising-landing-page.md:498`, `:532`, `:1355-1356`), so every run blocks at copy-prep (#259).

## Done-criteria
1. A resolver draft for advertising-landing-page copy-prep and copy-execution passes admission with no wireframe and no overlay.
2. A fresh real prep and execution run, captured from those drafts, writes the section sequence and the landing deliverables with every sequence section drafted, and keeps the VOC and voice refusal and approval behavior.
3. Execution without the section sequence halts naming the missing input.
4. A direct call in explicit wireframe mode still drafts from the wireframe.
5. The recorded stop, neutral and no-voc landing cases keep their outcomes.


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/blueprint-walk/landing-verify/landing-census/brief.md

# Brief: landing-census

## What
One landing census reader returns, from a landing copy deliverable folder, the base page, the legal pages and the section sequence with its ordered sections. A missing base page, section sequence, disclaimer or privacy policy fails by name. Variant pages are not part of the census (A).

## Why
Copy verify (#260) and composition maps (#273) both need the landing page set and section order, which today exist only as files no reader understands. One reader keeps them from drifting.

## Done-criteria
1. On the recorded happy landing deliverables it returns the base page, the legal pages and the ordered sections.
2. A missing base page, section sequence, disclaimer or privacy policy each fails naming the missing file (A,B).


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/blueprint-walk/landing-verify/landing-copy-verify/brief.md

# Brief: landing-copy-verify

## What
Writing verification has a landing input contract selected by the bound producer route. The coverage check and the proper-noun consistency check read the landing deliverables through the census from landing-census instead of a write-content manifest (A,B). They find missing or empty required sections, missing legal pages, placeholders and missing native evidence, accept landing field labels, and fail copy-verify with findings naming page, section and the landing producer. No landing repair loop is added (A). The website manifest path and its repairs are unchanged, and findings exit 1 while unreadable input exits 2. This leaf consumes the census of landing-census, the fresh copy recordings of landing-copy-sequence and the capture entry of phase-capture (A,B).

## Why
`check-writing-pages.ts` needs a write-content manifest (`:38-46`) and exits 2 without one (`:132`, `:161-164`), so copy-verify always ends with residue on landing copy (#260). Proper-noun consistency maps findings only through write-content units (`proper-noun-consistency.md:72`, `:74`). The recorded happy verify never ran the checker (`client-voice-spine.test.ts:1849` replays the PASS).

## Done-criteria
1. The recorded happy landing deliverables pass both writing checks with the checker run, and the phase completes with no residue.
2. A missing section sequence, a blank main section and a missing required legal page each fail naming the page and section. A missing sequence never yields an unchecked pass or a switch to the manifest shape.
3. A landing finding from either check names page, section and write-draft-landing-copy, and emits no write-content repair unit (A,B).
4. Website manifest cases and their repairs keep their results.
5. A fresh real copy-verify run on the fresh copy from landing-copy-sequence, captured through phase-capture, runs both checks on those deliverables and their evidence. The recording names the copy recording it consumed (A,B).


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/blueprint-walk/phase-capture/phase-capture/brief.md

# Brief: phase-capture

## What
One capture entry builds a stage's handoff from the real handoff resolver draft for a named blueprint and phase, adds only operator values recorded with the case, and launches a session only when the draft is RESOLVED. A MISSING or AMBIGUOUS draft stops before launch, naming the unresolved fields (A,B). Recorded upstream artifacts are staged into the consumer before launch. The landing capture script runs its stages through this entry, so any phase of the advertising-landing-page walk, and a website composition phase, can be captured by name through the existing session launcher and consumer (A).

## Why
`capture-landing.ts` hand-builds its handoffs and substituted the campaign brief for `wireframe_path` (`capture-landing.ts:360`, `:405`, `:422`, recorded in `landing/happy/meta.json:14`), so its recordings hid the producer gaps (#259, #273). receiving-contract-draft, landing-copy-sequence, landing-copy-verify and landing-composition each need a fresh real run made through the corrected walk, and standing design forbids a leaf extending capture machinery to prove its own product. This leaf delivers that machinery.

## Done-criteria
1. Capturing the advertising-landing-page research phase drafts its handoff through the resolver and records a real session with capture command, revision, date, session id, blueprint, phase and the operator values used.
2. A draft left MISSING or AMBIGUOUS stops before any session starts, naming the unresolved fields (A,B).
3. Every required key in a captured handoff comes from the resolver draft or the recorded operator values. No stage builds a required input by hand.
4. Existing landing recordings and the tests that replay them keep their results.


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/blueprint-walk/producer-walk-check/producer-walk-check/brief.md

# Brief: producer-walk-check

## What
The producer-consumer check covers every blueprint, read from the blueprint folders, and adds the consumer-to-producer direction: for each phase's route-required inputs, chosen as admission chooses them, a declared upstream source must come from an earlier phase of the selected walk. Operator inputs and output destinations are their own classes, and required inputs with no modelled source are listed by name and counted. The leaf also owns the combined landing chain proof. It consumes the settled contracts and fresh recordings of receiving-contract-draft, landing-copy-sequence, landing-copy-verify and landing-composition.

## Why
Every gap in this chart was found at dispatch, one run at a time. `validate-producer-consumer-bindings.ts` scans only three website blueprints (`:14`), starts from declared producer `consumers` (`:173`) and checks key presence, not order (`:144`, `:154`).

## Done-criteria
1. Every shipped blueprint passes, and the required inputs with no modelled source are listed by name with their count.
2. A missing producer, a producer only in a later phase, a wrong key and a wrong route each fail, naming blueprint, phase, route, key, intended producer and the broken edge.
3. A valid operator input and a valid output destination pass.
4. Mutually exclusive branches are never combined into one order.
5. Resolver drafts for advertising-landing-page copy-prep, copy-execution, copy-verify and composition-maps pass admission. The fresh prep and execution recordings pass the census and both landing writing checks, and the fresh copy-verify recording names that copy as its input. The fresh composition recording, which names that copy as its input, passes Gate 0 and Gate 12 replayed against the same census, with its planned pages and section order matching the census. No step uses a campaign brief as a wireframe or a fabricated IA or writer manifest (A,B).


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/blueprint-walk/receiving-contract-draft/receiving-contract-draft/brief.md

# Brief: receiving-contract-draft

## What
The handoff resolver drafts a skill's inputs from the same route-aware receiving contract admission checks, after resolving the phase's route, and keeps explicit phase and overlay values. In design-create-compositions, `component_map` is the `_component-map.json` file bound from design-create-components' output, and the IA file input is named `ia_path` across composition prep and finalize. A parsed page list stays a separate value. This leaf consumes the capture entry of phase-capture for its one real finalize run (A,B).

## Why
The resolver drafts from `SKILL.md` (`handoff-resolver.ts:1077`, `:1179`) while admission reads the route's first entry (`validate-handoff-schema.ts:1438`, `:1571`), so drafts for composition maps are rejected (#277). Website composition prep and finalize phases bind no inputs (`local-business-website.md:111-122`), so they meet the same mismatch.

## Done-criteria
1. A resolver draft for each website blueprint's composition-maps-prep and composition-maps-finalize phase passes admission with the real component map and IA file and no hand-added key.
2. For every phase of every blueprint, the keys the resolver drafts as required are the keys admission requires for that phase's route.
3. An explicit phase input or overlay value still replaces the drafted value.
4. Other skills keep their dependency key names, and `skill-dependencies.yaml` matches a fresh generation from producer declarations.
5. A fresh real website composition-maps-finalize run, captured through phase-capture from a resolver draft, reads the IA file through `ia_path` in Gate 0 and Gate 12 and finishes with the gates passing (A,B).


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/EPIC.md

# Epic: check-accuracy

- [coverage-roles](coverage-roles/ISSUE.md): render coverage reads copy from one role projection instead of key names (#242)
- [meta-summary-table](meta-summary-table/ISSUE.md): meta-mapping parsing keeps escaped pipes and takes pages from the summary table (#243)
- [template-faq-headings](template-faq-headings/ISSUE.md): template extraction sets FAQ headings and bold lead-in titles (#252)
- [schema-guide-types](schema-guide-types/ISSUE.md): the structured-data guide drops the nonexistent MedicalSpa type (#253)
- [font-variables](font-variables/ISSUE.md): font delivery resolves font-family through custom properties (#265)
- [noindex-dist-root](noindex-dist-root/ISSUE.md): both noindex scans read the real build folder and fail when it is missing (#270)
- [mockup-dependency-kinds](mockup-dependency-kinds/ISSUE.md): mockup dependencies separate resource loads from navigation (#271)
- [motion-probe-scroll](motion-probe-scroll/ISSUE.md): the motion probe scrolls instantly so smooth scroll cannot skew it (#272)
- [component-loader](component-loader/ISSUE.md): one state- and root-aware component Props loader (#276)
- [gate-anchors-labels](gate-anchors-labels/ISSUE.md): Gate 12 resolves mockup anchors and reads landing field roles (#278)
- [media-identity](media-identity/ISSUE.md): the media publisher joins assignment and bundle paths on one identity (#286)
- [fidelity-wrapper-root](fidelity-wrapper-root/ISSUE.md): the fidelity check compares the section inside the component wrapper (#287)
- [extracted-entries](extracted-entries/ISSUE.md): the extracted-entries check passes correct landing data through the shared owners (#288)
- [body-links](body-links/ISSUE.md): satellite body links are read by the Markdown parser (#289)


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/body-links/body-links/brief.md

# Brief: body-links

## What
`bodyLinks` reads body links with the repo's existing Markdown parser, so a link whose URL has balanced parentheses is read whole. Footer links and link order stay as today, and pool URLs are never rewritten.

## Why
The link regex stops a URL at its first `)`, so a dilutor such as `https://en.wikipedia.org/wiki/Eastside_(King_County,_Washington)` is never found, and every page assigned it fails assembly with `dilutor_link_missing` even after a rerun (#289).

## Done-criteria
1. A body with an assigned dilutor link whose URL has balanced parentheses assembles, and the full URL survives through finalization and network verification.
2. Removing that link, or replacing it with a different parenthesized URL, still fails `dilutor_link_missing`.
3. Images are not read as links, and footer links keep their current order relative to body links.
4. A recorded real writer body that passes today still yields the same links in the same order (A,B).


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/component-loader/component-loader/brief.md

# Brief: component-loader

## What
One component loader serves the checks that read component Props. It reads by the component map entry's state and resolves from an explicit component root that its caller passes. An entry with no separate file (inline or needs-creation) causes no file read, while a `matched` entry with an empty, directory or missing file is a named finding.

## Why
`check-candidate-bindings.js` joins an empty `astroComponent` to the map folder, `existsSync` passes on the folder, and `readFileSync` crashes with EISDIR, so Gate 12 cannot run on a component map the producer wrote correctly (#276). The same read is copied in the extracted-entries check.

## Done-criteria
1. Gate 12 runs to its verdict on a real producer component map whose unbuilt entries carry `astroComponent: ""`, and reads no file for them.
2. An inline component with no separate file passes.
3. A `matched` entry whose `astroComponent` is empty, names a directory, or names a missing file gives a named finding naming the entry, never a crash.
4. Gate 12 and the extracted-entries check load Props through the same loader. Gate 12 resolves a `matched` entry, flat or category-relative, under the component root its caller binds (`src/components`, or `src/offers/<slug>/components` for an offer build), and a `matched` entry with no bound root is a named finding (A,B).


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/coverage-roles/coverage-roles/brief.md

# Brief: coverage-roles

## What
Render coverage builds its expected copy from one projection: the copy-role paths of the section vocabulary, the component props the composition records as shown, and secondary prose. Image and treatment metadata stop reading as missing copy, a label and body rendered as separate elements pass, and a data field outside the projection that is not classed as link, asset or structure is reported by its path.

## Why
Render coverage turns every scalar left after a short skip list into expected visible copy, so image and treatment metadata (`source`, `treatment` and its children) are reported as missing copy, and a `Label: body` value fails when the component renders label and body as separate elements (#242). Adding keys to the skip list repeats the miss on the next metadata key.

## Done-criteria
1. A page whose data carries image metadata (`slot`, `src`, `alt`, `source`, `treatment` and its children) and whose rendered page shows all its copy passes render coverage with no finding for any metadata field.
2. A label-and-body value rendered as separate label and body elements passes. Deleting the body while keeping the label fails.
3. Deleting an ordinary visible paragraph, or a short visible typed value, from the rendered page fails.
4. A component-specific prop the composition records as shown under a noncanonical name, such as `headingLine1` or `categoryLabel`, passes when rendered and fails when its rendered text is deleted.
5. Deleting secondary-page prose from the rendered page fails.
6. A data field outside the copy projection and not classed as link, asset or structure is reported by its path as unclassified, never dropped from coverage.
7. Every field path of the section vocabulary carries exactly one role (copy, link, asset or structure) in the one shape authority, and the extracted-entries check can read the same roles.
8. The recorded real build and render coverage run of the composition spine still passes.


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/extracted-entries/ISSUE.md

# Issue: extracted-entries

- [extracted-entries](extracted-entries/brief.md): the extracted-entries check passes correct landing data through the shared owners (#288)


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/extracted-entries/extracted-entries/brief.md

# Brief: extracted-entries

## What
The extracted-entries check passes correct, complete extracted data: secondary units are checked against their own extraction contract, components load from the project's component root through the shared loader, writer units come from the shared role-aware inventory, field roles come from the shared vocabulary, and Markdown values are compared as rendered copy and link relations.

## Why
On a landing page whose data holds all writer copy, the check reported 46 findings, halted on secondary legal pages, resolved components from the map folder, matched image fields and extractor keys against writer copy, and misread Markdown values, so `src/data/_approved/` was never saved (#288). This leaf consumes three outputs: the state- and root-aware Props loader from component-loader, the role-aware writer inventory from gate-anchors-labels and the vocabulary field roles from coverage-roles.

## Done-criteria
1. A complete landing extraction with secondary legal pages, integrated images, Markdown FAQ and consent links, notes and a bridge line passes with zero findings when run from the project root with the component map left in the deliverables folder.
2. A secondary unit with no composition is checked against its extraction contract, and missing secondary data fails. Neither halts the run.
3. Each planted defect fails for its own reason: a dropped note, a broken privacy route, a blank displayed label, an invalid Props value and missing required media.
4. Image metadata fields and keys the extractor writes by design give no `unresolved-ref` or `props-misfit`.
5. The recorded real extraction of the composition spine and the existing regression cases keep their current results.


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/fidelity-wrapper-root/fidelity-wrapper-root/brief.md

# Brief: fidelity-wrapper-root

## What
The fidelity check's library authority compares the built component with the element inside the `comp-*` wrapper that carries the declared `data-section`, for tag and class, as the component contract builds it. A missing or ambiguous root fails.

## Why
The contract puts `comp-*` ids on a wrapper `div` around the semantic root, and the check compares the wrapper's tag and class with the built `section`, so every correct section fails as a tag mismatch (#287).

## Done-criteria
1. A library whose `comp-*` wrapper div holds the matching semantic root, with extra showcase classes on the wrapper, passes against the built component.
2. Changing the built root's tag, or removing a required class from it, fails.
3. A wrapper with no descendant matching its declared root value, or with two, fails naming the component. A nested block carrying a different `data-section` value does not make the root ambiguous (A,B).
4. The variant-intent exception and the existing fidelity recording keep their current results.


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/font-variables/font-variables/brief.md

# Brief: font-variables

## What
The font delivery check resolves `font-family: var(--x)` through the custom property declarations in the same file, checking the union of every declaration's families, with nested fallbacks resolved. A `var()` whose property the file never declares uses its fallback, and halts by name only when no usable family remains (A,B). The note, file, license and provider checks stay as they are.

## Why
`check-font-delivery.ts` captures `var(--font-body)` as a family name and splits declarations on commas without reading functions, so a correct mockup that sets fonts through custom properties halts with `FONT_NOTE_STALE` (#265).

## Done-criteria
1. Each recorded generated variant that sets fonts through custom properties passes with its delivery note.
2. A family reached through `var()` with a nested fallback, and one set by an inline style override, pass when delivered.
3. A non-generic family in any declaration of a custom property in the file, absent from the delivery note, halts with `FONT_NOTE_STALE` naming it, even when another declaration of the same property is the one in effect.
4. A `var()` naming an undeclared custom property with a delivered fallback passes. The same reference with no fallback halts with its own code naming the property, and that code reaches the finalize and publish halt instructions with its diagnostic intact (A,B).
5. A file with only generic families, or no font declarations, still passes, and a missing local font file still fails as today.


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/gate-anchors-labels/gate-anchors-labels/brief.md

# Brief: gate-anchors-labels

## What
Gate 12 resolves an in-page fragment against the ids in its route's approved mockup markup as well as writer heading slugs, and its writer inventory reads the landing copy's field roles, so a structural section label is structure while the display heading, bridge and note bodies stay required copy.

## Why
Gate 12 knows only anchors made from copy headings and treats every Markdown heading as visible copy, so a correct landing page fails with `unresolved-ref` on CTAs to mockup form ids and `unbound-unit` on its section labels, and the operator has to accept a FAILED validation (#278).

## Done-criteria
1. A landing page whose copy follows the landing copy contract and whose CTAs link to form section ids in the approved mockup passes Gate 12 with no `unresolved-ref` for those CTAs and no `unbound-unit` for its section labels.
2. Removing the anchor target from the mockup while keeping its CTA gives `unresolved-ref`.
3. Removing a visible display heading while keeping its section label gives a finding.
4. The bridge line and note bodies stay required: removing one gives a finding.
5. The recorded real composition of the composition spine still passes Gate 12.
6. The extracted-entries check reads the same role-aware writer inventory.


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/media-identity/media-identity/brief.md

# Brief: media-identity

## What
The site media publisher normalizes a reviewed assignment's repo-relative identity and the bundle's delivered path into one contained identity, used for closure, lookup, dedupe and rewrite. A nonempty reviewed fill whose bytes are missing fails by name at assignment instead of dropping the slot.

## Why
The assignment writes the composition's repo-relative `media_path` as `source_identity`, while the publisher keys bundle files by bundle-relative `delivered_path`, so a correct reviewed image halts as a missing derivative. When the reviewed file is missing, the assignment silently drops the slot and nothing later catches it (#286).

## Done-criteria
1. Assignment output for a composition with a reviewed repo-relative media path, fed unedited to the publisher, keeps the image in closure, publishes it at its public URL and rewrites the data to that URL.
2. A wrong derivative hash fails by name, and an identity outside the bundle fails by name. Two valid different paths sharing a basename each publish their own exact asset. Nothing joins by basename or hash alone (A,B).
3. A nonempty reviewed fill whose bytes are missing fails with page, section, slot and source path.
4. Template placeholder fills and unfilled slots keep their current assignment and gap behavior.


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/meta-summary-table/meta-summary-table/brief.md

# Brief: meta-summary-table

## What
The meta-mapping parser keeps an escaped pipe inside its cell, takes page membership from the summary table only, and lets per-page detail blocks enrich only rows the table holds. A backticked route matches the same row as the plain route.

## Why
`splitMarkdownRow` splits on every `|`, including `\|` inside titles, and `parsePageMappingTables` adds a plan row for every detail block below the summary table, so the meta coverage plan contradicts itself and the verifier falls back to a hand comparison (#243).

## Done-criteria
1. A summary-table title containing `\|` parses as one cell holding a literal `|`.
2. A mapping with a summary table and per-page detail blocks yields exactly one plan row per summary row, and detail blocks add fields only to rows the table holds.
3. A detail block for a route the summary table lacks adds no plan row.
4. A backticked route in the table or a detail block matches the same row as the plain route.
5. Removing one page's summary row removes that page from the plan.


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/mockup-dependency-kinds/mockup-dependency-kinds/brief.md

# Brief: mockup-dependency-kinds

## What
Mockup dependency collection classifies each HTML reference by element, attribute and relation before mapping it. Resource loads are dependencies, while page links, canonical and alternate links and form destinations are navigation, which is left unchanged and never required to exist as a file. Import rewriting and closure use the same classification.

## Why
`mockup-dependencies.ts` maps `src`, `href`, `poster` and `action` by attribute name alone, so a correct mockup with `href="./"`, a page link or a canonical URL is refused at selection as a missing dependency (#271).

## Done-criteria
1. A mockup with `href="./"`, relative page links, a canonical link and a form action is selected and imported, and those attributes are unchanged after import.
2. Stylesheet, script, image, `srcset`, `poster`, CSS `url()` and `@import` references still rewrite and resolve, and deleting one referenced file fails naming it.
3. An existing contained extensionless resource enters closure and imports, and deleting it fails naming it. A symlink that escapes the root still fails (A,B).
4. Import rewriting and dependency closure classify the same reference the same way.


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/motion-probe-scroll/motion-probe-scroll/brief.md

# Brief: motion-probe-scroll

## What
The motion probe positions each control with instant scrolling, so a page's CSS smooth scrolling never makes it measure a control mid-scroll. The bounded settle for the control's own effect stays.

## Why
The probe calls `scrollIntoView` without a behavior, so under `scroll-behavior: smooth` it samples while still scrolling and reports a working FAQ as `control_no_effect` (#272).

## Done-criteria
1. On a page with smooth scrolling on the root and on a nested scroll container, an initially offscreen working FAQ control reports its effect, and neither the smooth scrolling nor the starting position changes that verdict (A,B).
2. An inert button on the same page still reports `control_no_effect`.
3. The synchronous no-JavaScript path also positions instantly before sampling.
4. A page without smooth scrolling gives the same verdicts as today.


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/noindex-dist-root/noindex-dist-root/brief.md

# Brief: noindex-dist-root

## What
Both all-noindex scans in the Workers deploy read the built folder through the same base the deploy uses for its assets, and a missing required build folder is a named failure with the resolved path instead of a "not all noindex" verdict. Zero HTML pages stays distinct from an indexable page.

## Why
Prep and static bring-up join `project_root` with the repo-relative `output_dir`, so a subfolder project reads `<repo>/website/website/dist`, and the missing folder reads as "not all noindex" with no warning. An all-noindex subfolder site then takes the sitemap path and can halt on a sitemap it never needed (#270).

## Done-criteria
1. A subfolder project (`repo_subdirectory: website`, `output_dir: website/dist`) whose built pages are all noindex takes the noindex path at prep and at static bring-up.
2. The same project with one indexable page takes the indexable path at both callers.
3. A root-layout project behaves at both callers as it does today.
4. At bring-up a missing build folder fails with a named error carrying the resolved path. At prep a missing build folder is recorded as not scanned, claims no noindex skip and still requires the finalizer pair. Neither reports an indexable verdict (A,B).
5. An existing build folder with zero HTML pages is reported as empty at both callers, claims no noindex skip, and is never reported as an indexable page (A,B).
6. The deploy config docs describe `project_root` as the local build root, matching the code.


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/schema-guide-types/schema-guide-types/brief.md

# Brief: schema-guide-types

## What
The structured-data guide stops offering `MedicalSpa`, which is not a schema.org type. The `HealthAndBeautyBusiness` row keeps its other subtypes, and no substitute type is added in its place.

## Why
`schema-structured-data-guide.md:202` lists `MedicalSpa`, `https://schema.org/MedicalSpa` returns 404, and planning picked it for a med-spa site, so all 14 indexable pages carried an organization type search engines do not recognize (#253).

## Done-criteria
1. The guide names no `MedicalSpa` type anywhere.
2. The `HealthAndBeautyBusiness` row still lists `BeautySalon`, `DaySpa`, `HairSalon` and `NailSalon`, and no other row changes.


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/template-faq-headings/template-faq-headings/brief.md

# Brief: template-faq-headings

## What
Template-family extraction sets an FAQ entry's `heading` from its section heading, and splits a list item of the form `**Lead-in.** body` into the bold lead-in as title and the rest as description before trying the colon or dash split.

## Why
`extract-template-family.ts` builds `faq` entries without `heading`, although the shape contract lists it, so every FAQ renders without a title. `splitTitleDescription` strips `**` before splitting on `:` or a dash, so a `**Lead-in.** body` item puts the whole text in `title` and leaves `description` empty (#252).

## Done-criteria
1. An extracted FAQ entry carries the section's heading text in `heading`.
2. A list item `**Lead-in.** body text` extracts the lead-in as `title` and `body text` as `description`.
3. A list item `Title: description` without a bold lead-in still splits on the colon, and an item with neither keeps its whole text in `title` as today.
4. No writer text is lost: the lead-in and the body each appear in the extracted entry exactly once.
5. Running the extraction script on the composition spine's recorded writer copy and composition keeps every unaffected section's content, and its output still passes the downstream consumer check (A,B).


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-fleet-unattended/EPIC.md

# Epic: emdash-fleet-unattended

- [unit-runtime](unit-runtime/ISSUE.md): fleet timers start from any repo path and find their tools at boot (#198, #200)


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-fleet-unattended/unit-runtime/ISSUE.md

# Issue: unit-runtime

- [unit-runtime](unit-runtime/brief.md): fleet timers start from any repo path and find their tools at boot (#198, #200)


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-fleet-unattended/unit-runtime/unit-runtime/brief.md

# Brief: unit-runtime

## What
schedule-install renders both fleet service units so they run from any repo path and before login. ExecStart quotes and escapes each argument behind the `:` prefix, WorkingDirectory doubles `%`, and each unit carries a quoted `Environment="PATH=..."` captured at install with Bun's directory first. Install refuses a backslash path and a PATH missing bun, node, python3 or git, and checks each service before enabling any timer. The procedure says to re-run schedule-install after the runtime moves (A,B).

## Why
Unquoted ExecStart splits a repo path with a space, and `%` or `$` are expanded by systemd (#198). The units set no PATH, so at boot the children cannot find bare `bun`, and backup's python3 and git and Wrangler's `node` depend on the same PATH (#200). Install verified the services after login, under the login PATH, so it passed on hosts that fail at boot. That sensor checked the wrong environment.

## Done-criteria
1. From a repo and fleet path holding a space, `%`, `"`, `$`, `#` and `+`, a disposable unit rendered by the real renderer starts its script with the exact argv and working directory.
2. The rendered unit carries exactly the captured PATH, and a cleaned child (`env -i`) given that PATH launches bun, node, python3 and git through the existing child environment. With a restricted PATH that omits node and cannot reach it through manager or system directories, the pinned Wrangler launch fails by name (B F1).
3. Install fails by name, before writing any unit, on a repo or fleet path containing a backslash and on a captured PATH where bun, node, python3 or git does not resolve.
4. The install enables neither timer until both service checks succeed. If either check fails, it issues no timer-enable command. Timers enabled before the invocation are not disabled (B F3).
5. The schedule-install procedure states the re-run after a runtime move, before the old runtime is removed.


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-launch/EPIC.md

# Epic: emdash-launch

- [launch-inputs](launch-inputs/ISSUE.md): the EmDash local build gets its site URL, and launch refuses bad inputs before it opens Access (#234)
- [admin-csp](admin-csp/ISSUE.md): EmDash admin pages keep the CSP EmDash core sets for them (#274)
- fresh-bringup (held): first launch creates its own repo connection and trigger after Access, setup before claim, content after import (#236, #237), waiting on a live grant
- launch-recovery (held): D6 placeholder recovery after a failed bring-up (#235), blocked by fresh-bringup, waiting on a live grant
- d1-location (held): D1 location required before a new database (#239), waiting on a live grant


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-launch/admin-csp/ISSUE.md

# Issue: admin-csp

- [admin-csp](admin-csp/brief.md): EmDash admin pages keep the CSP EmDash core sets for them (#274)


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-launch/admin-csp/admin-csp/brief.md

# Brief: admin-csp

## What
The kit Worker wrapper keeps a Content-Security-Policy the upstream response already carries on `/_emdash` and `/_emdash/...`, and sets the site CSP only when that response has none. Everything outside that namespace and the preview noindex are unchanged (A,B).

## Why
`wrapResponse` sets the site CSP on every response after the app runs (`.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-worker.ts:68`), so it replaces the CSP EmDash core 1.0.1 sets on admin responses (`node_modules/emdash/src/astro/middleware/auth.ts:304-338`) and the sandbox CSP on media files (`node_modules/emdash/src/astro/routes/api/media/file/[...key].ts:82-89`). On the kit test site that drops `img-src https: data: blob:`, `form-action 'self'` and the storage and registry origins (#274). Core leaves some responses without a CSP (setup HTML, public APIs, early errors, `auth.ts:100-303`), and those keep today's site CSP.

## Done-criteria
1. A `/_emdash/...` response that already has a CSP keeps it byte-identical, including a media response with `sandbox; default-src 'none'`.
2. A `/_emdash/...` response with no CSP gets the site CSP, as today.
3. `/_emdash-other`, `/` and other site paths get the site CSP and security headers as today. A non-canonical host still gets noindex.
4. In the existing Miniflare wrapper test, an upstream `/_emdash/admin` response carrying the pinned core's real `buildEmDashCsp` output (imported from `node_modules/emdash`) leaves the wrapper with that exact policy, `form-action 'self'` included.


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-launch/launch-inputs/ISSUE.md

# Issue: launch-inputs

- [launch-inputs](launch-inputs/brief.md): the EmDash local build gets its site URL, and launch refuses bad inputs before it opens Access (#234)


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-launch/launch-inputs/launch-inputs/brief.md

# Brief: launch-inputs

## What
- `runEmdashBringUp` passes `emdash.site_url` into `buildEmdashProject` (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:2805`), which runs the local build with `SITE` set to it, overriding any inherited SITE, and keeps the build's own error output (A,B F2).
- `runLaunch` runs prep (`deps.runPrep`, with its local config and evidence writes), the conversion-receipt and package-path checks, and the import's existing package-existence check (`dev-build-emdash/scripts/import.ts:195`) before it opens the Access gate. `commitExactFiles` and every external mutation keep their order after the gate proof. The checks are reused, not copied. A refusal there leaves no Access app, token or gate record (A,B F1, F4).

## Why
The local build spawns with no SITE (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:2670-2681`), while the remote build gets SITE through trigger variables (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:2712-2725`), so every first launch failed with EMDASH_BUILD_FAILED (#234). Prep and the receipt checks need nothing from the gate (the prep handoff uses only config and the admin email, `.claude/skills/dev-build-emdash/scripts/launch-core.ts:576-605`), yet they run after `openGate` (`.claude/skills/dev-build-emdash/scripts/launch-core.ts:519` vs `:608-635`). A bad input therefore leaves an Access app and service token open and feeds the recovery trap in #235.

## Done-criteria
1. The local EmDash build child receives `SITE` equal to `emdash.site_url` even when the parent env holds a different SITE. A failing build halts EMDASH_BUILD_FAILED with the build's stderr.
2. The kit test site (`dev-build-astro/test/emdash-kit/site`) builds with its pinned dependencies through `buildEmdashProject`'s real spawn and a valid configured site URL. Deliberate break: with the SITE injection removed, in an isolated copy with SITE and CF_PAGES_URL absent and no env file copied or loaded, the same build fails with `SITE_URL_MISSING`. Both runs record whether `require is not defined` appears. (B F3)
3. A launch whose prep refuses (for example a workers.dev host mismatch), whose conversion receipt is invalid, or whose valid receipt names a package that does not exist halts before `openGate` is called: no gate record, no Access call, no `launch.json` gate entry. (B F4)
4. A valid launch still calls prep, gate, commit, bring-up, claim, import and close, with prep and the input checks now before the gate and the commit still after the gate proof, and `launch.json` holds the same keys.


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-speed/EPIC.md

# Epic: emdash-speed

- [image-delivery](image-delivery/ISSUE.md): CMS images on converted EmDash sites are served resized as WebP through the Images binding, and the conversion image check proves the right original behind each slot (#264)
- cache-proof (held): deployed purge, SWR and cache-status proof that sets the page cache lifetime per route (#263), waiting on a live grant


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-speed/image-delivery/ISSUE.md

# Issue: image-delivery

- [image-delivery](image-delivery/brief.md): CMS images on converted EmDash sites are served resized as WebP through the Images binding, and the conversion image check proves the right original behind each slot (#264)


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-speed/image-delivery/image-delivery/brief.md

# Brief: image-delivery

## What
- `withAlt` (`.claude/skills/dev-build-astro/kit/emdash/adapters.ts:180-197`) emits `src` as `/_image?href=<encodeURIComponent(file route)>&w=1920&f=webp` for a stored media record with a storage key and no string `src`, and for a root-relative raw file-route string (`/_emdash/api/media/file/...`). A value already pointing at `/_image`, absolute URLs, other strings and existing `src` values stay unchanged. The record keeps its id, storage key and meta. (A; B F3)
- The kit image wrapper (`.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-image.astro`) replaces a `src` that is the adapter's delivery URL with that URL's `href` before passing the value to core `Image`, for keyed records and string-derived objects alike. Core then transforms the raw file route once (`node_modules/emdash/src/components/EmDashImage.astro:139-143`). Any other explicit `src` passes through unchanged. (A; B F2)
- Compare (`.claude/skills/dev-build-emdash/scripts/lib/compare.ts:271-305`) checks each EmDash image by its original. A recognized transform is a served `src` whose path is `/_image` on the page's own origin and whose `href`, parsed once with URL parsing, resolves to `/_emdash/api/media/file/` on that origin, root-relative or absolute as core `Image` emits it. Its original is fetched, and its sha1 must equal the approved image's sha1. The approved side and any other `src` keep served-byte sha1. A recognized transform with a missing or invalid `href` fails. Delivery is observed separately from identity: the served `src` must return HTTP 2xx bytes that sharp decodes as an image (`package.json:236`), and its byte count stays under the 20 MiB budget. Alt, dimensions and crop keep their checks. A failed fetch of an expected image on either side is a mismatch, never an equal null (`.claude/skills/dev-build-emdash/scripts/lib/compare.ts:111`). (A,B; B F3)

## Why
Client uploads are served as original files, so one phone photo can weigh megabytes (#264). Every CMS image passes through the adapter, so fixing it there covers every converted component on every site without editing components. The old check required served bytes to equal the static build's bytes, so any resize failed conversion, and two failed fetches compared equal. Upload already refuses a changed original (`.claude/skills/dev-build-emdash/scripts/fill-local.ts:385`), so comparing the original behind each slot proves both identity and integrity in one rule.

## Done-criteria
1. Adapter unit cases: a stored record with a storage key gets the `/_image` src with the encoded file route, `w=1920` and `f=webp`, and keeps id, storage key and meta. A same-origin file-route string is wrapped the same way. An `/_image` value, an external URL string and a record with a string `src` are unchanged.
2. `bun run test:e2e:emdash-kit` (the kit fixture through `startLocalEmDash` with local IMAGES): a plain `<img>` section fed by the adapter renders the `/_image` src, and fetching it returns an image that sharp decodes as WebP no wider than 1920 px for a source wider than 1920 px. The wrapper renders a keyed record, a string-derived object, a keyed record with an explicit non-adapter `src`, and an already transformed input, and no rendered URL nests `/_image` inside `href`. The existing wrapper assertions (`e2e.spec.ts:303`) still pass.
3. `bun test ./.claude/skills/dev-build-emdash/test/crawl-compare.test.ts`: the real write-profile, build-seed and fill-local output (`crawl-compare.test.ts:47`) passes crawl-compare (`:187`) with resized served images, and the same generated page with two same-sized images swapped fails `image-digest`.
4. Compare fails, in `test/unit/compare.test.ts` over a local HTTP server: an original whose bytes differ from the approved image, a matching original with delivery returning an HTTP error, HTTP 200 non-image data or HTTP 200 corrupt image bytes, a failed original fetch, a recognized transform with missing or malformed `href`, and an expected image whose fetch fails on either side.
5. Deliberate breaks: revert the adapter `src` (criteria 1 and 2 red), restore served-byte sha1 equality (criterion 3 red), restore null-equal digests (criterion 4 red).

Not promised: responsive `srcset` and hero priority for converted components (recorded gap against the emdash-cms media lock, follow-up offered). Page cache lifetime (held leaf cache-proof).


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/frozen-status-read/ISSUE.md

# Issue: frozen-status-read

- [frozen-status-read](frozen-status-read/brief.md): frozen 0.3.0 satellite networks render status and run the shutdown lane from their recorded configs (#194)


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/frozen-status-read/frozen-status-read/brief.md

# Brief: frozen-status-read

## What
- Status's config check validates only what status reads: the containing objects and `client.industry`, `geography.city`, `geography.region`, `package.size`, `package.tier`, `cross_link_mode`, each leaf constraint taken by `$ref` from the writer schema `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json`. Other config properties are outside the check. The writer schema and `readSatelliteConfig` are unchanged. No config is rewritten.
- STATUS keeps the lifecycle state and shows teardown progress as a separate value from `tear_down_state`: absent when not recorded, inactive for `none`, and the recorded running, failed, cooldown, archived or aborted outcome otherwise. During teardown, recommendations offer no build, deploy or cadence step. Status never writes the ledger. (A,B F3)
- The four frozen-lane wrappers (`admin-satellite-status`, `admin-satellite-decommission`, `-stage2`, `-abort`) draft their handoffs with `--mode direct`. The decommission wrappers run the status refresh after the teardown result, report a refresh failure as its own failure with its code, and never repeat teardown.
- The runbook's frozen-network line (`.claude/workspaces/seo/satellite-network/runbook.md:91`) says status and shutdown run on frozen networks in direct mode. (A,B)

## Why
Status validates the whole config against today's 0.6.0 schema (`.claude/skills/cast-satellite-status-report/scripts/preflight.ts:20`) and then reads six fields (`scripts/gather-network-state.ts:152-158`). A frozen network's 0.5.0 config fails on the version const and `link_payload_config`, so status halts and STATUS goes stale, including after each shutdown step (#194). The old blueprint was retired, so a blueprint-mode handoff on such a workspace fails `unreadable-blueprint`, and the wrappers never say which mode to use (`.claude/hooks/infrastructure/handoff-resolver.ts:1172-1175`).

## Done-criteria
1. Status renders through its real entry point for a labelled synthetic frozen case and for a current 0.6.0 network. The frozen case uses the 0.5.0 config example shipped at `3a60ccc27^` (`.claude/workspaces/seo/satellite-network/examples/satellite-network-config.example.json`) with a 0.3.0 ledger and complete site artifacts (persona included) whose identities match that config. Each card shows its site's recorded business name and deploy details, with no fallback card, and the config bytes are unchanged afterwards. A wrong site-root binding or a removed persona turns this red. (A,B F1, F2)
2. A config missing any one of the six fields, or with one null, halts `INVALID_NETWORK_CONFIG` naming the field (deliberate break: restore the full writer-schema check and criterion 1 goes red).
3. In the existing shutdown proof, the real status entry point runs after stage 1, stage 2 and abort, reading the post-teardown ledger. Each STATUS shows that step's teardown progress beside the lifecycle state, and teardown-time recommendations offer no build, deploy or cadence step. Absent and `none` show no progress, and a recorded running and a failed state display as recorded. The proof names the config, ledger and site paths each reader resolves. A dropped teardown value or lifecycle-only recommendations turn it red. (A,B F2, F3)
4. After a real local teardown step, a status run on a deliberately invalid config returns its error code, leaves the committed teardown result and the prior STATUS bytes unchanged. The decommission wrappers' text tells the agent to report that code, keep the teardown outcome, and not retry teardown for a refresh-only failure, reviewed for meaning. This test does not prove agent adherence. (A,B F4)
5. A completed direct handoff for a workspace whose `state.md` names `blueprint: satellite-network` passes the existing Skill admission harness with saved state unchanged. The blueprint-mode counterpart is refused, and selecting `satellite-network` still fails as unknown. Each of the four wrappers names `--mode direct`. Deliberate break: apply blueprint resolution to the direct handoff. (A,B F5)


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/redirect-inventory/EPIC.md

# Epic: redirect-inventory

- [inventory-projection](inventory-projection/ISSUE.md): The redirect inventory reads a real Screaming Frog CSV, keeps HTML and PDF server paths, handles anchors and hashbang routes, and reports what it left out (#267 part)
- run-binding (held): approved profile selection and binding to the run pull returns or a named run (#267 rest), waiting on a real crawl grant shared with seo-crawl-exports


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/redirect-inventory/inventory-projection/ISSUE.md

# Issue: inventory-projection

- [inventory-projection](inventory-projection/brief.md): The redirect inventory reads a real Screaming Frog CSV, keeps HTML and PDF server paths, handles anchors and hashbang routes, and reports what it left out (#267 part)


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/redirect-inventory/inventory-projection/inventory-projection/brief.md

# Brief: inventory-projection

## What
- `.claude/skills/test-audit-technical-seo/scripts/build-redirect-inventory.ts` drops its private `parseCsv` (`:80-100`) and uses `scripts/lib/parse-csv.ts` (`:36`, BOM strip at `:56`). Required columns are `Address`, `Status Code` and `Content Type`. A missing one fails naming the file and headings. (A,B)
- The projection (`:200-221`) keeps rows with status 200 whose media type, taken before `;`, trimmed and lowercased, is exactly `text/html` or `application/pdf`. Every other row is excluded with a reason: `status`, `media-type` (grouped by the normalized value, blank included) or `hashbang`. (A,B)
- An ordinary anchor is removed from the source and from the canonical fallback (`:131-139`, `:214`), keeping `original_url` as the crawled URL in URI serialization (`new URL(address).href`, query and ordinary anchor kept). The canonical, explicit or fallback, is serialized the same way after anchor removal, so non-ASCII paths pass the schema's `format: uri` (`.claude/skills/test-audit-technical-seo/schemas/existing-url-inventory.schema.json:18,23`). Diagnostics keep the raw CSV strings. Rows that then share a path coalesce when status and canonical agree. If they disagree, the run fails listing every original URL. A source whose hash starts `#!` is excluded as `hashbang` and its original URL is listed. (B)
- Distinct eligible HTML or PDF query variants that collapse to one path fail, naming the path and every original URL (replacing the file-only message at `:219`). (A,B)
- The CLI's JSON line (`:286`) adds a summary: raw data rows, excluded rows by reason, coalesced rows, emitted entries, and the hashbang URLs. Raw rows equal excluded plus coalesced plus emitted. The counts come from the same classification that produces entries. The inventory file and its schema are unchanged. (A,B)
- The prep subroutine (`.claude/skills/test-audit-technical-seo/subroutines/prep/redirect-inventory.md`) records the summary in the skill's execution log and names hashbang routes as client routes outside server-path coverage. The verifier's `coverage_basis.surface` (`.claude/skills/test-verify/scripts/verify-redirect-continuity.ts:361`) and the matching text in `.claude/skills/test-verify/subroutines/verify/redirect-continuity.md:47,49` and `.claude/extensions/redirect-continuity/extension.md:5,21` say eligible crawled HTML and PDF server paths, with collection exclusions in the prep log. (B R1)

## Why
The inventory is the redirect-coverage sensor. Counting every 200 row as a page made a real crawl fail on its first BOM, then on asset query variants, then on a hashbang store route (#267). Its scope is the server paths a redirect can serve.

## Done-criteria
1. Replaying the recorded real crawl CSV (`issues/chart/seo-crawl-evidence/recordings/sd-controlled-2026-10-13/internal_all.csv`, UTF-8 BOM, MIME parameters, a query URL) through the changed projection gives six HTML entries, the two `café` addresses serialized as `%C3%A9` paths in source, original and canonical, a summary whose counts balance, and an inventory that the real schema and `buildProposedMap`'s inventory read accept.
2. Synthetic variations of that CSV: an asset pair `style.css?v=1` and `?v=2` is excluded as `media-type` with no collision. A PDF row is kept. A missing `Content Type` column fails. `/page#top` beside `/page` coalesces. `/page#top` alone yields `/page`. Two anchor rows on one path with different canonicals fail listing both URLs. `/store#!/~/cart` beside `/store` is excluded as `hashbang` and listed, and `/store` stays. A blank canonical on an anchor row resolves to the fragment-free URL. Two HTML query variants on one path fail listing both URLs. Two PDF query variants on one path fail the same way.
3. `bun run test:redirect-continuity` passes, including the verifier's narrowed surface text.
4. Deliberate breaks: restore the private parser (criterion 1 red on the BOM), drop the media-type filter (asset case red), throw on fragments again (anchor cases red).

Not promised: profile selection and run binding (held leaf run-binding), proof on a real public crawl.


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-current/EPIC.md

# Epic: satellite-current

- [cadence-inputs](cadence-inputs/ISSUE.md): the drip engine reads the canonical v2 config and ledger and derives its inputs from existing stocks (#214)
- cadence-capture (held): bounded local capture of the real cadence entry (prerequisite)
- cadence-ideation (held): real model ideas and update dilutor fit (#188)


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-current/cadence-inputs/ISSUE.md

# Issue: cadence-inputs

- [cadence-inputs](cadence-inputs/brief.md): the drip engine reads the canonical v2 config and ledger and derives its domains, candidates, bans and pages from existing stocks (#214)


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-current/cadence-inputs/cadence-inputs/brief.md

# Brief: cadence-inputs

## What
The drip engine finds the network's config and ledger through `network-paths.ts` by network id. It derives site domains from the ledger, reads candidates with their source fields from the frozen research citations, and reads one ban policy list from the control config, where `[]` is valid. The page inventory stays derived, and missing expected published pages fail against the deployed snapshot. The config schema and runbook match. The approved-pool envelopes stay until cadence-ideation retires them (A,B).

## Why
The engine reads `network-config.json` under `--network-root` (`.claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts:773-774`), which no v2 step writes, so every live network halts `MISSING_INPUT` (B P4) (#188, #214). It wants copied domain lists that duplicate the ledger (`:790-792`) and rejects a valid empty ban list (`:544`, B P6). Its tests pass only because a fixture generator authors those inputs (`scripts/regenerate-fixture.ts:98-136`).

## Done-criteria
1. On the restored framework-produced snapshot (canonical control config, ledger, research outputs) after the real network-plan producer runs on it, plus labelled synthetic content and deployment artifacts, the engine dry run gets past config, ledger, domain, ban and page resolution. The approved-pool envelopes are the one labelled fixture exception until cadence-ideation retires them (B F1, F4).
2. The derived site domains equal the ledger's domains, including a site added since any old copied list.
3. A ban policy of `[]` passes. A missing ban policy fails by name.
4. A page present in the deployed snapshot's published set but missing from the current sitemap, manifest or body inventory fails by identity. A network with no due work passes with no suggestions (B F2).
5. A wrong-network config or ledger fails before any write, and a refused or dry run leaves every file unchanged.
6. A canonical config without the page-inventory fields, `banned_outbound_domains_path` or `site_domain_list_path` passes config validation and the cadence input boundary, and the runbook names the canonical files (B F3).


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-deploy-truth/EPIC.md

# Epic: satellite-deploy-truth

- [account-access](account-access/ISSUE.md): real satellite deploys pass preflight on Wrangler 4.54.0, with one account-scoped Workers read replacing whoami (#185)
- [dilutor-liveness](dilutor-liveness/ISSUE.md): the satellite audit reads the dilutors producers write and GETs every distinct dilutor URL (#184)
- [pages-replay](pages-replay/ISSUE.md): Pages Wrangler test fakes answer only from the real 4.54.0 recordings, and an absent Worker reconciles (blocked by account-access)
- url-serving (held): satellite pages answer 200 at the URLs they publish (#193), waiting on a live grant


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-deploy-truth/account-access/account-access/brief.md

# Brief: account-access

## What
Pages preflight stops calling `wrangler whoami --json`. The account-scoped Workers scripts list read (`GET /accounts/<resolved_account_id>/workers/scripts`, same token Wrangler gets) becomes the one access check. It is split from the quota math so deploy preflight and shutdown preflight both run it. Its response is parsed at the boundary. Shutdown refuses a receipt account id that differs from the resolved id before that read. The Pages pin stays 4.54.0 (A,B).

## Why
Wrangler 4.54.0 refuses `whoami --json` (recorded at `.claude/skills/dev-cf-pages-deploy/data/recordings/wrangler-4.54.0/p1-whoami-json/`), so every real satellite deploy halts in preflight (#185). The dry run skips the call (`.claude/skills/dev-cf-pages-deploy/subroutines/validation/preflight/index.ts:137`), and the test fakes invent a whoami body (`test/_helpers/wrangler-shim.mjs:13`, `test/offline-cloudflare/index.ts:158`), so no test saw it. Shutdown resolves the account from env and never compares it with its receipt (`scripts/libraries/env-resolver.ts:5-14`, `scripts/shutdown-core.ts:162-167`) (B F1).

## Done-criteria
1. A non-dry deploy preflight and a non-dry shutdown preflight issue no `whoami` argv and pass when the scripts list answers a valid envelope, including an empty `result` list.
2. A denied scripts list (401, code 10000, as recorded for the restricted token) halts deploy and shutdown preflight before any Wrangler write, with the status and the redacted body.
3. A 200 whose envelope is malformed (no `success: true` or a non-array `result`) halts. It is not read as an empty account.
4. Shutdown with a receipt `cf_account_id` that differs from the resolved account id halts before the scripts read and before any Wrangler call.
5. Quota math is unchanged: the existing quota cases pass on the same read.


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-deploy-truth/dilutor-liveness/ISSUE.md

# Issue: dilutor-liveness

- [dilutor-liveness](dilutor-liveness/brief.md): the satellite audit reads the dilutors producers write and GETs every distinct dilutor URL (#184)


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-deploy-truth/dilutor-liveness/dilutor-liveness/brief.md

# Brief: dilutor-liveness

## What
`check-dilutor-liveness` reads `04-content/dilutors.json` through the landed `loadDilutors` and probes every distinct `pages[].dilutors[].url` with one direct GET, redirects followed within a limit, an explicit timeout, bounded concurrency and one retry before a halt. Each URL keeps its original URL, final URL, status and the pages citing it. The skill's "browser-backed" wording becomes direct HTTP (A,B).

## Why
The check reads `urls` (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:145-147`), which no producer writes, and `(dilutors.urls || [])` (`:1092`) turns that into a pass with no request. B reproduced it on real allocator output: `status: pass`, `fetch_calls: 0` (#184). The spec says visit every URL and halt on a dead one (`.claude/skills/test-audit-satellite-network/subroutines/validation/check-dilutor-liveness.md:22,32-33`).

## Done-criteria
1. A manifest written by the real network-plan producer and one rewritten by the real finalize-network swap are both read. Each distinct URL gets one logical probe and one evidence record listing every page citing it. A URL cited on several pages that answers 200 directly is requested once. A probe makes one first attempt and at most one retry, and only a timeout, a connection failure or a 5xx is retried. Redirect hops are bounded separately. (A,B F4)
2. Only a final 2xx with no detected challenge passes. A redirect chain ending in such a 2xx passes and keeps the original and final URLs.
3. A detected challenge (Cloudflare's `cf-mitigated: challenge` response header, on any status including 200) or a final 401, 403 or 429 halts as liveness unverified, naming each URL with its status. A detected challenge wins over 2xx. It is not reported as dead. Challenges served without that header are not detected, and the evidence says so.
4. Every other outcome halts as dead with its observed reason: 404, 410, any other non-2xx final status, a 5xx persisting after the retry, a timeout, a connection failure, a redirect loop or a redirect past the hop limit. (A,B F3)
5. A missing `dilutors.json`, or one `loadDilutors` refuses, halts through the audit's per-site failure path with the loader's code, file and field: failed readiness and an audit report are written. A run mixing passing and failing URLs also writes failed readiness with the per-URL evidence, readable after the failure directory rename. Nothing passes with zero URLs requested. (A,B F5)
6. The SKILL description and the subroutine name direct HTTP, not a browser.


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-deploy-truth/pages-replay/ISSUE.md

# Issue: pages-replay

- [pages-replay](pages-replay/brief.md): Pages Wrangler test fakes answer only from the real 4.54.0 recordings, and an absent Worker reconciles (no GitHub identity)


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-deploy-truth/pages-replay/pages-replay/brief.md

# Brief: pages-replay

## What
dev-cf-pages-deploy tests answer Wrangler with real 4.54.0 answers:
- Both Pages Wrangler fakes answer from `data/recordings/wrangler-4.54.0/` through the shared replay helper (`.claude/skills/_shared/scripts/recording-replay.ts`). These are the offline world's generated `wrangler` bin (`test/offline-cloudflare/`) and `test/_helpers/wrangler-shim.mjs`. The offline world keeps its own state, and its REST fetch preload is unchanged, since REST is excluded under systemic structure 3a.
- Production argv covered: `--version`, `deploy --config` (first and existing Worker), `versions upload --config --tag --message`, `versions deploy <id>@100% --name --yes --message`, `deployments status --name --json` (deployed, and absent with the real 10007 answer) and `versions view <id> --name --json`.
- Fake branches with no production caller go and are not recorded: `whoami` (no caller after account-access), the offline world's `delete` branch, and the shim's `pages project list --json`, `pages project create`, `pages deploy` and `pages deployment list`. The whoami recording stays as regression evidence.
- `readActiveDeployment` treats the recorded 10007 answer as an absent Worker, so a pending first deployment reconciles (B F3, R3).
- The Pages pin stays at 4.54.0 (stub recordings 3a).

## Why
The Pages fakes claim 4.54.0 but invent answers. The offline world prints JSON for `whoami --json`, which real 4.54.0 refuses. That hid the fact that every real satellite deploy halts in preflight (#185, fixed by account-access). For an absent Worker it prints "has no deployments", where real 4.54.0 answers code 10007 (`data/recordings/wrangler-4.54.0/p1-deployments-status-absent/stderr.txt:3`). `readActiveDeployment` only matches "no deployments" (`scripts/deploy-core.ts:592`), and the pending record precedes the first deploy (`:520`, `:533`), so a crash between them makes the rerun throw.

## Done-criteria
1. Under test, every Wrangler call that Pages deploy, redeploy, reconcile and shutdown make is answered from a 4.54.0 recording. Adding a production Wrangler argv that has no recording fails `recording-missing` (deliberate break).
2. The Pages fakes answer no argv that lacks a production caller. A call to `whoami`, `delete` or any `pages ...` argv fails `recording-missing`.
3. A pending first deployment whose Worker was never created reconciles on rerun through the recorded 10007 answer and resumes. A `deployments status` failure of another kind (authentication, timeout, any other code) still halts. Shown red on the head before the repair.
4. A tagged redeploy reads its version ID from the recorded `versions upload` output, activates that ID, and reads back `deployments status` and `versions view` from recordings. A changed recorded exit code on `versions deploy` halts the run and leaves the pending record holding the uploaded version ID (deliberate break).
5. Every Pages Wrangler answer starts from a recording. A test injects a fault or a deliberate break by changing the answer inside the test, never the recording files. The one hand-written answer kept is the shim's `token:<CLOUDFLARE_API_TOKEN>` stderr that proves redaction.


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-hosting-assignment/EPIC.md

# Epic: satellite-hosting-assignment

- [frozen-assignment](frozen-assignment/ISSUE.md): A new satellite network gets one distinct Cloudflare account per site, frozen in its config before the hash, so purchase and deploy cannot put two sites on one account (#279 part)
- hosting-inventory (held): cross-network account inventory, least-used balancing, reservations and decommission release, waiting on the operator's answer about the allocation authority


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-hosting-assignment/frozen-assignment/ISSUE.md

# Issue: frozen-assignment

- [frozen-assignment](frozen-assignment/brief.md): A new satellite network gets one distinct Cloudflare account per site, frozen in its config before the hash, so purchase and deploy cannot put two sites on one account (#279 part)


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-hosting-assignment/frozen-assignment/frozen-assignment/brief.md

# Brief: frozen-assignment

## What
- `.claude/skills/arch-plan-satellite-network/scripts/init.ts`, fresh-ledger path only (no `ledger.json`): after the existing input validation and binding and root checks, init resolves every explicit `per_site_overrides[].overrides.cf_hosting_label` first and reserves those account IDs. It then gives each site without a label one from `infrastructure.cf_hosting_pool`, choosing entries whose `account_id` is not yet reserved, in config site order and pool order. A label merges into an existing override object without replacing its other fields. The complete candidate is built in memory, validated (schema, label resolution, site coverage, distinct account IDs), then published by temp file and rename, and the hash is taken of that same validated value. (A; B D3, leaf review F1, F2)
- On the fresh path, init halts with a named code and writes nothing (no config change, no ledger) when the pool has fewer distinct account IDs than sites, when two sites resolve to one account ID (also under different labels), when an override names a label absent from the pool, or when a site is left without a label. The halt names the sites, labels and account IDs, never token values. (A,B)
- The written labels use the existing schema fields (`.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json:460-498,1146-1149`). Purchase approval (`.claude/skills/dev-cf-domain-purchase/libraries/purchase-approval.ts:87-112`) and deploy (`.claude/skills/dev-cf-pages-deploy/subroutines/prep/pick-hosting-account/index.ts:31-52`) already honor a site's label, so they read the frozen mapping with no change. (B)
- The existing-ledger path (`.claude/skills/arch-plan-satellite-network/scripts/init.ts:102-118`) keeps its config, ledger, hash checks and halts unchanged, and makes no assignment. It adds one non-blocking diagnostic on stderr, apart from the ledger path on stdout (`init.ts:189`), naming sites that share an account ID by their labels or recorded ledger `cf_account_id`. The picker's round-robin behavior for unlabelled sites is unchanged. (B R1, leaf review F3)
- `.claude/skills/arch-plan-satellite-network/SKILL.md` Route init text and the satellite-network runbook's pool section say that init freezes one distinct account per site on a new network.

## Why
Two sites in one network on one Cloudflare account link them together. The framework had no step or check for it. The picker counts labels in one ledger and reuses accounts by design, and purchase and deploy each pick again (#279). The operator worked around it with scripts outside the framework.

## Done-criteria
1. A fresh fixture network of three sites with a pool of four accounts: init writes three distinct labels into the config, creates the ledger, and the ledger's `config_hash` equals the hash of the written config. A second init run makes no writes. A second fixture with sites `[site-1, site-2]`, pool `[A, B]`, an explicit `site-2 -> A` and a domain override on site-2 yields `site-1 -> B`, keeps `site-2 -> A` and keeps the domain override (`.claude/skills/arch-plan-satellite-network/test/init.test.ts:220-231` style).
2. The real purchase-approval account resolver and the deploy picker, run against both emitted configs and ledgers, return for each site the same account init froze.
3. Fresh-path halts with the input config byte-identical and no ledger or seeds written: a pool of two accounts for three sites, two labels sharing one `account_id`, an override naming a missing label.
4. An existing hashed fixture network whose ten sites round-robin across two accounts: init exits as before with config and ledger bytes unchanged, prints the sharing diagnostic on stderr, and the picker resolves its remaining sites unchanged (`.claude/skills/dev-cf-pages-deploy/test/subroutines/prep/pick-hosting-account.test.ts:52-75` keeps passing).
5. `bun run test:satellite-network-plan`, `bun run test:cf-pages-deploy` and `bun run test:cf-domain-purchase` pass.
6. Deliberate breaks: skip the distinct-account check (criterion 3 red), hash before writing labels (criterion 1 red).

Not promised: cross-network balancing, an account inventory, reservations, release on decommission (held leaf hosting-inventory).


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-plan-fit/EPIC.md

# Epic: satellite-plan-fit

- [page-draw-preview](page-draw-preview/ISSUE.md): one read-only calculation of the planner's pool-dependent draws, shared by network-plan and the pool check (prerequisite, no seed)
- [brand-override](brand-override/ISSUE.md): a site may set its business name in the network config (#280)


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-plan-fit/brand-override/ISSUE.md

# Issue: brand-override

- [brand-override](brand-override/brief.md): an optional site business_name_override is validated and forwarded to the persona (#280)


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-plan-fit/brand-override/brand-override/brief.md

# Brief: brand-override

## What
A site in the network config may set an optional `business_name_override`, validated at the config boundary. network-plan forwards it to the persona generator, which already supports it. A site without it keeps its generated name. `working_title` stays unread (B, A adopts).

## Why
The generator supports the override (`generate-persona.ts:301`, `:549`), but network-plan never forwards it (`network-plan.ts:862-870`), so brands cannot match domains (#280).

## Done-criteria
1. A site with the override gets that business name in its persona.
2. A site without it gets a persona byte-identical to before.
3. An empty or non-string override fails at config load naming the site.


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-plan-fit/page-draw-preview/ISSUE.md

# Issue: page-draw-preview

- [page-draw-preview](page-draw-preview/brief.md): one read-only calculation of persona cell, sitemap group draw and per-page dilutor count, shared by network-plan and the pool check (no seed)


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-plan-fit/page-draw-preview/page-draw-preview/brief.md

# Brief: page-draw-preview

## What
One read-only function computes the planner's pool-dependent draws in config order: each site's persona cell, the sitemap group draw with the exclusions earlier sites pass on, and each page's dilutor count. network-plan calls it and keeps every write. Per site it returns the draws, or the failure with need and have. After a dependent failure, later dependent sites are marked blocked, never computed against an undepleted pool. An update without its state inputs is reported as uncertified (A,B).

## Why
`build-pools --check` copies the planner's model and drifts from it (#282, #285). One shared calculation lets the check and the planner agree by construction.

## Done-criteria
1. On the plumbing fixture network, network-plan's outputs are byte-identical before and after this change.
2. The function's draws equal network-plan's written draws for the same inputs, read from the plan output.
3. A pool too small for the second site's group draw returns the first site's draws, the second site's failure with need and have, and later dependent sites blocked. network-plan still halts with `PAGE_RECORD_GROUP_CAPACITY`.
4. The function writes no file.
5. An update input without its state inputs returns uncertified, naming the missing input.


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/test-paths-with-spaces/EPIC.md

# Epic: test-paths-with-spaces

- [file-url-paths](file-url-paths/ISSUE.md): file paths come from fileURLToPath everywhere, and lint refuses the percent-encoded form (#190)
- [preload-argv](preload-argv/ISSUE.md): the offline Cloudflare preload loads from a path with spaces (#190)
- [upgrade-replay](upgrade-replay/ISSUE.md): the EmDash upgrade test answers Wrangler from the pinned recordings (#275)


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/test-paths-with-spaces/file-url-paths/ISSUE.md

# Issue: file-url-paths

- [file-url-paths](file-url-paths/brief.md): file paths come from fileURLToPath everywhere, and lint refuses the percent-encoded pathname form (#190)


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/test-paths-with-spaces/file-url-paths/file-url-paths/brief.md

# Brief: file-url-paths

## What
Every maintained `new URL(..., import.meta.url).pathname` site, 34 on main (11 production, 23 test or helper), becomes `fileURLToPath(new URL(..., import.meta.url))`, replacing the whole `decodeURIComponent(...)` expression where present. One GritQL Biome plugin, registered in `biome.json`, refuses `new URL(import.meta.url).pathname` and `new URL($rel, import.meta.url).pathname` as an error in the existing `lint` entry (A,B).

## Why
`.pathname` keeps `%20`, `%23` and `%25`, so a checkout path with a space, `#` or `%` breaks the factory-update tests, the EmDash gate tests and the production upgrade (`.claude/skills/dev-build-emdash/scripts/run-upgrade.ts:770`, `:843`, `:1092`, `:1123`) (#190). Nothing refuses the pattern, so it keeps coming back.

## Done-criteria
1. From a checkout copy whose path holds a space, `#`, `%` and `+`, the factory-update and EmDash consumers resolve their executable, fixture and repository paths to existing files, and the upgrade's package read, spec copy and helper launches do too (B F1).
2. Reverting one site to raw `.pathname` makes the same run fail on that site.
3. Lint fails on a raw or decoded file-URL pathname construction with the plugin's message, and passes `fileURLToPath(new URL(...))` and an HTTP URL's `.pathname`.
4. No file-URL pathname construction remains in Biome's scope on the leaf's head.


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/test-paths-with-spaces/preload-argv/ISSUE.md

# Issue: preload-argv

- [preload-argv](preload-argv/brief.md): the offline Cloudflare preload is passed as spawn argv, so it loads from a path with spaces (#190)


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/test-paths-with-spaces/preload-argv/preload-argv/brief.md

# Brief: preload-argv

## What
The two test spawns that load the offline Cloudflare preload pass `--preload` and its path as separate argv elements, e.g. `["bun", "--preload", fixture.offline.preload_path, RUN_NETWORK_SCRIPT, fixture.handoffPath]`, and stop setting `BUN_OPTIONS: "--preload " + path`. Cwd, other arguments and the test-world env stay (A,B).

## Why
BUN_OPTIONS splits on whitespace. Fixture roots come from `os.tmpdir()`, which holds the project path under Claude Code, so a spaced consumer path fails every network-deploy test with `Script not found` (#190). Quoting the value silently skips the preload, so the offline transport would not load.

## Done-criteria
1. With TMPDIR under a path holding a space, `#`, `%` and `+`, direct bun children load the offline transport and produce the expected offline fetch, DNS and Wrangler records during deployment and reconciliation (B F1).
2. The self-test's probe child checks for the offline registration (`test/offline-cloudflare/index.ts:352`) before any fetch or DNS call and exits unsuccessfully when started without the preload. Production transport selection is unchanged (B F2).
3. Neither spawn sets BUN_OPTIONS.


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/test-paths-with-spaces/upgrade-replay/ISSUE.md

# Issue: upgrade-replay

- [upgrade-replay](upgrade-replay/brief.md): the EmDash upgrade test answers Wrangler from the pinned recordings (#275)


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/test-paths-with-spaces/upgrade-replay/upgrade-replay/brief.md

# Brief: upgrade-replay

## What
The upgrade test's injected runner answers Wrangler through `.claude/skills/_shared/scripts/recording-replay.ts` on the EmDash pin: `d1 time-travel info <db> --json` from `p3-d1-time-travel-info`, and `d1 export <db> --remote --output <path>` from the named `p3-d1-export` case, with replay writing the SQL. An unknown argv fails. Call and order tracking stay. A labelled synthetic variation escapes one bookmark character as JSON (`\u002d`) (A,B).

## Why
The runner answers every call with `bookmark: bk-1` (`.claude/skills/dev-build-emdash/test/upgrade.test.ts:407-415`), which only the text fallback of `parseBookmark` reads (`run-upgrade.ts:665-675`), while real Wrangler 4.143.1 prints JSON (#275).

## Done-criteria
1. The recovery point saves the recorded bookmark, and the uploaded export holds the recorded SQL bytes.
2. Rollback instructions name the recorded bookmark.
3. The JSON-escape variation yields the decoded bookmark, and removing JSON parsing from `parseBookmark` makes it fail.
4. An unrecorded Wrangler argv and a failing export each fail the upgrade by name.
5. `d1 time-travel restore` is still never executed.


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/video-range/EPIC.md

# Epic: video-range

- [media-range](media-range/ISSUE.md): Audio and video on Workers sites answer byte-range requests with 206 through one streaming range module, and every deploy phase checks it (#266 local part)
- media-range-live (held): the same behavior proven on a disposable deployed Worker, review on and off, cold and warm, with an assets-only baseline, waiting on an operator grant


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/video-range/media-range/ISSUE.md

# Issue: media-range

- [media-range](media-range/brief.md): Audio and video on Workers sites answer byte-range requests with 206 through one streaming range module, and every deploy phase checks it (#266 local part)


Source: /home/ivan/Work/infra/tamdoma/framework/issues/open/video-range/media-range/media-range/brief.md

# Brief: media-range

## What
- A new kit module `.claude/skills/dev-cf-workers-deploy/kit/media-range.mjs` answers a request for a built media path. With one satisfiable `Range` it fetches the asset from `env.ASSETS` without `Range` and returns 206 with `Content-Range`, `Accept-Ranges: bytes`, the window's `Content-Length` and the asset's content type, validators and security and cache headers, streaming only the window and cancelling the source after it. It never buffers the file. Bounded, open-ended and suffix forms are supported. An unsatisfiable range returns 416 with `Content-Range: bytes */<length>`. A request without Range returns the asset unchanged plus `Accept-Ranges: bytes`. HEAD returns headers only. If-Range that does not match the ETag returns the full 200. Malformed and multi-range requests return the full 200. (A,B)
- `.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs:30-33` calls the module for non-HTML media paths instead of returning `env.ASSETS.fetch(request)` as is. `.claude/skills/dev-cf-workers-deploy/kit/upload-worker.mjs:135` does the same. A minimal `.claude/skills/dev-cf-workers-deploy/kit/media-worker.mjs` is the entry for a plain static site that ships media. The installers copy the module with every entry that imports it, on every static site (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:533-540`, `:545`, `:612-615`), the deploy commit lists include it (`:513-516`, `:2426-2430`, `:3161-3163`), and the kit-byte checks (`:518-527`) cover the working and committed bytes of each new file. (A; B F5)
- Routing uses a fixed list of media extension patterns in one constant (for example `/*.mp4`, `/*.MP4`), never a list of paths. The asset router turns `*` into `.*` anywhere in a rule (workers-shared `generateGlobOnlyRuleRegExp`), so a pattern matches at any depth. The go-live and review-off renderers (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:794-808`) give every static site `main` set to the kit media entry, the `ASSETS` binding and `run_worker_first` set to that list, with or without media today, so a later commit adding a first video needs no config change (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:2984-2995`). Upload sites add the patterns to their list (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:562-572`). Review mode is unchanged (`run_worker_first: true`, `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:826`). (A; B F1)
- `assertStaticReviewOffConfig` (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:3108-3119`) accepts `main`, `binding` and `run_worker_first` only when `main` is the kit media entry and the list equals the pattern constant. Anything else halts `REVIEW_MODE_ACTIVE` as today. The upload variant gets the same media allowance. (A)
- One media-range checker runs at review deploy (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:2544-2555`), bring-up and review-off (`:3028-3032`, `:3210-3222`) and go-live (`:3641-3672`). The checker's list is audio and video under the build root's `public/` at the deployed commit, which Astro copies verbatim. A local build is never required. For each media path it fetches the whole file once and a window starting after byte zero, and checks 206, `Content-Range`, byte count and that the window's bytes equal that slice of the whole file and of the committed source file. Results go into the evidence types (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts:469,503,583,599`) and their schemas (`.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json:19-39,47,76,166,204`): URL, range sent, status, `Content-Range`, byte count, byte-equality result, file length and commit. An empty media list, read from an identified commit, is recorded as `media: none`. A dry run records `media: not-checked`, never a pass. A failure halts with a named code before that phase's success write and says the deployment is live. The halt code is added to `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts:3` and `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json:8-9`. The review-off proof union (`contracts.ts:599-609`, schema `:19-39`) gains the media Worker variant, and the upload variant carries its combined list. (B F2) HTML liveness (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:1021-1038`) is unchanged. (B)

## Why
The observed review MP4 and presumed assets-only JPEG returned full 200 responses to Range requests ([media-delivery](../../../../chart/video-range/forks/media-delivery.md) Taken). The reported iOS playback failure (#266) motivates a byte-range delivery contract. Existing deploy checks do not test it. Native assets-only media behavior and device playback remain unproven here. (B F6)

## Done-criteria
1. Through the existing Miniflare boot used by `.claude/skills/dev-cf-workers-deploy/test/upload-review-rejection.test.ts`, with a real MP4 fixture in the assets directory: `bytes=0-1023`, `bytes=1000-1999`, `bytes=1000-` and `bytes=-500` return 206 with the exact bytes of the file and matching `Content-Range`, through the review wrapper, the upload Worker and the media entry. No Range returns 200 with the whole file and `Accept-Ranges: bytes`.
2. Same boot: `bytes=99999999-` returns 416 with `bytes */<length>`. HEAD with Range returns no body. A non-matching If-Range, a malformed range and a two-range request return the full 200. HTML through the review wrapper is unchanged.
3. Module case with a controlled ASSETS stub that always returns the full 200 as many separate chunks and ignores Range: the window arrives before the source ends and the source is cancelled after it. (B F4)
4. Renderer and assertion tests in `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`: a static site renders the media entry and the pattern constant at go-live and review-off whether or not it has media, an upload site renders its two paths plus the patterns, and the assertion halts on a missing pattern, an added path and a foreign `main`. In the Miniflare boot with that config, `/a/b/clip.mp4` reaches the Worker and `/index.html` is served assets-first. (B F1)
5. A temporary consumer prepared through the production installer and committed through the production file selection bundles each entry from a clean checkout without copying kit files by hand, with media and with none. (B F5)
6. The checker, run against a local server: passes a correct 206. Fails with its named code on a 200 full body, a wrong `Content-Range`, a short body and a same-length wrong window. Records `media: none` for a commit with no media and `media: not-checked` on a dry run. Success and failure records go through the real schema-validating writers for each affected phase and read back. No success record is written on failure. (B F2, F3)
7. `bun run test:cf-workers-deploy` passes.
8. Deliberate breaks: make the module return `env.ASSETS.fetch(request)` (criterion 3 red), buffer the whole source before slicing (criterion 3 red), drop the patterns from the go-live renderer (criterion 4 red), compare only length in the checker (criterion 6 red).

Not promised: deployed edge behavior, cold and warm cache, the assets-only baseline, production acceptance and matching of the pattern list (held leaf media-range-live), iOS playback.

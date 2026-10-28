# Slot B: template image slots

Independent notes at main `8d960a4616dfd261e9e10b00b35160f2b9133134`, read and probed 2026-10-27. No current fork files or other current slot files were read. Earlier I13/I14 were rechecked against source. These are proposed decisions, not implementation results.

## Q1. SECONDARY membership input and failure

**D1 — Pick, reason and cost.** Make the finalized SECONDARY file a required composition deliverable at `<compositions_dir>/_secondary-units.txt`, including an empty file when there are no SECONDARY pages. Finalize already derives these IDs from IA. The audit should locate this file through its existing, declared composition directory and pass it with the writer manifest to the existing membership resolver. Remove discovery through the undeclared `inputs.secondary_path`. This needs a producer output contract and consumer change, without another optional handoff field across blueprints. Require membership inputs when templates exist. Preserve custom-only assignment without a writer manifest.

Delete the swallowed membership errors and the empty-template-success path. Missing inputs, unreadable files and resolver errors must stop assignment before composition normalization or manifest replacement. Preserve `{error, unit, producer, detail}` from `resolveFamilies`, so `UNASSIGNED_PAGE: kontakt` remains an input/planning failure rather than becoming template image repairs. Re-resolve against the consumed writer revision, rather than trusting an old successful census snapshot.

**Rejected options.** O1: add another optional `secondary_path` binding. It preserves the omission that caused this report when the containing directory is already known. O2: infer SECONDARY from absence of a composition. That hides genuinely unassigned primary pages. O3: expand directly from `pages[]` after membership validation fails. It bypasses the shared resolver's duplicate, overlap and missing-artifact checks. O4: generate image repairs on membership failure. Those repairs cannot supply the missing census.

**Evidence, tier and date.** `operator`, 2026-10-27: INTAKE, source #441, reports finalize's `_secondary-units.txt`, missing handoff field and 24 misleading gaps. `better-than-training`, 2026-10-27:

- F1: `design-create-compositions/subroutines/finalize/composition-validator.md:88`, “Gate 0: Family Assignment Check”, already derives SECONDARY IDs from IA, stages the file under output, and routes resolver errors to their producer. Its contract does not yet fix the reported filename.
- F2: `design-create-compositions/SKILL.md:44`, “Input Manifest”, declares content and IA, but no `secondary_path`. `workspaces/website/blueprints/national-brand-website.md:118` declares finalize and audit without that binding. `test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md:54,98` reads only the optional handoff key and explicitly permits omission.
- F3: `_shared/scripts/image-slot-assignment.ts:264` catches all resolver exceptions and ignores `ok: false`. `:376` checks template `pages[]` independently. `_shared/scripts/family-membership.ts:154` produces the actual `UNASSIGNED_PAGE` failure. A temporary probe with members alpha/beta and writer kontakt returned that resolver error, but assignment returned zero assignments and two `missing` gaps. Supplying `kontakt` as SECONDARY produced both template assignments. This confirms the report's mechanism on current main.

Paths above are under `.claude/skills/` unless a different prefix is shown. This evidence changes the fix from an image repair to a missing producer/consumer contract plus removal of error suppression.

**Pitfalls and removal.** P1: an absent file mistaken for an empty census. Require the producer to write the empty artifact and the consumer to distinguish absence from emptiness. P2: stale membership after writer changes. Run the existing resolver on current inputs. P3: misleading repairs or partial writes. Finish membership resolution before writes and halt the audit on failure. Prove the actual finalize-to-audit input boundary with a SECONDARY page, then prove a genuinely unassigned page still refuses.

**Question missing from the fork.** Q1a: is the reported `_secondary-units.txt` filename being adopted as the required output contract? My pick is yes. The current source requires staging the list but leaves its filename unspecified.

## Q2. A member's named screenshot through assignment and wiring

**D2 — Pick, reason and cost.** Add an explicit per-member reviewed fill to the existing template slot declaration. A concrete proposed shape is `images: [{slot: "image", by_page: {alpha: {media_path: "/.spec/.../06-nalazi.png", alt: "..."}, beta: {media_path: "/.spec/.../02-map.png", alt: "..."}}}]`. `by_page` is a proposed field, not supported today. Keys are writer `unit_id`s in the validated template membership. The composer reads each writer page's named asset and records its reviewed selection here. This adds one slot-level authoring form and reuses the current generated assignment manifest, rather than adding another asset manifest or a parser for project-specific comments.

Assignment resolves the member's fill before considering a pool pick, verifies its real bytes and records the existing `source_identity`, SHA-256 and `pool_revision: "reviewed"`. A slot with `by_page` requires an explicit fill for each member. Missing member entries, unknown member keys, unsafe paths and missing bytes are errors or gaps naming the member/section/slot. A named-image slot must never silently become a decorative pool selection. Slots without this form keep their existing pool behavior. A scalar `media_path` on the shared template remains inert, preventing accidental sample fan-out.

The generated `assignment-manifest.json` remains the downstream authority. `check` must recognize reviewed member assignments. Extraction already joins by member/consumer/slot and emits `assigned.source_identity`; preserve that join and carry the selected member's alt text. Wiring looks up that exact identity in the committed site-media map and emits its published URL. Verify the wired source against the selected assignment's mapped URL, not merely that a nonempty image exists. This requires the wired check to consume the existing site-media map and catches a wrong-page screenshot even when both files exist. No new URL derivation or byte-copy stage is needed.

**Rejected options.** O5: make all members custom compositions. It duplicates layout just to select images. O6: turn screenshots into pool entries or add affinity to the pool picker. A ranked choice cannot guarantee a named asset. O7: fan out the shared template's scalar `media_path`. It loses member identity. O8: hand-edit only the generated assignment manifest. `assign` overwrites it. O9: parse `shot=` or `<!-- asset: ... -->` as an implicit universal contract. The intake expressly says these are project conventions, and the existing writer inventory removes comments. They may inform the composer's choice without becoming another parser.

**Evidence, tier and date.** `operator`, 2026-10-27: INTAKE #442 reports 20 named screenshots across 24 members, eight files and intentional reuse. `better-than-training`, 2026-10-27:

- F4: `_shared/scripts/image-slot-assignment.ts:295,329` treats template media paths as placeholders and honors explicit fills only for custom compositions. The Q1 probe with resolved membership selected `pool/a.webp` and `pool/b.webp` despite the template's named screenshot path.
- F5: `dev-build-astro/scripts/extract-template-family.ts:508,557` loads the existing assignment manifest, removes shared `media_path`, then binds `${slug}|${cid}|${slot}`. This is already the correct downstream member join. The manifest currently carries no member alt text.
- F6: `dev-build-astro/subroutines/phases/image-prop-wiring.md:78,117,144`, Steps 3, 5 and 6, already specifies map lookup, `SectionImage[]`, public-file checks and slot recheck. `_shared/scripts/image-slot-assignment.ts:447` checks wired presence, not equality with the selected source. `design-create-compositions/scripts/lib/candidate-binding.js:5,268` already understands visible Markdown image references but deliberately excludes comments. None of this supplies automatic comment-to-slot binding today.

This evidence favors a small explicit authoring form and reuse of the existing assignment/extraction/map path. It does not justify building a general writer asset subsystem.

**Pitfalls and removal.** P4: rerunning assignment loses the reviewed choice. Keep authoring input in the composition and regenerate output deterministically. P5: sparse member data silently selects unrelated photos. A declared member-binding form forbids pool substitution. P6: member order or route spelling changes the selected image. Join by validated writer identity and consumer/slot, never by array position. Prove two different member screenshots, intentional reuse, missing bytes, missing member bindings and a deliberately swapped wired image through extraction and final coverage.

**Question missing from the fork.** Q2a: what should the four members without a named screenshot render? Under the current contract, a declared template slot is required on every member. Keep a real gap until a reviewed fill or composition decision resolves it. Do not invent optional per-member layout behavior in this repair.

## Q3. Which fills participate in shared_identity

**D3 — Pick, reason and cost.** Apply diversity to automatic pool selections. Explicit reviewed fills may repeat across custom pages and template members. Use the existing assignment provenance, `pool_revision === "reviewed"`, rather than adding a reusable flag or deciding from file extension, screenshot filename, `source: "composition"`, or the custom/template folder.

In composition checks, omit reviewed assignments from the identity-diversity set for both page types. In wired checks, classify assigned slots from the same page/consumer/slot record and verify that the actual `src` matches that assignment's published URL before granting reviewed reuse. Continue rejecting missing or wrong sources. Pool selections retain the existing same-slot/across-distinct-pages uniqueness rule. Do not weaken existing checks for unassigned wired fills merely because reviewed reuse is now supported. Cost is replacing the template/custom special cases with assignment provenance and the Q2 map-based source comparison.

**Rejected options.** O10: delete `shared_identity` altogether. It removes the current pool-diversity guarantee. O11: exempt every template image. Pool picks would become reusable too. O12: exempt all slots with `source: "composition"`. Extraction labels both reviewed fills and generated picks that way. O13: treat a reviewed slot key as proof of its wired image. A swapped screenshot would pass without checking the resolved URL.

**Evidence, tier and date.** `operator`, 2026-10-27: #442 names `06-nalazi.png` on six pages. `better-than-training`, 2026-10-27:

- F7: `_shared/scripts/image-slot-assignment.ts:392` includes every template assignment in the diversity set, even `reviewed`, while custom reviewed assignments are excluded. `sharedIdentityGaps:427` groups by slot plus identity across distinct pages, not by section or template family.
- F8: `:513` reconstructs wired reuse exemptions from custom composition fills. Template reviewed assignments receive no equivalent exemption. The temporary probe manually marked alpha/beta assignments reviewed and supplied their shared wired URL. It returned four `shared_identity` gaps, two composition and two wired.
- F9: `.claude/hooks/tests/image-slot-assignment.test.ts:625` already permits reviewed custom reuse in both domains. My earlier I14 description of an unconditional veto needs this qualification: the remaining veto is specifically inconsistent for templates. The desired policy already exists for custom fills.

This evidence removes the need for a new asset-purpose taxonomy. The existing reviewed/pool distinction is sufficient for this request.

**Pitfalls and removal.** P7: composition passes but wired checking still rejects intentional reuse. Change both callers of the shared predicate. P8: a broad exemption hides a wrong screenshot. Validate the assigned source before applying the exemption. P9: fixing reuse allows duplicate decorative picks. Keep a negative pool-duplication case in both domains alongside the reviewed-reuse positive case.

**Question missing from the fork.** Q3a: is uniqueness meant to expand beyond the existing slot/across-pages rule? My pick is no. Preserve its current scope and only correct which fills it judges.

## Q4. Reviewed brand assets outside the mockup bundle

**D4 — Pick, reason and cost.** Confirmed: today a reviewed assignment to the reported brand screenshot fails even though its bytes exist and the brand lane can publish it. Allow an explicitly reviewed assignment to resolve against the existing brand-assets lane as well as bundle provenance. Resolve by exact contained path under the declared root, verify its recorded hash against source bytes before encoding, and add the verbatim assignment identity as an alias to the same planned item and URL. Explicit assignments must also keep their brand asset in the reference set. Reuse the existing brand encoder, destination handling, map, copy and data rewrite. This extends reviewed-source resolution without another publisher.

Keep one deterministic distinction between bundle-contained sources and brand-contained sources. Arbitrary project files and raw photo/video uploads do not become accepted reviewed assets. A missing file or changed source hash must fail by identity before publishing. Record the source hash before PNG-to-WebP encoding, as the current brand plan already does.

**Rejected options.** O14: require copying every screenshot into every reviewed mockup bundle. It creates another staged copy and makes page-content asset delivery depend on mockup packaging. O15: bypass the publisher in image wiring. It creates competing byte and URL authorities. O16: resolve by basename or matching hash. Two distinct assets may share names or bytes. Exact identities must remain bound. O17: merely reorder the brand scan. The reviewed branch still demands a `bundleByPath` record and still needs an exact identity alias and source-hash check.

**Evidence, tier and date.** `operator`, 2026-10-27: #442 places screenshots under `.spec/shared/business/brand/assets/screenshots/`. `better-than-training`, 2026-10-27:

- F10: `_shared/scripts/image-slot-assignment.ts:240,329` accepts a custom reviewed path with existing bytes and records its hash. Thus this failure is independently reachable through the reporter's custom-page workaround, without implementing Q2 first.
- F11: `dev-build-astro/scripts/site-media-publisher.ts:658` calls `planMedia:594`, then `collect:356`. The reviewed assignment branch at `:457` looks only in `bundleByPath` after bundle-contained identity resolution. Missing there throws `SITE_MEDIA_DERIVATIVE_MISSING:<identity> reviewed assignment is not in the reviewed bundle (or no --bundle-root was given)`. The brand scan at `:508` is never reached. `publishMedia:726` recomputes the same plan before copying, so bypassing map generation does not fix publication.
- F12: A temporary probe created a valid PNG at the exact reported screenshot path and a separate valid bundle with an unrelated logo. Without slot assignments, `computeMediaMap` planned the screenshot as `/media/brand/06-nalazi.webp`. A real custom composition passed through `assignImageSlots` produced its reviewed identity and SHA-256. Passing that resulting manifest to the same publisher failed with the exact message above. This proves that adding the reviewed assignment causes failure despite the existing brand capability.

This is a confirmed current producer/consumer mismatch, not an assumption about future template support.

**Pitfalls and removal.** P10: the composition audit passes while development fails later. Include assign → map → publish → extraction/wiring → coverage in the acceptance path. P11: allowing existing bytes discards review pinning. Compare the recorded source hash and reject changed or missing bytes. P12: aliasing creates duplicate copies or changes the wrong identity. Reuse the planned item and existing collision/dedup handling, prove two different same-basename assets, and prove the verbatim `/.spec/...` identity resolves to the published URL. These publisher changes belong to this image-slot outcome, with no cross-chart implementation dependency.

**Question missing from the fork.** Q4a: should this repair admit every project file as a reviewed source? My pick is no. The demonstrated need is the existing brand-assets lane alongside reviewed bundle provenance.

## Verification and limits

Ran `bun test --isolate ./.claude/hooks/tests/image-slot-assignment.test.ts ./.claude/hooks/tests/site-media-publisher.test.ts ./.claude/hooks/tests/extract-template-family-spine.test.ts` on the inspected tree: **60 pass, 0 fail, 300 assertions**. Several passing tests deliberately preserve the behavior this chart must change, including unresolvable membership becoming gaps and shared template paths remaining inert. Keep the latter sample-fan-out guard while adding explicit member bindings.

The additional temporary Bun probe exercised current resolver, assignment, composition/wired checks and publisher functions. Its files were removed in `finally`. It confirmed current behavior, not the proposed implementation. No consumer repository or original 24-page build was available in this brief, and no browser/rendered-site proof was performed. Only this requested notes file was written.

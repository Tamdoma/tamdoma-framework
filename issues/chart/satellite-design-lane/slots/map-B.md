# Slot B territory map

Independent opening position. Inspected all 29 seeds against current source at HEAD `4d6c1ff7f`. Reports describe installed consumer releases, so their historical behavior is not automatically a current-source defect. This work changed no repository files. Existing issue-lifecycle working-tree changes belong to other work.

## Position

The strongest shared causes are inconsistent artifact coordinates, renderer intent established after its consumers, photo optimization restricted to one placement, and handwritten parsers treating text fragments as semantic records. These deserve consolidation. The remaining reports include separate state-machine defects, missing product contracts, and historical behavior already replaced on main. Do not combine them into one framework rewrite merely because they stop the same blueprint.

The best deletions are the competing path-rebasing rules, placement-specific image delivery, handwritten semantic parsers, duplicate recovery terminal rules, and the success-shaped API error branches. The legacy pooled renderer has already been removed from the active authoring path. Reintroducing it to fix historical reports would undo that simplification.

## Verified multi-report clusters

### C1. Artifact identity depends on how a path is spelled

**Members:** #429, #439. **Confirmed in current source.** The setup runner path footnote in #443 is a related boundary defect, not a prerequisite for this repair.

`unit-outcomes.ts:241-255` decides whether an output is already rebased by testing filesystem absoluteness, although design-prep emits repo-relative handoff paths. `evaluateUnits` overlays handoff fields onto manifest fields at `:489`, then records `input_revision` from that representation at `:537`; `revisionsMatch` hashes only the original manifest fields at `:646-660`. `inputPathsOf` at `:258-272` does no output-dir resolution. Thus the same artifact is doubled for output existence and hashed under two different coordinates for freshness. The reports identify two effects of one mechanism, not two independent fixes.

**Pick:** establish one interpretation at the manifest/handoff boundary and use it for both record and recheck. The manifest is the authority for the unit's declared artifact and input dependencies. Resolve manifest output paths against `resolveOutputDir`; resolve worker-carried repo paths with the existing repo-path library. Compare normalized repo identities and file bytes. Stop allowing `{...manifestUnit, ...item}` to redefine the authoritative dependency identity. Reuse `_shared/libraries/repo-paths/index.ts` and the existing `resolveOutputDir` helper rather than creating another path service.

**Delete:** `unitPathOf`'s absolute-string heuristic and the parallel, unrebased input path interpretation. Remove existence-based alternative-resolution branches when the field's documented coordinate makes them unnecessary.

**Reject:** adding a leading slash only in design-prep. That addresses the doubled output but leaves #439's input hash mismatch and all other producers exposed.

**Lifetime pitfall:** changing canonical identities can invalidate already-recorded outcomes. Require an explicit redispatch or a proven record/recheck migration for existing records, never mark records fresh without rehashing their actual inputs. Prove record → read → unchanged-current and input-edit → stale through a real generated handoff. A single slash fixture is insufficient.

**Split:** one leaf covering both #429 and #439. It is independent of the design log-generation fix below. File overlap does not create a dependency.

### C2. Responsive photo delivery is conditional on placement

**Members:** #417, #423. **Confirmed mechanism.** #417's named homepage binding path is legacy, while #423 remains active on the package renderer.

`dev-render-satellite/scripts/site-dist.ts:596-640` shares asset copying between renderer paths but returns before generating derivatives unless `placement === 'hero-background'`. `render-page.ts:172-192` emits photo images without `srcset`, and `site-package-render.ts:319-324` calls it for package heroes. Legacy `homepage-design-render.ts:75` only exposes a photo slot href/alt/decorative tuple. Different HTML paths bypass the same optimization policy.

**Pick:** generate responsive candidates once in the shared asset stage for the supported placed-photo surface and consume them through one image emitter in the active package renderer. Keep intrinsic dimensions, placement-appropriate sizes and eager/lazy intent. Cover inline photos as well as leading figures. Do not add a second image optimizer or a new design-only pipeline.

**Delete:** the hero-background-only early return and separate image delivery assumptions. Do not extend the retired homepage-slot contract merely to duplicate the active solution.

**Reject:** lower Lighthouse's floor or tune only the failing photograph. Neither removes the large-image failure on the next site. Also reject mutating old frozen bundles in place.

**Lifetime pitfall:** source-only success can fail after freezing. Validate the new version's actual frozen render, image candidate dimensions, and representative small/large image behavior. Publish a new renderer version and upgrade only the selected sites. Do not promise a specific Lighthouse score from code inspection alone.

**Split:** one responsive-image leaf, with #417 consolidated under #423's shared asset mechanism. Legacy-only behavior needs an explicit supported upgrade decision, not a backport project.

### C3. Renderer intent is written after content has consumed it

**Members:** #427, #431. **Confirmed in current source.**

`render-sites.ts:185-205` uses explicit upgrade intent, otherwise any prior build's renderer pin, otherwise the current renderer. `check-chrome-set.ts:33-47` consumes that decision before design. `design-prep.ts:375,565` writes the intent later. The two reports are the same temporal inconsistency: old chrome is rejected when design later upgrades it, or new chrome is rejected because content still sees an old pin. `chrome-copy.ts:143-174` intentionally has incompatible pre/post-1.12 contracts.

**Pick:** choose the target renderer for the requested work before any writer/checker consumes its contract. Reuse the existing upgrade artifact, with explicit ownership at the cycle/replan/redesign admission boundary. A late, operator-named redesign must schedule the narrow chrome producer/validation for its selected sites before the package save check. A replan must make its renderer decision explicit before content-prep. Avoid routing all page bodies through review to update two menus.

**Delete:** design-prep's authority to reset/overwrite renderer intent after earlier phases have acted on it. It may consume an established decision and publish its selected targets through that authority, but must not silently repin to `PACKAGE_MIN_RENDERER`.

**Reject:** infer an upgrade whenever a build record's plan hashes are stale. A normal content update changes those hashes too. That would silently upgrade existing sites and contradict the retained pin contract.

**Lifetime pitfall:** preserve the binding decisions in `issues/closed/satellite-generated-design/renderer-package-cutover/design.md`, sections **B-frozen: renderer-removal 1** and **B-built: renderer-removal 2**: existing sites stay pinned until selected for redesign, and frozen renderers remain available for rebuilds. Test original build → replan and old build → selected late redesign, not only fresh networks with an upgrade file seeded in advance.

**Split:** one renderer-intent leaf for both reports. It can implement independently of C1. Whole-walk acceptance for the previously blocked design phase needs both leaves, but neither implementation consumes the other's new API.

### C4. Handwritten parsers infer semantic records from punctuation or indentation

**Members:** #420, #428, #438. **Confirmed in current source.** This is one repeated engineering mechanism with three independent repair surfaces. It does not justify a shared generic parsing abstraction.

- **C4a / #420:** `test-audit-backlink-portfolio/scripts/build-disavow.ts:105-126` extracts a fenced detection list with a LF-only expression and defaults a failed match to an empty string. That turns an unreadable policy into clean classifications. An in-memory probe of the real generic-anchor kit succeeds with LF and fails after conversion to CRLF. Pick a newline-normalized boundary parse that requires the detection list, using the existing Markdown parsing dependency if helpful. Delete the `?? ''` success path for a missing required section. Reject a checkout-only renormalization fix because it leaves silent policy loss possible on future input.
- **C4b / #428:** `write-satellite-content/scripts/verify-network.ts:1147-1167` splits after every period. A direct call to current `pageSentences` returned `['1','Write down your symptoms','Google shows a 4','9 rating at www','skinspirit','com']` from one list item and a rating/domain sentence. Pick Markdown-aware prose extraction plus the already-installed `sentence-splitter`, with list markers excluded before segmentation. Inspect/reuse the existing humanizer paragraph splitter where its semantics fit. Delete the punctuation splitter. Reject short-fragment thresholds as the primary fix because they also discard real short repeated sentences and leave broken boundaries.
- **C4c / #438:** `_shared/scripts/batch-lane.ts:633-655` treats every nested `- unit_id:` as a new parent record. Pick the already-installed YAML parser to update only `units[]` direct `status` properties. Delete this indentation state machine. The outcomes store already owns correctness and `advance-phase` reads it, so do not add a second completion authority. Reject another indentation special case. Removing the manifest status projection entirely is a reasonable later choice only after identifying all consumers, not required for this fix.

**Lifetime pitfalls:** syntax variations must not change semantic outcomes. Use equivalent LF/CRLF policy input, nested YAML member lists, list paragraphs, decimals, bare domains, and actual short repeated prose. Do not add generic minimum-length gates or fall back to blank lists. Parser fixtures should compare meaning, not exact serialized formatting.

**Split:** three parallel leaves C4a/C4b/C4c. No dependencies on each other or on C1.

## Separate mechanisms that should stay separate

Each entry below is a valid territory of its own. Grouping these under “workflow robustness” would hide different ownership and proof requirements.

### I1. #419: a comparative policy gate is placed in a context-free check suite

**Confirmed and reproduced.** `package.json:138,177` runs `schema-producer-gate.ts` from cheap checks without arguments; `schema-producer-gate.ts:164-174` requires `--base` or `AKROGON_BASE`. With the environment variable removed, the current gate exits 1 with the reported UsageError.

**Pick:** keep the comparative gate strict and execute it as an explicitly based lifecycle/change check. Keep the ordinary cheap suite usable without an implicit comparison baseline. If moving the command out of cheap, add its mandatory lifecycle invocation in the same leaf so enforcement is not lost. `issues/config.yaml` currently delegates cheap to the root script, so the lifecycle wiring is part of the fix.

**Delete:** the unparameterized invocation from the context-free path. **Reject:** silently comparing against HEAD, which can produce a green empty diff on the very committed schema change the gate should catch. **Pitfall removed by:** one proof that clean root cheap is usable and another that a deliberately unbumped schema change still fails under the lifecycle's real base. Independent leaf.

### I2. #424: recovery accepts fewer terminal shapes than live execution

**Confirmed.** `hooks/scripts/recheck-completion.ts:243-293` rejects a child with no `inspection.handbackMessage`, although `effort-evidence.ts:333-349` recognizes an attributed final assistant reply in the live path. The replay already checks offer evidence, open launches and final timestamps.

**Pick:** use one attributed terminal-evidence classifier for live and recovered child runs, supporting successful handback and normal final assistant termination where permitted by the offered protocol. Retain session/agent attribution, no-open-launch proof, before-worker-stop timing, and transcript hashes. Do not require a pruned stored final-message string that cannot exist.

**Delete:** the recovery-only handback-null veto as a separate terminal policy. **Reject:** treating any last assistant entry as success, or deleting hard-break/effort evidence to unblock. **Pitfall removed by:** fixtures for an ordinary final reply, a handback followed by further work, truncated/tool-pending transcripts, wrong attribution and a child finishing after its parent stop. Independent leaf.

### I3. #425: test package scripts shell-split a filesystem path

**Confirmed.** `hooks/tests/verify-aliases.test.ts:590,613,635` interpolates an absolute `stageRunner` into a shell script without quoting. Real framework script paths are relative.

**Pick:** quote the runner as a shell argument through an existing correct helper, or stage a relative runner path for the fixture. **Delete:** the unquoted interpolation. **Reject:** restricting checkout names. **Pitfall removed by:** a fixture checkout path with spaces and an apostrophe, with the intended stage actually executing. Test-only independent leaf, not the same mechanism as #419.

### I4. #426: run completion and verification verdict have disconnected authorities

**Confirmed.** `test-verify/SKILL.md`, section **Step 4: Write the Verification Log**, explicitly makes a completed FAIL `result: DONE`. `skill-completion.ts:305-327` consumes log completion and worker HALT/status signals, not the prose Final Verdict. `posttool-core.ts:434-446` automatically advances ordinary phases without `repairs_with`; the `national-brand-website` phase declaration has none for mockups-content-verify. Deliverable verification establishes file obligations, not the domain verdict. The skill already emits structured `findings.json`/repairs evidence in **Repairs epilogue (every route)**.

**Pick:** make the existing structured verification result a required progression input for verification runs, irrespective of whether a repair producer exists. A finished failed review can be recorded as finished while advancement is blocked. Missing/unreadable verdict evidence cannot imply pass. Use the same record for explicit phase close and automatic completion.

**Delete:** the implicit equivalence between DONE and passing quality for this path. **Reject:** parse the literal Markdown FAIL word, or add `repairs_with` only to this blueprint phase. The first is fragile and the second leaves other verification phases unprotected. **Pitfall removed by:** tests distinguishing DONE/pass, DONE/fail, halt and missing evidence across automatic and explicit close. Independent leaf. Do not redesign every log format.

### I5. #430: skipping a checkpoint requires work completion first

**Confirmed.** `userprompt-controls.ts:204-213` requires a live gate. `hook-state-checkpoint.ts:217-225` only arms on entry for manual checkpoint phases; other checkpoint gates arrive after skill completion. Lens cannot start without partner identity.

**Pick:** on an explicit SKIP, resolve the current effective checkpoint phase even when no completion gate exists and apply the existing checked skip transition to that phase entry. Approval must still require its completion/deliverable conditions. Reuse `resolveGateTransition`'s phase/entry/stopped/approval_required checks rather than bypassing phase state.

**Delete:** “a completed-skill gate must already exist” as a skip precondition. **Reject:** arm every ordinary checkpoint as approvable on entry, which risks approving unfinished work. **Pitfall removed by:** separating skip eligibility from approve eligibility and proving approval_required/stopped/stale-entry refusals still work. Independent leaf.

### I6. #432: file existence bypasses the current directions contract

**Confirmed.** `design-prep.ts:353-387` gates only absence and then casts persisted JSON; `:524` substitutes `{}` for missing kinds. `check-homepage-directions.ts` already validates exact sitemap-kind coverage, but its verification gate runs only on the network-plan route.

**Pick:** reuse that existing semantic validator before consuming any saved directions. Invalid old directions go to the planner with the real reason and receive a new valid plan, rather than emitting under-specified design units. Extract the gate's pure check only if needed to call it from both boundaries.

**Delete:** the existence-only acceptance and empty-kinds default. **Reject:** a second weaker spec check or filling ideas with generic defaults. **Pitfall removed by:** running prep against both old shape and an existing valid file, and preserving valid planner output unchanged. Independent of I7 to implement, but actual redispatch after invalidation also needs noncolliding planning identity.

### I7. #433: planning and legacy migration reuse prior attempt identities

**Confirmed, with a qualification to the report.** `design-prep.ts:214` fixes every plan at `plan-1`; site ids at `:256` include revision but no namespace change for legacy-to-package work. `readPackage` at `:403-408` discards legacy packages. Current v2 redesigns increment revision at `:504-508`, so “every later cycle resets revision and collides” is not established. The constant planner identity and the legacy revision-1 collision are established. The DONE-log collision guard is correctly refusing ambiguous reuse.

**Pick:** derive plan identity from its actual input/contract generation and include the package cycle/revision namespace for site work. Keep identical outstanding work idempotent while different generations get different logs and attempts. Prefer existing request/unit identity helpers over a new attempt ledger. Define the identity before writing the handoff/log path.

**Delete:** fixed `plan-1` and the unqualified legacy-compatible site identity. **Reject:** deleting/moving old logs or weakening log-collision. **Pitfall removed by:** repeat prep with unchanged work, planner regeneration, legacy migration and v2 redesign/repair all retaining the right identities. Independent leaf. C1 fixes path freshness, not attempt-generation collisions.

### I8. #434: shared scratch deletion has no identified deleting actor

**Suspected only.** The report explicitly lacks a transcript or command identifying the deletion. Current design skill is forked and permits Bash. No scratch deletion instruction was found in its instructions/scripts; test temp cleanup is not evidence of deleting the parent session's runtime folder.

**Pick:** keep this as an evidence-gathering intake. Inspect the five relevant fork transcripts and harness scratch lifecycle first. If worker deletion is proven, give each worker an owned scratch directory and confine cleanup to that directory using the existing injection/launch surface. If harness cleanup is proven, fix the harness owner instead.

**Delete:** nothing on speculation. **Reject:** introducing a scratch broker, global cleanup interception, or banning parallel design based on this report. **Pitfall removed by:** retaining the actual removal command/path and ownership evidence before implementation. This is a diagnostic leaf, not a dependency or a confirmed code repair.

### I9. #435: measurements depend on legacy chrome markup and stale capture reuse

**Confirmed selector mismatch; exact observed secondary focus failures remain unproven without a browser replay.** `page-measure.mjs:251-271` requires `details.site-menu nav a[href]` and one of two header classes. `site-package-render.ts:145-160` emits the menu with a direct `ul`, while package headers are authored independently. `prepare-rendered-review.ts:209-264` includes a manual capture-contract version, but not the measurement source hash.

**Pick:** measure the renderer's actual menu contract and semantic package header rather than pooled module classes. Check related pinned-header selectors in the same measurement surface. Tie capture reuse to the measurement contract revision and bump it when these expressions change. The existing `CAPTURE_CONTRACT_VERSION` is sufficient if enforced by the relevant change proof; do not add another freshness store.

**Delete:** obsolete nav ancestry and pooled-only header assumptions. **Reject:** making every package imitate the retired pooled DOM or accepting screenshot prose in place of required measured checks. **Pitfall removed by:** a real package DOM with arbitrary header class passing through measurement plus prep invalidation, while genuine overflow/hidden-toggle failures still fail. Independent leaf. Fixing measurements should not consume a site's design repair allowance.

### I10. #436: required rendered client-link payload is only an allowed binding

**Confirmed.** `site-design.ts:63` allows `client_link`, and `checkBindings` at `:423-438` rejects unknown bindings but requires none. `check-site-design.ts` now renders real page inputs, but `checkPackagePagesRender` in `site-package-render.ts:744-848` checks render failures and semantic carriers only, not expected client-link presence. `renderPackagePage:350-377` cannot emit the payload if chrome omits the binding.

**Pick:** run the existing build audit's link-placement/payload rule on the save-check render against the real link plan. Make the link-plan dependency available to design. This reuses an existing invariant instead of inventing a second weaker triple-brace rule. Verify footer link presence on the routes where the plan requires it.

**Delete:** the gap between “renderable with semantic carriers” and “satisfies the link plan” in the save path. **Reject:** blindly append a second renderer footer, or make client_link required for every site regardless of placement. **Pitfall removed by:** footer-placement omission fails save, valid footer-placement passes, and home/body-placement sites retain their intended placement. Independent leaf.

### I11. #437: the reviewer routes layout failures to a body-only dead end

**Confirmed in both rubric and merger.** `test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md`, sections **Step 2: Judge P1** and **Step 3: Findings and write**, reserve `design` for leaked template-name headings and send other P1 failures to `page_content`. `verify-rendered-review.ts:384-392` immediately throws for those findings before the variety merge. A package CSS overlap is neither a body edit nor a renderer-pool assignment.

**Pick:** classify the finding by the surface that owns the defect. Extend the existing design finding/request contract to cover package layout and chrome CSS, not just heading leakage or variety. Route those findings through the existing bounded package repair. Keep true authored-body and photo defects distinct. Publish all actionable design findings from one verify pass rather than discarding them behind an unrelated first halt. Remove the misleading fixed `source: network-variety` restriction when the same request carries direct functional design findings.

**Delete:** the legacy assumption that every non-photo/non-copy P1 failure is page content, and the narrow heading-only design criterion. **Reject:** convert every page_content finding into a design request. Actual copy defects would be sent to a worker that cannot edit them. **Pitfall removed by:** mixed genuine copy/layout/variety findings retaining the right owner and current one-repair cap. Independent implementation leaf. I9 → I11 is an acceptance dependency only when proving the reported network's whole review loop, since false measurements otherwise contaminate that proof.

### I12. #440: retained copy describes an old contact-page contract

**Confirmed residual behavior, but the report's claimed current instruction contradiction is incomplete.** Main's `page-kind-contact.md` already removed the no-reply section and does not explicitly demand “no form.” `issues/closed/satellite-generated-design/contact-form-copy/implementation/report.md` documents that removal and that recorded copy was retained. `site-design.ts:155,472-487` still requires a form. Existing bodies can therefore carry the old statement unchanged, and current writer inputs still lack an explicit form-presence fact.

**Pick:** make the selected contact presentation an explicit content input and repair stale contact body/meta copy during the package transition. Scope the repair to the conflicting contact units. Keep real supplied contact facts and the rule against inventing them.

**Delete:** any remaining no-form/no-reply requirement in active steering, and old contradictory generated copy through its owning writer lane. **Reject:** remove the form. The binding **B-contact: contact-method** section in `renderer-package-cutover/design.md` records the operator's explicit decision to keep forms without action for later connection. Do not invent a delivery-success promise or add an endpoint as part of this issue. **Pitfall removed by:** checking both body and meta against the declared form state, including retained pre-cutover content. Independent leaf. No new mail subsystem or global copy rewrite.

### I13. #441: membership input errors are converted into image gaps

**Confirmed.** `image-slot-assignment.ts:264-279` separately resolves template families, drops failures into an empty map, and swallows exceptions. `composition-slot-audit.md`, **Inputs Resolved From the Phase Handoff** and **Step 0: Resolve Assignments**, gets secondary_path only from a handoff field that is absent from the originating composition skill manifest and blueprint binding. Finalize already knows the secondary census in **finalize/composition-validator → composition family membership**.

**Pick:** carry the finalized membership/secondary artifact as an actual declared input to the audit and use the existing membership resolver. Return a named input/membership failure when resolution fails, not dozens of fictional missing-image repairs. Prefer reusing the validated census rather than re-deriving it in each gate.

**Delete:** the catch-all and empty-template success path. **Reject:** let an unresolved secondary page disappear from the census, or remove template image slots to make the audit green. **Pitfall removed by:** one real secondary page plus a populated template resolving through the actual handoff boundary, and an actually unassigned primary page still refusing. Independent leaf.

### I14. #442: the image assignment model treats all template images as unique decorative photos

**Confirmed.** `image-slot-assignment.ts:295-298,318-355` ignores reviewed template fills and assigns the first unclaimed pool photo by slot name. `:397-408` trusts only the generated per-page assignment for templates; `sharedIdentityGaps:427-438` rejects one source on multiple pages. A screenshot intentionally reused on related pages violates the model, not the page design. The writer's screenshot comment is not an existing structured asset contract.

**Pick:** make the existing per-page/section/slot assignment manifest accept an explicit reviewed source, with real bytes/provenance, for template members as well as custom pages. Carry those page-specific selections from an explicit authoring input and preserve them through assign/check/wiring. Automatic pool selection may fill remaining decorative slots, but it must not replace named product assets. Restrict unique-source requirements to decorative selections whose contract actually requires diversity.

**Delete:** the template-always-pool branch and unconditional shared_identity veto for explicit reviewed sources. **Reject:** turn every template member into a custom composition or convert screenshots into fake decorative pool items. **Pitfall removed by:** one screenshot reused intentionally, two different page screenshots, missing file bytes, and wrong-page binding all traversing assignment to the rendered result. Independent from I13 to implement. Their combined real-site acceptance needs both membership and binding to work.

### I15. #443: conversion replaces project behavior with a narrower kit surface

**Confirmed loss mechanisms, not a demonstrated successful lossy conversion.** `write-profile.ts:217-232` takes the first parseable JSON-LD script and `:364-369` installs it as one site graph. It replaces BaseLayout and routes rather than retaining their behavior. The kit layout has a head slot but `pattern-emdash-home-route.astro` and `pattern-emdash-entry-route.astro` do not supply per-page graphs. `kit/emdash/adapters.ts:236-268` limits ordinary hero fields. `convert-fit.ts:861-898` correctly blocks extra imports and has a src/data exemption that can hide behavior if used to game the fit pass.

The section-prop allegation is narrower than the report suggests: `adapters.ts:218-233` already forwards stored block fields generically via `foldFields`. Missing own-block props must be traced to the project map/schema/extraction inputs before blaming generic forwarding. The consumer source was not available here, so those exact project omissions remain suspected.

**Pick:** preserve project layout/head/route behavior when converting an existing site, with explicit CMS data adapters for that site's supported fields and sections. Remove blanket replacement for those already-owned surfaces rather than building an increasingly complex “fit until it looks like the kit” migration. Keep the fit gate blocking any unsupported loss until parity is established. New kit-native builds may keep the kit path. This is a material architecture fork for Slot A to settle before implementation.

**Delete:** first-JSON-LD-as-site-graph and wholesale replacement of the existing project's behavior-bearing surfaces on convert. **Reject:** move imports under src/data to evade the gate, widen allowlists, or manually add each missing prop to a universal hero whitelist forever. **Pitfall removed by:** per-route rendered/content/schema parity, retained navigation analytics/head behavior, and a real CMS edit changing the intended field. Static pre-conversion parity alone does not prove converted parity. One conversion leaf after the preservation contract is settled.

The same seed contains three independent setup defects that must not be hidden inside the conversion leaf:

- **I15a:** `dev-cf-workers-setup/scripts/libraries/cf-setup.ts:35-46` makes one zones request without pagination, while `cf-transport/index.ts` returns a single envelope. Confirmed single-page implementation; this account's 172-zone manifestation is reported, not replayed. Use the existing paginated transport/list primitive if available, otherwise a bounded API-owned page traversal honoring its pagination metadata. Delete the one-page-as-complete assumption. Reject increasing per_page alone. Independent leaf.
- **I15b:** `setup-core.ts:361-369,394-405` explicitly emits status pass when GitHub app probes fail. Confirmed. Delete those success-shaped failure branches and retain the failed API status/body through the existing readiness failure path. Reject converting a 403 to “not installed” or retrying permanent authorization failures forever. Independent leaf.
- **I15c:** `setup-core.ts:84-85,672` passes handoff paths straight to the raw JSON file reader, which uses filesystem paths. Confirmed mismatch for the reported `/.spec/...` convention. Resolve declared repo paths at the setup boundary with the existing repo-path library, then pass actual filesystem paths to I/O. Delete ad hoc/raw interpretation at those boundaries. Reject scratch-copy workarounds or changing generic readJsonFile globally. Independent leaf, related to C1's coordinate problem but not dependent on its evaluator change.

### I16. #444: retained execution breaks compare launcher names instead of worker identity

**Confirmed historical-record reader defect.** `residue-triage.ts:595-604` prefers the stored invoked skill; `:668` requires exact skill equality before comparing phase/blueprint/unit coverage. Old `meta-batch-slot-N` attempts can therefore never be replaced by equivalent direct worker runs. Current main already has `hook-state-tracking.ts:607-619 resolveDispatchIdentity`, which resolves a pooled entry through its handoff's worker skill. That helper removes the need for a new slot alias registry.

**Pick:** normalize both retained origin and candidate skill identities through that existing helper before replacement comparison. Preserve later-open/later-complete ordering, same blueprint/phase/workspace binding, covering units and clean current evidence. Use preserved work identity when available so a reused handoff file cannot redefine an old fact's scope.

**Delete:** raw transport-skill equality as the authority. **Reject:** ignore skill entirely and let any later same-phase run erase any break, or erase the break manually. **Pitfall removed by:** old pooled failure → new direct worker pass replacing it, unrelated worker/walk/partial scope remaining blocked, and blocked replacement never clearing the break. Independent leaf from I2. It is not a reason to redesign all residue triage.

### I17. #445: operator-authorized updates have no declared writer

**Confirmed.** `business-write-gate.ts:305-316` intentionally makes the record lane create-only, and `:341-345` separates it from declared producer writes. `admin-add-business-records` is explicitly create-only. `arch-create-analytics-config` has no google-analytics business record in produces, so the generic declared-output mechanism cannot authorize the real update.

**Pick:** give the existing analytics producer a narrow declared write path for the integrations record and an input for the operator-confirmed analytics identifiers/decision. Use the existing exact-path declared-business-output lane and validate the record's schema. Preserve unrelated business facts. This closes the demonstrated hole without expanding all admin records into a general editing service.

**Delete:** any duplicate hand-maintained analytics ID copy if the actual consuming contract permits one authority; otherwise no subsystem deletion is justified. **Reject:** open all business files after info-gathering or globally turn the missing-record lane into overwrite permission. **Pitfall removed by:** update of the existing declined/null analytics record through a real admitted handoff, with unrelated and from-client writes still denied. Independent leaf.

## Historical, superseded, duplicate and unverified dispositions

- **S1 / #404:** the reported mechanism is fixed on main. `satellite-review-records.ts:632-717` now checks only the site's build/dist/capture and package hash. Site reviews no longer pin every peer's P2 hashes. Network variety owns pair evidence separately. Recommend close as superseded by the P1-only/all-kind-review change, with consumer update instructions. Do not reintroduce peer invalidation into each site review. This does not establish that every future variety-repair scenario is correct, only that the filed mechanism is gone.
- **S2 / #416:** superseded for new/current package builds, not fixed inside historical pins. Current package logo markup in `site-package-render.ts:769-778` emits intrinsic width/height. However frozen `renderers/1.11.0/render.js:25795` and `renderers/1.11.3/render.js:25824` still contain the unsized favicon logo. Do not claim all versions fixed or mutate those immutable artifacts. Close as legacy/superseded if the operator accepts upgrade/redesign as the supported remedy, otherwise retain the narrowly scoped legacy report without inventing a pooled-renderer restoration leaf.
- **S3 / #418:** superseded on the active design-authoring path. `site-design.ts:403-418` rejects raw hex foreground roles at package save, and `check-site-design.ts:51` invokes that validator. Legacy `homepage-design.ts:158` still permits an opaque palette object. Recommend close as addressed by package v2 for current authoring, explicitly noting legacy retained rebuild behavior. Do not add a second legacy token-validation subsystem unless that support is explicitly chosen.
- **S4 / #417:** consolidate with C2/#423. Its old design-slot path is no longer the primary authoring contract, but the derivative exclusion is real and shared.
- **S5 / #434:** keep unverified, pending actor/transcript evidence. No claim of a framework cleanup bug is warranted yet.
- **S6 / #433:** narrow the issue description to the constant plan identity and legacy migration collisions. Normal current v2 redesigns increment revision, so the claimed universal per-cycle reset is not proven.
- **S7 / #440:** keep open for retained-copy repair and missing form-state input. Do not reimplement the already-deleted no-reply instruction, and do not classify the form requirement itself as a bug against the operator's saved decision.
- **S8 / #443:** fit blocking is currently working for the six remaining extra imports. Conversion was never run, so “successful conversion silently dropped everything” is not established. The fixed graph/hero limitations and setup defects are established. Generic section-field forwarding already exists and requires consumer-side tracing.

## Material forks

- **D1 / path authority:** choose normalized manifest authority plus explicitly resolved worker inputs, rather than making every handoff field override manifest metadata. The first may invalidate historical records and needs an explicit migration/redispatch boundary. The second preserves apparent flexibility but perpetuates freshness mismatches and path guessing.
- **D2 / renderer selection:** keep pinned existing sites and establish explicit target intent before content, rather than upgrading whenever old artifacts look stale. Explicit intent needs a narrow late-redesign chrome detour. Automatic inference can redesign ordinary content updates and break reproducible publishing.
- **D3 / measurement invalidation:** use the existing capture-contract revision with a proof that selector changes invalidate requests. Automatically hash the measurement implementation only if the team rejects manual revision ownership. A manual version can be forgotten. Source hashing can invalidate all captures on irrelevant implementation edits. Neither needs another cache layer.
- **D4 / checkpoint skip:** resolve an explicit skip against the current phase entry, while keeping approval post-completion. Arming every checkpoint as pending on entry would be simpler in state shape but risks approving unfinished skill work. Prefer the narrower skip transition.
- **D5 / template assets:** explicit reviewed per-page assignments outrank decorative pool selection. Removing the entire photo pool is unnecessary for #442. Keeping uniqueness on every image would keep rejecting legitimate product reuse. Removing all diversity checks would lose the intended decorative-image constraint.
- **D6 / convert architecture:** preserve existing project layout/routes and integrate CMS data, rather than expanding the universal replacement kit to model every pre-kit site. Preservation requires a clear supported integration boundary and real before/after proof. Replacement keeps fewer project exceptions but continues deleting behavior it cannot represent. Never weaken the fit gate to force either path.
- **D7 / analytics updates:** narrow existing analytics ownership, rather than a general mutable-business-record lane. The narrow option leaves other future record updates to their demonstrated owners. The general option broadens write authority and conflict semantics without evidence that this task needs it.
- **D8 / legacy support:** retain immutable pins and migrate named sites. Do not revive deleted pooled authoring solely for #416/#418. This respects the saved operator decision but leaves historical defects in historical rebuilds. A supported legacy patch would require a new version and explicit selection, never mutation in place.

## Execution split and real dependencies

**Parallel implementation leaves:** C1, C2, C3, C4a, C4b, C4c, I1, I2, I3, I4, I5, I6, I7, I9, I10, I11, I12, I13, I14, I16, I17, and the three setup subleaves I15a/I15b/I15c. These touch overlapping files in places, but none needs an invented implementation dependency merely because of overlap. I8 is diagnostic work. I15 conversion starts after D6's contract is settled. S1-S3 need disposition, not new implementation by default.

**Keep actual end-to-end prerequisites visible:**

1. **A1:** C1 and I7 must both be complete before proving a migrated design can dispatch, record current outcomes and close its phase. I6's invalid-old-directions scenario also needs I7 for planner redispatch. These leaves may implement in parallel and integrate for the final walk.
2. **A2:** I13 and I14 must both pass before proving the reported SECONDARY-plus-template-screenshot project through the full image audit. Membership and image-binding implementation can run independently.
3. **A3:** I9 must provide correct measurement evidence before spending I11's package-repair allowance in the reported network acceptance run. Do not run a paid re-review on known bad selectors.
4. **A4:** C2 changes must be frozen into a new supported renderer before a consumer build can benefit. C3 determines which sites deliberately consume that version. Neither leaf should rewrite the other's policy.
5. **A5:** I15 conversion parity can be proved locally independently of Cloudflare doctor repair. The three setup defects become prerequisites only for the real setup/deployment stage, not for conversion implementation.

## Work-lifetime controls

- **R1:** tests seeded only in the final state conceal transition bugs. Prove old-build/replan/redesign, legacy migration, record/recheck and failed-attempt/replacement transitions using actual producers.
- **R2:** repeated representations drift. Keep one authority for paths, verification verdicts, membership and worker identity, using the existing contracts/helpers. Do not add more ledgers to reconcile them.
- **R3:** cache repairs can keep using old evidence. A capture-contract change must invalidate reuse. A design code change does not justify silently accepting old measured evidence.
- **R4:** broad exception handling turns input failures into repair work. Remove the specific empty-list/empty-membership/pass-on-probe-failure branches found here. Do not expand that into unrelated error-handling cleanup.
- **R5:** independently correct leaves can leave old artifacts behind. Each affected boundary needs a deliberate invalidation or narrow repair path. No false freshness stamping, log deletion, hand-edited hook state, or forced phase jumps as completion evidence.
- **R6:** rendering or conversion source checks alone do not prove delivery. Test the actual frozen renderer and conversion output where those artifacts are the consumer. Keep paid browser/model runs outside this read-only map.
- **R7:** deleting current contracts can reverse saved operator choices. The retained renderer pins and unconnected contact forms are explicit choices. Improve their state propagation rather than removing them under an elegance claim.

## Verification performed for this map

Read all seeds and the named code/contract surfaces. Ran three read-only probes: the schema gate without AKROGON_BASE returned the stated UsageError, the current sentence helper produced numeric/domain fragments, and the actual spam kit's regex matched LF but not an equivalent CRLF string. No consumer browser replay, full test suite, API request, paid recording or repository mutation was performed. Confirmed means the present code mechanism was inspected, not that every reported consumer observation was replayed.

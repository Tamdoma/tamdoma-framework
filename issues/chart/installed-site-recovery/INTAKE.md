# Intake: installed-site-recovery

## Scope

Older, hand-built or partly run sites hit dead ends or data loss because writers and phases assume a fresh install from the current blueprint: redirect emission, redirect-only rebuild, build-origin, promotion records, main-session writes, residue acceptance and walk rewind.

Grouped by A (door t1xr) by root mechanism from the 44 seeds pulled 2026-11-17, after the session's systems pass (issues/chart/state-field-bugs/slots/systems-*.md). Destination: registered repo framework.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#661 (mirrored seed issues/seeds/661-main-session-cannot-write-declared.md)
- GitHub: Tamdoma/tamdoma-framework#675 (mirrored seed issues/seeds/675-redirect-map-emission-replaces-public.md)
- GitHub: Tamdoma/tamdoma-framework#676 (mirrored seed issues/seeds/676-technical-seo-fix-cannot-finish-on-a.md)
- GitHub: Tamdoma/tamdoma-framework#677 (mirrored seed issues/seeds/677-every-dev-build-astro-build-verify-gate.md)
- GitHub: Tamdoma/tamdoma-framework#678 (mirrored seed issues/seeds/678-no-supported-way-to-rewind-a-blueprint.md)
- GitHub: Tamdoma/tamdoma-framework#680 (mirrored seed issues/seeds/680-accepting-a-coverage-residue-as-good.md)
- GitHub: Tamdoma/tamdoma-framework#684 (mirrored seed issues/seeds/684-shared-promotion-refuses-forever-when.md)
- Operator: door session 2026-11-17, four messages in terminal t1xr

## Source: Tamdoma/tamdoma-framework#661

# Main session cannot write declared deliverables: inline dev-build-redirects cannot author mapping-decisions.yaml and technical-seo-fix review-and-plan cannot write execution-plan.md, because the orchestrator-write guard only honors output windows for agent callers

Source: Tamdoma/tamdoma-framework#661
URL: https://github.com/Tamdoma/tamdoma-framework/issues/661

Origin repo: MDConsultingNY/glow-by-elena-reitman-md

Unverified intake.

## Observation

Two steps of `website/technical-seo-fix` (with the `redirect-continuity` extension) on release `cdaafb3cab4e60e5fc8a8ced5746d9c368924b52` tell the main session to write a file under `deliverables/`, and the write guard refuses both.

1. Phase `review-and-plan` (`skill: manual`) says in step 5 to write `.spec/workspaces/website/deliverables/seo/technical-seo-fix/<site-slug>/execution-plan.md`. Write refused:
   `[tamdoma][BLOCK][orchestrator-write] Cannot write to skill output path; use Skill tool path=.../deliverables/seo/technical-seo-fix/glowbyelenareitmanmd-com/execution-plan.md type=artifact windows=none caller=main owning_route=none`
   Writing it under `.spec/workspaces/website/orchestrator/` instead was refused as a malformed orchestrator path. The plan was saved under `.spec/workspaces/website/user/` and its path passed to Phase 3.
2. Phase `redirect-map-proposal` dispatches `dev-build-redirects` (`argument-kind: handoff`, `output-type: artifact`, no `context: fork`, so it runs inline in the main session). `phases/propose-map` reads `mapping_decisions_authoring_path` (`mapping-decisions.yaml`), which the agent must draft, and `propose-map.ts` exits ENOENT when it is absent. Writing it was refused even though the window was open for this dispatch:
   `[tamdoma][BLOCK][orchestrator-write] Cannot write to skill output path; ... windows=/.spec/workspaces/website/orchestrator/handoffs/2026-11-17-redirect-map-proposal.json caller=main owning_route=none`
   The operator authorized writing the file by shell to continue.

## Location

`.claude/hooks/validation/validate-orchestrator-work.ts:371` (`validateWritePath`), `.claude/workspaces/website/blueprints/technical-seo-fix.md` (review-and-plan step 5; consumption-finalize also appends to the pack's `promotion.yaml` under `.spec/shared/deliverables/`), `.claude/skills/dev-build-redirects/SKILL.md` (no `context: fork`), `.claude/skills/dev-build-redirects/subroutines/phases/propose-map.md`.

## Reproduction

1. Run `website/technical-seo-fix` with `redirect-continuity` selected.
2. At `review-and-plan`, Write the execution plan to the documented path. Refused.
3. At `redirect-map-proposal`, Skill-dispatch `dev-build-redirects` with the resolver-drafted handoff, then Write `mapping-decisions.yaml` at the handoff's `mapping_decisions_authoring_path`. Refused.

Frequency: every run of this blueprint. `dev-build-emdash` is the only other handoff skill with `output-type: artifact` and no `context: fork`, so it is exposed the same way for any Write to its declared outputs.

## Expected behavior

Not provided.

## Urgency

Blocks two blueprint steps for every consumer. Workarounds today: save the plan under `.spec/workspaces/<ws>/user/` and pass that path, and write the decisions YAML by shell, which steps around the guard rather than through it.

## Suspected cause

`validateWritePath` lets a write into a skill output path through only when `caller.agentId` is a non-empty string and the path matches a declared output window (line 371). A main-session caller has no `agentId`, so (a) an inline handoff skill's own open window is never honored, and (b) a `skill: manual` phase has no dispatch and opens no window at all. The blueprint and the inline skill both assume the main session can write there. The log lane (line ~262) has no `agentId` condition, which is why the logs of both steps could be written.
Whose view: agent.
Files read: `validate-orchestrator-work.ts:340-402` and `:256-270`, `technical-seo-fix.md` phase intent, `dev-build-redirects/SKILL.md` frontmatter, `phases/propose-map.md`, `propose-map.ts` failure. Line 371, the blueprint text and the missing `context: fork` are unchanged on `tamdomasource/main` 11a141f1d and `tamdomasource/release`.
Not inspected: whether consumption-finalize's `promotion.yaml` append hits the same refusal (not reached yet); `dev-build-emdash` routes that author files with Write.
Related reports: Tamdoma/tamdoma-framework#653 (resolver CLI docs, same session, different defect). Searched Tamdoma/tamdoma-framework, all states, limit 6: "orchestrator-write inline skill", "dev-build-redirects mapping-decisions", "technical-seo-fix execution-plan", "declared output window main session", "manual phase deliverables write".

## Source: Tamdoma/tamdoma-framework#675

# redirect-map-emission replaces public/_redirects with only the approved map rules, which would delete 121 existing rules on doctorlanna.com

Source: Tamdoma/tamdoma-framework#675
URL: https://github.com/Tamdoma/tamdoma-framework/issues/675

Origin repo: MDConsultingNY/doctor-lanna

Unverified intake.

## Observation

In `website/technical-seo-fix` with the `redirect-continuity` extension (release `cdaafb3cab4e60e5fc8a8ced5746d9c368924b52`), phase `redirect-map-emission` tells the agent to run `emit-map.ts --output website/public/_redirects`. Run into a scratch file, it rendered 2 lines:

```
/through-the-sea-of-people /patient-testimonials/through-the-sea-of-people/ 301
/through-the-sea-of-people/ /patient-testimonials/through-the-sea-of-people/ 301
```

`website/public/_redirects` on doctorlanna.com held 121 rules, 58 of them splats such as `/services/fillers/dermal*  /services/dermal-fillers/  301`, plus old-URL 301s that external backlinks rely on. Writing to the real path would have left only those 2 lines.

The approved map had 373 entries: 372 `live-route`, 1 `redirect`. The 33 URLs that already 301/307 on the live site are not in the inventory, so the map had no entries for them.

## Location

- `.claude/skills/dev-build-redirects/scripts/emit-map.ts:60-67` (`emitRedirects` calls `fs.writeFileSync(outputPath, rendered.content, "utf8")` with only the rendered map rules)
- `.claude/skills/dev-build-redirects/subroutines/phases/emit-map.md`
- `.claude/skills/test-audit-technical-seo/scripts/build-redirect-inventory.ts:331-332` (rows with a status other than `200` are excluded)
- `.claude/extensions/redirect-continuity/extension.yaml` (`redirect-map-emission` passes `public_redirects_path: website/public/_redirects`)

## Reproduction

1. Run `website/technical-seo-fix` with `redirect-continuity` selected on a site whose `public/_redirects` already has rules.
2. Reach `redirect-map-emission` and run `bun .claude/skills/dev-build-redirects/scripts/emit-map.ts --approved <approved-redirect-map.json> --output website/public/_redirects --pages-root website/src/pages`.
3. The file now holds only the approved map's rules.

Frequency: every run on a site with existing redirect rules.

## Expected behavior

Not provided.

## Urgency

Silent loss of every hand-written redirect on an existing site, including old URLs with external backlinks, which would 404 after the next deploy. Workaround used: ran `emit-map` into a scratch file, confirmed its 2 lines already existed in `_redirects` (lines 138-139), did not write the real file, and accepted the step's residue.

## Suspected cause

Supported hypothesis: the emitter treats `public/_redirects` as fully owned output (whole-file write), while the inventory that feeds the map holds only crawled HTTP 200 URLs (`build-redirect-inventory.ts:332`). URLs already redirecting on the live site therefore never become map entries, and the rules serving them have no path into the emitted file. The pattern assumes a first launch with an empty `_redirects`, which does not hold for a fix pass on an existing site.

Whose view: agent, from the operator's run.

Files read: `emit-map.ts:1-70`, `subroutines/phases/emit-map.md`, `build-redirect-inventory.ts` status filter, `test-verify/subroutines/verify/redirect-continuity.md`.

Not inspected or would disprove: whether `verify-redirect-continuity.ts` would fail after the overwrite. Its documented checks cover inventory paths (200-only) and every emitted rule, so it would likely pass with the pre-existing rules missing, but this was not run. Also not checked: whether the verifier rejects the pre-existing splat rules as noncanonical sources when they are kept.

Related reports: Tamdoma/tamdoma-framework#661 (same blueprint and extension, different defect: write guard on mapping-decisions.yaml and execution-plan.md); Tamdoma/tamdoma-framework#601 (closed, redirect-continuity verifies only build files). Searched Tamdoma/tamdoma-framework, states all: `--author @me created:>=2026-11-15` (limit 30), "emit-map _redirects" (limit 10), "redirect inventory 301" (limit 10).

## Source: Tamdoma/tamdoma-framework#676

# technical-seo-fix cannot finish on a site not built by the website blueprints: redirect-continuity's redirect-rebuild phase requires component_library_path, composition_maps_path, analytics_config_path and schema_recommendations_path

Source: Tamdoma/tamdoma-framework#676
URL: https://github.com/Tamdoma/tamdoma-framework/issues/676

Origin repo: MDConsultingNY/maintenance-bar

Unverified intake.

## Observation

On a hand-built Astro site (maintenancebar.com, never produced by local-business-website / national-brand-website / ecommerce-website), `website/technical-seo-fix` with the `redirect-continuity` extension stopped at phase `redirect-rebuild` (index 7). The Skill dispatch of `dev-build-astro` (scope `build-verify`) was refused by `handoff-schema-invalid`:

```
Missing required input: component_library_path (Path to design component library HTML; bound by the composition-coverage and architecture-compliance gates)
Missing required input: composition_maps_path (Path to composition maps directory; bound by the composition-coverage, architecture-compliance and nav-closure gates)
Missing required input: analytics_config_path (Path to analytics-config.yaml; bound by the consent-lifecycle, analytics-id-presence and script-execution gates)
Missing required input: schema_recommendations_path (Path to seo-planning schema-recommendations; bound by the schema-conformance gate)
```

None of those deliverables exist for this project, so no handoff can satisfy them. The phase has `checkpoint: false`, so `CHECKPOINT OVERRIDE: SKIP` does not apply, the extension cannot be deselected after its attach point, and the progression tuple cannot be edited. The blueprint therefore cannot reach `verify-applied-fixes` or `consumption-finalize`, and the audit pack's `promotion.yaml` never gets its `consumers:` record. The fixes themselves were applied, built and verified outside the framework (82 live routes 200, 79 legacy redirects 301 to target under `wrangler dev`) and deployed.

## Location

`.claude/extensions/redirect-continuity/extension.yaml` phase `redirect-rebuild`; `.claude/skills/dev-build-astro/subroutines/phases/build-verify.md` inputs (required list, lines 9-31); blueprint `.claude/workspaces/website/blueprints/technical-seo-fix.md`.

## Reproduction

1. Hand-built Astro project with no design/composition/analytics/seo-planning deliverables under `.spec/workspaces/website/deliverables/`.
2. Enter `technical-seo-fix`, select `redirect-continuity`, run through `redirect-map-emission`.
3. Draft `dev-build-astro` for `redirect-rebuild` (`handoff-resolver.ts draft dev-build-astro --mode blueprint --blueprint technical-seo-fix --phase redirect-rebuild --scope build-verify`): status `MISSING` for `component_library_path`, `composition_maps_path`; dispatch refused with the four inputs above.

Frequency: every run on such a site.

## Expected behavior

Not provided.

## Urgency

Blocks completion of technical-seo-fix (verify and finalize phases, promotion consumer record) for any site that did not come from the website blueprints. Workaround used: build and verify by hand, leave the blueprint open at `redirect-rebuild`.

## Suspected cause

Supported hypothesis: `phases/build-verify.md` declares the post-build gate inputs as unconditionally required, and the redirect-continuity extension reuses the `build-verify` scope for its rebuild. The gate bindings assume the design and analytics chain of the website blueprints; `technical-seo-fix` is a consumer blueprint whose own `apply-approved-fixes` phase (route `targeted/apply-change`, `required: []`) runs fine on the same site, so only the extension's rebuild step carries the design-chain requirement.
Whose view: agent.
Files read: `.claude/extensions/redirect-continuity/extension.yaml`, `.claude/skills/dev-build-astro/SKILL.md` (input manifest and variants), `.claude/skills/dev-build-astro/subroutines/phases/build-verify.md`, `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md`.
Not inspected: `validate-handoff-schema.ts` rule that turns subroutine `required` inputs into dispatch blocks; whether post-build-gate can run with those gates skipped.
Related reports: Tamdoma/tamdoma-framework#675 (same extension, emission overwrites existing `_redirects`; different defect), Tamdoma/tamdoma-framework#661 (main session cannot write review-and-plan and inline redirect deliverables in the same blueprint; different defect). Searched Tamdoma/tamdoma-framework, all states, limit 6: "redirect-rebuild", "build-verify required input", "component_library_path required", "hand-built site", "technical-seo-fix blocked".

## Source: Tamdoma/tamdoma-framework#677

# Every dev-build-astro build-verify gate fails GATE_DIST_ROOT_FOREIGN_BUILD on sites set up before build-origin existed, because framework:update never adds build-origin.cjs and its astro.config integration

Source: Tamdoma/tamdoma-framework#677
URL: https://github.com/Tamdoma/tamdoma-framework/issues/677

Origin repo: MDConsultingNY/glow-by-elena-reitman-md

Unverified intake.

## Observation

On glowbyelenareitmanmd.com (built by local-business-website, launched 2026-07-16, framework updated today to release `cdaafb3cab4e60e5fc8a8ced5746d9c368924b52`), `technical-seo-fix` phase `redirect-rebuild` dispatched `dev-build-astro` scope `build-verify` with every required input present (component library, composition maps, analytics config, schema recommendations, meta mapping). `npm run build` succeeded (50 pages), but `run-verification-gates.ts` recorded none of the 18 gates as passing:

- 16 gates failed `GATE_DIST_ROOT_FOREIGN_BUILD`: `website/.build-published.json` is never written, because `website/astro.config.mjs` has no build-origin integration and no `build-origin.cjs`.
- composition-coverage failed `PAGE_MAP_MISSING`: no page-map integration, no `page-map-writer.cjs`, no `.page-bindings.json`.
- motion-coverage failed `MOTION_JS_PARSE_ERROR` on an unused specimen component.

The phase ended `PARTIAL` (residue `post-build-gate`). Accepting the residue does not help, because skipped required checks re-run against the accepted revision before close. The walk could not reach `redirect-continuity-verify`, `verify-applied-fixes` or `consumption-finalize`. The fixes were verified and deployed outside the framework.

## Location

`.claude/hooks/infrastructure/verification-gates.ts` (`resolveGateDistRootUncached`, `GATE_DIST_ROOT_FOREIGN_BUILD`), `.claude/skills/dev-build-astro/subroutines/phases/setup.md:78` (copies `pattern-build-origin.cjs` and `pattern-page-map-writer.cjs` only during new-project setup), `.claude/skills/admin-factory-update/` (no step for consumer project files), blueprint `technical-seo-fix` with extension `redirect-continuity`, phase `redirect-rebuild`.

## Reproduction

1. Take a consumer site whose `astro.config.mjs` was generated before the build-origin record (kit file first added in 8e907f897, 2026-09-29).
2. Run `bun run framework:update`.
3. Dispatch any `dev-build-astro` `build-verify` route, for example `technical-seo-fix` `redirect-rebuild`.
4. 16 gates report `GATE_DIST_ROOT_FOREIGN_BUILD`.

Frequency: every build-verify dispatch on such a site.

## Expected behavior

Not provided.

## Urgency

Blocks every gate-checked rebuild on sites launched before late September 2026, so blueprints that rebuild an existing site (technical-seo-fix with redirect-continuity, likely others) cannot finish. Workaround: verify and ship by hand, leaving the walk parked. Retrofitting by hand means adding build-origin and the page-map writer, and page bindings come only from page assembly, so that is a large rebuild.

## Suspected cause

The build-origin record and page map became gate inputs after these sites were set up. `phases/setup.md` installs `build-origin.cjs`, `page-map-writer.cjs` and their `astro.config.mjs` integrations only on new projects, and `framework:update` updates framework-owned paths but never migrates consumer project files. So existing sites have no `.build-published.json` and no `.page-map.json`, and the gate binder refuses `dist_root` for all dist-bound gates.
Whose view: agent.
Files read: `verification-gates.ts:250-305`, `dev-build-astro/subroutines/phases/setup.md:78`, `kit/pattern-astro-config-template.mjs`, `kit/pattern-build-origin.cjs`, `kit/pattern-page-map-writer.cjs`, the phase log `.spec/workspaces/website/logs/development/dev-build-astro/2026-11-17-redirect-rebuild.md`. These are unchanged on `tamdomasource/main`.
Not inspected: whether any other consumer-migration path exists; the motion-coverage parse error's root (it is on an unused component).
Related reports: Tamdoma/tamdoma-framework#676 (same phase blocked on a hand-built site by missing required inputs; here all inputs exist and the gates fail on build identity instead). Tamdoma/tamdoma-framework#240 (closed, earlier GATE resume issues). Searched Tamdoma/tamdoma-framework, all states, limit 5: "GATE_DIST_ROOT_FOREIGN_BUILD", "build-origin astro.config migration", "redirect-continuity existing redirects".

## Source: Tamdoma/tamdoma-framework#678

# No supported way to rewind a blueprint walk to an earlier phase: interaction-checkpoints.md points to a 'Full Phase Reset Protocol' section that state-and-modes.md does not have

Source: Tamdoma/tamdoma-framework#678
URL: https://github.com/Tamdoma/tamdoma-framework/issues/678

Origin repo: MDConsultingNY/glow-by-elena-reitman-md

Unverified intake.

## Observation

In `technical-seo-fix` with `redirect-continuity`, the walk reached `redirect-map-emission` before the operator learned the inventory (step 1) was missing the site's 91 existing redirect sources (see #675). The fix was to rerun the extension from `redirect-inventory-crawl` with a URL list. No supported way to go back was found:

- `interaction-checkpoints.md:184` says to follow `state-and-modes.md` "Section Full Phase Reset Protocol". `state-and-modes.md` has no such section and no "Phase Reset" text.
- `invoke-contract.md` Step 0a/0 read `phase_reset`/`revision` blocks from state, but nothing documents how to create one.
- `enter-blueprint.ts --at <phase>` only accepts a blueprint's declared `entry_phases`, and `technical-seo-fix` declares none. `reconcile-phase.ts` only realigns a stale index. `advance-phase.ts` only moves forward. The tuple guard refuses direct edits.

The only working route was `enter-blueprint.ts technical-seo-fix` from scratch. It also reset `selected_extension_ids` to `[]`, which had to be rewritten, and it repeated two checkpoints and the apply phase.

## Location

`.claude/workflow/orchestrator/interaction-checkpoints.md:184`, `.claude/workflow/orchestrator/state-and-modes.md`, `.claude/workflow/orchestrator/invoke-contract.md` (Step 0a, Step 0), `.claude/workflow/scripts/enter-blueprint.ts`, `reconcile-phase.ts`, `advance-phase.ts`.

## Reproduction

1. Advance any blueprint past a non-checkpoint phase whose output turns out to be wrong.
2. Look for a documented way to re-run from that phase: follow the `interaction-checkpoints.md:184` link and try `enter-blueprint.ts --at <phase>`.
3. The link target section is missing, and `--at` refuses with `ENTRY_PHASE_NOT_DECLARED`.

## Expected behavior

Not provided.

## Urgency

Moderate. A wrong upstream output found later forces a full blueprint restart, which clears extension selections and repeats operator checkpoints. Workaround: re-enter the blueprint from index 0 and re-select extensions by hand.

## Suspected cause

The phase-reset protocol was removed or never written in `state-and-modes.md`, while `interaction-checkpoints.md` and `invoke-contract.md` still assume it. The checked progression writers cover entry, forward advance and stale-index repair, but not rewind.
Whose view: agent.
Files read: the five files above; `enter-blueprint.ts` header (refuses undeclared `--at`, resets the walk); `reconcile-phase.ts` header. The dangling reference and missing section are unchanged on `tamdomasource/main` 11a141f1d.
Not inspected: whether `phase_reset` is still written anywhere in hooks code.
Related reports: Tamdoma/tamdoma-framework#675 (the emission data loss that made the rewind necessary). Searched Tamdoma/tamdoma-framework, all states, limit 5: "Full Phase Reset Protocol", "phase rewind reset".

## Source: Tamdoma/tamdoma-framework#680

# Accepting a coverage residue as "good enough" does not close a non-parallel blueprint phase; the next phase is refused as skipped until the same skill is re-dispatched

Source: Tamdoma/tamdoma-framework#680
URL: https://github.com/Tamdoma/tamdoma-framework/issues/680

Origin repo: MDConsultingNY/soris-pain-vascular-institute

Unverified intake.

## Observation

In the `technical-seo-audit` blueprint (seo workspace), phase `seo-spider-crawl` (`test-audit-technical-seo`, route `crawl`, `checkpoint: false`) returned `PARTIAL` with one coverage obligation: `C3 page speed collection (PAGESPEED_API_KEY missing)`. The posttool hook blocked with `LOG_RESIDUE`.

The operator answered "good enough" for that problem. Recording it with:

```
bun .claude/workflow/scripts/record-residue-acceptance.ts --report <triage.json> --answers <answers.txt> --operator rudi
```

returned `{"recorded":["0c43134772d54776"],"routed":[],"open":[],"refused":[]}`. The workspace state still read `phase: seo-spider-crawl` / `current_phase_index: 1`.

Dispatching the next phase (`seo-analysis`) was then refused by pretool-skill:

```
[tamdoma][BLOCK][phase-sequence] Skipped phases in blueprint sequence blueprint=technical-seo-audit attempted=seo-analysis expected=seo-spider-crawl skipped=1 uncovered=seo-spider-crawl
```

`advance-phase.ts` only closes `parallelizable` and `repairs_with` phases, so it does not apply. The only way forward was to re-dispatch the same skill for the same phase with a "verify existing evidence, do not re-run" handoff, so it could return `DONE` and let the completion hook advance. That second dispatch did advance the phase to `seo-analysis`.

## Location

Blueprint walk, residue triage → phase advance for a non-parallel phase (`technical-seo-audit` / `seo-spider-crawl`). Framework release `cdaafb3cab4e60e5fc8a8ced5746d9c368924b52`, Linux.

## Reproduction

1. Run a non-parallel blueprint phase whose skill returns `PARTIAL` with an acceptable coverage residue (here: the page speed step skipped for a missing `PAGESPEED_API_KEY`).
2. Record the operator's `good enough` answer with `record-residue-acceptance.ts`.
3. Dispatch the next phase's skill. It is refused with `phase-sequence ... uncovered=<residue phase>`.

Seen once, deterministically, on 2026-11-17.

## Expected behavior

Not provided by the reporter as a specification. The docs disagree. `residue-triage.md` says accepted residue "is its own terminal outcome" and that the acceptance script "writes the acceptance and attempts the allowed transition in one checked operation". `invoke-contract.md` says "a residue log is not DONE evidence and does not advance the phase. Reconciliation stays with the dispatching layer", and names no command for that reconciliation on a non-parallel phase.

## Urgency

Medium. Every non-parallel phase that ends `PARTIAL` with residue the operator accepts gets stuck. The workaround is a fresh same-skill dispatch for the phase only so it can report `DONE`. That costs a full skill run, about 100K tokens here, and the operator has to know to do it. A same-skill re-run can also redo expensive or outward work (a crawl, API calls) unless the handoff explicitly forbids it.

## Suspected cause

Supported hypothesis (agent view): `record-residue-acceptance.ts` writes the acceptance into hook state and clears matching `pending_verification_gates` entries (the "gate transition"), but nothing moves the phase tuple. Non-parallel phases advance only from the posttool completion hook on a `DONE` log, and the residue log is `PARTIAL`. Accepting the residue clears the block but leaves the phase-advance step without an owner for this phase category. `advance-phase.ts` covers only `parallelizable` (`--manifest`) and `repairs_with` (`--gate-handoff`) phases.

Whose view: agent, from the operator's run.

Files read:
- `.claude/workflow/scripts/record-residue-acceptance.ts`: header comment, `main()`, and the use of `applyAnswerToState` and `pending_verification_gates`.
- `.claude/hooks/infrastructure/residue-triage.ts`: `applyAnswerToState` signature (phase/enteredAt binding only).
- `.claude/workflow/orchestrator/residue-triage.md`
- `.claude/workflow/orchestrator/invoke-contract.md` (around line 170)
- `.claude/workflow/scripts/advance-phase.ts` (header usage comment)

These are the consumer's installed copies at the release above, not the destination source.

Not inspected: the posttool-skill completion path that decides advance on `DONE`, and whether `pretool-skill`'s phase-sequence rule reads accepted residue at all. Disproof would be a supported command or rule that advances a non-parallel phase on accepted residue that this run simply missed.

Related reports (searched `Tamdoma/tamdoma-framework`, states all, limit 8, query "record-residue-acceptance", plus the filing account's reports from the last 2 days):
- #339 (closed): accepted residue from a closed phase blocks the next phase's dispatch. Same area, different defect (acceptance freshness, not missing advance).
- #492 (closed): accepted residue voided by a rebuild. Same area, different defect.
- #261 (closed): advance-phase refusing to close after a hard break. Different phase category.
- #678 (open): no supported way to rewind a walk. Related phase-tuple gap, different direction.

## Source: Tamdoma/tamdoma-framework#684

# Shared promotion refuses forever when .spec/shared already holds a pack written before promotion records existed: "Shared deliverable root exists without a readable promotion record" with no supported recovery

Source: Tamdoma/tamdoma-framework#684
URL: https://github.com/Tamdoma/tamdoma-framework/issues/684

Origin repo: MDConsultingNY/maintenance-bar

Unverified intake.

## Observation

A June 2026 `technical-seo-audit` run, made with the old merge-based framework, left `.spec/shared/deliverables/seo/technical-seo-audit/maintenancebar-com/` with no `promotion.yaml`. After `framework:update` to release `cdaafb3c`, a fresh `technical-seo-audit` run on the same site finished `seo-analysis`. The phase would not close: the completion hook blocked with `shared-promotion-failed: Shared deliverable root exists without a readable promotion record: <shared root> (local root: <local root>)` plus `Recheck: bun .claude/hooks/scripts/recheck-completion.ts --step seo-analysis`.

Rerunning that recheck command fails the same way while the legacy folder is there. Neither the refusal nor the recheck line names how to clear it. The agent's attempt to move the legacy folder aside was denied as a change to a protected folder. The operator moved the whole `.spec/shared/deliverables/seo/technical-seo-audit/` folder out of the repo by hand, then reran the recheck. Promotion then wrote `promotion.yaml` and the phase closed.

## Location

Completion hook shared-output promotion: `.claude/hooks/posttool/posttool-core.ts:258-274` calling `promoteSharedDeliverableForHandoff` in `.claude/hooks/infrastructure/shared-promotion.ts:398-409`. Blueprint `seo/technical-seo-audit`, phase `seo-analysis`. Consumer on release `cdaafb3c`, Linux.

## Reproduction

1. Have a consumer whose `.spec/shared/deliverables/<domain>/<blueprint>/<target>/` was written by a framework version before promotion records (no `promotion.yaml`).
2. Update the framework with `framework:update`.
3. Re-run the same blueprint for the same target through the phase that promotes to `.spec/shared/`.
4. The phase stays blocked on `shared-promotion-failed`, and the printed recheck command keeps failing.

Seen once. Should happen on every such consumer's first re-run.

## Expected behavior

Either `framework:update` or the promotion step handles an unrecorded legacy shared pack, for example by adopting it or moving it to a dated sibling, or the refusal names the exact supported recovery step.

## Urgency

Blocks the phase, and so the blueprint, until the operator manually moves a framework-managed `.spec/shared/` folder. In auto mode the agent cannot do that move itself. Workaround: the operator moves the legacy shared folder out of the repo (keeping a versioned copy for comparison) and reruns `recheck-completion.ts --step <phase>`.

## Suspected cause

`promoteSharedDeliverableForHandoff` treats any existing shared root with `readPromotionRecord(...) === null` as a hard error (`shared-promotion.ts:398-409`), with the same handling for a missing, unparsable or foreign record. Packs written before records existed always land in that branch. The contributing condition is that `framework:update` adds no migration that creates or versions records for existing shared packs, and the caller (`posttool-core.ts:258-274`) only prints the generic recheck command, which cannot succeed in this state.
Whose view: both (reporter observation, agent code read).
Files read: `.claude/hooks/infrastructure/shared-promotion.ts` (lines ~270-410), `.claude/hooks/posttool/posttool-core.ts` (lines 250-280), in the consumer's installed framework copy at release `cdaafb3c`. That is a vendored copy, not the destination source.
Not inspected: the `framework:update` snapshot updater source for any shared-pack migration. A migration there that runs under different conditions would disprove the contributing condition.
Related reports: Tamdoma/tamdoma-framework#541 (closed; stale promoted copy on re-run where a record exists, which is a different case). Tamdoma/tamdoma-framework#677 (open; same pattern of `framework:update` not migrating pre-existing consumer state, different artifact). Searched Tamdoma/tamdoma-framework, all states: own reports since 2026-11-15 (limit 40) and "shared promotion record" (limit 10).

## Source: operator door session 2026-11-17

Message 1 (/chart-issues arguments, 2026-11-17 door t1xr):

There are 44 issues that I just pulled. Look into them, consolidate them into their own categories, and then chart them out. Use the following consultants: Slot B should be Pi with GPT 6.2 Astra from OpenAI on high effort. Slot C should be agy with Gemini 4 Carbon on high. Slot D should be Claude Fable 5.2 medium effort and slot E should be Pi with default model (Muse Wonder Full 1.0 high). Full autopilot mode.Even the signposts.

Message 2 (2026-11-17, mid-turn):

When you're done with each chart, nudge the w-framework tab agent so it can start akrogon next.

Message 3 (2026-11-17, mid-turn):

"Standing grant until morning: when a leaf's review asks for more paid recordings, raise its bound up to double the current one, once per leaf.

Message 4 (2026-11-17, after interrupting the signposts wait):

Make the consultants and yourself check if there are systemic issues and if something needs to be simplified Or cut down so that the system could work better. Think about it as a system stinker. Look at all the reinforcing and balancing loops and all of the stock and flow analysis to find the actual problems so the essence gets fixed and these don't pose future problems.

## Agent findings

A's map and the merge of five maps at head `def6a2465a` (slots/map-merged.md), rebuttals (slots/rebuttal-*.md) and the final-shape check (slots/recovery-shape-final-check-*.md); decisions in forks/recovery-shape.md.

- All seven seeds reproduce at head. #675's inventory half was already addressed by `04f69df1e5` (`--url-list`, `--prior-map`); the whole-file write and the verifier's whole-file ownership remain.
- The intake's "fresh install" grouping holds for #675 #676 #677 #684; #661 #678 #680 are walk-exit and write-authority defects with the same effect (work leaves the walk).
- #677's page-map half is off route (CHART.md); #677 stays open as a partial match.

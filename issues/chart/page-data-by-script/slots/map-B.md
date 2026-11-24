# Opening map, slot B

Basis: release-lag `git log` run by me per cited path. Code facts on main come from three Haiku read passes with path and symbol, and I spot-checked the extractor wiring, the `_approved` readers and the Buffalo diff. Seed numbers and costs are the reports' own claims. S = `.claude/skills`, H = `.claude/hooks`, W = `.claude/workflow`. Codes: P problem, K chart, F fork, Q practitioner question, T pitfall, R removal, N need.

## 0. Baseline correction

- B1. `33ddfafc5` is not an ancestor of main. Its tree is main `1533d719d7` (2026-11-18) without `issues/`. The lag test must use `1533d719d7..HEAD` (971 commits). The brief's `33ddfafc5..HEAD` lists unrelated history.
- B2. Buffalo's `.claude` is not the release. It is the release plus 13 local commits (analytics apply scripts `3f9295dea..12d61837f`, the route-verdicts reuse library, a waiver sentence in `S/design-create-compositions/kit/contracts.md` "Required means shown" that main does not have) plus 22 uncommitted files (+289/-140). So lag runs both ways, and a seed's line cites can match neither the release nor main.
- B3. The uncommitted diff touches files no seed names: `S/_shared/scripts/family-membership.ts` (family keyed by template file stem), `S/_shared/scripts/image-slot-assignment.ts`, `S/dev-build-astro/scripts/site-media-publisher.ts` (+57), `site-media-map.md`, `compute-content-batch-assignments.md`. Porting "the walk's diff" (signpost 6a) needs a per-file diff against main first.

## 1. Release lag per seed

- #795 unchanged. Apply arm is still agent-run curl in `S/_shared/subroutines/connectors/gtm-api.md` and `ga4-admin-api.md`. `kit/gtm-templates/ga4-config-tag.json` is still `gaawc`. Main changed the skill on 2026-11-21 (`61d609e090`, `593e3dd820`) for other reasons, so the port will conflict.
- #796 unchanged. `checkpointDecision` in `H/userprompt/userprompt-controls.ts` still matches `A|APPROVE`.
- #797 partly changed (`317f65d13f`). `resolveStem` in `S/_shared/libraries/wireframe/wireframe.ts` now reads a stamped `borrows` route. A geo page still has no template of its own.
- #804 unchanged for the gap. No gate compares a rendered template section with its binding. The seed is wrong that parity is the only browser check: `first-paint` opens every route and `lighthouse-floor` opens one route per family (`verify-lighthouse-floor.js`).
- #805 unchanged. No rule for 0 or 1 items anywhere under S.
- #806, #821 unchanged. `S/dev-build-astro/kit/contracts.md` still requires typed props and `blocks[]`. `toBlock` in `kit/section-content.ts` drops a block with no string `content`.
- #807 unchanged for the gap. `generate-status-pages.mjs` changed (`de7c528b51`, `049b40c24b`) but still seeds from `STATUS_COPY` and never rewrites an existing file.
- #808 partly changed (`b9bafdbc2f`). `check-review-edit.ts` stores a pre-review sha256 per page, but `comparePage` does not use it and the scan stays inside the pages folder.
- #809 unchanged. None of the local parity fixes are on main (`verify-variant-parity.ts`).
- #810, #825 unchanged. `write-policy.ts` exits 0 with no font or embed path, and `resolveOutput` resolves against `--project`. `setup.md` and `build-verify.md` still disagree on `--embed`.
- #811 unchanged. `tailwind-integration.md` puts role classes in `@layer utilities`. `@utility` appears nowhere under `.claude`.
- #812 unchanged. `run-verification-gates.ts` prints "gates recorded" when `unrecordedGates` is empty. No gate binds route `apply-change`.
- #813 unchanged. `pageImports` regex in `composition-page-map-resolver.js` still fails on `import X, { type Y }`.
- #814 unchanged for the gap. `LEAK_PATTERNS` in `markdown-leak-walker/index.js` has no blockquote pattern.
- #815 unchanged. `stripInlineMarkdown` in `data-extractor.ts` strips no HTML tags. `af9884592e` added other rules. A word-stream fallback (`coverage-core.ts`) probably does not help (low confidence, not run).
- #816 unchanged. `resolveHandoffPhaseDetailed` in `H/infrastructure/handoff-route.ts` refuses any mode but `blueprint`.
- #817, #819, #823 unchanged. "Selected-page rewrite" in `W/orchestrator/parallel.md` is five separate orchestrator steps. `479887b09b` only widens which units agents re-extract after a composition edit.
- #818 unchanged. One content authority per section (`S/design-create-compositions/kit/contracts.md`). A `propsSource` exception already exists for `comp-section-service-area-grid` only.
- #820 unchanged. No fill step and no guard for `<...>` tokens (`H/validation/validate-handoff-schema.ts` covers `tbd`, `todo`, `[...]`).
- #822 unchanged. `effortLevelOf` in `H/posttool/posttool-taskstop-skill.ts` still feeds `hookEffortLevel`.
- #824 unchanged. `verify-content-specimen.js` requires `id="comp-rich-text"`, and `S/design-create-components/` never writes that id.
- #826 unchanged. No phase runs `extract-template-family.ts`. Family pages are batch units (`compute-content-batch-assignments.md`, `page_class` family).
- #827 unchanged, and the cause is main's own code. `sharedOutputsHash` in `S/_shared/libraries/route-verdicts/index.cjs` hashes every non-HTML dist file into every route key. This is the landed `capture-review-reuse` leaf (#793, `594a0c43cb`).
- #828 unchanged. `finished-site-review.md` writes one finding per defect per route. `sanctions.yaml` exists but only downgrades.
- #829 unchanged. "Repair Lane" exits by cause were added (`286d503c22`) but hold no round count and cannot be reached from a `mode: direct` handoff.
- #830 fixed (`053cbb7f3a`, `renderHeldPrint` in `H/infrastructure/step-commit.ts`). The grouped print is added at three points, not on every prompt. Moot after a replay check.
- #831 fixed (`bfa99cc5bd`). `gateInputs` in `H/infrastructure/verification-gates.ts` drops directory arguments. Moot after a replay check. File-typed arguments under the project folder are still hashed (low confidence).
- #832 unchanged. Extraction reads the writer page `#` line. `verify-h1-meta-content.js` checks count only. The seed misses that `S/test-verify/subroutines/verify/meta-content-coverage.md` already fails `META_PLAN_MISMATCH` on H1, late.
- #833 unchanged. `decideRecordLaneWrite` in `H/validation/business-write-gate.ts` is create-only.
- #834 unchanged. `unitStatus` reads only `unit-outcomes.json`, written only by `evaluateAttempt` from `H/posttool/skill-completion.ts`.

## 2. Systemic problems

- P1. Agents retype what a script can derive, and the output is then stored and guarded. #826, #806, #821, #823, #817, #834, #832, #807. Evidence: `extract-template-family.ts` has no caller, `approved-page-data.js` keeps a `_approved` mirror, `parallel.md` chains five manual steps.
- P2. The route is the unit of cost where the template family should be. #826, #827, #828, #804, #797, #805. Evidence: per-route findings in `finished-site-review.md`, per-route reuse keys that one CSS change voids, 123 of 134 pages are family members.
- P3. A fact has several homes and an operator decision changes only one. #819, #832, #833, #808, #807, #828. Evidence: H1 in meta-mapping, spec `inputs.seo.h1` and writer `#` line (`S/write-content/kit/contracts.md`). Unit specs come from an agent subroutine (`extract-unit-specs.md`), with no script that rebuilds them all.
- P4. Producer and consumer rules live in two files and disagree, so a gate passes on nothing or fails valid work. #821, #824, #810, #825, #811, #813, #814, #815, #809, #812. Evidence: specimen id never produced, two CSP docs, a v3 pattern in a v4 guide.
- P5. Checks outside the registry are tolerated as red. `post-build-gate.md` runs parity, specimen, metadata-boundary and csp-freshness as subroutine checks that `verification-gates.json` does not hold. #824, #809, #804.
- P6. The mini-blueprint is a second execution path written in prose. #816, #820, #829, #810, #796. Evidence: `mini-blueprint-plan.md` parses a YAML block by prose steps, has no `repairs_with`, and only the design walk sets `mode: blueprint` (`S/admin-design-mini-blueprint/SKILL.md`).
- P7. Hooks record evidence they cannot know and block on it. #822, #796. Evidence: the caller's effort recorded as the fork's, a regex on the whole prompt.
- P8. Landed fixes repeat the fault they fixed because their proof was fixtures. #827 after #793, #815 after #771. The test `route-verdicts.test.ts` even asserts "a shared asset ... reruns every route".

## 3. Proposed charts

| Chart | Outcome | Owns | Moot once it lands | Needs first |
|---|---|---|---|---|
| K1 page-data-by-script | Template page data is derived from writer pages by script in the build, in one shape that components read | #826, #806, #821, #823, #817 | #834 for family units, half of #832 | none |
| K2 review-by-template | The browser review judges one page per family plus custom pages, findings by cause, no re-raise of answered decisions, no re-judging of unchanged renders | #804, #827, #828, #829, #815 | #816 if K6 lands | K1 |
| K3 thin-and-geo-templates | Geo pages have their own template, and a collection with 0 or 1 items has a declared thin state | #797, #805, #818 | none | K1 shape |
| K4 one-home-per-fact | An operator decision changes one record and every later copy follows by script | #819, #832, #833, #808, #807 | none | K1 for H1 and status pages |
| K5 truthful-gates | Every reported gate is deleted with its layer or reports the truth | #812, #813, #814, #824, #809, #810, #825, #811 | #831 (fixed) | K1 decides which extraction gates survive |
| K6 mini-blueprint-path | A mini-blueprint phase runs through the blueprint machinery | #816, #820, #829 stop rule, #810 font path | none | none |
| K7 hook-guards | Hooks keep hard safety and spend guards only | #796, #822 | #830 (fixed) | none |
| K8 analytics-port | The analytics apply runs as scripts with live readback | #795 | none | N1 |

Overlaps with open charts:
- browser-gate-cost: #827 is rework of its landed `capture-review-reuse` leaf, and its paid `site-review-rerecord` leaf should wait for K2 so one re-record covers both.
- place-pages, local-page-plan, writer-follows-spec: all three touch geo pages (own sources, plan type and template, "each town page as its own page"). K3's geo template must reuse their page type and `borrows` stamp (`S/arch-create-ia/scripts/stamp-page-plan.ts`).
- wireframe-brief-control: "operator overrides reach every page brief" is the same class as #819 and #833. K4 should use its override path, not a second one.
- independent-fixes: no overlap.

## 4. Forks, questions and pitfalls per chart

### K1 page-data-by-script

- F1.1 Which shape? The script already writes both typed fields (`applyRoleProjection`) and `entry.blocks`, so it carries the #806 double storage too. (a) Typed fields only, per component Props. (b) Blocks only, with roles read by `section-content.ts`. (c) Both, with a no-repeat rule. (c) keeps the fault.
- F1.2 Where does it run? (a) Inside the build, with no stored data file for family pages. (b) As a script step that writes `src/data` on every build. Both delete `_approved`.
- F1.3 Custom and secondary pages (11 of 134): (a) stay on agent extraction, (b) move to the script with a per-page composition. (a) keeps `dev-extract-batch`, its kit and `check-extracted-entries.js` alive for 8 percent of pages.
- F1.4 A writer page that does not fit its binding: (a) the script fails at build with file and line, (b) the same parse also runs at the end of the writer step. (b) needs the parser shared with `write-content`.
- Q1.1 Does the main script, run on Buffalo's saved writer pages, give a dist that matches the reviewed site? Which fields differ (hero `ctaText`, `formTitle`, `route`, `slug`, `pageType`)?
- Q1.2 What reads `route`, `slug`, `pageType` in page data today, and can the page map supply them?
- T1.1 `_approved` has readers outside the Astro build: `S/dev-build-emdash/scripts/build-seed.ts`, `lib/route-families.ts`, `fill-local.ts`, and `render-paragraph-coverage/scripts/lib/route-pairing.ts`. Deleting the mirror breaks EmDash conversion unless they are repointed.
- T1.2 `finished-site-review.md` routes findings to producer `dev-extract-batch` and stages extraction repairs. With no agent producer, those findings need a new owner or they stall.
- T1.3 `content-extraction.md` already says family pages are "scripted via extract-template-family.ts". Prose that claims a path nobody runs will mislead the leaf. Read callers, not prose.
- T1.4 Option F1.2 (a) removes a file that operators and apply-change runs edit by hand today (#807 was fixed that way). Hand edits then have nowhere to live, which is the intent, but it invites edits to the script output if (b) is picked.

### K2 review-by-template

- F2.1 Reuse key for #827: (a) key the judgment on the rendered capture per route and width (`png_sha256` already exists in `site-capture.ts`), so every route is captured but only changed renders are judged. (b) Per-route CSS dependency tracking. (c) Leave it. (a) could reuse a wrong verdict if captures are not stable, and several earlier charts fixed capture settle order.
- F2.2 Which family member is reviewed: (a) the member with the fewest items and the one with the most, (b) the first route as `lighthouse-floor` does. Thin members are where #805 and #797 showed.
- F2.3 Where an answered decision lives (#828): (a) extend `sanctions.yaml` to key on judgment class and family, (b) the decision edits the rule the reviewer reads, and `_component-notes.md` joins the review inputs. (a) can hide a real regression under an old sanction.
- F2.4 Stop rule (#829): (a) an exit in "Repair Lane" when a round leaves only operator findings and nits, (b) a fixed round cap, (c) a spend guard in a hook (signpost 4a allows spend guards).
- F2.5 Where the #804 template look sits: (a) a script check in build-verify that compares rendered sections with the binding for one member per family, with the agent look kept at verify-render, (b) an agent look right after the first member of each family is assembled.
- Q2.1 How many of the 347 first-round findings would a script section-versus-binding check have caught?
- Q2.2 Is #815 still open once K1 removes inline HTML from data, or does custom page data keep it?
- T2.1 Sampling by family misses defects that live in one member's data. That risk drops only after K1, which is why K1 comes first.
- T2.2 Changing review inputs or finding shape is a model-facing change and needs the paid re-record (N2). Fold it into browser-gate-cost's `site-review-rerecord` so it is paid once.

### K3 thin-and-geo-templates

- F3.1 Geo template source: (a) a fixed framework geo template with no search read, (b) an own stem per geo type from its own read. (b) costs a Google read per type. (a) may not fit every trade.
- F3.2 Thin state: (a) each collection component declares its minimum and its thin rendering, (b) the composition drops a section under N items (`conditional` already exists in `check-extracted-entries.js`), (c) split the template per stem, which the walk tried and reverted (10 to 49).
- F3.3 #818: (a) widen the existing `propsSource` idea to any section (heading from copy, items from a projection), (b) keep one authority.
- T3.1 The Buffalo thin rule has no length rule (#805 body), so porting it as is repeats the crammed note card. N3 holds this leaf.
- T3.2 A new page type or stem changes the stamped page plan that three open charts also change. Land order matters.

### K4 one-home-per-fact

- F4.1 H1 home: (a) spec `inputs.seo.h1` is the home and the K1 script writes the hero heading from it, so the writer `#` line is not read, (b) the writer page is the home and the SEO plan edits it.
- F4.2 Changing a record (#833): (a) an amend route in `admin-add-business-records` plus a script that rebuilds the fact fields of every unit spec, (b) a separate overrides record merged at read time. (b) is a second home.
- F4.3 #808: (a) the review lane cannot write outside its pages folder at all, (b) the checker scans more folders. (a) removes the case.
- F4.4 #807: (a) status pages go through K1's script and `STATUS_COPY` is deleted, (b) the generator refreshes from the writer file.
- Q4.1 Which unit spec fields are facts copied from records, and which are agent judgment that a script cannot rebuild?
- T4.1 An amend route weakens the create-only write gate that two earlier charts built (business-write-grant, business-write-orchestrator). It needs an operator-approved trigger, or agents will rewrite client facts.

### K5 truthful-gates

- F5.1 Subroutine checks outside the registry: (a) each one moves into `verification-gates.json` or is deleted, (b) leave them.
- F5.2 #824: (a) delete `verify-content-specimen.js`, (b) the producer writes the id, (c) the checker matches the marker the producer writes.
- F5.3 #812: (a) the runner names the route and says no gate binds it, with a non-zero exit, (b) bind the build gates to `apply-change`.
- F5.4 #810, #825: (a) the compiler finds fonts and embed notes in the project itself, so no caller can drop them (Buffalo's diff has `findEmbedNotes`, main does not), (b) keep caller flags and fail when they are absent.
- F5.5 #809: port the walk's parity diff (locked, N3) and decide item 8, the stale `_variant-code/`: (a) parity reads the live composition, (b) the stale folder is regenerated.
- T5.1 Repairing a gate on agent extraction output before K1 lands is wasted work. Order K5 after K1's decision on F1.3.
- T5.2 #811 is prose guidance. Under signpost 3a the fix is a fixture build that proves heading color and size, or the next Tailwind change repeats it.

### K6 mini-blueprint-path

- F6.1 (a) The plan becomes a transient blueprint file that the normal machinery runs (`mode: blueprint`, `repairs_with`, gates), as the design walk already claims. (b) `resolveHandoffPhaseDetailed` accepts `direct`.
- F6.2 Placeholders: (a) the planner resolves unit ids by script at plan time, (b) `validate-handoff-schema.ts` rejects `<...>` tokens.
- Q6.1 Does a transient blueprint need a hook-state entry, and does `in-flight-plan-upgrade` already cover it?
- T6.1 `mini-blueprint-plan.md` states it "adds no state-machine mode". Option (a) must keep that, or it grows the state machine.

### K7 hook-guards

- F7.1 #796 (ceremony removal is locked): (a) the hook stops matching words and the orchestrator calls an approve command that names the gate, valid only when a user prompt arrived after the gate opened, (b) the hook keeps a looser match. (b) keeps the reported fault.
- F7.2 #822: (a) delete the TaskStop `hookEffortLevel` evidence, since the transcript already proves effort (`classifyEvidence` in `effort-guard.ts`), (b) fix its source.
- T7.1 With (a) in F7.1 an agent can approve its own checkpoint unless the user-prompt condition is enforced in code. About 12 test files send `A` or `APPROVE`.

### K8 analytics-port

- F8.1 (a) Port the whole skill folder state from Buffalo, including its deletions (`execute-api-sequence.md`, `resolve-target.md`, `workspace-resolver.md`, both tag templates), (b) copy only the three scripts and the test.
- Q8.1 The `dest_ga` choice was made by the lead agent (#795 body). The lock says move off `gaawc`. Does the operator confirm `dest_ga` as the replacement?
- T8.1 #795 reports `test:analytics-selftest-aggregation` failing and a readback that matched while the lead event could not fire. "Done when" needs a readback that proves the event, not only the version.

## 5. Removals

- R1. Agent extraction of family pages: `page_class` family units in `compute-content-batch-assignments.md`. Evidence: the script exists and wrote a 6-page family in seconds (#826). Blocked only by the shape (F1.1).
- R2. `_approved` mirror, `approved-page-data.js` and `verify-approved-page-data-fixtures.ts`. Repoint the readers in T1.1 first.
- R3. Steps 3 to 5 of "Selected-page rewrite" in `parallel.md` (extraction rewrite, finalize, approved save). They exist only to refresh agent data.
- R4. One of typed props or `blocks[]` in `S/dev-build-astro/kit/contracts.md`.
- R5. `verify-content-specimen.js`. It has failed every build and nothing depends on a pass. Other mentions: `fidelity-gate.md`, `whole-skill-default.md`, `W/scripts/run-internal-gate-function-proof.ts`.
- R6. `checkpointDecision`, the A/B/C/D menu in `W/orchestrator/interaction-checkpoints.md`, and the menu text in `H/infrastructure/enforcement/rules/checkpoint-gate.ts` and `parallel.md`. Locked by #796.
- R7. `STATUS_COPY` in `generate-status-pages.mjs` (with F4.4 a).
- R8. `hookEffortLevel` on the TaskStop path (with F7.2 a).
- R9. The markdown API arm: `connectors/gtm-api.md`, `connectors/ga4-admin-api.md`, `execute-api-sequence.md`, `api/resolve-target.md`, `api/workspace-resolver.md`, `ga4-config-tag.json`. Buffalo's copy already runs without the last four. `connectors/setup/google-oauth.md` and `mapping/goal-to-gtm.md` reference the connectors and must be checked. The Search Console connector stays (locked out of scope).
- R10. Two of the three H1 copies (with F4.1 a).
- R11. Seeds #830 and #831 from the work list, after one replay each.

## 6. Operator-only needs not in the signposts

- N4. Confirm `dest_ga` as the tag type that replaces `gaawc` (Q8.1).
- N5. A read-only Buffalo replay permission: leaves will run scripts against Buffalo's saved writer pages and dist in a copy. Confirm a copy outside the repo is acceptable, since the repo itself is never changed.
- N6. For K4's amend route: who may trigger a change to an existing business record, and by which words. This is a client-fact write and needs an operator rule.
- N7. For K2's stop rule: the round or spend limit value. Only the operator knows the acceptable spend per walk.
- N8. N3 should name the uncommitted files outside the five seeds (B3), or state that they are not part of the verification.

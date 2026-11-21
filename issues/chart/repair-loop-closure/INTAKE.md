# Intake: repair-loop-closure

## Scope

Chart 3 of 14 in the 2026-11-20 full-autopilot session (signposts Taken 1 in forks/signposts.md, original in issues/chart/verify-red-tests). Seeds #772, #777, #778, #779, #792: closure of the `development-render-verify` repair loop (residue for proven checker false positives, page-unit derivation, repair batches, phase-guard refusals, superseding failed repair records). #777, #778, #779 and #792 carry operator decision sections that count (seed-decision forks in forks/).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#772
- GitHub: Tamdoma/tamdoma-framework#777
- GitHub: Tamdoma/tamdoma-framework#778
- GitHub: Tamdoma/tamdoma-framework#779
- GitHub: Tamdoma/tamdoma-framework#792
- Operator: door message 2026-11-20 (A's terminal t1xr, /chart-issues args)

## Source: Tamdoma/tamdoma-framework#772

# A repairs_with gate (development-render-verify) has no residue-acceptance path, so a proven checker false positive blocks the blueprint

Source: Tamdoma/tamdoma-framework#772
URL: https://github.com/Tamdoma/tamdoma-framework/issues/772

Origin repo: Tamdoma/korvat

Unverified intake.

## Observation

`development-render-verify` cannot close while its `repairs.json` lists any repair unit. `advance-phase.ts` `checkGateRule` returns `gate <phase> did not accept: <path> lists N repair unit(s)` whenever `envelope.repairs.length > 0`. The acceptance check in that function (`recordExcusedByAcceptance`) applies only to records with `failure_evidence`, not to the repairs list. Phases 38 and 40 of the same blueprint closed after `record-residue-acceptance.ts` accepted proven verifier mismatches; this gate offers no equivalent.

## Location

`.claude/workflow/scripts/advance-phase.ts`, `checkGateRule` (about lines 676-766). Blueprint `ecommerce-website`, phase `development-render-verify` (`repairs_with: dev-assemble-batch`). Linux.

## Reproduction

Run the render-verify gate on a site where the checker reports false positives (see #771: 189 repair units, none a real defect). `bun .claude/workflow/scripts/advance-phase.ts --from development-render-verify --gate-handoff <path>` refuses. `record-residue-acceptance.ts` has nothing to bind for the repairs list. Every run.

## Expected behavior

Either the operator can accept named repair units as verifier mismatches the way other gates allow, or the docs state that a repairs gate is never acceptable and name the supported way out when the checker is wrong.

## Urgency

Blocks seo-validation and deployment for the whole site until the checker is patched. Workaround: patch the checker locally (#771) and rerun the gate.

## Suspected cause

The gate rule treats a non-empty repairs list as final and has no acceptance input. This may be intended design; if so the gap is the missing documented exit for checker defects.
Whose view: agent.
Files read: `advance-phase.ts` `checkGateRule` in the installed framework copy of the origin repo, not the framework source.
Not inspected or would disprove: an acceptance path elsewhere (for example in the repair lane) that clears repair units.
Related reports: Tamdoma/tamdoma-framework#771 (the checker defects that exposed this), #680, #492, #493 (closed, different mechanisms: acceptance not closing a non-parallel phase, acceptance bound to dist build, repair rerun needing all batches). Searched Tamdoma/tamdoma-framework, all states, queries "repairs_with acceptance", "gate-handoff residue", limit 10.

## Source: Tamdoma/tamdoma-framework#777

# Render-route page-unit derivation guesses slugs, so every template-generated page is UNMAPPABLE_FINDING and render-verify writes no repairs

Source: Tamdoma/tamdoma-framework#777
URL: https://github.com/Tamdoma/tamdoma-framework/issues/777

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-20)

The consulted fix below is the solution (AGY Neon and Claude Fable 5.2 high consulted, both agreed).

- D1. The page-unit derivation in `.claude/skills/test-verify/subroutines/verify/render-coverage.md` reads the page map instead of guessing slugs. It looks the finding's route up in the project's `.page-map.json`, compared without a trailing slash or `.html`. The entry's one `src/pages/` source equals the page-assembly manifest unit's `path`, and that unit owns the page. So every page a template renders resolves to the template unit.
- D2. The page map's `unit_id` is not matched, because it names the template member, not the batch unit. Several flagged routes of one unit become one repair entry whose `items` name each route.
- D3. The five subroutines that point at this rule drop their "slug from ..." wording: `image-coverage.md`, `nav-render-coverage.md`, `meta-content-coverage.md`, `text-contrast-measurement.md` and `finished-site-review.md`. Finalize status pages (`/404`, `/thank-you`, `/form-error`) keep having no batch unit.

Verification:
- On Buffalo Exterminators, all 131 page-map routes outside the status pages resolve to exactly one of the 18 manifest units through their `src/pages/` source.
- The render-verify rerun (test-verify handoff df9adb23) emitted `repairs.json` with 12 batch units (11 from render coverage, 1 write-batch) instead of stopping on `UNMAPPABLE_FINDING`.
- `hooks:verify` exit 0 (5499 pass, 0 fail).

Not in scope: a script that performs the derivation (it stays agent-applied prose), and repair of a miss caused by one template member's data, which goes to a unit that edits the template, not the data.

Done when: a render-route finding on a template-generated page maps to its template's batch unit, and emit never reports a template page as unmappable.

## Observation

On Buffalo Exterminators (2026-11-20), the render-verify run with test-verify handoff 2bb22879 failed render coverage on 130 routes, and emit wrote no repairs file. It stopped on `UNMAPPABLE_FINDING:development-render-verify:unmappable:RENDER_PARAGRAPH_MISSING:/locations/buffalo-ny/alden:4`. 123 of the findings were on template-generated pages such as `/bed-bugs/alden-ny`.

## Location

`.claude/skills/test-verify/subroutines/verify/render-coverage.md:63` (page-unit derivation), shared by the image, nav, meta, text-contrast and finished-site-review subroutines. Phase development-render-verify, local-business-website blueprint.

## Reproduction

Build a site with template families. Each family is one manifest unit named `*-template` with a path like `src/pages/[...service_location2].astro`. Make any render-route check fail on a template page, then run emit. Every run.

## Expected behavior

Each flagged page maps to the batch unit that renders it.

## Urgency

Blocks development-render-verify on any site with template pages: no repairs file means no repair batch can run. Workaround: none.

## Suspected cause

Supported hypothesis (agent and both consultants). The rule derived a slug from the route (segments joined with hyphens) or from the data-file stem, then matched it on the manifest unit's `unit_id` or path stem. Template units are named after the family and their paths are catch-all routes, so no member slug can match. The page map already records each route's `src/pages/` source, which is the unit path.

Files read: `render-coverage.md`, the five referencing subroutines, `.claude/skills/_shared/scripts/gate-repairs.ts` (`mapFindings`, `UnmappableFinding`), `website/.page-map.json`, `website/manifest.yaml`.

Related reports: Tamdoma/tamdoma-framework#649 (open, different: page-assembly prep cannot batch template families), #774 (open, render coverage claim resolution, fixed in the same run). Searched Tamdoma/tamdoma-framework, all states, "UNMAPPABLE_FINDING template" and "page-unit derivation" limit 6, and author @me since 2026-11-18 limit 30.

## Source: Tamdoma/tamdoma-framework#778

# Render-verify repair batches work around shared-file causes with per-route page branches, so the defect stays on every other page

Source: Tamdoma/tamdoma-framework#778
URL: https://github.com/Tamdoma/tamdoma-framework/issues/778

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-20)

The consulted fix below is the solution (AGY Neon and Claude Fable 5.2 high consulted, both agreed).

- D1. A `failing_checks` repair never works around a cause outside its page file. `.claude/skills/dev-build-astro/subroutines/targeted/failing-checks.md` now says: when a flagged check's cause sits in a shared component, util or layout under `src/`, in approved data, or in the checker, change nothing for that check and report the unit `failed`, naming the file, the line and the missing behavior. A route- or unit-specific branch, prop override or layout swap is not a repair.
- D2. The parent repairs that file once through the existing direct lane: `dev-build-astro` route `apply-change`, kind `component` (`REPAIR_OWNERS` in `.claude/skills/_shared/scripts/gate-repairs.ts`). Direct-mode apply-change already dispatches inside a gate phase. Then rebuild and rerun the gate. No new guard admission or `repairs_with` list is needed.
- D3. Revert the workarounds a repair round already made, in the same apply-change that fixes the shared file.

Verification: one `dev-build-astro` apply-change (handoff 0da32ab4) fixed `remainingBlocks`/`blockMarkdown` (a block keeps a heading not yet shown, and prints only what is not shown) and `joinLead` (no separator before a body starting with punctuation), and restored the six page files (three equal commit 5cbadc068, three equal HEAD). The next render-verify (handoff 9733ff29, 134 routes) matched 13981 paragraphs with 0 missing, and emit wrote 0 batch units. `hooks:verify` exit 0 (5499 pass, 0 fail). Not yet exercised: a repair round under the new D1 rule.

Not in scope: moving the site's typed-or-blocks picker (`section-content.ts` lines past the 93-line kit copy) into the kit with fixtures. Fable flagged it as the larger fix, since every project now writes its own.

Done when: a render-verify repair round whose cause is a shared file ends with the unit failed and the cause named, never a per-route branch in a page file.

## Observation

On Buffalo Exterminators (2026-11-20), render-verify run 7c935e59 emitted 11 `failing_checks` units. The three dev-assemble-batch repair batches (rv-asm-r1-b1, b2, b3) found that most misses came from `website/src/utils/section-content.ts`. `remainingBlocks` drops a block whose body already shows, taking its heading with it, and `joinLead` puts ": " before a body. The batches could not edit that file. b2 and b3 instead added `unit_id`-specific branches and prop overrides to `[...service_location].astro`, `[...service_location2].astro`, `[...service_location5].astro` and `[...service_location6].astro`. b2 swapped the designed link tiles for a table on 11 routes, a visible design change. b2 still returned `done` (log `2026-11-20-rv-asm-r1-b2.md`). The other pages using the same sections kept the defect.

## Location

`.claude/skills/dev-build-astro/subroutines/targeted/failing-checks.md` (repair kind `failing_checks`), `.claude/skills/dev-assemble-batch/SKILL.md`, phase development-render-verify, local-business-website blueprint.

## Reproduction

Make a render-verify miss whose cause is a shared site util, then run the repair lane. Seen in 2 of 3 batches on this run.

## Expected behavior

The shared cause is reported and fixed once, for every page.

## Urgency

Per-route workarounds hide the defect on flagged routes only, add template branches that later repairs must keep, and can change the approved design without a review. Workaround: revert by hand and dispatch apply-change.

## Suspected cause

Supported hypothesis (agent and both consultants). `failing-checks.md` says "fix only the checks named" and "change nothing else", but has no rule for a cause outside `path`. A worker that must make the check pass and may edit only the page file adds a route branch. The direct apply-change lane that can edit shared files is documented only for the foundation component check (`.claude/workflow/orchestrator/parallel.md`, direct-dispatch paragraph).

Files read: `failing-checks.md`, `dev-assemble-batch/SKILL.md`, `gate-repairs.ts` (`ROUTE_KINDS`, `REPAIR_OWNERS`), `.claude/hooks/infrastructure/phase-actor.ts` (`phaseAdmitsSkill`), the three batch logs, commit 919e3b06b.

Related reports: Tamdoma/tamdoma-framework#750 (open, related pattern at a different gate: extraction finalize blames the batch for composition and component defects). Searched Tamdoma/tamdoma-framework, all states, "failing_checks workaround" and "repair worker shared file" limit 5, and author @me since 2026-11-18 limit 40: none cover it.

## Source: Tamdoma/tamdoma-framework#779

# Render-verify emits write-batch repairs that the phase guard refuses (skill-not-allowed-in-phase), so the gate cannot close

Source: Tamdoma/tamdoma-framework#779
URL: https://github.com/Tamdoma/tamdoma-framework/issues/779

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-20)

The consulted fix below is the solution (AGY Neon and Claude Fable 5.2 high consulted, both agreed).

- D1. Keep the phase guard strict. `phaseAdmitsSkill` (`.claude/hooks/infrastructure/phase-actor.ts`) admits only the phase skill and its `repairs_with`. Admitting producers named in `repairs.json` is rejected: a `write-batch` or `design-compose-batch` repair writes `.spec` deliverables, and the built page reads them only through extraction, approval and assembly, so the gate would fail the same way forever and skip the content gates.
- D2. In `.claude/skills/test-verify/subroutines/verify/finished-site-review.md`, a `design-compose-batch` or `write-batch` finding resolves its unit as before, then gets `producer: operator`. Its evidence names the original producer, the resolved `unit_id` and `path`, and the phase that admits that producer. It reaches the operator as an `OPERATOR_DISPOSITION` line, the same path finalize-owned status pages already use.
- D3. The operator reruns the page through the selected-page rewrite lane (`.claude/workflow/orchestrator/parallel.md`, Selected-page rewrite: write-batch, review, extraction, finalize, approved save, build) or sanctions the finding.

Verification: render-verify handoff 9733ff29 routed the `/contact` `write-batch` finding to `operator_dispositions`, and emit wrote 0 batch units, so nothing unadmitted was dispatched. The operator chose to delete the duplicate list, applied through direct-mode apply-change on the writer page (write-content, ec136c28) and on the approved page data (dev-build-astro, baa0b6ec). `hooks:verify` exit 0 (5499 pass, 0 fail).

Not in scope: an automatic scoped rewind or replay mode (both consultants: no such rule exists, and it needs per-unit invalidation across content gates, composition, extraction, approval and assembly). Also not in scope: judging copy-shape findings at content review, where `write-batch` is admitted, which Fable proposed as prevention.

Done when: render-verify never emits a `repairs[]` entry whose producer the phase cannot dispatch.

## Observation

On Buffalo Exterminators (2026-11-20), render-verify run 7c935e59 emitted `repairs.json` with 11 dev-assemble-batch units and one `write-batch` unit (`contact`, finished-site-review `shape-fit`: the copy lists the form's fields next to the real form). Following Repair Lane step 4 of `parallel.md`, the parent split the envelope per producer and wrote `rv-wb-r1-b1.json` with `batch-lane.ts repair`. The dispatch was refused: `skill-not-allowed-in-phase: phase development-render-verify in blueprint local-business-website is assigned to test-verify (repairs_with dev-assemble-batch), not write-batch`.

## Location

`finished-site-review.md` (producer table and Step 4 per-producer mapping), `parallel.md` Repair Lane step 4, `phase-actor.ts:208` `phaseAdmitsSkill`. Phase development-render-verify, local-business-website blueprint.

## Reproduction

Any finished-site-review finding with producer `write-batch` or `design-compose-batch`, then dispatch per producer. Every run.

## Expected behavior

A finding the phase cannot repair reaches the operator with the lane that can.

## Urgency

The gate cannot close while the entry sits in `repairs[]`, and no dispatch is admitted. Workaround: none inside the phase.

## Suspected cause

Supported hypothesis (agent and both consultants). The review's producer table names upstream batch producers, and `parallel.md` step 4 says to dispatch per producer, but the gate phase admits only `dev-assemble-batch`, and an upstream producer's output does not reach `website/src/data/_approved` without re-extraction.

Files read: `finished-site-review.md`, `parallel.md` (Repair Lane, Selected-page rewrite), `phase-actor.ts`, `.claude/hooks/validation/validate-handoff-schema.ts`, `.claude/skills/_shared/scripts/gate-repairs.ts` (operator dispositions), `.claude/workspaces/website/blueprints/local-business-website.md` (`repairs_with: dev-assemble-batch`).

Related reports: none found. Searched Tamdoma/tamdoma-framework, all states, "rendered_review producer write-batch" and "operator_dispositions producer" limit 5, and author @me since 2026-11-18 limit 40.

## Source: Tamdoma/tamdoma-framework#792

# A passing gate rerun cannot supersede failed repair-batch records, and recheck restamps completed_at, so every shared-file repair round blocks phase close

Source: Tamdoma/tamdoma-framework#792
URL: https://github.com/Tamdoma/tamdoma-framework/issues/792

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-20)

1. A failed repair-lane record (`isRepairRecord`: `inputs.manifest_path` parses as a repairs envelope) is superseded by a later clean run of the gate that wrote its repairs. The gate is the record whose handoff id equals the envelope's `gate_handoff_id`. The later run must have the same skill, scope and route, the same phase and blueprint, must open after the failed record's `completed_at`, must be `candidateClear`, and must have a bound `repairs.json` with `repairs: []`. It is implemented as `repairAcceptedByGateRerun` in `.claude/workflow/scripts/advance-phase.ts`, called from `recordSuperseded`. Both readers get it: the gate-rule loop and the leftover filter in `triageRefusals`, so the batch's leftovers go stale with no operator answer. The repairs.json lookup moved out of `checkGateRule` into `boundGateRepairs`, which both callers use.
2. `finalizeDispatch` (`.claude/hooks/infrastructure/hook-state-tracking.ts`) stamps `completed_at` only when the record has none, or when the outcome changes. A same-outcome recheck keeps the original stamp, because recheck never reruns the worker. Re-stamping on an outcome change stays, because `residue-triage.ts:779` needs it.
3. Kept as they are:
   - An operator acceptance still voids when its bound artifact changes (`residueDisposition`).
   - The ordering stays "gate opened after the repair closed", not "after it opened", so a gate that read files while a worker was still writing never counts.
   - Hard breaks still need unit proof.
   - A different producer's success still never supersedes.

Rejected:
- Recording shared-file units as `not_run`. That hides a real failed attempt and leaves every other cross-skill repair stuck.
- An apply-change record naming the units it repaired. That is a second ledger, and the gate is already the acceptance authority (parallel.md:197).

Consulted: AGY (Neon) and Claude Code Fable 5.2 high. Both proposed fix 1. Fable proposed the narrowed fix 2. AGY's alternative (`??=`, plus ordering by `opened_at`) was not adopted.

Verified on Buffalo Exterminators:
- `failure-path-close.test.ts` has 3 new cases: the gate rerun supersedes; a rerun that still lists repairs refuses; a rerun over a different scope refuses. The positive case fails without the fix.
- `close-attempt-records.test.ts` has 1 new case: a same-outcome recheck keeps the stamp, and an outcome change restamps.
- hooks:verify: 5503 pass, 0 fail.
- Live: render-verify was rerun once on the unchanged build (60c61783: PASS, `repairs: []`). `advance-phase.ts --from development-render-verify --gate-handoff <60c61783>` then advanced to seo-validation with no operator answer for the failed batch records.

Done when: a #778 shared-file repair round (repair batch reports failed, parent repairs via apply-change, rebuild, gate rerun passes with `repairs: []`) closes with `advance-phase.ts --gate-handoff <rerun>` and no operator answer, including after the failed record was rechecked.

## Observation

On Buffalo Exterminators (phase development-render-verify, 2026-11-20), render-verify 7c935e59 failed, and the repair lane dispatched dev-assemble-batch batches rv-asm-r1-b1, b2 and b3. As `dev-build-astro/subroutines/targeted/failing-checks.md` (#778) requires, b1 and b3 reported their units failed with `SHARED_FILE_REQUIRED` residue. The parent then:
- fixed the shared code via dev-build-astro apply-change 0da32ab4;
- rebuilt (bbf2e774);
- reran the gate (6a5afe44): PASS on 134 routes, 0 missing, `repairs: []`.

`advance-phase.ts --from development-render-verify --gate-handoff <6a5afe44>` still refused: `gate record rv-asm-r1-b3.json carries failure_evidence and is neither superseded nor accepted`.

The operator answered `good enough` for all 17 leftovers. 4 of those acceptances were voided because their bound page files changed afterwards, through the revert of b2's per-route workarounds.

Running the recheck the refusal names re-stamped b3's `completed_at` to after the passing gate opened.

## Location

- `.claude/workflow/scripts/advance-phase.ts`: `recordSuperseded`, `checkGateRule`, `triageRefusals`.
- `.claude/hooks/infrastructure/hook-state-tracking.ts`: `finalizeDispatch`.
- `.claude/hooks/infrastructure/residue-triage.ts`: `residueDisposition`.
- `.claude/workflow/orchestrator/parallel.md`: the repair lane.

## Reproduction

Every repair round where the fix lands through another skill (the #778 shared-file path): a repair batch fails, the shared file is fixed via apply-change, the build is redone, and the gate rerun passes. The phase close refuses on every such round.

## Expected behavior

The passing gate rerun accepts the obligations the failed repair batch left open, and the phase closes. Rechecking a failed record does not change when its work ended.

## Urgency

It blocks phase close on every shared-file repair round. Operator acceptance does not work around it reliably, because acceptances void when the repair changes the bound files. The only workaround found was a code change.

## Suspected cause

The cause has two parts, both supported by the inspected code (agent's view, confirmed by both consultants).

1. `recordSuperseded` only accepts a later clean run of the same skill. The units path already treats proven units as superseding (`supersededWindows`), but the gate path had no equivalent, so a repair fixed through dev-build-astro could never supersede the dev-assemble-batch record.
2. `finalizeDispatch` set `completed_at = now` on every call, so the recheck the refusal itself prescribes moved the failed record past any later clean run. This also affects the existing same-skill rule.

Files read:
- `advance-phase.ts`: lines 200-300, 540-660 and 736-800.
- `residue-triage.ts`: lines 540-620.
- `hook-state-tracking.ts`: lines 925-960.
- `recheck-completion.ts`: lines 520-560.
- `failure-path-close.test.ts`.
- `close-attempt-records.test.ts`.

Not verified:
- Whether `hook-state-tracking.ts:1650-1652` (completion after proofs) relies on a same-outcome restamp. Its tests pass.
- Whether test-verify can run a route subset under the same scope and route. If it can, the scope and route match is not enough to prove the rerun covered the failed units.

Related reports:
- Tamdoma/tamdoma-framework#778: the shared-file repair rule that creates this path.
- Tamdoma/tamdoma-framework#779: the same repair lane.

Searched Tamdoma/tamdoma-framework, all states, for "recordSuperseded completed_at" and "repair batch supersede gate", and checked the filing account's reports since 2026-11-18. No report covering this was found.

## Source: operator door message 2026-11-20 (A's terminal t1xr, /chart-issues args)

I need you to take a look at all the pulled issues.I need you to consolidate them and categorize them into their own charts. You will use the following consultants to resolve them: codex astra 6.2 high, agy neon high and claude code fable 5.2 high  You and the consultants will take a look at every issue from the systems perspective. Figure out how to resolve every problem without adding additional complexity by making everything elegant and smooth. Look at all the stock and flow analysis flows, all of the reinforcing and balancing loops in the system, and see where something is stuck. Anticipate potential breakages so nothing breaks. Full autopilot mode Even the signposts. The solutions that I marked as complete in the consumer repos should go like that, unless you find a mistake. Then you can fix it yourself in the chart. When you're done with every individual chart, nudge the w-framework to start the new "akrogon next".

## Agent findings

Seed grouping by A from the session signposts (verify-red-tests forks/signposts.md Taken 1); #772 targets `checkGateRule` in `.claude/workflow/scripts/advance-phase.ts` (signposts Findings, B G1, C G, D G1). The map records inspected evidence. Not attributed to reporters.

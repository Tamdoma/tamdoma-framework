# Map D: assembly-finalize

Slot D, 2026-11-20. Seeds #752, #754, #760, #762, #769, #775. Framework main at HEAD 011c893c24.

Evidence tiers used: **operator** (lock or door text), **practitioner** (I read the code or ran the script today), **scan** (a Haiku agent scanned, I spot-checked the lines my picks depend on). Nothing here rests on model knowledge alone. Buffalo means the consumer copy at `/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators`, read only. "Base" means Buffalo's file before its two `add issues` commits (61909e327, f772a0b07, both 2026-11-20).

Paths below are relative to `.claude/skills/dev-build-astro/` unless they start with `.claude/`.

## 0. The stretch as a system

| File | Producer | Reader | Check | Gap |
|---|---|---|---|---|
| `form-keys.yaml` | `prep/forms-provision` (agent writes `routes`) | batch workers, and `declare-forms.ts` after #769 | #769 gate, indirectly | `routes` stays agent-written (R3) |
| Formspark receipt | `forms/formspark` provisioning | `declare-forms.ts` | `RECEIPT_ENTRY_NOT_READY` | none |
| batch form entries | batch workers (`phases/page-assembly.md` step 6) | finalize Step 6, then `generate-status-pages.mjs --forms` | none | agent list decides which status pages exist (Q2) |
| `forms.yaml` | main: agent merge from the finalize log. #769: `declare-forms.ts` | build-verify CSP compile, handover inventory | main: none on website builds. #769: `form-declarations` gate | fixed by #769 |
| `StatusPanel.astro` | main: generator. #775: finalize Step 8 agent | generated status pages | generator halt, `astro build` import | fixed by #775 |
| `thank-you.astro`, `form-error.astro` | generator, only with form entries | Formspark `_redirect` and `_error` | deliverable check 4, always | false on formless sites (#762) |
| `.page-bindings.json`, `page-map-writer.cjs` | finalize only | `astro.config.mjs` at `astro:build:done` | the build fails without them | `redirect-rebuild` runs before finalize on main (#760) |
| schema facts | prep Step 2.2 (agent builds `facts.json`, script injects) | batch units | `schema-conformance`, planned noindex routes included | status pages have no producer for their graph (#752-3) |

Two checks fire before any producer could satisfy them: `schema-conformance` on generated status pages (#752-3) and deliverable check 4 on formless sites (#762). One phase reads files its producer has not written yet: `redirect-rebuild` (#760).

## 1. Locks

### #769

**F1. The gate hunk as written turns `hooks:verify` red on main.** Buffalo's `form-declarations` entry in `verification-gates.json` has args `${project_path}`, `--forms-path`, `${forms_path}`, `--dist-root`, `${dist_root}` and no `artifacts` key. Main's `.claude/hooks/tests/gate-input-scope.test.ts` criterion 6 (lines 302-327) fails any gate with a directory-shaped path arg and no `artifacts` property. Main got that rule in commit bfa99cc5bd on 2026-11-18, after Buffalo's base. Fix: add `"artifacts": []`. `gateInputs` in `.claude/hooks/infrastructure/verification-gates.ts` (520-538) already hashes `${forms_path}` because it is a file arg, so the empty list loses nothing. Precedent on main: `schema-conformance` has `"artifacts": []`. Tier practitioner. Already noted in `issues/chart/browser-gate-cost/forks/lock-corrections.md:18`.

**F2. Port `verification-gates.json` by entry, never by file.** Buffalo's base differs from main by 272 lines.

**F3. The `gate-route-binding-live-list` hunk carries a stale line.** Buffalo's copy drops main's `subroutines` symlink (main commit 04dc06a3a9, 2026-11-18) and copies only `build-verify.md`. Port only two things: `enabledScripts(route)` filtered by route, and `forms_path: 'forms'` in the handoff inputs. Keep the symlink. Without the route filter, main's test expects a `build-verify`-only gate on `default` and `page-assembly-finalize` too and fails (LIVELIST:29, 128-133). Tier practitioner.

**F4. Everything else applies as written.** Base equals main (0 differing lines) for `finalize/forms-declaration.md`, `phases/build-verify.md`, `prep/forms-provision.md`, `test/forms-declaration/forms-declaration.test.ts`, `gate-route-binding-replay.test.ts` and `finalize/page-assembly-finalize.md`. `scripts/declare-forms.ts` and `scripts/verify-form-declarations.js` do not exist on main. Their imports resolve on main: `loadReceipt` (returns an empty receipt when the file is missing), `route-key.ts`, `formsKeyEnvFor` at `reserve-offer.ts:56`. Tier practitioner.

**F5. No break found for the uncovered shapes.** Read from code, not run.
- Formless (Korvat): `forms-provision.md` always writes `form-keys.yaml` with `forms: []` since #454 (commit ce348f8ce2). `declare-forms.ts` then writes `forms: []` and the gate passes with 0 entries.
- Landing pages: all offers live in one Astro project and one dist, so the lock's "two projects sharing one forms.yaml" limit is not a main shape. The landing-only `validation/form-integration` and the new gate both run and check the same (route, action) match.
- `forms_path` is already bound on `development-build-verify` in all five blueprints with that phase (`_template.md:130`, landing `:191`, local-business `:234`, ecommerce `:223`, national-brand `:223`). No other dispatcher of route `build-verify` exists outside blueprints (grep). A mini-blueprint that omits it now fails at admission, which matches 6a.

Pick: land #769 as decided with F1, F2, F3 as mechanical adaptations. Done-criteria to add: a formless fixture (`forms: []` in, `forms: []` out, gate ok) and a landing offer fixture with `--offer-slug`.

Pitfalls:
- **R1. No remedy text for the new findings.** Buffalo's `phases/post-build-gate.md` never names `form-declarations` (0 matches). Main's file carries a prose line and a checklist row per gate (seen for `default-404`, `sitemap-shape`, `archetype-intent`, `schema-conformance`). The build-verify agent gets `FORM_*` findings with no producer named. Removes it: one line and one row naming `finalize/forms-declaration` and `prep/forms-provision` as the producers.
- **R2. In-flight sites fail loud.** An old-shape `forms.yaml` entry has no `owner` or `form_key`, so `mergeEntries` keeps it and the gate fails. That matches 6a. Removes the confusion: the gate's finding or `forms-declaration.md` says to delete old-shape entries.
- **R3. `routes` in `form-keys.yaml` is still agent-written** in `prep/forms-provision` Step 1. The gate catches a short list as `FORM_UNDECLARED`. Nothing more needed.
- **R4. `test/offer-forms/run-fixtures.ts` (316-328) re-implements the old merge** and keeps passing. It proves logic that no longer runs. Removes it: the fixture calls `declare-forms.ts`.
- **R5. The replay test gains an eighth hand-excluded gate.** The recording is from 2026-10-08. See F-rec below.
- **R6. Stale prose the Buffalo hunk leaves in `page-assembly-finalize.md`:** frontmatter `outputs.form_entries` still says the log feeds `finalize/forms-declaration`.

### #775

**F6. The hunks apply as written, but two seeds share the file.** `scripts/generate-status-pages.mjs` and `scripts/verify-astro-architecture.js` have base equal to main. Buffalo's generator diff (123 lines) mixes #775 and #752 item 3, so port per mechanism.

**F7. Korvat shape, run today.** I built a synthetic project with no forms, its own `404.astro` and no panel, and ran both generators with `--forms []`.
- Buffalo's generator: exit 1, `STATUS_PANEL_MISSING`, nothing written.
- Main's generator: exit 0, 404 preserved, nothing written, no panel.

Under the lock, Step 8 always runs the generator ("always emits the default 404") and authors the panel first. So on this shape finalize authors a panel that no page imports. No check flags an unused component (no such rule in `verify-astro-architecture.js` or `lib/architecture/`). The consequence is one unused component, not a failure. This is not a lock mistake. Tier practitioner.

- **O1 (pick): keep the lock as written.** Every project has a panel after finalize. Cost: one unused component on formless sites with their own 404. Gain: the `StatusPanel.astro` entry in `outputs_written` becomes always true, which removes one third of #762.
- **O2 (rejected): halt only when a page will be generated.** The panel becomes conditional again and #762 must drop its entry. Two contracts in place of one.

Done-criterion to add: a generator fixture for this shape (project 404, no forms, no panel) expecting the halt and no writes. Fixture P covers no-panel but not with a project 404.

**F8. D3 fixtures are needed, confirmed.** `test/lead-trigger/projects/owned-none` and `shared-gtm` have no `StatusPanel.astro` on main, and `test/lead-trigger/run.js:14` runs the generator live. Without the fixture panels `test:lead-trigger` fails after D1. Tier scan, spot-checked.

Pitfalls:
- **R7. The generator self-test runs nowhere.** `package.json` has no script that names `generate-status-pages` (0 matches). The lock's "53 ok" was a hand run. Fixtures P and S can rot unseen. Removes it: one `test:sb-*` script wired into the same aggregate as the other dev-build-astro self-tests. This is proof wiring, not a new gate.
- **R8. The panel source may not exist.** Step 8 builds the panel on the hero that `privacy` or `terms` opens with. A site without those pages has no named source. See Q3.

## 2. Lead-agent decisions

| Item | On main | On Buffalo | Fits 4a | Pick |
|---|---|---|---|---|
| #752-1 prep halts only on indexable planned routes | no | yes | yes, fixes a false halt | keep |
| #752-2 mockup path as file or folder | no | yes | yes, fixes a crash in the check | keep |
| #752-3 status pages inline their planned graph | no | yes | yes, adds the missing producer | keep |
| #754-1 form components own provider markup | no | yes | yes, producer rule | keep |
| #754-2 workers use the unit's `form_keys` row | no | yes | yes | keep |
| #760-1 anchor after `page-assembly-finalize` | no | yes | yes | keep |
| #760-2 `must_follow` field and contracts-verify check | no | **no** | no | drop |
| #760-3, -4 rejections | n/a | n/a | yes | keep |
| #760-5 redirect phases rerun after a rewind | not checked | not checked | no new surface | keep, see Q5 |

**#752-1.** `prep/compute-batch-assignments.md` Step 2.2 base equals main, the one-line hunk applies. `phases/post-build-gate.md` does not: its base differs from main by 16 lines because main commit 3b22af2e45 (2026-11-18) rewrote the `HEADERS_STALE` text. Port only the "per planned route (noindex included)" wording, in the prose line (~140) and the checklist row (~248). Drop Buffalo's older headers lines. The gate really checks planned noindex routes: `.claude/hooks/tests/schema-spine.test.ts:740`. Tier practitioner.

**#752-2.** `lib/architecture/structure-checks.js:274` calls `walkFiles(mockupPath, '.html')`, and `walkFiles` calls `readdirSync` on it (`lib/walk-files.js:7`), which throws on a file. Base equals main, the hunk applies.

**#752-3.** Shares `generateStatusPages` and Step 8 with #775. The two do not consume each other's output. With O1 the panel always exists before the generator runs, so the halt never hides a `STATUS_PAGE_REPAIR` finding in a compliant run. Pitfall **R9**: finalize rebuilds `facts.json` by hand a second time ("as in prep Step 2.2"). What catches a slip: `schema-conformance` runs on route `page-assembly-finalize` and fails loud. No extra field or file needed.

**#754.** Both hunks apply (base equals main for `phases/component-build.md` and `.claude/skills/_shared/subroutines/forms/formspark.md`). #769's gate now catches the same failures late (`FORM_NOT_POST`, `FORM_UNDECLARED`, `FORM_ACTION_UNWIRED`), but only after every page is assembled. #754 fixes the producer, so it stays. Gap **R10**: `phases/page-assembly.md` step 6 (line 205) still tells the worker to wire the form by invoking `forms/formspark`. It does not say to pass the `formspark` prop object to a component that owns the markup. The consumer half of rule 8 is unwritten. Removes it: one clause in step 6.

**#760-2, the dropped check.** What already catches a wrong anchor: the build. `kit/pattern-astro-config-template.mjs` (33, 74-79) requires `./page-map-writer.cjs` at `astro:build:done`, and finalize is its only installer. So `redirect-rebuild` fails on every run when anchored before finalize. That is how the seed was found.
- Pick: drop item 2. It is a new schema field and a new verifier check for one extension, it was applied nowhere, and the failure is already loud.
- Cost: a wrongly anchored extension fails at its first rebuild, after the `redirect-map-review` checkpoint, not at `contracts:verify`.
- Rejected: `must_follow`. Also rejected: reusing `checkConsumerProducerWalk` in `.claude/hooks/validation/validate-producer-consumer-bindings.ts` (304-463), which works per skill and cannot order two routes of `dev-build-astro`.
- Replacement proof for item 1: a test asserting `development-page-assembly-finalize` precedes `redirect-rebuild` in the composed phase list of the three website blueprints. That is a regression test, not a gate.
- The blueprint files drifted (22 to 24 base lines differ from main), so port the one `after_phase` line only.
- Stale consultant note: `wrangler_config_path` is already gone from main's `extension.yaml`.

## 3. #762

**F9. After the locks, two entries stay false on a formless site.** `collectRouteObligations` (`.claude/hooks/infrastructure/deliverable-verification.ts:95-135`) requires every `outputs_written` path. In `finalize/page-assembly-finalize.md`:
- `404.astro` and `robots.txt` exist either way.
- `StatusPanel.astro` becomes always true under #775 (O1). #769 changes nothing in this block. #775 only rewords the StatusPanel description.
- `thank-you.astro` and `form-error.astro` exist only with form entries. These two are the remaining false obligations.

**F10. Every earlier case was fixed at the producer, and the verifier was left alone.**
- #245, commit b22569da50: `forms.yaml` made always-written, the `offers.yaml` entry dropped.
- #338, commits da6d0be8bc and 905eb1491c: the candidate entry dropped.
- #454, commit ce348f8ce2: `form-keys.yaml` made always-written. Its design rejected a conditional field in so many words: `issues/closed/pipeline-plumbing/forms-empty-map/design.md:12` and `:32`.

Options:
- **O3 (pick): drop the two entries, and have `verify-form-declarations.js` check that each rendered Formspark form's `_redirect` and `_error` targets are built routes.** Nothing else checks those pages today (grep of `scripts/` finds only the generator and `prune-sitemap-noindex.js`), so 4a allows the check. It lives in the one script that already reads rendered forms. Cost: one finding code, self-test cases, and a blocked-by on the #769 gate leaf.
- **O4: drop the two entries only.** Cheapest. A form site whose thank-you page is missing then ships a broken post-submit redirect with no check.
- **O5 (rejected): conditional field in the verifier.** Rejected three times by precedent, against 4a, and `deliverable-verification.ts` is owned by the open leaf `accepted-deliverable-close/deliverable-acceptance-close`.
- **O6 (rejected): always generate the pages.** Dead pages on formless sites, and a thank-you page fires a lead event on a direct visit.

Tier practitioner for all of F9, F10.

## 4. The `page-assembly.md` wording

`phases/page-assembly.md:262` says "`data_file` the entry's data file". Line 206 names the mirror path for custom routes and line 247 says collections load from `src/data/_approved/<family>/`. `issues/chart/render-coverage-truth/CHART.md:34` hands the wording to this chart. No open leaf owns the file.

In scope: yes, as wording only. Owner: this chart. Cost: it is a model-facing input of `dev-assemble-batch`, and three recordings embed that exact sentence (F-rec, family F3 to F5). Pick: batch it with the other `page-assembly.md` edits (R10 and the stale "collected and merged" forms prose at line 205) so the family is re-recorded once.

## 5. Recording families

**F-rec. No test detects a stale recording here.** No stamp or hash covers any of these docs. `gate_text_sha256` covers only `fidelity-gate.md` and `pre-page-gate.md`. The single edit that turns a recording test red is a new enabled gate on route `build-verify` (REPLAY:154). Tier scan, spot-checked.

| Family | Recording | Embeds | Recorder | Made stale by |
|---|---|---|---|---|
| F1 gate-route-binding | `.claude/hooks/tests/fixtures/gate-route-binding/recordings/build-verify/` | `build-verify.md`, `post-build-gate.md`, gate list | `fixtures/gate-route-binding/scripts/record-build-verify.ts` | #769 gate, #752-1 wording, R1 |
| F2 internal-gate-function, fidelity | `fixtures/internal-gate-function/recordings/fidelity/` | `component-build.md` | `bun run proof:internal-gate-function` with `--record` | #754-1 |
| F2 internal-gate-function, pre-page | `.../recordings/pre-page/` | `compute-batch-assignments.md`, `forms-provision.md` | same | #752-1, #769 D3 |
| F3 composition-spine | `fixtures/composition-spine/recordings/stage-10/` | `page-assembly.md` | `fixtures/composition-spine/scripts/capture.ts` | item 4, R10 |
| F4 schema-spine | `fixtures/schema-spine/recordings/worker/` | `page-assembly.md` | `fixtures/schema-spine/scripts/capture.ts` | item 4, R10 |
| F5 context-delivery | `fixtures/context-delivery/recordings/new-site/` | part of `page-assembly.md`, including the line-262 sentence | not checked | item 4 |

Corrections to the session's assumptions:
- **No recording embeds `page-assembly-finalize.md`, `forms-declaration.md`, `formspark.md`, `forms-config.md` or the generator** (0 matches for finalize text in fixtures). So #775, #752-3, #762 and #769 D1 need no re-record.
- **`run-formspark-build-wiring-proof.ts` is not a recording.** It is a live paid runner with no committed output and no package script. It needs a code change first: it still passes `form_entries_log` (lines 1254, 1971, 2089) and its two break knobs patch sentences the rewrite deletes (1951-1959, 2071-2076). One knob pattern is already dead on main (2074-2076 against `forms-declaration.md:102`).
- F1 is already seven gates behind. F2 fidelity is shared with the extraction-lane chart (#750, #751).

What one re-record leaf needs: the recorder command, the recorded model pin, a run cap and stop line, and a grant line `by: pending (needs row N1)`. Copy the shape of `issues/chart/browser-gate-cost/slots/leaf-drafts/site-review-rerecord/site-review-rerecord/readiness.yaml`. Because F1 and F2 are also edited by other charts in this session, each family's re-record leaf should be created once for the session and blocked by every leaf that edits its inputs.

## 6. The split

| Leaf | Outcome | Seeds | Blocked by |
|---|---|---|---|
| L1 forms-script | `forms.yaml` is written only by `declare-forms.ts`. Includes the `forms-declaration.md` rewrite, D3 wording in finalize Step 6 and `forms-provision.md`, the replaced test, R4, R6 | #769 D1, D3 | none |
| L2 forms-gate | a build whose rendered forms differ from `forms.yaml` fails. Includes F1, F3, `forms_path` required, the replay exclusion, R1, R2 | #769 D2 | L1 (consumes the script's entry shape) |
| L3 status-panel | no generic panel, halt when absent. Includes F7 fixture, F8 fixtures, R7 | #775 | none |
| L4 planned-status-routes | a schema plan binding `/thank-you` and `/form-error` gets through prep and finalize | #752-1, #752-3 | none |
| L5 mockup-file | check 7 runs on a single mockup file | #752-2 | none |
| L6 form-component-prop | lead-form components expose `formspark`, workers pass it. Includes R10 | #754 | none |
| L7 redirect-anchor | redirect phases run after finalize in three blueprints, with the order test | #760-1 | none |
| L8 finalize-obligations | a formless finalize passes check 4 | #762 | L3 (StatusPanel entry is true only after it). Also L2 if O3 is taken |
| L9 assembly-wording | `page-assembly.md` line 262 and the stale forms prose in `page-assembly.md:205`, `formspark.md:125-130`, `forms-config.md:17-19, 93-96` | item 4, #769 stale prose | L1 |
| L10 wiring-proof-script | `run-formspark-build-wiring-proof.ts` follows the script contract. Deterministic | #769 | L1 |
| L11.. re-records | one per family F1 to F5, and one paid run of L10's proof. Paid, N1 | 5a | every leaf that edits that family's inputs |

L3 and L4 overlap in `generate-status-pages.mjs` and Step 8. That is file overlap only. If the door wants one order, L3 first, because Buffalo's fixture S was written against the panel-by-default fixture builder.

Files already owned elsewhere (file overlap only, no blocked-by):
- `verification-gates.json`: lighthouse-family-sample, first-paint-parallel-pairs, first-paint-reuse, lighthouse-reuse.
- `phases/post-build-gate.md`: lighthouse-family-sample, first-paint-parallel-pairs, motion-arms-after-fonts.
- `deliverable-verification.ts` and its test: deliverable-acceptance-close (at merge).
- Parked drafts: `state-field-bugs/slots/family-route-unit-draft` (`compute-batch-assignments.md`, and it lists `page-assembly.md` and `page-assembly-finalize.md` as an open point), `independent-fixes/slots/waiting/mockup-content-syncs-every-string` (the four blueprints).
- Eight later charts of this session have no folder yet, so their ownership is unknown.

## 7. Proof

All without a paid or live run.

- `bun run hooks:verify`: covers `gate-input-scope` (F1), `gate-route-binding-live-list` (F3), `gate-route-binding-replay`, `schema-spine`, `deliverable-verification`, `contracts:verify`. `deferred-gates-enable.test.ts` pins four gate ids only and needs no change.
- `bun run test:sb-forms-declaration` and `test:sb-offer-forms`: these run under `framework:verify:cheap`, not `hooks:verify`. A leaf that names only `hooks:verify` skips them.
- `bun run test:sb-offer-scoping`: literal checks on `page-assembly-finalize.md` and `component-build.md`.
- `node .claude/skills/dev-build-astro/scripts/generate-status-pages.mjs --self-test` (R7), `bun run test:sb-arch-source-checks`, `bun run test:lead-trigger`.
- Doc-literal tests that fail when wording is lost: `test/offer-forms/run-fixtures.ts` `DOC_CONTRACTS` (54-84), `repair-rule-text.test.ts` (`forms-provision.md`), `page-assembly-fidelity-carrier.test.ts` (`compute-batch-assignments.md`), `csp-build-materialization.test.ts` (`post-build-gate.md`), `build-routes.test.ts` (`page-assembly.md`). Buffalo's `offer-forms` folder equals main and passed there, so the #769 rewrite keeps those literals.
- Synthetic fixtures to add: formless forms (F5), landing offer scope (F5), Korvat-shape generator (F7), formless finalize obligations (L8, modeled on `deliverable-verification.test.ts:351`), composed phase order (L7).

## Questions the list misses

- **Q1.** #762: O3 or O4? I recommend O3. O4 if A reads 4a as "no added finding code".
- **Q2.** Should the generator read `form-keys.yaml` itself, in place of the agent-written `--forms` list? That would make status-page presence deterministic and make O3 unnecessary. Lock #769 D3 names the `--forms` feed, so I keep it. Record it off route.
- **Q3.** What is the panel source on a site with no `privacy` or `terms` page (R8)?
- **Q4.** Which chart hosts the F1 and F2 re-record leaves, given browser-gate-cost and extraction-lane edit the same inputs?
- **Q5.** #760 item 5 names `interaction-checkpoints.md:287`. I confirmed the `CHECKPOINT OVERRIDE: SKIP` rule exists there. I did not confirm that any file needs a change for item 5.
- **Q6.** Does the chart take the lock's "not in scope" items (R4, L9, L10)? I recommend yes for R4 and L10, because both otherwise keep testing logic that is gone.

## Bottom line

1. Both locks land as decided. #769 needs three mechanical adaptations to main (F1 `"artifacts": []`, F2 port by entry, F3 keep the symlink). #775 needs none, and I found no lock mistake.
2. The Korvat shape breaks neither lock. Under #775 it gets one unused panel (F7), which I recommend accepting because it makes the StatusPanel obligation always true.
3. Drop #760 item 2. The build already fails on a wrong anchor.
4. #762 is a two-line producer fix after #775 lands (drop `thank-you.astro` and `form-error.astro` from `outputs_written`), plus one decision for A (Q1).
5. Only four seeds' edits touch recorded inputs, and no recording embeds the finalize doc. The paid re-records are F1, F2 and the `page-assembly.md` families, not a finalize family.

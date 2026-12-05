# Map B: lean-astro-lane

Slot B, 2026-12-05. Written alone; no other slot's map read. `CHART.md` of this chart not read.

Evidence: B read both `verification-gates.json` files, the locks named in the brief, `advance-phase.ts` `uncoveredRequiredGates`, `verification-gates.ts` `executeVerificationGates` (passed-run skip), `emdash/scripts/run-gates.ts` header, `finalize/coverage.md` `#### Offer lane`, the check list in `verify-astro-architecture.js`, and the `lighthouse-floor-gate` design D5. Counts (lines, fix commits, callers, timings) come from three Haiku Explore runs and are marked (H); B spot-checked the ones a pick rests on. Outside sources come from a research run; B re-opened three (marked "re-opened"), the rest are marked "not re-opened".

Main point up front: the registered gates are not where the repair work is. Of 299 fix commits on `dev-build-astro` (full days 2026-10-03..2026-12-03, subject filter; the intake's 297 is the same set cut by clock time) (H), 76 are content extraction and its checkers, 28 are the numbered checks inside one gate (`architecture-compliance`), and 5 touch `verification-gates.json`. A chart that only reclassifies 40 gate entries will miss most of the hotspot.

## 1. Surfaces

- S1 `.claude/skills/dev-build-astro/verification-gates.json`: 23 blocking gates (map-merged counted 21 on 2026-12-03; with emdash's 17 the total is still the 40 the brief names). All bind by `routes`. 20 bind three routes: `default`, `page-assembly-finalize`, `build-verify`. Three bind `build-verify` only (`form-declarations`, `csp-freshness`, `parity`). Keeps, trimmed (table below).
- S2 `.claude/skills/dev-build-emdash/verification-gates.json`: 17 blocking gates, all bound `phases: ["development"]`. 13 call astro scripts by relative path, 2 call emdash-only scripts that live in `dev-build-astro/scripts/`, 2 are emdash scripts. Keeps, trimmed.
- S3 `.claude/hooks/infrastructure/verification-gates.ts` `executeVerificationGates`, `gateBindingMatches`: the shared runner. Reads `id, enabled, blocking, type, routes, phases, phase, script, args, timeout_ms, artifacts, evidence`; never `description` (H). Runs gates one after another, default timeout 30 s, no total timeout. A passed run is skipped only inside the same attempt. Owned by lean-walk-control; this chart supplies membership.
- S4 `.claude/workflow/scripts/advance-phase.ts` `uncoveredRequiredGates`: skips every gate that has a `routes` array, so no astro gate is checked at phase close today. Astro gates are enforced only by the worker's last step (`SKILL.md` `## Final Verification`: run `run-verification-gates.ts`, "repeat until it reports the complete set", no round cap).
- S5 `dev-build-emdash/scripts/run-gates.ts`: a second gate runner. Runs every gate with no phase filter and skips a gate whose script file is missing. The shared runner likely never selects the 17 emdash gates, because no phase is named `development` (H, medium confidence; emdash phases are `emdash-*` in `.claude/extensions/emdash-cms/extension.yaml`). Replace with the shared path (8a, one implementation per job).
- S6 `scripts/verify-astro-architecture.js` (1,758 lines) plus `scripts/lib/architecture/` (16 files, about 2,900 lines) (H): one gate entry, 31 numbered checks of mixed class. Split by branch.
- S7 Content extraction: `scripts/extract-template-family.ts` (969), `scripts/lib/page-data/derive.ts` (1,156), `item-grammar.ts` (275), `scripts/check-extracted-entries.js` (1,296), `scripts/lib/composition/section-contract.js` (506), `test/check-extracted-entries/` (775 files) (H). Two lanes for one job: the website lane derives page data by script from writer markdown (`prep/derive-page-data.md`; `PAGE_DATA_MISFIT` stops the member), the offer lane extracts by model (`dev-extract-batch`) and checks afterwards. Largest fix source: 31 + 19 + 12 + 5 + 5 fix commits on those five files (H). See K1.
- S8 `finalize/coverage.md` `#### Offer lane`: the evidence pattern already exists here. The checker prints `EVIDENCE` lines and exits 0, the model writes `EVIDENCE-CHOICE <page> choice=<kept|missing> reason=... evidence=...`, and the script validates only that the record exists and names its evidence. Keep; this is the template for every stop this chart turns into evidence.
- S9 Skill-text judges outside the gates file (H, B spot-checked the two thresholds):
  - J1 `subroutines/phases/pre-page-gate.md` Gate 2 check 4: components >= mockup sections * 0.8. `whole-skill-default.md` says the same check has "no floor". Cut the threshold.
  - J2 `subroutines/phases/build-verify.md` `Step 4: Verify Mockup Coverage`: model counts sections, >= 95% required. No script behind it. Cut the threshold.
  - J3 `subroutines/phases/fidelity-gate.md` Gate 1: runs `scripts/verify-mockup-fidelity.js --strict` (523 lines, not in the gates file), "fix the component, or HALT". Classify by branch at the leaf.
  - J4 `subroutines/phases/post-build-gate.md` Gate 3: a PASS/FAIL report template the model fills from runner output, a manual font spot-check, a recovery table. The same template is copied in `whole-skill-default.md` and misses six gates there.
  - J5 `SKILL.md` `## Final Verification`: fix-rerun loop with no cap.
- S10 `subroutines/phases/whole-skill-default.md` (1,302 lines): the `default` route. No blueprint calls it (H). It restates fidelity-gate, pre-page-gate, build-verify and post-build-gate inline, with drift (J1, J4). 14 fix commits. Replace with a route that lists the phased subroutines (K5).
- S11 `dev-build-astro/state-machine.json` (91 lines): no reader found; B's own grep for the path outside `issues/` and recordings returned nothing. It contradicts `SKILL.md` on page-type branching and parallel width (H). Delete with a restore tag (8a).
- S12 Callers: `local-business-website`, `national-brand-website`, `ecommerce-website`, `advertising-landing-page` run the phases `development-data-extraction-prep` through `development-build-verify`; `technical-seo-fix` uses `apply-change`. `page-assembly-finalize` and `build-verify` both run `phases/build-verify` + `phases/post-build-gate` (`SKILL.md` `routes:`), separated by one phase (`development-forms-declaration`). So the build and 20 gates run twice per walk (H for callers; B read `routes:`).
- S13 `test-verify` route `render` (`verify/finished-site-review.md`), the phase right after `development-build-verify`: real-browser captures of every route judged against the approved design, with `repairs_with: dev-assemble-batch`. This is the existing review step that can read evidence this chart stops blocking on. Keep; it gains inputs.
- S14 Tests that pin gate membership (H): `.claude/hooks/tests/gate-route-binding-replay.test.ts` (ordered script list from a recording, includes `verify-lighthouse-floor.js`), `gate-route-binding-live-list.test.ts` (`parity` args and timeout), `verification-gates.test.ts` (every astro gate binds by `routes`), `dev-build-emdash/test/gates/run-gates.test.ts` (literal `17 pass, 0 fail, 0 skip`). Each gate cut touches these in the same leaf.
- S15 `.claude/scoreboard/bench.ts` `JOBS`: three jobs, none for dev-build-astro (H). This chart's first leaf adds one (S6 lock).
- S16 No per-gate failure record exists: `issues/timings.jsonl` times leaf checks, not gate runs, and no `.hook-state.json` is present locally. Which gates stop client runs wrongly is unmeasured.

### Gate table

Classes: OF objective fact, PR protection, QS quality score, WS wording/format/shape, WO warn-only branch, DD dead. "Both" means the emdash file reuses the script; the call covers both rows. Under signposts 5a every row here is a check on an outcome, so the operator decides by name; these are B's recommendations for that round.

| Code | Gate | File | Class | Call | Reason |
|---|---|---|---|---|---|
| G1 | `default-404` | both | OF | keep | File exists, noindex present, no canonical. Yes/no on built output. |
| G2 | `composition-coverage` | astro | OF + WS branch | keep, cut one branch | Data file exists, refs resolve, zero orphan keys are facts. `SECTION_DISCLAIMER_IN_NARRATIVE` matches legal wording in narrative fields: nominate under classes 2a. |
| G3 | `thin-state` | astro | OF | keep if a reader exists | A marker other code reads is a literal contract. The leaf names the reader of `data-state`; with none, cut. |
| G4 | `data-granularity` | both | WS + WO | cut | Bans file names such as `src/data/pages.json`; size lines never fail. A central bundle still builds and renders. The emdash description still claims a 200 KB budget the script no longer enforces. |
| G5 | `architecture-compliance` | astro | mixed | split by branch | See S6. Keep checks that read built output for a fact (21 font delivery, 29 same-site rasters, 31 recorded office addresses in footer) and byte-equal kit pairs (26, 27, 30). Delete informational checks 5 and 7 (classes 1a). Nominate source-shape checks (1-4, 6, 9, 17, 18, 19, 22, 23, 25, 28) under classes 2a; each survives only if the build passes while the page is broken and no built-output check sees it (20 external font `@import` is the known case). 16 composition parity is a fact but is read by parsing source and drew 7 fixes: move it to built output or drop it in favour of G2. |
| G6 | `markdown-leak-dist` | both | OF + WS branch | keep tokens, cut lexeme stop | `**`, raw comment markers in visible text mean a transform did not run. The authoring-lexeme list (`placeholder`, `DRAFT`, `TBD`, `component:`) matches ordinary words: those lines become evidence S13 reads. |
| G7 | `h1-meta-content` | both | OF | keep | Exactly one non-empty h1 per indexable route. |
| G8 | `motion-coverage` | both | WS | nominate under 2a with a rendered probe | Reads source for an observer contract; the emdash row says "Runs on src, not on the crawl". Same treatment named-checks gave the pitch copy. `first-paint` (first viewport) and `parity` (motion, visibility) see the rendered result. |
| G9 | `sitemap-shape` | both | OF | keep | Sitemap exists, matches indexable routes, canonical equals the recorded URL policy. |
| G10 | `page-map` | both | OF | keep | Map exists and matches built routes. Other gates and the Lighthouse sample read it. |
| G11 | `archetype-intent` | both | OF | keep | Thank-you pages are built and noindex. |
| G12 | `nav-closure` | both | OF | keep | Reachable from `/` or declared with a reason. |
| G13 | `href-gate` | both | OF | keep | Every internal href resolves to a built file or a 200 rule. 9 fixes came from redirect handling, not from the idea. |
| G14 | `consent-lifecycle` | both | OF, PR to confirm | keep | No analytics storage before consent. B did not read the P1-P11 list; A confirms whether this is P-class. |
| G15 | `analytics-id-presence` | both | OF | keep | Loader ID equals the configured ID; placeholders denied. |
| G16 | `form-declarations` | astro | OF | keep | `forms.yaml` and rendered forms agree both ways; method POST. |
| G17 | `csp-freshness` | astro | OF | keep | Hash of recorded CSP inputs equals the recomputed hash. Description is `null` in the file. |
| G18 | `schema-conformance` | both | OF + WO branch | keep, delete `SCHEMA_REVIEW` lines or route them to S13 | Planned entities and `@id` links present. Packaging counts already do not block (classes 1a). |
| G19 | `script-execution` | both (emdash wraps it) | OF | keep, run once | The only proof the analytics container runs in a browser. 1,051 lines, 10 fixes, browser retries. |
| G20 | `first-paint` | astro | OF | keep, run once | Hidden at first frame and shown later is a yes/no per element. 600 s timeout. |
| G21 | `lighthouse-floor` | astro | QS | stop goes, measurement stays as evidence | See K3. |
| G22 | `metadata-boundary` | astro | PR | keep | Keeps writer-internal headings out of client data; signposts 7a says "metadata boundary kept". The runner hard-codes this gate for this skill (`verification-gates.ts` `gateInputs`): lean-walk-control should know. |
| G23 | `parity` | astro | OF with a tolerance | keep selectors and motion; operator decides layout | Carried selectors exist in dist: fact. Section x and width within 1 px of the approved variant at 360 and 1440: an equality against an approved reference, not a score. B recommends keep. 5 fixes were deadline and polling flakes. |
| E1 | `emdash-seed` | emdash | OF | keep | Seed shape against the block registry. |
| E2 | `emdash-queries` | emdash | OF (static) | keep | Cache hint present, no unbounded listing. Emdash is `lane: script`, so this checks script output; cheap. |
| E3 | `emdash-compare` | emdash | OF | keep | Zero differences against the approved static build after normalizing. The conversion's core proof. |

Count if every call is taken: of 23 astro gates, 19 keep (G2, G6, G18 trimmed inside; G3 only if its reader exists; G23's layout part by the operator's word), 1 cut (`data-granularity`), 1 stop removed (`lighthouse-floor`), 1 nominated (`motion-coverage`), 1 split (`architecture-compliance`). Of 17 emdash gates, 15 keep, 1 cut, 1 nominated.

## 2. Forks

- K1 Where does the chart spend its first effort: the 40 gate entries, or the content extraction lane (S7)?
  - O1 Gates only, as the brief frames it. Cheap to chart. Leaves 76 of 299 fixes untouched.
  - O2 (pick) Both, extraction first after the bench leaf. One question decides it: which of the two extraction implementations stays for which input (8a). The script lane parses writer markdown by positional grammar (`item-grammar.ts` fix subjects: "tv-appearances item typed as generic record", "table-body cell two applies link-led-body grammar") (H). Reading prose into typed fields has no single right answer; a model does it on the offer lane already with the S8 evidence record. B's pick: the model extracts, a script checks only facts (file exists, required field not blank, every ref resolves, schema fits), and unbound writer units stay `EVIDENCE` with a recorded choice. Cost: model spend per page on the website lane, measured by the bench; the 775-file fixture tree goes with the script.
  - O3 Script lane everywhere. Removes model variance. Invites a new grammar fix for every new section shape, which is the history.
  - Later risk of O2: slower and dearer walks on 50-page sites; mitigated by the existing parallel batch lane. Later risk of O3: the hotspot stays.
- K2 How are the 40 rows decided?
  - O1 (pick) One table to the operator in two batches (keep list by silence, the 6 rows that change by name), per signposts 5a. Branch-level cuts inside G2, G5, G6, G18 follow classes 2a: script nominates, second agent decides, one yes at handoff.
  - O2 Every row asked. Operator load with no gain for the 17 plain facts.
- K3 Main build Lighthouse floor (`lighthouse-floor`, floor 85, sample of 5 pages, best of up to 3 runs).
  - Facts: the 85 came from "the satellite default" (`issues/closed/lighthouse-floor-gate/lighthouse-floor-gate/design.md` D5), and the satellite run is now deleted (named-checks 2a). No operator words or outside standard name 85. Best-of-three already admits the score is noisy. No review step reads the score today.
  - O1 Keep the stop. Simple. A composite score with an unsourced bound stops builds; the standing design does not allow it.
  - O2 (pick) The stop and the skill text's rerun rows go (classes 3a). The run stays once per walk at `build-verify`, writes score, LCP and render-blocking URLs to a file, and `finished-site-review` (S13) reads it as one input. Known causes stay hard stops as facts: G5 check 29 (unoptimized raster), G20 `FIRST_PAINT_CANDIDATE_MISSING`. Cost: one new read in S13.
  - O3 Delete the run. Cheapest. A slow page with a new cause ships unseen (client history: 10-16 s mobile LCP on facemedstore, `issues/chart/astro-output-gates/INTAKE.md`).
  - O4 Operator names a floor in his own words; then it is a sourced bound and stays a stop, using the median of several runs. Needs NB1.
- K4 Run the build and gates once per walk or twice (S12)?
  - O1 (pick) Gates bind `build-verify` only (plus `default`, see K5). `page-assembly-finalize` keeps its own finalize work and a plain build exit check. Removes one full gate pass, two 600 s browser gates included.
  - O2 Keep both. A defect is caught one phase earlier. Costs a second pass every walk.
  - Later risk of O1: forms declaration runs on a build no gate has seen; a defect surfaces one phase later with the same repair owner.
- K5 The `default` route (S10).
  - O1 (pick) `default` becomes a `routes:` entry listing the same subroutines the phased routes use, in order. `whole-skill-default.md` is deleted. A consumer can still call the skill with no route (semi-signposts Q2). Removes the drift class.
  - O2 Trim the 1,302-line copy in place. Keeps two texts for one job.
  - Later risk of O1: a direct-mode run loads more subroutine files than one monolith; measured by the per-route packet size proof the 3a lock already requires.
- K6 Emdash gate binding and runner (S5).
  - O1 (pick) Bind emdash gates by the real route names, run them through the shared runner, delete `run-gates.ts`. A missing script then fails instead of being skipped.
  - O2 Keep `run-gates.ts`. Two runners with different rules; lean-walk-control's advance command would run nothing for emdash.
  - Depends on lean-walk-control's advance shape. Open: emdash is `lane: script`, so who invokes the runner.
- K7 Who runs the kept gates: the worker, the advance command, or both?
  - Lock: the advance command runs them (lean-walk-control advance item 3). Open part for this chart: whether the worker also runs them as its feedback loop.
  - O1 (pick) Worker runs them as feedback with a round cap of 3; the advance command is the authority and reuses a passed run from the same visit. Outside source for the cap: Callstack, three passes, "Reaching the attempt limit does not count as success".
  - O2 Advance only. A failing gate then needs a new dispatch for every repair.
- K8 Skill-text thresholds J1, J2 and the J4 report.
  - O1 (pick) Delete both thresholds and their rerun lines (classes 3a covers them with no question). The J4 report template goes; the runner's output is the record. The font spot-check moves to S13 or goes.
- K9 Bench job for the first leaf (S6 lock: "smallest dev-build-astro job", 5 runs on old code).
  - O1 (pick) Route `build-verify` on the smallest committed fixture site with one planted, fixable defect. It is the route that loads `post-build-gate.md` and runs all 23 gates, so it measures what this chart changes: repair rounds, minutes, tokens.
  - O2 Route `apply-change`. Smallest in tokens. Runs no gates, so it measures nothing this chart changes.
  - O3 A page-assembly unit. Needed only if K1 O2 is taken; then it is a second job, 5 more runs.
  - Cost: O1 is 5 paid runs before and 5 after per changed text; with O3, 20. Session cap 70.
- K10 `scripts/verify-mockup-fidelity.js` (J3) and `verify-mockup-prefix.js`: gates in all but name, run from skill text. O1 (pick) classify by branch like G5 and either register the surviving fact checks in the gates file or delete; no gate script stays callable only from prose (one place decides what stops).

## 3. Practitioner questions

- Q1 Which build checks should stop an agent pipeline and which should only report?
  - other · GitHub issue bradryanbice/hugo-base #4 · 2026-09-19 · axe on every URL and byte budgets fail; Lighthouse performance is warn-only, "noisy on shared runners"; a negative fixture proves the gate can fail. Not re-opened.
  - other · GitHub PR plastikaweb/plastikaweb-astro #2 · 2026-10-17 · agent-built Astro site: html-validate and an internal link check on `dist/` fail; Performance, LCP, CLS warn. Not re-opened.
- Q2 Is a single-run score floor a sound stop?
  - primary docs · GoogleChrome/lighthouse `docs/variability.md` · date not shown · "The median Lighthouse score of 5 runs is twice as stable as 1 run"; thresholds should "use aggregate values like the median, 90th percentile, or even min/max instead of single test results". Re-opened.
  - other · GitHub issue solutions-plug/predictIQ #1610 · 2026-09-24 · a 100/100 gate "blocks every frontend PR with no override path". Not re-opened.
- Q3 How do you check a build against a mockup?
  - vendor blog · Vitaly Kuprin, Callstack · 2026-10-08 · pixel diff under 2% or the agent inspects the diff image and accepts sub-pixel differences; three passes; "Reaching the attempt limit does not count as success". Re-opened.
  - named practitioner · Marian Kamenistak, DEV · 2026-11-09 · on a real Astro migration he dropped screenshot diffing for computed styles read from the live page; three automated passes still missed 9 bugs a person caught. Not re-opened. Supports G23's measured-value design and S13's model review beside it.
- Q4 When does a reviewer beat more self-checks in the worker?
  - other · Zhang et al., arXiv 2610.34577, "Rethinking Verification in Agent Harnesses" · 2026-10-25 · an independent critic in a fresh context raised accuracy 5.9-9.5 points on Terminal-Bench and 3.9-6.6 on SWE-bench at 1.13-1.25x and 1.00-1.04x cost; rejection-based completion gates cost 1.48-1.76x. Re-opened; the research run's first summary of the numbers was wrong and is corrected here. Supports moving judgment to S13 (a separate phase and skill) and off the build worker.
  - named practitioner · Hamel Husain and Shreya Shankar, evals FAQ · 2026-09-18 · "First check whether you can test the condition with code assertions"; a judge only for what needs human judgment, with binary verdicts. Not re-opened; the same source is cited in lean-check-classes.
- Q5 How many blocking checks before they cost more than they catch?
  - primary docs · Claude Code best practices · date not shown · "Keep the enforced set small... If you ever find yourself at forty of them, most are probably preferences". Not re-opened.
  - other · GitHub issue alondero/buildmesh #2621 · 2026-10-27 · full verification ran eight times on one change, 119 minutes: "the repair loop is where the most verification time is spent". Not re-opened. Matches S4 (no cap) and S12 (two passes).
- Q6 How long can one skill text be and stay followed?
  - primary docs · Anthropic skill authoring best practices · date not shown · SKILL.md body under 500 lines, references one level deep. Not re-opened.
  - other · Itsuki Inoue, Zenn · 2026-08-01 · "Don't mechanically split a linear procedure just because the line count increased". Not re-opened. Four fix commits here existed only to keep `SKILL.md` under 500 lines (H); K5 removes text instead of splitting it.
- Q7 Does Astro now give built-in stops that replace custom scripts?
  - primary docs · Astro 7.2-7.4 release posts · 2026-08 to 2026-10-15 · agent ergonomics (`preview --background`, `--ignore-lock`, `build --timings`), no new checks. Astro 7.0 (2026-06-22, out of range) turned unclosed tags into compile errors. `astro check` exits 1 on errors. Not re-opened. `post-build-gate.md` already runs `npx astro check`; the G5 nested-`<p>` and helper-loading checks are candidates the build or `astro check` already catches, to be shown by planting the defect.
- Searches that found nothing in range (research run): Willison, Ronacher, Huntley, Hashimoto, Ball, Beck, swyx, Yan on these topics; OpenAI, Cloudflare, Google guidance.

## 4. Pitfalls

- R1 Cutting gates by entry leaves the hotspot. Removed by K1 O2 and by splitting G5 by branch.
- R2 No per-gate failure data (S16), so "wrong stop" is argued, not measured. Removed by a probe in the first leaf: run all 23 gates over the client builds available on GitHub (N4) and record which fail on shipped sites.
- R3 A cut source-shape check was the only catch for a silent break (build passes, page broken). Removed by the 2a member table: each cut names what still catches it, proven by planting the defect once (signposts 3a, a record, not a new test).
- R4 Evidence nobody reads. A Lighthouse file or lexeme lines with no reader is a deleted check with extra cost. Removed by a done-criterion: each evidence output names its reader step, and one paired run shows the reviewer's record citing it.
- R5 Gate membership tests (S14) fail on every cut and regrow. Removed by changing them in the same leaf to read the real file, and by lean-tests' cut rule for the literal counts.
- R6 Emdash breaks silently when an astro script it calls by relative path is cut or moved (S2, about 50 references into astro (H)). Removed by one leaf owning each shared script's change in both gates files, with `emdash-compare` green as the done-criterion.
- R7 Worker and advance command both run the browser gates, so each walk pays twice (K7). Removed by reusing a passed run inside the same visit; today's skip is per attempt only.
- R8 The 3a library-header migration and this chart edit the same files (`SKILL.md` `context_loading`, 46 subroutines, `kit/ownership-record.md`). Removed by order: this chart deletes text first (K5, K8), the migration then moves fewer entries; or one owner for both on this skill.
- R9 Released deletions reach consumers. A consumer's pinned skill text may still call a deleted script (E10 pattern). Removed by 7a: one clear message for removed scripts, and a GitHub code search of consumer repos for the script names before the cut.
- R10 Bench noise hides the effect: the smallest job has few repair rounds on a clean fixture. Removed by the planted defect in K9 O1 and by reporting range and run count (bench S7).
- R11 Removing the round cap gap (J5) the wrong way: a hard cap that halts a nearly fixed build. Removed by the cap ending in a recorded failed state with the remaining findings, which the operator's accept action in walk control can read.
- R12 `first-paint` and `lighthouse-floor` reuse stored verdicts when bytes are identical (`node_modules/.cache/route-verdicts/`). A measurement that becomes evidence can be served from a stale pass. Removed by keeping the reuse only for gates that still stop.

## 5. Fog

- FG1 How much of the extraction hotspot is the script lane and how much the offer-lane checker. The fix counts say both, but B did not read diffs. Needed before K1 can be put as a precise question.
- FG2 Whether `development-data-extraction` (website blueprints, route `data-extraction-finalize`, `parallelizable: true`) does real work after scripted derivation, or closes on a zero-unit manifest (H flagged the same route on two phases).
- FG3 What `thin-state`'s marker reader is, and whether `finished-site-review` already covers what G6's lexeme list and G18's review lines would feed it.
- FG4 Whether page assembly (`phases/page-assembly.md`, 462 lines, 10 fixes) has the same shape problem as extraction. X8 in map-merged proposed script assembly; C rejected it under 4a. Not inspected.
- FG5 The 32 fix commits on `kit/` and `site-media-publisher.ts` (15): image handling may be a second hotspot outside any gate.

## 6. Off route

- X1 Deleting `context_loading`, the ownership table and adding `libraries:` headers: the 3a migration (lean-batch-context or lean-skill-text, whichever A assigned). This chart only orders itself before it (R8).
- X2 The advance command, the runner's single-skill special case, gate reuse across attempts: lean-walk-control. This chart hands it the kept list per route and K6, K7.
- X3 Trimming `dev-build-astro/test/` (2,009 files) and `scripts/fixtures/` (1,183 files) beyond tests of parts this chart deletes: lean-tests.
- X4 Merging the three website blueprints and the phase list (including whether `page-assembly-finalize` and `forms-declaration` stay separate phases): lean-website-blueprint. K4 changes gate binding only.
- X5 Emdash dev-server start deadlines and launcher flakes (`kit/emdash/local-dev.ts`, 7 fixes): emdash-start-flakes.
- X6 Prose-only `HALT:` codes in subroutines: lean-skill-text.
- X7 Raw `<img>` and og:image output rules: astro-output-gates (open chart; G5 check 29 came from it). Browser gate cost and verdict reuse: browser-gate-cost. This chart must not undo their leaves; R12 touches the reuse.
- X8 `finished-site-review` internals and the satellite variety review: lean-check-classes named-checks. This chart adds inputs to it, no redesign.
- X9 Pitch motion coverage (`dev-create-pitch/scripts/verify-pitch-motion-coverage.js` imports `motion-runtime-fixtures.js`): named-checks listed it; G8's outcome must be told to that leaf.

## 7. Needs

- NB1 Lighthouse: does the operator want a hard performance stop on main builds? If yes, the number and metric in his words (K3 O4). If no answer, K3 O2 stands.
- NB2 One yes on the by-name table (K2): the 6 changed rows G4, G5, G6, G8, G21, G23.
- NB3 Extraction (K1): approval to compare model extraction against scripted derivation on the website lane with paid runs (10 to 20 bench runs against the cap of 70).
- NB4 Confirmation that `consent-lifecycle` and `metadata-boundary` sit under P1-P11 (B did not read the list).
- NB5 Read access on GitHub to the client repos used for the R2 probe (N4 already supplied in general).

## 8. Split

- L1 Bench and probe. Add the `build-verify` job (K9), 5 runs on old code; run all gates over shipped client builds and record failures per gate (R2). No dependency.
- L2 Dead and duplicate removal. Delete `state-machine.json`, `prune-sitemap-noindex.js` and `verify-nonindexable-archetypes.js` if the reach check confirms no caller (H found self-test references only), the J1 and J2 thresholds, the J4 template copy. No dependency.
- L3 Gate binding. Gates bind `build-verify` only (K4); worker round cap (K7). After L1. Hands lean-walk-control the kept list per route.
- L4 Lighthouse to evidence (K3). After L1 and NB1.
- L5 `architecture-compliance` by branch (G5) plus G2, G6, G18 branches and G4, G8: nominate, second agent, member table, one yes. After L1 and NB2.
- L6 `default` route as a subroutine list, delete `whole-skill-default.md` (K5). After L2; before the 3a migration on this skill.
- L7 Emdash gates on the shared runner, delete `run-gates.ts` (K6). After lean-walk-control fixes the advance shape; after L5 for shared scripts.
- L8 Extraction lane decision (K1): first a measuring leaf (FG1, FG2), then the implementation leaf chosen by its result. After L1; independent of L3-L7.
- L9 Skill-text gate scripts (K10). After L5, same method.

# Fork notes B: stops (lean-astro-lane)

Slot B, 2026-12-05. Blind: no other slot's fork notes read. Read: `forks/stops.md`, both INTAKE files, `slots/map-merged.md` with `## After rebuttals`, `CHART.md` `## Destination`, the locks named in the brief, B's own `map-B.md` and `map-rebuttal-B.md`.

Evidence marks. (H): from one Haiku Explore run with `path:line` cites, read 2026-12-05. (B): B opened the line itself. Outside sources carry who, date and whether B re-opened them. Aliases: `AS/` = `.claude/skills/dev-build-astro/`, `EM/` = `.claude/skills/dev-build-emdash/`, `SH/` = `.claude/skills/_shared/`, `H/` = `.claude/hooks/`.

Main point: Q1 and Q2 are one decision. B takes delete on Lighthouse only together with keeping `first-paint` whole.

## Q1 Main build `lighthouse-floor`

**Pick: (a) delete the run, script, browser exception, tests, recovery rows and the `gtm.md` claim.**

- Reason 1: classes 3a keeps a number only when an existing review step reads it. Nothing can read this one. Raw reports go to a temp directory deleted in `finally`. The only file kept is a pass store with `data: null`.
- Reason 2: 85 has no named source (standing design, model-choice line). It came from the satellite default, and named-checks 2a deleted the satellite run.
- Reason 3: the local score measures the build host. One build scored 52, 71 and 81 on a loaded host against 85 on a quiet one.
- `gtm.md:400-402`: delete only the clause "`lighthouse-floor` guards LCP". Keep the instruction that LCP is fixed in the page and never by delaying GTM.
- Cost: no load measurement before deploy. GTM in the head moved mobile LCP from 1.5-1.7 s to 2.8-7.5 s on one site, and nothing in the walk will measure that.
- What still stops the known causes: architecture check 29 (same-site rasters), `FIRST_PAINT_CANDIDATE_MISSING` (responsive candidates on every `<img>`), checks 20 and 21 (fonts).

**Rejected**

- (b) Stop goes, run stays for `finished-site-review`. It adds a reader inside `test-verify`, which is off route. It keeps a 600 s gate slot, a Chrome exception and a pinned dependency for a number the host distorts. Classes 3a foreclosed "every number kept as evidence" (3b).
- (c) Keep the stop with an operator-named floor. No operator number exists and A cannot supply one. It stays a Need. If the operator names one later, it is a new gate (see M1).

**Evidence**

- E1 repo code (H): raw reports in `os.tmpdir()/lighthouse-floor-*`, removed in `finally`. Kept file is `node_modules/.cache/route-verdicts/v1/lighthouse-floor.json`, passes only, `data: null`. `AS/scripts/verify-lighthouse-floor.js:383-401`, `:322`, `SH/libraries/route-verdicts/index.cjs:58,110`. No code outside the skill parses `LIGHTHOUSE_*` lines.
- E2 repo record (B): `learnings/history/2026-10-29-lighthouse-slow-host-signal-misses-load.md:5`, issue #482, scores 52, 71, 81 against 85.
- E3 repo text (H): `AS/subroutines/analytics/gtm.md:396-402`, the LCP range from #786 and the claim line.
- E4 deletion list (H): `AS/scripts/verify-lighthouse-floor.js`. `AS/test/lighthouse-floor.test.ts` and `AS/test/lighthouse-floor/`. Gate entry `AS/verification-gates.json:397-414`. `package.json:129` (`test:lighthouse-floor`) and its name in `framework:verify:rest-d` at `:238`. `H/infrastructure/default-browser-policy.ts:64-68` and `:76`. `H/tests/gate-route-binding-replay.test.ts:131,143`. `AS/subroutines/phases/post-build-gate.md:116`, `:228`, `:305-308`. `.claude/docs/browser-default.md:107-111`.
- E5 primary docs, GoogleChrome/lighthouse `docs/variability.md`, undated, re-opened for B's map: "The median Lighthouse score of 5 runs is twice as stable as 1 run". Thresholds should use aggregates, not single results.
- E6 repo code (H, B grep): speed is read after deploy by the PageSpeed integration (`integrations/pagespeed/commands/collect.ts:217`). Only `workspaces/seo/blueprints/technical-seo-audit.md` and `data-led-pr-campaign.md` name it. No website blueprint does.

**Pitfalls**

- R1 The `lighthouse` 12.8.2 dependency has other users. `workspaces/seo/satellite-network/test/chain-evidence.ts:43-47` resolves `lighthouse/package.json`. The satellite audit spawns `lighthouse` by command name (`test-audit-satellite-network/scripts/audit-core.ts:1716`), possibly from PATH (H, low confidence). Named-checks 2a deletes the satellite run in another chart. Removed by a done-criterion: the `package.json:300` line goes in whichever of the two leaves lands second, and the handoff states the order.
- R2 The replay test holds an ordered script list from a recording. Removed by editing it in the same leaf. If the recording itself names the script, lean-tests' rule decides between trim and re-record.
- R3 The script emits three codes no text documents (`LIGHTHOUSE_NO_ROUTES`, `LIGHTHOUSE_REPORT_MISSING`, `LIGHTHOUSE_SCORE_MISSING`). They go with the script. Named so the leaf does not hunt for their rows.
- R4 The first-screen hole. Removed by the pick itself: Q1 (a) is valid only with Q2 keeping `first-paint` whole.
- R5 `AS/libraries/performance-checklist.md:654-661` tells the reader to `npm install -g @lhci/cli`. That is a second Lighthouse path in skill text and a global install. Off route (lean-skill-text). Removed by naming it at handoff.

**Missing question**

- M1 If the operator names a floor later, which metric and where does it run? B: LCP in milliseconds, median of five, on the deployed URL through the existing PageSpeed integration. Deciding the shape now lets the Need be answered in one reply.
- M2 Order against the satellite Lighthouse deletion (R1).

## Q2 Visual proxies, decided together

**Pick: `first-paint` keep whole. `parity` keep all five parts, layout under two probes. `motion-coverage` nominate under classes 2a with one rendered probe.**

- `first-paint`: both codes are yes/no observations in a real browser, with no score. `FIRST_PAINT_HIDDEN`: a first-viewport candidate hidden with scripts stubbed and shown in the second pass. `FIRST_PAINT_CANDIDATE_MISSING`: an `<img>` whose source is a media-map photo with candidates and none of the smaller candidates wired. After Q1 (a) it is the only rendered check of first-screen delivery. Cost: a 600 s timeout slot, about 2.3 s per route pair. Pass reuse through `route-verdicts` stays, because the gate still stops.
- `parity` layout: an equality against the operator-approved variant, not a similarity score. Per `[data-section]` on `/`: the name exists in dist, and `x` and `width` sit within 1 px at 360 and 1440. `y` and `height` are notes only. The build carries the variant's code, so a width difference means carried CSS did not apply. The operator's named-checks words ask for "real e2e comparison, not just ballparking". No wrong stop is recorded: the 5 fix commits were deadline and polling fixes. Cost: a few page loads in a browser the gate already has open.
- `parity` layout goes instead if either probe is positive (R1, R2). Cutting is preferred over adding an override.
- `parity` trim: `layout-<w>-notes` and `code-selectors-skipped` lines have no reader. Delete them unless the leaf names one.
- `motion-coverage`: it reads `src/` only and infers runtime behaviour from CSS and script source. A working driver written another way flips the answer, which is the 2a rule. `MOTION_DRIVER_UNVERIFIABLE` is the script saying it cannot decide while still exiting 1. That code goes whatever the table says. `MOTION_CONTRACT_DRIFT` matches the kit observer's fixed selector and class, a literal contract, and may stay.
- Rendered probe for the other two codes (`MOTION_TERMINAL_STATE_MISSING`, `MOTION_HIDE_WITHOUT_DRIVER`): on the bench fixture, plant a `[data-animate]` element hidden by CSS with no driver, on an inner page, below the first viewport. Run the kept gates without `motion-coverage`. If nothing fails, the two codes stay until a rendered check sees that defect. If something fails, they go. B expects nothing else to fail.

**Rejected**

- `first-paint` on declared first-screen elements only. No declaration exists. The script selects by a content test over every first-viewport element. A declared list adds an authoring duty and a check that the list is complete, to narrow a stop with no recorded wrong stop.
- `parity`: cut layout now. It removes the only measured comparison against the approved design without evidence that it stops builds wrongly.
- `motion-coverage` keep whole. It keeps a stop on source form and a stop on "cannot verify".
- `motion-coverage` cut without the probe. It may be the only catch for a section that stays invisible below the fold on an inner page.
- Taking every cut together (Lighthouse, narrowed `first-paint`, layout, `motion-coverage`). One rendered visual stop would remain: carried selectors on `/`.

**Evidence**

- E1 repo code (B): candidate selection is `document.querySelectorAll('body, body *')` filtered to the viewport, then direct text, `IMG|VIDEO|PICTURE|SVG`, `data-lcp` or a background image. `AS/scripts/verify-first-paint.js:144-155`.
- E2 repo code (H): hidden means an opacity product of 0 or `visibility` other than `visible` in the ancestor chain, `:114-139`. Image candidates `:389-405`, over every `<img>`, `:179`. Viewports 412x823 and 1440x900, `:32-35`. Serial reads took "about 2.3 s per pair", `:449-451`.
- E3 repo code (B): `WIDTHS = [360, 1440]`, `BOX_TOLERANCE_PX = 1`, layout pushed per width. `AS/scripts/verify-variant-parity.ts:61-62`, `:286-291`. (H): boxes are `getBoundingClientRect()` of `[data-section]`, dist `/` only, `:131-147`, `:259-260`. Scenario status `reviewer-approved` is a note, `:306-309`. Reduced-motion and js-off visibility `:323-336`.
- E4 repo code (H): `AS/scripts/verify-motion-coverage.js:17,32,74` reads `src/`. Codes in `SH/libraries/motion-vocabulary/index.js:945-965`. The emdash entry says "Runs on src, not on the crawl", `EM/verification-gates.json:221`.
- E5 repo text (B): `test-verify/subroutines/verify/finished-site-review.md:69` captures scrolled tiles at 360 and 1440 for looked-at routes only, and each measured JSON carries `section_surfaces` with bounding boxes.
- E6 named practitioner, Marian Kamenistak, DEV, 2026-11-09, from B's map, not re-opened: on an Astro migration he dropped screenshot diffing for computed values read from the live page. Three automated passes still missed 9 bugs a person caught. Supports a measured box check with a model review beside it.
- E7 vendor blog, Vitaly Kuprin, Callstack, 2026-10-08, re-opened for B's map: pixel diff under 2% or the agent inspects the diff image.

**Pitfalls**

- R1 A home page changed on the operator's word after variant approval would fail layout against a stale variant. Removed by a probe before handoff: trace whether any walk path (site annotations, review repair) changes home sections and then reruns `build-verify` without re-approving the variant. If yes, the layout part goes.
- R2 The review may already compare measured boxes (E5). Removed by a probe: read whether `finished-site-review` measures the variant's boxes too. If it does, the layout part is a second implementation of one job (8a) and goes.
- R3 `first-paint` may flag an overlay that scripts reveal in the first viewport, such as a consent banner using opacity or visibility. B's grep of the script found no consent or exemption handling. Removed by a probe: one run on the bench fixture with the kit consent banner on, result recorded.
- R4 The tag test `/^(IMG|VIDEO|PICTURE|SVG)$/` likely misses inline SVG, whose `tagName` is lowercase (H low confidence, not run). A hero that is an inline SVG with no direct text is then not a candidate. Not this chart's fix. Removed by recording it at handoff.
- R5 `SH/libraries/motion-vocabulary` also serves the pitch motion check, which named-checks nominated under 2a. Two leaves on one library. Removed by one owner: this chart's leaf owns the library and both gate entries, and the pitch leaf takes the verdict.

**Missing question**

- M1 `parity` reads `/` only. No question asks whether inner templates should be compared. B: no change, widening adds. Stated so the kept scope is explicit.
- M2 The `motion-coverage` verdict should ride in Q4's member table, not a second operator yes.

## Q3 Text-match branches

**Pick 3.1 lexeme list: ten terms stay a stop, four are removed from the list and go nowhere.**

- Stay: `citation nugget`, `schema guidance`, `schema markup notes`, `developer handoff`, `lorem`, `draft note`, `draft-only`, `note to editor`, `TODO`, `FIXME`.
- Leave: `placeholder`, `component:`, `TBD`, `DRAFT`.
- Rule: a term stays when no client copy could contain it. An exact match of such a term is an exists fact, the kind named-checks 3a keeps.
- Why not evidence: nothing reads the gate's output after a pass, and classes 3a deletes what no review reads. B's rebuttal proposed a recorded choice. That needs a new record check inside the leak gate, and removing is simpler.
- Why the four leave: the walker has no per-term or per-project exception. A false hit can only be fixed by rewording client copy ("date TBD", "draft beer").
- Cost: a real "TBD" or "placeholder" leak on a route the review does not look at ships. What still catches it: writer-side review, and `finished-site-review` on looked-at routes.
- The raw markdown branches stay, subject to M1.

**Pick 3.2 `SECTION_DISCLAIMER_IN_NARRATIVE`: cut, both branches** (the fully parenthesized value and the four phrase substrings), with `AS/test/section-content-purity/` and `.claude/docs/validation.md:56`.

**Pick 3.3 `emdash-queries`: nominate all seven rules in the 2a member table. A rule stays only with a named source.** Changed from B's "keep".

- No rule names a source in the script or in the runtime guide.
- The kit itself shows `FETCH_IN_LOOP` is a form check: its sitemap route uses recursion to keep the loader call out of a loop, naming the rule. Same fetches, different form, different verdict.
- `UNBOUNDED_LISTING` checks only that a property named `limit` exists. `ID_ARRAY_FILTER` resolves only arrays bound in the same file.
- B expects `FETCH_IN_LOOP` and `ID_ARRAY_FILTER` to go, and the API-boundary rules (`CACHE_SET_OUTSIDE_ROUTE`, `LOCALS_DB_READ`, `SITE_SETTINGS_BATCH_READ`) to stay if the emdash plan or SDK docs give their source.
- Cost of a cut: an unbounded listing or per-entry fetch shows only in production at content scale. `emdash-compare` on a fixture cannot see it. This is why B does not cut all seven.

**Rejected**

- Keep all 14 lexemes as a literal contract: four of them are ordinary words.
- Print the four as evidence: no reader.
- Tighten the patterns per word: more matcher code for the same guess.
- `emdash-queries` keep whole: keeps a stop the kit has to write around.
- `emdash-queries` cut by name now: classes 2a needs the table and one yes.

**Evidence**

- E1 repo data (B): the 14 entries, `SH/constants/authoring-lexeme-denylist.json:4-17`. Case-sensitive: `TODO`, `FIXME`, `TBD`, `DRAFT`.
- E2 repo code (H): match is `(?<!\w)term(?!\w)`. No allowlist. Text between tags plus `alt`, `title`, `aria-label`. No visibility test. `SH/libraries/markdown-leak-walker/index.js:19-23`, `:150-190`.
- E3 repo code (H): the disclaimer code, `AS/scripts/lib/composition/section-contract.js:461-486`, phrases at `:216`.
- E4 repo code (H): seven rules "by callee name plus path class", imports never resolved, `AS/scripts/verify-emdash-queries.ts:11-12`, `:61-66`. Limit check `:107-119`. No source comment found.
- E5 repo code (B): `AS/kit/emdash/pattern-emdash-sitemap-route.ts:50-54`, "Recursion keeps the loader call out of any loop or map callback (the query checker's FETCH_IN_LOOP rule)".
- E6 repo text (B): `.claude/workflow/orchestrator/invoke-contract.md:124`, a `lane: script` skill is run by the orchestrator as script calls with no forked worker. Emdash is `lane: script` (`EM/SKILL.md:11`).
- E7 named practitioners, Hamel Husain and Shreya Shankar, evals FAQ, 2026-09-18, from B's map, not re-opened: test with code assertions first, a judge only for what needs judgment.

**Pitfalls**

- R1 `TODO` in capitals is an ordinary Spanish and Portuguese word. Removed by a probe: list the content languages of consumer sites. If any is not English, `TODO` leaves too.
- R2 The gate description lists 8 lexemes and cites an "architecture-compliance Check 13" that does not exist (`AS/verification-gates.json:124`). Removed by correcting it in the same leaf.
- R3 The denylist is a shared constant. Removed by a grep of its readers before the edit, each named in the done-criterion.
- R4 The emdash gates file calls the same leak script. Removed by one leaf owning both files.
- R5 Nothing mechanical catches a real disclaimer inside narrative copy after 3.2. Stated as cost. The writer review owns it.

**Missing question**

- M1 Asterisk footnotes. `bold-leak` and `italic-leak` match `**` and `*text*`. Offer and pricing copy uses `*` and `**` as footnote marks. The only exemption is `(*)` and `[*]` (`markdown-leak-walker/index.js:120-127`), which suggests the problem was met once. The fork asks only about lexemes.
- M2 Who supplies the source for each emdash rule. The script points at "plan D4/N2".

## Q4 `architecture-compliance` and the other mixed gates

**Pick: the classes 2a mechanism as the fork states it, with the groups and the decision rule fixed before any planting.**

- Inventory: 26 numbered checks exist (1-9, 14-23, 25-31). Numbers 10-13 and 24 do not exist. One unnumbered block reads `.render-coverage-report.json` under `--strict`.
- Group delete, no table needed (always ok, classes 1a): 5, 6, 7, and the 5-minute staleness warning in the unnumbered block. Check 7 does nothing at the gate, because the gate passes no `--mockup-path`.
- Group keep (reads dist or records for a fact): 21, 29, 31.
- Group nominated: 1, 2, 3, 4, 8, 9, 14, 15, 16, 17, 18, 19, 20, 22, 23, 25, 26, 27, 28, 30, and the strict report block.
- Decision rule per nominated check: confirm it fires on its planted defect. Disable only that check. Run the build entry, `astro check` and the kept gates.
  - (i) The build or `astro check` fails: a repeat. Cut.
  - (ii) A kept built-output gate fails: cut.
  - (iii) All pass and the built pages work the same: a form check. Cut.
  - (iv) All pass and the built site is broken in a way a fact can state: keep. The row names that fact.
- A second agent decides rows where (iii) and (iv) are unclear. One operator yes on the table.
- B's expectations, not verdicts. Cut: 1 and 4 (the same file-name ban as the agreed `data-granularity` cut), 2, 3, 9, 18. Outcome (i): 14, 15, 28. Outcome (ii): 16, 25, 26, 27, 30. Outcome (iv): 20 (the known case), 22, 8.
- `convert-fit.ts` and check 28: already a fact, not a probe. `convert-fit.ts` loads `HELPER_SPECS` from `helper-loading-check.js`. Cutting check 28 removes its call and summary line in the main script. The module stays as the home of `HELPER_SPECS`.
- Probe before handoff: a repo grep for imports of `dev-build-astro/scripts/lib/architecture/` from outside that folder, and `EM/test/convert-fit.test.ts` green after the cut.
- Other mixed gates use the same table: `composition-coverage` (3.2), `markdown-leak-dist` (3.1), `motion-coverage` (Q2), `emdash-queries` (3.3). The `sitemap-shape` warn lines and `schema-conformance` `SCHEMA_REVIEW` lines have no reader and are deleted without a table.
- Cost: about 20 planted builds on the fixture, no model calls. The table is a record, not a test (signposts 3a, proof-order line).

**Rejected**

- Decide each check by name with the operator: classes 2b, foreclosed.
- Take a survivor list from reading: two slots read the same script and produced different lists (8, 15, 19, 20, 21, 22, 29, 31 against 20, 21, 26, 27, 29, 30, 31).
- Cut every source check at once: check 20 is a known case where the build passes and the page is wrong.

**Evidence**

- E1 repo code (H; checks 16-31 by excerpt, not line by line): the check table. Checks 5 and 6 warn and always return ok, `AS/scripts/lib/architecture/structure-checks.js:226,259`. Check 7 is skipped with no mockup path, `:270-272`. Dist readers: 21 `css-checks.js:237-367`, 29 `raster-image-check.js:96-178`, 31 `footer-offices-check.js:68-73`.
- E2 repo code (B): `EM/scripts/lib/convert-fit.ts:822-824` requires `HELPER_SPECS` from `../../../dev-build-astro/scripts/lib/architecture/helper-loading-check.js`. (H): `:1001` names `phases/version-migration` in a refusal message.
- E3 repo code (H): `AS/scripts/check-extracted-entries.js:94-105` imports `lib/architecture/composition-page-map-resolver.js`. The resolver stays even if checks 16-18 go.
- E4 primary docs, Astro 7.0 to 7.4 release posts, 2026-06-22 to 2026-10-15, from B's map, not re-opened: unclosed tags are compile errors and `astro check` exits 1 on errors. Reason to expect outcome (i) for some source checks.
- E5 other, GitHub issue bradryanbice/hugo-base #4, 2026-09-19, from B's map, not re-opened: a negative fixture proves each gate can fail. Same idea as "fires on its planted defect".

**Pitfalls**

- R1 The script's own lists have drifted. The header says checks 1-26 while `main()` runs to 31. A check 28 failure is counted but has no summary line. The self-test still asserts on removed check 24 (`AS/scripts/verify-astro-architecture.js:7-40`, `:1668-1670`, `:885`) (H). Removed by a done-criterion: each surviving check appears once in `main()`, the header, the summary and the self-test.
- R2 A planted defect proves nothing if the fixture lacks the feature (no Tailwind v4 makes check 19 always ok, no maps path makes 16-18 always ok). Removed by the "fires first" column in the table.
- R3 The open lean-tests leaf `site-build-test-audit` works on tests of the same checks. Removed by a handoff step: this chart hands that leaf the deleted-check list, the classes 4a pattern.
- R4 The script runs from prose with other arguments (`pre-page-gate.md`, no `--strict`, no `--dist-root`). Removed by a table column "needs dist: yes or no" that the runs fork Q3 reads.

**Missing question**

- M1 The unnumbered strict block fails the gate when `.render-coverage-report.json` is missing or not strict. No slot classified it. Who writes that report, and does that step survive?
- M2 `AS/subroutines/phases/font-setup.md:167` and `AS/libraries/prohibitions.md:134,183` also tell the model to run this script. The fork names only the `pre-page-gate.md` call.

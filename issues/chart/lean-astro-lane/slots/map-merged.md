# Opening map, merged (A, B, C, D), 2026-12-05

Sources: slots/map-A.md, map-B.md, map-C.md, map-D.md. Tags name the slots that wrote a line.

## Agreed facts

- 40 blocking gate entries: 23 in `dev-build-astro/verification-gates.json`, 17 in `dev-build-emdash/verification-gates.json`; 15 emdash entries call astro scripts by relative path (A,B,C,D).
- Most repair work is not in the gate list. Of about 299 fix commits on dev-build-astro, about 76 are content extraction and its checkers (B); `check-extracted-entries.js` plus its fixtures is the largest single sink, 102 fix commits (C); file touches are led by `scripts/fixtures` and `test/check-extracted-entries` (A).
- Client runs: `verification-gate` hook stops appear once in the 2026-12-04 census; gates cost in-session fix-rerun work and framework fix rounds, and no per-gate failure record exists (A,B,C,D).
- Kept as objective facts or protections in every map: default-404, h1-meta-content, sitemap-shape (unread warn lines go, B,C,D), page-map, archetype-intent, nav-closure, href-gate, consent-lifecycle, analytics-id-presence, form-declarations, csp-freshness, schema-conformance (unread review lines go, B,C,D), script-execution, metadata-boundary (P11, B,C,D), emdash-seed, emdash-compare (A,B,C,D).
- Cut: `data-granularity` in both files (shape check plus a 200 KB budget the script no longer enforces) (A,B,C,D).
- Cut: `SECTION_DISCLAIMER_IN_NARRATIVE` phrase match inside composition-coverage; the rest of composition-coverage stays (A,B,C,D).
- `architecture-compliance` is split by branch: objective built-output checks stay, source-shape and byte-copy checks are nominated under classes 2a, info checks 5 and 7 go (A,B,C,D). C names 8 survivors (8, 15, 19, 20, 21, 22, 29, 31); B names 20, 21, 26, 27, 29, 30, 31 and moves 16 to built output or drops it. C: probe `dev-build-emdash/scripts/lib/convert-fit.ts` before cutting 18, 26, 27, 28.
- `lighthouse-floor` loses its stop: 85 has no source (came from the satellite default, B), best-of-three admits noise (B,C), Google's variability doc says use the median of several runs (B) (A,B,C,D).
- Built-output gates run twice per walk: `page-assembly-finalize` and `build-verify` both run `phases/build-verify` and `phases/post-build-gate` with 20 gates, one phase apart (B,C; D "one execution at the real build boundary").
- Emdash gates bind `phases: ["development"]`, which matches no emdash phase; they run only through `dev-build-emdash/scripts/run-gates.ts`, which skips a missing script (B,C,D).
- Shadow thresholds in skill text, outside the gates file: components >= 0.8 x mockup sections (`pre-page-gate.md`), >= 95% mockup coverage (`build-verify.md` Step 4), a second Lighthouse description, a PASS/FAIL template, `## Final Verification` fix-rerun loop with no cap (B,D).
- `finalize/coverage.md` `#### Offer lane` already has the evidence pattern: checker prints EVIDENCE, the model records `EVIDENCE-CHOICE` with reason (B,D).
- `test-verify` `verify/finished-site-review.md` is the existing reader of visual evidence (360/1440 captures against the approved design); it reads no Lighthouse score today and a settled screenshot cannot prove first paint (B,C,D).
- `state-machine.json` has no reader (B,C).
- X8 script page assembly: rejected; the model assembles, scripts only check facts (A,B by omission,C,D).
- Bench (S6): the job is route `build-verify` on a small committed fixture site (B,C,D); A proposed a page-assembly unit and takes build-verify instead. B adds one planted fixable defect; C reuses `test/mpa-navigation`, `claude-opus-5-5` medium; 5 runs before, 5 after.

## Where slots differ

- X1 Lighthouse run after the stop goes: keep the run once per walk, write score and LCP to a file read by finished-site-review (A,B); delete the run, its script and browser exception, since no review reads it and a run kept only to print a number is a cost (C,D). B adds O4: an operator-named floor would be a sourced stop.
- X2 Visual proxies. `parity`: keep, operator decides the 1 px layout part (B); cut the 1 px layout diff, keep selector, motion-scenario, reduced-motion and js-off checks (C,D); open (A). `first-paint`: keep (A,B,C); cut the broad stop, keep only explicitly required first-screen elements (D). `motion-coverage`: keep (A,C); nominate the source-form check under 2a with a rendered probe (B,D).
- X3 Content extraction direction. B: the website lane's scripted derivation (`derive.ts`, `item-grammar.ts`) parses prose by grammar and keeps breaking; the model should extract and a script checks facts, after a measuring leaf (FG1, FG2). C: trim `check-extracted-entries.js` to facts (file, required keys, placeholders, references), delete heuristic matchers and their 775 fixtures; maybe move the offer lane onto `derive-page-data.ts`. D: reuse existing derivation for already-decided families, model owns interpretation. Opposite directions on which implementation stays.
- X4 `verify-mockup-fidelity.js --strict`: classify by branch and register survivors in the gates file or delete (B, "no gate script callable only from prose"); trim to `_component-map.json` schema plus every `comp-*` maps to a file (C); move fidelity judgment to the reviewer (D).
- X5 The `default` route and `whole-skill-default.md` (1,302 lines, no blueprint calls it, restates four gate subroutines with drift): replace with a `routes:` entry listing the phased subroutines and delete the file (B); keep, slim in lean-skill-text (C); cut its duplicate vetoes here (D).
- X6 Worker gate loop: round cap 3, advance reuses a passed run from the same visit (B only).
- X7 `emdash-queries`: keep (B,C); cut name and loop inference, keep proven API limits (D).
- X8 `markdown-leak-dist` lexeme list (`placeholder`, `DRAFT`, `TBD`): cut as a stop, lines become reviewer evidence (B); keep, tighten (C); keep the P11 leak branch, separate ordinary prose (D); keep as fixed literal contract (A).
- X9 Unrouted subroutines (`version-migration`, `build-mockup`, `mockup-analysis`) and `verify-nonindexable-archetypes.js`: probe consumers on GitHub, delete with a restore tag if unused (C; `convert-fit.ts` names version-migration); B lists the script as self-test only.
- X10 Gate failures on shipped client builds as a probe in the first leaf (B R2) vs no prevalence claims, inspect consumers only when a deletion depends on absence (D F1).

## Pitfalls (merged)

- Removing the gate entry leaves a shadow halt in skill text (D R1, B J1-J5): the cut includes every skill-text rerun line and default-route twin.
- Evidence nobody reads is a deleted check with extra cost (B R4, C, D): each evidence output names its reader.
- Emdash breaks when a shared astro script is cut or moved (B R6, C, D R2): one leaf owns each shared script in both files; emdash-compare green.
- Gate membership tests pin the list (`gate-route-binding-replay.test.ts`, `gate-route-binding-live-list.test.ts`, `verification-gates.test.ts`, emdash `run-gates.test.ts` literal `17 pass`) (B R5): changed in the same leaf.
- 3a library-header migration edits the same files (SKILL.md `context_loading`, subroutines, `kit/ownership-record.md`) (B R8, C fog, D D6): order or one owner.
- Released deletions reach consumers (B R9, C): GitHub code search of consumers for removed script names; one clear message (7a).
- Bench measures bypass or noise (B R10, D R5): same inputs, pinned binary, planted defect, range and count.
- `route-verdicts` cache could serve a stale pass to a gate that became evidence (B R12).

## Fog (merged)

- Whether `declare-forms.ts` reads `dist/` or `.page-map.json` (C): decides whether `page-assembly-finalize` still needs a plain build.
- How much of the extraction hotspot is the script lane vs the offer-lane checker; whether `development-data-extraction` closes on a zero-unit manifest (B FG1, FG2).
- What reads `thin-state`'s marker: C says `test-verify/scripts/run-site-...`; B asks.
- Who invokes the emdash runner once gates bind to a route, given emdash is `lane: script` (B, C).

## Off route (agreed)

- `libraries:` headers, loader, ownership table, prose shortening: lean-skill-text / lean-batch-context (A,B,C,D).
- When advance runs gates, cross-attempt reuse: lean-walk-control (A,B,C,D).
- Test and fixture trim beyond tests of cut checks: lean-tests (A,B,C,D).
- Phase list changes, merging forms-declaration and build-verify: lean-website-blueprint (B,C,D).
- emdash start flakes: emdash-start-flakes; browser owner: blepsis-browser-owner (A,B,C,D).
- `finished-site-review` internals: lean-check-classes named-checks (B,D).

## Needs (merged)

- Lighthouse: an operator-named floor only if the operator wants a hard performance stop (B NB1, C). Under semi-autopilot A cannot supply a number (standing design model-choice line); without operator words the stop goes.
- One operator yes on the classes 2a member table at handoff (B,D) — already the classes 2a mechanism.
- Paid bench runs: 10 to 20 against cap 70, wait past 100 (B,C,D).
- N5 for shipped deletions under dev-build-astro (C): signposts-semi 7a answered N5 for the session (one clear message for removed parts).
- Leaf dispatch waits for the operator's akrogon merge word (C).

## After rebuttals (A, 2026-12-05)

Rebuttals: map-rebuttal-B.md, -C.md, -D.md. A fact check by Haiku (Explore, cited path:line, spot-checked by A where a pick rests on it) closed four fog items.

Corrections:
- E1 Extraction fix count: 102 counted per-file touches (C, corrected by C). Unique fix commits since 2026-10-03: `check-extracted-entries.js` + its tests 33 to 41 (B 41, C 33, Haiku 31 on the script); derivation (`extract-template-family.ts`, `lib/page-data/`) 28, 16 of them in the week derivation landed (B).
- E2 The website lane moved to scripted derivation on 2026-11-24/25 (B: `derive.ts`, `derive-page-data.ts` added). `check-extracted-entries.js` runs only on the offer lane (`subroutines/phases/content-extraction.md` "Offer/batch lane only"; `finalize/coverage.md` `#### Offer lane`) (B, Haiku). The website `development-data-extraction` phase closes on an empty manifest (`prep/compute-content-batch-assignments.md` writes `units: []`), which lean-walk-control advance 2a already admits (C, Haiku).
- E3 `declare-forms.ts` reads only `form-keys.yaml`, the Formspark receipt, `forms.yaml` and `offers.yaml`, never `dist/` or `.page-map.json` (C, Haiku). Fog closed: `page-assembly-finalize` needs no gate run for forms. Prose conflict found by Haiku: `finalize/page-assembly-finalize.md` says `forms.yaml` feeds the CSP compile before the build, `phases/post-build-gate.md` says it does not exist yet; `build-entry.ts` has no `forms.yaml` reference. Low confidence; the leaf traces it.
- E4 `thin-state` has readers: `_shared/libraries/page-measure.mjs` extracts `data-state`, `_shared/libraries/finished-site-review/site-capture.ts` reads it into the capture signature (C, Haiku). Keep `thin-state` (A,B,C,D).
- E5 Architecture check 6 always returns ok (C): goes with 5 and 7. Check 28's module is imported by `dev-build-emdash/scripts/lib/convert-fit.ts` (B): cutting 28 keeps or moves the module. `verify-astro-architecture.js` also runs from prose in `pre-page-gate.md`, pinned by `one-gate-path.test.ts` (B M2).
- E6 `metadata-boundary` P11 tag is C,D; B called it a protection under signposts 7a. `sitemap-shape` warn-line cut is C,D. X8 page-assembly rejection: B now agrees. D: scripts may still write fully determined output (`derive-page-data.ts`, named template families).
- E7 `state-machine.json`'s only code reader is dead `validate-state-transition.ts` (lean-walk-control off route) (C).
- E8 Per-gate run records exist (`verification-gates.ts` `recordGateRun`); what is missing is a client series (D).
- E9 Gate eligibility is 20 shared IDs at `page-assembly-finalize` and those plus `form-declarations`, `csp-freshness`, `parity` at `build-verify`; this is binding, not measured execution in every walk (D).
- E10 `finished-site-review` is a `test-verify` surface; lean-check-classes named-checks covers the satellite variety review, not it (C,D). Off route also names astro-output-gates (check 29) and browser-gate-cost (Lighthouse sampling, `route-verdicts`) (B).
- E11 Emdash gate running also has a hook-side executor (`hooks/scripts/run-verification-gates.ts`, `posttool/skill-completion.ts`) besides `run-gates.ts`; `spine.ts` has no caller outside tests (Haiku).

Positions after rebuttals:
- X1 Lighthouse: delete the run, script, browser exception, tests and recovery rows (B,C,D; A joins: no existing reader, classes 3a). The `gtm.md` "lighthouse-floor guards LCP" line becomes false and goes (B M4). An operator-named floor stays a Need.
- X2 `first-paint` keep (A,B,C); D narrows. B M3: cutting both Lighthouse and first-paint leaves no first-screen check. `parity` 1 px layout diff: cut (C,D), keep (B). `motion-coverage`: nominate source analysis under 2a with a rendered probe (B,C,D).
- X3 Converged (B,C, D narrower): trim `check-extracted-entries.js` to facts on the offer lane; website derivation stays; model extraction for interpretation is a later measured question, not this chart's change.
- X4 Converged (B,C): `verify-mockup-fidelity.js` keeps component-map schema and every `comp-*` maps to a file; register on a route or delete; no stop callable only from prose. D: model judges likeness, recorded in the existing fidelity/build report before layouts.
- X5 Converged (B,C,D): `default` stays callable as a `routes:` list of phased subroutines; `whole-skill-default.md` deleted once inputs, outputs, order and side effects are mapped (D). B: packet-size proof.
- X6 Round cap 3: B withdrew (no source), C adopts (cites an Anthropic engineering post, 2026-11-16, not re-opened by A), D against (one authoritative run on the final build). Open.
- X7 `emdash-queries`: cut import-blind name heuristics, keep proven SDK limits (C,D); B keep, fine with a trim on a shown false hit.
- X8 Lexeme list: keep raw markdown and unambiguous authoring tokens as a stop; ordinary words (`placeholder`, `component:`; B adds `TBD`, `DRAFT`) leave the stop (B,C,D). Where they go (record choice vs remove) differs.
- X9 Delete `verify-nonindexable-archetypes.js`; GitHub consumer search before cutting `version-migration`, `build-mockup`, `mockup-analysis` (B,C,D).
- X10 No shipped-build probe (B,C,D).

Missed forks raised: emdash runner and whether protections run before export (B M1, C 1, D M1); prose call sites of gate scripts (B M2); shadow thresholds deleted in the same leaf as the gate cuts (C 2); bench fixture clean vs planted defect (C 3); who records visual judgment on a direct build with no later review (D M2).

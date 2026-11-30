# Plan: excerpt-allowlist-names

Worktree `/home/ivan/.akrogon/worktrees/framework/excerpt-allowlist-names`, base `1ff8da8f28`. Run mode: serial-solo. The signature change in `content-weaver-contract.ts` cannot land green without its four callers moving in the same commit (their tests compile against the changed signature), so the product work is one atomic unit, and the re-record and refresh units follow it by prerequisite; every wave holds exactly one unit, so slot A implements inline with no workers.

## Read first

- `brief.md`, `design.md`, `readiness.yaml` (grants[0], proofs) in this leaf folder.
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`: `runEntries` (line ~1305), `PROPER_NOUN_RUN`, `buildPageProperNounAllowlist` (~1430), `unknownProperNouns`/`unknownProperNoun` (~1465), `sourcedProperNouns` (stays unchanged).
- `.claude/skills/write-satellite-content/scripts/page-brief.ts` `pageBriefAllowlist` (line 61); `assemble-page.ts` allowlist union (~line 355) and the duplicate `topicPublishers` spread; `verify-network.ts` `checkPage` (~line 631) and `repairBrief` (repair briefs rebuild through the same `pageBrief` construction); `home-display.ts` (line 75).
- `.claude/skills/arch-discover-providers/scripts/topic-facts.ts` `TopicFact`/`TopicFactsPage` shapes.
- Tests: `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` lines 1050-1074 (merge/sort/publisher tests), 1224-1256 (page-noun-builder named inputs); `assemble-page.test.ts` `topic-facts assembly` (~2520); `verify-network.test.ts` `topic-facts verify` (~6150) and harness `writeTopicFacts`/`writeTopicBrief`/`writeEvidence`; `prepare-briefs-live-plan.test.ts` (whole file, two pipeline tests).
- `.claude/skills/write-satellite-content/SKILL.md` line 123 (allowlist sources sentence).
- `.claude/workspaces/seo/satellite-network/test/fixture-network/README.md` (table of recorded inputs, line 66 re-record route) and `00-network/topic-facts-judgments.json` (all 45 excerpts).
- `.claude/workflow/scripts/record-fixture-weave.ts` usage block and GRANT literal; `issues/closed/about-reason-own-words/about-reason-own-words/plan.md` D4-D9 + `implementation/report.md` for the re-record/re-render/expectations cascade precedent (that leaf's exact route, cost 4.48 USD, 21 min for 8 units over 4 sites).
- `learnings/LESSONS.md`: 2026-09-13 leaf artifacts belong to the registered checkout's issues tree (this file lives there, not in the worktree); 2026-09-13 `bun test` needs the `./` path prefix; 2026-09-13 a repo-wide check red at baseline is unverifiable (all proofs here use suite-scoped commands); 2026-09-29 new-kind frozen mirror sync (every shipped expectation version may re-record when fixture content moves); 2026-10-26 shared-detector input preparation (each caller's normalization traced before claiming one check).
- `docs/reference-index.md` (the configured `grounding.index` top file from `issues/config.yaml`).

## Decisions

- **D1 `excerptProperNouns` algorithm** (locked design text plus the two readings this plan must pin; both marked corr in the design or decided here under "implementation choices"):
  1. Split the excerpt on the delimiters `, ; ( ) [ ]`. Within each segment, maximal runs of capitalized whitespace tokens are found: a token joins a run when its first character is an uppercase ASCII letter. ASCII deliberately: `PROPER_NOUN_RUN` is ASCII-bounded, and fixture and capture text in scope is ASCII.
  2. Skip rule, run-initial only (A's reading, recorded here as an implementation choice the design leaves open): a token is skipped only when it is the first token of its maximal run, it follows the excerpt start or `. ! ?` (the raw character before the token in the whole excerpt, across segment boundaries), and it is plain Title-case under the design's enumeration: no `®™℠` mark, no internal capital, no digit, no colon, checked on the raw token before any stripping. Equivalently `/^[A-Z][a-z]*$/` plus allowed hyphen/apostrophe/word characters: `P-trap`-shaped tokens are plain under the enumeration (no mark, no internal capital, no digit, no colon) and are skipped at a sentence opening but kept mid-sentence, exactly the positional treatment the skip rule buys. The skip drops that one token; the remainder of the run is re-evaluated as a run: two or more tokens still emit their sub-runs, and a one-token remainder emits its token. Evidence for the remainder reading: without it "The Roto-Rooter jingle" yields nothing and no fixture brief moves, contradicting the design's own example (`roto-rooter-jingle-turns-67` gains "Roto-Rooter"); the design's "[corr]" line demands it.
  3. Entries: a one-token run (or remainder) contributes its token stripped: every `®™℠` mark removed and edge non-alphanumerics trimmed, exactly `runEntries`' edge trim shape. A multi-token run contributes its contiguous sub-runs of two or more tokens with marks removed and edge punctuation trimmed, never its tokens one by one. Empty strings after stripping are dropped.
  4. Stated limitation (open, preserved): sentence detection is raw-character-based, so a capitalized abbreviation ending `.` inside an excerpt ("Dr. Vaidehi") reads as a sentence boundary. Because the skip is run-initial only, the mid-run token after such an abbreviation is never dropped, but the abbreviation token itself ("Dr.") does enter as a single-token entry when mid-excerpt. No fixture excerpt and no pinned case carries this shape; recording it here rather than building an abbreviation lexicon.
  5. `runEntries` is untouched (provider fact claims and dilutor titles keep verbatim-plus-trimmed two-token-minimum sub-runs; the "GLP-1, IV" case stays). The scan side (`unknownProperNouns`) is untouched; an allowlist entry "Juvederm" erases "Juvederm®" because erasure is alphanumeric-boundary based and `®` is not alphanumeric (verified in a `bun -e` probe at planning: `(?<![A-Za-z0-9])Juvederm(?![A-Za-z0-9])` matches inside "Juvederm®").
- **D2 Signature and call sites.** `buildPageProperNounAllowlist(siteAllowlist, title, page, facts: { publisher: string; excerpt: string }[] = [], named?)` per the design's literal interface. For each fact: `fact.publisher` joins verbatim (preserving the old `extra` behavior exactly) and `excerptProperNouns(fact.excerpt)` joins stripped. Callers:
  - `page-brief.ts` `pageBriefAllowlist` passes `factsEntry?.facts ?? []` in place of `.map((fact) => fact.publisher)`.
  - `verify-network.ts` `checkPage` passes `factsEntry?.facts ?? []`. Repair briefs need no second edit: they rebuild through `pageBrief` (line 2434), which uses the same `pageBriefAllowlist`.
  - `assemble-page.ts` passes `brief.topic_facts ?? []` and the bare `topicPublishers` spread in the union is deleted; the baked `brief.proper_noun_allowlist` and the `buildReviewProperNounAllowlist` union lines are untouched.
  - `home-display.ts` passes `[]` byte-for-byte as today (home pages carry no topic facts).
- **D3 Test rewrites the design locks.** The `extra`-string tests become fact records, never deleted: in `content-weaver-contract.test.ts` the "unions supplied fact publishers" test passes `[{ publisher: 'Centers for Disease Control and Prevention', excerpt: 'A fixture fact excerpt.' }]`; in `prepare-briefs-live-plan.test.ts` the D6c recomputation passes `brief.topic_facts ?? []` (whole records) instead of publisher strings. The publisher presence assertions in both files stay as-is since publishers still join verbatim.
- **D4 Moved fixture set and re-record.** Computing the extraction over the committed fixture judgments and diffing against each committed brief's allowlist (scratch scan at planning, logic mirrored in the planner's Python reference and re-derived at implementation) gives exactly these pages with new allowlist entries:
  - `site-1/roto-rooter-jingle-turns-67`: `Roto-Rooter` (after skipping "The")
  - `site-4/corrales`: `Sandoval County`
  - `site-4/bosque-farms`: `Farms`, `Valencia County`
  - `site-4/torrance-county`: `County`, `New Mexico`
  - `site-4/how-do-i-prevent-a-smelly-kitchen-sink`: `P-trap`
  - `site-4/what-to-do-if-kitchen-sink-is-leaking-from-the-faucet-base`: `O-ring`
  (`site-4/water-heaters` does not move: "Tank-style" is plain under D1.2's enumeration and opens the excerpt, so it is skipped. `Albuquerque` is extracted on `corrales` but already allowlisted.) Note for review: the design's parenthetical said "4 of 45 excerpts"; the faithful scan at planning found 6 of 45. The design text is not edited; this plan's enumeration is authoritative for the units.
  One recorder invocation under grants[0], exact command:
  `akrogon run-check --name u2-record-units -- bun .claude/workflow/scripts/record-fixture-weave.ts --grant "fixture-weave re-record under the 2026-11-11 operator grant" --units site-1/roto-rooter-jingle-turns-67,site-4/corrales,site-4/bosque-farms,site-4/torrance-county,site-4/how-do-i-prevent-a-smelly-kitchen-sink,site-4/what-to-do-if-kitchen-sink-is-leaking-from-the-faucet-base --max-sessions 16`.
  Sizing: about-reason-own-words used 16 for 8 units over 4 sites (12 sessions consumed, cost 4.48 USD, 21 minutes green: `check u2-record-l1` in timings.jsonl); this leaf names 6 units over 2 sites, so 16 sessions is the planned count plus spare. No minute parameter exists on the script; the session count is the only paid bound. One invocation only; a failure takes the retry rule in lifecycle-rules (a red caused by product behavior never reruns paid), and a second invocation of the same units after a budget or infrastructure stop is the only reuse, never beyond the 16-session bound per invocation.
  Byte-identity of the two pinned baselines was verified at planning against the real committed excerpts: the client-voice-spine Summit seed's only excerpt is "Falls are a threat to the health of older adults ..." (all-capital tokens open sentences and skip; nothing mid-sentence — no entries) and the page-brief-baseline fixture's only excerpt is "A fixture fact excerpt." (criterion-2's own nothing case), so neither prep output moves and both byte tests pass unedited.
  The homepage-chain seed needs no sync: its `04-content/briefs/` carries only `contact`, `awards-and-recognition` (site-1) and `contact`, `licensed-bonded-and-insured` (site-2) — none of which gains entries, and its pages are not inputs to any brief comparison. Its verbatim-copy provenance is preserved because the seed is consumed whole by copy steps, and the re-recorded units' pages/evidence/manifest land inside the copied tree; if the homepage-chain spine tests go red on the moved bytes, the implementer re-copies the six units' `04-content` outputs verbatim per PROVENANCE.md step 4 in the same commit as the re-render (traced consumer, not a new rule).
- **D5 Refresh after re-record.** Identical to about-reason D6/D7/D9: re-render site-1..site-4 `07-build` through `renderSites` at recorded renderer `1.11.3` and frozen time `2026-05-10T12:00:00.000Z` with each site's committed chrome input; run `bun run test:renderer-expectations` and re-record only moved versions with `record-expectations.ts --record <v>`; update fixture-network/README.md line 66 to name this leaf's six units. All shipped expectation versions may move (lesson 2026-09-29).
- **D6 Doc line.** `.claude/skills/write-satellite-content/SKILL.md` line 123 gains the excerpt source in its allowlist enumeration ("names printed inside the page's `topic_facts` excerpts" beside the publishers), the only human doc sentence describing the changed surface. `kit/quickref.md` stays untouched per the design.
- **D7 Model-choice reading.** Nothing in this leaf is a model choice: excerpt extraction and the skip rule are mechanical with one right answer per case (design Interpretation). The re-recorded writer sessions produce model output, but no done-criterion tests their wording; their function checks are the recorder's own exit-0, `recording-meta.json` schema fields (grant, model, sessions, cost, revision non-blank), and the fixture-network suite green.

## Interfaces

- `excerptProperNouns(excerpt: string): string[]` exported beside `runEntries` in `content-weaver-contract.ts` (sorted longest-first for deterministic output inside the builder's set union; the builder re-sorts anyway).
- `buildPageProperNounAllowlist(siteAllowlist: string[], title: string, page: { city?: string; geo_scope?: string }, facts: { publisher: string; excerpt: string }[] = [], named?: { dilutors?: { url: string; title: string }[]; citations?: { url: string; title: string; publisher?: string }[]; regions?: string[] }): string[]` — drops the `extra: string[]` meaning of parameter four.
- Recorder CLI as in D4. It writes named units' `04-content/{briefs,bodies,pages,evidence,weave-manifest.json,refusals*.json/md,recording-meta.json}` inside the scratch consumer and copies them back byte for byte; unnamed units stay byte-identical.
- `renderSites(networkId, siteIds?, { frozen_time_iso, audit_evidence_dir })` rewrites `07-build/build-record.json`; `record-expectations.ts --record <v>` rewrites `renderer-expectations/<v>.json`.

## Units and waves

- **W1/U1 Contract helper, signature and callers.** Owns `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` (`excerptProperNouns`, builder parameter), `scripts/page-brief.ts`, `scripts/assemble-page.ts`, `scripts/verify-network.ts`, `scripts/home-display.ts` (only if the positional `[]` needs re-typing; byte-compatible expected), `.claude/skills/write-satellite-content/SKILL.md` line 123. Shared test resource: none. Prerequisite: none. Atomic because the callers' tests compile against the changed signature.
- **W2/U2 Weave re-record.** Owns `.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/04-content/**` and `sites/site-4/04-content/**` (written only by the recorder, plus the possible homepage-chain re-copy under D4). Shared test resource: the paid grant and the committed fixture tree. Prerequisite: U1 committed (the recorder builds its scratch consumer from committed HEAD).
- **W3/U3 Refresh and docs.** Owns `fixture-network/sites/site-{1..4}/07-build/**`, moved `renderer-expectations/*.json`, `fixture-network/README.md` line 66. Shared test resource: the fixture tree. Prerequisite: U2 committed.

Restart boundaries (slow-run leaf): (a) the U1 commit; (b) the recorder invocation, all-or-nothing and committed right after exit 0; (c) the `07-build` re-render, deterministic and rerunnable; (d) each `--record <v>`.

Docs affected: agent+human doc `.claude/skills/write-satellite-content/SKILL.md` (line 123, U1) and human doc `fixture-network/README.md` (line 66, U3). No other doc is affected; `kit/quickref.md` is explicitly untouched.

## Grant and count lines

- grants[0] (standing 3b, 2026-11-23): covers `record-fixture-weave.ts` with the literal the script hardcodes, `--units` scoped to units whose committed brief the plan finds bound to a recording, through `akrogon run-check`, on the logged-in claude account. All six named units have writer-session recordings (every fixture-network `04-content` page unit is recorded model output; each site's `recording-meta.json` names units), so each is in scope.
- Prior use under this leaf: zero invocations; charting ran no session (readiness.yaml proofs).
- The implementer writes one count line per launch in `implementation/report.md` (grant entry, bound, count so far, unit), completing it after the run with outcome, cycle ID, session IDs, cost and cleanup.
- `akrogon status excerpt-allowlist-names` shows no `Missing:` lines; `readiness.yaml` `inputs` is empty; the design names no credential variable. The claude CLI login is the grant's credential and is used in place.

## Criteria, observations and proofs

### C1 Excerpt names pass the scan (brief criterion 1)

- Boundary: `unknownProperNoun` with the builder's allowlist over the #922 fact, unit level in `content-weaver-contract.test.ts`.
- Before: "Juvederm, Restylane" rejects assembly (#922); the allowlist never reads excerpts.
- After: the four pass strings yield `null`; "Invented Health Group" yields itself.
- Product failure caught: a page unable to print the brands its own fact names.
- Proof: `akrogon run-check --name c1-c2-excerpt-nouns -- bun test --isolate ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` green at implement end. Size: seconds. Rerun trigger: any edit to the contract or the scan. New test `excerpt-sourced page nouns` in that file, committed before product code; red evidence below.
- Conditions checked (trace: excerpt text is made in `topic-facts.ts --freeze`, carried verbatim through `topic-facts.json` and the brief's `topic_facts` into `excerptProperNouns` at prep/assembly/verify; last use is erasure inside `unknownProperNouns`):
  - "verified verbatim": the excerpt bytes are never re-shaped before extraction. Traced reason it cannot break: the freeze binds excerpts to captures and the brief copies records whole (asserted by existing `prepare-briefs-live-plan` topic_facts equality); the helper reads `fact.excerpt` directly. No case.
  - "erases longest-first with alphanumeric boundaries": `unknownProperNouns` already sorts and erases longest-first; the boundary behavior for marks is the `bun -e` probe in D1.5. Existing tests cover the scan; no new case.

### C2 The skip rule holds exactly (brief criterion 2)

- Boundary: same as C1.
- Cases and their expected results, each one line in the committed test:
  1. "A fixture fact excerpt." adds no entry — red before the change because extraction is missing, and would wrongly gain entries under any no-skip implementation.
  2. "The American Academy of Dermatology" yields "American Academy" and not "The"; "American Clinic" still fails the scan.
  3. "Juvederm® is" / "Nd:YAG is" openers are kept (as "Juvederm", "Nd:YAG").
  4. "Juvederm Institute" passes the scan (stated limit: excerpt token plus one invented word).
  5. Excerpt opening "Juvederm is a filler": "Both Juvederm" still fails (stated limit: skip is positional).
- Proof: same command as C1. Size: seconds. New cases inside the same `excerpt-sourced page nouns` describe.
- Conditions checked:
  - "skip drops that one token, never the run after it": case 2 asserts the sub-run present and "The" absent in one fixture. Case: the committed test itself. Red shown at planning by a temporary violating edit — see red evidence.
  - "never its tokens one by one": the "American Clinic" leg of case 2 fails red only when tokens list one by one. Red shown at planning by the same violating edit.
  - "checked before marks are stripped": case 3 reds when strip-then-check order is used. Red shown at planning by the same violating edit.
  - "positional": case 5 reds when the skip is absent. Same violating edit.

### C3 Prep, assembly and verify build one allowlist (brief criterion 3)

- Boundary: assembly CLI in-process (`assemble-page.test.ts`), verify CLI in-process (`verify-network.test.ts`), prep recomputation over the live pipeline (`prepare-briefs-live-plan.test.ts`).
- New cases: assembly — body repeating "Juvederm, Restylane and Perlane" against a `topic_facts` fact with the #922 excerpt assembles clean, and the same body plus "Invented Health Group" fails `unknown_proper_noun`. Verify — a page whose body repeats the excerpt brands produces no `unknown_proper_noun` repair item, and the same body naming "Invented Health Group" produces one. Live-plan — the D6c recomputation rewritten to pass `brief.topic_facts ?? []` whole, equality asserted for every brief.
- Proof: `akrogon run-check --name c3-assembly-verify -- bun test --isolate ./.claude/skills/write-satellite-content/test/assemble-page.test.ts ./.claude/skills/write-satellite-content/test/verify-network.test.ts` and `akrogon run-check --name c3-live-plan -- bun test --isolate ./.claude/skills/write-satellite-content/test/prepare-briefs-live-plan.test.ts` green at implement end. Size: assembly/verify seconds-to-minutes, live-plan minutes. Rerun trigger: any edit to the builder, the four call sites or the brief schema.
- Conditions checked:
  - "from one allowlist": all three consumers call the same builder over the same facts. Traced: prep briefs carry the baked list; assembly unions baked plus rebuilt (superset-consistent because the same inputs produce the same entries); verify rebuilds. The D6c equality test proves prep equals the verify recomputation over the real pipeline; assembly-side drift cannot exist because assembly's scan reads the union and the union contains the rebuilt list. No case beyond D6c.
  - "briefs prepared before this leaf pass assembly without re-prep" (design consumer line): assembly unions `brief.proper_noun_allowlist` (baked, with entries) with the rebuilt list from live `topic_facts`, so a brief baked by either generation passes. Existing assembly tests with `topic_facts` briefs exercise the pre-leaf shape (their briefs carry publisher-only allowlists) and stay green.

### C4 Recorded briefs byte-identical; fixture briefs regenerated (brief criterion 4)

- Boundary: committed fixtures.
- Proof parts:
  1. `akrogon run-check --name c4-baseline-byte -- bun test --isolate ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` — the `page-brief byte baseline` test passes unedited. Size: minutes.
  2. `akrogon run-check --name c4-spine -- bun test --isolate ./.claude/hooks/tests/client-voice-spine.test.ts` passes unedited. Size: minutes.
  3. `akrogon run-check --name c4-fixture-network -- bun run test:satellite-fixture-network` green after the re-record and refresh. Size: minutes (75s-bound suite). Rerun trigger: any change under `04-content`, `07-build` or the renderer expectations.
  4. `akrogon run-check --name c4-homepage-chain -- bun test --isolate ./.claude/workspaces/seo/satellite-network/test/homepage-chain-spine.test.ts` green; if red on moved bytes, the D4 re-copy lands first. Size: minutes.
- "Match what prep now writes": the recorder copies back the byte-exact prep output of the scratch consumer running this leaf's committed head; traced reason it cannot break: the recorder's only copy path for `04-content/briefs/<slug>.json` is `copyIfExists` of the consumer's prep-written file (record-fixture-weave.ts line ~1026), there is no edit step, and criterion-4's tests then consume the committed tree. The implementer additionally diffs each moved brief's `proper_noun_allowlist` against the D4 enumeration before committing the recording.
- "Re-recorded never hand-patched": process proof — the kept run-check log of the D4 command at exit 0, `recording-meta.json` naming this leaf head's revision, and the diff of the fixture commit showing only recorder-written paths. The implementer records both in `implementation/report.md`.
- No new test machinery: every proof command above is an existing runner.
- Note: criterion 4 needs no fail-first test written by this leaf; its proofs are existing suites plus the recorder run. The two byte baselines' non-movement is proven at planning by the excerpt scan (D4) and at implement end by parts 1-2 green unedited.

## Red evidence at planning

All reds demonstrated through `akrogon run-check` at planning before the test commit `e5bddaa91a` (test files only, product code absent). Log paths under `implementation/`.

### c1-c2 natural red — missing extraction, tests calling the builder with fact records

`check c1-c2-natural-red: 1` — implementation/check-c1-c2-natural-red-1795907819444-304213.log — `77 pass / 11 fail`. All eleven new and rewritten tests fail because the builder reads `extra` strings and never the excerpt:

```
(fail) page proper-noun allowlist unions supplied fact publishers [3.61ms]
(fail) excerpt-sourced page nouns > prose "Juvederm, Restylane and Perlane" passes the scan over the #922 excerpt [0.34ms]
(fail) excerpt-sourced page nouns > prose "Juvederm®, Restylane®" passes the scan over the #922 excerpt [0.11ms]
(fail) excerpt-sourced page nouns > prose "Restylane, Juvederm" passes the scan over the #922 excerpt [0.05ms]
(fail) excerpt-sourced page nouns > prose "Both Juvederm and Restylane" passes the scan over the #922 excerpt [0.04ms]
(fail) excerpt-sourced page nouns > an unsourced two-word name still fails the scan [0.07ms]
(fail) excerpt-sourced page nouns > a fixture fact excerpt adds no entry [0.19ms]
(fail) excerpt-sourced page nouns > the academy excerpt yields American Academy and not The, and American Clinic still fails [0.13ms]
(fail) excerpt-sourced page nouns > marked and internal-capital sentence openers are kept [0.05ms]
(fail) excerpt-sourced page nouns > Juvederm Institute passes the scan (stated limit) [0.09ms]
(fail) excerpt-sourced page nouns > an excerpt opening Juvederm is a filler leaves Both Juvederm flagged (stated limit) [0.11ms]
```

### c2 violating-edit red — skip absent (edit removed the opener skip from the correct implementation)

`check c2-violating-red-noskip: 1` — implementation/check-c2-violating-red-noskip-1795908793263-1265623.log — the two cases pinned to the skip itself fail red, everything else passes:

```
(fail) excerpt-sourced page nouns > a fixture fact excerpt adds no entry
  [
    'Frozen Pipes',
    'Tucson',
    'Pub',
+   'A'
  ]
(fail) excerpt-sourced page nouns > an excerpt opening Juvederm is a filler leaves Both Juvederm flagged (stated limit)
  + actual - expected
  + null
  - 'Both Juvederm'
```

(The legacy publisher test also fails in this log because it shares the nothing-case fixture excerpt: `+ 'A'` enters it the same way — corroborating evidence, not a criterion case.)

### c2 violating-edit red — plainness checked after stripping marks

`check c2-violating-red-poststrip: 1` — implementation/check-c2-violating-red-poststrip-1795908810163-1271900.log — exactly the marked-opener case fails:

```
(fail) excerpt-sourced page nouns > marked and internal-capital sentence openers are kept
  AssertionError: ["Plain Page","Pub"]   (the allowlist after strip-then-check: Juvederm and Nd:YAG dropped)
```

### c2 violating-edit red — multi-token runs listed one token at a time

`check c2-violating-red-onebyone: 1` — implementation/check-c2-violating-red-onebyone-1795908828991-1278159.log — exactly the run-shape case fails:

```
(fail) excerpt-sourced page nouns > the academy excerpt yields American Academy and not The, and American Clinic still fails
  AssertionError: ["Dermatology","Plain Page","American","Academy","Pub"]   (tokens listed singly; no multi-token run entries)
```

### c3 assembly red

`check c3-assembly-red: 1` — implementation/check-c3-assembly-red-1795909416817-1752021.log — the exact #922 failure shape at the assembly boundary:

```
error: ASSEMBLY_FINDING paragraphs frozen-pipes paragraph-4 unknown_proper_noun: Juvederm, Restylane
Expected: 0
Received: 1
(fail) topic-facts assembly > a body repeating its excerpt brands assembles clean [10.32ms]
```

### c3 verify red

`check c3-verify-red: 1` — implementation/check-c3-verify-red-1795909430367-1770369.log — the rebuilt allowlist flags the brands as a paragraphs repair before the change:

```
error: [{"unit_id":"site-1/falls-info","kind":"paragraphs","items":["unknown_proper_noun: paragraph-3: Juvederm, Restylane"],...}]
- []
+ [ { "items": [ "unknown_proper_noun: paragraph-3: Juvederm, Restylane" ], ... } ]
(fail) a page repeating its excerpt brands produces no unknown_proper_noun finding
```

### c3 live-plan rewrite red

`check c3-liveplan-red: 1` — implementation/check-c3-liveplan-red-1795909438688-1772951.log — the rewritten D6c recomputation disagrees with the prepared briefs because the builder cannot yet read fact records:

```
error: site-1/roto-rooter-jingle-turns-67.json proper_noun_allowlist
- Expected  - 28
+ Received  + 35
(fail) prep/verify allowlist equality > D6c: every written brief allowlist equals the verify recomputation [731.53ms]
```

The negative-control cases (unsourced "Invented Health Group" at assembly and verify) already pass at base as designed negative controls; they are re-asserted green at implement end.

## Notes for review

- The fixture scan consequence the design text does not spell out: `bosque-farms` gains "Farms" and `torrance-county` gains "County" as single-token entries, because a capitalized remainder follows the skipped opener ("Bosque Farms is", "Torrance County plumbing"). These are broad single tokens now allowed in any body on those pages. The design's locked algorithm produces them and the brief's case list does not prohibit them, so the plan implements them as locked; the consequence is surfaced here rather than silently shipped.
- The sibling leaf `research-sourced-facts` runs `prepare-briefs-live-plan.test.ts` unedited (its D6c recomputation passes publisher strings) while this leaf rewrites that recomputation to fact records — a file overlap the design declares: file overlap only, no dependency, and if both leaves move the same recorded briefs the second to merge rebases. Implementation edits nothing `research-sourced-facts` owns (`arch-discover-providers/`, `page-kind-comparison.md`, `prepare-briefs.test.ts`).

## Open limitations

- D1.4: capitalized abbreviation tokens ending `.` read as sentence boundaries for skip purposes; single-token entries from capitalized abbreviations may enter mid-excerpt. No fixture or pinned case carries the shape.
- "Juvederm Institute"-shaped prose (excerpt token plus one invented word) passes the scan — a stated limit of the design, tested as case 4 rather than fixed.
- A plain brand opening an excerpt sentence is never allowlisted (skip is positional), tested as case 5.
- The re-recorded writer sessions' prose is model output read by no criterion; only the fixture suites' green state observes the rewrite.

## Test-Change trailer plan

One commit on the leaf branch before any product code, message carrying `Test-Change:` trailers for `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` (cases added for criteria 1-2, publisher test rewritten to fact records, no existing expectation changed in meaning), `./assemble-page.test.ts` (cases added for criterion 3), `./verify-network.test.ts` (cases added for criterion 3), `./prepare-briefs-live-plan.test.ts` (D6c recomputation rewritten to fact records per design).

## Implementation notes

- 2026-11-28 (implement A): model-choice reading recorded per plan D7 — nothing in this leaf is a model choice. Excerpt extraction and the skip rule are mechanical with one right answer per case, and every pinned case is committed and green. The re-recorded writer sessions produce model output read by no done-criterion; their checks are the recorder's exit 0, the `recording-meta.json` schema fields (grant, model, sessions, cost, revision non-blank) and the fixture-network suite green.
- 2026-11-28 (implement A): proof-route refinement for U3, not a locked-means replacement. Plan D5 said "re-render through renderSites as about-reason did"; about-reason had already corrected that same route because the fixture tree carries no network root with config and ledger, so no runnable `renderSites` form exists for it. This leaf used the substitute route directly, adapted from about-reason's own kept proof script at `implementation/proofs/refresh-07-build.ts`: `runFrozenBundle` per site at pinned 1.11.3 over staged real producers, committed chrome input matched per site. Guard evidence: write run `check u3-refresh-write-2: 0`, then check mode reproduces the written tree byte for byte with zero input-hash drift (`check u3-refresh-recheck: 0`). One adaptation was needed for a cause absent at about-reason's time: commit 870fb05087 (2026-11-23, landed after that leaf) removed `built_at` from the build-record schema, so the record rewrite drops the legacy key exactly as render-sites.ts's own record shape does; the first write run (`check u3-refresh-write: 1`) stopped at that schema refusal before any record write.
- 2026-11-28 (implement A): commit-identity note for the reviewer — the three fixture/documentation commits were rewritten once after the first `akrogon verify` green to add missing `Test-Change:` trailers (the recording commit and the README commit lacked them; the plan had scoped the trailer plan to test files only). The rewrite is tree-identical (verified `git diff` empty); a fresh verify runs on the rewritten head and is recorded in implementation/report.md.
- 2026-11-29 (check.fix A): correction of plan D1.2's raw-character gloss, a means the design left open replaced under the locked-decisions rule. Old means: the sentence boundary is the raw character immediately before the token. New means: the boundary is the last non-whitespace character before the token, so the whitespace after `. ! ?` is spacing, not the boundary. The design's stated result — skipping a plain Title-case word that opens a sentence — is unchanged. The two runs: `check f1-repro-red: 1 implementation/check-f1-repro-red-1795913963864-542888.log` (old means red: `After`, `The`, `Why` entered) and `check f1-fix-green: 0 implementation/check-f1-fix-green-1795914034050-583597.log` (new means green, 89 tests).

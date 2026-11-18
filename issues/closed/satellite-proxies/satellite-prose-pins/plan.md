# Plan: satellite-prose-pins

Delete the verbatim-sentence assertions ("sentence pins") in five satellite writer test files as one batch. Assertions on typed codes, file names, schema/record fields, section markers, fixed formats and behavior stay. No guidance `.md` or product `.ts` change is committed; the only committed diff is in the five test files.

Scope authority: `brief.md` done-criteria 1–2; `design.md` leaf line 1a (C6 counts); audit `issues/chart/framework-proxy-gates/slots/audit-C.md` C6 ("text match on model-written prose… keep typed codes, file names and markers, those run literally"). `keyword-intent.test.ts` is untouched by locked design even though audit-C named it.

## Read-first paths

- `.claude/skills/write-satellite-content/test/{chrome-label-context,contact-no-reply,cross-site-copy-rule,display-copy-rule-context,reader-focused-copy}.test.ts` — owned files.
- `.claude/skills/write-satellite-content/test/live-plan-run.ts`, `run-in-process.ts` — the harnesses the contact and context tests ride; unchanged.
- `.claude/skills/_shared/scripts/context-build.ts` — emits `## Chrome facts\n\n- Label limit: <n> characters` (line ~404) and splices subroutine/rule files; break targets live here.
- `.claude/skills/_shared/libraries/chrome-copy.ts` — `MAX_LABEL_LENGTH`, `parseChromeJson`; unchanged.
- Guidance docs read by assertions (read only, never committed): `subroutines/shared/{chrome-copy-instruction,display-copy-rule,cross-site-copy-rule,repair-page-procedure,citation-rule}.md`, `subroutines/targeted/{page-kind-contact,page-kind-thank_you,page-kind-about,page-kind-topn_list,page-kind-comparison,page-kind-provider_review,repair-paragraphs,repair-chrome,display-copy,repair-display}.md`, `subroutines/phases/verify.md`, `kit/quickref.md`, `../test-audit-satellite-network/subroutines/validation/check-link-payload.md`, `../write-review-copy/subroutines/lanes/satellite.md`, `scripts/finding-records.ts`, `scripts/home-display.ts`.
- `issues/chart/framework-proxy-gates/slots/audit-C.md` C6; `forks/{scope-and-remedy,widened}.md`; `learnings/LESSONS.md` entries 2026-09-30/2026-10-01/2026-10-03 (prose-coupling precedent; do not touch — transfers ride the operator learn pass).

## Decisions

- D1 Keep rule. An assertion stays when it reads a typed code (`cross_site_*`, `contact_form_fact`, `VERIFY_COPY_REPAIR_LIMIT` absence), a file/path name (`cross-site-copy-rule.md`, `kit/quickref.md`, `## Writing brief`), a literal field/token (`ranked_window`, `start`, `research_method`, `direction.section_intents`, `stops_before_client`, `Label limit:` line, `noindex`, `DISPLAY_COPY_RULE` absence, `methodology` as contract location inside `FINDING_RECORDS` data), a fixed emit format (`Source: <name>, <date>` regex, `## Subroutine:`/`## Chrome facts`/`## Rule:` section markers, `## Label rules (both contracts)`), a live-derived value (file text spliced into context, rule bullets extracted from the file at run time — reword-safe by construction), structure (file exists, splice-once counts, key in `FINDING_RECORDS`), or behavior (`parseChromeJson` verdicts, `buildContext`/`inject-context` runs, brief JSON scanned for `no.?reply`). Everything asserting a verbatim guidance sentence, a prose regex or a bare English phrase is a pin and is deleted.
- D2 Whole-test deletions. Tests whose surviving assertion set is empty are deleted with their test-local constants: chrome `chrome documents state neither the label number nor a label word count` and `the cross-site prose repeat rule stays in the instruction text`; cross-site `the top-N writer states the windowed rule and no heading formula`, `the comparison writer tables the same windowed run`, `the link-check subroutine states the excluded-window prose acceptance`; reader `the Writing brief states the reader-focus rule and drops the gap instruction`, `no instruction surface restates the retired gap instruction`, `the verify judge step states the reader-focus rule verbatim`, `thank_you drops the sent-or-stored mandate and keeps the delivery-claim ban`; display `the rule drops the no-URLs clause and keeps links and bindings`; and helpers that die with them (`writingBrief`, `readerFocusBullets`, `READER_FOCUS_TERMS`, `GAP_TERMS`, `scannedProse`, `subroutineSection` only if orphaned — it survives, used by `contactSub`/`thankYouSub`). Every other test survives with per-assertion deletions (D3).
- D3 Per-assertion deletions inside surviving tests: every assertion in the inventory below marked DEL. Inventory is the required minimum set; an implementer deleting anything beyond it must give each extra deletion a kept-test or proxy-for-wording reason in the report (criterion 2).
- D4 Dead code cleanup inside the five files: unused constants/imports removed in the same commit (`REPAIR_CHROME`, `NO_INVENTED_LINE`, `VENDOR_CLAUSE`, `PRIVACY_CLAUSE`, `SILENCE_CLAUSE`, `SILENCE_SURFACES`, `RETIRED`, `GAP_TERMS`, `REPAIR_CHROME`-only reads, `readdirSync`/`join` if orphaned, unused `contactSection` var). Comments that cite deleted pins are trimmed to describe what stays.
- D5 No doc or product edit lands in the commit. Transient proof edits (reword + breaks) are reverted before the final green run; `git status` must be clean of all non-test paths.
- D6 Proof procedure (criterion 1): after deletions (a) run the five files green; (b) apply the one chosen reword (E1 below), run the five files green, revert; (c) apply each break patch B1–B25 below one at a time, run the owning file, record the red `expect` lines, revert; (d) final `git status` clean + five-file green run. All runs through `akrogon run-check --name <label>`; report cites `check <label>: <exit> <path>`.
- D7 Report (criterion 2): `implementation/report.md` lists every deleted assertion grouped by file+test with its reason — `proxy for wording` or the kept assertion/test that catches the same bug — seeded from the DEL inventory below; plus the criterion-1 evidence (reword diff + reverted note, per-break patch description, red excerpt, revert note) and the standing-design line: this leaf changes no model-facing input a recording replays (guidance docs uncommitted), so nothing is re-recorded.
- D8 Commit shape: one `test:` commit touching only the five files, `Test-Change:` trailer per file citing brief criterion 1 + design line 1a (C6 batch deletion under operator signposts W1/W2).
- D9 Serial-solo: one unit owns all five files (shared verification procedure + classification judgment); no workers.

## Deletion inventory (DEL = delete, KEEP = stays)

### chrome-label-context.test.ts
- DEL whole test `chrome documents state neither the label number nor a label word count` — all three asserts are wording pins (`\b22\b`, `1-3 words`, `label_constraints`). This is the "22" docs check the brief's D N2 names. Reason: proxy for wording.
- DEL whole test `the cross-site prose repeat rule stays in the instruction text` — verbatim sentence pin. Reason: proxy for wording.
- KEEP everything in tests 1–5: section/marker counts, `## Chrome facts` regex, `Label limit:` count and `MAX_LABEL_LENGTH` print, `toContain(readFileSync(INSTRUCTION).trim())` (splice = live-derived), `## Subroutine: targeted/repair-chrome`, the patch test (behavior: owner's value moves contexts + `parseChromeJson` verdict), the base-delta byte-comparison (live-derived).
- DEL `REPAIR_CHROME` constant (orphaned).

### contact-no-reply.test.ts
- KEEP `expect(contactBriefs.length).toBeGreaterThan(0)`, `expect(JSON.stringify(brief)).not.toMatch(/no.?reply/i)` (structured artifact scan), `expect(render.exitCode).toBe(0)`, `toContain('## Subroutine: targeted/page-kind-contact')`, `expect(contactItem/thankYouItem).toBeDefined()` guards, `subroutineSection` slices kept nonempty, `expect(contactSub).not.toContain('contact_form_fact')` (typed token) in tests 1–2 and the file test, `toContain('## Subroutine: targeted/repair-paragraphs')`, `expect(thankYouSub).not.toBe('')`, `toContain('noindex')` (directive token) in the thank_you file test.
- DEL in test 1: `contactSection !/no.?reply/i`, `!/reach.?note/i`, `!/no way to send/`, `toContain(NO_INVENTED_LINE)`, `contactSub` `toContain(VENDOR_CLAUSE)`, `toContain(PRIVACY_CLAUSE)`, `toContain(SILENCE_CLAUSE)`, `toContain(SILENCE_SURFACES)`, `!/messages are not delivered/`, `toMatch(/never (claim|say)…/)`, `toMatch(/never claim receipt/i)`; `thankYouSub` `toContain(SILENCE_CLAUSE)`, `toContain(SILENCE_SURFACES)`, `toMatch(/does not say a message was delivered…/)`. Also the `contactSection` var once orphaned.
- DEL in test 2: `contactSub` `toContain(VENDOR_CLAUSE)`, `toContain(PRIVACY_CLAUSE)`, `toContain(SILENCE_CLAUSE)`, `!/messages are not delivered/`.
- DEL in file tests: `toContain(VENDOR_CLAUSE)`, `toContain(PRIVACY_CLAUSE)`, `toContain(NO_INVENTED_LINE)`, `toMatch(/never (claim|say)…/)`, `toMatch(/never claim receipt/i)`, `!/messages are not delivered/`, `toContain(SILENCE_CLAUSE)`, `toContain(SILENCE_SURFACES)`, `toContain('may point at the form')`, `toMatch(/may not promise…/)`, and the whole thank_you sentence asserts (`does not say a message was delivered…`, `Acknowledge the page as the end of the contact path`, `Point the reader back`) — keep `noindex`.
- DEL constants `NO_INVENTED_LINE`, `VENDOR_CLAUSE`, `PRIVACY_CLAUSE`, `SILENCE_CLAUSE`, `SILENCE_SURFACES`.
- Reason for all DELs: proxy for wording (no source; the rules' correctness is the reviewing seat's read; `contact_form_fact` and structure stay).

### cross-site-copy-rule.test.ts
- KEEP: whole splice (live-derived per-line inclusion), `existsSync`/count guards, `WRITER_RULE_BULLETS toHaveLength(1)` (structure), file-name pointers, all live-derived anti-restatement loops (`not.toContain(line)` vs the file's own current lines — reword-safe), `VERIFY_COPY_REPAIR_LIMIT`/`HALT Protocol`, `cross_site_*` code asserts, `PAGE_LEVEL_LINE` regex (fixed emit format), `FINDING_RECORDS` asserts incl. `stops_before_client`/`ranked_list_stops_before_client`/`ranked_window`/`methodology` (data record tokens), `toContain('ranked_window')`, `toContain('start')`.
- DEL: `expect(repair).not.toContain('ranked list')`; `toContain('link the supporting words in that sentence to the profile URL')`, `toContain('name that host in plain text')` (negated verbatim sentences); `not.toContain('profile source lines')`; `RETIRED` regex asserts; `toContain('contiguous run of `ranking.order`')`, `toContain('starting at any rank')`, `toContain('excludes the client')`; `toContain('providers')`, `toContain('excludes')`, `toContain('footer')` (bare words).
- DEL whole tests: `the top-N writer states the windowed rule and no heading formula`, `the comparison writer tables the same windowed run`, `the link-check subroutine states the excluded-window prose acceptance`. Keep `the link-check subroutine states the provider-list rule` reduced to `toContain('start')` (typed window field).
- Reason: proxy for wording; data/format/code asserts stay.

### display-copy-rule-context.test.ts
- KEEP: `existsSync`/`ruleText` guards, all `occurs(ruleText)`/`occurs('## Rule: display copy')`/`occurs('## Subroutine: shared/repair-page-procedure')` counts (splice-once, live-derived text), `'DISPLAY_COPY_RULE' in homeDisplay === false`, `toContain('display-copy-rule.md')` pointers, `existsSync(PROCEDURE_FILE)`/`occurs(procedureText)=1`.
- DEL: `not.toContain('Every run of two or more capitalized words must appear in the proper-noun allowlist')` (verbatim sentence); whole test `the rule drops the no-URLs clause and keeps links and bindings` (`no bare URLs`/`no markdown links`/`claim binding` — prose phrases, not schema names).
- Reason: proxy for wording; splice mechanics and pointers stay.

### reader-focused-copy.test.ts
- KEEP: `repair-paragraphs` `toContain('kit/quickref.md')` + `toContain('reader-focus')`; lane `toContain('kit/quickref.md')` + `toContain('## Writing brief')`; live-derived `phase not.toContain(line)` loops over rule/exempt bullets; `phase`/`rules` `toContain('cross_site_copy_review')`; `phase toContain('cross-site-copy-rule.md')`; about file `toContain('research_method')` + `toContain('direction.section_intents')` (typed fields; the `editorial_identity field…` line regex and the verbatim `The section plan comes from…` assert are DEL).
- DEL whole tests: `the Writing brief states the reader-focus rule and drops the gap instruction`, `no instruction surface restates the retired gap instruction`, `the verify judge step states the reader-focus rule verbatim`, `thank_you drops the sent-or-stored mandate and keeps the delivery-claim ban` (all asserts verbatim/regex on prose, incl. `'sent or stored'`, the delivery line, `Acknowledge…`, `Point the reader back`).
- DEL within kept tests: heading-bullet count `>= 2` and the `/drafting inputs…/`, `/repeated across sites/` regexes on bullets (keep derived anti-restatement + `cross_site_copy_review` asserts); `/unique, reader-useful heading/` + `/ranking or review method|method or sources/` regexes; `exemptLines` verbatim `toContain('A markdown heading…')`.
- DEL dead helpers: `writingBrief`, `readerFocusBullets`, `READER_FOCUS_TERMS`, `GAP_TERMS`, `scannedProse`, orphaned imports/consts (`readdirSync`, `QUICKREF`, `THANK_YOU` if orphaned — `THANK_YOU` dies with test 8).
- Reason: proxy for wording.

## Waves

| Wave | Unit | Owns | Shared test resource | Needs |
|---|---|---|---|---|
| 1 | U1 | the five test files | none | — |

One unit in one wave → serial-solo: A implements this plan itself (implement-issue serial-solo rule).

## Done-criterion verification

### Criterion 1 — reword stays green; each kept assertion fails on a deliberate break; shown and reverted

Proof command per event: `akrogon run-check --name <label> -- bun test --isolate ./.claude/skills/write-satellite-content/test/<file>.test.ts` (or all five files for the reword). Runner exists at `AKROGON_BASE` (`bun test`, `test:satellite-content` uses the same). Size: seconds per file except `contact-no-reply` which carries a ~1s live-plan each; the whole five-file run was 2.29s at planning. Rerun trigger: any change to the five files, the guidance docs, `context-build.ts`, `finding-records.ts`, `home-display.ts`, or the `live-plan-run`/`run-in-process` harnesses. Observes: the real boundary (the repo's own test runner over the real files). Product failure it catches: a kept assertion that no longer fires, or a kept assertion that still pins wording.

Planned proof events:

- E0 baseline green on the five files post-deletion (before any break).
- E1 reword: change `a string of 4 or more words may never repeat across any site pair` in `chrome-copy-instruction.md` (the sentence C6 cites verbatim) to a different wording, e.g. `a run of four or more words never appears on two network sites`; run all five files → green; revert. This sentence contains no token kept by D1, so its reword exercises exactly what the pins forbade. Planning evidence: with pins still present this reword failed only `the cross-site prose repeat rule stays` — `check plan-red-demos: 1 …/check-plan-red-demos-1794936233037-1586966.log` — and nothing else, confirming no kept assertion reads it.
- E2 break patches, one applied+run+revert at a time; report records patch, red `expect` excerpt, revert.

Break map (every kept assertion covered; K-numbers refer to the inventory order):

| Break patch (transient, reverted) | Covers kept assertions |
|---|---|
| B1 context-build.ts: `Label limit:` → `Chrome label cap:` (shown red at planning, same log as E1) | chrome: facts regex, `Label limit:` count, owner-value `toContain` in tests 1–3, slot render |
| B2 context-build.ts: drop the chrome-copy-instruction and repair-chrome splices | `## Subroutine: shared/chrome-copy-instruction`, `## Label rules (both contracts)`, instruction-text `toContain`, `## Subroutine: targeted/repair-chrome` |
| B3a chrome-copy.ts: `MAX_LABEL_LENGTH` 22→34 | patch test live-side `parseChromeJson` asserts (`toThrow` flips) |
| B3b chrome-copy.ts: reformat the `export const MAX_LABEL_LENGTH = 22;` line so the test's `replace` no-ops | patch test copy-side asserts (`copyLib.MAX_LABEL_LENGTH toBe(patchedLimit)` and its verdict asserts) |
| B4 context-build.ts: emit `## Rule: display copy` twice | base-delta `live.text === expected`; `occurs(ruleText)=1`, `occurs('## Rule: display copy')=1` in display create+repair tests |
| B5 page-kind-contact.md: append `contact_form_fact` (shown red at planning, same log) | `!contact_form_fact` in contact tests 1–2 and the file test |
| B6 prepare-briefs/brief builder: add a `no_reply` field to contact briefs | `JSON.stringify(brief) !/no.?reply/i` |
| B7 prepare-briefs: drop `contact` page kind (or its handoff item) | `contactBriefs.length > 0`, `expect(contactItem).toBeDefined()` guards |
| B8 context-build.ts: drop the `page-kind-contact` and `targeted/repair-paragraphs` splices | `## Subroutine: targeted/page-kind-contact` + `targeted/repair-paragraphs` contains, `contactSub !== ''`, `render.exitCode` |
| B9 page-kind-thank_you.md: remove the `noindex` token | `toContain('noindex')` in the thank_you file test |
| B10 context-build.ts: drop the `page-kind-thank_you` splice | `thankYouSub !== ''` |
| B11 cross-site-copy-rule.md: rename the file | `existsSync(RULE)`, rule/exempt counts, per-line `includes` loop, `## Subroutine: targeted/page-kind-article` (context build fails) |
| B12 cross-site-copy-rule.md: add a second writer-facing rule bullet | `WRITER_RULE_BULLETS toHaveLength(1)` |
| B13 quickref.md/verify.md: remove the `cross-site-copy-rule.md` pointer; paste one current rule bullet into each | file-pointer `toContain`s and the live-derived `not.toContain(line)` loops in both surfaces |
| B14 verify.md: re-add `VERIFY_COPY_REPAIR_LIMIT`, drop `HALT Protocol`, drop `cross_site_sentence_repeat`+`cross_site_heading_repeat`, drop `cross_site_copy_review` and `cross-site-copy-rule.md`, restate one rule + one exemption bullet | verify.md code, protocol, derived anti-restatement and pointer asserts in cross-site and reader files |
| B15 repair-paragraphs.md: drop `cross_site_sentence_repeat`/`cross_site_copy_review`/`cross_site_heading_repeat`, `cross-site-copy-rule.md`, `kit/quickref.md`, `reader-focus` | repair asserts in cross-site; reader `kit/quickref.md`/`reader-focus` asserts |
| B16 page-kind-topn_list/-comparison/-provider_review.md: append `Source: Example, 2026-01-15` | `PAGE_LEVEL_LINE.test === false` in the three files and in the top-N render |
| B17 the three page-kind files: drop the `citation-rule.md` pointer | the three pointer asserts |
| B18 context-build.ts: drop the `page-kind-topn_list` splice | `## Subroutine: targeted/page-kind-topn_list` contains in the top-N context test |
| B19 finding-records.ts: re-add `ranked_list_stops_before_client` key + `stops_before_client` text in a remedy; drop `ranked_window` from `ranked_list_window_mismatch.remedy` | `stops_before_client`/`in FINDING_RECORDS`/`ranked_window` remedy asserts |
| B20 page-kind-topn_list.md: remove `ranked_window` and `start` tokens | `toContain('ranked_window')`, `toContain('start')` |
| B21 check-link-payload.md: remove `start` token | link-check `toContain('start')` |
| B22 context-build.ts: splice the display rule into the paragraphs-repair and prep contexts | `occurs(ruleText)=0` in prep/paragraphs contexts |
| B23 context-build.ts: splice `repair-page-procedure` into the display-repair context; drop it from the paragraphs-repair context | `occurs('## Subroutine: shared/repair-page-procedure')=0` in display repair; `=1`/`occurs(procedureText)=1`/`existsSync` in the paragraphs test |
| B24 display-copy.md + repair-display.md: drop the `display-copy-rule.md` pointer; home-display.ts: re-add `export const DISPLAY_COPY_RULE` | pointer asserts + `in homeDisplay === false` |
| B25 page-kind-about.md: drop `research_method` and `direction.section_intents` tokens | the two `toContain` field asserts |
| B26 satellite.md lane: drop `kit/quickref.md`/`## Writing brief` | lane asserts |
| B27 cross-site-copy-rule.md: drop `cross_site_copy_review` from the rule bullets | `rules toContain('cross_site_copy_review')` |

(B8/B10/B18/B22/B23: pick the single clean edit that flips the named asserts; if `buildContext` errors instead of omitting, the `status/ok` and `exitCode` asserts still fail — the red is what is recorded. One B-run per patch: apply, run the owning file, record, revert.)

Condition checks beside this criterion: (a) "reword leaves green" — a kept assertion secretly pinning the reworded sentence would break it: planning demo ran the exact reword under the pre-deletion suite and only the pin marked DEL failed (log above); post-deletion E1 re-verifies. (b) "each kept assertion fails on a deliberate break" — each kept assertion maps to a BP row; BP1/BP5 demonstrated red at planning (same log); the rest name a concrete edit that flips the exact literal/format/structure the assertion reads, traced feasible because every kept assertion reads a token, file, record or emitted section an edit can change. (c) "shown and reverted" — D5/D6 ordering: `git status` clean + `git diff --name-only` limited to the five test files before E0-final; any residual product/doc edit is caught there, and a residual that breaks a kept assertion cannot pass the final green run. (d) "each" — guards that fail only on fixture change (`toBeDefined`, `>0` counts) are included via BP7/BP11 rather than exempted.

### Criterion 2 — report lists each deleted assertion with reason or catching test

Observation: the reviewing seat reads `implementation/report.md`'s deletion table, seeded 1:1 from the DEL inventory in this plan. Boundary: the report artifact itself. Size: minutes to read. Rerun trigger: re-review on report change. Product failure it catches: a deleted assertion landing without its recorded reason. No mechanical test is planned for a report's completeness; the reviewing seat's batch read is the proof the brief names. Condition "each deleted assertion" — the inventory in this plan is the enumerated set the report must cover; a report missing an inventoried deletion is visibly incomplete against this plan.

## New tests committed at planning

None. Criterion 1's proof is the leaf's own `bun test` run over transient edits; criterion 2's proof is the report. No new proof machinery needed — `bun test` and `akrogon run-check` exist at `AKROGON_BASE`. Baseline observed at planning: `check plan-baseline-five: 0` (42 tests, 327 assertions) and full-dir `check plan-revert-confirm: 0` (890 tests) after the first baseline failed on missing deps (`check plan-baseline-five: 1`, `Cannot find package 'js-yaml'` — resolved by `bun install --frozen-lockfile --backend=copyfile`; the leaf must `bun install` first in a fresh worktree).

## Checked conditions summary

| Decision | Condition it could break | Case / traced reason |
|---|---|---|
| D1 keep-set | kept assert still pins the reworded sentence | E1 + planning demo (pin-trip was confined to the DEL test) |
| D2/D3 deletes | a DEL assert was the only net for a real bug | criterion 2's per-assertion reason; splice/structure/code asserts remain per inventory |
| D5 transient edits | residue outside test files | final `git status`/`git diff --name-only` check in D6(d) |
| D6 breaks | a kept assert that cannot go red | every kept assert maps to a B row; B1/B5 red-demonstrated, rest trace to concrete edits of the literal/file/record the assert reads |
| D8 commit | Test-Change trailer missing | trailer required on the commit (precedent: writer-move-duties ae04800dd6) |

## Docs affected

No agent or human doc change is committed; transient guidance edits in E1/BP runs are reverted before the final green run. One line, per the checklist rule.

## Implementation notes

- 2026-11-17 check.fix: review B F1 restores `expect(text).toContain('start')` in the top-N field test — the deleted whole test carried a typed-field token (`{start, length}` on `ranked_window`) that D1's keep rule and B20's coverage claimed; the whole-test deletion entry was read too broadly. Also moved `existsSync(PROCEDURE_FILE)` ahead of `build()` in the display page-repair test so a missing procedure file fails the assert instead of erroring inside the build.
- 2026-11-17 check.fix: criterion 1's per-assertion break coverage completed past B7's producer-halt blockers. Because bun aborts a test at its first failing `expect`, grouped guards need breaks that keep the producer alive: (a) `contactBriefs.length > 0` fails when `prepare-briefs` drops contact/thank_you pages entirely (fixtures emit zero contact briefs, `check fix-no-contact-units`); (b) the two `contactItem`/`thankYouItem` guards fail when prep drops those unit kinds only (`check fix-no-contact-items`, `check fix-no-thankyou-item`); (c) `render.exitCode` fails when `inject-context`'s emit stage fails, not on a missing subroutine doc — prep itself builds contexts and halts first (`check fix-render-exit`); (d) `live.status` in the delta test fails on a missing `repair-links.md` (`check fix-delta-live-fail`); `base.status` asserts the identical build expression on the same files and cannot fail from a leaf-side break alone — recorded as mechanism-covered. Audit of grouped breaks found three more asserts masked by earlier first-fails, now proven: `methodology` in `ranked_list_client_link_wrong_item.remedy` (`fix-remedy-tokens`), `!stops_before_client` (`fix-stops-before`), `parseChromeJson` over-length `toThrow` (`fix-parse-skip`), reader's `kit/quickref.md`/`reader-focus` pointers (`fix-repair-pointers`), the article writer's line-inclusion asserts (`fix-no-contracts-splice`), `ruleText.length` (`fix-empty-display-rule`), `existsSync(PROCEDURE_FILE)` (`fix-missing-procedure`), `existsSync(RULE_FILE)` (`fix-missing-display-rule`), `## Chrome facts` once (`fix-dup-chrome-facts`), `includes(line)`/status asserts (`fix-no-contracts-splice`, `fix-missing-chrome-doc`), verify.md exemption loop (`fix-verify-restate`), `live.text` vs `expected` (`fix-delta-mismatch`).

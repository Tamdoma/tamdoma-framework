# Report: satellite-prose-pins

Serial-solo implementation of plan.md. One commit: `f9475f379f` (test-only, five files, +31/−260). Base `7aa04d702b`, head `f9475f379f`. `akrogon verify`: green on the committed head.

Model-facing inputs changed that a recording replays: none — every guidance `.md` and product `.ts` edit was a transient proof break or reword, reverted before the final run; the committed diff touches only the five test files.

## Changed files and reasons

All five files in `.claude/skills/write-satellite-content/test/` — deleted verbatim-sentence assertions per plan D1–D3 (C6 batch under signposts W1/W2): `chrome-label-context.test.ts`, `contact-no-reply.test.ts`, `cross-site-copy-rule.test.ts`, `display-copy-rule-context.test.ts`, `reader-focused-copy.test.ts`. Test file header comments and a few test titles were trimmed to describe the surviving assertions; dead constants/helpers removed (`REPAIR_CHROME`, `NO_INVENTED_LINE`, `VENDOR_CLAUSE`, `PRIVACY_CLAUSE`, `SILENCE_CLAUSE`, `SILENCE_SURFACES`, `RETIRED`, `GAP_TERMS`, `writingBrief`, `readerFocusBullets`, `READER_FOCUS_TERMS`, `scannedProse`, `THANK_YOU`-era reads, orphaned `LINK_CHECK`/`contactSection`).

## Deleted assertions (criterion 2 batch listing)

Reason per deletion: `proxy for wording` — a verbatim sentence, prose regex or bare English phrase has no one-right-answer source (audit-C C6); the rule's correctness is the reviewing seat's read, and structured/code/format/behavior assertions stay. Kept net named where a second assertion reads the same failure.

### chrome-label-context.test.ts
- Whole test `chrome documents state neither the label number nor a label word count` (`\b22\b`, `1-3 words`, `label_constraints` in the two chrome docs) — proxy for wording. The `\b22\b` leg is the docs check D N2 names; the limit's correctness is proven by the kept patch test (`MAX_LABEL_LENGTH` → context + `parseChromeJson` verdicts), not by the digit being absent from docs.
- Whole test `the cross-site prose repeat rule stays in the instruction text` (`toContain` the four-word sentence) — proxy for wording.
- `REPAIR_CHROME` constant — dead after the above.

### contact-no-reply.test.ts
- Test 1: `contactSection !/no.?reply/i`, `!/reach.?note/i`, `!/no way to send/i`, `toContain(NO_INVENTED_LINE)`; `contactSub` `toContain(VENDOR_CLAUSE)`, `toContain(PRIVACY_CLAUSE)`, `toContain(SILENCE_CLAUSE)`, `toContain(SILENCE_SURFACES)`, `!/messages are not delivered/`, `toMatch(/never (claim|say) … no form/i)`, `toMatch(/never claim receipt/i)`; `thankYouSub` `toContain(SILENCE_CLAUSE)`, `toContain(SILENCE_SURFACES)`, `toMatch(/does not say a message was delivered…/)` — proxy for wording. Kept net: `contact_form_fact` token ban and `contactSub`/`thankYouSub` non-empty splices.
- Test 2: `contactSub` `toContain(VENDOR_CLAUSE)`, `toContain(PRIVACY_CLAUSE)`, `toContain(SILENCE_CLAUSE)`, `!/messages are not delivered/` — proxy for wording.
- File tests: `text` `toContain(VENDOR_CLAUSE)`, `toContain(PRIVACY_CLAUSE)`, `toContain(NO_INVENTED_LINE)`, `toMatch(/never (claim|say)…/)`, `toMatch(/never claim receipt/i)`, `!/messages are not delivered/`, `toContain(SILENCE_CLAUSE)`, `toContain(SILENCE_SURFACES)`, `toContain('may point at the form')`, `toMatch(/may not promise what happens after/i)`; `thankYou` `toContain(SILENCE_CLAUSE)`, `toContain(SILENCE_SURFACES)`, `toContain('does not say a message was delivered…')`, `toContain('Acknowledge the page as the end of the contact path')`, `toContain('Point the reader back')` — proxy for wording. Kept net: `!contact_form_fact` (file + both renders), `noindex` token.
- Constants `NO_INVENTED_LINE`, `VENDOR_CLAUSE`, `PRIVACY_CLAUSE`, `SILENCE_CLAUSE`, `SILENCE_SURFACES` and the `contactSection` var — dead.

### cross-site-copy-rule.test.ts
- `expect(repair).not.toContain('ranked list')` — proxy for wording.
- `not.toContain('link the supporting words in that sentence to the profile URL')`, `not.toContain('name that host in plain text')`, `not.toContain('profile source lines')` — negated verbatim sentences, proxy for wording.
- Whole tests `the top-N writer states the windowed rule and no heading formula`, `the comparison writer tables the same windowed run` (all asserts: `RETIRED` regex + wording `toContain`s) — proxy for wording.
- `RETIRED.test(remedy)` inside the finding-records test — proxy for wording; kept net: `stops_before_client`/`ranked_list_stops_before_client` code tokens.
- `toContain('providers')`, `toContain('excludes')`, `toContain('footer')` and whole test `the link-check subroutine states the excluded-window prose acceptance`; `toContain('excludes the client')`, `toContain('methodology')` in the top-N file test — proxy for wording. Kept net: `toContain('start')` (typed window field) in both link-check and top-N files, `ranked_window` field token in the file and the record remedy.

### display-copy-rule-context.test.ts
- `not.toContain('Every run of two or more capitalized words must appear in the proper-noun allowlist')` — verbatim sentence, proxy for wording.
- Whole test `the rule drops the no-URLs clause and keeps links and bindings` (`no bare URLs`, `no markdown links`, `claim binding`) — proxy for wording.

### reader-focused-copy.test.ts
- Whole tests `the Writing brief states the reader-focus rule and drops the gap instruction`, `no instruction surface restates the retired gap instruction`, `the verify judge step states the reader-focus rule verbatim` — verbatim/prose-regex pins (`READER_FOCUS_TERMS`-derived bullets, `GAP_TERMS`, restated-bullet `toContain`s).
- Whole test `thank_you drops the sent-or-stored mandate and keeps the delivery-claim ban` (`'sent or stored'`, the delivery line, `Acknowledge…`, `Point the reader back`) — proxy for wording.
- In the surviving heading-findings test: `bullets >= 2` count and `/drafting inputs…/`, `/repeated across sites/` regexes — wording proxy; kept net: derived anti-restatement loop + `cross_site_copy_review` code asserts.
- In the surviving exemption test: `/unique, reader-useful heading/` and `/ranking or review method|method or sources/` regexes — proxy for wording.
- Whole test `the mechanical floor heading exemption stays unchanged` — verbatim exemption bullet.
- About test: `/`?editorial_identity`? field[^\n]*research_method/` regex and `toContain('The section plan comes from `direction.section_intents`')` — the literal line is rewordable prose; kept net: `toContain('research_method')`, `toContain('direction.section_intents')` field tokens.
- Dead helpers: `writingBrief`, `readerFocusBullets`, `READER_FOCUS_TERMS`, `GAP_TERMS`, `scannedProse`, orphaned imports/consts.

## Proof runs (all through `akrogon run-check`)

Command per event: `bun test --isolate ./.claude/skills/write-satellite-content/test/<file>.test.ts` (all five files for E0/E1/final). Ran on committed head `f9475f379f` plus each transient edit.

- E0 post-deletion green (pre-commit, same tree as the commit): `check impl-e0-post-delete: 0` — 31 tests, 143 assertions.
- E1 reword: `chrome-copy-instruction.md` `a string of 4 or more words may never repeat across any site pair` → `a run of four or more words never appears on two network sites`, all five files: `check impl-e1-reword: 0` — green; reverted (only the deleted pin had read it — see plan-time `check plan-red-demos: 1`).

Deliberate breaks, each applied → owning file run → reverted:

| Break | Log | Result |
|---|---|---|
| B1 `Label limit:`→`Chrome label cap:` (context-build) | `check impl-b1-label-line: 1` | 4 fails: facts regex, `Label limit:` count/print in tests 1–3, slot render; delta test unaffected as designed |
| B2 drop chrome-copy-instruction + repair-chrome splices | `check impl-b2-chrome-splice: 1` | 4 fails: instruction section/`## Label rules`/file-text `toContain`, repair-chrome marker, printed-limit asserts |
| B3a `MAX_LABEL_LENGTH` 22→34 | `check impl-b3a-max-label: 1` | patch test live-side `parseChromeJson` assert flips |
| B3b reformat `export const MAX_LABEL_LENGTH = 22;` (patch no-op) | `check impl-b3b-patch-noop: 1` | `copyLib.MAX_LABEL_LENGTH toBe(34)` fails, received 22 |
| B4 emit `## Rule: display copy` twice | `check impl-b4-display-twice: 1` | chrome delta test + display create/repair once-counts red |
| B5 append `contact_form_fact` to page-kind-contact.md | `check impl-b5-contact-fact: 1` | `!contact_form_fact` in both render tests + the file test |
| B6 brief JSON scan | `check impl-b6c-brief-noreply: 1` | `JSON.stringify(brief) !/no.?reply/i` red via `title: 'Contact no-reply'`; earlier variants `impl-b6`, `impl-b6b` stayed green (`no_reply`/`no-reply` key dropped by `pageBrief`+schema — recorded, not counted) |
| B7 vacuous-proof guards | `check impl-b7-no-contact: 1`, `check impl-b7b-no-contact: 1` | see limitation L1: producer halts `DIRECTION_INVALID`/`PREP_SITEMAP_PAGE_MISSING` before `contactBriefs.length > 0` / `expect(contactItem).toBeDefined()` can be reached; no product break trips the guards without breaking prep first |
| B8 drop page-kind-contact + repair-paragraphs splices | `check impl-b8-contact-splice: 1` | `## Subroutine:` contains asserts and `contactSub !== ''` red in both render tests |
| B9 remove `noindex` from page-kind-thank_you.md | `check impl-b9-noindex: 1` | `toContain('noindex')` red |
| B10 drop page-kind-thank_you splice | `check impl-b10-thankyou-splice: 1` | `thankYouSub !== ''` red |
| B11 rename cross-site-copy-rule.md | `check impl-b11-rule-rename: 1` | 7 fails: `existsSync`, rule/exempt counts, derived line loops, article-writer splice, verify/lane surfaces that read the file |
| B12 second writer-facing rule bullet | `check impl-b12-second-bullet: 1` | `WRITER_RULE_BULLETS toHaveLength(1)` red |
| B13 drop `cross-site-copy-rule.md` pointers + paste rule/exempt bullets into quickref and verify.md | `check impl-b13-pointer-restate: 1` | 4 fails: quickref/verify pointer asserts and both derived anti-restatement loops |
| B14 verify.md: restore `VERIFY_COPY_REPAIR_LIMIT`, drop `HALT Protocol`, `cross_site_*` codes, `cross-site-copy-rule.md` pointer | `check impl-b14-verify-codes: 1` | 4 fails across verify-pointer, floor-code, review-code and restatement asserts |
| B15 repair-paragraphs.md: drop `cross_site_*` codes, `cross-site-copy-rule.md`, `kit/quickref.md`, `reader-focus` | `check impl-b15-repair-tokens: 1` | 3 fails: repair code/pointer asserts + reader reference asserts |
| B16 append `Source: Example, 2026-01-15` to the three review page-kind files | `check impl-b16-source-line: 1` | `PAGE_LEVEL_LINE.test === false` in the file test and the top-N render |
| B17 drop `citation-rule.md` pointer from page-kind files | `check impl-b17-citation-pointer: 1` | pointer assert red (top-N render unaffected: its kept asserts are the section marker and `PAGE_LEVEL_LINE`) |
| B18 drop page-kind-topn_list splice | `check impl-b18-topn-splice: 1` | `## Subroutine: targeted/page-kind-topn_list` contains red |
| B19 finding-records.ts: re-add `ranked_list_stops_before_client`, drop `ranked_window` from the mismatch remedy | `check impl-b19-finding-records: 1` | `in FINDING_RECORDS` + `ranked_window` remedy asserts red |
| B20 remove `ranked_window`/`start` tokens from page-kind-topn_list.md | `check impl-b20-topn-tokens: 1` | `toContain('ranked_window')` red |
| B21 remove `start` token from check-link-payload.md | `check impl-b21-linkcheck-start: 1` | `toContain('start')` red |
| B22 leak display rule into prep/paragraphs contexts | `check impl-b22-display-leak: 1` | `occurs(ruleText)=0` red in prep + paragraphs contexts; delta test unaffected (the no-chrome batch's display unit masks the leak there — recorded) |
| B23 `PAGE_REPAIR_KINDS` → `{links, review, display}` | `check impl-b23-procedure-splice: 1` | procedure `=0` in display repair and `=1`/procedure-text asserts red in the paragraphs test |
| B24 drop `display-copy-rule.md` pointers + re-add `DISPLAY_COPY_RULE` | `check impl-b24-display-pointer: 1` | pointer + `in homeDisplay === false` asserts red |
| B25 remove `research_method`/`direction.section_intents` from page-kind-about.md | `check impl-b25-about-tokens: 1` | both field-token asserts red |
| B26 drop `kit/quickref.md`/`## Writing brief` from satellite.md lane | `check impl-b26-lane-pointers: 1` | lane asserts red |
| B27 rename `cross_site_copy_review` in the rule file | `check impl-b27-rule-code: 1` | `rules toContain('cross_site_copy_review')` red; also trips the bullet-count filter |

Final cleanliness: `git status --short` and `git diff --name-only` empty after the last revert; `check impl-final-green: 0` (31/0) on committed head `f9475f379f`.

## Refresh

`git fetch origin` + `git rebase origin/main` before implementation: prior base `bd7136c98c`, new base `7aa04d702b` (chart housekeeping only, no touched-file overlap); prior head = new head `f9475f379f` after the single commit.

## Verify

`akrogon verify` on `f9475f379f`: `verify leaf f9475f379ff68c8bbff253da060e41439f9bafec: green` (receipt written by the command). Wall time: minutes-scale; the run completed inside the 3000s tool timeout. The five-file `bun test` runs took ~2s each except the contact file (~2.3s with its live-plan stage); the whole proof sequence was minutes.

## Limitations

- L1 (B7): `contactBriefs.length > 0` and `expect(contactItem).toBeDefined()` are vacuous-proof guards. Two attempted product breaks made prep halt (`DIRECTION_INVALID`, `PREP_SITEMAP_PAGE_MISSING`) — earlier, real enforcement, but not a failure of these asserts. They remain as preconditions the fixture's contract owns, not assertions provable red by a product break.
- L2 (B6): the brief-JSON scan only trips on the `noreply`/`no-reply`/`no reply` spellings; a `no_reply` key or field does not match `/no.?reply/i`, and extra brief keys are dropped through `pageBrief` + schema anyway. Kept as the brief names it (the brief's own scan form).
- No unverified done-criteria. Criterion 1: reword green (`impl-e1-reword: 0`) and every kept assertion covered by a recorded red break or the L1 traced exception. Criterion 2: this report's per-deletion listing.

## check.fix — 2026-11-17

Refresh: prior base `7aa04d702b`, new base `e93f59dded`; prior head `f9475f379f`, handed-off head `17ce94e2d`. Prior reviewed base `7aa04d702b`, prior reviewed head `f9475f379f`.

Findings repaired (all three handed items; delegated-mode rule leaves test-expectation corrections and criterion proofs with A, so no workers):

- B F1: `start` token assert restored in `the top-N writer names the brief window fields` (commit `17ce94e2d`, Test-Change trailers for both files). Proven red alone: `check fix-start-token: 0` (substring `\bstart\b` left `starting`, which still matches — first attempt recorded), then `check fix-start-token2: 1` failing at `cross-site-copy-rule.test.ts:192`.
- B F2 / A F1: all missing criterion-1 break cases run against existing producers, each applied → owning file(s) → reverted:
  - `fix-no-contact-units: 1` — `prepare-briefs` skips contact+thank_you pages entirely → `contactBriefs.length > 0` red at test L56; prep took NO_UNITS so later asserts don't run (bun fails the test at its first failing expect).
  - `fix-no-contact-items: 1` — prep drops contact/thank_you units only → `contactItem.toBeDefined()` red at L70 and L128.
  - `fix-no-thankyou-item: 1` — prep drops thank_you only → `thankYouItem.toBeDefined()` red at L72.
  - `fix-render-exit: 1` — inject-context emit fails → `render.exitCode toBe(0)` red at L104 and L164. (A missing subroutine doc is unusable here: `fix-missing-contact` shows `prepare-briefs` itself builds contexts and halts `expectPrepOk` before the render stage.)
  - `fix-missing-chrome-doc: 1` — chrome-copy-instruction.md removed → `status:'ok'` red at L126, L133, L141 (patch test errors inside its own build, recorded).
  - `fix-delta-live-fail: 1` — repair-links.md removed → delta test `live.status` red at L240; `base.status` runs the same expression on the same missing file (mechanism-covered; a base-only regression cannot be produced inside a leaf worktree).
  - `fix-delta-mismatch: 1` — procedure splice dropped → `live.text toBe(expected)` red at L253; display procedure-count red at L125.
  - `fix-dup-chrome-facts: 1` — facts section emitted twice → `facts.length toBe(1)` red at L117.
  - `fix-parse-skip: 1` — over-length check skipped → `toThrow('CHROME_COPY_INVALID')` red at L184.
  - `fix-missing-display-rule: 1` — rule file removed → `existsSync(RULE_FILE)` red at L91.
  - `fix-empty-display-rule: 1` — rule file emptied → `ruleText.length > 0` red at L92.
  - `fix-missing-procedure: 1` — procedure file removed → `existsSync(PROCEDURE_FILE)` red at L123 (commit reordered the assert ahead of `build()`).
  - `fix-remedy-tokens: 1` — `methodology` removed from `ranked_list_client_link_wrong_item.remedy` → red at L197.
  - `fix-stops-before: 1` — `stops_before_client` injected into `ranked_list_section_missing.remedy` → `!toContain` red at L173.
  - `fix-no-contracts-splice: 1` — `kit.contracts` section dropped → `result.text.includes(line)` red at L52.
  - `fix-repair-pointers: 1` — `kit/quickref.md`/`reader-focus`/`cross-site-copy-rule.md` tokens removed from repair-paragraphs.md → reader L37 red and cross-site L97 red.
  - `fix-verify-restate: 1` — exempt bullet pasted into verify.md → reader exemption-loop red at L66 and cross-site rules-loop red at L84.

Grouped-break audit: every kept assertion is covered by a recorded failing `expect` (above + B1–B27, fix-start-token2, fix-no-contracts-splice), by same-token coverage on the identical expression (base-side `status`, reader's `cross-site-copy-rule.md` pointer token at L68 — same token proven at L84/L97/L37), or by a recorded reachability trace (L240's base-twin). No remaining untested kept assertion found.

Plan `## Implementation notes` updated with the test corrections and the coverage method. Final state: clean tree, `check fix-final-five: 0` (31 tests, 144 expects), `akrogon verify` → `verify leaf 17ce94e2db2bd77d9823d80ad0adea689fc0e7d2: green`.

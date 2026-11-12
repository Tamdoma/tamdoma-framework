# Review A: chrome-label-owner

Base `d41fd0ce3f062f52158fe65d0539473eee82e8c5`, reviewed head `ffa7d3117b17b3c6384ed9091a095fc77e7688d3`. Blind review; B's review not read.

## Evidence inspected

- Full `git diff d41fd0ce3f...ffa7d3117` (7 files) against plan D1–D7 and the brief's five done-criteria.
- `plan.md` decisions and recorded check runs; `implementation/report.md` and its cited logs (all present under `implementation/`, including the `check <label>:` receipts for c1/c2/c3 greens on the head and the three planning red demonstrations).
- Live surfaces: `buildContext` guard and insertion point, `subroutineFile` resolution, `batch.repairs` map (`chrome → targeted/repair-chrome`), `REPAIR_OWNERS` (chrome absent — no cross-owner refusal for satellite units), `emitDir` for both callers, `parseChromeJson`, `chrome.schema.json` consumers (test-only), `check-chrome-set.ts`.
- `akrogon verify` on head `ffa7d3117` → green (receipt observed in implement pass output).

## Judgment per criterion

1. Contexts once/owner-value/moved-together — covered by `chrome-label-context.test.ts` (prep, chrome batch, fit render, patched-owner 34-char case), green on head. The guard (`skillName` + `selected` membership) cannot fire elsewhere: only `write-satellite-batch` maps `chrome → targeted/repair-chrome`, and only `write-satellite-content` selects `phases/prep`. Byte-compare confirms no-chrome outputs are the base build's verbatim.
2. Documents and brief carry no number or word count — both docs reworded to the printed limit; `label_constraints` dropped from `repairBrief` and asserted absent by the real `runVerify` output. The `label over 22 chars` mutation name in `verify-network.test.ts` is a runtime-message assertion, not document text — correctly kept per D5.
3. Parser edges — four-word-inside-cap, at-cap, over-cap `CHROME_COPY_INVALID`, blank, all new cases green; word-rule and off-by-one violations demonstrated red at planning (logs `c3-red-word-rule`, `c3-red-off-by-one`).
4. Byte-for-byte unchanged contexts — green vs the base `context-build.ts` for a no-chrome batch and three routes; the `## Chrome facts` line sits inside `buildSlotRender` output, which is what `fitSlot` measures.
5. Cross-site prose rule untouched — the diff edits only the label bullet and enforcement sentence in the instruction; `dedupe-chrome` and `findChromeCollisions` untouched.

Test rules: tests committed before product code (`9c25db2ac` before `e462e693d`), `Test-Change:` trailers present and correctly cited for both modified old test files; the new file needed none. A's in-pass expectation correction on the new file is scoped to the printed fact, which is the right binding for "shows the limit once" — documents legitimately name `## Chrome facts` now.

Docs: `write-satellite-content/SKILL.md` table row still accurately names the file's purpose; `write-satellite-batch` Work text is not falsified (it enumerates, not exhausts). No `AREA.md` in the diff. No lessons touched. No covered operations launched; no count lines owed.

## Nits

- **N1** — `.claude/skills/write-satellite-content/data/chrome.schema.json` still carries `maxLength: 22` on `nav_labels` values and `menu_label`. Concern: a second numeric copy of the rule survives; if `MAX_LABEL_LENGTH` ever changes, the contract doc drifts silently (it is test-consumed only — `parseChromeJson` never reads it). Deferred because the design's owned surfaces explicitly exclude the chrome schema ("the leaf does not touch … the chrome schema"). Promotion evidence: a change to `MAX_LABEL_LENGTH` — at that point the schema becomes wrong and the `chrome schema` tests in `chrome-copy.test.ts` stop agreeing with the parser.

## Verdict

`nits`

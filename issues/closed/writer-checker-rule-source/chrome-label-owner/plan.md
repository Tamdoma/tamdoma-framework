# Plan: chrome-label-owner

## Decisions

- **D1.** `buildContext` (`_shared/scripts/context-build.ts`) appends two sections when `!batch && skillName === 'write-satellite-content' && selected.includes('phases/prep')` or `batch === undefined !== true` — i.e. `batch` truthy `&& skillName === 'write-satellite-batch' && selected.includes('targeted/repair-chrome')`: `## Subroutine: shared/chrome-copy-instruction` (the whole file, read through the same `subroutineFile` resolution) and `## Chrome facts` with one line `- Label limit: ${MAX_LABEL_LENGTH} characters`. `MAX_LABEL_LENGTH` is imported from `../libraries/chrome-copy`. The append sits after the selected-documents sections and before the unconditional `## Log facts`, inside `buildContext`, so `inject-context.ts` (render) and `batch-size-fit.ts`/`buildSlotRender` (fit) measure the same input. Exact-once holds structurally: `selected` is deduped by `seen`, and tests assert each section occurs once.
- **D2.** `shared/chrome-copy-instruction.md` changes one bullet and one sentence: the `## Label rules (both contracts)` bullet drops "1-3 words and" and replaces "at most 22 characters" with a reference to the printed limit ("at most the label limit printed under `## Chrome facts`"); the closing enforcement paragraph's "a label over 22 characters" becomes "a label over the printed limit". The word rule, both restated numbers, and the describes-its-page advice all live or die in this one file — the advice stays.
- **D3.** `targeted/repair-chrome.md`: `spec_path` frontmatter description loses "and the label constraints"; the two list bullets that state "1-3 words" and "22 characters" are reworded to "the label limit printed under `## Chrome facts`". Every other constraint line stays.
- **D4.** `verify-network.ts` `repairBrief` chrome branch drops `label_constraints: { min_words: 1, max_words: 3, max_length: MAX_LABEL_LENGTH }` whole and the `MAX_LABEL_LENGTH` import goes with it; the comment is updated to stop naming "label constraints".
- **D5.** `verify-network.test.ts` line ~4079: `expect(brief.label_constraints).toEqual({min_words:1,max_words:3,max_length:22})` becomes `expect('label_constraints' in brief).toBe(false)` — an absence assertion so the field cannot silently return under another name. The `label over 22 chars` mutation at ~4048 stays: it exercises the checker's runtime message, which still prints the constant's value; it is a code assertion, not document text.
- **D6.** No paid run and no model stage. All proofs are free and run the real `buildContext`, `buildSlotRender`, `parseChromeJson` and `verify-network.ts` paths. (binding: C4 free-delivery correction, standing design)
- **D7.** Nothing under `issues/` is touched. `chrome-copy.ts`'s value and `requireLabel`, `check-chrome-set.ts`, `dedupe-chrome.ts`, the renderer and `dev-render-satellite/test/fixture-ctx.ts` (read-only importer) are untouched.

## Read-first

- `docs/reference-index.md` → `.claude/skills/AREA.md` conventions; satellite lane skills `write-satellite-content`, `write-satellite-batch`.
- `.claude/skills/_shared/scripts/context-build.ts` — `buildContext`, `selected`, `section()`, `subroutineFile()`, `## Log facts` append (D1 insertion point).
- `.claude/skills/_shared/libraries/chrome-copy.ts` — `MAX_LABEL_LENGTH`, `requireLabel`, `parseChromeJson`.
- `.claude/skills/write-satellite-content/subroutines/shared/chrome-copy-instruction.md` — `## Label rules (both contracts)`, enforcement paragraph.
- `.claude/skills/write-satellite-content/subroutines/targeted/repair-chrome.md` — frontmatter `spec_path` description, item-resolution bullets.
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — `repairBrief` chrome branch (~line 2558), `MAX_LABEL_LENGTH` import (line 44).
- `.claude/skills/write-satellite-content/test/verify-network.test.ts` — chrome variants loop (~4048) and brief assertions (~4064–4079).
- `.claude/skills/_shared/libraries/chrome-copy.test.ts` — `VALID_CHROME`, `expectChromeHalt`, the existing over-cap case (~129).
- `.claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts` — the in-process `buildContext` test pattern to copy.
- `.claude/hooks/tests/harness/linked-repo.ts` — `createLinkedRepo` for the base-module and changed-owner copies.
- `.claude/hooks/tests/fixtures/size-fit/size-fit-copy.ts` — reference for why `context-build.ts` must be a real file, not a symlink.
- `learnings/LESSONS.md` — no matching lesson mechanism for this leaf.

## Needed interfaces (all exist)

- `buildContext({skillName, handoffPath, routeArg?})`, `buildSlotRender(slot, handoffPath)`, `BuildResult` — `_shared/scripts/context-build.ts`.
- `parseChromeJson`, `MAX_LABEL_LENGTH`, `ChromeCopyHalt` — `_shared/libraries/chrome-copy.ts`.
- `createLinkedRepo(prefix, opts)` — `.claude/hooks/tests/harness/linked-repo.ts`.
- `subroutineFile(entry)` — internal to context-build; resolves `<emitDir>/subroutines/<entry>.md`, so `'shared/chrome-copy-instruction'` resolves with no new resolution code.
- `spawnSync('git', ['show', <ref>:<path>])` for the base `context-build.ts` bytes — precedent: `verify-aliases.test.ts` `manifestAt`.

## Open-for-the-plan answers (design)

- **Prep delivery today:** `prep` route selects `phases/prep`; `subroutines/phases/prep.md` line 54 *tells the session to follow* `subroutines/shared/chrome-copy-instruction.md`, but `buildContext` does not include the file — the session opens it itself. Per the design, this leaf includes it via the D1 append.
- **Append guard:** the selected names are `phases/prep` (prep route) and `targeted/repair-chrome` (batch `repairs: { chrome: targeted/repair-chrome }` map entry). Guard on `skillName` + `selected` membership as in D1 — explicit, no frontmatter key, no registry (transport binding).
- **Whole file vs. label part:** the whole `chrome-copy-instruction.md`. It also holds the selection contract the repair document already sends the writer to for `nav_routes` findings; splitting would create a second file to keep in step.
- **Other restatements of 22:** searched `.claude/skills/` — the set is exactly `chrome-copy-instruction.md` (lines 28 and 52), `repair-chrome.md` (lines 11, 22, 27), `verify-network.ts` (the `label_constraints` object), and the two test assertions. No other `.md` in the content skills or `_shared` states the number for labels.

## Units / waves

Every unit here shares paths or writes adjacent lines of the same files; the run is one implementer.

- **U1 — the whole leaf** (serial-solo, A implements per implement-issue's serial-solo rule):
  - owns: `.claude/skills/_shared/scripts/context-build.ts`, `.claude/skills/write-satellite-content/subroutines/shared/chrome-copy-instruction.md`, `.claude/skills/write-satellite-content/subroutines/targeted/repair-chrome.md`, `.claude/skills/write-satellite-content/scripts/verify-network.ts`, `.claude/skills/write-satellite-content/test/verify-network.test.ts`, `.claude/skills/_shared/libraries/chrome-copy.test.ts`, `.claude/skills/write-satellite-content/test/chrome-label-context.test.ts` (new).
  - uses shared test resources: none (all handoffs are tmpdir JSON; the linked copy is a mkdtemp symlink tree, cleaned by `cleanup()`).
  - docs affected: the two subroutine docs listed (each loses its restated number and word rule); no other agent or human doc is affected — `write-satellite-content/SKILL.md` subroutine table needs no line change (its row names the file, not the rule), and no README/quickref restates the label limit.

## Done-criteria → proofs

### C1. Prep context and chrome-repair batch context each show the label limit once with the owner's value and hold the label rules once; a change of the owner's value moves both contexts and the checker's verdict together.

- **Test:** `chrome-label-context.test.ts`.
  - *prep case:* `buildContext({skillName:'write-satellite-content', routeArg:'prep'})` on a tmpdir handoff → `result.text` contains the `## Subroutine: shared/chrome-copy-instruction` section once, the `## Label rules (both contracts)` heading once, and the `## Chrome facts` section with exactly one `Label limit:` line whose number is `${MAX_LABEL_LENGTH}` imported by the test from `./chrome-copy`.
  - *batch case:* `buildContext({skillName:'write-satellite-batch'})` on a tmpdir handoff with `work.items: [{unit_id:'site-1/chrome', unit_type:'chrome', repair:{kind:'chrome'}, path:'site-1/04-content/chrome.json', spec_path:'site-1/04-content/briefs/repairs/chrome.json'}]` → same once-assertions.
  - *changed-owner case:* `createLinkedRepo` with `realFiles` = `context-build.ts` + `libraries/chrome-copy.ts`; the copy's `chrome-copy.ts` is sed-patched to `MAX_LABEL_LENGTH = 34`. The copy's `buildContext` run on the same prep and batch handoffs prints `Label limit: 34 characters`; the copy's `parseChromeJson` accepts a 34-char `menu_label` and halts on a 35-char one, while the live `parseChromeJson` halts on 23. The hand-written 34 proves contexts and verdict move with the one export.
  - *fit case:* `buildSlotRender('fit-probe', <same batch handoff>)` → `render.text` contains the `Label limit:` line — proof the printed limit sits inside the render the batch-size-fit measures (criterion 4's fit clause).
- **Size:** seconds. **Rerun trigger:** any change to `context-build.ts`, `chrome-copy.ts`, the instruction file, or `write-satellite-batch`/`write-satellite-content` frontmatter.
- **Conditions a decision could break → case (per skill's condition-check rule):**
  - D1 could fire twice or for the wrong selection → once-assertions + C4 byte-compare.
  - D1 could print a second copy of the number (hardcode) → the value is `MAX_LABEL_LENGTH` interpolated; the changed-owner case fails if it isn't.
  - The instruction could appear twice for the repair writer (once via `selected`, once via the append) → the repair context asserts the section count is 1; `repair-chrome.md` stays selected once via `seen`.
  - The append could land outside `buildContext` (fit would miss it) → the fit case reads `buildSlotRender` output.
  - Red at planning: the file does not exist yet — run is red before U1's product edit.

### C2. No document states the label limit as a number or a word count for labels; the chrome repair brief has no `label_constraints`.

- **Test:**
  - `chrome-label-context.test.ts` doc cases: `chrome-copy-instruction.md` and `repair-chrome.md` contain no `22`, no `1-3 words`, no `1 to 3 words`, no `word count` label rule (regex `\b1[-–]3 words\b` and `\b22\b`); the instruction file retains the prose four-word rule bullet (feeds C5).
  - `verify-network.test.ts` brief assertion (D5) — the real `repairBrief` output written at `spec_path` by a real `runVerify` carries no `label_constraints` key.
- **Size:** seconds. **Rerun trigger:** doc edits in the two files, `repairBrief` changes.
- **Conditions:** the only reachable way to reintroduce a number is editing the two docs or the brief object — both covered. A number printed elsewhere in context is permitted (it is the printed fact, the owner's export); the assertion is scoped to documents and the brief, not context.
- **Red at planning:** both doc files state `22` and `1-3 words` today; the brief carries the field today.

### C3. The chrome check accepts a four-word label inside the limit, refuses one character over the limit as `chrome_copy_invalid`, and refuses a blank label.

- **Test:** `chrome-copy.test.ts` additions — `parseChromeJson(VALID_CHROME with menu_label 'New Personal Injury Care')` returns ok (4 words, 23 chars > 22 would fail; use `'New Root Canal Care'` = 19 chars, 4 words — verify against `MAX_LABEL_LENGTH`); `menu_label` of `MAX_LABEL_LENGTH` chars passes, `MAX_LABEL_LENGTH + 1` throws `ChromeCopyHalt` with `code === 'CHROME_COPY_INVALID'`; blank `'   '` throws `CHROME_COPY_INVALID`. (The verify-emitted `chrome_copy_invalid` code is already covered by the 4048-loop mutation; the parser halt code is the same refusal the gate maps.)
- **Existing coverage kept:** over-limit and blank fields already have cases; the new tests make the criterion self-contained at the smallest boundary (`parseChromeJson`).
- **Size:** seconds. **Rerun trigger:** `chrome-copy.ts` edits.
- **Conditions → cases:**
  - A word-count refusal sneaking back into `requireLabel`/`parseChromeJson` → the four-word case. Demonstrated red at planning by temporarily adding `if (value.trim().split(/\s+/).length > 3) throw …` to `requireLabel`, running the file, reverting.
  - An off-by-one on the cap (refuses at-limit) → the exactly-at-limit case, red via the same temporary tightening (`>` → `>=`).
  - Blank acceptance → covered existing; the new blank case pins it.

### C4. No-chrome batch contexts and no-chrome routes are byte-for-byte unchanged; the printed limit is inside what batch size fit measures.

- **Test:** `chrome-label-context.test.ts` byte-compare case.
  - Source the base `context-build.ts` via `git show ${process.env.AKROGON_BASE ?? 'HEAD'}:.claude/skills/_shared/scripts/context-build.ts` into a `createLinkedRepo` `realFiles` copy; dynamic-import both `context-build` modules.
  - For each of: (a) `write-satellite-batch` with an `article` create + a `display` repair + a `links` repair unit (all non-chrome selected docs), (b) `write-satellite-content` routes `verify`, `finalize`, `default` — assert live `buildContext(...).text === copy.buildContext(...).text`, byte for byte. No-chrome batches select no touched document, so live docs serve both builds.
  - The fit clause is covered by the C1 fit case (`buildSlotRender` text carries the line; `fitSlot`/`checkFit` measure `render.text`).
- **Size:** seconds. **Rerun trigger:** `context-build.ts` edits. (With `AKROGON_BASE` unset post-merge the base is HEAD — the case trivially passes and remains a regression tripwire while the env is set.)
- **Conditions → case:** D1's guard could reach non-chrome selections (guard dropped, wrong `skillName`, or substring match) → byte-compare; demonstrated red at planning by temporarily appending unconditionally, reverting.
- **Red at planning:** byte-compare is green at base (identical modules) — its red demonstration is the temporary-edit run, recorded below.

### C5. The cross-site prose repeat rule (from four words) is untouched in text and check.

- **Test:** doc case in `chrome-label-context.test.ts` asserts the instruction file still contains the prose four-word rule bullet verbatim ("a string of 4 or more words may never repeat across any site pair"); `test:satellite-content` runs `dedupe-chrome.test.ts` unchanged, which covers the check side. The leaf's diff does not touch `dedupe-chrome.ts` or `findChromeCollisions`.
- **Size:** seconds. **Rerun trigger:** edits to `chrome-copy-instruction.md` or `dedupe-chrome.ts`.

## Check runs (all via `akrogon run-check` on commit `afcfd0077`'s tree unless noted)

| name | command | observed |
|---|---|---|
| `c1-context-delivery` | `bun test --isolate ./.claude/skills/write-satellite-content/test/chrome-label-context.test.ts` | RED at base, exit 1 — 5 fail: prep context lacks the instruction/limit, chrome batch lacks them, slot render lacks the line, patched-owner case finds no append, docs still state `22` and `1-3 words`. Byte-compare and prose-rule cases pass. `check c1-context-delivery: 1 …/check-c1-context-delivery-1794402487355-663091.log` |
| `c2-brief-shape` | `bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts` | RED at base, exit 1 — `verify-network > chrome gate: every invalid shape emits one site/chrome repair routed kind chrome with a full brief` fails on the absence assertion; 153 pass. `check c2-brief-shape: 1 …/check-c2-brief-shape-1794402494398-668238.log` |
| `c3-label-edges` | `bun test --isolate ./.claude/skills/_shared/libraries/chrome-copy.test.ts` | GREEN at base, exit 0 — 16 pass including the new four-word, at-cap and blank cases (existing behaviour; the leaf removes a text rule, no parser change). `check c3-label-edges: 0 …/check-c3-label-edges-1794402495892-671919.log` |

Temporary-red demonstrations (each applied, run, then reverted before the test commit):

- `c3-red-word-rule`: temporary `requireLabel` word-count throw in `chrome-copy.ts` → `parseChromeJson accepts a four-word label inside the length cap` fails with `CHROME_COPY_INVALID: site-7 - menu_label: label over 3 words`. `check c3-red-word-rule: 1 …/check-c3-red-word-rule-1794402505715-681671.log`
- `c3-red-off-by-one`: temporary `>` → `>=` on the cap → `accepts a label at exactly the length cap` fails with `label over 22 chars: 22`. `check c3-red-off-by-one: 1 …/check-c3-red-off-by-one-1794402509770-685861.log`
- `c4-red-unguarded-append`: temporary unconditional `## Chrome facts` push in `buildContext` → `contexts without chrome-copy writers are byte-for-byte the base build` fails (live text differs from base module output on all four cases). `check c4-red-unguarded-append: 1 …/check-c4-red-unguarded-append-1794402516572-693368.log`

No criterion needs new proof machinery: every proof runs through `bun test` (a `bun:test` runner that exists at `AKROGON_BASE`) or the direct `buildContext`/`parseChromeJson` calls.

## Note for review (design-vs-brief)

None — brief and design agree. The `dev-render-satellite/test/fixture-ctx.ts` importer of `MAX_LABEL_LENGTH` is read-only fixture code, untouched by design.

## Credentials

`akrogon status chrome-label-owner`: `env_names: []`, no `Missing:` lines — nothing blocked.

# Plan: writer-move-duties

Synthesis from brief.md and design.md (locked 1a, 2b; 6a split names this leaf). No credentials are named by the design; `akrogon status` shows no `Missing:` env lines. No paid or live operation: templates, prep guidance and one test file only (decision 4a).

## Read-first

- `docs/reference-index.md` (grounding index) → `.claude/skills/AREA.md`, fixture spine README.
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-home.md` — Duties and Validation being rewritten.
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-about.md` — same.
- `.claude/skills/write-satellite-content/subroutines/phases/prep.md` — Editorial direction paragraph (criterion 3).
- `.claude/skills/write-satellite-content/test/direction-instructions.test.ts` — instruction-proof test file where new cases land.
- `.claude/skills/write-satellite-content/test/direction-gate.test.ts` — gate behavior (criterion 4 proof).
- `.claude/skills/write-satellite-content/test/direction-fixture.ts` — direction fixture writer, unchanged.
- `.claude/skills/write-satellite-content/scripts/editorial-direction.ts` — DIRECTION_SCHEMA, unchanged.
- `.claude/skills/write-satellite-content/scripts/check-editorial-direction.ts` — gate script, unchanged.
- `.claude/hooks/tests/client-voice-spine.test.ts` — satellite lane: `prepare-briefs` on the Summit seed reproduces recorded briefs (criterion 4 proof).
- `.claude/skills/write-review-copy/subroutines/lanes/satellite.md` — Page job consumer; wording stays valid, unchanged.
- `learnings/LESSONS.md` — instruction-prose tests check bounded tokens and meaning, never verbatim sentences (2026-09-30, 2026-10-01); bun test needs `./` prefix (2026-09-13); `Test-Change:` trailers are single lines in the final trailer block (2026-10-24); leaf worktree needs `bun install` before checks (2026-10-05).

## Decisions

- D1 — Home duties list becomes the design's corrected wording verbatim (identity-only fields + never-opens-with-self-description, local-claims-only, never `[[BODY_LINK_HOST]]` in the final paragraph + footer renderer-owned, one who-writes paragraph anywhere under no heading) plus the line "The section plan comes from `direction.section_intents`." The five move bullets (opening on what the reader came for, core-service summary, local proof, next step, closing line) are deleted, not reworded. The client-link sentinel line, the direction-wins precedence paragraph, the dilutor link rule and the Validation block stay.
- D2 — About duties become: identity statements only from `editorial_identity` fields (`site_reason`, `topic_focus`, `research_method`, `voice`) + the never-opens-with-self-description line; a timeline only when supplied facts support it; the section-plan line. The opening-on-what-the-reader-came-for bullet and the ordered scope/method/values/geography/calm-next-step bullets are deleted. Validation bullet 2 ("Every identity statement states only its `editorial_identity` field…") stays — it still states a valid duty; the spliced-inputs supplied-facts rule and link rules are untouched.
- D3 — Prep Editorial direction gains two constraints in place: `section_intents` are this site's own editorial moves chosen from its purpose and evidence, never a restatement of the page kind's duties; `reader_purpose` names this publication's purpose in its own words, never a sentence pattern shared with sibling sites. The existing required-facts and read-only-context sentences stay.
- D4 — `editorial-direction.ts` DIRECTION_SCHEMA, `data/page-brief.schema.json`, `check-editorial-direction.ts`, `direction-fixture.ts` and every fixture/recording are byte-untouched. Criterion 4 relies on existing proofs.
- D5 — New cases land in `direction-instructions.test.ts` (the file that already scans page-kind files and prep.md). Assertions are bounded presence/absence patterns, never verbatim prose.
- D6 — Consumers `lanes/satellite.md` Page job and `kit/quickref.md` stay byte-identical: "a duty the body lacks is a brief miss … against the brief's `direction.section_intents`" and the direction-precedence paragraph name no removed move.
- D7 — The test commit carries `Test-Change:` trailer lines citing `direction-instructions.test.ts` (single lines, final trailer block).

Open-for-the-plan questions in the design: none stated; corrections were folded into the locked decisions above.

## Checklist (waves)

Wave 1 — one unit, serial-solo (the whole leaf is three files whose tests live in one file; a second unit would share both the test file and the template boundary, so no parallel split is honest):

- U1 (A, this seat): edit `page-kind-home.md`, `page-kind-about.md`, `prep.md` per D1–D3; extend `direction-instructions.test.ts` per D5. Owned paths: those four files. No shared test resource.

Doc checklist (one line each): `write-satellite-batch/SKILL.md` unaffected (kind→subroutine map only); `write-satellite-content/SKILL.md` units table unaffected (describes body generation, no moves); `lanes/satellite.md` unaffected per D6; `kit/quickref.md` unaffected per D6; `phases/verify.md`, `finalize.md`, `display-copy.md`, `subroutines/shared/disclaimer-instruction.md`, `cross-site-copy-rule.md` unaffected (name none of the removed duties); hooks/workflow docs unaffected. No doc outside the four touched files is affected.

## Criterion → observation mapping

Each command runs through `akrogon run-check --name <label> -- <cmd>`; `bun test` paths get the `./` prefix.

### Criterion 1 — templates name no ordered moves; both state the section plan comes from `direction.section_intents`

- Observation: file text of both templates. Before: home prescribes opener/service-set/local-proof/next-step/closing sequence, about prescribes opener + scope→method→values→geography→next-step order. After: no move bullets remain; both state "The section plan comes from `direction.section_intents`."
- Product failure caught: the reported formula — every home/about restating the same ordered moves.
- Command: `akrogon run-check --name c1-move-duties -- bun test ./.claude/skills/write-satellite-content/test/direction-instructions.test.ts` (new cases `home names no fixed opening or closing move` and `about names no fixed move order` assert absence of the move bullets and presence of the section-plan line).
- Size: seconds. Rerun trigger: any edit to either template.

Condition trace (kept-state per condition): the criterion's "names no … duty" is a file-text state; a decision can re-break it only by re-adding a move bullet — the new absence assertions catch that at the file itself. Temporary-edit demonstration: current text already violates it (the old bullets exist), so the new tests run red on the unedited file; recorded below.

### Criterion 2 — fidelity duties still stated

- Observation: file text. Kept duties the new tests pin — home: `site_reason` + never-open-self-describing + `proper_noun_allowlist` + disclaimer pointer (existing test) + `supplied_facts` local-claims bound + `[[BODY_LINK_HOST]]`-never-in-final-paragraph + who-writes-under-no-heading (new test); about: `site_reason` + never-open + disclaimer (existing) + dilutor link rule outside the footer + supplied-facts-absent-means-no-one-named (new test).
- Product failure caught: an over-deletion that strips a binding fidelity duty along with the moves.
- Command: same `bun test ./.claude/skills/write-satellite-content/test/direction-instructions.test.ts` (existing `home and about forbid…` case + new `home keeps fidelity duties` / `about keeps fidelity and link duties` cases).
- Size: seconds. Rerun trigger: any edit to either template.

Condition trace: each kept duty is file text the D1/D2 edits could drop — each gets a presence assertion. Temporary-edit demonstrations recorded below: (a) remove the who-writes bullet from the current home file → red on the new home case; (b) remove the self-description ban from the current about file → red on the existing + new about assertions.

### Criterion 3 — prep guidance on intents and reader_purpose

- Observation: `prep.md` Editorial direction paragraph. Before: intents described only as "an ordered list of reader-facing intents". After: guidance also binds intents to the site's own moves (never a restatement of the page kind's duties) and `reader_purpose` to the site's own words (never a sibling sentence pattern).
- Product failure caught: prep continuing to teach restating page-kind duties as intents and a shared `reader_purpose` sentence pattern.
- Command: same test file (new case `prep states intents are the site's own moves and reader_purpose is its own words`).
- Size: seconds. Rerun trigger: any edit to prep.md's Editorial direction section.

Condition trace: the criterion's state is guidance presence; re-breakable by deleting or reversing the constraint — temporary edits recorded below: (a) prepend "restate the page kind's duties as" to the `section_intents` description → red on the never-restate assertion; (b) replace `reader_purpose` guidance with a shared-pattern instruction → red on the own-words assertion.

### Criterion 4 — schema, brief schema, gate and recordings behave as before

- Observation: existing proofs unchanged. `DIRECTION_SCHEMA` and the gate are unchanged code; proof is the direction-gate suite staying green on the same behaviors (schema failure, missing kind, cross-site collision, update-cycle read-only). The Summit seed replay is `client-voice-spine.test.ts` satellite lane case (a): real `prepare-briefs` on the seed reproduces recorded briefs (with only the retired `contact_form_fact` tolerated). Recorded fixture replays are transcript-byte replays that never re-read the live templates, so they cannot drift from an instruction edit.
- Product failure caught: an accidental schema/gate/brief-builder change shipped under cover of an instruction edit.
- Commands: `akrogon run-check --name c4-direction-gate -- bun test ./.claude/skills/write-satellite-content/test/direction-gate.test.ts` and `akrogon run-check --name c4-summit-replay -- bun test ./.claude/hooks/tests/client-voice-spine.test.ts` (plus `content-batch-schemas.test.ts` for the brief schema boundary in the same suite run).
- Size: gate test ~seconds; client-voice-spine ~minutes (staged replay, no paid calls). Rerun trigger: any edit under `scripts/`, `data/` or fixture trees — for this leaf it is a one-time regression observation, not a standing red-candidate.

Condition trace: "behave as before" is only breakable by a code/schema/fixture edit; D4 forbids any, and the leaf diff will show none. Demonstration of the existing proof's sensitivity: temporary edit dropping `section_intents` from `DIRECTION_SCHEMA.required` → `direction-gate.test.ts` case `a missing file fails; a schema-invalid file fails naming its field` goes red (recorded below); the Summit (a) comparison needs no break-demonstration since it is a byte-equality check over every brief key (a deliberate change cannot pass it by construction).

## Temporary-edit red demonstrations (recorded at planning, reverted before the test commit)

Logged via `akrogon run-check`; outputs cited by their `check <label>: <exit> <path>` lines:

1. c1: new-case assertions against the unedited templates → red: `check c1-new-cases-red: 1 implementation/check-c1-new-cases-red-1793802461670-3463343.log` (move bullets still present; section-plan line absent).
2. c2a: who-writes bullet deleted from `page-kind-home.md` → red on `home lost the who-writes duty`: `check c2a-who-writes-break4: 1 implementation/check-c2a-who-writes-break4-*.log`; reverted.
3. c2b: both self-description mentions deleted from `page-kind-about.md` (deleting only the Duties mention left the Validation mention green — a real consumer-duplicate lesson) → red on `page-kind-about.md must forbid the self-descriptive opening`: `check c2b-self-desc-break2: 1 implementation/check-c2b-self-desc-break2-*.log`; reverted.
4. c3a: `section_intents` guidance changed to prescribe restating the page kind's duties → red on `prep must bind intents to the site's own moves`: `check c3a-intents-restate2: 1 implementation/check-c3a-intents-restate2-*.log`; reverted.
5. c3b: `reader_purpose` guidance changed to a shared sentence pattern → red on `prep must bind reader_purpose to the site's own words`: `check c3b-purpose-pattern: 1 implementation/check-c3b-purpose-pattern-*.log`; reverted.
6. c4: `minItems: 1` dropped from `DIRECTION_SCHEMA` `section_intents` items in `editorial-direction.ts` → direction-gate case `a missing file fails; a schema-invalid file fails naming its field` red (site-3 no longer reported): `check c4-schema-break2: 1 implementation/check-c4-schema-break2-1793802599544-3501282.log`; reverted. Note: dropping `section_intents` from `required` stayed green (`check c4-schema-break: 0`) because the gate's missing-kind rule catches the same failure — the schema's per-kind `minItems` is the sensitive constraint.

## Post-edit criterion observations

- `check instructions-green: 0 implementation/check-instructions-green-1793802634407-3504318.log` — 32 pass; criteria 1–3 all green on the edited templates and prep.md.
- `check c4-direction-gate: 0 implementation/check-c4-direction-gate-1793802638104-3504677.log` — gate behaviors unchanged.
- `check c4-summit-replay: 0 implementation/check-c4-summit-replay-1793802649436-3505606.log` — 186 pass including satellite lane (a): real prepare-briefs reproduces recorded briefs.
- `check c4-brief-schemas: 0 implementation/check-c4-brief-schemas-1793802652017-3509247.log` — brief/evidence/manifest schema boundary unchanged.

## Commits

- `test(writer-move-duties): planned reds for move-duty removal and prep guidance` — Test-Change trailer citing the test file.
- `feat(writer-move-duties): drop ordered move duties from home and about; bind intents and purpose to the site` — the three instruction files.

## Commit order

1. Test additions to `direction-instructions.test.ts` with `Test-Change:` trailer citing the file — committed red (the moved-duty absences fail until U1 lands; intended red is never compared against a spec).
2. Template + prep.md edits (D1–D3).
3. Criterion commands green; then `akrogon phase writer-move-duties implement --slot A`.

# Brief 3: committed fixtures for apply-change proofs and tests

## 1. Goal

Plan U3. Create the minimal committed fixture artifacts that the live `apply-change` proof runs (Wave 3) and the blocking leaf test (Wave 2) share: one composition-maps directory with a single editable prop, and one content file with a single editable passage.

## 2. Acceptance criteria

- `.claude/hooks/tests/fixtures/apply-change-routes/compositions/composition-maps/custom/homepage.json` exists: a `composition-v1` object with `page: "/"`, `pageType: "CUSTOM"`, `title: "Home"`, and a `sections` array of exactly two entries; the `order: 2` section carries `"component": "comp-section-service-area-grid"`, `"shape": "service-area-grid"`, and `"variant": "base"` — this is the named prop the live edit flips.
- `.claude/hooks/tests/fixtures/apply-change-routes/compositions/composition-maps/_composition-notes.md` exists: a short notes file that must never be modified by the proof.
- `.claude/hooks/tests/fixtures/apply-change-routes/writing/pages/drain-cleaning.md` exists: a short markdown page (frontmatter `title`/`slug`, one `# Drain Cleaning in Springfield` heading, a first paragraph containing the exact sentence `Our licensed plumbers clear drains fast.`, and one `## What's included` section with two bullets). The named passage is that first paragraph.
- A second page `.claude/hooks/tests/fixtures/apply-change-routes/writing/pages/water-heater-repair.md` exists with the same shape and the sentence `We replace water heaters the same day.` — the non-target file.
- Both JSON files parse; the markdown files are non-empty.
- Copy this manifest into `.claude/hooks/tests/fixtures/apply-change-routes/README.md`: a short file describing each fixture's role and naming `custom/homepage.json` (variant prop of the order-2 section) and `drain-cleaning.md` (first paragraph) as the two edit targets.

## 3. Read-first

- `.claude/skills/design-create-compositions/kit/fixtures/canonical-section-coherence/positive-local-business.json` — real composition shape to imitate (the `composition` object inside it).
- `.claude/skills/design-create-compositions/subroutines/targeted/apply-change.md` — required input is `composition_maps_path`.
- `.claude/skills/write-content/subroutines/targeted/apply-change.md` — required input is `content_path`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

New directory `.claude/hooks/tests/fixtures/apply-change-routes/` owning:

- `compositions/composition-maps/custom/homepage.json`
- `compositions/composition-maps/_composition-notes.md`
- `writing/pages/drain-cleaning.md`
- `writing/pages/water-heater-repair.md`
- `README.md`

Interfaces consumed downstream (do not create these; Wave 2/3 does):

- The live runner copies `compositions/` and `writing/` into the trusted consumer at `.temp/apply-change-proof/…` and hands `composition_maps_path` / `content_path` plus `outputs.log_path` handoffs.
- The blocking test replays `recordings/` written beside these fixtures by the proof checker.

## 5. Do-not

- No handoff JSONs, no test code, no runner code — other units own those. Reason: this unit ships only the artifact fixtures both sides consume.
- Do not reuse or copy a huge real fixture; keep every file under ~40 lines. Reason: fixtures must stay reviewable and stable for diff assertions.
- Do not place fixtures under `.temp/` — they must be committed. `.temp` is rebuilt.
- If the composition-v1 schema forces fields beyond the listed ones, add only what the schema requires; if it forces a whole extra section/file set, return a mismatch with the schema citation.

## 6. Ordered steps

1. Write `compositions/composition-maps/custom/homepage.json` (criterion 1).
2. Write `compositions/composition-maps/_composition-notes.md` (criterion 2).
3. Write the two `writing/pages/*.md` files (criteria 3-4).
4. Write `README.md` (criterion 5).
5. Validate: `bun -e "JSON.parse(await Bun.file('.claude/hooks/tests/fixtures/apply-change-routes/compositions/composition-maps/custom/homepage.json').text())"` exits 0.
6. Run the changed-tests command; paste results.

Advisory size: 5 files, under 20 turns.

## 7. Commands

`AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062 bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

Done when criteria hold and the command exits 0. Commit one commit on your worktree HEAD with message `apply-change-routes: proof fixtures for compositions and write-content apply-change`, return the commit ID, and fill the report lines below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

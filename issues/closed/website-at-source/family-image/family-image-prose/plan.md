# Plan: family-image-prose

Direct synthesis from `brief.md` + `design.md` (signposts 1a–9a "a", image-source pick 2a + the leaf correction moving the `by_page` line to composer-picks-photos) against the live worktree. No credentials named (`env_names: []`, readiness grants/inputs empty; `akrogon status` shows no `Missing:` lines). No "Open for the plan" questions in the design. Standing-design interpretation is locked in the design: prose only plus existing proofs; no new check.

## Path

Prose-only leaf. `FILENAME_CONFLICT` is prose only — no script, fixture, or JSON in the repo holds the string outside the three doc files (verified: `grep -rln FILENAME_CONFLICT` over the whole tree returns only the two doc files; the third is `whole-skill-default.md`'s paraphrase without the literal). The `template-composition.md` `by_page` line ("You may use one photo for every member") already landed at HEAD via commit 3f3dd8779c (composer-picks-photos, which the correction assigns the line to) — this leaf owns no line there.

## Decisions

- **D1 (`media-asset-integration.md` Step 3B).** Delete item 3 "Filename-conflict rejection" (the bullet block, HALT message and `shared/` exception) and the first row of the "Rejection keyword table" ("Service slug A in path … -> HALT: FILENAME_CONFLICT"). Keep item 3's sibling: the `generic|stock|placeholder` table row stays — it emits a WARN, bans nothing, and mirrors Step 6 provenance review. Delete the Validation checkbox "No filename conflicts across services and pages …".
- **D2 (`whole-skill-default.md` Phase 4D Step 2B).** Delete the third bullet `- Filename-conflict rejection: same image path assigned to multiple services -> **HALT**`. The `needs_photography` and `confidence` bullets stay.
- **D3 (`_shared/schemas/media-manifest.md`).** Delete subsection "### 3. Filename-Conflict Rejection" (three bullets incl. the `shared/` exception) and renumber "### 4. `needs_photography` Consistency" to 3.
- **D4 (`content-extraction.md` Mode A step 3b TEMPLATE bullet).** Replace the tail "This keeps each member bound to its own assignment; no single photo can fan out to every entity." with the rule the sentence means: the scalar template `media_path` never fans out. New tail: "A `by_page` entry may name one path for every member; a scalar template `media_path` is inert and never fans out." The manifest-binding mechanics preceding it (resolve `slots[]`, no entry emits no `media_path`) stay verbatim — they describe the live `extract-template-family.ts` behavior exactly.
- **D5 (proof commands).** The criterion's mechanical part is two greps: the literal halt name and the old fan-out sentence gone from the product surface. The choice part (whether the surviving prose actually permits a reviewed shared image and the reword states the scalar rule) is the reviewing seat's read of the four diffs — model-choice form, named in the criterion proof.
- **D6 (no extraction-side behavior test).** HEAD already carries the executable contract this leaf's prose describes: `image-slot-assignment.test.ts` "reviewed template members may reuse an image in both domains" asserts identical member `by_page`/`src` binds produce no gap (brief #4+#5), and `extract-template-family-spine.test.ts` "by_page members extract their own alt and manifest image" proves the member binding end-to-end. A same-path `by_page` case would assert the same code paths; nothing in this leaf changes executable behavior, so no new test.

## Read-first

- `.claude/skills/dev-build-astro/subroutines/phases/media-asset-integration.md` — Step 3B item 3 + keyword table (~L152–169), Validation list (~L282)
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` — Phase 4D "2B. Semantic safety validation" (~L633)
- `.claude/skills/_shared/schemas/media-manifest.md` — "Cross-Reference Validation Rules" section 3 (~L326–330)
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` — Mode A step 3b TEMPLATE bullet (L208)
- `.claude/skills/_shared/scripts/image-slot-assignment.ts` — `by_page` handling (~L341–357): member `media_path` becomes the reviewed manifest assignment
- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` — `applyCompositionExtras` (~L554–575): scalar `media_path` deleted, `by_page` member `alt` kept, `media_path` bound from `assignment-manifest.json`
- `.claude/hooks/tests/image-slot-assignment.test.ts` — "reviewed template members may reuse an image in both domains" (~L819)
- `.claude/hooks/tests/extract-template-family-spine.test.ts` — "by_page members extract their own alt and manifest image" (~L74)

## Needed interfaces

None. No code, schema, or signature changes.

## Acceptance criteria

1. (door criterion, model-choice form) No framework text bans one reviewed image across family members or across pages. Proof: the reviewing seat reads the four edited files; the mechanical part is proven by P1/P2 below.

## Criterion proofs

| Criterion | Proof (observation, boundary, command, size, rerun trigger) |
|---|---|
| 1 (mechanical: literal gone) | **P1**: `! grep -rn 'FILENAME_CONFLICT' .claude/skills/` at worktree root. Boundary: file contents of the product skill docs — `.claude/skills/` is every doc surface, no script holds the string. Before: 2 files match (`media-asset-integration.md`, `media-manifest.md`); after: zero. Failure it catches: the deletion missed a copy or the halt name returns. Command run via `akrogon run-check --name family-image-literal -- bash -c '! grep -rn "FILENAME_CONFLICT" .claude/skills/'`. Intended red shown: `check family-image-literal: 1` with 3 hits in 2 files, kept log `implementation/check-family-image-literal-1795494887902-1954924.log` (run-check waits for the `gallery-any-trade` land hold first — recorded, not a failure). Size: seconds. Rerun: only when `.claude/skills/` changes — nothing else can reintroduce the string. |
| 1 (mechanical: fan-out ban sentence gone) | **P2**: `! grep -rn 'no single photo can fan out' .claude/skills/`. Boundary: same surface. Before: 1 match (`content-extraction.md` L208); after: zero. Failure it catches: the ban sentence surviving the reword. Same run-check form, name `family-image-fanout`. Intended red shown: `check family-image-fanout: 1` with the L208 hit, kept log `implementation/check-family-image-fanout-1795494889617-2093707.log`. Size: seconds. Same rerun trigger. |
| 1 (choice part, unproven mechanically) | The reviewing seat reads the four edited files per the brief's "(B)" note: whether `whole-skill-default.md`'s remaining Step 2B text, `media-asset-integration.md`'s remaining Step 3B/keyword-table/checklist text, `media-manifest.md`'s remaining cross-reference rules, and the reworded `content-extraction.md` tail permit a reviewed image across members/pages and state the scalar rule. No test or count holds an expected value for the prose's meaning (lessons: prose-coupled guide tests reject equivalent instructions, 2026-09-30 / 2026-10-01). Fixture transcripts under `.claude/hooks/tests/fixtures/` still quote the old wording — recorded replay input, not live text (design: replays do not compare live skill text). |

Per-condition trace (criterion 1): the criterion states one negative condition — no ban text may exist after the change. D1–D4 reach it only through the four files. Reachable violations: (a) `FILENAME_CONFLICT` surviving in `.claude/skills/` — covered by P1 (shown red on HEAD: the command exits 1 with 2 hits before the edits); (b) the old fan-out sentence surviving — covered by P2 (red on HEAD: 1 hit); (c) a ban surviving in *different* words — the choice part, no mechanical case can hold the reading; the reviewing seat's read is the planned observation. No decision touches executable files, so no state between calls can reintroduce the text; a count over files is not claimed as proof.

## Checklist — waves

**Serial-solo** (one unit total; implement-issue's rule has A implement the plan itself, no workers):

- U1 prose edits + proofs: the four files per D1–D4; run P1/P2 green. Owns: `.claude/skills/dev-build-astro/subroutines/phases/media-asset-integration.md`, `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`, `.claude/skills/_shared/schemas/media-manifest.md`, `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`. No shared test resource, no prerequisite.

Docs checklist (affected agent and human docs): `media-asset-integration.md` (agent doc — deleted Step 3B item 3, table row, checkbox), `whole-skill-default.md` (agent doc — deleted Step 2B bullet), `media-manifest.md` (agent doc — deleted section 3, renumbered 4→3), `content-extraction.md` (agent doc — reworded step 3b tail). No human-facing doc (operator guides, README) names `FILENAME_CONFLICT` or the ban — verified by repo grep. `template-composition.md`, `missing-slots.md`, `design-compose-batch`, `kit/contracts.md` — read; already carry the permitted `by_page` language, no edit.

## Verification

- `akrogon run-check --name family-image-literal -- bash -c '! grep -rn "FILENAME_CONFLICT" .claude/skills/'`
- `akrogon run-check --name family-image-fanout -- bash -c '! grep -rn "no single photo can fan out" .claude/skills/'`
- Untouched-suite neighbors stay green by no-op: the leaf changes no executable, fixture, or test file; no existing test asserts the deleted strings (verified: `FILENAME_CONFLICT` appears in zero test/fixture/JSON files; "no single photo" appears only in a recorded transcript fixture's prompt text, which replays do not compare).

## Risk register

- R1 (paraphrased ban elsewhere): a prose ban could exist without the searched literals. Mitigation: repo grep over `.claude/` for `fan out|filename conflict|unique photo|same image|same identity` (done at planning) finds only the four owned hits plus permitted-`shared/` language; residual variants are the choice part the reviewing seat reads.
- R2 (renumbering slip in media-manifest.md): section 4→3 renumber is the only structural change; the section has no inbound numeric cross-references (checked: no file references "section 4" of this schema).
- R3 (`generic|stock|placeholder` table row reads as orphaned): kept deliberately — its WARN maps to Step 6 provenance review and bans nothing.

## Implementation notes

(none — reserved for means replacements under the locked-decision rule)

## Open questions

None. Standing dissent on 2a (`shared_by_family` vs `by_page`-only) is held in the design and unanswered by the operator; this leaf implements the Taken line as written.

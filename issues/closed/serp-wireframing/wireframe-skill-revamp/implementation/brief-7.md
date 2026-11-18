# Brief 7: U7 wireframe skill prose for the loose-judgment amendment

Worktree: `/home/ivan/.akrogon/worktrees/framework/wireframe-skill-revamp-u7` (detached at lane HEAD 17590b7b7b). Wave 4, parallel with U6 (scripts) and U8 (capture driver). No shared test resource.

## 1. Goal

Rewrite the `arch-create-wireframe` and `arch-template-build-batch` agent docs to match the operator amendment (plan AM1-AM6, AM11). Thin reads are a note the unit model weighs. Each card records the evidence call with a rationale. Borrowed bans are a finalize model pick with a rationale. Prep never stops on a thin read and never asks the operator about one. The hero and excerpt refusals are gone. A failed content-parsing fetch alone never stops prep, because the evidence checks decide.

## 2. Acceptance criteria

1. No file under `.claude/skills/arch-create-wireframe/` (excluding `scripts/`, `test/` and `data/`) or under `.claude/skills/arch-template-build-batch/` names `THIN_READ`, `HERO_DIRECTIVE`, `EXCERPT_COPIED`, `excerpt_match_chars`, a 50-character match, "more than half", `reason: thin`, or a `good enough` answer for a thin read. Check with grep over the owned paths. `build-digests.ts` still prints a stage 5 `THIN` note line, and prose may call that a note.
2. `subroutines/prep/plan-units.md`:
   - Step 1 runs content-parsing, copies its cost and exit lines to the log, then runs `build-digests.ts` and `check-evidence.ts` whatever the fetch exit code was. Prep stops only when `build-digests.ts` or `check-evidence.ts` exits non-zero. Say why in one line: `build-digests.ts` refuses a parse-list page with no saved response and treats a recorded vendor failure as not usable (AM11).
   - `plan-units.ts` makes every read a unit and prints `READ_NOTE <route> <read> usable_page1 <n>`. Copy those lines to the log as notes. They are never residue.
   - The prep gate prints only `DISCLOSURE_TEXT_MISSING` (keep its IN10 checker-problem path, with `fix` or `good enough`) and `OVERRIDE_STALE` (halts).
   - Facts-only reasons are `captcha_skipped`, `unread` and `no_read` only.
3. `subroutines/patterns/topic-card.md` and `arch-template-build-batch/SKILL.md`:
   - The unit input carries `usable_page1`.
   - The card gains required `call: {use: sections | facts_only, rationale}`. The unit model writes it after weighing its digests and `usable_page1`, and the rationale states why in its own words.
   - A `facts_only` card holds lock topics only.
   - Replace the hero and copy rules with two lines: SEO planning owns the page H1, and competitor text is evidence, not copy. Name no gate refusal for either.
4. `subroutines/finalize/pool-stems.md`:
   - After `count-topics.ts`, run `bun .claude/skills/arch-create-wireframe/scripts/borrow-candidates.ts --evidence E`. It prints `BORROW_CANDIDATE <route> <topic> <banning_pages>/<read_pages> <reads>`.
   - Each sidecar gains required `borrowed_bans: [{route, topic, rationale}]` (empty when none). The model picks from the candidate lines for that stem's `captcha_skipped` and `unread` pages and gives a reason for each pick. No share threshold.
   - A pick that is not a candidate stops assembly.
5. `subroutines/finalize/section-traceability.md` drops `HERO_DIRECTIVE` and `EXCERPT_COPIED`, and lists `SOURCE_UNRESOLVED` on `borrowed_bans[i]` for a pick that is not a candidate.
6. `kit/contracts.md`:
   - `Evidence` is `{kind: read, read, call, borrowed_from?}` or `{kind: facts_only, reason: captcha_skipped | unread | no_read}`.
   - The card shape gains `call`. A unit is every read, not "not thin".
   - The `## Hero` section keeps only the hero id rule, with no `heading_directive` ban.
   - Borrowed bans carry `rationale`, `counts: {banning_pages, read_pages}` and `reads`, and come from sidecar `borrowed_bans`.
   - A read page whose call is `facts_only` gets facts-only sections (locks and client facts only, `word_ceiling: null`).
   - `kit/quickref.md`, `kit/process-wireframing.md`, `SKILL.md` (halt list, Subroutines table, any THIN line) and `finalize/wireframe-merge.md` match.
7. `bun run contracts:verify`, `bun run skills:scan` and `bun run sections:scan` exit 0. `[wf-c9]` and `[wf-c12]` stay green (the run below shows them).

## 3. Read first

- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/serp-wireframing/wireframe-skill-revamp/plan.md`: `## Amendment: loose judgment (2026-11-17)` (AM1-AM11) and IN10.
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/serp-wireframing/wireframe-skill-revamp/design.md`: "Binding decisions, verbatim: loose judgment (2026-11-17)" L1-L6.
- The owned files below, especially `subroutines/prep/plan-units.md` lines 55-110, `patterns/topic-card.md`, `finalize/pool-stems.md`, and `kit/contracts.md` lines 80-260.
- `.claude/skills/arch-create-wireframe/scripts/build-digests.ts` and `wireframe-evidence.ts` lines 240-255 (what the evidence checks refuse; read only).

## 4. Change list and interfaces

Owned: `arch-create-wireframe/SKILL.md`, `kit/*`, `subroutines/**`, `libraries/*`, and `arch-template-build-batch/**`. Nothing else.

U6 builds these in parallel. Copy them exactly:
- `plan-units.ts` prints `READ_NOTE <route> <read> usable_page1 <n>`, and the unit input carries `usable_page1`.
- `check-prep.ts` prints only `DISCLOSURE_TEXT_MISSING` and `OVERRIDE_STALE`.
- `borrow-candidates.ts --evidence E [--defaults <json>]` prints `BORROW_CANDIDATE <route> <topic> <banning_pages>/<read_pages> <reads>`, with reads sorted and joined by `,`. A candidate is a `captcha_skipped` or `unread` page together with a topic `counts.yaml` marks punished for at least one own-read page of the same stem.
- Assembly writes each pick as `{topic, reason: punished, source: counts.yaml#<reads>, counts: {banning_pages, read_pages}, reads, borrowed: true, rationale}` and prints `BORROWED_BAN <route> <topic> <n>/<m>`. A non-candidate pick exits 1.
- The card is `{read, call: {use, rationale}, topics: [...]}`. A read page brief's evidence carries the card's `call`. A geo page carries its parent read's call.

## 5. Do-not, reasons and exceptions

- Do not edit any test file (`*.test.ts`, `test/`, `tests/`, `fixtures/`). If your change turns one red, list it with the failing output.
- Do not edit `scripts/`, `data/`, `verification-gates.json` or the shared reader (U6), or the capture driver (U8).
- Do not tell any model step to match, quote or check wording. No rule may compare text against digests (design L1, L4).
- Do not invent flags, shapes or codes beyond section 4 and the plan amendment. A gap is a mismatch returned to A.
- No analogies, history notes or "previously" text. Docs describe the current state.

Reasons and exceptions: tests are locked, the other paths belong to parallel units, and invented interfaces drift from U6's scripts. The only exception is a revised brief from A.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile`. Read section 3.
2. `prep/plan-units.md` (criterion 2).
3. `patterns/topic-card.md` and the batch SKILL.md (criterion 3).
4. `finalize/pool-stems.md` and `finalize/section-traceability.md` (criteria 4, 5).
5. `kit/*`, SKILL.md and `wireframe-merge.md` (criterion 6).
6. Run the criterion 1 grep. It must print nothing outside the stage 5 `THIN` note.
7. Run section 7. Commit once: `docs: make thin reads and borrowed bans model calls in the wireframe skill`. No co-author line.

Advisory size: about 10 files, under 40 turns.

## 7. Commands

- `akrogon run-check --name u7-contracts -- bun run contracts:verify`
- `akrogon run-check --name u7-skills-scan -- bun run skills:scan`
- `akrogon run-check --name u7-sections-scan -- bun run sections:scan`
- `akrogon run-check --name u7-wf-c9-c12 -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t "wf-c9|wf-c12"` (`[wf-c12]` stays red until U6 lands. Report only whether its product-file grep part names a prose file.)

## 8. Done-when, evidence and report

Done when criteria 1-7 hold on your commit. Cite each `check <label>: <exit> <path>` line and the criterion 1 grep output.

Return the commit id and fill:

Changed files and reasons: <paths and why>
Tests run: <commands and results with check lines>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

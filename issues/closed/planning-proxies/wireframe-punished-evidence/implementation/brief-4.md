# U4: docs — the finalize session decides drops and bans; records live in the waiver and the punished_bans pick

## 1. Goal

Update the wireframe skill's contract and instruction text so the finalize model (not a script) decides each punished lock drop and topic ban, and both records are documented. Plan decision D6. Unit U4 of wave 2; no code dependencies (may run beside U2/U3).

## 2. Numbered acceptance criteria

1. `kit/contracts.md` §Locks table: the "Punished for the read" row reads as a finalize decision — the drop is written when a `lock`-tier `omission_waivers` entry names the key, the page's read and the four counts; remove the "set by assemble-wireframes.ts" implication that punished itself drops.
2. `kit/contracts.md` §Sidecar: add `punished_bans: [{route, topic, rationale}]` (optional, own-read pages only) to the YAML shape.
3. `kit/contracts.md` §Briefs `ProhibitedTopic` and the paragraph after §Facts-Only Briefs/Borrowed bans: document that `punished_bans` picks emit `{topic, reason: punished, source: counts.yaml#<read>, counts: {4 counts}, reads: [read], rationale}` and print `PUNISHED_BAN <route> <topic>`; a pick naming no counts row of the page's read, a lock key, an operator-decided topic, a route the stem doesn't hold or a blank rationale stops assembly `SOURCE_UNRESOLVED` and fails the gate the same way.
4. `kit/contracts.md` §Omission Waivers: the "Punished lock" line is the drop record (source_tier `lock`, `source_name` = key, `read` = the page's read, the four counts, non-blank `reason`).
5. `subroutines/finalize/pool-stems.md`: Sections rule 3 — host an offered lock by its key; waive a not-offered lock (`client_fact`, `ref`) or a punished one (`lock`, `read`, four counts) — the waiver IS the drop; a new "Punished bans" block beside Borrowed bans: `punished_bans` lists topics a stem's own-read pages should not cover as `{route, topic, rationale}`, picked from `E/counts.yaml` rows of the page's read, skipping lock keys and operator-banned/required topics; validation checklist gains `punished_bans` picks; the Step 3 refusal list gains the `punished_bans` pick case; the intro paragraph mentions punished picks beside borrow candidates.
6. `subroutines/finalize/section-traceability.md`: `UNADDRESSED_LOCK` row — backing for `dropped punished` is a `lock`-tier waiver naming the key, the page's read, the four counts and a reason (never the share); `SOURCE_UNRESOLVED` row gains `punished_bans[i]` picks and `prohibited_topics` punished entries naming no counts row or a blank rationale.
7. `subroutines/finalize/wireframe-merge.md`: the notes template's Evidence section gains `- Punished bans: [route]: [topic]: [rationale]` beside Borrowed bans, sourced from the sidecar.
8. `kit/quickref.md` and `SKILL.md` subroutine-table line for `finalize/pool-stems`: mention `punished_bans` picks beside `borrowed-ban picks` (one-line wording updates).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read first.
- `.claude/skills/arch-create-wireframe/kit/contracts.md` — §Locks ~173-184, §Sidecar ~140-160, §Briefs/~215-260, §Omission Waivers ~262-270.
- `.claude/skills/arch-create-wireframe/subroutines/finalize/pool-stems.md` — whole file.
- `.claude/skills/arch-create-wireframe/subroutines/finalize/section-traceability.md` — the code table ~line 47.
- `.claude/skills/arch-create-wireframe/subroutines/finalize/wireframe-merge.md` — Evidence list ~line 53.
- `.claude/skills/arch-create-wireframe/kit/quickref.md` line ~25, `.claude/skills/arch-create-wireframe/SKILL.md` line ~210.

## 4. Change list and needed interfaces

Docs only; no code. Wording must match the landed behavior:

- `punished_bans` is optional on the sidecar; `{route, topic, rationale}` entries.
- Assembly emits `PUNISHED_BAN <route> <topic>` and the `ProhibitedTopic` entry `{topic, reason: 'punished', source: 'counts.yaml#<read>', counts: {usable_page1, usable_page2, winners_with, page2_with}, reads: [<read>], rationale}` — no `borrowed` key.
- A `lock`-tier waiver is `{section_id, source_tier: lock, source_name: <key>, reason: <non-blank>, template, read: <page's read>, counts: {4 counts}}`.
- The gate/assembly refuse: a pick naming no counts row of the page's read, a lock key, an operator-banned/required topic, a route outside the sidecar, or a blank rationale; a drop whose waiver names no read, no counts or a blank reason; a punished `prohibited_topics` entry naming no `<read>#<topic>` counts row or a blank `rationale`. All surface `SOURCE_UNRESOLVED` except the lock-drop case which is `UNADDRESSED_LOCK`.

## 5. Do-not, reasons and exceptions

- Do not document the old auto-drop/auto-ban behavior: it is removed. Exception: none.
- Do not edit `.ts` files, tests, `wireframe-defaults.json`, or `data/` files: docs unit. Exception: a revised brief from A.
- Do not write paragraphs longer than the existing entries: match the surrounding doc's terseness. Exception: none.
- Do not document `not_offered`/`operator`/`borrowed` changes: they are unchanged. Exception: none.

## 6. Ordered steps

1. Read `ponytail.md` and all eight docs.
2. Edit contracts.md (criteria 1-4).
3. Edit pool-stems.md (criterion 5).
4. Edit section-traceability.md, wireframe-merge.md, quickref.md, SKILL.md (criteria 6-8).
5. Commit one commit `docs: punished lock drops and bans are finalize records, not script decisions` (no test files → no trailer).

Advisory size: 6 files, under 16 turns.

## 7. Commands

No test commands: doc wording is judged by A, not run. You may run `bun .claude/skills/arch-create-wireframe/scripts/verify-section-traceability-fixtures.ts` to confirm nothing regressed, optional.

## 8. Done-when, evidence and report

Changed files and reasons: <paths and why>
Tests run: <commands and results, or "docs only, none run">
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

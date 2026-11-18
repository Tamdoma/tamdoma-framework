# U3: the traceability gate checks punished entries for real read, real topic and reason — never the share

## 1. Goal

`verify-section-traceability.ts` stops requiring `counts.punished === true` as backing for `dropped: {reason: 'punished'}` and starts validating every punished record the finalize session wrote: the waiver behind a lock drop, each `prohibited_topics` punished entry, and each `punished_bans` pick. Plan decision D4. Unit U3 of wave 2; prerequisite: U1 (`Sidecar.punished_bans`, `unresolvedPunishedPicks` in `wireframe-scripts.ts`).

## 2. Numbered acceptance criteria

1. `dropped punished` backing (the `UNADDRESSED_LOCK` check ~line 205-215): a drop is backed iff `entry.sidecar.omission_waivers` holds an entry with `source_tier === 'lock'`, `source_name === key`, `read === the page's read` (`readOf(page)`, and the page must have one — a facts-only page can never be backed), `counts` present, and `reason` non-blank after trim. `counts.get(...)?.punished === true` is deleted.
2. New `prohibited_topics` validation on every page brief: for each entry with `reason === 'punished'` and `borrowed !== true`, `SOURCE_UNRESOLVED` on that route's `prohibited_topics` when: `entry.reads` does not hold exactly one read that is a `counts.yaml` read whose topics include `entry.topic`, or `entry.rationale` is blank after trim. Borrowed entries keep their existing `borrowed_bans` pick check; `not_offered`/`operator` entries are untouched.
3. New `punished_bans` pick validation per sidecar: `unresolvedPunishedPicks(sidecar, countsData, pages, operatorTopicsOf(overrides, sidecars))` non-empty → `SOURCE_UNRESOLVED` on `punished_bans[i]` naming the pick — beside the existing `unresolvedPicks` loop.
4. `bun test --isolate --test-name-pattern "wf-p3|wf-c2|wf-c5|wf-c11" ./.claude/hooks/tests/ia-spine.test.ts` — all green ([wf-p3] is the criterion test; [wf-c2]/[wf-c5]/[wf-c11] are existing gate tests that must stay green).
5. `bun .claude/skills/arch-create-wireframe/scripts/verify-section-traceability-fixtures.ts` stays green (the fixture suite).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read first.
- `.claude/skills/arch-create-wireframe/scripts/verify-section-traceability.ts` — lock-backing block ~line 205-215, the `unresolvedPicks` loop ~line 177-180, `checkSections`/`checkProhibited` helpers, the per-page loop ~183-220 where the `prohibited_topics` check belongs.
- `.claude/skills/arch-create-wireframe/scripts/wireframe-scripts.ts` — `unresolvedPunishedPicks`, `unresolvedPicks`, `operatorTopicsOf`, `readOf`, `hasBrief`.
- `.claude/hooks/tests/ia-spine.test.ts` test `[wf-p3]` (~line 4290-4370) — the exact cases: accept with non-punish-shaped counts, refuse missing read/topic/blank rationale on bans, refuse waiver without read/read the page doesn't draw/blank reason/no waiver on drops. Do not edit the test.

## 4. Change list and needed interfaces

- `verify-section-traceability.ts` only.
- Import `unresolvedPunishedPicks` from `./wireframe-scripts`.
- The `counts` map already exists (`Map<`${read}#${topic}`, TopicCounts>`); a `counts.get(...)` row existence check replaces the `punished === true` check for bans.
- `brief.prohibited_topics` is already available in the per-page loop (`brief` from `entry.pages`).
- Keep output detail style: `<CODE>: <subject> <field>: <detail>` (e.g., `SOURCE_UNRESOLVED: /ants/buffalo-ny prohibited_topics: <topic> names no counts.yaml row`).

## 5. Do-not, reasons and exceptions

- Do not check `row.punished`, `winners_with`, shares or thresholds anywhere: the gate judges references, not shares. Exception: none.
- Do not add new `GateCode` members: `SOURCE_UNRESOLVED` and `UNADDRESSED_LOCK` cover every case. Exception: none.
- Do not validate `omission_waivers` entries unrelated to lock drops (card-topic waivers, client_fact waivers) beyond what exists: out of scope. Exception: none.
- Do not require emitted `prohibited_topics` to mirror picks exactly (counts equality, source string): the criterion asks for real read, real topic, non-blank reason. Exception: a revised brief from A.
- Do not edit tests, `assemble-wireframes.ts`, docs. Exception: a revised brief from A.
- Do not touch the `local-area` or any other check: the leaf owns only the punished drop and `UNADDRESSED_LOCK` path here. Exception: none.

## 6. Ordered steps

1. Read `ponytail.md`, the gate file, and `[wf-p3]`.
2. Replace the punished-backing ternary branch with the waiver-match rule (criterion 1); keep `'section_id' in lock.dropped` operator branch and the `not_offered` branch unchanged.
3. Add the `prohibited_topics` punished-entry check inside the per-page loop (criterion 2), after `checkProhibited`.
4. Add the `punished_bans` pick loop beside the `unresolvedPicks` loop (criterion 3).
5. Run section-7 commands; commit one commit `feat: gate checks punished records for real read, topic and reason` (no test files → no trailer).

Advisory size: 1 file, under 14 turns.

## 7. Commands

- `bun test --isolate --test-name-pattern "wf-p3|wf-c2|wf-c5|wf-c11|wf-c1" ./.claude/hooks/tests/ia-spine.test.ts` — all pass. If `[wf-p2]`'s assembly-half assertions fail, that is U2's miss; return a mismatch naming it rather than editing assembly.
- `bun .claude/skills/arch-create-wireframe/scripts/verify-section-traceability-fixtures.ts` — must pass.
- `bun run skills:typecheck` — must pass.

## 8. Done-when, evidence and report

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

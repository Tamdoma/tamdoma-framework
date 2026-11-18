# U2: assembly emits punished bans from `punished_bans` and lock drops from lock-tier waivers — never from the share

## 1. Goal

`assemble-wireframes.ts` stops consulting `counts.punished`. Locks resolve by hosting/waiver/operator state only; topic bans come only from sidecar `punished_bans` picks (validated by the shared helper) on top of the existing operator and `not_offered` paths. Plan decisions D1, D2, D3, D5. Unit U2 of wave 2; prerequisites: U1 (`Sidecar.punished_bans`, `unresolvedPunishedPicks` in `wireframe-scripts.ts`).

## 2. Numbered acceptance criteria

1. Lock resolution order per offered lock (`page.locks` where `lock.offered`): if its host section is operator-prohibited → `dropped: {reason: 'operator', section_id}`; else if hosted (a sidecar section's `topics` lists the key) → `{key, section_id}` kept; else if a `lock`-tier `omission_waivers` entry names the key with `waiver.read === readOf(page)` → `dropped: {reason: 'punished'}`; else `LOCK_UNHOSTED` refusal. `row(read, key)?.punished` is deleted. A hosted lock is kept even if a waiver names it — hosting is the keep decision.
2. `evidenceBans` keeps only the `not_offered` branch; the `counted.punished` auto-ban is deleted. A punished card topic hosted by a section stays on the page.
3. New `punishedBans`: for each `sidecar.punished_bans` pick whose `route === page.route`, emit `{topic, reason: 'punished', source: `counts.yaml#${read}`, counts: {usable_page1, usable_page2, winners_with, page2_with} from the row, reads: [read], rationale}` (no `borrowed` key), printing `PUNISHED_BAN <route> <topic>` per pick in the output lines.
4. Before any write, `unresolvedPunishedPicks(sidecar, countsData, pages, operatorTopicsOf(overrides, sidecars))` non-empty → `WireframeScriptError('SOURCE_UNRESOLVED', ...)` naming `punished_bans[i]` — same preflight position as the borrowed-pick loop.
5. `bun test --isolate --test-name-pattern "wf-p1|wf-p2" ./.claude/hooks/tests/ia-spine.test.ts` — [wf-p1] and the assembly half of [wf-p2] go green ([wf-p3] may stay red: the gate is U3). The borrowed-ban and override tests `[wf-c5]`, `[wf-c11]` stay green.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read first.
- `.claude/skills/arch-create-wireframe/scripts/assemble-wireframes.ts` — lock map ~line 178-186 (the punished branch ~182), `evidenceBans` ~191-205, `borrowedBans` ~206-218 (the emission pattern to mirror), preflight `unresolvedPicks` loop ~97-100.
- `.claude/skills/arch-create-wireframe/scripts/wireframe-scripts.ts` — `unresolvedPunishedPicks`, `unresolvedPicks`, `operatorTopicsOf`, `readOf`, `hasBrief`.
- `.claude/skills/_shared/libraries/wireframe/wireframe.ts` — `Sidecar.punished_bans`, `ProhibitedTopic` type.
- `.claude/hooks/tests/ia-spine.test.ts` tests `[wf-p1]`, `[wf-p2]` (~line 4185-4290) — the expectations you must satisfy; do not edit them.

## 4. Change list and needed interfaces

- `assemble-wireframes.ts` only.
- `unresolvedPunishedPicks(sidecar: Sidecar, counts: Counts, pages: readonly RouteFactsPage[], operatorTopics: (route: string) => ReadonlySet<string>): number[]` — import from `./wireframe-scripts` (already imported names: extend the list).
- `sidecar.punished_bans` is optional: `sidecar.punished_bans ?? []`.
- Emitted `ProhibitedTopic` uses the `USABLE_COUNTS` counts form (`usable_page1`, `usable_page2`, `winners_with`, `page2_with`) — same as the old punished evidenceBan, minus `borrowed`/`rationale` differences: `rationale` IS present (from the pick), `borrowed` IS absent.
- Preorder: the preflight pick check runs beside the existing `unresolvedPicks` check (before the first write); the `PUNISHED_BAN` print line joins `lines` at the same place `BORROWED_BAN` lines push.

## 5. Do-not, reasons and exceptions

- Do not read `row.punished`, `counts` thresholds, or `wireframe-defaults.json` anywhere in assembly: the leaf removes share decisions. Exception: none.
- Do not touch `not_offered`, `operator`, `borrowed` paths or their emitted shapes: out of leaf scope. Exception: none.
- Do not edit `verify-section-traceability.ts` (U3), docs (U4), or any test. Exception: a revised brief from A.
- Do not add new error codes or files: reuse `SOURCE_UNRESOLVED`/`WireframeScriptError` and this file. Exception: none.
- A planned test that stays red once your code is correct is a mismatch, not a test fix. Exception: return the mismatch to A.

## 6. Ordered steps

1. Read `ponytail.md`, `assemble-wireframes.ts` fully, and `[wf-p1]`/`[wf-p2]` in the test file.
2. Delete the punished lock branch; reorder: not_offered → operator-prohibited host → host keep → waiver (lock tier, `waiver.source_name === key && waiver.read === readOf(page)`) → `LOCK_UNHOSTED`. Keep the `LOCK_UNHOSTED` message accurate: offered, unwaivered and unhosted (drop the word "unpunished").
3. Delete `counted.punished` from `evidenceBans`.
4. Add `punishedBans` emission beside `borrowedBans` (same structure, no `borrowed`, counts from the row via `row(read, topic)` — use `staleEvidence` if the row is somehow absent after the preflight check).
5. Add the preflight `unresolvedPunishedPicks` refusal beside the borrowed-pick check.
6. Run section-7 commands; commit one commit `feat: assembly emits punished bans from picks and lock drops from waivers` (no test files → no trailer).

Advisory size: 1 file, under 14 turns.

## 7. Commands

- `bun test --isolate --test-name-pattern "wf-p1|wf-p2|wf-c5|wf-c11|wf-c4a" ./.claude/hooks/tests/ia-spine.test.ts` — `[wf-p1]`, `[wf-p2]`, `[wf-c5]`, `[wf-c11]`, `[wf-c4a]` pass; `[wf-p2]`'s last gate assertions may share red with `[wf-p3]` if the gate isn't landed — if `[wf-p2]` fails only at its `gateRun` lines, report it as a known U3 dependency, not your repair.
- `bun run skills:typecheck` — must pass.

## 8. Done-when, evidence and report

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

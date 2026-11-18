# U1: sidecar `punished_bans` shape and the shared pick-validity helper

## 1. Goal

Add the optional `punished_bans` field to the wireframe sidecar type and its strict shape, and add `unresolvedPunishedPicks` to `wireframe-scripts.ts`, so later units (assembly emission, gate validation) consume one interface. Plan decisions D2 and D3. Unit U1 of wave 1; U2 and U3 land on top of this commit.

## 2. Numbered acceptance criteria

1. `Sidecar` gains `punished_bans?: { route: string; topic: string; rationale: string }[]` and the `SIDECAR` strict shape accepts it, optional, same element shape as `borrowed_bans` — existing sidecars without the key still parse, and a sidecar carrying `punished_bans: [{route, topic, rationale}]` parses.
2. `wireframe-scripts.ts` exports `unresolvedPunishedPicks(sidecar: Sidecar, counts: Counts, pages: readonly RouteFactsPage[], operatorTopics: (route: string) => ReadonlySet<string>): number[]`, returning the indexes of `sidecar.punished_bans ?? []` entries that are invalid: route not in `sidecar.routes`, the page has no read (`readOf` null), no `counts.yaml` row exists for `<read>#<topic>`, the topic is a lock key of any page, the topic is operator-banned or operator-required for that route (`operatorTopics(route)`), or `rationale` is blank after trim. It never consults `row.punished`.
3. `bun test --isolate .claude/skills/_shared/libraries/wireframe/wireframe.test.ts` stays green (proves optional-key compatibility with the test sidecar that lacks the field).
4. `bun run skills:typecheck` is clean for the touched files.

The leaf's `[wf-p*]` criterion tests remain red after this unit (U2/U3 supply the behavior); that is expected, not a mismatch.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read first.
- `.claude/skills/_shared/libraries/wireframe/wireframe.ts` — `Sidecar` type ~line 84-105, `SIDECAR` shape ~line 197-213; copy the `borrowed_bans` line as the pattern.
- `.claude/skills/arch-create-wireframe/scripts/wireframe-scripts.ts` — `unresolvedPicks` ~line 190-194 (the borrowed-ban twin), `borrowCandidates` ~80-108 (shows `readOf`, `lockKeys`, `ownRead`), `operatorTopicsOf` ~177-187. `readOf` is exported from this same file.
- `.claude/skills/_shared/libraries/wireframe/wireframe.test.ts` — its `sidecar()` helper omits `punished_bans`; it must keep passing unchanged.

## 4. Change list and needed interfaces

- `wireframe.ts`: one line in `Sidecar`, one line in `SIDECAR`. Pattern: `borrowed_bans: list(object({ route: text, topic: text, rationale: text }))` → `punished_bans: optional(list(object({ route: text, topic: text, rationale: text })))`. `optional` is already imported.
- `wireframe-scripts.ts`: `unresolvedPunishedPicks` beside `unresolvedPicks`, reusing `readOf`, `unique` not needed. `Counts` is already imported from `./wireframe-evidence`. Signature exactly as in criterion 2 so both callers can share it.
- Owns: `_shared/libraries/wireframe/wireframe.ts`, `scripts/wireframe-scripts.ts`. Nothing else.
- Needed later by U2/U3: `sidecar.punished_bans` (optional → default `?? []`), `unresolvedPunishedPicks(sidecar, countsData, pages, operatorTopicsOf(overrides, sidecars))`.

## 5. Do-not, reasons and exceptions

- Do not make `punished_bans` required: recorded sidecars lack the key and must stay valid. Exception: none.
- Do not check `row.punished` anywhere: the whole leaf removes share-driven decisions. Exception: none.
- Do not read `omission_waivers` or implement lock-drop logic: that is U2/U3 scope. Exception: none.
- Do not touch tests, docs, `assemble-wireframes.ts`, `verify-section-traceability.ts`, `borrow-candidates.ts`, `count-topics.ts`. Exception: a revised brief from A.
- Do not widen the pick-validity rules beyond the listed conditions (no "topic must be hosted" or stem-membership checks beyond `sidecar.routes`). Exception: a mismatch you return with evidence.

## 6. Ordered steps

1. Read `ponytail.md`, the two files, and `wireframe.test.ts`'s sidecar helper.
2. Edit `wireframe.ts` (criterion 1); run the reader test.
3. Edit `wireframe-scripts.ts` (criterion 2); run `skills:typecheck`.
4. Commit on the detached HEAD: `feat: sidecar punished_bans field and shared pick-validity helper` or similar, one commit, no test files touched so no `Test-Change` trailer.
5. Fill section 8.

Advisory size: 2 files, under 12 turns.

## 7. Commands

- `bun test --isolate .claude/skills/_shared/libraries/wireframe/wireframe.test.ts` — must pass.
- `bun run skills:typecheck` — must pass.
- Optional sanity: `bun test --isolate --test-name-pattern "wf-p" ./.claude/hooks/tests/ia-spine.test.ts` — expected still red (assembly/gate not implemented); do not repair.

## 8. Done-when, evidence and report

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

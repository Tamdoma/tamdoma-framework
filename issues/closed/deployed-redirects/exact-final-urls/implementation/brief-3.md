# Brief 3 — verify-redirect-continuity exact final URLs (unit U3, wave 1)

## 1. Goal

Implement plan decisions D1, D2 (verify copy), D3, D7 in `.claude/skills/test-verify/scripts/verify-redirect-continuity.ts` only: verify derives exact final URLs plus terminal files from `dist/`, refuses non-exact live-routes and targets, refuses emitted rule sources that shadow built pages, and expects exactly the emitted forms.

## 2. Numbered acceptance criteria

1. `builtTargets(distRoot)` returns `{ exactUrls, terminalFiles }`: `x/index.html → /x/`, `x.html → /x`, `index.html → /` (index.html is never a terminal file); every other dist file → terminal file at its normalized path. No slash-twin or `.html` file forms are added.
2. `live-route` fails unless `source ∈ exactUrls ∪ terminalFiles`; a `redirect`/`merged` internal target fails unless `targetPath ∈ exactUrls ∪ terminalFiles` (`targetPath` = target with query dropped); `external` (`https:`) targets skip the check. When an exact suggestion exists (try `src+"/"`, `src.replace(/\/$/,"")`, `src.replace(/\.html$/,"")`, `src.replace(/\/index\.html$/,"/")` against `exactUrls`), the error ends `; use <exact>`; otherwise keep today's `not present`/`not terminal` wording.
3. Emitted-forms rule (verify's own copy, never an emitter import — `subroutines/verify/redirect-continuity.md` forbids it): `expectedForms(source, entry, exactUrls)` — non-path-like source → `[source]`; path-like → `[base, base/]` minus a variant `===` the row's own target path when `disposition !== "external"`, minus the twin variant (`v !== source`) when `exactUrls.has(v)`. It feeds both `expectedRuleSources` (in `buildApprovedContext`) and `validateRedirectEntry`'s missing-rule loop.
4. Shadowing: for every parsed rule, `exactUrls.has(rule.source)` adds `Emitted rule source shadows a built page: <src>` — applies to every emitted rule, `merged` included.
5. Keep everything else: chain/loop check, byte-equal, canonical-source, budget, unclassified/parity checks, report shape.

## 3. Read-first list

- `.claude/skills/test-verify/scripts/verify-redirect-continuity.ts` (the file you own) — `isPathLike`, `expectedSources`, `builtTargets`, `buildApprovedContext`, `validateRedirectEntry`, `validateInventoryEntry`, `validateEmittedSources`, `normalizePath`
- `.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts` — planned tests T1–T4 exercising you in-process (read, do not edit)
- `.claude/skills/test-verify/subroutines/verify/redirect-continuity.md` — the no-emitter-import clause
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `builtTargets(distRoot): { exactUrls: Set<string>; terminalFiles: Set<string> }`.
- Replace `expectedSources(source)` usage with `expectedForms(source: string, entry: MapEntry, exactUrls: Set<string>): string[]`; `buildApprovedContext(approved, exactUrls, errors)` gains the `exactUrls` parameter — compute `builtTargets` once in `verifyRedirectContinuity` before `buildApprovedContext` and reuse the sets for coverage and the shadowing loop.
- `validateRedirectEntry` context gains `exactUrls`; the missing-rule loop iterates `expectedForms`; the terminal check uses the two sets (exact or terminal).
- `validateInventoryEntry` live-route check uses `exactUrls ∪ terminalFiles` and emits the `; use <exact>` message when a suggestion exists.
- Shadowing loop: after `validateEmittedSources`, iterate `rules` and push the shadowing error per criterion 4.
- Error message forms the tests assert (exact): ends with `use /about`, `use /about/`, `use /new`, `use /new/`; and `shadows a built page` containing the rule source.
- Owned paths: `.claude/skills/test-verify/scripts/verify-redirect-continuity.ts` only. No shared test resource. No prerequisite unit.

## 5. Do-not, reasons and exceptions

- Do not import `emit-map.ts` or `redirect-contract.ts` code — verify keeps its own emitted-forms copy (independence is a design lock); duplicate the ~10-line logic instead.
- Do not touch any other file — fixtures, emit, propose, docs and hook tests belong to A or sibling workers; clashes are mismatch returns.
- Do not edit the fixture file or any test; a red planned test is a mismatch, not a fix.
- Do not weaken existing checks to make tests pass (e.g. do not drop the `Missing emitted rule` behavior; expectedForms must emit the reduced set so those errors vanish only where the rule says so).
- Exception to every exclusion: a revised brief from A authorizing the change.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in your worktree.
2. Edit `verify-redirect-continuity.ts` per section 4 (criteria 1–5).
3. Run section 7 commands; commit only `verify-redirect-continuity.ts`.

Advisory size: 1 file, under 8 turns.

## 7. Commands

- `akrogon run-check --name u3-tsc -- bun run test:redirect-continuity:tsc` — must pass.
- `akrogon run-check --name u3-fixtures -- bun .claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts` — expected exactly: T1 and T2 PASS in full; T3/T4 still FAIL on their emit-side asserts (emit-map.ts is unchanged in your worktree — the asserts that remain red are `emit should write only /blog/`, `emit must not skip a twin matching only a route pattern`, `same-site rows should emit the hand-written forms`, `external rows should keep both slash forms`); their verify-side asserts and every pre-existing test PASS; T5 stays FAIL (propose-map.ts owned elsewhere). Never run `akrogon verify`.

## 8. Done-when, evidence and report

Commit in the worktree with only `verify-redirect-continuity.ts` changed; cite `check u3-tsc:` and `check u3-fixtures:` lines and paste the FAIL list remaining after your asserts pass.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

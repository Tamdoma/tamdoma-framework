# Brief 2 — propose-map exact match + slash_twins (unit U2, wave 1)

## 1. Goal

Implement plan decision D4 in `.claude/skills/dev-build-redirects/scripts/propose-map.ts` and `.claude/skills/dev-build-redirects/scripts/review-and-freeze.ts`: `live-route` only on exact route equality, unresolved sources whose slash twin is a static route are listed, and both CLIs print `slash_twins` while keeping the written JSON schema-pure.

## 2. Numbered acceptance criteria

1. `buildProposedMap` marks `live-route` only when `routes.routes.has(source)` — the current `|| routes.routes.has(source.replace(/\/$/, ""))` fold is removed.
2. For each inventory source left `unresolved` whose slash twin is a static route, collect `{source, route}`: for `S` ending `/` the twin is `S.slice(0, -1)`, otherwise `S + "/"`, collected only when `routes.routes.has(twin)`.
3. The function's return type becomes `RedirectMap & { slash_twins: Array<{ source: string; route: string }> }`. `validateValue` must run on the schema-pure proposal object before the field is attached (the proposed schema has `additionalProperties: false`).
4. propose CLI: strip `slash_twins` from the object passed to `writeJsonAtomic(outputPath, …)` and print it in the result line JSON as `slash_twins`.
5. review CLI: same strip before `writeJsonAtomic(proposalPath, …)` and before `freezeRedirectMap`/`buildReviewDecisionList` consume the map; include `slash_twins` in its output JSON too.

## 3. Read-first list

- `.claude/skills/dev-build-redirects/scripts/propose-map.ts` (owned)
- `.claude/skills/dev-build-redirects/scripts/review-and-freeze.ts` (owned)
- `.claude/skills/dev-build-redirects/scripts/redirect-contract.ts` — `collectAstroRoutes`, `validateValue`, `writeJsonAtomic`, `normalizeRedirectPath`
- `.claude/skills/dev-build-redirects/schemas/proposed-redirect-map.schema.json` — `additionalProperties: false`, why stripping is required
- `.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts` — planned test T5 asserts `slash_twins` on the propose CLI stdout and `unresolved`/`live-route` dispositions in the written file (read, do not edit)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- In `buildProposedMap`: after `assertUniqueSources(inventoryEntries, ...)`, build `slashTwins` from the unresolved entries (criterion 2); validate the proposal object via `validateValue` first, then return `{ ...proposal, slash_twins: slashTwins }`.
- Destructure at both CLIs: `const { slash_twins: slashTwins, ...proposalJson } = proposal;` — the rest object satisfies `RedirectMap` for `freezeRedirectMap`, `writeJsonAtomic` and `buildReviewDecisionList`.
- propose stdout becomes `{ outputPath, entries, unresolved, slash_twins: slashTwins }`; review stdout gains `slash_twins` the same way.
- Owned paths: the two named files only. No shared test resource. No prerequisite unit.

## 5. Do-not, reasons and exceptions

- Do not touch `emit-map.ts`, `redirect-contract.ts`, verify files, schemas, docs or tests — other workers and A own them; clashes are mismatch returns.
- Do not change the proposed/approved schema files — schema stays unchanged by plan.
- Do not add `slash_twins` to the written JSON — `additionalProperties: false` would reject it on later reads; it lives on the function result and stdout only.
- Do not edit the fixture file or any test; a red planned test is a mismatch, not a fix.
- Exception to every exclusion: a revised brief from A authorizing the change.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in your worktree.
2. Edit `propose-map.ts` (criteria 1–4), then `review-and-freeze.ts` (criterion 5).
3. Run section 7 commands; commit only the two files.

Advisory size: 2 files, under 8 turns.

## 7. Commands

- `akrogon run-check --name u2-tsc -- bun run test:redirect-continuity:tsc` — must pass.
- `akrogon run-check --name u2-fixtures -- bun .claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts` — expected exactly: T5 (`proposal marks live-route only on exact routes and lists slash twins`) PASS; every pre-existing test PASS including "list inventory runs the real propose freeze emit verify chain" (the chain reuses `buildProposedMap` via review-and-freeze); T1–T4 stay FAIL (verify and emit are owned by sibling workers). Never run `akrogon verify`.

## 8. Done-when, evidence and report

Commit in the worktree with only the two files changed; cite `check u2-tsc:` and `check u2-fixtures:` lines and paste the FAIL list remaining after T5 passes.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

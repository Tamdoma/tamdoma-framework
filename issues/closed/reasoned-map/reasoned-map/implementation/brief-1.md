# Sub-brief 1: required reasons + fan-in view (code and fixtures)

Worktree: /home/ivan/.akrogon/worktrees/framework/reasoned-map-u1 (detached at leaf HEAD 5c78d233fd; the red criterion tests are already committed there).

## 1. Goal

Implement plan decisions D1–D6 for leaf reasoned-map: `reason` required on rule-emitting redirect-map rows, a pre-schema refusal listing every reasonless source, and a `fan_in`/`live_routes` view on the proposal and freeze JSON result lines.

## 2. Acceptance criteria

1. A decisions file with `redirect`, `merged` or `external` rows lacking `reason` is refused by `materializeMappingDecisions` with one error naming every such source, thrown before schema validation; the same file with reasons materializes, proposes, freezes and emits; an `excluded` row still needs `confirmed`+`reason`; `live-route` and `unresolved` rows need no reason.
2. Proposal and freeze result lines carry `fan_in: [{ target, count, share_of_all, share_of_redirected, sources: [{ source, disposition, reason }] }]` (targets grouped by the normalized target string, largest count first) and `live_routes: [source]`. Shares are fractions 0..1: `share_of_all` = count / total entries, `share_of_redirected` = count / rule-emitting (`redirect`+`merged`+`external`) entries.
3. The three committed red tests in the fixture suite pass: `reasonless rule-emitting decisions are refused with every source listed`, `an excluded row without reason or confirmation still fails at materialization`, `proposal and freeze result lines carry the fan-in view and live-route sources`, `the fan-in view lists targets largest count first and carries external targets` (four test names; the second already passed at base — keep it passing).
4. `bun run test:redirect-continuity` (tsc + fixtures) is green end to end; `bun test --isolate .claude/skills/dev-build-emdash/test/fixture-structure.test.ts` is green.

## 3. Read-first list

- `.claude/skills/dev-build-redirects/scripts/redirect-contract.ts` — types, `normalizeTarget`, `readSchemaValidated`, `validateValue`; put `buildFanIn` here.
- `.claude/skills/dev-build-redirects/scripts/propose-map.ts` — `materializeMappingDecisions` pre-check site; result line site.
- `.claude/skills/dev-build-redirects/scripts/review-and-freeze.ts` — result line and halt payload.
- `.claude/skills/dev-build-redirects/schemas/{mapping-decisions,proposed-redirect-map,approved-redirect-map}.schema.json` — extend the existing first `allOf` block.
- `.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts` — the committed tests (tail of file); read for the exact expected shapes.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Existing pattern to copy: the current `allOf` `if`/`then` clauses in the schemas and the `assertUniqueSources` listing-error style (`throw new Error(\`...${JSON.stringify({...})}\`)`).

## 4. Change list and needed interfaces

Owned paths (edit only these):
- `.claude/skills/dev-build-redirects/schemas/mapping-decisions.schema.json`
- `.claude/skills/dev-build-redirects/schemas/proposed-redirect-map.schema.json`
- `.claude/skills/dev-build-redirects/schemas/approved-redirect-map.schema.json`
- `.claude/skills/dev-build-redirects/scripts/redirect-contract.ts`
- `.claude/skills/dev-build-redirects/scripts/propose-map.ts`
- `.claude/skills/dev-build-redirects/scripts/review-and-freeze.ts`
- `.claude/skills/dev-build-emdash/test/fixture/inputs/approved-redirect-map.json`
- `.claude/skills/dev-build-emdash/test/fixture-simple-banner/inputs/approved-redirect-map.json`

Changes:
- In each schema, extend the existing `allOf` block that already requires `target` for `redirect`/`merged`/`external` to also require `reason`. Nothing else in the schemas changes.
- In `materializeMappingDecisions` (propose-map.ts), before `readSchemaValidated`, parse the authoring document and collect every `redirect`/`merged`/`external` row missing a non-empty `reason`; if any, throw one error whose `JSON.stringify` payload names every offending `source` (include the file path for context). Reuse `parseDocument`-equivalent reading — `parseDocument` is private in redirect-contract.ts; simplest faithful move: export it, or read+yaml.parse in propose-map.ts. Pick the smaller diff; `js-yaml` is already imported in redirect-contract.ts.
- New exported helper in `redirect-contract.ts`:
  ```text
  buildFanIn(entries: RedirectEntry[]): {
    fan_in: Array<{ target: string; count: number; share_of_all: number; share_of_redirected: number;
                   sources: Array<{ source: string; disposition: Disposition; reason: string }> }>;
    live_routes: string[];
  }
  ```
  Group on `entry.target` as stored (already normalized by the time `buildProposedMap` returns); sort `fan_in` by count descending, tie-break `target` ascending for determinism; `live_routes` = sources of `live-route` entries in entry order; `unresolved` rows go in neither list.
- `propose-map.ts` CLI result line: spread `...buildFanIn(proposal.entries)` into the existing `console.log(JSON.stringify({...}))` object.
- `review-and-freeze.ts`: spread `...buildFanIn(proposal.entries)` into the success result line and add it to the unresolved-halt error payload inside `freezeRedirectMap` (halt payload gains `fan_in`/`live_routes` alongside existing `count`, `unresolved`, `excluded`). Existing fields unchanged.
- `dev-build-emdash/test/fixture/inputs/approved-redirect-map.json`: add a `reason` string to each of the 4 reasonless rule-emitting rows (short, factual, e.g. "Old about page moved to /about"). `fixture-simple-banner/inputs/approved-redirect-map.json`: add `reason` to the 1 redirect row. Do NOT touch `test/negative/build-seed/*/redirect-map.json`.

Chunks that must land first: none (wave 1). Shared test resource: the `test:redirect-continuity` suite — run it only as named in section 7.

## 5. Do-not, reasons and exceptions

- Do NOT edit any test file, including `verify-redirect-continuity-fixtures.ts` — tests are locked; a red planned test is a mismatch return, never a test fix.
- Do NOT put `fan_in`/`live_routes` inside `proposed-redirect-map.json` or `approved-redirect-map.json` — the map artifacts validate `additionalProperties: false` and consumers (`emit-map.ts`, `verify-redirect-continuity.ts`) would break; the view lives on the CLI result line only.
- Do NOT add blocking thresholds on counts/shares — the design locks "nothing blocks on a share".
- Do NOT add reasons to `unresolved`, `live-route` or negative-fixture rows — out of scope.
- Do NOT change the `excluded` clause or `additionalProperties` — locked behavior.
- Return a mismatch with evidence instead of widening scope or changing an interface; exception is a revised brief from A.
- Restated: no test edits, no artifact-shape changes, no thresholds, no scope creep; mismatches return to A.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in your worktree (AC 4).
2. Schemas: extend the `target`-requiring `allOf` block in all three files to require `reason` (AC 1).
3. `redirect-contract.ts`: add `buildFanIn` + exported `FanIn`/`FanInRow`/`FanInSource` types as needed (AC 2).
4. `propose-map.ts`: pre-validation reasonless-row scan in `materializeMappingDecisions`; fan-in fields on the result line (AC 1, 2).
5. `review-and-freeze.ts`: fan-in on success line and halt payload (AC 2).
6. Emdash fixtures: reasons on the 5 rows across two files (AC 4).
7. Run the section-7 commands; confirm the four named tests pass and the whole suite is green (AC 3, 4).

Size: about 8 files, under 40 turns.

## 7. Commands

- `akrogon run-check --name u1-fixtures -- bun run test:redirect-continuity:fixtures` (the suite; expect all green including the four named tests)
- `akrogon run-check --name u1-tsc -- bun run test:redirect-continuity:tsc`
- `akrogon run-check --name u1-emdash-fixture -- bun test --isolate .claude/skills/dev-build-emdash/test/fixture-structure.test.ts`

## 8. Done-when, evidence and report

All four acceptance criteria verified by the section-7 commands; one commit on detached HEAD containing only owned paths. Report the commit ID and paste the `check <label>: <exit> <path>` lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

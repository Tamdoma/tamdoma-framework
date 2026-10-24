# Brief 1 — U1 producer boundary (criterion-label)

Worktree: `/home/ivan/.akrogon/worktrees/framework/criterion-label-u1` (detached at leaf HEAD).

## 1. Goal

The provider dossier `ranking` gains a reader `label`. Producer side: build-providers writes and requires it, both schema copies accept it, generate-sitemap's type accepts it, producer docs describe it, and recorded operator inputs carry it. Plan decisions D1, D2, D7, D9 (producer half), D10.

## 2. Acceptance criteria

1. `buildProviders` on the default path writes `ranking.label === "Google rating"` on every geography.
2. `operator_ranking` with a nonblank `label` is copied into the dossier; with a missing or whitespace `label`, the CLI exits 1 with `HALT: PROVIDERS_SCHEMA_INVALID:` naming `label`, even when the config has zero `review_or_comparison` sites, and writes no `providers.json`.
3. Both `providers.schema.json` copies accept a `ranking` with a nonblank `label` or no `label`, and reject a whitespace `label`; `_schema_version` stays `1.0.0`.
4. The two recorded inputs `.claude/workspaces/seo/satellite-network/test/{fixture-network,fixture-network-bookstore}/00-network/operator-ranking.json` carry `"label": "Google rating"` and the full build from their recorded observations/config exits 0 with the label in the output.

## 3. Read-first

- `.claude/skills/arch-discover-providers/scripts/build-providers.ts` — `OperatorRanking` (~line 78), `buildProviders` (~389, label check right after `validateConfig`, before `assertGbpValid` and the inactive early return), `rankGeography` (~264), `rankWithOverride` (~324).
- `.claude/skills/arch-discover-providers/schemas/providers.schema.json` — `$defs.ranking` (~260).
- `.claude/skills/arch-differentiate-satellite-anatomy/data/providers.schema.json` — inline `ranking` (~64).
- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` — `Ranking` interface (~114).
- `.claude/skills/arch-discover-providers/test/build-providers.test.ts` — the new `describe("ranking label")` block is your target; pattern to copy for doc/JSON edits is the file itself.
- `.claude/skills/arch-discover-providers/subroutines/finalize/build-providers-file.md`, `SKILL.md` (~line 28 `operator_ranking` entry and ~105), `kit/quickref.md` (~10).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths (do not touch anything else):

- `build-providers.ts`: `OperatorRanking` gains `label: string` (present in type; validated at runtime); `Ranking` gains `label: string`. In `buildProviders`, after `validateConfig(config)` and before `assertGbpValid`, halt via the existing `schemaInvalid(...)` (`PROVIDERS_SCHEMA_INVALID`) when `opts.operatorRanking` is set and its `label` is missing/non-string or `label.trim().length === 0`. `rankGeography`'s default return adds `label: 'Google rating'`; `rankWithOverride`'s return adds `label: operatorRanking.label`.
- `schemas/providers.schema.json`: in `$defs.ranking.properties` add `"label": { "type": "string", "pattern": "\\S" }` — optional, `additionalProperties: false` stays.
- `arch-differentiate-satellite-anatomy/data/providers.schema.json`: same `label` property in the inline `ranking.properties`.
- `generate-sitemap.ts`: `interface Ranking` gains `label?: string;`.
- `SKILL.md`: the `operator_ranking` optional-input description (~line 28) becomes criterion, label, direction and one evidence entry per provider; the text at ~105 (`pass ... unchanged`) can stay.
- `kit/quickref.md`: `operator_ranking` shape becomes `{criterion, label, direction, evidence}`.
- `subroutines/finalize/build-providers-file.md`: step 1 keeps "write that object verbatim"; add that `operator_ranking` carries a nonblank `label` and a missing/blank one halts `PROVIDERS_SCHEMA_INVALID` (fold into step 1 or the halt list; no new halt code).
- Fixture inputs: add `"label": "Google rating"` to both recorded `operator-ranking.json` files (criterion is `google_rating`) and to `test/fixtures/operator-ranking-valid.json` and `operator-ranking-losing.json` (criterion `response_time_minutes` — use `"label": "response time"`). Leave `operator-ranking-malformed.json` alone.
- Shared test resource: none. Prereqs: none.

## 5. Do-not

- Do not edit any test file or expectation (worker writes no tests); a red planned test is a mismatch returned to A, not a fix.
- Do not edit `content-weaver-contract.ts`, `verify-network.ts`, `assemble-page.ts`, `prepare-briefs.ts` — that is unit 2.
- Do not add a new halt code or schema version bump.
- Do not touch files under `issues/`, and no `.env` reads/writes.
- A conflicting requirement returns as a mismatch with evidence; the only exception is a revised brief from A.

## 6. Ordered steps

1. Edit `build-providers.ts` (types + boundary halt + two label writes). ~1 file.
2. Edit both `providers.schema.json` copies and `generate-sitemap.ts`. ~3 files.
3. Add `label` to the four operator-ranking JSON inputs (two recorded fixtures + two test fixtures). ~4 files.
4. Update `SKILL.md`, `kit/quickref.md`, `build-providers-file.md`. ~3 files.
5. `bun install --frozen-lockfile --backend=copyfile` in the worktree, then run the commands in section 7 and iterate to green.

## 7. Commands

- `akrogon run-check --name u1-build-providers -- bun test ./.claude/skills/arch-discover-providers/test/build-providers.test.ts` — expect all green after the change (35 tests; the six `ranking label` tests were red before).

## 8. Done-when, evidence and report

All `build-providers.test.ts` tests pass with output kept through the run-check line cited. Commit one commit on the detached HEAD in this worktree, e.g. `feat(criterion-label): producer writes and requires ranking label`. No `Test-Change:` trailer needed (you touch no test file).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

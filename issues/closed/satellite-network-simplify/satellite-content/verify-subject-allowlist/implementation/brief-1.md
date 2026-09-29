# Brief-1: shared per-page allowlist builder (U1)

## 1. Goal

Implement plan D1 plus test D6a: add the shared per-page proper-noun allowlist builder that prep and verify will both call, with unit tests. No prerequisite. Plan D1, AC1/AC2/AC3.

## 2. Numbered acceptance criteria

1. `content-weaver-contract.ts` exports `buildPageProperNounAllowlist(siteAllowlist: string[], title: string, page: { city?: string; geo_scope?: string }): string[]`, which returns the site allowlist merged with `extractPageSubjectEntities(title, page)`, deduped, longest-first sorted — the exact merge prep's `briefJson` performs inline today.
2. Unit tests in `content-weaver-contract.test.ts` cover: merge of site + title entities, dedup when a title entity already sits on the site list, longest-first ordering, blank/whitespace geo fields contributing nothing, empty title yielding the site list unchanged (still sorted).
3. All pre-existing tests in `content-weaver-contract.test.ts` pass unmodified.

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`: `extractPageSubjectEntities` (~line 1002) and `buildReviewProperNounAllowlist` (~line 981) — copy the longest-first sort comparator `sort((left, right) => right.length - left.length)`.
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` line 715: the inline merge this builder replaces (read only; owned by U2).
- `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` around line 959: existing `extractPageSubjectEntities` assertions — copy their `assert.deepEqual` style.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Open the grounding index only for a gap in this list.

## 4. Change list and needed interfaces

- Owns: `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` (append builder after `extractPageSubjectEntities`) and `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` (append tests near the existing subject-entity assertions) only.
- New interface (binding; U2 and U3 consume exactly this): `export function buildPageProperNounAllowlist(siteAllowlist: string[], title: string, page: { city?: string; geo_scope?: string }): string[]`.
- Implementation: `[...new Set([...siteAllowlist, ...extractPageSubjectEntities(title, page)])].sort((left, right) => right.length - left.length)`.
- No prerequisite chunk; no shared test resource.

## 5. Do-not, reasons and exceptions

- Do not touch `prepare-briefs.ts` or `verify-network.ts`: owned by U2/U3, whose verification needs this builder landed first. Exception: a revised brief from B.
- Do not change `extractPageSubjectEntities`, `buildReviewProperNounAllowlist`, or any other existing function: the builder composes them, and behavior change here would ripple into assembly. Exception: a revised brief from B.
- Do not change scope or an interface on a conflict; return a mismatch with evidence to the plan author instead. Exception: a revised brief from B authorizing that change.
- Restated: this unit only adds the builder plus its tests; every exclusion lifts only on a revised brief from B.

## 6. Ordered steps

1. Add the builder export per section 4 (criterion 1).
2. Write the unit tests before running them; confirm they fail without the builder (import error) then pass with it (criterion 2, red/green).
3. Run the full `content-weaver-contract.test.ts` file: everything green (criterion 3).
4. Commit only the two owned files.

Advisory size: 2 files, under 8 turns.

## 7. Commands

```bash
bun install
bun test ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts
AKROGON_BASE=67f9c6f64ecdaa0ff577e7197f82fee6f063df53 sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

`bun test` paths need the `./` prefix; a bare path matches zero tests and reports green.

## 8. Done-when, evidence and report

Done when criteria 1-3 hold with pasted command output and the commit ID. No end-to-end artifact. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

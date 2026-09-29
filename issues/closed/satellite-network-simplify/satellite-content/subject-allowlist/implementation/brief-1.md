# Brief-1: page-subject entity helper + unit tests (U1)

## 1. Goal

Implement plan D4+D6: a pure exported helper that extracts a page's subject entities for its brief allowlist. Plan: `issues/open/satellite-network-simplify/satellite-content/subject-allowlist/plan.md` (D1-D6, AC1, AC3, AC6).

## 2. Numbered acceptance criteria

1. `content-weaver-contract.ts` exports `extractPageSubjectEntities(title: string, page: { city?: string; geo_scope?: string }): string[]`.
2. Title runs: `extractPageSubjectEntities("Rita Ranch", {})` returns `["Rita Ranch"]`; composite titles split into runs, e.g. `"Best Plumbers in Rita Ranch"` yields both `"Best Plumbers"` and `"Rita Ranch"`.
3. Geo verbatim: `city`/`geo_scope` values are added whole after trimming, even single-word ones; blank/missing values are skipped; empty title with no geo returns `[]`.
4. Dedupe + longest-first sort: `extractPageSubjectEntities("Rita Ranch", { city: "Rita Ranch" })` returns `["Rita Ranch"]` once.
5. All pre-existing tests in `content-weaver-contract.test.ts` still pass; `buildReviewProperNounAllowlist` behavior is unchanged.

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` around line 977-1010 (`escapeRegExp`, `buildReviewProperNounAllowlist`, `assertKnownProperNouns`); copy the Set-collect + `sort((left, right) => right.length - left.length)` pattern and reuse the assembly match pattern `/\b[A-Z][^\s]*(?:[ \t]+[A-Z][^\s]*)+/`.
- `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` lines 1-40 (require-destructure imports) and the "author name joins the review allowlist" `assertTest` case; copy that case style.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Open the grounding index only for a gap in this list.

## 4. Change list and needed interfaces

- Owns: `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` (append helper near `buildReviewProperNounAllowlist`) and `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` (add helper name to the require destructure, append `assertTest` cases).
- Signature: `export function extractPageSubjectEntities(title: string, page: { city?: string; geo_scope?: string }): string[]`.
- Logic: global-match the assembly pattern against `title`, trim each hit, add `page.city`/`page.geo_scope` when non-blank after trim, dedupe via Set, sort longest-first.
- No prerequisites; no shared test resource. U2 consumes this helper.

## 5. Do-not, reasons and exceptions

- Do not change `buildReviewProperNounAllowlist`, `assertKnownProperNouns`, or any assembly code: the plan fixes prep only (D1) and AC6 requires the assembly rule untouched. Exception: none.
- Do not touch `prepare-briefs.ts`, `prepare-briefs.test.ts`, `page-brief.schema.json`, or `SKILL.md`: owned by other units or frozen. Exception: a revised brief from B.
- Do not invent a second extraction regex: reuse assembly's pattern so the helper and the rule cannot drift. Exception: none.
- Do not change scope or an interface on a conflict; return a mismatch with evidence to the plan author instead. Exception: a revised brief from B authorizing that change.
- Restated: prep-only fix, no assembly/schema/doc edits, one shared pattern, mismatch-not-scope-change; every exclusion lifts only on a revised brief from B.

## 6. Ordered steps

1. In `content-weaver-contract.test.ts`, add the helper to the require destructure and append `assertTest` cases for criteria 2-4 (AC1/AC3 extraction behavior). Run the file: it must fail (helper missing) — record this red output.
2. In `content-weaver-contract.ts`, implement `extractPageSubjectEntities` per section 4. Rerun the file: green.
3. Rerun the full file once more to confirm criterion 5 (no regressions in existing cases).
4. Commit only the two owned files.

Advisory size: 2 files, under 8 turns.

## 7. Commands

Run in the worker worktree (dependencies first, then targeted tests, then the resolved changed-tests command):

```bash
bun install
bun test ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts
AKROGON_BASE=3a6ad12d27c887883cfc897e72d455c634289018 sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

`bun test` paths need the `./` prefix; a bare path matches zero tests and reports green.

## 8. Done-when, evidence and report

Done when criteria 1-5 hold with pasted red-then-green command output and the commit ID of the two-file commit. No end-to-end artifact. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

# Brief-2: prep calls the shared builder (U2)

## 1. Goal

Implement plan D2: `prepare-briefs.ts` `briefJson` calls the shared per-page allowlist builder instead of its inline merge. Prerequisite: brief-1 (U1) landed — the builder exists at the lane HEAD this worktree was created from. Plan D2, AC3.

## 2. Numbered acceptance criteria

1. `briefJson` writes `proper_noun_allowlist` via `buildPageProperNounAllowlist(inputs.allowlist, fields.title, sitemapPage ?? {})`, importing the builder from `./content-weaver-contract`.
2. Behavior is byte-identical to the inline merge it replaces: merge, Set-dedupe, longest-first sort.
3. All pre-existing `prepare-briefs.test.ts` and `content-weaver-contract.test.ts` tests pass with no fixture updates.

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` line 715 (the inline merge to replace) plus the existing `extractPageSubjectEntities` import (~line 54) and `sitemapPage` lookup in `briefJson` — extend the import, keep the lookup.
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`: `buildPageProperNounAllowlist` from U1 (signature and behavior; do not modify it).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Open the grounding index only for a gap in this list.

## 4. Change list and needed interfaces

- Owns: `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` only.
- Changes: (a) add `buildPageProperNounAllowlist` to the `./content-weaver-contract` import; (b) replace the inline `[...new Set([...inputs.allowlist, ...extractPageSubjectEntities(fields.title, sitemapPage ?? {})])].sort(...)` with `buildPageProperNounAllowlist(inputs.allowlist, fields.title, sitemapPage ?? {})`. The `extractPageSubjectEntities` import becomes unused — remove it from the import list only if nothing else in the file uses it (grep first).
- Consumed output: U1's builder (present at this worktree's base commit).
- No shared test resource.

## 5. Do-not, reasons and exceptions

- Do not touch the builder, `verify-network.ts`, or any test file: builder is U1's, verify is U3's, tests are U4/U5's. Exception: a revised brief from B.
- Do not change the site allowlist construction in `siteInputs` or any other prep logic: this unit is a no-behavior-change call swap. Exception: a revised brief from B.
- Do not change scope or an interface on a conflict; return a mismatch with evidence to the plan author instead. Exception: a revised brief from B authorizing that change.
- Restated: one call swap in one file, everything else frozen; every exclusion lifts only on a revised brief from B.

## 6. Ordered steps

1. Make the import + call swap per section 4 (criteria 1-2).
2. Run the two targeted test files: both green with no fixture updates; any failure is a regression to repair within this brief (criterion 3).
3. Commit only `prepare-briefs.ts`.

Advisory size: 1 file, under 6 turns.

## 7. Commands

```bash
bun install
bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts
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

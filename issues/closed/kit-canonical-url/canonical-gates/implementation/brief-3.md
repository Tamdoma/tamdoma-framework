# Brief U3: 404 gate noindex and zero-tag checks (canonical-gates)

## 1. Goal

Implement plan D7 plus checklist items 4 and 5 (404 half): extend `scripts/verify-404.js` with head-scoped robots and zero-tag checks, with fixtures. All paths below are under `.claude/skills/dev-build-astro/` in your worktree.

## 2. Numbered acceptance criteria

AC-U3.1: Missing-file, empty-file and refresh-stub behavior is unchanged: same findings, same order, new checks run only after those pass.
AC-U3.2: Robots passes only when a `head meta[name=robots]` (name matched case-insensitively) has content that splits on comma to a token trimming and lowercasing to exactly `noindex`. `not-noindex` fails, `noindex, follow` in any case passes, noindex in a comment or in `body` is invisible. Absent noindex emits `FOUR_OH_FOUR_NOINDEX_MISSING`.
AC-U3.3: Each of canonical (`link` with lowercased `rel === 'canonical'`), og:url (`meta` with lowercased `property === 'og:url'`) and twitter:url (`meta` with lowercased `name === 'twitter:url'`) present in `head` emits `FOUR_OH_FOUR_TAGGED:<tag>`. Parsing uses `node-html-parser` on the `head` element only, following the existing precedent.
AC-U3.4: Fixtures, all hand-written under `scripts/fixtures/verify-404/`: `no-robots`, `substring-robots`, `comment-only-noindex`, `body-only-noindex`, `tagged-canonical`, `tagged-og-url`, `tagged-twitter-url` (each exit 1 with its named finding), `mixed-case-pass` (`NoIndex, Follow`, exit 0). Existing `pass`, `missing-file` and `refresh-stub` keep their outcomes. Extend the self-test `expectStatus` to assert the finding prefix, mirroring `verify-sitemap.js`. `node scripts/verify-404.js --self-test` is green.
AC-U3.5: Red first: register the new cases plus fixtures against the unmodified gate and show them failing open; then implement and show green. Paste both runs.

## 3. Read-first list

- `.claude/skills/dev-build-astro/scripts/verify-404.js`
- `.claude/skills/dev-build-astro/scripts/verify-schema-conformance.js` (the `node-html-parser` head-query pattern to copy)
- `.claude/skills/dev-build-astro/scripts/verify-sitemap.js` (only its `expectStatus` finding-prefix assertion to mirror)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the grounding index only on a gap in this list.

## 4. Change list and needed interfaces

- Prerequisite chunks: none. First-wave unit.
- Owned paths: `scripts/verify-404.js`, `scripts/fixtures/verify-404/*`.
- Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not touch `verify-sitemap.js` or its fixtures. Reason: U2 owns them.
- Do not use substring matching for the noindex token. Reason: the brief requires the `not-noindex` case to fail, which is deliberately stricter than the finalizer's substring match.
- Do not touch docs, kit files, or the mpa fixture. Reason: other units own them.
- On a scope or interface conflict, return a mismatch with evidence instead of changing scope. The exception is a revised brief from B authorizing that change.
- Restated: reasons keep token matching strict and ownership single; the only exception path is a revised brief.

## 6. Ordered steps

1. Run `bun install` at the worktree root; confirm `node scripts/verify-404.js --self-test` is green at base.
2. Write the fixtures, extend `expectStatus`, register the cases; run for red evidence (AC-U3.5).
3. Implement the robots and zero-tag checks (AC-U3.1 to AC-U3.3).
4. Run the self-test for green (AC-U3.4).
5. Run the section 7 commands; commit only owned paths.

Advisory size: about 10 small files, under 32 turns.

## 7. Commands

From the worktree root (note: from `.claude/skills/dev-build-astro/` for the self-test path as written, or adjust to the absolute path):

```bash
node .claude/skills/dev-build-astro/scripts/verify-404.js --self-test
AKROGON_BASE=17c2d82de9db17824adeaa42f7c846a21c4862bb : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Do not run the full suite.

## 8. Done-when, evidence and report

Done when AC-U3.1 through AC-U3.5 hold, section 7 is green, and only owned paths are committed. Paste the red and green self-test outputs and the section 7 output. Full log to `/tmp/canonical-gates-u3.log`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

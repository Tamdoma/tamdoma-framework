# Brief F1: fix stale suppression claims in page-assembly-finalize.md

## 1. Goal

Repair review-B finding F1 (plan repair note R1): three lines in `page-assembly-finalize.md` still claim `noIndex` suppresses only canonical plus `og:url`. The leaf contract (brief C3, plan D8) suppresses all three tags. No criteria change.

## 2. Numbered acceptance criteria

1. Lines 122, 185, 300 name all three suppressed tags (canonical, `og:url`, `twitter:url`), mirroring the `seo-structured-data.md:256` wording.
2. Repo-wide grep for the suppression claim returns only fixed lines plus the already-fixed SEO line; no other stale occurrence exists.
3. Section-7 commands exit 0.

## 3. Read-first list

- `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md` lines 118-124, 183-187, 298-302.
- `.claude/skills/dev-build-astro/libraries/seo-structured-data.md` line 256 (wording to mirror).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` (minimal diff; three lines only).

## 4. Change list and needed interfaces

Chunks that must land first: none. Single repair wave.
Paths this unit owns:
- `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md`
Shared test resource: none. Consumed output: none.

Binding edits (keep surrounding prose, change only the claim):
- :122 `suppresses the canonical link and \`og:url\`` becomes `suppresses the canonical link, \`og:url\` meta, and \`twitter:url\` meta`.
- :185 same replacement; keep the trailing `, which is the indexability contract`.
- :300 `suppresses canonical and \`og:url\`` becomes `suppresses canonical, \`og:url\`, and \`twitter:url\``.

## 5. Do-not, reasons and exceptions

- Do not touch any other file: the repair is one doc, and stray edits risk pick conflicts. Exception: a revised brief from B.
- Do not reword surrounding sentences: claim-only change keeps the diff reviewable. Exception: a revised brief from B.
- Do not weaken the claim or add exceptions: the three-tag contract is locked. No exception.

Restated: one file only (revised brief excepted); claim-only wording unless B revises; the locked contract stands with no exception.

## 6. Ordered steps

1. All three lines (AC1): apply the binding edits exactly.
2. Sweep (AC2): run the repo-wide grep for `suppresses.*canonical|suppress.*og:url` over `.claude/**/*.md` and confirm every hit names all three tags.
3. `bun install` at the worktree root if needed, then section-7 commands (AC3).

Advisory size: 1 file, under 8 turns.

## 7. Commands

From the worktree root:

```
export AKROGON_BASE=67f9c6f64ecdaa0ff577e7197f82fee6f063df53
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when AC1-AC3 hold with pasted grep output and section-7 output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

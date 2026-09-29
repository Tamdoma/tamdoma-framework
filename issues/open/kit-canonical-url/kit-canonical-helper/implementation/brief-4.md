# Brief U4: runner head-tag check

## 1. Goal

Implement plan D11: the head-tag check in `test/mpa-navigation/run.js` that asserts the three URL tags against hand-written literals on built output. Covers AC5.

## 2. Numbered acceptance criteria

1. After `astro build`, the runner reads built `dist/index.html` and `dist/about.html` and asserts canonical, og:url, and twitter:url each appear exactly once and equal the hand-written literals `http://localhost/` and `http://localhost/about` (runner builds with `SITE=http://localhost`).
2. The runner reads built `dist/404.html` and asserts none of the three tags is present.
3. A mismatch fails the run with a named finding; red is demonstrated on the real path before green.
4. Full `bun run test:mpa-navigation` exits 0; the Playwright trace path is recorded.
5. Section-7 commands exit 0.

## 3. Read-first list

- `.claude/skills/dev-build-astro/test/mpa-navigation/run.js` (build, check, server, and gate sections; follow the existing `failed`-flag pattern).
- `.claude/skills/dev-build-astro/kit/pattern-sitemap-finalizer.cjs` (`readHeadPrefix`/`attributeValue`: pattern to mirror for dependency-free head parsing; do not import it).
- Binding tag shapes from plan D8 (copied here, no need to open emitters): `<link rel="canonical" href="...">`, `<meta property="og:url" content="...">`, `<meta name="twitter:url" content="...">`, each `!noIndex`-guarded; noIndex pages carry none.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` (no new dependency; smallest check that fails if the tags break).
- Open the plan's read-first list only on a gap in this list.

## 4. Change list and needed interfaces

Chunks that must land first: U1 (fixture helper copy) and U2 (fixture layout emits the tags); without them the build output cannot satisfy AC1.
Paths this unit owns:
- `.claude/skills/dev-build-astro/test/mpa-navigation/run.js`
Shared test resource: none. Consumed output: D8 tag shapes plus the literal expectations `http://localhost/` (index) and `http://localhost/about` (about).

Binding design: add one dependency-free function (head-prefix slice plus regex for the three tag forms, counting occurrences and comparing values to literals); call it after the `astro check` block and before server creation; on mismatch print `HEAD_TAGS_MISMATCH:<file>:<detail>` to stderr and set the existing `failed` flag so the run exits 1 at the end like other gates.

## 5. Do-not, reasons and exceptions

- Do not touch layouts, the helper, docs, Playwright specs, or verifiers: U1-U3 and sibling canonical-gates own them. Exception: a revised brief from B.
- Do not import the helper or any path normalizer for expectations: the literals are hand-written and independent by design. No exception.
- Do not change the build env or site value: `SITE=http://localhost` is the fixed basis for the literals. Exception: a revised brief from B.

Restated: stay in run.js because others own the rest (revised brief excepted); hand-written literals with no exception; the build env stays fixed unless B revises.

## 6. Ordered steps

1. Check function (AC1, AC2): add the function plus its call in the binding position; keep the existing log/gate style.
2. Red (AC3): temporarily set one literal wrong (e.g. expect `http://localhost/about/` with trailing slash), run the runner far enough to print `HEAD_TAGS_MISMATCH`, paste the failure; restore the correct literal.
3. Green (AC4): run `bun run test:mpa-navigation` from the worktree root to exit 0; record the printed `test-results/**/trace.zip` path.
4. `bun install` at the worktree root if needed, then section-7 commands (AC5).

Advisory size: 1 file, under 8 turns; past that, return a mismatch with the failing output, not more turns.

## 7. Commands

From the worktree root:

```
export AKROGON_BASE=67f9c6f64ecdaa0ff577e7197f82fee6f063df53
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when AC1-AC5 hold with pasted red output, green `test:mpa-navigation` output, the trace path, and section-7 output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

# Review A: kit-canonical-helper (check.review)

- Base: `67f9c6f64ecdaa0ff577e7197f82fee6f063df53`
- Reviewed head: `49512dfae3830fa64af492f4f2bf0d68931a8739` (5 commits)
- Debate: no, positions/rebuttals absent as expected.

## Verification evidence (run by this seat on head)

- `bun test ./.claude/skills/dev-build-astro/kit/pattern-page-url.test.ts`: 16 pass, 0 fail. All expectations are hand-written literals; paired collision cases `/docs/index.html` (base `/docs` vs `/`) and `isBuild` false vs true present. AC1 holds.
- `cmp` kit helper vs fixture `src/scripts/page-url.ts`: byte-equal. D10/AC2 copy holds.
- `grep -rn "Astro.url.href"` on the three emitters: no match (exit 1). AC2 holds.
- `grep -rn 'twitter:url'` on the three emitters: one `name="twitter:url"` in each plus the SEO prose sentence. D9 holds.
- `bunx biome lint` on the four changed JS/TS files: exit 0, 8 info-level `useTemplate` suggestions only, zero diagnostics.
- `bun run hooks:parity`: 17 pass, 0 fail. `bun run contracts:verify`: `contracts: ok` (pre-existing warnings in untouched `test-audit-backlink-portfolio` files).
- Fixture `404.astro` passes `noIndex={true}`; `src/styles/app.css` uses `font-family: system-ui` only, so `font-delivery.json` `source: "system"` is truthful.
- Diff touches exactly the plan file checklist plus `font-delivery.json`; `verify-sitemap.js`, `verify-404.js`, `verification-gates.json`, `verification-gates.md`, `migrate-to-baseline.js` untouched. D12 scope holds.
- All 11 changed files exist; no `AREA.md` named in the diff (`git diff --name-only` checked). Index pointers in `docs/reference-index.md` name no per-kit-file entries; nothing to update.
- Worker logs: `u4-red-run.log` shows 3 literal `HEAD_TAGS_MISMATCH:about.html` lines and exit 1; `u4-green-run.log` shows clean head-tag check, all 15 gates pass, Playwright green with 5 trace.zip artifacts in the U4 worktree, whose code equals head modulo the README-wording commit (`1ca2a9ef1`, doc-only).
- Report claims `bun run test:mpa-navigation` exit 0 at lane head; doc-only delta between that green run and head is accepted.

## Checks against decisions

- D1-D7: `pageUrl` signature verbatim, throws `PAGE_URL_SITE_MISSING` on empty site, strips one lowercase `.html` only under `isBuild`, root and base-root index maps, `*/index.html` to `*/index` with no collapse, base normalize, query/hash dropped first, encoding and case kept via `new URL().href`. Concrete scenario walk: `/docs/index.html` + base `/docs` -> `/docs/`; same pathname + base `/` -> `/docs/index`. Both collision resolutions verified by tests.
- D8/D9: kit template and fixture layout both emit canonical, `og:url`, `twitter:url` under `!noIndex` and a bare robots tag under `noIndex`; SEO example gains `noIndex` prop, `name=` twitter:url, updated Indexability Coupling prose. `canonicalUrl` prop kept and used as given. AC3 holds.
- D10/D11: fixture copy byte-equal; runner reads `dist/` head prefixes with dependency-free regex, hand-written literals `http://localhost/` and `http://localhost/about`, zero-tag assert on `dist/404.html`, placed after `astro check` and before Playwright (`HEAD_TAGS_MISMATCH` sets `failed`, exits 1). AC5 holds; literal expectations are independent of the helper by construction.
- Docs pages (AC4): README `page-url.ts` section mirrors `site-url.cjs` copy wording; `whole-skill-default.md` Phase 2 copy sentence and Phase 8 load sentence; `quickref.md` one copy bullet. All paths resolve.
- `font-delivery.json`: out-of-checklist but justified — `u4-red-run.log:157` shows gate 21 `astro-architecture` hard-failing "Missing note" at clean base; the note is schema-valid and truthful (`system` source requires no dist evidence per `css-checks.js:225`). Correct unblocking addition, recorded in the report.
- Report gap check: `bun run lint` exit 1 is pre-existing (findings confined to `.claude/hooks/infrastructure/*`, none touched by the diff); the touched-file lint is clean. Recorded accurately in the report; not material to correctness.

## Findings

Fix: none.
Nits:

- N1: `pattern-page-url.ts` trims `site` and `base` (`String(site).trim()`, `base.trim()`). Not required by D5/D7; a whitespace-bearing `BASE_URL` is outside stated inputs. Harmless, dead-corner-ish tolerance.
- N2: Report's Playwright trace path omits the `-u4` worktree segment and that worktree no longer exists; lane `test-results/` contains equivalent traces, so evidence still exists, only the written path is stale.

## Verdict

nits

## Re-check after check.fix (round 1)

- Repair diff inspected: `49512dfae..23f6fc56c`, one file: `subroutines/finalize/page-assembly-finalize.md` (:122, :185, :300).
- B's F1 resolved: all three stale suppression claims now name canonical, `og:url`, and `twitter:url`, matching `seo-structured-data.md:256` wording and the locked D8/AC3 contract.
- Repo-wide grep `canonical and .og:url.` / `canonical link and` under `.claude/skills/dev-build-astro/`: zero hits. Remaining `suppress` hits without `twitter` are unrelated (JSON-LD examples, a section comment, Tailwind audit prose).
- Earlier findings confirmed unchanged: my N1 (input trimming) and N2 (stale trace path in report) stand; B's N1/N2 unaffected.
- No defect introduced by the repair; no new blocking finding.

Verdict: nits (no blocking findings)

## Merge evidence (slot A)

- Prior reviewed head `49512dfae`, repair `23f6fc56c`; rebased onto `origin/main` `ed0e4fd15`, resolved head `17c2d82de`. Clean rebase, no conflicts, no range-diff needed.
- Post-rebase `AKROGON_BASE=ed0e4fd15b29767ad6121657219e7f0af3041ef0`.
- Checks at rebased head: `bun run hooks:parity` 17/17; `bun run contracts:verify` contracts: ok (pre-existing warnings only); `bun run hooks:selftest` 1857/1857; `test_changed` (parity + contracts) green.
- Advisory: none configured.
- Push: `git push origin HEAD:main` fast-forward `ed0e4fd15..17c2d82de`.
- Lesson promoted (B N1 mechanism): `learnings/LESSONS.md` + `learnings/history/2026-09-29-red-baseline-fixture-note.md` written in the registered checkout, left uncommitted for the operator.
- `akrogon phase merged`: `moved merged`. Output did not print `issue complete`, so no broadcast; sibling leaves of the issue remain open.

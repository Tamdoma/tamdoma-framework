# Brief U2: three emitters onto the helper

## 1. Goal

Implement plan D8, D9 plus implementation note N1 in the three emitters: kit layout, fixture layout, SEO library example. Covers AC2, AC3.

## 2. Numbered acceptance criteria

1. All three files import `pageUrl` via the extensionless specifier `../scripts/page-url` (N1).
2. `grep -rn "Astro.url.href"` over the three files returns empty.
3. Each emitter on an indexable page outputs exactly one `<link rel="canonical">`, one `<meta property="og:url">`, one `<meta name="twitter:url">` with the same variable, each guarded by `!noIndex`; with `noIndex` true each emits `<meta name="robots" content="noindex">` and none of the three.
4. The SEO example gains a `noIndex?: boolean` prop; a supplied `canonicalUrl`/`canonicalURL` is used as given (destructuring default, no emitter-side validation).
5. `astro check` passes in the fixture with `SITE=http://localhost`, proving the import resolves.
6. Section-7 commands exit 0.

## 3. Read-first list

- `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` (current defaults near :24-34, head tags near :78-92).
- `.claude/skills/dev-build-astro/test/mpa-navigation/src/layouts/BaseLayout.astro` (same shape plus Analytics import).
- `.claude/skills/dev-build-astro/libraries/seo-structured-data.md` (example near :15-65, Indexability Coupling prose near the sitemap section).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` (minimal diff; reuse the helper, do not re-derive URLs).
- Open the plan's read-first list only on a gap in this list.

## 4. Change list and needed interfaces

Chunks that must land first: U1 (helper plus fixture copy exist, so `astro check` resolves the import).
Paths this unit owns:
- `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro`
- `.claude/skills/dev-build-astro/test/mpa-navigation/src/layouts/BaseLayout.astro`
- `.claude/skills/dev-build-astro/libraries/seo-structured-data.md`
Shared test resource: none. Consumed output: U1 helper signature `pageUrl(pathname: string, site: string | URL, base: string, isBuild: boolean): string` plus N1 specifier.

Binding edits:
- Both layouts: add `import { pageUrl } from '../scripts/page-url';` after existing imports; change the default to `canonicalUrl = pageUrl(Astro.url.pathname, Astro.site, import.meta.env.BASE_URL, import.meta.env.PROD),`; keep `canonicalUrl?`, `noIndex?`, and the existing `{noIndex && robots}` plus `{!noIndex && canonical}` / `{!noIndex && og:url}` lines; add `{!noIndex && <meta name="twitter:url" content={canonicalUrl} />}` after the last twitter meta.
- SEO example: add `noIndex?: boolean` to Props and `noIndex = false` to destructuring; add the same extensionless import; default `canonicalURL` from the same `pageUrl(...)` call; wrap canonical, `og:url`, and `twitter:url` each in `{!noIndex && ...}`; change `twitter:url` to `name=`; add `{noIndex && <meta name="robots" content="noindex" />}`; leave every other `twitter:*` line untouched; update the Indexability Coupling sentence from "suppresses the canonical link and `og:url` meta" to name all three tags.

## 5. Do-not, reasons and exceptions

- Do not edit the helper, its tests, the fixture copy, docs, run.js, or any verifier: U1, U3, U4, and sibling canonical-gates own them. Exception: a revised brief from B.
- Do not validate a supplied `canonicalUrl` in any emitter: the gate owns that check, the emitter uses the value as given. No exception.
- Do not reformat or restyle surrounding markup beyond the listed lines: minimal diff keeps review and picks clean. Exception: a revised brief from B.
- Do not switch the import specifier form on a hunch: N1 is binding. Exception: return a mismatch with `astro check` evidence instead.

Restated: stay in your three emitter paths because others own the rest (revised brief excepted); no emitter-side URL validation ever; minimal surrounding diff unless B revises; the specifier stays extensionless, mismatch on resolution failure.

## 6. Ordered steps

1. Kit layout (AC1-AC3): apply the binding edits; grep the file for `pageUrl`, `twitter:url`, and `Astro.url.href`.
2. Fixture layout (AC1-AC3): same edits against the fixture copy; same greps.
3. SEO example (AC1-AC4): Props, import, default, three guards, `name=` twitter:url, robots line, prose sentence; grep for `noIndex`, `twitter:url`, `Astro.url.href`.
4. Fixture proof (AC5): `bun install` in `test/mpa-navigation/`, then `SITE=http://localhost bunx astro check` there: exit 0.
5. `bun install` at the worktree root if needed, then section-7 commands (AC6).

Advisory size: 3 files, under 12 turns; past that, return a mismatch with the failing evidence, not more turns.

## 7. Commands

From the worktree root:

```
export AKROGON_BASE=67f9c6f64ecdaa0ff577e7197f82fee6f063df53
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when AC1-AC6 hold with pasted output for the three greps, `astro check`, and section 7. No end-to-end artifact for this unit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

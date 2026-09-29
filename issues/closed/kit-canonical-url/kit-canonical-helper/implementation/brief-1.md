# Brief U1: helper, frozen tests, fixture byte copy

## 1. Goal

Implement plan D1-D7, D10, D11: the kit helper `pageUrl`, its frozen unit tests, and the fixture byte copy. Covers AC1 logic plus the copy reference for AC2.

## 2. Numbered acceptance criteria

1. `.claude/skills/dev-build-astro/kit/pattern-page-url.ts` exports `pageUrl` with the exact section-4 signature.
2. Every frozen row in section 4 passes; expected values are string literals in the test file, never computed by the helper.
3. Paired collisions hold: `/docs/index.html` yields the base root with base `/docs` and `/docs/index` with base `/`; `/guide.html` is kept with `isBuild` false and stripped with `isBuild` true.
4. `cmp` proves the fixture copy byte-equal to the kit file.
5. Section-7 commands exit 0.

## 3. Read-first list

- This brief section 4 (full algorithm; binding, no other doc needed for logic).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` (helper stays dependency-free, minimal diff).
- `.claude/skills/dev-build-astro/kit/section-content.ts` (pattern to copy: header comment naming the consumer path, pure exported functions, narrow types).
- `.claude/skills/dev-build-astro/kit/pattern-asset-base.js` (tiny kit helper style).
- Open the plan's read-first list only on a gap in this list.

## 4. Change list and needed interfaces

Chunks that must land first: none. This unit is first.
Paths this unit owns:
- `.claude/skills/dev-build-astro/kit/pattern-page-url.ts` (new)
- `.claude/skills/dev-build-astro/kit/pattern-page-url.test.ts` (new)
- `.claude/skills/dev-build-astro/test/mpa-navigation/src/scripts/page-url.ts` (new, byte copy)
Shared test resource: none. Consumed output: none.

Binding interface (plan D2-D7):

```ts
export function pageUrl(pathname: string, site: string | URL, base: string, isBuild: boolean): string
```

Algorithm:
1. `siteStr = String(site).trim()`; empty throws `Error('PAGE_URL_SITE_MISSING')`.
2. Strip query/hash: split pathname at `?` then `#`, keep the head; prepend `/` if missing.
3. Normalize base: trim; empty becomes `/`; ensure leading `/`; strip trailing `/` unless root.
4. If `isBuild`: `/index.html` with base `/` maps to `/`; `base + '/index.html'` with matching non-root base maps to `base + '/'`; else strip one terminal lowercase `.html` if present; else unchanged. If not `isBuild`: unchanged.
5. Return `new URL(clean, siteStr).href`. Never string-concat site plus base plus path.

Frozen table (site `https://example.com` unless noted; write every expected value as a literal):

| pathname | site | base | isBuild | expected |
|---|---|---|---|---|
| `/index.html` | default | `/` | true | `https://example.com/` |
| `/about.html` | default | `/` | true | `https://example.com/about` |
| `/services/cleaning.html` | default | `/` | true | `https://example.com/services/cleaning` |
| `/guides/index.html` | default | `/` | true | `https://example.com/guides/index` |
| `/docs/index.html` | default | `/docs` | true | `https://example.com/docs/` |
| `/docs/about.html` | default | `/docs/` | true | `https://example.com/docs/about` |
| `/docs/about.html` | `https://example.com/docs/` | `/docs` | true | `https://example.com/docs/about` |
| `/caf%C3%A9/menu.html` | default | `/` | true | `https://example.com/caf%C3%A9/menu` |
| `/About/Team.html` | default | `/` | true | `https://example.com/About/Team` |
| `/about.html?utm=x#top` | default | `/` | true | `https://example.com/about` |
| `/about` | default | `/` | true | `https://example.com/about` |
| `/docs/index.html` | default | `/` | true | `https://example.com/docs/index` |
| `/guide.html` | default | `/` | false | `https://example.com/guide.html` |
| `/guide.html` | default | `/` | true | `https://example.com/guide` |
| `/index.html` | default | `` (empty) | true | `https://example.com/` |

Plus one throw case: empty site throws `PAGE_URL_SITE_MISSING`.

## 5. Do-not, reasons and exceptions

- Do not touch emitters, docs, run.js, or any verifier: units U2-U4 and sibling canonical-gates own them, and stray edits cause pick conflicts. Exception: a revised brief from B.
- Do not compute expected strings with the helper or any shared normalizer: frozen literals are the whole point, no vanity tests. No exception.
- Do not change the signature or error code: D2/D7 are locked and emitters depend on them. Exception: return a mismatch with evidence instead of editing.
- Do not add a package.json script: D11 fixes direct `bun test`. Exception: a revised brief from B.

Restated: stay in your three paths because others own the rest (revised brief excepted); hand-write expectations with no exception; keep the locked interface and mismatch on conflict; no new script unless B revises.

## 6. Ordered steps

1. Test file first (AC2): write `kit/pattern-page-url.test.ts` with `bun:test`, importing `./pattern-page-url.ts`, one `test()` per table row as `expect(pageUrl(...)).toBe('<literal>')` plus the throw case. Run `bun test ./.claude/skills/dev-build-astro/kit/pattern-page-url.test.ts`: red, module missing.
2. Helper (AC1, AC3): write `kit/pattern-page-url.ts` per section 4 with a header comment naming consumer path `src/scripts/page-url.ts`. Rerun the test file: green.
3. Copy (AC4): `cp` the kit file to the fixture path, then `cmp` the pair: byte-equal.
4. `bun install` at the worktree root if needed, then section-7 commands (AC5).

Advisory size: 3 files, under 12 turns; past that with rows still failing, return a mismatch naming the failing rows, not more turns.

## 7. Commands

From the worktree root:

```
export AKROGON_BASE=67f9c6f64ecdaa0ff577e7197f82fee6f063df53
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when AC1-AC5 hold with pasted output for the `bun test` run, `cmp`, and section 7. No end-to-end artifact for this unit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

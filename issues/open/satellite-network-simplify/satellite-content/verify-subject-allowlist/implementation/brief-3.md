# Brief-3: verify uses the per-page allowlist (U3)

## 1. Goal

Implement plan D3+D4+D5: `verify-network.ts` checks each page against the same per-page allowlist prep writes, via the shared builder. Prerequisite: brief-1 (U1) landed — the builder exists at the lane HEAD this worktree was created from. Plan D3/D4/D5, AC1/AC2.

## 2. Numbered acceptance criteria

1. `loadSite` retains the sitemap pages it already parses for chrome roots as a slug-keyed map on `SiteCtx` (page `{ city?: string; geo_scope?: string }` per slug); unreadable sitemap yields an empty map, matching the existing chrome-roots null-tolerance. No new file reads.
2. `checkPage` computes one per-page allowlist via `buildPageProperNounAllowlist(site.allowlist, briefTitle, sitemapPage ?? {})` where `briefTitle` is the prep brief's `title` for that slug (fallback: page frontmatter `title`, then slug) and `sitemapPage` is the D4 map lookup by slug. The per-page list feeds both the paragraph `unknownProperNoun` scan and the review-checks `ctx.allowlist`. The site-level `site.allowlist` construction is unchanged.
3. The `repairBrief` missing-prep-brief fallbacks (page-unit branch and dilutor-choice branch) write `proper_noun_allowlist` via the same builder call with the title each branch already computes, instead of the bare site allowlist.
4. All pre-existing `verify-network.test.ts` tests pass with no fixture updates (existing hand-written briefs carry lowercase slug titles that yield no entities, so per-page lists equal site lists there).

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/verify-network.ts`: `loadSite` sitemap parse + chrome-roots block (extend the retained shape), `SiteCtx` interface, `checkPage` paragraph scan + review `ctx.allowlist`, `repairBrief` fallback branches.
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`: `buildPageProperNounAllowlist` from U1 (do not modify it).
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts`: `SitemapPage` interface (real sitemap entries carry `slug`, `city`, `geo_scope`) and the `sitemapPage ?? {}` lookup shape to mirror.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Open the grounding index only for a gap in this list.

## 4. Change list and needed interfaces

- Owns: `.claude/skills/write-satellite-content/scripts/verify-network.ts` only.
- Changes: (a) import `buildPageProperNounAllowlist`; (b) extend the inline sitemap-page type with `slug: string; city?: string; geo_scope?: string;` and store `pagesBySlug: Map<string, { city?: string; geo_scope?: string }>` on `SiteCtx` (empty map when the sitemap is unreadable); (c) in `checkPage`, resolve `briefTitle` from `briefsOf(site).get(slug)?.title` with the section-2 fallbacks and compute the per-page list once, using it in the paragraph scan and `ctx.allowlist`; (d) section-2 criterion-3 fallback swaps in `repairBrief`.
- Consumed output: U1's builder (present at this worktree's base commit).
- No shared test resource.

## 5. Do-not, reasons and exceptions

- Do not touch the builder, `prepare-briefs.ts`, or any test file: owned by U1/U2/U4-U5. Exception: a revised brief from B.
- Do not change finding codes, the repair envelope, the site-level allowlist construction, or any other check: the fix is the allowlist input only. Exception: a revised brief from B.
- Do not change scope or an interface on a conflict; return a mismatch with evidence to the plan author instead. Exception: a revised brief from B authorizing that change.
- Restated: allowlist input only in one file, everything else frozen; every exclusion lifts only on a revised brief from B.

## 6. Ordered steps

1. Make the `loadSite`/`SiteCtx`/`checkPage`/`repairBrief` changes per section 4 (criteria 1-3).
2. Run the targeted test file: green with no fixture updates; any failure is a regression to repair within this brief (criterion 4).
3. Commit only `verify-network.ts`.

Advisory size: 1 file, under 8 turns.

## 7. Commands

```bash
bun install
bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts
AKROGON_BASE=67f9c6f64ecdaa0ff577e7197f82fee6f063df53 sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

`bun test` paths need the `./` prefix; a bare path matches zero tests and reports green.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with pasted command output and the commit ID. No end-to-end artifact. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

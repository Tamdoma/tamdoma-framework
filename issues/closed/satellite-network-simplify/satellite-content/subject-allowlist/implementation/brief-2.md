# Brief-2: per-page allowlist merge in prep (U2)

## 1. Goal

Implement plan D5+D6: `prepare-briefs.ts` merges each page's subject entities over the site allowlist so a place-titled page assembles clean while siblings are unaffected. Prerequisite: brief-1 (U1) landed — the helper exists at the lane HEAD this worktree was created from. Plan D1-D6, AC1, AC2, AC6.

## 2. Numbered acceptance criteria

1. `SitemapPage` in `prepare-briefs.ts` accepts optional `city` and `geo_scope` string fields.
2. `briefJson` writes `proper_noun_allowlist` as the site allowlist merged with `extractPageSubjectEntities(fields.title, { city, geo_scope })` from that page's sitemap entry; update-cycle paths with no sitemap entry extract from `fields.title` with no geo.
3. Merge dedupes, trims, skips empties, keeps longest-first sort (same convention as the site allowlist).
4. Every brief still passes `page-brief.schema.json` validation; all pre-existing `prepare-briefs.test.ts` and `content-weaver-contract.test.ts` tests pass (existing fixture titles such as "Page 1" contain no multi-word capitalized run, so their briefs are byte-identical apart from nothing).

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts`: `SitemapPage` interface (~line 107), `briefJson` (~line 695; the `proper_noun_allowlist: inputs.allowlist` write and the existing `sitemapPage` lookup used for `contact_pair` — copy that lookup pattern).
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`: `extractPageSubjectEntities` from U1 (signature and behavior; do not modify it).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Open the grounding index only for a gap in this list.

## 4. Change list and needed interfaces

- Owns: `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` only.
- Changes: (a) import `extractPageSubjectEntities` from `./content-weaver-contract`; (b) extend `SitemapPage` with `city?: string; geo_scope?: string;`; (c) in `briefJson`, compute per-page entities from `fields.title` plus the looked-up sitemap entry's `city`/`geo_scope` (absent entry or fields yield no geo), merge over `inputs.allowlist` with Set-dedupe and longest-first sort.
- Consumed output: U1's helper (present at this worktree's base commit).
- No shared test resource.

## 5. Do-not, reasons and exceptions

- Do not change the helper, assembly code, or `page-brief.schema.json`: helper is U1's, assembly is frozen by D1, schema is frozen by design. Exception: a revised brief from B.
- Do not touch any test file or `SKILL.md`: owned by other units. Exception: a revised brief from B.
- Do not add site-wide entries or change the site allowlist construction in `siteInputs`: the fix is per-page only (AC2 sibling isolation). Exception: none.
- Do not change scope or an interface on a conflict; return a mismatch with evidence to the plan author instead. Exception: a revised brief from B authorizing that change.
- Restated: helper/assembly/schema frozen, tests/docs owned elsewhere, per-page merge only; every exclusion lifts only on a revised brief from B.

## 6. Ordered steps

1. Extend `SitemapPage` and wire the `briefJson` merge per section 4 (criteria 1-3).
2. Run the two targeted test files: both must pass with no fixture updates (criterion 4). Any failure is a regression to repair within this brief.
3. Sanity-check the merge by hand: craft a one-off node/bun eval calling the built brief path is out of scope — instead confirm via the existing D11 test's brief output shape that allowlists still validate (covered by the suite passing).
4. Commit only `prepare-briefs.ts`.

Advisory size: 1 file, under 6 turns.

## 7. Commands

```bash
bun install
bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts
bun test ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts
AKROGON_BASE=3a6ad12d27c887883cfc897e72d455c634289018 sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

`bun test` paths need the `./` prefix; a bare path matches zero tests and reports green.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with pasted command output and the commit ID of the one-file commit. No end-to-end artifact. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

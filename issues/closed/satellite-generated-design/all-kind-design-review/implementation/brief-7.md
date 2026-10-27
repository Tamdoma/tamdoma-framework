# U7 — planted lookalike moves to packages; recorder narrowed (plan D8)

## 1. Goal

`instantiatePlantedLookalike` byte-copies the src site's `05-design-system/site-design/` package to dest instead of copying profile/variant machinery. `record-homepage-chain.ts` drops its s2/s3/r4/s5 recording writers (committed `homepage-chain/review/` fixtures replace them). Plan decision D8.

## 2. Numbered acceptance criteria

1. `.claude/workflow/scripts/lib/homepage-lookalike.ts`: `instantiatePlantedLookalike` copies `src/05-design-system/site-design/` → `dest/05-design-system/site-design/` byte-for-byte (recursive file copy), then rewrites the copied `manifest.json` to `{direction: <kept>, revision: <caller arg or 1>, repairs_used: 0, acceptance: null}` preserving other manifest keys' shape per the package manifest schema — check `site-design.ts` `parseSiteDesignManifest` for required keys. Precondition guard before copying: `sitemapKinds(dest) ⊆ keys(src manifest.templates)` — a violation throws an honest error naming the missing kinds, never writes a package `check-site-design` would refuse.
2. `ensurePlantedPhotoSlots` and its export/call sites delete — package templates carry no photo bindings.
3. `displayLineOverruns` export stays (unowned `check-homepage-line-bindings.ts` imports it).
4. `.claude/workflow/scripts/record-homepage-chain.ts`: `plantSite2` uses the new package copy; `writeRecordingSet` emits only `s1-display-copy` + `spend.json` (s2/s3/r4/s5 writers delete); `assertAcceptance` reads `site-design/`; `assertDesignRequest` expects `source:'network-variety'`; `snapshotRound1`/`Round1Snapshot`/`writeDispatchDirs` callers pruned to what remains.
5. `.claude/workflow/scripts/test/lib-homepage-lookalike.test.ts` + `.claude/workflow/scripts/test/record-homepage-chain.test.ts`: delete describes for deleted exports/functions; update remaining cases to the package mechanism (a planted dest's package bytes equal src's except manifest fields). Test edits are allowed for the renamed/removed functions ONLY; a red assertion that names unchanged behavior returns a mismatch.
6. `bun test ./.claude/workflow/scripts/test/lib-homepage-lookalike.test.ts` green; `bun test ./.claude/workflow/scripts/test/record-homepage-chain.test.ts` green (the recorder's live-run describes may be gated/skipped — match the file's existing gating).

## 3. Read-first list

- `.claude/workflow/scripts/lib/homepage-lookalike.ts` + `.claude/workflow/scripts/test/lib-homepage-lookalike.test.ts`
- `.claude/workflow/scripts/record-homepage-chain.ts` + `.claude/workflow/scripts/test/record-homepage-chain.test.ts`
- `.claude/skills/_shared/libraries/site-design.ts` (`SITE_PACKAGE_DIR`, `parseSiteDesignManifest`, `sitePackageHashSync` — for manifest shape; already landed)
- `.claude/skills/_shared/libraries/satellite-review-records.ts` (`sitemapKinds` — may live in `sitemap.ts`; grep `export const sitemapKinds`)
- `ponytail.md`

## 4. Change list and needed interfaces

- Owns: `lib/homepage-lookalike.ts`, `record-homepage-chain.ts`, `test/lib-homepage-lookalike.test.ts`, `test/record-homepage-chain.test.ts`.
- Consumes: `site-design.ts` package layout; `sitemapKinds`.
- Produces: the same `instantiatePlantedLookalike(srcRoot, destRoot)` signature if U9's chain fixture uses it — keep signature; drop photo-slot params.
- Lands first: W1–W2 landed. Parallel with U8/U9 (disjoint paths; U9's fixtures consume this at runtime but not at import level).

## 5. Do-not, reasons and exceptions

- Do not touch `run-fixture-network.ts`, `homepage-chain/review/` fixtures, `chain-negative.ts`, `rendered-pairs-test.ts`, `check-homepage-line-bindings.ts`, or any spine test.
- Do not keep a fallback copy path for non-packaged src sites — the precondition guard throws.
- Test edits: only removes/adjusts asserts on changed functions; anything else is a mismatch.
- Restated: a mismatch returns to A with evidence; the exception is a revised brief.

## 6. Ordered steps

1. Read `homepage-lookalike.ts` fully; rewrite `instantiatePlantedLookalike` per criterion 1 (fs.cpSync recursive for the package dir; manifest rewrite via parse/write).
2. Delete `ensurePlantedPhotoSlots` + call sites.
3. Read `record-homepage-chain.ts`; narrow per criterion 4.
4. Update the two test files minimally; run them.
5. Commit all four files in one commit. The test files are `src/test-files.ts`-matched — commit message needs `Test-Change:` trailers per changed test file naming what was added/removed and that no unrelated expectation changed.

Advisory size: 4 files, under 28 turns.

## 7. Commands

- `bun test ./.claude/workflow/scripts/test/lib-homepage-lookalike.test.ts`
- `bun test ./.claude/workflow/scripts/test/record-homepage-chain.test.ts`

## 8. Done-when, evidence and report

Package-copy lookalike + narrowed recorder landed; both test files green; commit on the worker worktree with `Test-Change:` trailers.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

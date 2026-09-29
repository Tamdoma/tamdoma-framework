# Implementation report: subject-allowlist

Delegated mode, 3 waves (U1+U4, U2, U3). All worker worktrees removed.

- Base: `3a6ad12d27c887883cfc897e72d455c634289018`
- Head: `e03b5ac4e` (U3 cherry-picked; lane clean, no further edits, no empty commit)

## Changed files and reasons

- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` (+14): new exported pure `extractPageSubjectEntities(title, { city, geo_scope })` (U1, `fa66286`). Reuses assembly's proper-noun pattern verbatim, Set-dedupes, sorts longest-first. Plan D4/D6.
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` (+5/-1): `SitemapPage` gains optional `city`/`geo_scope`; `briefJson` merges per-page subject entities over the site allowlist (U2, `259427c`). Single write site. Plan D5/D6.
- `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` (+20/-2): 3 unit cases for the helper (U1) plus B's enabling repair of the stale catalog count 23→25 (commit `08ae60c`, see below).
- `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` (+37/-1): `PageSpec`/`writeSite` `city`/`geo_scope` passthrough and the AC1-AC4 real-prep test with a `rita-ranch` service_city page, sibling page, assembly oracle, and foreign-noun control (U3, `e03b5ac`).
- `.claude/skills/write-satellite-content/SKILL.md` (1 line): allowlist sentence names page-subject entities (U4, `a865e92`). Plan D9.
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-about.md` (1 line): same build-source parenthetical fixed (U4 rerun after mismatch; authorized by brief-4 revision note).

Untouched per AC6 (verified via `git diff --name-only`): `assemble-page.ts`, `verify-network.ts`, `page-brief.schema.json`, all live-replay code. No paid API; all proof runs offline.

## Commands run with results

Worker changed tests (each with `AKROGON_BASE=3a6ad12d…` + `hooks:parity` + `contracts:verify`, all exit 0):

- U1 red: new cases fail without helper (`TypeError: extractPageSubjectEntities is not a function` on an evidence copy; the real file was blocked by the pre-existing catalog failure below). Green after: 49 ok.
- U2: `prepare-briefs.test.ts` 25 pass; `content-weaver-contract.test.ts` TAP ok.
- U3 fail-first: U2 line reverted → new test fails `Expected to contain: "Rita Ranch" / Received: [ "Client Co", "Tucson" ]` (25 pass, 1 fail); restored → 26 pass, 0 fail.

B full verification on the lane (head `e03b5ac`):

- `bun test ./.claude/skills/write-satellite-content/test/` → 187 pass, 4 fail. The 4 failures (phase-close ×3, readable-outbound-links e2e ×1) reproduce identically on a detached base worktree (phase-close 1 pass/3 fail, e2e 9 pass/1 fail at base) — pre-existing, unrelated, left red.
- `bun test ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` → exit 0, 49 ok lines, no failures (custom assertTest runner; bun counts 0 formal tests).
- `bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` → 26 pass, 0 fail.
- `bun run hooks:typecheck` → exit 0.
- `bun run test:satellite-fixture-network` → exit 0 (CONTRACT_TEST/BOUNDARY_TEST/NEGATIVE_SUITE/POOLS_TEST/RENDERED_PAIRS all PASS).
- `bun run contracts:verify` → `contracts: ok` (pre-existing backlink-portfolio warnings only).
- `bun run skills:scan` → 85 compliant, 0 failures; write-satellite-content COMPLIANT.
- `bun run test:content-prep-live-plan` → 1 pass, 0 fail.
- `bun run framework:verify` → blocked at `lint` (11 errors, all in `.claude/hooks/infrastructure/*`, zero hits in touched files). Base reproduction in a detached worktree: identical 11 errors over 890 files. Pre-existing; the rest of the chain could not run under it, so the affected gates were run directly above.

Artifact paths: worker briefs in `implementation/brief-1..4.md`; full verify log at `/tmp/subject-allowlist-framework-verify.log`; lane log excerpt `/tmp/u1-lane.log`.

## Enabling repair (B, on lane)

`content-weaver-contract.test.ts` "skill scaffold exposes 23 catalogued subroutines" was red at base (SKILL.md carries 25 rows; stale since `fe093a0e4`) and aborted the whole file, blocking all verification of the touched file. One-line-count repair 23→25 (name + assert, commit `08ae60c`), test-only, zero behavior change. U4's sentence edit adds no catalog rows, so 25 stays valid.

## B judgment: comparison/provider_review/topn_list glosses

U4's grep found three more `proper_noun_allowlist[]` content lines in other page-kind docs. Left untouched: they were already non-exhaustive before this leaf (they omit `supplied_facts.author_name`, a long-standing site-wide source), so they are glosses, not build-source claims, and the leaf does not falsify them. Only the two "(built from …)" sentences were corrected.

## Known limitations

- Plan's open limitation stands: `verify-network.ts` repair-brief fallback (no prep brief on disk) still synthesizes a site-wide allowlist without subject entities; the normal repair path copies the prep brief. Out of scope per design ownership.
- U3 note: for "Rita Ranch", title-run extraction and `city` passthrough converge on the same entry; the `city`/`geo_scope` passthrough still matters for subjects the title does not name.
- U1 note: single-word title tokens are excluded by design (assembly never flags them); geo values enter verbatim.

## Unverified criteria

- AC5 in the strict whole-suite sense: `framework:verify` cannot pass while base-red lint errors block its chain, and 4 skill-suite failures are red at base. Both proven pre-existing on detached base worktrees with identical counts; every gate this diff affects is green (listed above).
- All other criteria (AC1-AC4, AC6) verified.

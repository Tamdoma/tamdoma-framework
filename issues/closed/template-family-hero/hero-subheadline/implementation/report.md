# Implementation report: hero-subheadline

Delegated mode, two sequential workers (brief-1: extractor plus negative fixtures; brief-2: pass-three split plus verify wiring). No `## Implementation notes` were appended to the plan: every implementation-only constraint needed was already locked in D1-D8.

## Changed files and reasons

- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` — `case 'hero'` now splits the lead body on blank lines into `subheadline` (first paragraph), `body` (rest joined with `\n\n`), and overwrites `entry.blocks` with one `body-prose` block per remaining paragraph plus preserved H3 blocks (D1, D2). Prop merge order untouched (D3).
- `test/extract-template-family-fixtures/fail-shape-mismatch/compositions/service.json` — hero gains `"props": { "eyebrow": "Acme Home Services" }` so the run reaches the FAQ mismatch (D4).
- `test/extract-template-family-fixtures/fail-hero-no-subheadline/` (new: `fixture.json`, `compositions/service.json`, `writer/service-pages/plumbing.md`) — empty hero with H1 and eyebrow prop halts on `subheadline` (D6).
- `test/extract-template-family-fixtures/pass-three-families/compositions/{service,location,industry}.json` — hero eyebrow props (D4).
- `test/extract-template-family-fixtures/pass-three-families/writer/service-pages/plumbing.md` — hero extended to two paragraphs (D5).
- `test/extract-template-family-fixtures/pass-three-families/expected/src/data/{services/plumbing.json,services/electrical.json,locations/harrison.json,industries/restaurants.json}` — hero entries rewritten to the split shape; every other top-level key byte-identical (D5).
- `package.json` — `framework:verify:core` gains `bun run test:extract-template-family` after `test:section-traceability` (D7).

No doc updates: the plan names none, and a grep for `subheadline` across `dev-build-astro` subroutines and `kit/contracts.md` shows only statements consistent with the new behavior (hero requires eyebrow/heading/subheadline).

## Commands run with pasted results

Worker 1 red baseline (`bun run test:extract-template-family`, pre-edit):

```text
[PASS] fail-field-empty
[FAIL] fail-shape-mismatch/services expected output to include SECTION_SHAPE_MISMATCH
HALT: SECTION_FIELD_EMPTY: plumbing/hero:hero:eyebrow
```

Worker 1 partial green (post-edit): `[PASS] fail-field-empty`, `[PASS] fail-hero-no-subheadline`, `[PASS] fail-shape-mismatch`, then `pass-three-families/services` fails on `electrical/hero:hero:eyebrow` (brief-2 scope). No `hero:` code in the mismatch output; `fail-field-empty` still names `hero:heading`.

Worker 2 red baseline: same three `[PASS]` lines then `[FAIL] pass-three-families/services ... HALT: SECTION_FIELD_EMPTY: electrical/hero:hero:eyebrow`.

B final (post-commit-tree state, before commit):

```text
$ bun run test:extract-template-family
[PASS] fail-field-empty
[PASS] fail-hero-no-subheadline
[PASS] fail-shape-mismatch
[PASS] pass-three-families
[PASS] extract-template-family fixtures verified

$ bun run hooks:typecheck
(clean, exit 0)

$ AKROGON_BASE=e1239972329b38c00aa8e99f4e6366e7cafcad5c : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
17 pass, 0 fail; contracts: ok (pre-existing test-audit-backlink-portfolio malformed-outputs warnings only)
```

Full chain: the first unmodified `bun run framework:verify` failed at `lint` with `biome: command not found` (no `node_modules` in the worktree). After `bun install` (lockfile unchanged), `bun run lint` reports 8 errors / 782 warnings / 1522 infos, all in `.claude/hooks/infrastructure/*` files this leaf does not touch. Stash comparison proved the baseline identical:

```text
HEAD lint: Found 8 errors. Found 782 warnings. Found 1522 infos.
BASE lint: Found 8 errors. Found 782 warnings. Found 1522 infos.
extract-template-family.ts lint: 9 warnings at HEAD, 9 warnings at BASE.
```

Zero lint findings name any touched file. The full `framework:verify:core` chain with only the `lint` segment skipped then ran to the final segment with zero `[FAIL]`/`error: script` markers; the newly wired segment ran in position:

```text
[PASS] section traceability fixtures verified
$ bun .claude/skills/dev-build-astro/scripts/verify-extract-template-family-fixtures.ts
[PASS] fail-field-empty
[PASS] fail-hero-no-subheadline
[PASS] fail-shape-mismatch
[PASS] pass-three-families
[PASS] extract-template-family fixtures verified
$ bun integrations/verify.ts
integrations: ok
...
[PASS] variant-plan fixtures verified (5 pass, 11 fail)
```

Full log: `/tmp/hero-verify-nolint.log` (log lines 3795-3800 hold the extractor segment).

Artifact paths: briefs at `implementation/brief-1.md` and `implementation/brief-2.md` under this leaf folder. Worker evidence dirs (`brief-1-evidence/`, `brief-2-evidence/`) were reviewed and deleted before commit per iteration-artifact hygiene; their pasted results above are the record.

## Base and committed head

- Base (`AKROGON_BASE`): `e1239972329b38c00aa8e99f4e6366e7cafcad5c`
- Committed head: `dc2e8bde4cb649dfd450140e48e453e8043f4124` on branch `hero-subheadline` (14 files, worktree clean, no `issues/` paths on the branch)

## Known limitations

- A composition `subheadline` prop still masks a missing writer paragraph (uniform prop merge per D3; the held boundary stays excluded for the operator to reopen).
- Trailing hero CTA lines stay unprojected; hero `ctaText`/`ctaHref` remain prop-only (D8).
- `bun run framework:verify` unmodified cannot exit 0 in this checkout because `lint` is red at baseline (8 pre-existing errors in untouched hook files); this leaf adds zero lint findings and every other segment passes.

## Unverified criteria

None. All eight acceptance criteria are verified except the lint segment of Done 8, which is verified as no-new-findings against a red baseline per the recorded stash comparison.

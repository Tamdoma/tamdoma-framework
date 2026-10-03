# Brief U9: docs and scripts

## 1. Goal

Index every new pattern in both kit docs, write the runtime guide, and register the two test scripts. Plan decision D11; AC1/AC8 doc-and-script parts. Prerequisites: U1-U7 landed (read the landed files; they are on the lane).

## 2. Numbered acceptance criteria

- U9.1: `kit/README.md` and `kit/quickref.md` each list every new item under `kit/emdash/` (12 patterns, 6 pure modules, package block, block map, labels) plus the three scripts, with one usage line each, following the existing per-file entry style.
- U9.2: `libraries/emdash-runtime-guide.md` (new) states when each pattern is used and cites the seed/query check codes by name only, without restating detection logic.
- U9.3: Root `package.json` gains `test:emdash-kit` (`bun test ./.claude/skills/dev-build-astro/test/emdash-kit/`) and `test:e2e:emdash-kit` (`playwright test .claude/skills/dev-build-astro/test/emdash-kit/e2e.spec.ts --trace=on --output=.claude/skills/dev-build-astro/test/emdash-kit/.e2e-evidence`). Both commands resolve (the unit suite runs; the e2e command at least starts — full green belongs to U8/A).
- U9.4: `bun run skills:scan`, `bun run hooks:typecheck`, and `bun run contracts:verify` pass.

## 3. Read-first list

- `plan.md` D11, AC1, AC8 (leaf folder, read-only reference)
- Landed: `kit/emdash/**`, `scripts/{generate-emdash-block-map,verify-emdash-seed,verify-emdash-queries}.ts`, `kit/README.md` entry style, `kit/quickref.md` entry style
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Verified: `quickref.md` bindings frontmatter lists a subset of libraries (12 of 16); no rule requires full enumeration, so do not touch the frontmatter.

## 4. Change list and needed interfaces

This unit owns: `kit/README.md`, `kit/quickref.md`, `libraries/emdash-runtime-guide.md`, root `package.json` (two script lines only). Prerequisites landed: U1-U7.

Check codes to cite (verify against the landed checkers; report any drift as a mismatch): seed `SEED_OPTION_NOT_STRING`, `SETUP_SEED_HAS_CONTENT`, `BLOCK_RENDERER_MISSING`, `SEO_NOT_ENABLED`, `SITE_COLLECTION_ROUTABLE`; queries `CACHE_SET_OUTSIDE_ROUTE`, `SHARED_LOADER_WITHOUT_HINT`, `SITE_SETTINGS_BATCH_READ`, `LOCALS_DB_READ`, `UNBOUNDED_LISTING`, `ID_ARRAY_FILTER`, `FETCH_IN_LOOP`.

## 5. Do-not, reasons and exceptions

- Do not restate checker logic in the guide: the codes live once in the checkers (standing rule 11). Exception: none; cite by name.
- Do not touch `quickref.md` bindings frontmatter: unrelated surface. Exception: none.
- Do not add or change any other `package.json` line: two scripts only. Exception: none.
- Do not edit patterns, checkers, or tests. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: cite codes, do not re-explain them; frontmatter untouched; two script lines; docs only; mismatches come back to A.

## 6. Ordered steps

1. Enumerate landed `kit/emdash/**` plus scripts; write both index updates (U9.1). (~4 files, under 16 turns.)
2. Write the runtime guide from the landed files (U9.2).
3. Register both scripts, run the unit suite and prove the e2e command starts (U9.3), run the three checks (U9.4), then section 7.

## 7. Commands

Run `bun install` at the worktree root first. Resolved changed-test command:

```sh
export AKROGON_BASE=384c2599f50283875587ec62d9128e34dddadc17
bun run hooks:parity && bun run contracts:verify
```

Targeted proof: `bun run skills:scan`, `bun run hooks:typecheck`, `bun test ./.claude/skills/dev-build-astro/test/emdash-kit/`. Do not run the full suite.

## 8. Done-when, evidence and report

Done when U9.1-U9.4 hold with pasted results.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

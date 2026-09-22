# Review-B: frontmatter-kind-enum

Blind review (no peer contact). Debate was off; no positions/rebuttals expected.

- Base: `205484726769ddfaa2b5fe2aff711e9ec52e502b`
- Reviewed head: `e75bc9a6147f0e7624f1b2f78bb826083c2672b3` (clean tree, 2 files, +24/−1)

## Checks performed

- D1–D6: schema hunk appends exactly `question_detail`, `topic_cluster`, `geo_cluster` after `topic_hub`, no other key touched. Test uses existing `readJson` + `assert.deepEqual(..., [...CANONICAL_PAGE_KINDS])` + existing `Ajv2020` pattern; fixture carries all 9 required fields with valid slug and 45-char meta description. No other files in the diff; all design exclusions hold.
- AC1: verified directly — `bun -e` comparing schema enum to `CANONICAL_PAGE_KINDS` prints `deepEqual: true`.
- AC2: test reads the schema from disk and asserts deep equality; report pastes red/green plus both-sided mutation failures with restore. No mocks of the unit under test.
- AC3/AC4: reran `bun test ./.claude/skills/write-satellite-content/test/` at the reviewed head — `ok - frontmatter schema kind enum matches canonical page kinds and validates question_detail`, 0 fail.
- Blocking checks: report evidence complete (parity 17/0, contracts ok, selftest 1540/0); no code changed since, so no rerun.
- Docs: no `AREA.md` in the diff. Changed behavior (post-weave now accepts local_qa kinds) is described by `post-weave.md` step 2, which references the schema file rather than an inline list — still accurate. Grep confirms no doc inlines the old 11-kind list. One line: no documented behavior changed.
- Report: files, commands with pasted results, base/head, limitations, unverified criteria all present; no material gap.

## Findings

- N1 (Nit): the trailing `assert.equal(hasOwnProperty(frontmatter, "placed_links"), false)` asserts on the literal fixture object just constructed, so it cannot fail; the real `placed_links` protection is the schema's `additionalProperties: false` + `not.required`, already exercised by the Ajv validation above it. Harmless one-liner documenting intent; safe to keep or drop.

## Verdict

`nits` — all acceptance criteria met, exclusions hold, one trivial test-quality note.

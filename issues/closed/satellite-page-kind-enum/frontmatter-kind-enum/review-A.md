# Review A: frontmatter-kind-enum

Base: `205484726769ddfaa2b5fe2aff711e9ec52e502b`
Reviewed head: `e75bc9a6147f0e7624f1b2f78bb826083c2672b3` (branch `frontmatter-kind-enum`, worktree clean, 2 files +24/−1)

## Verification evidence

- `bun test ./.claude/skills/write-satellite-content/test/` → 35 `ok -` lines including `ok - frontmatter schema kind enum matches canonical page kinds and validates question_detail`, 0 fail. (AC4)
- Mutation re-verified by reviewer: removed `geo_cluster` from schema `kind.enum` → suite fails with `ERR_ASSERTION`, 1 fail; restored via `git checkout` → green. (AC2 second clause, schema side)
- `git status --short` clean; diff touches only the two owned files. Exclusions (D6) hold: no change to `content-weaver-contract.ts`, `arch-differentiate-satellite-anatomy`, `post-weave.md`, `kit/quickref.md`, or other schema properties.

## Criteria check

- AC1: schema `properties.kind.enum` is the 14 values of `CANONICAL_PAGE_KINDS` in order — verified by reading both files and by the passing deepEqual.
- AC2: test reads schema via existing `readJson` helper and `assert.deepEqual(schema.properties.kind.enum, [...CANONICAL_PAGE_KINDS])`; mutation demonstrated failing.
- AC3: test compiles the schema with the file's existing `Ajv2020` pattern and validates a full `question_detail` front-matter object covering all 9 required fields; `slug` matches the pattern, `meta_description` within 180 chars, no `placed_links`.
- AC4: suite passes.

## Docs check

Changed behavior is the frontmatter `kind` enum. `post-weave.md:61` references the schema by path (still accurate). `quickref.md:51` already claims "all 14 canonical page kinds" (now true at the schema layer). No doc enumerates the old 11-kind list; no documented behavior contradicts the diff. No `AREA.md` files in the diff.

## Findings

None.

## Verdict

ready

## Merge pass (slot A)

- Rebase target: `origin/main` = `205484726769ddfaa2b5fe2aff711e9ec52e502b` — unchanged since base; rebase no-op, head stays `e75bc9a6147f0e7624f1b2f78bb826083c2672b3`.
- `bun run hooks:parity` → 17 pass / 0 fail.
- `bun run contracts:verify` → `contracts: ok` (pre-existing `test-audit-backlink-portfolio` malformed `outputs_written` warnings, unrelated to this diff).
- `test_changed` (`AKROGON_BASE` set, parity + contracts) → green.
- `bun run hooks:selftest` → 1540 pass / 0 fail across 101 files.

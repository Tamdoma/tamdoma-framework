# Brief 9: sitemap generator question/cluster invariant (root-cause repair)

## 1. Goal

Fix the latent `generate-sitemap.ts` defect that the 0.6.0 seed re-roll
exposed: `question_detail` records and `topic_cluster` names are drawn
independently, so a drawn question's `group` can name a topic with no drawn
cluster and `resolveQuestionParentUrl` throws `QUESTION_GROUP_CLUSTER_MISSING`.
This unblocks `test:satellite-fixture-network` (red on the lane) and protects
the brief-8 e2e. No prerequisite: the defect reproduces on the lane head.

## 2. Numbered acceptance criteria

- AC1: `buildPages` (local_qa) guarantees every drawn question's group has a
  drawn `topic_cluster` parent: keep the existing draw order and RNG
  consumption byte-identical, then deterministically swap any uncovered-group
  question for an undrawn question from a covered group (pool order, no RNG).
  When no covered-group question remains undrawn, keep the existing halt.
- AC2: aligned draws (every group covered) produce byte-identical output to
  before the fix — no snapshot churn. Evidence: the anatomy's existing tests
  pass unmodified.
- AC3: regression test reproducing the lane failure (local_qa site whose draw
  previously threw `QUESTION_GROUP_CLUSTER_MISSING`) now builds with every
  question parented to a drawn cluster.
- AC4: `bun run test:satellite-fixture-network` progresses past `network-plan`
  for all sites (later stages may still be red until briefs 5–6 land; report
  the exact stage reached).

## 3. Read-first list

- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts`
  (`buildPages`, `drawWithoutReplacement`, `resolveQuestionParentUrl`)
- `.claude/skills/arch-differentiate-satellite-anatomy/test/acceptance.test.ts`
  (pattern to copy for generator tests)
- This skill folder's `ponytail.md` at
  `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the index only for a gap in this list.

## 4. Change list and needed interfaces

Owned paths (all under `.claude/skills/arch-differentiate-satellite-anatomy/`):

- `scripts/generate-sitemap.ts` (AC1 only; no other behavior change).
- `test/` regression coverage (AC3; extend an existing test file, no new
  fixture dirs unless required).

Key facts: `questionRecords`/`topicNames` come from `drawWithoutReplacement`
over `qa_questions`/`qa_topics` pools; a cluster page carries
`topic_slug: slugify(name)`; a question needs a cluster with
`topic_slug === slugify(record.group)`; per-kind loops run in
`mix.page_kinds` order with `question_detail` resolved against already-built
pages, so perform the swap inside the `question_detail` iteration using the
drawn `topicNames` for that site (clusters may draw after questions in kind
order — read the order; if clusters draw later, precompute the drawn cluster
set before the question loop without consuming RNG).

Chunks that must land first: none. Consumed by: brief-8 (e2e).

## 5. Do-not, reasons and exceptions

- Do not reorder draws or consume RNG differently: aligned output must stay
  byte-identical (AC2). Exception: a revised brief from B.
- Do not weaken the halt when no covered question exists: still a real pool
  gap. Exception: none.
- Do not touch any other skill or the fixture-network config: this repair is
  the generator only. Exception: a revised brief from B.
- Return a mismatch with evidence to the plan author instead of changing scope
  or an interface; the exception is a revised brief from B authorizing that
  change.
- Restated: draw order frozen, halt kept for true gaps, generator only —
  mismatch, not improvisation, when reality disagrees.

## 6. Ordered steps

1. Reproduce (AC3 first, red): a test invoking the generator with the failing
   shape (question group outside the drawn cluster set) asserting
   `QUESTION_GROUP_CLUSTER_MISSING` today.
2. `generate-sitemap.ts` swap logic (AC1): green the regression, keep AC2 by
   construction (no RNG change on aligned draws).
3. Run the anatomy's full test dir unmodified (AC2) + section 7 command.
4. Run `test:satellite-fixture-network`, record the stage reached (AC4).

Advisory size: about 2 files, under 15 turns.

## 7. Commands

Run `bun install` once in the worktree first. Then only:

```bash
AKROGON_BASE=c52e78ff52af8cadbfbdb4ccf6bb232e6bf4a27f bun run hooks:parity && AKROGON_BASE=c52e78ff52af8cadbfbdb4ccf6bb232e6bf4a27f bun run contracts:verify
```

plus targeted `bun test ./…` paths for the anatomy tests and the AC4 suite
run. Never the full suite.

## 8. Done-when, evidence and report

Done when AC1–AC4 hold with pasted command results. Limitations and unverified
criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

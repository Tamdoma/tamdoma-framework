# Design: batch-size-fit

## Binding decisions, verbatim

Source: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-context-size/forks/overflow.md`

### Answer
Operator 2026-10-04: "12a | 13a | 14a | 15a |"
- Q12 12a: one pure build function returns text or a typed error. Fit means the real pager returns at most 10 pages. Checked at handoff validation before dispatch (same home as routeless 5a) and again by every page line. Failure: exit 1, one stderr line with reason word (`context-over-limit`, `line-over-page`, `handoff-over-limit`, `unit-over-limit`), skill, route or batch, size, pages_needed, max_pages=10, no stdout. Slot released by the existing PostToolUseFailure path (`posttool-failure-skill.ts` → `skill-completion.ts`), proven by a hook test and one live run. Orchestrator reports and does not retry.
- Q13 13a: create, prep subroutines get a deterministic size-check helper (same builder) and regroup same-type units before writing the assignments file; `emitHandoffs` refuses any oversize batch before publishing (backstop). Repair, `batch-lane.ts` chunks by size as well as count, largest fitting prefix in stable order. No second runtime target. A single unit or shared handoff over the limit fails with its own reason and goes to the operator.
- Q14 14a: no handoff rule, it spans pages. A line over 28,000 fails (`line-over-page`), never hard-cut. Commit test: no injected source file has a line over a page.
- Q15 15a: delete the marker rule at `skill-shape-contract.md:79`, replace with the 10-page, ordered, loud-abort contract, and fix the "single `!` line" wording.
- Carried: limit and page size live in one place. Fog kept: design-variant-batch brief sizes (covered by unit-over-limit).

Source: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-context-size/forks/delivery.md`

### Answer
Operator 2026-10-04: "1a | 2a | 4a |" with 3a taken earlier ("Two hundred and eighty thousand is fine.").
- Q1 1a: paged injection. Fixed `!` page lines per skill, each printing page N of the same deterministic output, cut at the last line break under the page size. Rejected 1b (bundle file plus read-coverage hook gate) and 1c (ship `bashOutputMaxChars`).
- Q2 2a: L1 superseded for page lines only. Every page line is the same strict injector call on bare `$ARGUMENTS` plus a page number. No `|| true`, no guard, no other shell line. "Exactly one inject line" (`inject-context.ts:257`) becomes "exactly the page lines".
- Q3 3a: 10 lines of 28,000 characters (JavaScript string length), 280,000 max. Unused pages print one short fixed line. Over 280,000 fails loudly at start with skill, route, size and limit. A commit-time test runs every route and fails over the limit or near it. Batch prep splits a batch before dispatch instead of failing at start.
- Q4 4a: each page rebuilds from live files. No snapshot file. The live check (fork 3) compares the delivered prompt to one fresh build.
- Held disagreement: B preferred 1b and asked for a snapshot (4b). Carried into the leaf design.
- Operator 2026-10-04 (mid-turn): "You also need to make sure that everything loads in order if it gets split into pages. Did you think about that?"
- (A) Order contract for the leaf: (1) the builder keeps today's one fixed sequence (handoff, principles, kit, contracts, libraries, docs, unit briefs, subroutines); (2) page N starts at the character after page N-1 ends, so pages joined 1..10 equal the full output with no gap, overlap or reorder; (3) page lines sit in SKILL.md in ascending order 1..10, and Claude Code places each `!` output at its line's position (C p9: 8 pages arrived in file order, body after them intact). Checks: a commit test that pages 1..10 joined equal one full build for every route and batch case; the live check (fork 3) compares the delivered prompt with one fresh build, which catches reorder, gaps and duplicates. Whether Claude Code runs the 10 commands one after another or in parallel is not known and does not change placement.

Superseded in part (2026-10-04, forks/checks-acceptance.md): 31a replaces 4a's live comparison with page fingerprint lines, 33a makes "near the limit" (needs the tenth page) a warning, not a failure.

### Excluded here

- The pager, the three build refusals and the static check over fixture batch cases: owned by paged-injection.
- The live heavy-batch-slot run: owned by context-acceptance.
- Delivery 1a, 2a, 4a are context only here. 3a's batch rule ("Batch prep splits a batch before dispatch") is this leaf's.

## Standing design

Installed path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`

- Cheapest sufficient test: unit tests on the helper and on `batch-lane.ts` chunking with realistic brief sizes, plus one test per prep subroutine's assignment script using a real-sized pool that must fit and a too-large pool that must regroup (standing rule for group-size-dependent checks).
- One test states in its name or message that batch briefs are runtime data: the static gate covers fixtures, this leaf covers the rest (checks round).
- No second runtime target: the helper calls the same builder, it does not estimate.

## Leaf architecture

Owned surfaces:
- A size helper script next to `inject-context.ts` (or an exported function from it) callable by prep subroutines and by `batch-lane.ts`.
- `.claude/skills/_shared/scripts/batch-lane.ts`: `emitHandoffs` backstop and repair chunking.
- Every create or prep subroutine that writes a batch assignments file (for example dev-build-astro `prep/compute-batch-assignments` and `prep/compute-content-batch-assignments`). The implementer lists them by searching for assignment writers.

Exclusions: no change to unit brief content, no second size target below 280,000.

Line references were inspected at framework `89714d0ae`. origin/main was 26 commits ahead at handoff and none of those commits change the cited logic. If a line moved, find the same code by name.

Chart: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-context-size/CHART.md`. Peer leaf review: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-context-size/slots/leaf-review-B.md`, `leaf-review-C.md`. Tags (A), (B), (C) mark lines changed by that review.

## Spine

Spine command: `bun run hooks:selftest` (destination blocking check `selftest`). (B)

| Stage | Owner leaf | Runs as |
|---|---|---|
| build and page: real builder, real pager, fingerprint lines | paged-injection | real |
| host delivery: Claude Code expands the ten page lines into the child prompt | outside (Claude Code) | replay of child transcripts (or Skill failure records when no fork starts) recorded from real runs by context-acceptance, each with capture command, Claude Code version and date. Until they land, delivery-live-check runs this stage on hand-written inputs built from the documented shapes |
| live check: transcript reader and classifier in `completeDispatch` | delivery-live-check | real, on hand-written inputs, then on the replayed recordings |
| recording: the scripted run/check pair records the host-delivery fixtures and adds them to the spine | context-acceptance | real runs at record time, replay in the spine |
| batch fit and slot render: size helper, regroup, `--render` paging | batch-size-fit | real |

Rule owner: paged-injection owns the page size, page count and fingerprint line format. delivery-live-check and batch-size-fit import them. delivery-live-check owns the classification rule. context-acceptance owns the recordings.
Each stage-owning leaf adds its stage to the spine test under `.claude/hooks/tests/` and deletes any stand-in its stage replaces. Recordings are re-recorded, never hand-patched, when the fingerprint format, page constants or host version under test change. Hand-written negative and edge inputs stay allowed. No merge needs a live model run.

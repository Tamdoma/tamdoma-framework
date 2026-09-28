# Brief U5: appended-page-records end-to-end test

## 1. Goal

Land plan D12: one real-chain e2e proving authored slug, subject, group-match parent, `/` parent, no-minimum single, unplaceable halt, peer-collision rejection, and replay identity (C7).

## 2. Numbered acceptance criteria

1. New file `.claude/skills/arch-plan-satellite-network/test/appended-page-records-e2e.test.ts` runs green: real `cycleIdeas`-equivalent conversion, ledger schema validation, `runPlan`, and spawned `prepare-briefs.ts` on the `page-records` fixture network plus one update cycle.
2. The test proves: differing slug survives to sitemap plus brief; subject reaches sitemap plus brief; article lands under the equal-group `topic_hub`; `blog_post` with `group: null` stays at `/`; one article plans with no siblings.
3. The test proves negatives: absent group halts `PLAN_IDEA_UNPLACEABLE`; peer title collision rejects `TITLE_COLLISION`; replay of a deployed idea succeeds with existing entries unchanged.
4. Console prints the `os.tmpdir()` run path; the worker return records the command, exit, and path.

## 3. Read-first list

- Plan D12 plus Verification in `plan.md`
- `.claude/skills/arch-differentiate-satellite-anatomy/test/page-records-e2e.test.ts` (copy this env pattern: `CLAUDE_PROJECT_DIR`, `TAMDOMA_TEST_SPEC_ROOT`, `trap()`, symlinked `.claude`, `mkdtemp`)
- `.claude/skills/arch-differentiate-satellite-anatomy/test/fixtures/page-records/` (reuse this network: control config, 00-network pools, peer site-5)
- U3's landed `runPlan` behavior plus U4's `prepare-briefs.ts` (read from lane HEAD)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: the new e2e file only (fixtures reused in place; small temp-local ledger/cycle construction inside the test). Prerequisites: U1, U3, U4 landed (U2 conversion shape should also be landed; if U2 is still open, construct `UpdateIdea`s directly in the U1 shape). No shared test resource beyond the read-only `page-records` fixtures.

Binding shape (copy, do not redesign):

- Setup mirrors `page-records-e2e.test.ts`: `mkdtemp(tmpdir())`, `realpathSync`, symlink `.claude`, copy control config plus providers, run `build-pools` equivalent only if the fixture needs frozen pools (prefer copying the fixture's frozen outputs when they exist; else run the real `build-pools.main`), `runInit`, `runPlan`, then spawn `prepare-briefs.ts` with the two env vars.
- Cycle ideas (U1 shape): article `{subject: 'Hub Subject X', title: 'A Title That Slugifies Differently', slug: 'authored-slug-kept', page_kind: 'article', group: <hub group from the planned sitemap>}` where the slug is NOT the slugified title; blog_post `{subject, title, slug, page_kind: 'blog_post', group: null}` on the partner site.
- Negatives run as separate sub-cases with isolated temp runs (never mutate the shared fixture dir): absent-group article expects `PLAN_IDEA_UNPLACEABLE` with `site: idea: group`; peer-title duplicate expects idea outcome `rejected/TITLE_COLLISION` (plan itself exits 0); replay closes the first cycle deployed-`applied`, opens a second cycle with the identical idea, and asserts byte-identical sitemap plus reused `planned_slug`.
- Read the hub group at runtime from the first planned `topic_hub` page; do not hardcode fixture group text.

## 5. Do-not, reasons and exceptions

- Do not modify any source file, any existing test, any fixture, or any doc: this unit adds one file; touching shared files causes cherry-pick conflicts.
- Do not mock the planner, ledger, or brief preparation: the real chain is the point of C7.
- Do not write run output outside `os.tmpdir()`: the artifact path must be a temp run.
- Do not commit anything under `issues/`: the phase gate refuses it.
- On any conflict between this brief and the plan, return a mismatch with file, line, and smallest fix instead of changing scope or an interface; the exception is a revised brief from B authorizing the change.
- Restated: shared files stay untouched because this unit is additive; mocks stay out because the e2e must be real; output stays in temp because the report records that path; `issues/` stays out of the branch because the gate rejects it; mismatches return to B because only B revises the contract.

## 6. Ordered steps

1. Scaffold the file with setup plus the positive flow; watch it fail on missing behavior or paths (criteria 1-2 red).
2. Green the positive assertions (criterion 2).
3. Add the three negatives with isolated temp runs (criterion 3).
4. Record the temp path output (criterion 4) and run section 7 commands. One file, under 12 turns; beyond that return a mismatch with evidence.

## 7. Commands

From the worktree root, after `bun install`:

```sh
export AKROGON_BASE=22eab2e7aa51c51c25254249c671e26ce530f01e
bun test ./.claude/skills/arch-plan-satellite-network/test/appended-page-records-e2e.test.ts
bun run hooks:parity && bun run contracts:verify
```

Run only these, never the full suite.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with section 7 output pasted green. Paste the temp run path line verbatim.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

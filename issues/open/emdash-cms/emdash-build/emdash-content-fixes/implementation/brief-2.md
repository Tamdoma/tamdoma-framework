# Brief 2: fix CLIs, receipt verifier, flow and served-page tests

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-content-fixes-u2
Plan: /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-cms/emdash-build/emdash-content-fixes/plan.md (decisions D1, D7-D8, D13; notes IN1-IN3, IN5)
Design: /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-cms/emdash-build/emdash-content-fixes/design.md

## 1. Goal

Implement the thin fix CLIs (plan D1), the single receipt rule with `--self-test` (D8, IN3), and the flow and served-page-proof tests proving done-criteria 3-5. Consumes unit 1's landed library and fixture helper.

## 2. Numbered acceptance criteria

1. `run-content-fix-plan.ts --site <url> --entry-map <path> --fixes <fixes.json> --out <plan.json>` calls `planContentFixes` and writes `content-fix-plan.json`; `run-content-fix-apply.ts --site <url> --plan <approved-plan.json> --out <receipt.json>` calls `applyContentFix` per item, proves each on the served page, and writes `content-fix-receipt.json`. Both read `EMDASH_TOKEN` from env, never print it, and exit coded on bad input.
2. `verify-content-fix-receipt.ts --plan <plan.json> --receipt <receipt.json>` exits 0 plus `receipt: ok` on pass, exit 1 with a `RECEIPT_*` code on fail, and exports `verifyContentFixReceipt(plan, receipt)` for in-process use. `--self-test` passes: one pass case plus each fail mode (`published_at` as evidence, missing served-page check, omitted approved item, mislisted `returned_for_review`). A receipt passes only when every approved `owner: emdash` item has entry ID, `_rev` after publish, `updated_at` or revision row ID, and a served-page check.
3. `bun test ./.claude/skills/dev-build-emdash/test/content-fix-flow.test.ts` passes: runs plan then apply as subprocesses against the local fixture for one text fix in a `pages` block; the receipt passes the verifier; the served page shows the new text; a second apply of the same plan returns the item with reason `conflict`.
4. `bun test ./.claude/skills/dev-build-emdash/test/served-page-proof.test.ts` passes against a local stub HTTP server: green when the new value appears and the old one is gone within 10 s on the canonical URL; fails when the new text shows only on a cache-busting query URL; fails after 10 s when the page never changes.
5. Fixes file shape `{fixes: Array<{dataPath, sectionId?, field, newValue}>}` with field `seo.title`, `seo.description`, or a block data field path, per IN2.

## 3. Read-first list

- Landed `.../dev-build-emdash/scripts/content-update.ts` and `.../test/helpers/content-fixture.ts` (unit 1 output; the only interfaces this unit consumes)
- `.../dev-build-emdash/scripts/import.ts` header comment (CLI-only-writes-file precedent; copy its arg-parse/exit-code style)
- `.../dev-build-emdash/scripts/verify-emdash-compare.ts` (existing verifier CLI style to mirror)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Must land first: unit 1 (library, helper, `PlannedContentFix`/`ContentFixResult` types). Read its types from the worktree; do not redefine them.
- Owns: `.claude/skills/dev-build-emdash/scripts/run-content-fix-plan.ts`, `scripts/run-content-fix-apply.ts`, `scripts/verify-content-fix-receipt.ts`, `.claude/skills/dev-build-emdash/test/content-fix-flow.test.ts`, `.claude/skills/dev-build-emdash/test/served-page-proof.test.ts`. Touch nothing else.
- Shared resource: none (own ports, own `TEST_EMDASH_U2_*` labels, `EMDASH_TOKEN` set/deleted around calls per IN5).
- Consumed output: `planContentFixes`, `applyContentFix`, `proveServedPage` from unit 1; `setupContentFixture()` from IN1. Produced for unit 4: the `verifyContentFixReceipt(plan, receipt)` export and the IN2 receipt shape.
- Receipt item shape (IN2): `{dataPath, field, status:"applied"|"returned_for_review", reason?, entryId?, revAfterPublish?, updatedAtOrRevisionId?, servedPageCheck?:{url, present, absent, cfCacheStatus, age}}`. Apply CLI fills `updatedAtOrRevisionId` from the publish response or a revision-row read, never `published_at`.

## 5. Do-not, reasons and exceptions

- Do not edit `content-update.ts` or the fixture helper; unit 1 owns them, and edits here would collide at cherry-pick. Exception: none; mismatch back to A if an export is missing.
- Do not restate the receipt rule in the flow test or elsewhere; the verifier is the single rule, called not copied. Exception: none.
- Do not mock EmDash HTTP; the flow test uses the real fixture. Exception: only the AC-4 stub page server and only because EmDash cannot script old/new page text timing.
- Do not invent CLI flags or JSON shapes outside IN2; unit 4 and the docs brief depend on these exact contracts. Exception: none.
- On any conflict between this brief and unit 1's landed code or the plan, return a mismatch with evidence instead of changing scope or an interface; only a revised brief from A authorizes that change.
- Restated: no unit-1 edits, single receipt rule, real fixture except the page-timing stub, exact IN2 contracts, mismatch back to A on conflict.

## 6. Ordered steps

0. `bun install` in the worktree, then read the section-3 files. Advisory size: 5 files, under 20 turns.
1. Write `test/served-page-proof.test.ts` first, red (AC 4): stub server serves old text for two polls then new text; query-URL-only variant; never-changing variant.
2. Implement nothing for AC 4 beyond the test (prove lives in unit 1); run it green.
3. Write `scripts/verify-content-fix-receipt.ts` with `--self-test` (AC 2); run the self-test green.
4. Write the two CLIs as thin wrappers (AC 1, 5).
5. Write `test/content-fix-flow.test.ts` (AC 3): `setupContentFixture()`, spawn plan CLI, spawn apply CLI with `EMDASH_TOKEN` in child env, run the verifier script, fetch the served page, re-apply for the `conflict` return.
6. Run the section-7 commands; paste results. Commit only the five owned paths.

## 7. Commands

```bash
bun test ./.claude/skills/dev-build-emdash/test/served-page-proof.test.ts
bun ./.claude/skills/dev-build-emdash/scripts/verify-content-fix-receipt.ts --self-test
bun test ./.claude/skills/dev-build-emdash/test/content-fix-flow.test.ts
export AKROGON_BASE=27827b928e2781cbdd8afd4a8c354464123a72a9
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Run only these; A runs the full suite. The flow test takes minutes; the other two take seconds.

## 8. Done-when, evidence and report

Done when AC 1-5 hold, the section-7 commands pass, and only the five owned paths are committed. Report the commit ID, paste command results with wall time, link each AC to its test or evidence, and fill these lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

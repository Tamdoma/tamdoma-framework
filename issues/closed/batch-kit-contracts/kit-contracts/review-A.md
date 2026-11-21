# Review A: kit-contracts (check.review, slot A)

Base: `4a8ce7e31dc6f715ecbb5b9f4d179892a46ac697`. Reviewed head: `0e8eaf7d58`
(`git diff 4a8ce7e31d..0e8eaf7d58`: `inject-context.test.ts` +36,
`dev-build-astro/SKILL.md` +1). Worktree clean; `akrogon verify` green on
head; both criterion proofs green in `implementation/report.md`.

## Judgment

- **Product change** (`SKILL.md` +`contracts: kit/contracts.md`): matches plan
  D1 byte-for-byte to the Buffalo `61909e327` hunk; `kit/contracts.md`
  (19354 B) exists and is byte-identical to the consumer copy; the renderer
  (`context-build.ts:254`) already emits `## Contracts` from the parent's
  front matter for every route and both batch children. No schema, doc or
  index claim is contradicted: `creating-skills.md:65,75` documents
  `kit.contracts` as optional; `.claude/skills/AREA.md:21` says "kit" without
  enumerating files; no AREA.md is in the diff. One line: no documented
  behavior changed beyond the intended section addition.
- **Criterion 1 proof**: the new case asserts the `## Contracts` body equals
  `kit/contracts.md`'s trimmed text for `dev-extract-batch` and
  `dev-assemble-batch` through the real CLI, plus the key-removed absence —
  the exact criterion shape; shown red at planning for the missing key and
  green on the changed tree (`check-kit-contracts-criterion1-*.log`).
- **Criterion 2 proof**: `context-paging-walk.test.ts` enumerates route and
  batch cases live from front matter, so the added section is measured; the
  green run (`check-kit-contracts-criterion2-*.log`) postdates the SKILL.md
  edit — no stale proof.
- **Report**: complete; proofs, base/head and limitations recorded.

## Findings

### Fix

**F1 — the criterion-1 case mutates a live shared file that parallel test
files read, racing the suite's own concurrent readers.**

`inject-context.test.ts:446-454` writes `dev-build-astro/SKILL.md` without
the `contracts:` line, runs two `spawnSync` renders, then restores in
`finally`. `hooks:selftest` (`bun test --isolate --parallel=8 ... ./.claude/hooks/tests`)
runs files in parallel, and sibling files read the same front matter through
the script-anchored root the patch touches:

- `context-page-cli.test.ts` computes the `dev-build-astro` build hash and
  length in-process, then spawns 10 CLI pages and asserts each page's
  fingerprint equals `fingerprintLine(n, build.text.length, hash)` of the
  earlier snapshot. A render during the patch window produces a different
  hash and length — deterministic false failure, no product defect.
- `context-paging-walk.test.ts` builds `dev-build-astro` route cases and
  `buildSlotRender` for both dev workers live from the same file; it passes
  either way today, but its measured surface is corrupted mid-run.

The suite's own comment states the rule this violates
(`inject-context.test.ts:745-747`, the 'batch mode missing mapped file' test):
"simulating a missing subroutine file needs a private copy — renaming the
live file races parallel siblings." The new case does the same class of
live-tree mutation, against a file whose readers are wider.

Realistic source: `bun run hooks:selftest` on any merge attempt —
`merge_checks` runs `framework:verify` which runs `framework:verify:core`
containing `hooks:selftest`; `context-page-cli.test.ts` and
`inject-context.test.ts` can be scheduled in parallel on the same live
checkout. Consequence today: intermittent false suite failure blocking an
unrelated merge or retry loops on the verify runner. Hits the leaf's own
criterion-1 test's maintainability contract and the repo rule the comment
already states. Window is ~tens of ms but the failure is deterministic when
hit and silent about its real cause.

Repair shape (for the repair seat): keep the positive arm on the live tree;
run the key-removed arm against a private copy the way the existing copy test
does — `cpSync` `.claude/skills/_shared`, `.claude/skills/dev-build-astro`,
`.claude/skills/dev-extract-batch`, `.claude/skills/dev-assemble-batch`,
`.claude/hooks/infrastructure`, `.claude/hooks/validation`,
`.claude/hooks/types` and `test-audit-satellite-network/scripts` into a
mkdtemp root, symlink `node_modules`, delete the `contracts:` line in the
copy, and run with `opts.script = <copy>/.claude/skills/_shared/scripts/inject-context.ts`.

## Verdict

**fix** — F1 blocks.

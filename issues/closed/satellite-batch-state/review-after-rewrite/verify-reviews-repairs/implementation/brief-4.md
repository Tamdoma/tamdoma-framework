# Sub-brief 4: U4 record creation + build floor + skip-seal helper (wave 2)

Worktree: /home/ivan/.akrogon/worktrees/framework/verify-reviews-repairs-u4
Creation commit: 765d831412e83f1e0dd44482fa400860e99d024b
Owned paths (edit nothing else): `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts`, `.claude/skills/dev-render-satellite/scripts/render-sites.ts`, `.claude/workflow/scripts/lib/skipped-review-seal.ts` (new file)
No prerequisite within the leaf. No shared test resource.

## 1. Goal

Implement plan decisions D8, D9, D10: `prepare-briefs.ts` creates the empty copy-review record; `render-sites.ts` halts `SATELLITE_COPY_REVIEW_DUE` on due pages before any write; the `sealSkippedReview` helper exists for harness use (the harness insertions themselves are unit U5, another worker). Done-criteria 5 and 6.

## 2. Numbered acceptance criteria

1. `bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` passes fully, including the red test: after prep, `00-network/copy-review.json` deep-equals `{_schema_version: '1.0.0', entries: {}}`; a mutation after the first prep survives a second prep byte-identical.
2. `bun test ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts` passes fully, including the two red tests: a stale entry halts the second render with `SATELLITE_COPY_REVIEW_DUE`, `site=site-1`, `page=home`, `rebind=content-review` in the message, and the tree is byte-identical afterward; a run with no record renders clean and the record stays absent.
3. `.claude/workflow/scripts/lib/skipped-review-seal.ts` exists, exports `sealSkippedReview({networkRoot, label, cwd})`, and passes typecheck: `bun run hooks:typecheck` exits 0. (Its runtime proof is the U5 recorder test in wave 3; here the proof is existence, shape and typecheck.)

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` (reread before editing)
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` `main` (~line 950): the `smellFailures` exit, then `atomicWrite(join(artifactRoot, 'link-rank-windows.json'), …)` at the same spot your insertion mirrors, and the ledger ops below.
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` `renderSites` (~line 590): the `assertBodyBindings` try/catch converting `BodyBindingHalt` to `RenderNetworkHalt` — your insertion follows the same shape.
- `.claude/workspaces/seo/satellite-network/lib/copy-review.ts`: `copyReviewDue(networkId, siteIds)` and `copyReviewRecordPath(networkId)`; `copy-review.schema.json` is at `.claude/workspaces/seo/satellite-network/data/copy-review.schema.json` — check its exact shape for the empty record literal (`_schema_version` value there).
- `.claude/workspaces/seo/satellite-network/scripts/seal-copy-review.ts` and `check-review-edit.ts` — the real CLIs the helper spawns: `seal-copy-review.ts <network_root> <before.json> <log_path> <handoff_path>` prints `COPY_REVIEW_SEALED <n>` and exits 0, or `COPY_REVIEW_NO_RECORD` and exits 0 when no record exists. `check-review-edit.ts record satellite <network_root> <file> [--units <comma-list>]` then `check satellite <network_root> <file> [--units …]`.
- Existing helper style for spawning: `run-satellite-live-replay.ts` `runGatePhase` (lines ~140-190) — spawnSync with `['.claude/skills/write-satellite-content/scripts/verify-network.ts', networkId]`, cwd, env passthrough. The helper spawns through `bun` the same way. Check how other scripts in `.claude/workflow/scripts/` spawn bun scripts for the exact pattern (e.g. `run-satellite-write-stage.ts`).
- The red tests: `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` final test; `.claude/skills/dev-render-satellite/test/run-render-sites.test.ts` the two copy-review tests plus the runner mutation in `render-fixture-run.ts` (already committed).

## 4. Change list and needed interfaces

- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts`: in `main`, after the smell-failure early return and before or beside the `link-rank-windows.json` atomicWrite (before ledger ops regardless): when `existsSync(copyReviewRecordPath(networkId))` is false, `atomicWrite` the canonical empty record `{ "_schema_version": "1.0.0", "entries": {} }` (match the JSON formatting style of the neighboring write — 2-space indent + trailing newline). One existsSync + atomicWrite, nothing else. When the file exists, touch nothing — bytes stay identical.
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts`: in `renderSites`, immediately after the `assertBodyBindings` try/catch block, call `copyReviewDue(networkId, targets)` (import from the workspace lib — check how render-sites already imports workspace lib modules). When the read is `{kind:'checked', due}` with due non-empty, throw `new RenderNetworkHalt('SATELLITE_COPY_REVIEW_DUE', null, <message>)` where the message joins segments `site=<id> page=<slug> rebind=content-review` with `; ` — one segment per due page. `no-record` proceeds silently. No-record never writes anything.
- `.claude/workflow/scripts/lib/skipped-review-seal.ts` (new): export `async function sealSkippedReview(opts: { networkRoot: string; label: string; cwd: string }): Promise<void>` (or sync — match the spawning style of its consumers, which are async scripts; choose what the live-replay/record scripts' helper style uses). Behavior, each step a real spawned CLI through bun, cwd `opts.cwd`:
  1. Write a skipped-review handoff json into `<networkRoot>/content-ops/` (the directory check-review-edit reads — verify against check-review-edit.ts) with a unique-enough id `skipped-review-<label>`, shape satisfying the review edit schema minimally: `id`, `site` of the form needed, `units` etc. — READ `check-review-edit.ts` and `seal-copy-review.ts` for exactly which fields `record`/`check`/`seal` read; write exactly those. `inputs` may be empty if the tools allow.
  2. Spawn `bun .claude/workspaces/seo/satellite-network/scripts/check-review-edit.ts record satellite <networkRoot> <handoffFile>`.
  3. Spawn `bun .claude/workspaces/seo/satellite-network/scripts/check-review-edit.ts check satellite <networkRoot> <handoffFile>`.
  4. Write the review log `<networkRoot>/content-ops/skipped-review-<label>.log` (or wherever seal expects — READ seal-copy-review.ts for how it validates DONE+complete and what it reads; the log must pass that check verbatim) containing `DONE` and the complete coverage marker the seal requires.
  5. Write the before-snapshot the seal expects if it reads one (READ seal-copy-review.ts — the `<before.json>` argument; for a skip seal there is no before state, so write what the seal requires minimally, e.g. an empty or current-state snapshot — base this entirely on what the seal script validates).
  6. Spawn `bun .claude/workspaces/seo/satellite-network/scripts/seal-copy-review.ts <networkRoot> <before.json> <logPath> <handoffFile>`, forwarding its stdout to the caller's stdout (the `COPY_REVIEW_SEALED <n>` / `COPY_REVIEW_NO_RECORD` line must be visible in the harness's output). `COPY_REVIEW_NO_RECORD` with exit 0 is success. Any non-zero exit throws an Error quoting stdout+stderr.
  IMPORTANT: the exact arguments and file shapes MUST come from reading the three scripts — do not guess. If the seal's validations cannot pass for a no-op skip review (e.g. it requires edited-page evidence), that is a mismatch: return it with the seal's requirement quoted, because the design (R2) promises the seal writes entries for pages in scope edited or not.
- Interfaces consumed unchanged: `copyReviewDue`, `copyReviewRecordPath`, `RenderNetworkHalt` constructor `(code, details, message)` — verify the second argument shape from the class definition.

## 5. Do-not, reasons and exceptions

- Do not edit any test file, including `render-fixture-run.ts` — the runner mutation is already committed. Exception: none.
- Do not edit the three seal/check scripts or the copy-review lib — the consumed leaf owns them and they are merged. If they cannot support the skip-seal flow, that is a mismatch returned to A. Exception: none.
- Do not insert the helper into any harness or test file — U5 owns those insertions. Exception: none.
- Do not create the record in render-sites or anywhere except prepare-briefs — prepare-briefs is the sole creator (design R3). Exception: none.
- Never run any `git stash` subcommand. To set work aside, commit as WIP and before returning `git reset --soft <creation commit>` and make the unit's one commit. No exceptions.
- Restated: return a mismatch with evidence instead of changing scope or an interface; the only exception is a revised brief from A.

## 6. Ordered steps

Advisory size: about 3 files, under 35 turns.

1. Implement the prepare-briefs creation. Run `akrogon run-check --name u4-prep -- bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` (criterion 1).
2. Implement the render-sites halt. Run `akrogon run-check --name u4-render -- bun test ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts` (criterion 2). Note: other tests in that file must stay green — they run without a record, so the no-record path keeps them passing.
3. Read the three seal/check scripts carefully, then write `skipped-review-seal.ts` (criterion 3). Run `akrogon run-check --name u4-typecheck -- bun run hooks:typecheck`.
4. Make the unit's single commit and return.

## 7. Commands

Setup first (once): `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`
- `akrogon run-check --name u4-prep -- bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts`
- `akrogon run-check --name u4-render -- bun test ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts`
- `akrogon run-check --name u4-typecheck -- bun run hooks:typecheck`

Cite the `check <label>: <exit> <path>` lines. Never run `akrogon verify` or the full suite.

## 8. Done-when, evidence and report

Criteria 1-3 green with cited check lines. One commit. Report the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

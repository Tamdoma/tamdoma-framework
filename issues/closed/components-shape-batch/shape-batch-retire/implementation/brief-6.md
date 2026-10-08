# Brief 6: Stem-sampling own-stem proof + recorded-run run/check pair (plan D7-D9, W6)

## 1. Goal

Two deliverables: (a) extend `verify-stem-sampling.ts` so the unresolved-stem rule (a page whose stem resolves to nothing is its own sample) is proven by a synthetic case; (b) add the `run-shape-inline-trace.ts` / `check-shape-inline-trace.ts` run-check pair plus its replay test and fixture directory, so one recorded real `design-create-components` `default` run on the L04 fixture can be committed and replayed in `bun run hooks:selftest`. Plan decisions D7, D8, D9. Depends on W1+W2+W3 lane commits (the deleted skill folder must not exist in your worktree and SKILL.md must carry `route: default` only).

## 2. Acceptance criteria

1. `bun run test:stem-sampling` passes and now also covers the unresolved-stem rule: two synthetic completed units that are absent from `handoff.inputs.pages`, whose page files carry no `pageType` frontmatter, and whose manifest `unit_type` is empty/absent in the synthetic case each become their own sample. Implement as a second synthetic block inside `verify-stem-sampling.ts` using temp files under `os.tmpdir()` (lesson 2026-09-30: scratch outside Git repositories — your temp dir is fine since `frontmatterPageType` only reads the file); do NOT add units to the committed L04 manifest — criterion 1 requires it yield exactly five samples.
2. In the synthetic case, `resolveStem` must return null for those units: treat empty-string `unit_type`/`pageType` as unresolvable (normalize `''` → continue past `manifest_unit_type`), and note in a comment that the shipped contract's `unstemmed: own-stem` then binds `unit_id`. Keep all existing assertions byte-identical.
3. `.claude/workflow/scripts/run-shape-inline-trace.ts` — new CLI mirroring `run-context-acceptance.ts`/`run-batch-lane-trace.ts`: refuses a dirty worktree first (`createAcceptanceConsumer` throws `DirtyWorktreeError` on dirty; let it propagate), rebuilds the trusted consumer via `createAcceptanceConsumer()`, materializes the stem-sampling fixture (`content/` plus a generated minimal `chosen-variant.html` with a couple of `data-section` blocks and a `tokens.yaml` under a `.spec/workspaces/<ws>/` deliverables layout) plus a handoff JSON with `skill: design-create-components`, explicit `route: "default"`, `inputs` naming those paths, `outputs.log_path`, `$schema: handoff-v1`; then one `launchSkillSession` (`{consumer: CONSUMER_ROOT, prompt, model: 'claude-sonnet-5-5', effort: 'high', skipPermissions: false}`) with prompt `Invoke the Skill tool with skill "design-create-components" and args "<consumer-relative-handoff>". Then stop.`; collects the session record; writes `.temp/shape-inline-trace/<run-id>/evidence.json` + `trace-receipt.json` (a `TraceReceipt<ShapeInlineExtension>`) and copies the child transcript beside it.
4. `.claude/workflow/scripts/check-shape-inline-trace.ts` — new CLI `--receipt <path>` printing `{pass, failure}` exiting 0/1, asserting from receipt + replayed artifacts only (no live calls): exactly one dispatch and it names `design-create-components`; no dispatch names `design-shape-extraction-batch`; the child's transcript contains no tool_use on `compute-batch-assignments` or write to `_batch-assignments.yaml`; recorded `_sample-list.yaml` holds exactly the five expected `sampled_unit_ids` (homepage, about, service-a, location-a, product-a) and `stem_totals` over completed units; five `shape-manifests/*.yaml`; `_section-inventory.yaml` exists and was written exactly once (one merge — count the Write tool_use on that path in the transcript); `checkChildTier` against the `design-create-components` frontmatter pin read from the *current* checkout; `artifact_sha256` re-verified; `source_revision === git rev-parse HEAD`.
5. `.claude/hooks/tests/check-shape-inline-trace.test.ts` — a `bun:test` file that replays the committed receipt dir `.claude/hooks/tests/fixtures/shape-inline-trace/` (receipt + child transcript + written artifacts) through the checker expecting `pass`, plus 3-4 negative synthetic fixtures built in `os.tmpdir()` (extra dispatch to `design-shape-extraction-batch`; wrong sample count; two inventory writes) each exiting non-zero with the named failure. Structure mirrors `check-batch-lane-trace.test.ts`.
6. `ShapeInlineExtension` is exported from `check-shape-inline-trace.ts` per the plan's interface block (fixture, capture_command, claude_version, captured_at, handoff_path, expected_samples, sampled_unit_ids, stem_totals, shape_manifest_paths, section_inventory_path, section_inventory_write_count, child_tier, artifact_sha256).
7. Transcript paths inside the committed receipt must be made replay-portable: the checker resolves them relative to the receipt's directory (store `child_transcript_rel` or rewrite at check time — do not commit consumer-absolute paths that cannot resolve in the lane).
8. `bun test ./.claude/hooks/tests/check-shape-inline-trace.test.ts` passes once the receipt fixture is committed by A's recorded run; before the recording exists, the test must fail loudly with `missing committed receipt` — never skip.
9. `.claude/hooks/tests/scan-*`/selftest shape: the new test file is picked up by `bun test --isolate ./.claude/hooks/tests` automatically; add no package.json entry.

## 3. Read-first list

- `.claude/skills/design-create-components/scripts/verify-stem-sampling.ts` (all of it)
- `.claude/skills/design-create-components/kit/fixtures/stem-sampling/` (`handoff.json`, `expected.json`, `content/manifest.yaml`, page files)
- `.claude/workflow/scripts/run-context-acceptance.ts` (:1-60 header + `launchCase` :1055-1075 + how `createAcceptanceConsumer` is called) and `.claude/workflow/scripts/lib/context-acceptance-consumer.ts` (`createAcceptanceConsumer`, `CONSUMER_ROOT`, `DirtyWorktreeError`, `ConsumerTrustError`)
- `.claude/workflow/scripts/lib/session-trace.ts` (`launchSkillSession`, `checkChildTier`, `TraceReceipt`)
- `.claude/workflow/scripts/check-batch-lane-trace.ts` (checker pattern, `--receipt` CLI, `liveHead`)
- `.claude/hooks/tests/check-batch-lane-trace.test.ts` (fixture test pattern)
- `.claude/skills/design-create-components/subroutines/phases/whole-skill-default.md` Steps 4b/4c (:154-200) — the contract the run exercises
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (worktree `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/shape-batch-retire-u6`):

- `.claude/skills/design-create-components/scripts/verify-stem-sampling.ts`
- `.claude/workflow/scripts/run-shape-inline-trace.ts` (new)
- `.claude/workflow/scripts/check-shape-inline-trace.ts` (new)
- `.claude/hooks/tests/check-shape-inline-trace.test.ts` (new)
- `.claude/hooks/tests/fixtures/shape-inline-trace/.gitkeep` (new dir placeholder; A commits the recorded receipt after the live run)

Interface (verbatim from plan): `ShapeInlineExtension` as listed in criterion 6; `run-shape-inline-trace.ts` exports pure helpers (seed builder, sample-verification summary) only where a checker or test can reuse them without launching sessions.

## 5. Do-not, reasons and exceptions

- Do not run the live trace — the consumer refuses a dirty tree and your worktree holds uncommitted work; A runs it after your commit lands.
- Do not modify `manifest.yaml`, `handoff.json` or `expected.json` under the committed stem-sampling fixture — the L04 contract yields exactly five samples there; the unresolved case is synthetic.
- Do not weaken `resolveStem` for the shipped contract — normalize empty strings only inside the synthetic block, or inside the function with a comment; the committed fixture's five-sample outcome must stay identical.
- Do not edit `session-trace.ts`, `context-acceptance-consumer.ts`, or `batch-lane-trace` scripts — reuse; a needed change there is a mismatch back to A.
- Do not hand-craft receipt fixtures that claim to be real: the committed positive receipt comes only from A's recorded run; your negative fixtures are synthetic and must be labeled synthetic.
- Do not add the receipt dir to `checksums.json` by hand — A regenerates at the end.
- If `createAcceptanceConsumer` cannot reach this worktree's HEAD (it archives `FRAMEWORK_ROOT` — verify `FRAMEWORK_ROOT` resolution and `options.root` so the run archives the leaf worktree's HEAD, not the main checkout), return a mismatch with evidence — exception: a revised brief from A.

Reasons and exceptions restated: three new files plus one verifier extension; no live run, no fixture mutation, surprises return as mismatch.

## 6. Ordered steps

1. Extend `verify-stem-sampling.ts` with the synthetic unresolved-stem block (criteria 1-2). Run `bun run test:stem-sampling` — green; paste output.
2. Write `check-shape-inline-trace.ts` first (checker defines the evidence shape), then `run-shape-inline-trace.ts`, then the test file (criteria 3-8).
3. `bun run hooks:typecheck` — green; paste output.
4. `bun test ./.claude/hooks/tests/check-shape-inline-trace.test.ts` — expected: negative fixtures pass their assertions; the positive replay fails `missing committed receipt` (recorded run not yet done) — paste that output verbatim and mark it expected-pending in your report.
5. Commit: `feat: shape-inline trace run/check pair and unresolved-stem verifier case` with trailers:
   `Test-Change: .claude/hooks/tests/check-shape-inline-trace.test.ts new replay test file, no existing expectation changed`
   (the verify-stem-sampling edit needs no trailer — it is a script, not a matched test file)

Advisory size: 4 files, under 50 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=e715b9961b4aeefc8082370757541afa453219b7`, plus `bun run test:stem-sampling` and `bun run hooks:typecheck`. Failures naming files you don't own are cross-worker dependencies — report, don't repair.

## 8. Done-when, evidence and report

Done when the verifier covers the unresolved-stem case, the run/check pair typechecks, the test file fails only on the missing committed receipt, and the commit sits on your detached HEAD. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
Commit: <id>

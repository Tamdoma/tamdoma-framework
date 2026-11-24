# Brief 3 — republish consumes the shared freshness dist hash (review F3)

Worktree: /home/ivan/.akrogon/worktrees/framework/one-build-freshness-rule-u3 (create commit: 8f943a0f9c)

## 1. Goal

Review F3 (confirmed `repair`): `republishMissingSnapshot` (`.claude/skills/dev-cf-pages-deploy/scripts/run-network.ts` ~L106–140) calls `buildFreshness` but discards its `distHash`, validating and publishing against a hash read earlier in the live-site loop (~L223). Between the reads a local dist edit publishes different bytes under the earlier label. Consume the helper's `distHash` for the `sourcesIntact` check and the `publishSnapshot` call.

## 2. Numbered acceptance criteria

1. `republishMissingSnapshot` computes no dist hash itself beyond `buildFreshness`; `record.dist_tree_hash === distHash`, `lastCompletedDeployHash(ledger, siteId) === distHash`, and `publishSnapshot`'s `dist_tree_hash` all use the value `buildFreshness` returned at that instant — i.e. rename the parameter or restructure so the passed-in `distHash` param is replaced by `freshness.distHash` (the caller's `treeHash` read at L223 may stay for its own earlier checks; the republish path validates and publishes on the helper's hash only).
2. The `SNAPSHOT_SOURCE_CHANGED` behavior is unchanged: `BuildRecordHalt`-or-other catch still halts with `build record <field>`; `changedInputs.length > 0` or the other mismatches still halt `snapshot sources changed` with `changed_inputs`.
3. No other caller or signature changes beyond dropping the now-redundant `distHash` parameter (update the ~L228 call site to match).

## 3. Read-first list

- `.claude/skills/dev-cf-pages-deploy/scripts/run-network.ts` — `republishMissingSnapshot` L106–140, caller loop L210–240
- `.claude/skills/_shared/libraries/build-record.ts` — `buildFreshness` returns `{record, distHash, changedInputs}`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `run-network.ts` only. Drop the `distHash` parameter; inside, `const { record, distHash, changedInputs } = await buildFreshness(...)`; keep `siteUrl` derivation and the `DOMAIN_NOT_READY` refusal as-is; `sourcesIntact` and `publishSnapshot` read the helper's `distHash`; call site drops the argument.

## 5. Do-not, reasons and exceptions

- Do not touch `findLedgerSite`, `lastCompletedDeployHash`, `deployLog`, `buildRecordFileHash`, or `site_ledger_path` legs — F3 preserves every independent check.
- Do not touch the earlier loop's `treeHash` (L223) — it feeds other logic; only the republish path stops consuming it.
- Do not touch any test file — a wrong/red planned test returns a mismatch, never a test fix.
- Never run any `git stash` subcommand (shared stash); WIP → commit then `git reset --soft <creation commit>` so one commit returns.
- Return a mismatch with evidence rather than changing scope; the exception is a revised brief from A.

## 6. Ordered steps

1. Read the function and its call site.
2. Edit per criteria 1–3.
3. Run the targeted commands; all green.

Advisory: 1 file, under 8 turns.

## 7. Commands

- `akrogon run-check --name 'u3-deploy-contract' -- bun test --isolate ./.claude/skills/dev-cf-pages-deploy/test/renderer-deploy-contract.test.ts`

## 8. Done-when, evidence and report

All 12 deploy-contract cases pass; diff shows the helper's `distHash` feeding the intact check and publish. Report the four fill-in lines plus the commit id you created.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

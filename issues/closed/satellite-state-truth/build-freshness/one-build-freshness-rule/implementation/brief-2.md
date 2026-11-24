# Brief 2 — approval uses the shared freshness result and keeps its ledger-only URL refusal (review F2+F3)

Worktree: /home/ivan/.akrogon/worktrees/framework/one-build-freshness-rule-u2 (create commit: 8f943a0f9c)

## 1. Goal

Two confirmed repairs in `assertReviewedBuilds` (`.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts` ~L85–125):

- **F2**: approval must refuse a checked site whose ledger row carries no `domain.name` (`SATELLITE_APPROVAL_DOMAIN_MISSING`, as the base did). The moved `siteUrlFor` falls back to config/record and widened approval's contract — restore the ledger-only URL.
- **F3**: the body currently calls `parseBuildRecord` once to resolve the URL, then `buildFreshness` parses the same record and returns a `distHash` the body ignores while recomputing `treeHash` — duplicate reads with a drift window. Consume the shared result's `record`, `distHash`, `changedInputs` exactly once each.

## 2. Numbered acceptance criteria

1. Per checked site the file calls `parseBuildRecord` zero times directly and `buildFreshness` once; no `treeHash` call over `07-build/dist` remains for this path (the file may keep `treeHash` for other uses — check before removing the import).
2. A ledger row with no `domain.name` throws `Error('SATELLITE_APPROVAL_DOMAIN_MISSING: site=<id> no ledger domain name')` (restore the base's message shape); a present name yields `https://` + name with `https?://` prefix stripped and trailing slashes removed (restore the base helper `rendererSiteUrl` verbatim).
3. `buildFreshness(siteRoot, url)` is awaited inside the existing try so `BuildRecordHalt` still converts to `SATELLITE_APPROVAL_BUILD_RECORD_INVALID`; `DomainPurchaseHalt` no longer reaches this path.
4. Check order preserved: `SATELLITE_APPROVAL_DIST_STALE` (audited/recorded/record vs `freshness.distHash`) before `SATELLITE_APPROVAL_BUILD_INPUTS_STALE` (`freshness.changedInputs`).
5. `siteUrlFor` import removed; `siteAddress`/`domain-purchase-core` imports removed if unused after the change.

## 3. Read-first list

- `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts` — `assertReviewedBuilds` L85–125, imports L12–17
- Base version for the restored helper: `git show f51388f168:.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts | sed -n '55,63'` — `rendererSiteUrl` verbatim
- `.claude/skills/_shared/libraries/build-record.ts` — `buildFreshness`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `resolve-gate.ts` only.
- `freshness = await buildFreshness(siteRoot, rendererSiteUrl(ledger, siteId))` inside the existing try/catch (BuildRecordHalt → `SATELLITE_APPROVAL_BUILD_RECORD_INVALID`; the rendererSiteUrl throw propagates as a plain `Error`, same as base).
- `const { record, distHash, changedInputs } = freshness`; `currentHash` becomes `freshness.distHash` (drop the `Promise.all` second leg and the extra `treeHash`); drop the outer `parseBuildRecord` call and the `siteUrlFor` import; restore the `rendererSiteUrl` helper verbatim from base.
- Nothing else in the file changes; `readDeployReadiness`/`halt_code` refusal stays.

## 5. Do-not, reasons and exceptions

- Do not touch the audited-hash or ledger `output_hash` legs (`readAuditedDistHash`, `recordedRenderHash`) — F3 preserves each caller's independent checks.
- Do not touch any test file — a wrong/red planned test returns a mismatch, never a test fix.
- Do not widen `siteUrlFor` semantics back in — F2's point is approval's ledger-only rule.
- Never run any `git stash` subcommand (shared stash); WIP → commit then `git reset --soft <creation commit>` so one commit returns.
- Return a mismatch with evidence rather than changing scope; the exception is a revised brief from A.

## 6. Ordered steps

1. Read the current function and the base `rendererSiteUrl`.
2. Restore the helper; rewrite the freshness block per criteria 1–4; clean imports.
3. Run the targeted commands; all green.

Advisory: 1 file, under 10 turns.

## 7. Commands

- `akrogon run-check --name 'u2-resolve-gate' -- bun test --isolate ./.claude/hooks/tests/resolve-gate.test.ts`

## 8. Done-when, evidence and report

All 29 resolve-gate cases pass; the diff shows one `buildFreshness` call per site, the restored `rendererSiteUrl`, and no second parse/hash. Report the four fill-in lines plus the commit id you created.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

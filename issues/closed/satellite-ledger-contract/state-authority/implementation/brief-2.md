# Brief 2: deploy consumer (state-authority)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/state-authority`

## 1. Goal

Plan decisions D5–D7 (deploy half): deploy's `ledger.ts` consumes the shared table, preflight requires `domain_ready` under `LEDGER_STATE_CONTRACT_VIOLATION`, `LEDGER_STATE_NOT_BUILT` is gone, and fixtures are rebuilt producer-side via the real `writeSiteState`.

## 2. Acceptance criteria

1. `dev-cf-pages-deploy/scripts/libraries/ledger.ts` deletes the private 3-edge `Set`; `assertTransition` delegates to `canTransitionSiteState`; `transitionSite`'s `to` is `SiteState`.
2. `preflight/index.ts` requires `site.current_state === "domain_ready"`, else `halt("LEDGER_STATE_CONTRACT_VIOLATION", msg, "validation/preflight", { expected_state: "domain_ready", actual_state: site.current_state })`.
3. `post-deploy/index.ts` `recordDeployFailure` rolls `deploying` back to `domain_ready`.
4. `halt-codes.ts`: `LEDGER_STATE_NOT_BUILT` removed, `LEDGER_STATE_CONTRACT_VIOLATION` added; `data/deploy-error.schema.json` regenerated via `bun run skills:generate-schemas`; `kit/quickref.md` lists the new code. `grep -rn LEDGER_STATE_NOT_BUILT .claude/` → zero hits.
5. `test/_helpers/site-fixture.ts` writes the ledger at `networkLedgerPath(networkId)` under a per-fixture `TAMDOMA_TEST_SPEC_ROOT` and advances the site through `planned → built → audited → domain_ready` via the real `writeSiteState` (stop at `options.state` when given).
6. `deploy-core.test.ts` updated: three `LEDGER_STATE_NOT_BUILT` expectations → `LEDGER_STATE_CONTRACT_VIOLATION`; `current_state` expectations of `"built"` after deploy flows → `"domain_ready"` (dry-run test ~:62, pitch test ~:141); a `planned`-state fixture halts with the contract code. Concurrent-update test needs no edit (fixture starts `domain_ready`, `domain_ready → deploying` is legal).

## 3. Read-first

- `issues/open/satellite-ledger-contract/state-authority/plan.md` (registered checkout `/home/ivan/Work/infra/tamdoma/framework`) — D5–D7 authoritative.
- `.claude/workspaces/seo/satellite-network/lib/site-state.ts` and `scripts/satellite-ledger.ts` — brief-1 output; import `SiteState`, `canTransitionSiteState`, `writeSiteState`, `networkLedgerPath`.
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/{ledger.ts, halt-codes.ts, contracts.ts}`, `subroutines/validation/{preflight,post-deploy}/index.ts`.
- `.claude/skills/dev-cf-pages-deploy/test/_helpers/site-fixture.ts`, `test/deploy-core.test.ts`, `test/regression/concurrent-ledger-write.test.ts`.
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `specBaseDir()` reads `TAMDOMA_TEST_SPEC_ROOT` per call; `networkLedgerPath` never touches cached `repoRoot()`. Do NOT set `CLAUDE_PROJECT_DIR`.
- `package.json` `skills:generate-schemas` (:17).
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

- `ledger.ts`: `import { canTransitionSiteState, type SiteState } from "../../../../workspaces/seo/satellite-network/lib/site-state";` — `assertTransition` calls it; `transitionSite(ledger, siteId, to: SiteState, now)`.
- `preflight/index.ts`: replace the `=== "built"` check; keep `existingSkippedDeployLog` unchanged.
- `post-deploy/index.ts`: `transitionSite(ledger, siteId, "domain_ready", now)` in `recordDeployFailure`.
- `halt-codes.ts`: swap the code (keep list order sensible — replace in place).
- `site-fixture.ts`: `process.env.TAMDOMA_TEST_SPEC_ROOT = path.join(root, ".spec")`; write ledger JSON at `networkLedgerPath("test-network-2026-q2")`; `ledgerPath` const = that path; advance via `await writeSiteState(networkId, siteId, s)` for each target in `["built","audited","domain_ready"]` up to `options.state ?? "domain_ready"`; `options.state: "deploying"` also writes `deploying`. Keep `network_id` `test-network-2026-q2` (worker-name assertions depend on it).
- `deploy-core.test.ts`: expectation updates per criterion 6; add/adjust a `planned`-site case asserting `LEDGER_STATE_CONTRACT_VIOLATION`.
- `data/deploy-error.schema.json`: regenerate, do not hand-edit.
- `kit/quickref.md`: swap the code line.

## 5. Do-not

- No changes to `existingSkippedDeployLog`, `updateDeployIndex`, liveness, headers, or treeHash code (sibling leaves).
- No `live → built` edge anywhere (republish-route).
- Do not set `CLAUDE_PROJECT_DIR` in the fixture — `repoRoot()` caches globally and would corrupt other path resolution; only `TAMDOMA_TEST_SPEC_ROOT`.
- Do not hand-edit `deploy-error.schema.json`.
- Do not write under `issues/` in the worktree.
- Do not change `network_id` in the fixture.
- Mismatch → return evidence to B, do not re-scope. Restating: exclusions exist because sibling leaves own those surfaces and the plan fixes scope; the only exception is a revised brief from B.

## 6. Ordered steps

1. Update `deploy-core.test.ts` expectations first (red): contract code, `domain_ready` states, `planned` halt case.
2. `site-fixture.ts` — producer-side ledger per criterion 5.
3. `ledger.ts` — table delegation.
4. `halt-codes.ts`, `preflight/index.ts`, `post-deploy/index.ts`.
5. `bun run skills:generate-schemas`; `kit/quickref.md`.
6. Green run of the deploy test dir.

Advisory size: ~8 files, under 40 turns.

## 7. Commands

```bash
AKROGON_BASE=7e08439ca36c5556af144e1f16444f9591fad6b6 bun run hooks:parity && bun run contracts:verify
bun test .claude/skills/dev-cf-pages-deploy/test/
bun run test:migrate-deploy-workers:typecheck
```

## 8. Done-when, evidence and report

Deploy test dir green; `LEDGER_STATE_NOT_BUILT` zero hits; schema regenerated; `planned` fixture halts with `LEDGER_STATE_CONTRACT_VIOLATION`. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

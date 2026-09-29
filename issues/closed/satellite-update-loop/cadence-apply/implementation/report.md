# Implementation report: cadence-apply

Base: `d72d70c2fe50b9c3add18a46d9d0731a4b35a96f`. Head: `79dc7328d`. Branch `cadence-apply`, tree clean. Seven sequential worker briefs (`implementation/brief-1.md` through `brief-7.md`); worker returns folded below.

## Changed files and reasons

- `write-satellite-publish-cadence/scripts/run-drip-cadence.ts`: sitemap plus manifest page source with body hashes; inventory type, config fields, freshness check, flag, and trigger deleted; `handed_off` classifies like `live`; one `run_id`; live `page_kind` drafts plus post-suggest enum assert; global folded-title dedup; 0.4.0 precheck on all runs; baseline checks on `--apply`/`--dry-run` for cycle members; single atomic commit then bundles then log; 0.3.0 drip patch only.
- `write-satellite-publish-cadence/scripts/cycle-commit.ts` (new): pure `applyCadenceCommit` (in-lock `openUpdateCycle` recheck plus drip patch).
- `data/drip-suggestions.schema.json` (`1.1.0`, required `run_id` and `page_kind`), `data/drip-suggestions.example.json`, `data/cadence-defaults.json` (freshness entry dropped).
- `scripts/validate-schemas.ts` (inventory checks out, emitted-bundle checks in), `scripts/regenerate-fixture.ts` (0.4.0 default, site-9 handed-off, seeded baselines, canned `page_kind`), `scripts/verify-shape.ts` (subroutine rename).
- `test/run-fixture.ts`: stale cases deleted, counts refreshed, T1-T12 added.
- `test/fixtures/.../drip-cadence-fixture/`: regenerated tree (sitemap, manifest, pages, dist, build records, site-9; inventories gone; one canned file re-keyed after the prompt edit).
- `SKILL.md`, `kit/quickref.md`, `kit/prompt-templates/new-article.md` (site pages plus `page_kind`), `subroutines/prep/load-site-pages.md` (renamed, rewritten), `subroutines/validation/preflight.md`, `subroutines/finalize/atomic-write-per-site.md`, `subroutines/phases/per-site.md`, `subroutines/mapping/suggest-new-article.md`, `data/cadence-defaults.sources.md`.
- `admin-satellite-publish-cadence/SKILL.md`: Bash `--apply`, D23 receipt algorithm, verbatim parent entry with skip rule, Skill ban.
- `.claude/hooks/tests/test-satellite-network-paths.ts` (sitemap instead of inventory), `.claude/hooks/tests/validate-handoff-schema.test.ts` (one renamed row).
- `workspaces/seo/satellite-network/README.md` (drip paragraph only).
- B one-line repair: dry-run printed `cycle_id` forced null (plan D22; no test covers dry-plus-apply).

## Mismatch (brief 5)

Cast preflight validates its fixture config against the operator schema, which still requires both deleted keys, so the cast edit was reverted to no-change and brief 5 plus the plan notes record it. Schema cleanup stays follow-up L1.

## Commands run with pasted results

- `bun .claude/skills/write-satellite-publish-cadence/test/run-fixture.ts` → `drip fixture smoke: ok` (B rerun after the repair).
- `validate-schemas.ts` → pass (4 schemas); `verify-shape.ts` → pass (19); `verify-prompts.ts` → pass (5).
- `bun run test:satellite-network-paths` → ok; `bun run test:cast-satellite-status-report` → exit 0, 36 PASS; `bun test --isolate ./.../validate-handoff-schema.test.ts` → 288 pass.
- `bun run hooks:typecheck` → exit 0. `bun run hooks:verify` → exit 0 (`/tmp/hooks-verify.log`).
- `bun run skills:typecheck` → exit 0 after `bun install` repaired a stale node_modules (missing `markdown-it`); lockfile churn reverted, frozen reinstall is a no-op.
- `framework:verify:core` segments: `contracts:verify` through `test:lens-connector` green (`/tmp/core-tail.log`); `test:token-contrast` through `test:satellite-fixture-network` green (`/tmp/core-rest.log`); `test:satellite-ledger-write-paths` through `test:audit-satellite-network` green (`/tmp/core-rest2.log`).
- Three base-red blockers, each reproduced at clean base via `git stash -u` with identical output (`/tmp/base-lint.log`, `/tmp/base-cf.log`, `/tmp/base-enum.log`): `lint` (11 untouched hooks-infra files), `test:cf-workers-deploy` (astro consumer-build fixture), `test:satellite-vocabulary-enums` (purchase_approval mode mapping). Full-chain `framework:verify:core` cannot pass until those are fixed outside this leaf.

## Known limitations and unverified criteria

- Plan L1-L3 stand (operator-schema dead keys, shared-canned L2 dedup artifact, handed-off re-eligibility).
- AC9 partially verified: every segment attributable to this leaf passes; the literal full-chain command is blocked by the three base-red failures above.
- No other unverified criteria.

## Repair r1 (check.fix)

Before: `79dc7328d`. After: `712665d57`. Findings repaired: A-F1 (opportunistic sitemap read tolerates corrupt files via `tryReadJson`; new A-F1 fixture case), A-N1 (dead `handed_off` field dropped), A-N2 (README `09-maintenance/` row), B-F1 (README read-only-ledger claim rewritten), B-N1 (typed-empty carve-out in `load-site-pages.md`). B relabeled the new case A-F1 (worker wrote T8, colliding with plan AC8-T8).

Checks rerun: cadence fixture `drip fixture smoke: ok`; `test:satellite-network-paths` ok; `validate-handoff-schema.test.ts` 288 pass; `hooks:parity` 17 pass; `contracts:verify` ok; `hooks:typecheck` exit 0.

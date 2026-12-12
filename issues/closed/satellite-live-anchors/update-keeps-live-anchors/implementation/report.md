# Implementation report: update-keeps-live-anchors

Base: `298cd89568e114649f5d5b864a9a879937d0d1d2` (`origin/main` after refresh). Head: `eae14ea96b4218c30d67a46c9cc6e248cd9ef53c`. Inline mode, no workers.

## Refresh

Branch refreshed onto current `origin/main` by rebase before the final proof: prior base `94b651808c6f2c849c41c331e5a9a0d02872064b`, new base `298cd89568e114649f5d5b864a9a879937d0d1d2`; prior head `079e777acd`, new head after rebase `33f915eaa4`, no conflicts. `AKROGON_BASE` re-read from `akrogon config` after the rebase (`298cd89568...`).

## Changed files

- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts`: update branch carries each body-placed page's deployed snapshot words (one client-host link in `04-content/pages/<slug>.md`, host matched subdomain-aware against kept-plan and target hosts; zero keeps plan words; more than one refuses `PLAN_UPDATE_INPUT_REFUSED` naming site and page; footer keeps plan words) into `anchor_text` and `body_link_planning.suggested_anchor` beside the retargeted URL. Retained-evidence cleanup staged in memory per affected site (top-level keys not in `page-evidence.schema.json` properties, resolved from the skills tree) and written in the commit phase after the staged renames, update runs only; preview and refused runs write nothing.
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`: `urlHost` and `isClientDomain` moved here beside `bodyLinks`, exported. The contract's pre-existing private www-stripping `urlHost` renamed `bindingUrlHost` (one caller updated, semantics unchanged both sides).
- `.claude/skills/write-satellite-content/scripts/verify-network.ts`: imports `urlHost`/`isClientDomain` from the contract; local copies deleted; no behavior change.
- `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts`: criterion-4 leg setup completion only (correction commit below); no expectation changed.
- `.claude/skills/arch-plan-satellite-network/anchor-allocation.md`: Anchor Words rewritten; an update run carries each body-placed page's published snapshot words into the plan.
- `.claude/skills/arch-plan-satellite-network/SKILL.md`: Route plan update-run sentence updated to snapshot-word carry plus staged evidence cleanup.
- `.claude/workspaces/seo/satellite-network/runbook.md`: relink step 3 updated to carried snapshot words, verify repair brief source, and evidence cleanup.
- `.claude/test-growth/update-keeps-live-anchors.md`: census reason file for the +178-line kept step.

## Test correction (A exception)

The planned criterion-4 leg could not reach verify: the step's throwaway network was unwoven, so `verify-network.ts` halted `VERIFY_PLANNED_PAGES_MISSING: site=site-1 slugs=...` before writing any repair brief (real output observed in a scratch copy, since deleted). Correction commit `33f915eaa4` completes the setup only: write every planned page, schema-valid weave-manifest rows, a chrome file per site, and the content-verify orchestrator phase entry. The criterion-4 expectation is unchanged. Trailer: `Test-Change: .claude/skills/arch-plan-satellite-network/test/network-plan.test.ts criterion 4 (brief.md): ...`. Also recorded in `plan.md` Implementation notes.

## Proofs

All four criteria are proven by the one kept step `update-keeps-live-anchors: ...` in `network-plan.test.ts`, red on base (planner's run, quoted in `plan.md`) and green after:

- Criterion command: `akrogon run-check --name criteria-green3 -- bun test -t update-keeps-live-anchors ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` on head `33f915eaa4`: exit 0 (`check-criteria-green3-1797040257140-69598.log`). Legs: snapshot words in `anchor_text` and `suggested_anchor` beside the new URL; `www.` rank link matched; no-link body page and footer site keep plan words; two-link snapshot page refuses `PLAN_UPDATE_INPUT_REFUSED` naming site and page; retired `client_anchor_text` removed with body hash and page bytes unchanged; `--preview` and refused run leave evidence byte-identical; finalize does not halt `EVIDENCE_UNSTAMPED`; verify repair brief carries snapshot words and new URL.
- `bun test ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` on the pre-rebase head: 106 pass, 0 fail (36.18s).
- `bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts`: 169 pass, 0 fail. `bun test ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts`: 49 pass, 0 fail.
- `bun run hooks:typecheck`: clean.
- `akrogon verify` on head `eae14ea96b`: setup 0, cheap 0, `verify leaf ...: green` (`check-cheap-1797040311321-80124.log`). First cheap run was red only on `check:test-census` (+178 lines, no reason file); the reason file above cleared it (`bun run check:test-census`: ok).

## Known limitations

None against the criteria. Evidence files that do not parse as a JSON object are left untouched for finalize to refuse, per design. The census-only final commit does not change any test input, so the criterion green on `33f915eaa4` stands for head `eae14ea96b`.

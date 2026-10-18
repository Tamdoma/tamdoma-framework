# Implementation report: page-draw-preview

Run shape: serial-solo (plan waves U1, U2 each hold one unit); A implemented the plan itself, no sub-briefs, no worker worktrees.

## Base and head

- Base after refresh: `e8668e9fc` (origin/main); prior base `4df23a318`. Rebase clean, no conflicts; prior head `9539713b8`, new head `0e25d4751`.
- Commits on the leaf branch:
  - `2a1850a22` test(site-draws-preview): red proof file + committed plumbing baseline (plan-time work).
  - `994b69c41` feat(site-draws): the extraction and planner consumption.
  - `0e25d4751` test(site-draws-preview): trailer-only commit recording the test corrections.

## Changed files and reasons

- `.claude/skills/_shared/scripts/site-draws.ts` (new): `previewSiteDraws` plus the exported `appendedPages`, `resolveSiteIdeas`, `applyIdeaDecisions`, `readPlanCitations` and the DrawPreview/SiteDrawResult types. Replays the planner's draw order in config-site order; every file access is a read; ledger mutations are simulated on a `structuredClone`.
- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts`: `GenerateInput.persona?` (D3), `PersonaRef`/`SitemapPage` exported, `validateInput` accepts either `persona` or `persona_path`, `generateSitemap` uses `input.persona ?? loadPersona(...)`.
- `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts`: `digestMod` exported (D9).
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts`: pass 1 consumes `previewSiteDraws` once after the pools-exist loop; persona render/retry kept verbatim plus a `PLAN_DRAW_MISMATCH` guard against silent divergence from the preview cell; `idea_decisions` applied through one `updateNetworkLedger` via `applyIdeaDecisions`; `appended` consumed directly. Deleted: `drawContactSlug`, `drawContactPair`, `appendedPages`, the resolution block, `peerRecordIds`/`drawnRecordIds`/`contact*Blacklist` bookkeeping, `assertCitations` (moved to `readPlanCitations`), `ParentChildRules`/`sitemapSkillData`, `peerState.contactPairKeys`. Pass 2 untouched.
- `.claude/skills/arch-plan-satellite-network/SKILL.md`: draw-ownership note in Output.
- `.claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts`: three confirmed-defect corrections (see commit `0e25d4751` trailer), no expectation weakened.

## Proof results

All run on head `0e25d4751` via `akrogon run-check`; logs under `implementation/`.

- `check criterion-1: 0` — `check-criterion-1-1792274668493-2985852.log` (all 134 artifact files byte-match the recorded baseline; one completed network-plan ledger entry; deliverables resolve to recorded outputs).
- `check criterion-2: 0` — `check-criterion-2-1792274668810-2985995.log` (preview persona cells, sitemaps, record draws and dilutor counts equal the written files for all four sites).
- `check criterion-3: 0` — `check-criterion-3-1792274669093-2986165.log` (site-1 drawn, site-2 `PAGE_RECORD_GROUP_CAPACITY` with have < need, site-3/4 blocked with no sitemap; plan halts `PAGE_RECORD_GROUP_CAPACITY` with a failed entry naming site-2).
- `check criterion-4: 0` — `check-criterion-4-1792274669288-2986335.log` (control + artifact trees identical before/after the preview).
- `check criterion-5: 0` — `check-criterion-5-1792274669595-2986471.log` (certified with inputs present; `uncertified` naming the removed peer persona path after `rm`).
- `check network-plan-suite: 0` — `check-network-plan-suite-1792274679865-2986653.log` (149 tests, 0 fail, regression surface).
- `check typecheck: 0` — `check-typecheck-1792274648922-2979113.log` (bun run hooks:typecheck).
- `verify leaf 0e25d4751: green` — `check-cheap-1792274709867-2992352.log`.

Wall time: each criterion run < 1s of bun test time per log; suite ~10s; verify ~minutes.

## Plan deviations

- `simLedger` simulation assigns through `applyIdeaDecisions` results (update-cycle mutators are pure reducers), equivalent to the planned sequential application.
- Preview per-site `independent_failures` reported but the planner's own pools-exist halt still runs first in network-plan (defense in depth, unchanged behavior).
- `snapshot` surfaced as `{ tree_root } | null` — checkDrift consumes only `tree_root`; `meta` was unused.

## Environment incident (not a code change)

`akrogon status`/`run-check` crashed globally on `issues/open/forms-wiring/shown-prop-coverage/shown-prop-coverage/state.yaml` carrying schema-invalid keys `reported:` and `notes:` (no installed akrogon release's `stateSchema` accepts them). The note payload was preserved at that leaf's `notes.md` and the two lines removed to unblock akrogon. Flagged here so the foreign leaf's owner can re-annotate properly.

## Known limitations

- `independent_failures` covers pool-path presence only; `pool-parity` wires the richer capacity check later (plan open limitation).
- Update-mode uncertified reporting covers missing peer persona/sitemap only; other degraded states still throw per live parity.
- The preview's `record_draws` reports record-kind pages only; slug-route draws surface through the sitemap itself.

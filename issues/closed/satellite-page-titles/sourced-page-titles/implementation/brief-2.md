# Brief U2: network-plan-titles

Worktree: /home/ivan/.akrogon/worktrees/framework/sourced-page-titles-u2 (detached at leaf HEAD 1797768eb; work and commit there).

## 1. Goal

Plan decision D2 (locked design: deployed-titles 1a + home-title Q1 1a): inside `planSites` in `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts`, retitle the drawn sitemap's pages after the final `personaDoc` exists and before `state.drawnSitemap`/`state.sitemap` are captured, so every downstream consumer (placement inputs, `allocateSiteLinks`, `allocateEligibleDilutors`, `renderSiteSchema`, the staged sitemap bytes, `checkDrift`) reads one title.

## 2. Acceptance criteria

- Edit only `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts`.
- Behavior: for each planned site, let `snap` be `draw.snapshot` (null for fresh plans). When `snap !== null`, load `join(snap.tree_root, '03-ia', 'sitemap.json')` with the already-imported `loadSitemap` (guard `existsSync` like `_shared/scripts/site-draws.ts` L677-681; missing file = empty title set) and build slug→display_title over its pages. Retitle `drawnSitemap.pages` via `.map` (fresh objects, no mutation of `draw.sitemap`): `display_title` = `snapTitles.get(page.slug)` when present; else `personaDoc.business_name` when `page.slug === 'home'`; else the page's existing `display_title`. `personaDoc` is final at that point (post any reserved-identity redraw) and already includes `business_name_override` handling — use `personaDoc.business_name`.
- The retitled sitemap is what `perSite.set` stores as `drawnSitemap` and what `state.sitemap` spreads; appended pages keep their own titles.
- No change to `checkDrift`, `previewSiteDraws`/`site-draws.ts`, `link-allocator.ts`, `schema-mapper.ts`, `dilutor-contract.ts`.
- All three new tests in `test/network-plan.test.ts` pass:
  - `fresh plan titles home pages with the persona business_name and schema/anchors read it`
  - `fresh plan titles provider_review, service_city and geo_cluster pages from their source fields` — note: this test needs the generator change from unit U1 to fully pass; in this worktree provider/service/geo kinds will still emit titleized titles for the provider case... (see below).
  - `an update replan against a snapshot with old titles completes without PLAN_DRIFT and keeps recorded titles`

## 3. Read-first

- `network-plan.ts`: persona draw L784-818, `const drawnSitemap = draw.sitemap` ~L820, `perSite.set` ~L843, staged writes ~L985-1000, `checkDrift` L295-350.
- `_shared/scripts/site-draws.ts` L676-690 for the snapshot-sitemap load pattern.
- `test/network-plan.test.ts` new tests (committed already) for exact expected shapes.
- ponytail.md in the implement-issue skill folder.

## 4. Change list and interfaces

One edit site in `planSites`: replace the `const drawnSitemap = draw.sitemap as Sitemap;` line with the retitle described above (a few lines; keep it inline or a tiny local expression — no exported helper, no signature changes). `Sitemap`, `SitemapPage`, `loadSitemap`, `existsSync`, `join` are all already imported.

## 5. Do-not

- Do not touch `site-draws.ts` preview: the design explicitly keeps preview titles at draw-time values (fit binding hashes preview titles on both sides).
- Do not change `checkDrift`, halts, or file layouts.
- Do not write/edit tests. A red or wrong planned test = mismatch back to A, not a worker fix.
- Do not implement the generator-side title sourcing — that is unit U1's file; see note below.
- Restating: exclusions are preview/drift/test/generator edits; exception is a revised brief.

## 6. Ordered steps (~1 file, <25 turns)

1. `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. Confirm red on the home test: `akrogon run-check --name u2-red -- bun test ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts --test-name-pattern "persona business_name"`.
3. Implement the retitle.
4. Run the whole file: `akrogon run-check --name u2-tests -- bun test ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` (needs `--timeout` no; default fine; ~2-4 min).
5. `bun run hooks:typecheck` clean.
6. Commit `feat(sourced-page-titles): snapshot-carry titles and persona business_name for home in planSites`. No Test-Change trailer needed (no test file touched).

Note on the "source fields" test: U1 (the generator-side title sourcing) lands in a different worktree and A merges it before wave 2. In your worktree the generator still emits titleize(slug) titles, so this test will still fail on a display_title-vs-source mismatch for provider_review (e.g. "Ar E Health Wellness Co" vs "Arōe Health & Wellness Co.") and possibly service_city/geo_cluster where titleize differs from the source string. That residual is expected and is NOT a mismatch to report — as long as the failure text is a title-value mismatch, not a halt (PLAN_*, SLUG_POOL_*), a missing/renamed page, a slug or url_path difference, or a crash: those are real defects in your change. The snapshot-carry test MUST fully pass without U1: it rewrites the snapshot to the old-style titles the current generator emits, so carry works with either title set.

## 7. Commands

- `bun test ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts`
- `bun run hooks:typecheck`
- Keep output via `akrogon run-check --name <label> -- <cmd>`, cite the printed `check <label>: <exit> <path>` lines.

## 8. Done-when and report

network-plan.test.ts green except possibly the title-value residual in the "source fields" test described in section 6 (expected until U1 merges); the home-title and snapshot-carry tests MUST be green; typecheck clean; commit ID returned.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

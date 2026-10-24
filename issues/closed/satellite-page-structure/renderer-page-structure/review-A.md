# Review A: renderer-page-structure

- Base: `bd38d7ecc` (main after refresh, header-mark/1.9.2 landed)
- Reviewed head: `102cc7d61` (`705e679f0` red proofs → `9f0d811d8` U1 → `ff7b1827f` U2 → `9afe50819` bump/repin → `7ef5d9164` freeze+re-record → `102cc7d61` trailer-only)
- Verdict: **fix** (revised from `nits` after independently confirming the body-line defect's real source — the writer's serializer emits `---\n<fm>\n---\n\n<body>` and `FM_RE` keeps that blank line in `body`, so the misnumbering hits every real input, not just a leading-blank edge case)

## Evidence

- `akrogon verify` green on `7ef5d9164` (the trailer commit adds no code): `verify cheap: 0` `implementation/check-cheap-1792619922824-34776.log`. `test:render-satellite` runs the whole test dir including `page-structure-render.test.ts`; `test:satellite-fixture-network` and `test:renderer-expectations` sit in `framework:verify:rest-a`.
- Criterion proofs rerun on the committed head: c1 `check-c1-1792619861314-28293.log`, c2 `check-c2-1792619863307-29320.log`, c3a `check-c3a-1792619870979-30430.log`, c3b `check-c3b-1792619874824-30662.log`, c3sweep `check-c3sweep-1792619890634-31491.log`, c4 `check-c4-1792619863868-29466.log` — all exit 0.

## Checks against plan/design

- D1–D3: halt lands at `site-dist.ts:801` right after `collectSources`, before `if (input.prepare)` (line 816); `SiteRenderHalt` code `BODY_H1_PRESENT`; message matches the planned shape (site, `<urlPath> body line <n>: <text>` per h1, write-satellite-content/assemble-page.ts route).
- D4: `heroModule` lede is `''` on `pageKind === 'not_found'`; `render404` still sets `metaDescription: notFound.body` (line ~778) so meta/og carry the message. Verified the 404 page body itself contains no h1 (chrome `not_found.body` is plain text).
- D5: `site-dist.ts` imports `findBodyH1s`; `render-page.ts` `createMarkdown` uses `SATELLITE_MARKDOWN_OPTIONS` (value identical to the old literal `{html:false, linkify:false}`, so no rendered-byte change).
- D6: `stripBodyH1s` sits inside `reconcileSiteContent` before `synthesizeBodyBindings`; it deletes each h1 token's full `map` range — a deliberate improvement on the plan's "first line only" rule (setext removes correctly, and token maps can never drift since they come from the same tokenization; the plan's drift-skip is obsolete). Fixpoint loop handles the ATX→setext merge case. Non-h1 bodies are byte-identical (early break before reassign).
- D7/D8: `RENDERER_VERSION`/`modules.json` 1.10.0; `renderers/1.10.0/` frozen; all 26 older expectation files re-recorded (dist hashes moved, tokens unchanged) — justified by the shared-seed design: `stripBodyH1s` changes rendered input bytes, so old recorded hashes can no longer be reproduced by any bundle. `test:renderer-expectations` sweep proves all 27 versions.
- D9: `render-frozen-titles.test.ts` repinned to 1.10.0 with Test-Change trailer. `favicon-e2e.test.ts` correctly left at `to_version: "1.9.2"` (it must target a frozen version; upstream header-mark already repinned it past the plan's stale 1.9.1).
- D10/exclusions: detector module untouched (import only), no template edits, no recorded-tree edits (strip is in `fixture-ctx`, files mutate in tmp copies only — git status clean).
- Docs: only doc naming halts is `SKILL.md:150` — updated to list `BODY_H1_PRESENT`. No doc page describes the 404 lede or fixture reconcile, so no other doc change owed (searched `lede`, `404`, `h1` across skill docs: nothing). `.claude/skills/AREA.md` paths all exist (checked 18 named paths).
- Every render path over fixture bodies goes through `buildFixtureSites` → `reconcileSiteContent` (only caller of the page-file loop, line 507); `run-fixture-network.ts` `execAuditSites` audits stub dists and stamps `RENDERER_VERSION` without rendering, so it needs no reconcile.
- Tests: new file tests at the real `renderSiteDist` boundary (minimal-site recipe, real fixture inputs, seeded `variant-assignment.json`), asserts site id, both url paths, line numbers, heading text, repair route, and absence of `07-build/dist` + `06-images/preview` after the throw; c2 asserts once-count and ordering inside `<body>` plus meta tags on all four variants; c4 traverses the bundle with babel for non-builtin imports, checks `runtimes.json`/`modules.json`, and spawns `render.js` expecting exit 1 + `code: BODY_H1_PRESENT`. No mocks of the unit under test; recorded-output changes cited to the design's shared-seed repair.
- Report runs the planned commands; no planned test was skipped, filtered or disabled (the `-t` filters are the ones plan.md names).

## Findings

### F1 — halt reports body lines one lower than the detector's contract

Locations: `scripts/site-dist.ts:802`, frozen `renderers/1.10.0/render.js`, `test/page-structure-render.test.ts` (`body line 1` assertions).

Realistic source: `write-satellite-content/scripts/content-weaver-contract.ts:313` `serializeMarkdownDocument` emits `---\n<fm>\n---\n\n<body>` — the standard shape of every page file the renderer consumes. `FM_RE` in `site-dist.ts:174` keeps that blank line in `body`, so `collectSources` hands the halt `bodyMarkdown` beginning `\n`. `findBodyH1s` correctly reports a first-line h1 as line 2 (the blank is body line 1); the leaf's `replace(/^\s*\n/, "")` strips it and reports line 1. Extra leading blanks widen the gap.

Consequence today: the repair pointer in every halt message lands one line early on every real page body — the operator edits the wrong line. The committed test asserts the wrong number (`body line 1`), so green tests encode the defect. Hits done-criterion 1 (the per-page body line the halt must name). Repair: pass `bodyMarkdown` unmodified and fix the test's expected lines; the frozen `1.10.0` bundle embeds the same `.replace` and must be refrozen.

### N1 — report's upgrade-note rationale is factually wrong

`implementation/report.md` says "none exists in dev-render-satellite" but `renderers/1.9.2/upgrade-note.md` exists (hand-authored by header-mark). The omission itself stands — design requires no upgrade note and nothing consumes it — so this is report wording only. Promoted to Fix only if a criterion ever binds the report's factual claims to merge.

## Scope checks

- No `.env` touched; `akrogon status` shows no `Missing:` lines; no `grants[]` needed (no model or outside stage).
- No commits during review; worktree clean at `102cc7d61`.

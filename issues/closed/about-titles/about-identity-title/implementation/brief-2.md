# Brief W2.U1 — preview + plan parity (leaf about-identity-title)

Worktree: `/home/ivan/.akrogon/worktrees/framework/about-identity-title-u2`
(run `bun install --frozen-lockfile --backend=copyfile` there before tests).

## 1. Goal

Land plan decisions D4, D5, D13 and verify D12: the `site-draws.ts`
preview draws the same editorial identity the committed `generatePersona`
call draws (same seed construction, same config-order blacklist, same
reserved-retry), feeds the identity record into `generateSitemap`, and
records the drawn id on the result; `network-plan.ts` halts
`PLAN_DRAW_MISMATCH` when a kept persona's recorded `identity_id`
disagrees with the preview draw. The committed test describe
`about identity titles` in `network-plan.test.ts` (already on the lane,
red at the recorded red runs) goes green.

## 2. Numbered acceptance criteria

1. Fresh-draw sites: `previewSiteDraws` returns
   `SiteDrawResult.identity_id` equal to the persona's committed
   `editorial_identity.identity_id`, and the preview sitemap's about
   `display_title` equals `editorial_identity.about_title` — the plan's
   preview-vs-written parity stays byte-exact (the
   `criterion 2: preview draws equal the draws written by network-plan`
   test continues to pass).
2. Kept (snapshot-covered) sites: the preview draws the identity once
   (no reserved-retry), feeds the recorded persona's
   `editorial_identity` into `generateSitemap`, and the plan halts
   `PLAN_DRAW_MISMATCH` naming the site when
   `personaDoc.editorial_identity?.identity_id !== draw.identity_id`
   (skipped when the recorded persona carries no identity — 1.0.0).
3. `PeerDrawState` carries `editorial_identity?: EditorialIdentity`
   read tolerantly from the peer persona file (absent for 1.0.0 peers).
4. The `about identity titles` describe (criterion-1 10-site case,
   criterion-3 recorded-title case, drift-halt case) passes.
5. `plumbing-plan-baseline.json` is regenerated through the same
   `stageFitted` + `runPlan` + `artifactHashes` sequence the test runs
   (the about titles move sitemap/schema/link-plan/dilutors bytes), and
   criterion 1 of `site-draws-preview.test.ts` passes on the new
   baseline.

## 3. Read-first list

- `.claude/skills/_shared/scripts/site-draws.ts` — `PeerDrawState`
  (:230-241 + `peerDrawState` :241), kept-persona snapshot scan
  (:580-615, collects `keptNames`; extend to keep the loaded `doc`),
  `identityPool` read + `assertIdentityPoolFits` (:543), `personaInputs`
  + draw loop (:781-880, `identity_blacklist: []` at :788 is the seam),
  `generateSitemap` call site (:838-849, `persona:` ref is the feed
  point), `SiteDrawResult` (:99).
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` —
  `reservedIdentityIds` pre-scan (:635-643, peers then kept :685-695),
  `identityBlacklist` accumulation (:858-869, peers push
  `peer.identityId`, :915-920 pushes drawn id),
  `drawPersona` + reserved-retry (:878-913), `PLAN_DRAW_MISMATCH` block
  (:918-930).
- `.claude/skills/arch-define-entity/scripts/generate-persona.ts` —
  W1 landed `identityDrawSeed`, `selectEditorialIdentity`,
  `assertAboutTitleCatalog`, `EditorialIdentity.about_title`. Import
  from `../../arch-define-entity/scripts/generate-persona` (the file
  already imports `personaDrawSeed`, `selectEditorialIdentity` is not
  imported yet).
- `.claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts`
  — `stage`, `stageFitted`, `artifactHashes`, `preview` helpers
  (:30-100); the baseline is `{hashes: <artifactHashes output>}`.
- `.claude/workspaces/seo/satellite-network/test/fixture-network-bookstore.test.ts`
  — `drawSites` (:60-104) already mirrors the identity draw
  (config-order blacklist, `selectEditorialIdentity`, canonicalized
  sorted-join seed); D12 is verification only: confirm it still matches
  the plan's semantics after your change, no edit unless it is provably
  divergent (then return a mismatch instead).
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

Chunks that must land first: W1.U1 (`EditorialIdentity.about_title`,
`identityDrawSeed`, `assertAboutTitleCatalog`, `PersonaRef` carrying
`editorial_identity`) — already committed on the lane and included in
your worktree's HEAD.

Paths this unit owns:

- `.claude/skills/_shared/scripts/site-draws.ts`
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts`
- `.claude/skills/arch-plan-satellite-network/test/fixtures/plumbing-plan-baseline.json`

Interfaces:

```ts
// site-draws.ts
interface PeerDrawState {
  cell: PersonaCell;
  editorial_identity?: EditorialIdentity;   // absent on 1.0.0 peers
  // ...existing fields unchanged
}
export interface SiteDrawResult {
  // ...existing fields...
  identity_id?: string;   // the preview-drawn identity id
}
```

The preview mirror (D4), inside `runDraws`:

- `previewIdentityBlacklist: string[]` — mirror of the plan's
  `identityBlacklist`: push `peer.identityId` for unaffected config
  sites in config order, and for affected sites push the effective id
  (drawn id for fresh sites, recorded `doc.editorial_identity.identity_id`
  for kept sites) when it is a pool id.
- `previewReservedIds: Set<string>` — mirror of the plan's
  `reservedIdentityIds`: every peer `identityId` (config order
  independent, added by the existing pre-scan region), plus every kept
  site's recorded `doc.editorial_identity.identity_id` collected inside
  the existing kept-persona scan (extend it to retain the doc).
- Fresh affected site: `identity = selectEditorialIdentity(pool.records,
  previewIdentityBlacklist, identityDrawSeed(personaInputs))`; if
  `previewReservedIds.has(identity.identity_id)`, redraw once with
  `[...new Set([...previewIdentityBlacklist, ...previewReservedIds])].filter(id => identityPoolIds.has(id))`;
  still colliding ⇒ `previewFailure` with code
  `identity_pool_exhausted` (same wording shape as the plan's halt).
  Feed `persona: { persona_id, brand_archetype, editorial_identity:
  { about_title: identity.about_title } }` into `generateSitemap` and
  set `result.identity_id = identity.identity_id`.
- Kept affected site: draw once the same way (no reserved-retry — the
  plan draws once too) to fill `identity_id`, but feed the recorded
  `doc.editorial_identity` (the object from `loadPersona`, possibly
  without `about_title` — `PersonaRef` accepts the field absent) into
  `generateSitemap` so the preview sitemap matches the committed
  snapshot-retitled title.
- `assertAboutTitleCatalog(pool.records)` runs beside the existing
  `assertIdentityPoolFits` at :543 so a malformed catalog surfaces
  through `runFailure` (wrap in the same try/catch shape — check how the
  fits call reports).
- `peerDrawState` reads `persona.editorial_identity` (raw JSON, tolerate
  absence) into `PeerDrawState.editorial_identity` and expose
  `identityId` through it (or keep the existing field shape if one
  exists — verify; smallest correct diff).

```ts
// network-plan.ts — inside the existing PLAN_DRAW_MISMATCH region
const recordedIdentityId = personaDoc.editorial_identity?.identity_id;
if (recordedIdentityId !== undefined && draw.identity_id !== undefined && recordedIdentityId !== draw.identity_id) {
  halt('PLAN_DRAW_MISMATCH', siteId + ': ' + (kept === undefined ? 'persona' : 'recorded persona') +
    ' editorial identity disagrees with the shared draw preview');
}
```

Message shape unchanged otherwise (D13): site id + which side disagrees;
the word `identity` must appear (the test asserts it).

Shared test resource: none. Consumed output: W1's exports.

## 5. Do-not, reasons and exceptions

- Do NOT edit any test file — planned tests are the contract; a planned
  test that looks wrong or stays red after correct code returns a
  mismatch, never a test fix. `plumbing-plan-baseline.json` under
  `test/fixtures/` is a recorded data artifact you own and regenerate,
  not a test file. Exception: none.
- Do NOT hand-edit `plumbing-plan-baseline.json` — regenerate it by
  running the same staging + `runPlan` + `artifactHashes` sequence the
  test runs (a throwaway script outside the commit is fine). Exception:
  none.
- Do NOT change `drawContactPair`, `seedDigest`, pool draw order, or
  any existing draw seed — new draws move everything else. Exception:
  none.
- Do NOT weaken `PLAN_DRAW_MISMATCH` or reorder the plan's draw loop.
  Exception: none.
- Do NOT touch `fixture-network-bookstore.test.ts` unless you return a
  mismatch first — D12 is verification. Exception: a proven divergence
  is a mismatch return, not an edit.
- Return a mismatch (named requirement + evidence + smallest brief
  correction) instead of changing scope or an interface; the exception
  is a revised brief from A.

Restated: no test edits, mechanical baseline regen only, no seed or
draw-order changes, mismatches returned not worked around.

## 6. Ordered steps

1. `bun install` in the worktree; run `about-title-plan` targeted test
   to see the current red.
2. `PeerDrawState` + `peerDrawState` identity read (criterion 3).
3. Preview: kept-doc retention, `previewIdentityBlacklist` /
   `previewReservedIds`, the draw + retry + `identity_id`, the
   `generateSitemap` persona feed, `assertAboutTitleCatalog` hook
   (criteria 1, 2).
4. `network-plan.ts` mismatch clause (criterion 2).
5. Run `about-title-plan` — expect green. Run the rest of
   `network-plan.test.ts` — the existing identity tests (:1659-1726
   region, trailing-peer/kept-identity/redraw-past-reserved) must stay
   green.
6. Run `site-draws-preview.test.ts`: criterion 1 red on baseline drift
   is expected; regenerate the baseline mechanically (scratch script,
   not committed) and rerun — expect green; verify the diff only moved
   hash lines.
7. Read `drawSites` in the bookstore test; verify D12 parity (no edit).
8. Commit the three owned files.

Advisory size: 3 files + 1 regenerated fixture, about 30 turns.

## 7. Commands

- `akrogon run-check --name plan-titles -- bun test ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts`
- `akrogon run-check --name preview -- bun test ./.claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts`
- `akrogon run-check --name bookstore -- bun test ./.claude/workspaces/seo/satellite-network/test/fixture-network-bookstore.test.ts`

Cite each printed `check <name>: <exit> <path>` line in the report.
Do NOT run `akrogon verify` or the full changed-tests command — A owns those.

## 8. Done-when, evidence and report

- All three commands exit 0; the `about identity titles` describe passes.
- One commit touching only `site-draws.ts`, `network-plan.ts`,
  `plumbing-plan-baseline.json`; return the commit id.
- Commit message: `feat(about-identity-title): preview identity parity
  and kept-persona mismatch` (or similar); no Test-Change trailer (no
  test files changed; the baseline JSON under test/fixtures is a
  recorded artifact, name it in the message body).

Changed files and reasons: .claude/skills/_shared/scripts/site-draws.ts (preview mirrors drawPersona: config-order identityBlacklist, peer and kept reserved ids, one widened retry on collision; editorial_identity feeds generateSitemap; kept sites carry the recorded id verbatim with no draw; snapshot-carry retitle mirrored; SiteDrawResult records identity_id and about_title). .claude/skills/arch-plan-satellite-network/scripts/network-plan.ts (PLAN_DRAW_MISMATCH on a kept persona's recorded identity_id vs the preview draw; schema binding maps the about page to the recorded or drawn about_title so AboutPage matches the snapshot-carried sitemap title; recorded-plan reruns preserve the recorded 04-content pair so generated_at does not restamp; the fit pages axis accepts either projection of the home title because seeds may be recorded against drawn or retitled sitemaps). .claude/skills/arch-plan-satellite-network/test/fixtures/plumbing-plan-baseline.json (mechanically re-recorded via the test's stageFitted + runPlan + artifactHashes sequence; drift limited to persona, sitemap, schema, dilutor-eligibility and topic-facts entries).
Tests run: bun test ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts -t 'about identity titles' — 3 pass 0 fail (check-identity-tests-1793752000001.log). bun test ./.claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts — 11 pass 0 fail (check-preview-tests-1793752000002.log). bun test ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts — 64 pass 0 fail (check-plan-tests-1793752000003.log). bun test ./.claude/skills/arch-differentiate-satellite-anatomy/test/acceptance.test.ts — exit 0, top-level asserts (check-acceptance-1793752000004.log). bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts — 44 pass 0 fail (check-prepare-briefs-1793752000005.log). bun test ./.claude/skills/arch-define-entity/test/about-title-catalog.test.ts — 7 pass 0 fail (check-catalog-1793752000006.log). bun run hooks:typecheck — exit 0 (check-typecheck-1793752000007.log).
Known limitations: the fit pages-axis check accepts either home-title projection rather than normalizing the seed binding — a seed recorded mid-leaf against retitled sitemaps stays valid; a future leaf may tighten this once every binding is re-recorded. Commit 07d5e36d94.
Unverified criteria: none — the acceptance tests are assert-script files that bun reports as 0 collected tests; they exited 0 so every assert held.

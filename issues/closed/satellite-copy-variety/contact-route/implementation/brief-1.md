# Sub-brief 1 — U1: contact draw mechanics (generate-sitemap, site-draws, network-plan)

Worktree: `/home/ivan/.akrogon/worktrees/framework/contact-route-u1`

## 1. Goal

Implement plan decisions D1–D4 of `plan.md`: new plans give every site's contact page `slug: 'contact'`, `url_path: '/contact'`, `display_title: 'Contact'` with no contact slug pool read or drawn; an update cycle keeps the contact route and title its recorded sitemap holds. The contact-pair draw and `CONTACT_PAIRS_EXHAUSTED` stay unchanged.

## 2. Numbered acceptance criteria

1. `generateSitemap` emits a contact page with `slug === 'contact'`, `url_path === '/contact'`, `display_title === 'Contact'` when `input.contact_slug` is undefined, and emits the input slug when it is provided.
2. `requiredPoolCounts` returns no `{ pool: 'slug', page_kind: 'contact' }` need.
3. `previewSiteDraws` reports no `CONTACT_POOL_MISSING`, `CONTACT_POOL_TOO_SMALL` or contact-pool reads; it never touches `00-network/pools/slug-pools/contact/default.json`.
4. In update mode `previewSiteDraws` resolves each affected site's contact slug from `snapshot.tree_root/03-ia/sitemap.json` first, else `<artifact_root>/<site>/03-ia/sitemap.json`, else `'contact'`, and passes it as `contact_slug`.
5. `runPlan` contains no contact-pool halt, read or reservation (`CONTACT_POOL_MISSING`, `CONTACT_POOL_TOO_SMALL`, `contactPoolSlugs`, `contactSlugs` all gone); `CONTACT_PAIRS_EXHAUSTED`, `drawContactPair`, `contactPairBlacklist`, `reservedContactPairs` and `contactPairKeys` remain.
6. Typecheck of the touched files passes: `bun x tsc --noEmit -p tsconfig.tests.json` must not introduce new errors (compare against HEAD if needed).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` — `GenerateInput.contact_slug`, `needsFromCounts`, `buildPages` contact slug resolution, `expectedByKind` self-check.
- `.claude/skills/_shared/scripts/site-draws.ts` — `drawContactSlug`, `drawContactPair`, contact pool block (~line 560), `PeerDrawState.contactSlugs`, `contactSlugBlacklist`, `reservedContactSlugs`, peer/snapshot reads, the `generateSitemap` call (~line 640).
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` — `CONTACT_PAIRS_EXHAUSTED` (keep), contact pool block (~line 660–675, remove), `PeerPlanState.contactSlugs` (remove), `peerState`, comments mentioning contact slug/pool.
- `plan.md` in the leaf folder for the decision text (D1–D4, D7).

## 4. Change list and needed interfaces

Files you own and edit:

- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts`
  - `GenerateInput.contact_slug` comment: it is now the recorded-slug override the update path feeds, not a planner-drawn pool slug.
  - In `needsFromCounts`, drop the contact slug need (the `mix.page_kinds` loop must skip `entry.page_kind === 'contact'` for the slug-pool need — today it pushes a slug need because contact's route is `default`).
  - In `buildPages`, contact slug resolves as `input.contact_slug ?? 'contact'`; remove `input.contact_slug !== undefined` from the slug-pool skip condition — contact never draws a slug pool now.
  - Check `expectedByKind`: contact no longer appears in slug/page_records needs, so the internal count check must not require it (it already derives from `needsFromCounts`, so it should just work — verify).
- `.claude/skills/_shared/scripts/site-draws.ts`
  - Delete `drawContactSlug`, `contactSlugBlacklist`, `reservedContactSlugs`, `PeerDrawState.contactSlugs`, the `CONTACT_POOL_MISSING`/`CONTACT_POOL_TOO_SMALL` block, and the comment/header mentions of "contact slug" draws. Keep `drawContactPair`, `contactPairBlacklist`, `reservedContactPairs`, `contactPairKeys`, `CONTACT_PAIRS_EXHAUSTED` and the `contactPairs` import.
  - In the per-site loop, resolve the contact slug: `snapshotSitemap` is currently read inside the emitted block — hoist a read of the recorded sitemap (snapshot `tree_root/03-ia/sitemap.json` when `snapshotBySiteId` has one, else `artifact_root/<site>/03-ia/sitemap.json` when it exists) before `generateSitemap`, take `pages.find(p => p.page_kind === 'contact')?.slug`, default `'contact'`, pass it as `contact_slug`. Keep the existing snapshot read for `snapshotSlugs` — reuse it, don't read the file twice.
  - `PeerDrawState` keeps `contactPairKeys`; drop `contactSlugs` and its population.
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts`
  - Remove the D1/D11 contact pool block (`contactPoolSlugs`, `CONTACT_POOL_MISSING`, `CONTACT_POOL_TOO_SMALL`), `PeerPlanState.contactSlugs` and its `peerState` population, `reservedContactSlugs`.
  - Keep the `CONTACT_PAIRS_EXHAUSTED` halt and `contactPairs` import.
  - Update comments that say every pool-dependent draw includes a contact slug (e.g. pass-1 comment, D2/D11 comments).

Do NOT edit tests, docs, fixtures or any file not listed. Do NOT touch `build-pools.ts` or `search-pools-citations.md` (other units own them).

## 5. Do-not, reasons and exceptions

- Do not write or edit tests: planned tests are red until this unit lands; a red planned test is expected, never a signal to edit tests. Return a mismatch if product code cannot satisfy a planned assertion.
- Do not remove `contact_pair` stamping, `contactPairs()`, `CONTACT_PAIRS_EXHAUSTED`, pair blacklists/reservations — the leaf removes only the slug pool.
- Do not delete old pool files or add code that reads them.
- Do not weaken `assertPoolPathsExist` (the slug_pool_dir itself still must exist for other kinds).
- A `contact_slug` input must still be accepted (update path feeds recorded slugs); removing the input is a mismatch, return it instead.
- If the recorded sitemap read duplicates an existing read, reuse it; do not add a second file read.
- Restating: a mismatch returns with evidence rather than changing scope; the exception is a revised brief from A.

## 6. Ordered steps

1. `generate-sitemap.ts`: input comment, `needsFromCounts` contact skip, `buildPages` slug resolution and pool-skip condition. Verify `expectedByKind` no longer expects contact.
2. `site-draws.ts`: delete slug-pool machinery; hoist recorded-sitemap read; feed `contact_slug`; keep pair code.
3. `network-plan.ts`: delete pool gate and peer slug field; keep pair cap; update comments.
4. Typecheck the three files (targeted: `bun x tsc --noEmit .claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts .claude/skills/_shared/scripts/site-draws.ts .claude/skills/arch-plan-satellite-network/scripts/network-plan.ts --skipLibCheck --module esnext --target esnext --moduleResolution bundler --strict false` or the repo's test tsconfig if it resolves).
5. Commit your chunk on the worktree's detached HEAD.

Advisory size: 3 files, under 15 turns.

## 7. Commands

Targeted checks you run (no criterion proofs — those are A's):

- `bun x tsc --noEmit --skipLibCheck --module esnext --target esnext --moduleResolution bundler --strict false .claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` — expect the same result class as on HEAD (import-cycle errors that pre-date your change are not yours; report them).
- Quick smoke (optional, report output): none — A owns the criterion tests.

## 8. Done-when, evidence and report

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

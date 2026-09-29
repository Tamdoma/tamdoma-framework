# Review A — canonical-gates

Base: `17c2d82de9db17824adeaa42f7c846a21c4862bb`
Reviewed head: `c9273fcbd`
Debate: none (`debate: no`), so no positions to reconcile.
Date: 2026-09-29

## Verification evidence (rerun on lane worktree)

- `bun run test:sitemap-shape` → `[PASS] sitemap-shape fixtures verified` (28 cases; each negative case emits its named prefix).
- `node scripts/verify-404.js --self-test` → `[PASS] verify-404 fixtures verified` (11 cases incl. `mixed-case-pass`).
- `bun run test:sitemap-finalizer` → both `[PASS]` lines.
- `bun run hooks:parity` → 17/17 pass; `bun run contracts:verify` → ok (pre-existing warnings only).
- `cmp kit/pattern-build-origin.cjs test/mpa-navigation/build-origin.cjs` → byte-equal.
- `grep -rn "Astro.url.href" test/mpa-navigation/src/` → no matches.
- `bun run test:mpa-navigation` lane log `/tmp/canonical-gates-lane-mpa.log` exists: all 15 gates pass, negative phase emits `HEAD_TAG_MISMATCH` and passes; 5 trace zips present under `test-results/`.
- `bun run lint` fails on this worktree AND on `main` (`12a6bd0a0`, Biome config error + 11 errors). Diff touches zero `.ts` files and no `biome.json`/`package.json`. Pre-existing baseline failure, not attributable.

## Independent checks performed

- `expectedPageUrl` walked against all 16 frozen `pattern-page-url.test.ts` cases by hand (root/nested/`.html`/base/`/docs`-index/collision pairs): matches in every case, imports neither `pageUrl` nor `normalizePathname` (D3).
- `readBuildOrigin` fails closed before any sitemap/head check: missing → `SITEMAP_ORIGIN_MISSING`, bad JSON/empty/invalid-protocol site → `SITEMAP_ORIGIN_MALFORMED`, both naming `kit/README.md "Existing-site canonical repair"` (D2).
- Head extraction is `node-html-parser` scoped to `head`; comment/script tag text ignored — pinned live by `comment-only-noindex` (404) and `head-missing-tag`'s script-embedded tag text (sitemap).
- `sitemap-dirty-loc-tags-repeat` emits `SITEMAP_DIRTY_LOC` with all three tags repeating the dirty loc (D5/AC2).
- `head-cross-page-canonical` (`/about` canonical pointing at `/`) emits `HEAD_TAG_MISMATCH` (Q3 explicit-supplied canonical).
- `verify-404.js` robots check is token-equality after comma-split (`not-noindex` fails, `NoIndex, Follow` passes); tag findings run only after noindex is confirmed — fixtures carry valid noindex so each tag finding surfaces.
- Negative phase in `run.js`: temp copy under `os.tmpdir`, `node_modules` symlinked, layout reverted only in temp, `finally` removes temp; assertion is nonzero exit + `HEAD_TAG_MISMATCH` substring (D10/AC6).
- `verification-gates.json` uses `id` field; `default-404` description updated; `verification-gates.md` :240 bullet, :292 Expect block, report row and Failure Recovery rows all added/consistent; `kit/README.md` repair section matches the finding hint verbatim; `whole-skill-default.md` Phase 2 copy step includes `pattern-build-origin.cjs`.
- `seo-structured-data.md` :252 still accurate (`verify-sitemap.js` fails on sitemap-membership drift).
- Grounding index `docs/reference-index.md` references no changed leaf paths; no `AREA.md` files in diff.

## Fixes

None.

## Nits

N1. Internal inconsistency on nested `index.html`: finalizer `routeForHtml` maps `dist/a/b/index.html` to route `/a/b` (sitemap parity expects loc `site/a/b`), while `expectedPageUrl` derives `site/a/b/index`. Under `build.format: 'file'` Astro never emits that shape and raw `public/` HTML is already blocked by parity, so unreachable today — disclosed in the report. If `build.format` ever changes, the head/loc checks disagree with parity for that file.

N2. `readBuildOrigin` URL-validates `site` but not `base`; a garbage base yields `SITEMAP_DIRTY_LOC`/`HEAD_TAG_MISMATCH` findings instead of `SITEMAP_ORIGIN_MALFORMED`. Gate still fails closed; only the named code differs from D2's "unparseable site/base" wording.

N3. AC7's `bun run lint` exits 1 at baseline on `main` identically (Biome config error). Not introduced here and unrelated to the diff, but the criterion's literal "exit 0" is unmet repo-wide.

## Verdict

`nits` — all done criteria verified on the lane; findings are latent ceilings or pre-existing baseline noise, no defect introduced.

---

## Re-check after check.fix (round 1)

Prior reviewed head: `c9273fcbd`. Repair head: `69daceb70`.

Repair diff is one line in `subroutines/phases/whole-skill-default.md:1484`, replacing the stale `sitemap-shape` report row B flagged (F1) with wording mirroring `verification-gates.md`'s updated row: parseable `dist/.build-origin.json`, dirty-loc coverage, per-route head-tag equality. Verified correct against the new gate behavior.

Swept the rest of `whole-skill-default.md` for sibling stale claims (sitemap-shape, verify-404, noindex, canonical): the remaining references are unrelated uses (`canonical` as "authoritative", layout canonicalUrl guidance at :1037 which matches the merged helper contract).

Earlier findings confirmed: N1-N3 unchanged; the repair touches no code or fixture, so no check rerun. No new defect introduced.

Verdict on repair diff: `ready`.

---

## Merge record

- Rebase: `origin/main` moved from `17c2d82d` to `12a6bd0a0`; clean rebase, no conflicts. Prior reviewed head `69daceb70` → rebased head `8d50d8af8`.
- AKROGON_BASE refreshed to `12a6bd0a015a99cb0120af58116c50a1adb9de94`.
- Checks at rebased head: `hooks:parity` 17/17 pass; `contracts:verify` ok (pre-existing warnings); `hooks:selftest` 1865 pass / 0 fail; `test:sitemap-shape` PASS (28 cases); `verify-404 --self-test` PASS.
- Push: `12a6bd0a0..8d50d8af8 HEAD -> main` fast-forward, confirmed.
- Learnings: N1/N2 recorded as `learnings/history/2026-09-29-dual-derivation-route-shape-divergence.md` and `2026-09-29-partial-record-validation-misroutes-finding.md` plus `LESSONS.md` lines in the registered checkout, left uncommitted for the operator.

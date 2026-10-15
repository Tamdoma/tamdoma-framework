# Merged map: seeds #260 to #268

Main 28d1f011c, 2026-10-15. Tags name the slots whose blind maps hold the line. "Checked" lines were spot-checked by A after the merge.

## 1. Per report

- #260 present, small (A,B,C). copy-verify runs check-writing-pages.ts, which needs a write-content manifest that landing copy never writes. Fix (B,C): the verifier gets a landing-copy route that checks the landing deliverables against `prep/section-sequence.md`, and still fails closed when neither shape is present (C). A's own lean (landing copy writes a one-unit manifest) is dropped: the blueprint separates landing copy from write-content on purpose (`advertising-landing-page.md:1357`, C). Fixture gap: the landing happy spine fixture passes copy-verify without running the checker (A).
- #261 present, small to medium (A,B,C). Hard breaks are always current (`residue-triage.ts:438-439`), acceptance looks at every problem on the key (`advance-phase.ts:216-227`), and the stale test needs a clean window (`:520-528`), so a rerun that ends with accepted residue still counts the old hard break as live (B,C). The plain-phase loop has no superseding check like the manifest path (B,C). `--print-report` lists stale entries (A,C). Fix (A,B,C): one shared rule for admission and close. A hard break is stale only when a later completed attempt on the same handoff, or a newer handoff for the same phase and skill, replaced it. A still-live hard break stays blocking (locked, `phase-outcomes/forks/accepted-residue.md:33`, C).
- #262 present, small (A,B,C). Checked: `verification-gates.json` token-contrast runs on every phase with three alternative paths, and skill-completion already supports a `routes` field (`skill-completion.ts:1100-1111`). Fix (A,C): split token-contrast by route, one tokens path per route (default, satellite, targeted). Trap (B), checked: `verify-token-contrast.ts` `--verify` returns 0 when none of its candidate files exists, so dropping an unbound arg turns the block into a false pass. Each route's gate must require its file. C's companion claim that satellite-tokens-schema runs on every phase is wrong: it is pinned to `phase: per-site-design-system` (checked).
- #263 present, medium (A,B,C). `maxAge: 300, swr: 86400` is set in four places (C lists `add-offer.ts:632` too). Cloudflare Cache API: cache is per data center and stale-while-revalidate is not supported with cache.put (A,B). The seed's "every save purges" is not proven: redirect edits stayed 78 s, settings 30 s, pages without a cache hint never purge (A). Disagreement on the fix: prove purge per edit type, then raise (A,B), or raise to one day now because tags purge on save (C).
- #264 present, small to medium (A,B,C). The adapter emits the raw file route (`adapters.ts:180-197`) against the locked emdash-cms media decision (`emdash-cms/forks/media.md:19`). Checked: crawl-compare requires byte-identical images (`compare.ts:281-283`), so `/_image` output would fail it (C). Checked: plain string image values pass through unchanged (`adapters.ts:197`, B). Fix: emit resized images through the Images binding and change crawl-compare to compare image slot, alt and a valid image response instead of bytes (A,C). B prefers rendering through EmDash's Image component with sizes, not one fixed width. No new decision needed, the lock exists (A,B,C).
- #265 present, small (A,B,C). Parser takes `var(--x)` as a family and also breaks on nested fallbacks with commas (B). Fix: resolve `var()` from the custom properties in the scanned CSS, fail when unresolvable, never skip (A,B,C). B prefers browser-computed families if reusable. Checked: the font checker runs as a plain file script at mockup finalize (`variant-assembler.md:192`) with no browser, so a bounded resolver is the smaller change.
- #266 present (A,B,C). B's live GET was a cache MISS and still 200, so not only cached responses. Checked: Cloudflare's static assets pages say nothing about Range (binding page and overview updated 2026-10-12, limits page 2026-04-23). C's claim that the docs confirm 200 is not in the docs. C's claim that the EmDash worker proxies assets through ASSETS is wrong (no ASSETS in `pattern-emdash-worker.ts`). C's claim that the seed saw failure after go-live is not in the seed. The seed asks that production after go-live also returns 206 (B): go-live has no Worker (`deploy-core.ts:634-641`, B), so a wrapper-only fix cannot meet it. Probe needed: the same MP4 from an assets-only Worker with no wrapper.
- #267 present, small to medium (A,B,C). BOM, no content-type filter, query collisions, fragment throws, fixed crawl command (A,B,C). Fix (A,B,C): use the shared CSV parser (A), keep text/html and application/pdf with a visible count of excluded rows (B), strip ordinary `#anchor` fragments. Hashbang routes like `#!/~/cart` are app routes, not anchors, and need an explicit rule (B). Pass the crawl profile through (A,B,C). C says technical-audit-v1 is the JS-rendering profile. Not shown: its doc says it enables structured-data extraction (`integrations/seo-spider/docs/spider-config.md:88`). LOW CONFIDENCE. Concurrent runs: the inventory reads a mutable `latest.json` after its own pull (`:146`) and could pick another run's crawl (B).
- #268 mostly old stock (A,B,C). Fixture installs already go to OS temp via `fixture-install/index.mjs` (B,C). A's "no installer found" was wrong. hooks:selftest already fails on new ignored files in the checkout (`run-with-checkout-guard.ts`, C). proof-34b lanes still live under the checkout `.temp` and are swept only when abandoned (`run-with-checkout-guard.ts:127`, A checked). The seed's newest entry is 2026-10-13, after worktree-isolation merged. Disagreement: close as delivered (C), or one fresh run first and reopen only a writer that still leaves files (B), or a new chart (A, withdrawn).

## 2. Grouping

Agreed:
- G1 blueprint-walk takes #260 (A,B,C).
- G2 walk-resume takes #261 and #262 (A,B,C).

Disputed:
- G3 #263 and #264: one new EmDash speed chart (A,C), or #263 new chart and #264 a repair follow-up of locked emdash-cms media (B). C also offers emdash-convert-fit, whose destination is conversion safety, not runtime speed.
- G4 #265: check-accuracy, whose destination is "checks report only real defects" (A,C), or a new font chart (B).
- G5 #266: workers-deploy-run (A,C), or a new media byte-range chart, since production after go-live is outside a review-deploy fix (B).
- G6 #267: new redirect-inventory chart (A,B), or check-accuracy (C).
- G7 #268: close now (C), fresh run then close or reopen one writer (B).

## 3. Forks for the charts

- K1 #263 cache lifetime: purge proof per edit type then raise (A,B), or raise now (C).
- K2 #266 delivery: Range in the wrapper plus a production answer, or skip the Worker for media. Decided by the assets-only probe (A,B,C).
- K3 #267 hashbang rows and profile choice (B, A).
- K4 #264 component vs URL rewrite (B vs A,C).

## 4. Pitfalls

- P1 Fixtures supplying what real runs lack (#260 spine fixture, #262 test supplies the key) (A).
- P2 A false pass when a gate finds no file (#262) (B).
- P3 Two code paths judging the same failed record differently (#261) (A,B,C).
- P4 Stale pages after a longer cache (#263) (A,B).
- P5 Buffering whole videos in Worker memory for a Range slice (#266) (B,C).
- P6 Silent normalization hiding rows (#267) (B).
- P7 A cleanup deleting files a live run holds (#268) (A,B).

## 5. Order (A,B,C)

1. walk-resume (#261, #262) and blueprint-walk (#260).
2. #265 and #267.
3. #264, #263 after purge proof, #266 after its probe.
4. #268 last.

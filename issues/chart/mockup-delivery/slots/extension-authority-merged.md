# extension-authority merged round (A + B)

Sources: slots/extension-authority-A.md, slots/extension-authority-B.md. HEAD framework 09f8b8047, Lens 84f6433a3.

Evidence (A,B): Lens MOCKUP_CONTENT_TYPES (mockupPath.ts:5-23) is the real upload gate and MIME source (mockups.ts:85-90,156-158) and serve fallback (mockups/src/index.ts:120-131), published as openapi x-allowed-extensions with a drift test (v1-openapi-drift.test.ts:50-55). Framework transport list integrations/lens/shared.ts:576-581 blocks .mp4 before Lens (#129). Producer prose copies: contracts.md:44,75, variant-planner.md:207, variant-builder.md:84, README:141. review-variants.mjs:46 bans .ttf against every other list (A,B). MIME maps static-http.mjs:12-19 and verify-variant-parity.ts:37-42 type files but do not admit them (B). Font gate check-font-delivery.ts:35 and photo copier media-asset-preparation.md:142-149 are domain rules and stay separate (A,B). Effective Lens size limit is env (wrangler.toml:29,63) and not machine-readable (A,B).

## Q1 · Who owns the list of file types a mockup may publish?
- 1a (recommended, A,B) Lens owns the type-to-MIME map. Framework has one local copy that upload pre-validation, mockup MIME maps, review-variants and producer prompts all read; prose points to it. The .ttf ban in review-variants is removed; font gate and photo copier keep their own rules. Cost: a new type needs a Lens change then a framework copy update.
- 1b (B) Framework owns it and Lens consumes it. Cost: Lens deploys wait on framework releases.
- 1c (A,B) Patch each list. Cost: next type repeats #129; .ttf conflict survives.

## Q2 · How does a pinned framework release get Lens's list?
- 2a (recommended, A,B) A checked-in framework copy (one .ts module) recording the Lens revision it came from. Consumers get it with normal framework updates. Local design work never needs Lens online.
  - (A,B after rebuttal F1) A framework release check compares the copy's extension/MIME content with the Lens source at its recorded revision, fetched explicitly (never a neighboring checkout). Needed because Q3 allows extra Lens types, so a copy missing .mp4 would pass Q3 while local work still rejects video (shared.ts:576-578 vs mockupPath.ts:18-19 at HEAD).
- 2b (B) A versioned shared package pinned by both repos. Cost: Lens's package is private:true workspace source (packages/shared/package.json:2-10); needs a publish channel, access and lockfile work.
- 2c (A,B) Fetch Lens's live list every time. Cost: offline design breaks; same framework release behaves differently after a Lens deploy; fetch failure must stop work.

## Q3 · Does publish check the live Lens before uploading?
- 3a (recommended, A,B) Extend Lens /v1/schema with the type map and effective numeric limits (per-file from env, batch constants). Doctor and the upload command check the live Lens supports everything the framework copy needs (extra types or bigger limits are fine) before any upload or prune. Too-small support names the missing type, MIME or capacity and says deploy Lens first. A failed, denied or malformed discovery request names URL, status and response, leaves support unknown and asks to repair access or the response (B rebuttal F2). Both stop before any upload. Existing discovery fields kept for older doctors. Lens's validator stays final; an upload failure never prunes.
- 3b (B) Rely on deploy order and let Lens reject at upload. Cost: a batch may land before a later one is rejected, leaving the mirror half-changed.

Pitfalls (A,B): compare supported subset, not exact equality, order or "v1". Extra Lens types never widen what the framework produces. A failed check never lowers quality, swaps hosting or prunes. Domain rules (fonts, photo sources) stay separate.

Pending proof (B): read-only GET of production /v1/schema returned HTTP 403 on 2026-10-06 with integrations/lens/config.yaml:21. Discovery access with the real consumer identity must be established and proven before handoff.

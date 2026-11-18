# Final-shape check, round 2: site-output-signal, slot D

Checked 2026-11-18 against head. Paths are relative to the framework root. Round-2 text only.

Verdicts: Q1 holds. Q2 two defects. Q3 two defects. Q4 holds.

## Q1 hero-photo-width: holds

- `photoImg` is the only photo `<img>` emitter. The other `<img>` sites in the renderer scripts are `site-logo` (`.claude/skills/dev-render-satellite/scripts/site-package-render.ts:722,768,839,915`; `render-page.ts:237`, grep 2026-11-18). So the stated scope is the whole `<img>` photo surface.
- `max-width: min(100%, <W>px); max-height: <H>px` and both `sizes` forms are plain CSS and HTML. The proof runs in the Playwright setup this skill already uses.

## Q2 consent-ad-signals: two defects

**D2.1. The named proof runs against a stubbed browser, so the fixtures would not prove page behaviour.**
- Line: "`verify-script-execution.js`, which already runs built scripts, clicks accept and reject, reloads with each stored value, and reads the queued consent commands, with one good and one broken built fixture for: accept with ads on, reject, scope change, legacy `'granted'`."
- Why it breaks: the script drives a real browser only through the `blepsis` adapter (`.claude/skills/dev-build-astro/scripts/verify-script-execution.js:85`). Its fixture self-test replaces that adapter with a stub and asserts the op sequence and the spawn name (`:640-657` cases with `ops: ['navigate', 'grant_click', …]`, `:727-735` "adapter spawn file is … expected blepsis"). In that self-test no page script runs. A broken banner fixture that promotes legacy `'granted'` to ad consent would pass, because the stub returns whatever the case declares. The four cases would be literal pins of an op list (lock 4a), not one good and one broken behaviour.
- Smallest repair: the four fixture cases run in a real browser. Playwright with Chromium is already a repo test dependency (`package.json:20-24`). The fixture test loads the built fixture page, clicks, reloads with the seeded stored value and reads `dataLayer`. `verify-script-execution.js` keeps the same steps for real builds at the post-build gate, where the adapter is real.

**D2.2. Reject has no locator at head.**
- Line: "clicks accept and reject".
- Why it breaks: the only banner marker is `[data-consent-accept]` (`verify-script-execution.js:453`, `verify-consent-lifecycle.js:200-202`). `data-consent-reject` appears nowhere in dev-build-astro outside test names (grep, zero hits in `consent-lifecycle.md` and both verifiers). The banner is model-written, so the reject control has no stable selector, and every installed site lacks one.
- Smallest repair: `consent-lifecycle.md` adds `[data-consent-reject]` to the banner contract beside the accept marker. The reject step, like the restore step, runs only when `ad_signals: true`, so installed ads-off sites are not failed for a missing marker (lock 5a).

Low confidence, not counted: "`ad_signals: true` makes `consent.required` true, as `clarityRisk` does". `clarityRisk` exists only in `.claude/skills/arch-create-analytics-config/test/run-fixtures.ts` (grep). The live derivation is prose in `subroutines/prep/analyze-requirements.md:253-263`. The fork already states this mirror limit, so I do not count it.

## Q3 headers-cache-region: two defects

**D3.1. Replacing the old `/*` block whole can drop a hand-added header without a word.**
- Line: "the `/*` rule holding a `Content-Security-Policy` line and the workers.dev rule are the old generated blocks and are replaced whole."
- Why it breaks: an operator who added a header by hand had only the generated `/*` block to put it in. The old writer emitted exactly the CSP line plus the merged security headers (`.claude/skills/_shared/libraries/csp/scripts/write-policy.ts:432-451`). Any other header name in that block is hand-written, and shape adoption deletes it silently. The seed's file lists `Permissions-Policy` in its `/*` block, and that name is neither a baseline header nor in the config schema (grep of `write-policy.ts` and `config-schema.yaml`, zero hits). Low confidence on where that line came from: it may come from that site's `security.headers`.
- Smallest repair: on adoption, a header name in the old `/*` block that the new region does not render is treated as "cannot be classified". The writer exits and names the line, under the rule the Taken text already has for that case.

**D3.2. The foreign `/*` refusal covers set but not detach.**
- Line: "a foreign `/*` rule setting any header the region sets".
- Why it breaks: the Cache-Control refusal says "sets or detaches", this one says "setting". A foreign `/*` rule after the region with `! Content-Security-Policy` or `! Strict-Transport-Security` removes the region's header on every path. Cloudflare applies detach to headers that earlier rules added (https://developers.cloudflare.com/workers/static-assets/headers/, updated 2026-11-12, read 2026-11-18). The freshness check compares the region only, so it passes.
- Smallest repair: the line reads "setting or detaching". A detach on a narrower foreign path stays allowed, since that is the operator's choice for that path.

Holds otherwise. No framework text or script places files in `public/_assets/` (grep outside tests, zero hits), so that refusal cannot fail a correct build.

## Q4 pagespeed-lcp-diagnosis: holds

- Both halves are located by item type in the committed recording, and a derived copy without the `node` item is a script-only fixture.
- No recording, paid call or live write is touched.

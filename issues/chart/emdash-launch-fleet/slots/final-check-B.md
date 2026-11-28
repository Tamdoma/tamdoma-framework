# Final-shape check B: emdash-launch-fleet

Tier **BT** = read or run on main 7197f08c06 on 2026-11-28.

1. **ok.** The decode covers all eight callers, including three the item does not list (BT `.claude/skills/dev-build-emdash/scripts/spine.ts:572,613,628`). Fail-fast matches the existing test (BT `test/first-boot.test.ts:812-817`).

2. **Two defects.**
   - **The markdown condition cannot be read from the schema.** The seed's field types are `string`, `text`, `json`, `select`, `boolean`, `blocks`, `object`, `array` and `repeater`. None is markdown or portable text.
     - Evidence: BT `grep -o 'type: "…"' scripts/build-seed.ts`. BT `.claude/skills/dev-build-astro/test/emdash-kit/site/seed/seed.json`, block type `body_prose`, has fields `heading` and `content`, both `type: "text"`.
     - Consequence: "only when that field is markdown or portable text" is never true, so the table, nested list and link values are never written on any site, or the leaf invents a heuristic.
     - The split is also not needed. The six needles are plain substrings with no escapable characters (`Col1`, `Nested 1a`, `/about`, the unicode and line values), and both reads use `includes` (BT `scripts/verify-first-boot.ts:964-970,1030-1036`). They pass whether the field renders as markdown or plain text. Write all six always and drop the condition.
     - "Renders as visible text" is also not in the schema. The served read at `:1030-1036` already proves it. If the chosen field is not rendered, the check fails with "served round-trip missing", which is the right signal.
   - **The served URL is hard-coded to the pages pattern.** The item removes the `pages` literal from the API calls but does not name the served read.
     - Evidence: BT `verify-first-boot.ts:1027` fetches `base + "/" + slug`. Collections carry their own `urlPattern` (BT the same seed.json, `pages` has `"/{slug}"`).
     - Consequence: on a site whose home collection has another pattern, the entry is created and published, then the served read answers 404 and check 5 still fails. That is the case #908 reports (no `pages` collection).
     - Ask: the served URL comes from the collection's `urlPattern` in the seed.

3. **ok.**

4. **ok, with one limit to state in the leaf.** "Every fleet script" at the script boundary needs a recording stub Wrangler in the fixture's `website/`, as `test/wrangler-pin.test.ts:72-94` already builds roots. `health-site.ts` and `run-setup.ts` call the live site and the Cloudflare REST client around their Wrangler calls (BT `admin-emdash-fleet/scripts/health-site.ts:133-141`, `run-setup.ts:113`). If the leaf does not say those are faked, the test either reaches Cloudflare or is weakened to a helper test, which is the gap #197 left.

5. **ok.** The pin claim holds: BT `git log -- .claude/skills/dev-build-astro/kit/emdash/pattern-package.emdash.json` shows one commit, cb905b04c1 2026-09-30, and line 4 is `"emdash": "1.0.1"`. The route file exists (BT `node_modules/emdash/src/astro/routes/api/health.ts`).

6. **ok.**

7. **ok.**

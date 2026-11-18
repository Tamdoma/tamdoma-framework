# Cheapest combination and profile seeding: slot C

## Q1. Combination (12 phrases, one office)

1. **SERP lists: blepsis headed browser, script-driven, no model** (D's merged design): a Bash loop over the job file, fixed `eval` JS, stdout redirected to JSON. No retyping, no character cap, no hook change (pattern: `connectors/browser-automation`). Seeded profile per Q2. Unmeasured for this exact loop; D estimates about 2 min, $0.
2. **Competitor marking: smart model only**, once per client, from host, path, title and pack, before any content fetch (merged agreement).
3. **Page content: existing DataForSEO `content-parsing` command.** P28: $0.00015 per page, 21 s for 8, full markdown and headings, read 4 pages the browser could not. About $0.004 for 30 pages. Empty returns stay missing unless the classifier names the page key; only then a Haiku browser read.
4. **Search volume: planned thin DataForSEO `search-volume` command**, $0.09 per office area (P17). No substitute exists.
5. **GBP facts: existing `business-info`**, $0.0054 per office (taken).
6. **Totals:** about $0.10 API per office, 2-3 min machine time, plus classifier reading. **Haiku does nothing routine**; only repair when fixed JS returns empty on a changed layout. Routine Haiku extraction ($0.04 SERP, $0.133 content, slower, capped) loses on every measured axis.

## Q2. Profile seeding in blepsis

7. **Pointing blepsis at the live profile cannot work.** Chrome's rule: from Chrome 136, `--remote-debugging-port` "will no longer be respected if attempting to debug the default Chrome data directory"; it must point to a non-standard `--user-data-dir` (developer.chrome.com/blog/remote-debugging-port, 2025-03-17). The running Chrome also holds the profile lock and its SQLite files are hot.
8. **The variable names a seed source; seeding copies into blepsis's own profile.** A new env var beside `CDP_PROFILE_DIR` (`scripts/cdp-core.mjs`, `resolveProfileDir`) points at one source profile folder. A new `blepsis seed-profile` command follows `blepsis migrate` (checks first, refuses while in use): refuses while source Chrome or a blepsis browser runs, then copies into the target user-data-dir, made 0700 as `launchBrowser` does: `Local State` from the source root, and into target `Default/` only `Cookies` and `Preferences`.
9. **Never copied:** `Login Data` (passwords), `Web Data` (payment cards), lock files, `Sessions`, caches, downloads, extension storage.
10. **Cookie decryption decides where this works.** The key sits in a system wallet on Linux and the Keychain on macOS (Google Security Blog, 2024-07-30, https://security.googleblog.com/2024/07/improving-security-of-chrome-cookies-on.html). Same machine and OS user: copied `Local State` plus `Cookies` generally decrypt on Linux/macOS (macOS may prompt once; only the person clicks). Windows: App-Bound Encryption binds the key to app identity and machine, and a non-standard directory uses a different key, so copied cookies should be expected **not** to decrypt. Windows fallback: sign in once by hand in the blepsis profile; it seasons itself.
11. **Re-seed** when signed out, when the consent wall returns, or after a few weeks. Manual only, overwrites only the blepsis profile, never a background sync. **Colleagues:** each sets the variable on their own machine; the copy never leaves it or enters a repo (it lives under `~/.blepsis/runtime/`).

## Q3. Signed-in profile: risks and stop rules

12. Automated queries attach to the **Google account**, not just the IP: CAPTCHA escalation, possible temporary search block, and queries stored in Web & App Activity, personalizing later results away from a fresh searcher's. Machine-generated queries breach Google's terms (merged, B); small scale is the accepted mitigation. Seed a real secondary work profile, not the primary account.
13. Stop rules from the merged agreement, plus: first `/sorry` or CAPTCHA stops all Google reads for the run and that profile rests until the operator looks; only the operator solves CAPTCHAs; one tab, sequential, about 12-25 searches per client, saved reads reused; CAPTCHAs on separate days retire that profile from reads instead of pushing harder.

## Q4. Smallest proofs

14. **Seeding:** one headed launch, one located query. Pass: signed-in session present (cookies decrypted), no consent wall, at least 7 of 8 organic hosts match the operator typing the same query. On Windows this same check proves or kills the manual sign-in fallback.
15. **Combination:** one office, 3 phrases, full pipeline, time and cost logged. Pass: blepsis lists hit point 14's bar, and `content-parsing` headings for 2 competitor pages match the browser view. Either failure falls back locally without redesigning the rest.

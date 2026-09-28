# Review B: rendered-variant-review

Base: `661df5789552efe4c667a80e4c3f3c1f42072e3c`
Reviewed head: `f0afb4905`
Verdict: `fix`

No AREA.md files in the diff. No peer contact (blind review).

## Verification evidence

- Live op checks in real headless Chromium 153: `emulate_media` toggles `matchMedia('(prefers-reduced-motion: reduce)')` true/false; `set_script_enabled` proven by the passing `js-off-hidden` self-test case; `scroll` unchanged and working (scrollY 0 → 500); CLI help/`NEEDS_TARGET`/adapter gating confirmed for all three new ops.
- Ran: `browser-core:test` (184 pass, 0 fail), `test:variant-review` (10/10), `test:audit-design-impeccable` (25 PASS), `test:lens-connector` (51/51), `check-review-summary.ts --self-test` (8/8), `audit-routes.test.ts` (3/3), literal criterion-18 handoff command (2 handoffs), `check-batch-reads` pass + missing-`path` fail, `skills:scan` (0 findings), `contracts:verify` (ok), `hooks:verify` (green).
- Diff-checked: whole-skill-default matches original Process except the required route-log line; five taste rule IDs exist in the contract INDEX; gallery defaults to `<variants_dir>/index.html` so staging flow is coherent; `listVariantFiles` is top-level-only; no upload/network/Lens simulation in new fixtures (exclusions hold); blueprint/assembler/batch/package diffs match the plan exactly.

## Fixes

### F1: `wheel` op hangs instead of scrolling (criterion 2)

`wheel <target> <dx> <dy>` times out after 15s with `cdp_timeout` on `Input.dispatchMouseEvent`, on both `about:blank` and a real loopback HTTP page. Raw WebSocket CDP with the same payload also never responds, while `mouseMoved` on the same target answers instantly, so the hang is the `mouseWheel` dispatch itself in this Chromium (153 headless), not the daemon or the page. The unit test only pins `normalizeWheel` arg validation, so no test catches this.

Suggested repair: switch `wheelStr` to `Input.synthesizeScrollGesture` (the CDP scroll API) or another mechanism verified live, and add a live wheel assertion (scrollY changes) to the browser-core tests or the review self-test.

### F2: `failed_requests` leaks across variants (criterion 5)

`run()` passes one shared server `requests` log to every `reviewVariant` call and never resets it. Reproduced: variant-01 references missing `gone.png`, variant-02 references nothing, yet both `variant-01.json` and `variant-02.json` list `http://127.0.0.1:<port>/gone.png` in `failed_requests`. Each single-variant fixture passes, so the self-test cannot catch this.

Suggested repair: clear or slice the request log per variant (e.g. record `requests.length` before `navigate`, use only later entries), and add a two-variant self-test case asserting the clean variant's `failed_requests` is empty.

### F3: evidence check order masks a missing summary (criterion 22)

`check-review-evidence.ts` checks "no variant HTML" before summary existence, so a missing summary combined with an empty staged set ends `HALT: REVIEW_EVIDENCE_STALE`, but the criterion says a missing summary ends `HALT: REVIEW_EVIDENCE_MISSING`.

Suggested repair: move the summary existence/readability check above the no-variant-HTML check; keep STALE for the no-HTML case when a summary exists.

## Nits

### N1: `failed_requests` embeds the ephemeral loopback port

Server-logged failures record `http://127.0.0.1:<random-port>/<path>`, so evidence is never byte-stable across runs. Reason: hurts diffability of review artifacts. Recording the path (or a stable host token) would keep P1 judgment identical while making evidence comparable.

## Unverified criteria

None. Every other done-criterion (1, 3-21, 23-25) is verified with the evidence above.

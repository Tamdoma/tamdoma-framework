# Intake: capture-load-wait

## Scope

framework: the unchanged-output capture in dev-cf-workers-deploy finishes each page visit on a signal that does not depend on host load, so `test:cf-workers-deploy` stops failing merge verifies intermittently. One destination (framework).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#470
- Operator: door pane wA:pMT, 2026-10-28T11:37Z

## Source: Tamdoma/tamdoma-framework#470

# test:cf-workers-deploy intermittently times out on waitForLoadState("networkidle") in unchanged-output.ts:677, forcing 21-min merge verify retries

Source: Tamdoma/tamdoma-framework#470
URL: https://github.com/Tamdoma/tamdoma-framework/issues/470

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

Merge verify (`bun run framework:verify`) went red in `test:cf-workers-deploy` on a leaf with no deploy changes. The failure was `(fail) join prep keeps wrangler.jsonc and hub fields byte-identical and records the candidate [34766.38ms]` (567 pass, 1 fail). The cause was `page.waitForLoadState("networkidle", { timeout: 30_000 })` timing out after DOMContentLoaded and load had already fired. An unchanged-head retry passed all 568 tests.

The same timeout at the same line has hit an earlier merge, on a different test: `join prep reads the branch head as live commit when none is recorded` (`deploy-core.test.ts:8087`), recorded in `issues/closed/satellite-homepage-design/home-display-copy/review-B.md:201`.

## Location

- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts:677` (capture navigate loop, per viewport width)
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (join prep tests)
- `package.json` `test:cf-workers-deploy`, run inside `framework:verify:core`

## Reproduction

Intermittent. It was seen in 2 merge verifies:

1. Today, leaf chain-evidence-capture, attempt `11246bd9-3228-44d9-8f3a-3b34767bddf9`, log `issues/open/merge-verify-time/chain-evidence-capture/implementation/check-verify-1793184788378-3867299.log`. The retry, run `f0c24d45-9851-4700-a205-bdb4bf236ad1`, was green.
2. Earlier, leaf home-display-copy, retry run `8de55f10-6c48-438e-9c4b-a8a1620fcc7d`.

The exact frequency was not provided. Both times the full parallel verify was running, which loads the host.

## Expected behavior

The capture should finish deterministically once the fixture page has loaded, and should not depend on 500 ms of network quiet arriving within 30 s while the host is loaded.

## Urgency

Each occurrence costs a full merge verify retry of about 21 min (see #456) on a serial merge lane, delaying every queued leaf. The known workaround is the merge seat's unchanged-head retry.

## Suspected cause

`networkidle` needs no network activity for 500 ms. Under the parallel verify the fixture server or page may keep a request open or keep firing requests long enough to miss the 30 s window, even though load already fired. The capture waits for networkidle at each width in `WIDTHS`, so the chance of missing the window rises with every width. Not confirmed: no trace of the requests still open at the timeout was captured.

Whose view: agent (watch operator).

Files read: `unchanged-output.ts` lines 650-700, `package.json:52`, the verify log excerpt above and `home-display-copy/review-B.md:198-209`.

Not inspected: the fixture server in `deploy-core.test.ts` that the capture loads, and whether it holds a long-lived or repeating request. A request trace at the timeout would confirm or disprove this.

Related reports: #456 (verify duration, which makes each retry cost 21 min). Searches of Tamdoma/tamdoma-framework for "networkidle unchanged-output" and "cf-workers-deploy flaky" (all states, limit 10) found nothing.

## Source: operator 2026-10-28T11:37Z

There's another issue (#470)  that was just pulled. Do the same charting process (autopilot with both consultants).

## Agent findings

- F1 `captureRoute` (unchanged-output.ts) installs `context.route("**/*")` and fulfills every local-origin request from disk when `diskRoot` is set (`LOCAL_ORIGIN` 192.0.2.1); other origins go through `route.fetch({ maxRedirects: 0, timeout: 0 })`. Join prep captures in dist mode (deploy-core.ts `captureSite({ distDir })` for live and candidate).
- F2 The join fixture `test/fixtures/unchanged-output/01-clean-added-offer` references only local paths: site.css, main.js, hero-400/1400.png, promo.png; `main.js` fetches `/assets/shared.json` and sets `data-loaded`. No outside request.
- F3 Each route visit runs `goto(url, { waitUntil: "commit" })` then `waitForLoadState("networkidle", { timeout: 30_000 })`, once per width in `WIDTHS` (390, 1440), each route in its own browser context.
- F4 Playwright docs (page.waitForLoadState, page.goto `waitUntil`): `'networkidle'` is marked DISCOURAGED, "wait until there are no network connections for at least 500 ms. Don't use this method for testing, rely on web assertions to assess readiness instead." (confirmed in installed playwright-core 1.63.0 `types/types.d.ts`, 2026-10-28).
- F5 `test:cf-workers-deploy` took 150.3 s in the 2026-10-28 merge log, off the critical lane today; each flake still costs a full merge verify retry.

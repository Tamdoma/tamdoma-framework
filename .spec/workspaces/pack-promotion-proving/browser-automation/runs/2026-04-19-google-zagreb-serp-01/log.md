# Local Business Competitor Search Dry Run

## Capture summary

- Run id: `2026-04-19-google-zagreb-serp-01`
- Date: 2026-04-19
- Browser state: isolated non-logged-in Chrome profile launched only for
  this capture
- Chrome flags: `--remote-debugging-port=0`,
  `--remote-debugging-address=127.0.0.1`,
  `--disable-blink-features=AutomationControlled`,
  `--no-first-run`, `--no-default-browser-check`
- Intended client coordinates: Austin, Texas (`30.2672`, `-97.7431`)

## Procedure

This issue does not implement an executable pack-invocation runtime, so
the capture was executed by driving `browser-core` directly in the same
logical order as the pack:

1. Open isolated Chrome.
2. Apply `set_geolocation`.
3. Navigate to `https://www.google.com/`.
4. Focus the search textarea.
5. Type `pizza restaurant near me`.
6. Click `input[name='btnK']`.
7. Capture `snapshot`.
8. Capture `html` for `#search`.

One manual adapter note: raw `browser-core type` inserts text into the
currently focused element, so the capture added the focus click before
typing. The pack manifest still records the logical pack ops only.

## Observations

- Final URL:
  `https://www.google.com/search?q=pizza+restaurant+near+me&sca_esv=f6913a6b03d5cca2&source=hp&ei=t5HkaaDrBNuIxc8P7NawsAY&iflsig=AFdpzrgAAAAAaeSfx7ecIiQf-s9xMO5aRc-k4Z9ZXf-E&ved=0ahUKEwjgor-Dv_mTAxVbRPEDHWwrDGYQ4dUDCBg&oq=pizza+restaurant+near+me&gs_lp=Egdnd3Mtd2l6IhhwaXp6YSByZXN0YXVyYW50IG5lYXIgbWUyChAAGAMYjwEY6gIyChAAGAMYjwEY6gIyChAuGAMYjwEY6gIyChAuGAMYjwEY6gIyChAAGAMYjwEY6gIyChAAGAMYjwEY6gIyChAuGAMYjwEY6gIyChAAGAMYjwEY6gIyChAAGAMYjwEY6gIyChAAGAMYjwEY6gJImwJQjgFYjgFwAXgAkAEAmAE0oAE0qgEBMbgBDMgBAPgBAZgCAaACBKgCCpgDBPEFf4ZQlel5ttaSBwExoAfxBbIHALgHAMIHAzItMcgHA4AIAQ&sclient=gws-wiz&sei=uJHkaZmyGvKH7NYPt8Pn8Qo`
- `#search` existed and produced a real SERP HTML dump.
- The returned results localized to Zagreb rather than Austin despite
  the configured coordinates. This is dated candidate-stage evidence
  that Google search behavior still appears to lean on operator locale
  and/or network context, not just the browser geolocation override.
- No captcha or `sorry` interstitial appeared in this non-headless run.

## Artifacts

- `artifacts/results_snapshot.json` - accessibility-tree snapshot stored
  as JSON with capture metadata plus raw snapshot text
- `artifacts/results_html.html` - raw HTML of the `#search` results
  container

## Manual validation note

The current browser-core unit harness does not include a CDP-level
assertion proving page-visible geolocation consumption, so this dry run
is recorded as manual evidence rather than as a deterministic automated
assertion.

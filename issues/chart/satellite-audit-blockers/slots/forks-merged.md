# Fork notes merged (A, B), 2026-10-19

Sources: [forks-A](forks-A.md), [forks-B](forks-B.md).

## overlap-threshold Q1 (#306)

- Pick (A,B): 0.3 replaces the pending marker as an explicit policy. In-flight configs keep the raw marker (hash untouched) and the audit resolves it to 0.3 at the overlap gate; explicit numbers are kept; examples and schema default ship 0.3; the output records the effective threshold and that the default policy was used. Blocking authority stays. Cost: 0.3 is the reporter's working value, not calibrated; the quickref "calibration required, no hidden runtime fallbacks" rule is replaced, with its workflow text updated in the same change (B).
- Where 0.3 lives: the audit reads the config schema's `default` so there is one definition (A). B names no location; B requires the policy to be versioned.
- Per-site mode stops halting on the field (A); B: removing the preflight halt alone is unsafe because `:1858` does `Number(...)` on the marker (NaN), so the gate itself must resolve it (B).
- Rejected (A,B): advisory (contradicts Q11 blocking authority); calibration phase or config edits (breaks binding, `network-plan.ts:532`, `init.ts:141`, `audit-core.ts:1682`); numeric defaults alone (strands in-flight networks).
- Pitfalls: two copies drift (one definition, A); gate never exercised at threshold 1 (marker config with a pair above 0.3 must halt, numeric config kept, A,B); other pending thresholds keep their own rules (B).
- Open (B): the 0.3 policy needs a recorded decision. Under autopilot this is A's pick, recorded as such.

## audit-repairs

- Q1 (A,B): minimum. Home plus every emitted kind, then deterministic extras up to the configured count, capped by available pages; preflight refusal removed. B adds: the selector also feeds contrast/capture consumers, keep their sample consistent; test count above available pages.
- Q2 (A,B): sitemap `noindex` intent exempts only the seo floor; other floors stay; accidental noindex (meta without flag) fails. B adds: rendered robots must match the intent, so a flagged page missing its meta fails; generated 404 follows the renderer rule (`render-page.ts:448`). Evidence: Lighthouse is-crawlable audit (developer.chrome.com/docs/lighthouse/seo/is-crawlable, B, 2026-10-19). A adds: key the flag by the same slug the drift check uses (`:1297`).
- Q3 (A,B): one shared effective-site rule (city override plus inherited region) used by writer and audit. B notes the planner has its own copy too (`network-plan.ts:183`) beside `site-draws.ts:145` (A); extract the smallest shared rule and update callers. Tests assert expected bindings independently: inherited region, explicit region, city override, tampering (B).
- Split (A,B): one issue, one leaf; no dependency.
- Proof (A,B): one real Lighthouse run of indexable and noindex pages through `runLighthouse`'s command form, recorded. B: Lighthouse and exiftool are absent on this machine's PATH, so availability is unproven.

## Differences

- Schema default as the single location (A) vs unspecified (B).
- Render-agreement check for noindex (B only).
- Planner's second effective-site copy (B only).

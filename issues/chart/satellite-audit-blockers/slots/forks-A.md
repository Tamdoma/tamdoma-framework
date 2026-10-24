# Fork notes, slot A (2026-10-19, HEAD c71f316ec)

Written before reading forks-B.md. Evidence is better-than-training (inspected code) unless marked.

## overlap-threshold Q1

- Pick: the placeholder stops being a halt. One default value (0.3) is defined once, in the config schema's `default`, and the audit reads that schema default when the config holds the placeholder, so in-flight configs work without an edit. The comparison output already records the threshold per pair (`pair()`, `audit-core.ts:1866`); add a marker that the schema default was used. Shipped examples carry 0.3. Per-site mode stops checking the field (only the network step uses it, `:1858`). Cost: 0.3 is the reporter's working value, not a calibrated one; quickref's "no hidden runtime fallbacks" line is replaced by "visible default, recorded in output".
- Rejected: advisory on placeholder (removes the content gate's blocking authority that Q11 kept, `quality-proof.md:29`); a calibration phase (needs a config edit after init, which breaks binding, `network-plan.ts:525-533`, or a corpus nobody has); config-only default (misses every in-flight network, X1).
- Pitfalls: two copies of 0.3 drift (removed by reading the schema default, one definition); fixtures at threshold 1 never exercise the gate (removed by a done-criterion running the placeholder config against a near-copy pair that must fail and a distinct pair that must pass).
- Question not asked: none.

## audit-repairs

- Q1 pick: minimum. Sample = every present kind first, then fill to the configured size (`:892-905`); preflight refusal at `:364-365` removed. Rejected: hard budget (contradicts Q10 one-page-per-kind and can never pass on 6-7 kinds with the default 5). Cost: up to two extra Lighthouse runs per site.
- Q2 pick: sitemap `noindex` flag, seo floor only. The renderer writes the meta from that flag (`render-page.ts:50,448`), so the flag is intent and a stray meta without the flag still fails. Rejected: robots meta (accidental noindex passes silently); lower floor (weakens every page). Pitfall: sampled-page drift check compares slugs (`:1297`), so the flag lookup must key by the same slug.
- Q3 pick: the writer's rule. Export the effective-site geography from `_shared/scripts/site-draws.ts:145-159` and call it in `identityBindingFor`. This also fixes the overridden `target_city` divergence (`:1683` raw target_city vs override at `site-draws.ts:152`). Rejected: region-only local fix (second false mismatch on overridden cities; two rule copies).
- Split: one issue, one leaf. All four repairs sit in `audit-core.ts` preflight and checks; parallel leaves would each run a full lifecycle for a few lines and would conflict in the same functions. No dependency.
- External operations: Lighthouse CLI is already called by `runLighthouse`; the noindex criterion needs one recorded real Lighthouse run of a noindex page (recorded-output rule), not a mocked score. No outside accounts.

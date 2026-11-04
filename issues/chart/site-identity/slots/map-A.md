# Map A: site-identity (written before reading map-B/map-C)

Evidence tier: better-than-training, inspected 2026-11-01 in /home/ivan/Work/infra/tamdoma/framework.

## Fork 1: fixture names and recordings

Facts:
- Main fixture network draws persona fresh every run (run-fixture-network.ts:1278-1294, per-site-persona `script real`). Control config working_titles all pass the persona rule and carry no override (fixture-network/control/satellite-network-config.json:163,195,211,227).
- Content weave is replayed (`per-site-content-weave` model recorded, run-fixture-network.ts:1298; README :27,60). Recorded chrome.json bodies carry today's drawn names as literal text (sites/site-3/04-content/chrome.json not_found "Careful Atelier Flush Notes").
- Under the standing-design recorded-output rule, a changed model-facing input (persona name feeds the weave) makes the recording unreliable and forces a fresh call under a grant. The homepage-chain recording is a paid run, cap USD 15, grant literal checked (record-homepage-chain.ts:107,182-189; README :124).
- Homepage-chain seed personas are committed (homepage-chain/seed/sites/site-1/01-persona/persona.json "Local Column Column Alder Works"), so a kept-name path keeps them. site-package-render.test.ts:133 asserts that literal.
- D13 compares run1 against run2 only (run-fixture-network.ts:1599, compareRuns); determinism survives any name.

Pick 1a: set each fixture config site's working_title to the name it draws today (no override). The default path then runs end to end in the fixture network, every recording stays valid with no model input change, and no paid re-record or grant is needed. Cost: fixture working_titles stop matching their example domains, which no fixture asserts.
Rejected 1b: re-record content weave and the homepage chain with the new names. Paid, needs an operator grant, proves nothing a deterministic test cannot (the name source is pure code).
Rejected 1c: add business_name_override with today's names. Same zero cost but the fixture then exercises the override branch, not the new default.
Pitfall: the name allocation is seeded on its own (generate-persona.ts:696-718, deterministicSeed per site), so skipping it shifts no other draw. Removed by a done-criterion: the fixture network passes on its unchanged recordings.

## Fork 2: init refusal and the clash rule (defect in the lock)

- The lock refuses a failing working_title at init. But plan also fails a configured name that clashes with a sibling (site-draws.ts:749-768, BUSINESS_NAME_CLASH; businessNamesClash generate-persona.ts:586-598: two names sharing two or more words at start plus end with at most two differing, e.g. "Albuquerque Plumbing Answers" vs "Albuquerque Plumbing Guide"). Same-city operator titles will hit this often. A clash found at plan is a dead end, because config edits after init are refused (init.ts:141-146).
- Pick 2a: init refuses a site with no override whose working_title fails the persona rule or clashes with another site's working_title or override, using the same two functions (one rule definition). Legacy ledgers (initialized before the change): a failing or clashing title keeps today's draw with a plan log reason, extending the lock's fallback.
- Rejected 2b: let plan fall back to a draw on clash for new ledgers. Hides the mismatch the chart exists to remove.

## Fork 3: kept-persona check

- site-draws.ts:548-553 fails a run when a configured override differs from the recorded persona name. If the default is folded into business_name_override in effectivePreviewSite, every already-planned network fails on replan. The default must be a separate field applied only when no persona is recorded (site-draws.ts:769-771 kept branch first). This is a binding design note, not an open question.

## Fork 4: tests whose working_title fails the rule

- init.test.ts:38 ("site-1 Fixture Guide"), network-plan.test.ts:60 (siteId + " Fixture"), and helpers using working_title: siteId (resolve-gate.test.ts:239, manual-gate-entry.test.ts:186, dev-cf-pages-deploy test helper :289) start lowercase. Only those that run init or plan break. Pick: the leaf capitalizes those fixture titles (test input), no new mechanism. Cost: a broad test-input diff.

## Questions the brief did not ask

- Does any check compare recorded content text against the persona name (would 1a hide a mismatch)? I found none.
- The schema keeps working_title minLength 1 (satellite-network-config.schema.json:929). Should the schema carry the persona pattern too? Prefer init only: one runtime rule, schema copy would be a second definition.

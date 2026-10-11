# Silent pass blind notes: slot B

## Q1. Missing prerequisites fail directly, or skip with verify treating it as red?

### Pick, reason and cost

**D1 Required behavioral checks fail directly with the missing prerequisite named.** Remove success-shaped returns and dependency-conditioned skips from required proof cases. Preserve legitimate negative tests that deliberately remove a dependency and assert the product refuses. For checks intentionally outside required coverage, give them a separate explicit command instead of letting them silently disappear from the aggregate.

The current stage runner judges child exit status (`run-verify-stages.ts:112–114`). Direct failure fits that boundary. A new skip-report parser/status protocol adds machinery without helping required checks. No log-word matching or blanket “any skip is red” rule.

Cost: repair the confirmed cases below and add negative missing-prerequisite proofs. The credential-only Cloudflare test needs an explicit coverage decision. Do not turn it into a new live deployment requirement in this fork.

### Rejected options

- **O1 Print skipped but exit zero:** the required outcome still has no evidence and merge stays green.
- **O2 Teach verify to scrape skip text:** output wording is not a reliable functional contract and legitimate runner-routing/negative tests also mention skipping.
- **O3 Make every optional provider test require credentials:** widens routine verification into new live-resource requirements. Define the actual required behavior first.

### Evidence, tier, source and date

Primary code and gate wiring, inspected 2026-10-11. **Four confirmed dependency/capability-conditioned behavioral cases can leave required verification green**, across four files. This counts test cases, not package scripts, and includes explicit skips as well as mislabeled passes. The search found no additional confirmed host-network/binary absence pass in the inspected merge routes. It does not prove none can exist.

| Code | Case and missing prerequisite | File:line | Gate |
|---|---|---|---|
| F1 | Real rendered-page capture returns pass when no Chrome name is found on PATH. | `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts:3043–3046` | Core `test:audit-satellite-network` (`package.json:30,164`). `capture():96–101` labels any nonthrowing return pass. |
| F2 | Cloudflare “smoke” skips unless `CF_SMOKE_TEST=1`; absent account/token/domain assertions are never evaluated. | `.claude/skills/dev-cf-pages-deploy/test/smoke/real-cloudflare.test.ts:3–9` | Core/rest-b `test:cf-pages-deploy` (`package.json:50,166`). When enabled, it only checks env presence, not a Cloudflare call. |
| F3 | Manifest escape proof catches failed symlink/junction creation and returns before the refusal assertion. | `.claude/hooks/tests/manifest-enforcement.test.ts:433–451` | Fast `hooks:selftest` (`package.json:8,168`). |
| F4 | Lens evidence-path escape proof catches failed symlink creation and returns before validating refusal. | `integrations/tests/lens-closure-proof.test.ts:725–740` | Core/rest-a `test:integrations` (`package.json:20,165`). |

**Six additional substantive merge-gating cases can disappear when committed proof inputs are absent.** These are file prerequisites rather than browser/binary/env/network prerequisites, but have the same green-without-proof behavior:

- **F5:** three variant-count replay/negative cases return normally when evidence is absent (`.claude/hooks/tests/variant-count-proofs.test.ts:31–34,46–49,63–66`), through fast selftest.
- **F6:** three CSP stage-1 replay cases are put in `describe.skip` when the recording is absent (`.claude/hooks/tests/csp-spine.test.ts:383–421`), through fast selftest and core/rest-b `test:csp-spine`. `:425` adds a fourth skipped placeholder, not another substantive proof. Do not double-count the same cases merely because two scripts run them.

Thus the confirmed inventory is **four dependency/capability cases plus six missing-recording cases**, not ten missing-browser checks. Their branches are latent even when this host has the dependencies and recordings.

Not counted:

- The five Chrome-conditioned library tests in `page-measure-full-id.test.ts:69–70`, `page-measure.test.ts:247–248`, and `satellite-site-capture.test.ts:292` are not selected by the current aggregate's test-directory scripts. Library scans are not evidence those tests execute.
- Playwright suites suppressed under Bun have separate required Node/Playwright runners for the relevant merge checks. Runner routing is not missing-dependency suppression.
- `run-fixtures.ts:3027–3037` deliberately removes Chrome and requires a nonzero `BROWSER_UNAVAILABLE` result. That is a valid negative proof.
- Provider-doctor fixtures asserting missing-env reports and no API calls test the intended refusal behavior. They are not real-provider success claims.

### Pitfalls and what removes them

- **R1 Wrong availability sensor:** F1 searches four PATH names although the product accepts configured browser paths. Remove that precheck and let the actual launcher report its required dependency. Missing browser must fail; an explicit valid configured binary must run the proof.
- **R2 Cleanup damage after dependency failure:** use owned fixture roots and cleanup only created paths. Do not “fix” symlink failures by reverting developer files or running privileged setup.
- **R3 Optional smoke mislabeled required coverage:** decide whether F2's env-presence assertion is required configuration validation or an optional operator smoke command. Its current name does not establish a real deployment proof. Removing it from routine coverage must be explicit, not treated as an equivalent live proof.
- **R4 Absent recordings trigger new live model runs in merge:** fail naming the missing committed inputs. Restore the intended inputs through their owning work, rather than silently recording fresh sessions in the gate.

### Unasked question

**Q2 Which provider outcome is F2 meant to establish?** Recommend removing the misleading credential-only smoke from routine merge coverage as an explicit scope decision, while keeping required deterministic deployment behavior tests. If a real live-provider outcome is required, chart its identity/resources/proof separately.

Only this return and gate-speed-B.md were written. No dependency-removal probes, installs, live calls or checkout mutations were performed. No peer notes or fork Findings were read.

# Review A: forked-decisions

Base: `b800b57920d74f10898f0f475bb6433efe9086f9`
Reviewed head: `0792d297224811cb5a4a99045d220536bcd2135b`
Verify evidence: `verify leaf 0792d297...: green` (receipt `implementation/check-cheap-1792263756287-3812763.log`); `check forked-tools-scan: 0` (46 pass), `check legacy-approval-gate: 0` (29 pass), `check domain-purchase-fixtures: 0`, `check workers-setup-contract: 0`.

## Verdict: fix

## Fixes

### F1 — `dev-cf-workers-setup/subroutines/connectors/browser-automation.md` still tells the fork to ask the operator

Realistic source: a real `dev-cf-workers-setup` run whose doctor report classifies a dashboard-only step (GitHub App install, permission edit) as `operator_dashboard_action`, routing through this subroutine — the same dispatch path whose AskUserQuestion stalls produced #298.

Consequence today: step 3 instructs "Ask for narrow operator approval before any dashboard action that changes public hostname, GitHub App, token, or route state." A `context: fork` skill has no question channel, so the fork stalls or improvises exactly as the brief's defect class describes. Both other asking instructions in the skill set were rewritten; this one survives.

Criterion hit: done-criterion 1 — "neither tells the fork to ask the operator." The subroutine is part of `dev-cf-workers-setup`'s contract text.

Repair: rewrite step 3 as a readiness/HALT outcome — e.g., classify the dashboard action as `operator_dashboard_action`, record it, and stop for the parent to collect the approval — matching the five-class contract the skill already emits.

### F2 — `dev-cf-domain-purchase/subroutines/validation/preflight.md` still tells the fork to ask the operator

Realistic source: a real 0.3.0/0.4.0 purchase run reaching the empirical-verification switch on a Cloudflare endpoint whose result cannot be proven by the documented API check — the `operator_confirmation_required` method is the designed path for exactly that input.

Consequence today: the line instructs "Ask the operator only for the approval or confirmation that cannot safely be inferred from page state, then record literal confirmation text plus timestamp in preflight notes." Same impossible ask inside a forked skill.

Criterion hit: done-criterion 1.

Repair: rewrite as a recorded operator item — the preflight notes record the needed confirmation and the run stops for the parent to collect it, rather than the fork asking.

## Nits

None recorded as reusable. (U3's two documented limitations — record `network_id` not cross-checked against the ledger, premium status surfaced only through the price compare — are bounded, spec-shaped, and carry no consequence today.)

## Notes

- Checked live surfaces: zero `AskUserQuestion` in either SKILL.md; no "ask" instructions elsewhere in either skill's subroutines besides F1/F2 (the `dry-run-availability.md` "must not ask" line is a correct negation).
- `cf-registrar-register.md` keeps the POST/poll spec text under its own heading while routing calls through the two lanes — consistent with the connector contract.
- `registerDomainRequest`/`checkAvailabilityRequest` exported unchanged, per D5.
- AREA.md files: none in the diff. Doc pointer check on `interaction-checkpoints.md`'s `halt.md` link: resolves.

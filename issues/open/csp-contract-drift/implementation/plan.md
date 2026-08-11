# Implementation Brief: csp-contract-drift

Pending. The unified-lane synthesis rewrites this file into the combined decision-and-execution brief once both slots' positions and their owed rebuttal round are complete.

## Inherited Intent Snapshot

- **Requested change:** Give the Lens review-mode wrapper ownership of Content-Security-Policy reconciliation for the review tooling's own origins, republish the embed CSP contract so it describes the shipped runtime, and strengthen the review-mode deploy gate so script presence is no longer accepted as proof of a working review surface.
- **Execution outcome sought:** The wrapper additively extends the served policy's relevant fetch directives with the review tooling's origins while preserving every consumer value; the published contract enumerates the full origin set and every exercised directive; the gate fails when injected tooling cannot function under the served policy.
- **Why this implementation matters now:** Review links are being shipped to clients today and render nothing on any consumer with a restrictive policy, with every automated gate reporting success.
- **Constraints and exclusions:** Excluded — the local remediation already applied in the consuming project, and widening any consumer's production policy. Policy extension stays additive and review-scoped; directives with no fallback are unmodified; the origin set is product infrastructure, never sourced from consumer configuration.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger:** Execution begins once the combined plan carries the decided origin-set source, the wrapper's permitted response mutations, and the gate's new assertion.

## Addendum Log

- 2026-08-11 — Seeded during portable seed import.

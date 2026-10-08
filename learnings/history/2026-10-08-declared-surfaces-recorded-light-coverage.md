# declared-surfaces-recorded-light-coverage

Date: 2026-10-08
Case: declared-surfaces-contrast check.repair, A N5.

The real recordings declare theme_mode: light, so the built recorded-output E2E site exercises only the light emission branch.

Evidence: The E2E report contains schemes [light]. The production collector self-test covers a separate emitted dark media query and reports [light,dark].

Disposition: Deferred because the recorded design asks for light only and the collector dark branch has boundary proof. Promote if a real both-scheme recorded build fails dark emission or measurement.

Learning: Passing recorded-output E2E coverage is bounded by the recorded theme mode; retain the difference between emitter coverage and collector coverage.

# Traceability Matrix

| Acceptance area | Fixture or test |
|---|---|
| Same-account registration invariant | `zone list parser and branch resolver preserve explicit fallback` |
| Premium domains manual only | `premium candidates are manual only by default` |
| Pre-approval candidate format filtering | `candidate format rejects invalid names before approval` |
| Spend caps | `spend caps enforce network and per-account limits` |
| Per-account quota halt | `semaphore emits quota halt instead of overbooking account` |
| Atomic purchase index writes | `atomic purchase index writes parseable JSON` |
| Halt preserves forensic state | `halt utility renames forensic domain directory and releases lock` |
| Homepage traps | `homepage extractor ignores comment and attribute traps` |
| Account label inference | `label inference prefers authoritative sources before heuristics` |
| Empirical decisions artifact | `data/empirical-verification-decisions.json` schema and docs fixture |
| Beginner operator readiness | `operator readiness report aggregates minimum beginner setup` and `operator readiness separates non-billable readiness from billable gate readiness` |
| Billable smoke-test boundary | `smoke-test gate blocks registration until explicit approval under cost cap` |
| Framework browser automation path | `Browser Core automation plan keeps operator oversight boundaries explicit` |

# Chart: merge-gate

## Destination
A leaf that passed its checks fails at merge only for reasons merge alone can reveal, a red merge run frees the serial merge turn early, and gate runtime is visible per run.

Route: pending handoff review

## Forks taken
- verify-speed round 4 2a lock: per-run time recorded with no ceiling (A,B,C keep)

## Open forks
- [Fail fast](forks/fail-fast.md): Should merge stop at the first red stage, and where: between fast and core only, or first-failure cancellation inside core?
- [Cheap checks](forks/cheap-checks.md): Do cheap checks run before merge through one fast entry or per suite?
- [Load flakes](forks/load-flakes.md): What makes each named #207 load flake fail under full verify, and what test or code fix removes it?
- [Selector lock](forks/selector-lock.md): Does seat-time test_changed wiring stay out under the round 3 "no selector" lock?

## Fog
None.

## Off route
- #208 scratch rule: no live conflict (C systems rebuttal R4, B).
- #207 queue admission, drift, base-red: akrogon seeds.
- #210 `merge_covers`: applied on main in b7ff45e46 (2026-10-10), per verify-shape.md:106.

# Rebuttal D: purchase-decline-stop forks

Slot D, 2026-11-14. Read: decline-forks-merged.md only.

## Fresh against stale: final position S1

Deciding reason: S1 keeps one rule for what stops the run, membership in `RUN_SCOPED_HALTS`, which is also the one list per-network.md section Halts copies. S2 adds a second rule in the catch (`|| context.fresh_failure === true`) that the set and the doc list cannot express, so the code and the docs each need a special sentence for one halt.

On S3: it is the only option where one code means one scope, which is a real merit. It loses because it renames the code lock Q4 names for the stale halt ("`failed` -> halt `CF_REGISTRATION_REJECTED` on every run"), so it needs a lock change, a `HALT_CODES` entry and more doc text for the same behavior.

Evidence: better-than-training, merged notes section "How the code tells fresh from stale", fact check line (two throwers in the loop, confirmed by A), 2026-11-14; lock Q4 as quoted in my own notes from domain-lane `purchase-command.md` section Taken, read 2026-11-14.

## Disagreements

1. Section decline-report Q1, line "after the change `site_halts` holds only stale-log entries (D)". Too wide as merged. My claim covers `CF_REGISTRATION_REJECTED` entries only. Other site-scoped codes (for example `PLANNED_DOMAIN_UNAVAILABLE`, `CF_REGISTRATION_PENDING`) still reach `site_halts`. The bracket rule must therefore apply only when `context.error_code` is a non-empty string, which the Pitfalls line already says. Evidence: better-than-training, test F10 in `purchase-domains.test.ts` (two `PLANNED_DOMAIN_UNAVAILABLE` sites in the aggregate), read 2026-11-14.

Nothing else.

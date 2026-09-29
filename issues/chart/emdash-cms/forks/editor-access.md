# Editor access

## Question
Q1. Who owns the OAuth app for first-admin sign-in (per client or one agency app), and how are client editors invited: email plugin for magic links and invites, or copied invite links?
Q2. How is the open setup page guarded between deploy and admin claim?

### Carries
- Locks: runtime-shape Taken (`runtime-shape.md`): 1a EmDash cache, 2a deterministic conversion, 3a after `deployment-bringup`, 4a OAuth first admin, src/data truth until import then EmDash.
- Operator 2026-09-29 corrections, verbatim in `../INTAKE.md`.

## Findings
- Setup takeover: first visitor to setup becomes admin (S4 marks-zyz).
- Passkeys bind to the setup domain (guides/authentication.mdx:23,303). OAuth can create the first user (:97-99).
- Four fixed roles. Magic link needs an email plugin (B).

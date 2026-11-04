# Halt on collision

## Question

Q1: When the free accounts cannot cover the new network, or an operator pin names an account a sibling holds, what does init do?

### Carries

- forks/client-identity.md and forks/pre-ledger-siblings.md Taken.
- map-merged section 7 Fork Q2: halt naming the collision (A,B,C,D).
- INTAKE.md #525 Expected: "or init halts naming the collision".

## Findings

- better-than-training · `assign` writes one atomic batch; a NULL account fails NOT NULL and rolls back, then the catch path halts `INIT_HOSTING_POOL_EXHAUSTED` with the D1 reason only. `pinnedValue` gates only `enabled = 1`, so a pin onto a sibling's account is accepted today.
- better-than-training · `init.ts` already halts `INIT_HOSTING_ACCOUNT_COLLISION` for two sites of one network pinning one account, before any D1 write.
- Pitfall: a check in init and a second one in SQL can drift. Removed by keeping the SQL batch as the only guard (pinned and unpinned values both exclude same-repo rows and the excluded ids) and building the halt text from the same excluded set when the batch fails, so no row is written and the message names every blocking sibling network and account.

## Taken

A's pick (autopilot) 2026-11-02: 1a. Both cases halt `INIT_HOSTING_CLIENT_COLLISION` with no rows written, naming the new network, each sibling network and the accounts it holds, and for a pin the site and label. No override flag. Reason: the report's expected behavior, one guard, and an operator who wants sharing must change the client boundary, not pass a flag. Rejected: 1b warn and continue (keeps the footprint); 1c an override flag (YAGNI, reopens the footprint). Off route: re-initializing a released network key (the statement-0 guard and the released-row primary key); it is the workaround's friction, and with this fix the release-and-re-init workaround is no longer needed.

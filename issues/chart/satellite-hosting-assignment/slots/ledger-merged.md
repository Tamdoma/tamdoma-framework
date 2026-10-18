# Merged map: team hosting ledger

Sources: [ledger-map-A](ledger-map-A.md), [ledger-map-B](ledger-map-B.md). Operator answer 2026-10-18: team-wide D1 ledger and an on-demand fetch command, simplest that works, idea open to challenge. D1 account: "tamdoma-primary. But only if thats the best solution".

## Agreed
1. One D1 database, reached by the D1 REST `/query` endpoint through the shared transport (`.claude/skills/_shared/libraries/cf-transport/index.ts:67-110`). No Worker, no wrangler subprocess per call, no scanner, no second local store. (A,B)
2. Challenge result: a shared Git file loses (two clones allocate from the same old counts, no write-time uniqueness). The Google sheet stays an import source only. A Worker in front is only needed for command-scoped permissions, which the team does not need now. (A,B)
3. The hard rule "no two sites in one network share an account" is a unique index, so the database refuses a bad write. No lock code. (A,B)
4. Least-used selection runs inside SQL in the same request that inserts the rows. Fetching counts into JS first would keep the stale-count race. (B, A adopts)
5. Shortage fails loudly: each site row is `INSERT ... VALUES (?, ?, (SELECT account_id ... LIMIT 1))` with `account_id NOT NULL`, so no candidate means a constraint failure and the whole request rolls back. No `INSERT OR IGNORE`. (B, A adopts)
6. Score = the account's non-PBN site count from the sheet import + unreleased assignment rows across all networks. Ties by account ID. Explicit pins first. (A,B)
7. Assign runs inside fresh foundation-init before the hash, replacing frozen-assignment's local selection loop. Its validation and atomic config publication stay. The CLI calls the same function. Existing-ledger init makes no allocation. (B D3, D6; A adopts)
8. Retry: a second assign for the same network returns the stored rows. A config already holding those labels is the same request. A different site set halts. (A,B)
9. Release marks rows released (time, evidence), never deletes. Worker deletion releases. Pages archival does not. (A,B)
10. Tokens stay out of D1. Rows hold env var names only. (A,B)
11. Cut once it lands: frozen-assignment's own selection loop, and purchase approval's simulated picker for fully labelled networks (one shared frozen-binding resolver for purchase and deploy). Keep legacy round-robin for existing unlabelled networks. (B D6, A adopts)

## A's trims of B's map (operator: no bloat)
12. Two tables, not three. `accounts(account_id PK, label UNIQUE, account_id_env, api_token_env, other_sites INTEGER NOT NULL CHECK >= 0, enabled, source, observed_at)` and `assignments(network_key, site_id, account_id NOT NULL REFERENCES accounts, legacy INTEGER NOT NULL, assigned_at, released_at, release_ref, PRIMARY KEY(network_key, site_id))` with a partial unique index on `(network_key, account_id) WHERE legacy = 0`. A `networks` table and a stored request manifest add nothing: the rows are the record, and retry compares them with the config.
13. `network_key` = `<consumer repo owner/name>/<network_id>`, read from the consumer's git origin. No machine path.
14. Release is one function called by teardown on a confirmed Worker deletion, plus `hosting release <network> <site> --ref <evidence>` for cancelled never-deployed networks. No TTL.
15. Backfill: `hosting import --network <consumer root>` records an existing network's labelled sites as `legacy = 1`, read from its config and ledger. Unlabelled legacy sites are reported, not guessed. No config change.
16. Out of scope: read-only vs writer token split and the Worker boundary (B D1). One team token with D1 Edit is enough until the operator asks for separation.

## Account choice (operator question)
17. A D1 Edit token is account-wide: it can write every D1 database in that account (B D1, permissions doc). tamdoma-primary is right if it holds no other D1 data the team token should not touch. Otherwise a dedicated small account isolates it. A asks the operator one yes/no.

## Proofs before handoff (disposable D1 on the chosen account, deleted after)
18. P1 atomicity: one `/query` batch with a valid insert then a forced unique failure leaves no rows. Shortage on the last site rolls back the whole network. (B P1)
19. P2 one read and one write through the real transport, response parsed per statement. Batch size within D1 limits (100 bound parameters per statement). (B P6, narrowed)
20. Leaf done-criteria carry B's P2-P5 (retry, producer-to-reader, import, release) on local or disposable D1.

## B rebuttal adopted ([ledger-rebuttal-B](ledger-rebuttal-B.md))
21. Whole-network guard: the first insert of a fresh-network batch uses `CASE WHEN EXISTS (SELECT 1 FROM assignments WHERE network_key = ?) THEN NULL ELSE <pin or candidate> END`, so a second request for the same network fails on NOT NULL and rolls back. Retry and lost-response replay read the stored rows and return them only when site set, resolved pins and release state match, else halt. Never overwrite a pin or revive released rows. P2 adds the disjoint-site race and the changed-pin retry. (B R1, A adopts)
22. Schema: `CHECK (legacy IN (0,1))`, explicit `NOT NULL` on `accounts.account_id`, `assignments.network_key`, `assignments.site_id`. Fresh assign writes literal 0. Import never changes an existing row's account, legacy flag or release state, refuses to add legacy rows to a network holding fresh rows, and creates a new legacy network under item 21's guard. Conflicting evidence halts. P4 adds reimport, mixed-mode and null-key cases. (B R2, A adopts)
23. Unlabelled legacy sites: import sets `enabled = 0` on the affected legacy pool accounts and reports sites and accounts. Account reimport from the sheet never re-enables them. Only the operator re-enables after resolving the bindings. P4 adds partial and zero-labelled imports and a sheet refresh. (B R3, A adopts)

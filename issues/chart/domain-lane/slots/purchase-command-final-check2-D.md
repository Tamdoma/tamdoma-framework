# Focused check 2, purchase-command, round 1, slot D

Defects only. Read 2026-11-12.

- D1 (S12, wrong inference). "Found -> bought" is not safe on existence alone. The registration resource has its own `status` with values such as `active` and `registration_pending`, separate from the workflow `state`. A found resource that is not `active` is still in progress. Rule: found and `active` -> bought. Found with any other status -> registration-status read and the waiting rules. Evidence: tier 1, https://developers.cloudflare.com/api/resources/registrar/ ("the Registration object uses `status` (e.g. `active`, `registration_pending`), which is a different field"), read 2026-11-12. The proof list records only an `active` domain, so the non-active shape stays unrecorded and must only ever lead to waiting.

- D2 (Q1 against the proofs paragraph). Q1 says an unrecorded shape never yields success. The proofs paragraph admits the `succeeded` status envelope is not recorded raw, and it is the reply that declares success after a 201 or a poll. Either state the exception in words, or make success rest on a recorded shape: after `succeeded`, confirm with the registration resource GET (found and `active`), which the N2 proof does record raw. I prefer the second. It costs one free GET per purchase and removes the exception.

- D3 (S5 against S12). S5: a site with `domain.status: purchased` and not yet `domain_ready` resumes at the zone step. S12: a site with no log, or a `failed` log, takes the normal path, and an owned name without a log halts at domain-check. A site bought by hand before this leaf can have ledger `purchased` with no log, or a hand-written log. The two lines give it different outcomes. Name one deciding record. My pick: the live log decides (`registered`, `zone_ready` or `domain_ready` -> zone step), and ledger `purchased` with no log halts naming the missing log, because the zone step and deploy both need the log's account and domain. Evidence: tier 2, `dev-cf-pages-deploy/subroutines/validation/preflight/index.ts:37-45` (reader agent quote at HEAD 1ade05db39, not opened by me).

- D4 (S5, effect outside the command). `siteDomainReady` is also imported by the gate (`admin-satellite-approve/scripts/resolve-gate.ts:13`, `:196`, reader agent quote). Making it state-based changes approval: a bought site that is not yet `domain_ready` becomes pending again at a new gate and, as a `new`-mode site, makes caps required. The code comment at `purchase-approval.ts:63-66` (read by me) says the status clause exists so that case "does not demand a second approval". The change is defensible, since the spend sum counts the site and no POST follows, but the shape should name it as a change to approve and to the status-facts carry.

- D5 (S4 and S2). The per-site halt in S4 has no code, and S2 says all new codes join `HALT_CODES`. Name it or say which existing code it uses.

- D6 (Q1 against S12, wording). Q1 says "after a POST, an unreadable body is followed by status reads only". S12 reads the registration resource first in a later run and uses both reads inside the sending run. Make Q1 say "followed by the S12 reads only, never a POST".

No defect found in S1, S3, S6 to S11.

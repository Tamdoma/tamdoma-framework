# Needs sheet draft, 2026-11-12 door session

Operator-only rows. Pending rows do not block charting; only the proofs and handoffs that consume them wait.

- N1 pending: paid proof budget. A proposes a USD 15 cap for this session's charting proofs and leaf grants, each paid call named before it runs. Foreseen consumers: review-capture (a recorded review run if photo-verdict reuse changes model-facing input), ecommerce-keywords (a recording if the IA writer text changes). Destination: each consuming leaf's `grants` in readiness.yaml.
- N2 pending: Cloudflare Registrar read access for free `domain-check` calls. The holder file and env names for one account with Registrar access (for example the `~/.config/pbn/cloudflare.env` file named in #602, or a consumer repo `.env`), and approval of read-only availability checks only: no purchase, no registration. The registration-status reply (`result.state`, #582) cannot be observed without a real purchase (about USD 11): A proposes proving it from a recorded reply and cutting it otherwise; the operator may instead approve one purchase. Consumers: domain-lane leaves. Destination: their `inputs` and `grants`.
- N3 pending: Formspark test form. One throwaway form id on the agency Formspark account, approval of at most 6 test submissions (urlencoded against multipart, with and without Botpoison) during charting and in the form-delivery leaf proof, and whether those test submissions may stay in the Formspark account. Consumers: form-delivery leaves. Destination: their `inputs`, `grants` and `retained`.
- N4 pending: changes to what blocks (the operator's 2026-10-16 decision: the operator decides every change). Foreseen, with A's recommendation:
  - form-delivery: the satellite package check accepts a form-service action and requires `method="post"`, replacing "no action allowed" (#581, #609); one submit check under the shipped CSP before handoff (#587).
  - domain-lane: setup refuses to continue when an assigned account's token is missing or a planned domain is taken (#602, #606).
  - deploy-lane: none new if assembly writes the platform's link form (#593).
  - redirect-continuity: href-gate refuses internal links to redirect sources (#600); freeze refuses a redirect row with no reason and an outsized share of old URLs on one target (#599).
  - ecommerce-keywords: IA refuses two indexable URLs with the same primary keyword (#603).
  - dispatch-contract: dispatch applies the write hook's log-path rule (moves an existing refusal earlier, #594); typed entry stops refusing user-invocable skills (#585).
  - review-capture: an unchanged photo under an unchanged rule keeps its earlier verdict (#616), which removes a source of blocks.
  Reply per item or "all as recommended".

Free, unauthenticated reads (public DNS-over-HTTPS, the Wayback CDX API, GET requests to public live sites) need no row.

# Proofs
Date: 2026-10-10. Runner: A (door), bun 1.4.2 via `fetch`, scratch script discarded after recording.
Identity: FORMSPARK_TOKEN (token name "Test") and FORMSPARK_WORKSPACE_ID from `/home/ivan/Work/personal/MDConsultingNY/formspark-proof/.env` (N6, no origin, tamdomasource push disabled). Values never printed.
API: `https://api.formspark.io/public/v1`, OpenAPI fetched 2026-10-10. Grant: N5 ("2a", 2026-10-09). Forms created: 3 of 3 allowed.

| ID | Call | Inputs | Observed | Proves | Does not prove |
|---|---|---|---|---|---|
| P1 | GET /me | none | 200, scopes forms:read, forms:write, workspaces:read, expiresAt null | N1 scopes and expiry, doctor check | token rotation behavior |
| P2 | GET /workspaces?limit=100 | none | 200, 5 workspaces visible, N2 found, plan BUNDLE_50000, submissionsQuota 49764 | N2 is paid with quota, readable by N1 | behavior at the 100-form cap or zero quota |
| P3 | GET /forms?workspaceId=N2&limit=100 | N2 | 200, 11 forms, hasMore false, none named akrogon-proof-* | list and pre-existing count | pagination past 100 |
| P4 | POST /forms | name akrogon-proof-20261010-1, workspaceId N2, notificationEmails [ijuras@gmail.com], customSpamWords = spam-words.txt (2266 chars), automaticSpamFilter true, customHoneypot null, emailThreading true | 201, id 45eyIEpst | create with the full form-settings payload | email delivery |
| P5 | GET /forms/45eyIEpst | id | 200, every field equal to P4 input (spam words byte-equal) | read-back verification | dashboard-only settings |
| P6 | PATCH /forms/45eyIEpst | spamProtection BOTPOISON, before paste | 400 validation_error "spamProtection: BOTPOISON requires its secret key, which is set in the dashboard" | missing paste is detectable, `protection: pending` halt | — |
| P7 | POST /forms | name akrogon-proof-20261010-2, workspaceId N2, nothing else | 201, id 0Tk0cRJ5Y; GET shows notificationEmails [hello@tamdoma.ai], automaticSpamFilter true, emailThreading true, customHoneypot null, customSpamWords null, spamProtection null | omitted recipients default to an account address (so never omit); automaticSpamFilter default true settles the docs conflict | which account rule picks hello@tamdoma.ai; whether other team members also get emails |
| P8 | DELETE /forms/0Tk0cRJ5Y, GET, list | id | 204, GET 404, absent from list | cleanup and absence read-back | — |
| P9 | operator dashboard paste of N3 secret on 45eyIEpst, then PATCH spamProtection BOTPOISON, GET | id | PATCH 200, GET spamProtection BOTPOISON, other settings unchanged | paste then API enable then read-back | whether the dashboard paste alone already set BOTPOISON (no read between paste and PATCH); a real submission passing Botpoison (no submissions, 2026-09-18 lock) |
| P10 | DELETE /forms/45eyIEpst, GET, list | id | 204, GET 404, absent, N2 back to 11 forms | cleanup of the protected form | — |
| P11 | POST /forms, GET, PATCH x2, GET x2 | name akrogon-proof-20261010-3, notificationEmails [ijuras@gmail.com, tamdomadoo@gmail.com] + full settings; PATCH [tamdomadoo@gmail.com]; PATCH both | 201 id ZwhgSp9Fp, read-back both in order; PATCH 200 -> only tamdomadoo, spam words unchanged; PATCH 200 -> both again | several client recipients set and read back; PATCH replaces the whole list and leaves other fields | email delivery to either address (no submissions, 2026-09-18 lock) |
| P12 | DELETE /forms/ZwhgSp9Fp, GET, list | id | 204, GET 404, absent, N2 at 11 forms | cleanup | — |

Cleanup: all three created IDs deleted and absent. No leftovers. Grant N5 form count used up.
Not probed then (superseded by P14-P18 below): email delivery to recipients; submissions endpoints (out of grant). Team-member recipients dropped as a question: operator 2026-10-10 says clients add several receiver emails, not team members.

## Retained fixtures and delivery (2026-10-10, operator "4a, 5a - But you also need to test the submissions to the two emails that I gave you.")
| ID | Call | Inputs | Observed | Proves | Does not prove |
|---|---|---|---|---|---|
| P13 | POST /forms x4, GET x4 | names akrogon-proof-20261010-4..7, notificationEmails [ijuras@gmail.com, tamdomadoo@gmail.com], full settings | 201, ids DflCxYxDi, uNRYbCWJe, lVCzx1nRQ, nqyUz0BsP; read-back exact | retained fixture set (readiness `retained`) | — |
| P14 | POST https://submit-form.com/DflCxYxDi (JSON headers, labeled body), before recipient confirmation | labeled "TAMDOMA VALIDATION TEST — ignore" | 200, formspark-status ok; no email arrived. Each recipient got a Formspark confirmation email; operator clicked the link in both | a new recipient receives nothing until it confirms by email link | — |
| P15 | same POST after both confirmations | labeled | 200 ok; operator screenshot: email from form akrogon-proof-20261010-4 received at both addresses | delivery to several confirmed recipients | — |
| P16 | operator dashboard paste of N3 secret into all 4 fixtures, then GET, PATCH spamProtection BOTPOISON, GET | ids | GET before PATCH already BOTPOISON on all 4; PATCH 200 idempotent; read-back BOTPOISON | the dashboard paste itself enables Botpoison; PATCH is a no-op confirmation, read-back is the check | — |
| P17 | POST submit-form.com/DflCxYxDi without Botpoison token | labeled | 403, formspark-status spam, "Rejected by spam protection" | protection is enforced server-side | — |
| P18 | headless Chromium (playwright 1.x from framework node_modules), local page with `<script src="https://unpkg.com/@botpoison/browser">`, `data-botpoison-public-key` = BOTPOISON_PUBLIC_KEY, static POST to the fixture, `_redirect` localhost | labeled | submit-form.com 302, formspark-status ok, redirected to _redirect | the library's botpoison wiring passes on a protected form from a real browser on localhost | operator confirmed arrival in both inboxes 2026-10-10 |

Retained: the 4 fixtures stay until both leaves land (readiness `retained`). Grant: 4 retained forms, submissions limited to labeled tests to fixtures.

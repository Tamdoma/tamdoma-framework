# Review B: formspark-submission-owner

Base: `0bde7fe637326d74c36e718787f5623dc61b7549`
Reviewed head: `9d7d6366e` (branch `formspark-submission-owner`, 14 files, +571/-23)
Verdict: **nits**

## Verification evidence

- `AKROGON_BASE=0bde7fe637326d74c36e718787f5623dc61b7549 bun run hooks:parity` — 14 pass, 0 fail (run post-commit by B at implement; diff unchanged since).
- `bun run contracts:verify` — `contracts: ok`; only pre-existing `test-audit-backlink-portfolio` warnings, identical at baseline.
- `npx playwright test` in `fixtures/formspark/` — 8/8 passed (2.9s), trace.zip per test under `test-results/` (gitignored).
- AREA.md check: all 17 paths named in `.claude/skills/AREA.md` exist from repo root (single shell pass, all OK).
- `git diff` on `forms-config.md` empty; Step 5 of `form-integration.md` untouched; INDEX rule table unchanged (no new rule_id).

## Criteria check

- C1 (INDEX.md `botpoison` :93-115, `status-header` :117-133): met. Two protected modes stated as alternatives with one owner each and exact markup; undeclared `spam_protection` adds nothing. Header unexposure, unavailable-evidence framing, and per-transport evidence contract all present; server-side probe claim preserved.
- C2 (`formspark.md` Step 3): met. Mode × declared-protection matrix; SDK binding only static+declared; explicit challenge only ajax+declared; `data-botpoison-public-key` prohibited on AJAX. `forms-config.md` untouched.
- C3 (`form-integration.md`): met. `MIXED_SUBMISSION_OWNER` is an always-on static FAIL in Step 3 with file+line for attribute and handler; Return Values split "UI flow verified" from "delivery unverified"; no-live-probe rule intact.
- C4 (Playwright fixtures): met. All four mode × protection combinations plus mixed; SDK stubbed with faithful import-time auto-submit; network intercepted; AJAX success = one request, header absent, no navigation; challenge/HTTP failure restore UI with no second request; double click = one request; static navigates once; unprotected fixtures never request the SDK; mixed fixture double-submits and redirects to `submitted.formspark.io`.
- C5 (blocking checks): met, exit 0 both.

## Findings

- N1 — `botpoison-stub.mjs:36`: `if (form.__botpoisonDone) return;` is dead code; the flag is never set anywhere in the stub. Harmless (behavior equals a no-guard SDK, matching the real library's re-fire-on-resubmit), but misleading — a reader expects re-submit protection that does not exist. Remove the line or set the flag.
- N2 — Static and mixed fixture forms post directly to `submitted.formspark.io`, skipping the real `submit-form.com` POST → 302 hop. The asserted signature (one navigation; two submissions + redirect) is unaffected and the simplification is documented in fixture comments and the report, but the fixtures do not exercise the real action URL shape.

## Notes

- `ajax-botpoison.html` carries the key on `data-botpoison-key` (the consumer workaround attribute). Sanctioned: the contract prohibits `data-botpoison-public-key` on AJAX and does not mandate where the key lives; design exclusions explicitly leave the renamed attribute to the consumer.
- `MIXED_SUBMISSION_OWNER` is doc-level static analysis; the Playwright suite cannot execute it. The mixed fixture's reproduced double-submit is the negative-test evidence the markup class is detectable — consistent with the plan's note for review.
- No reusable lesson found.

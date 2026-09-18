# Review A: formspark-submission-owner

Base: `0bde7fe637326d74c36e718787f5623dc61b7549`
Reviewed head: `9d7d6366e` (branch `formspark-submission-owner`, 14 files, +571/-23)
Verdict: **nits**

Debate off (`debate: "no"`); no positions/rebuttal artifacts expected or present.

## Verification evidence

- `AKROGON_BASE=0bde7fe637326d74c36e718787f5623dc61b7549 bun run hooks:parity` — rerun by A on reviewed head: 14 pass, 0 fail, exit 0.
- `bun run contracts:verify` — rerun by A: `contracts: ok`, exit 0; warnings are all pre-existing `test-audit-backlink-portfolio` malformed `outputs_written` in a skill untouched by this diff.
- `npx playwright test` in `.claude/skills/_shared/subroutines/validation/fixtures/formspark/` — rerun by A: 8/8 passed (3.0s), exit 0; `test-results/` populated (gitignored).
- AREA.md path check: all 17 paths named in `.claude/skills/AREA.md` exist from repo root (single shell pass, all EXISTS).
- `grep -n "MIXED_SUBMISSION_OWNER" form-integration.md` — present at :57.
- `grep -n "data-botpoison-public-key" formspark.md` — only :63 (static-declared branch) and :69 (AJAX prohibition), matching the plan's verification grep.
- `forms-config.md`, `package.json`, Step 5 of `form-integration.md`, and the INDEX.md rule table are untouched by the diff.

## Criteria check

- C1 (INDEX.md `botpoison` + `status-header` rewrites): met. Two protected modes stated as alternatives with one submission owner each and exact markup; undeclared `spam_protection` adds nothing. `status-header` states CORS unexposure, unavailable-evidence framing, per-transport evidence contract, and preserves the server-side probe claim.
- C2 (`formspark.md` Step 3 matrix): met. Static+declared → SDK binding only, no submission JavaScript; AJAX+declared → explicit challenge with `_botpoison` in the JSON body and a `data-botpoison-public-key` prohibition; undeclared → plain wiring.
- C3 (`form-integration.md`): met. `MIXED_SUBMISSION_OWNER` is an always-on static FAIL in Step 3 reporting file+line for attribute and handler; Return Values split "UI flow verified" from `delivery-unverified` with the `not asked — Botpoison declared` reason; Step 5 no-live-probe untouched.
- C4 (fixture suite): met. Five pages cover all mode × protection combinations plus mixed; stub replicates the import-time delegated listener → challenge → hidden `_botpoison` → `HTMLFormElement.prototype.submit.call(form)`; `submit-form.com/**` and `submitted.formspark.io/**` intercepted; every D6 assertion present and green live; no `package.json` dependency added.
- C5 (blocking checks): met, exit 0 both, verified by A.

## Findings

- N1 — `botpoison-stub.mjs:36`: `if (form.__botpoisonDone) return;` is dead code; the flag is never set. Behavior is correct (the listener re-fires per submit, which the mixed fixture depends on), but the guard implies re-submit protection that does not exist. Remove it or set the flag.
- N2 — Static and mixed fixture forms post directly to `submitted.formspark.io`, skipping the real `submit-form.com` POST → 302 hop. The asserted signature (one navigation; two submissions + redirect) is unaffected and the simplification is documented in fixture comments, the report, and plan.md implementation notes, but the fixtures do not exercise the real action URL shape.

## Notes

- `ajax-botpoison.html` carries the key on `data-botpoison-key`, not `data-botpoison-public-key`. Sanctioned: the contract prohibits the auto-submit attribute on AJAX and design exclusions leave the renamed attribute to the consumer.
- The stub's capture-phase delegated listener and 30ms pre-submit delay are determinism measures for the mixed fixture, documented in comments; reasonable.
- The gitignored `node_modules` shim resolving `@playwright/test` to a machine-local global install is ephemeral run support, not a committed surface; committed files are clean.

## Merge evidence (slot A)

- Rebase: `0bde7fe637326d74c36e718787f5623dc61b7549` → `origin/main` `3636942c972829768814ddbec69a0ed16bde3bb6`, clean, no conflicts. Prior reviewed head `9d7d6366e`; rebased head `9e2f5f0c3`.
- Post-rebase `AKROGON_BASE=3636942c972829768814ddbec69a0ed16bde3bb6`.
- `bun run hooks:parity` — 14 pass, 0 fail, exit 0.
- `bun run contracts:verify` — `contracts: ok`, exit 0; only pre-existing `test-audit-backlink-portfolio` warnings.
- `test` (parity + contracts) — exit 0. `test_changed` — exit 0.
- `bun run hooks:selftest` — 1463 pass, 0 fail, exit 0.

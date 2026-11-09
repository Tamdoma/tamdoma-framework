# review-A.md — network-distinct-slugs

- Base: `e99e54e3ec`
- Reviewed head: `a072fd7b5e` (tests `00868e770d` + code `a072fd7b5e`)
- Verdict: **nits**

## Evidence

- `akrogon verify` on `a072fd7b5e`: green (`verify leaf a072fd7b5e: green`).
- `check site-draws-preview: 0` → `implementation/check-site-draws-preview-1794218145911-2940326.log` (14 pass; C1 distinct-10-sites + preview==commit, C3 both halves name files).
- `check network-plan: 0` → `implementation/check-network-plan-1794218171366-2942284.log` (79 pass; C6 planted repeat keeps + swap lands).
- `check build-pools: 0` → `implementation/check-build-pools-1794218173691-3072368.log` (39 pass; C4/C5 summed-needs halts and pass cases).
- `check appended-page-records-e2e: 0` → `implementation/check-appended-page-records-e2e-1794218177649-3073783.log` (4 pass).
- Diff covers plan units U1 + T1–T3; the checklist names no agent/human doc and none changed — `arch-differentiate-satellite-anatomy/SKILL.md` wording (draw-without-replacement, pool halts) stays accurate under the new mechanics.

## Findings

### N1 (Nit) — retained value can re-enter via a fresh drawn position

`buildPages`'s slug map emits `retained[position]` verbatim for covered positions, but a `picked` value equal to a retained slug at a position *beyond* `retained.length` is not checked (`retained` is excluded from replacement `candidates` only). Reproduction needs a re-plan where the site's emitted count for a kind exceeds its recorded count — today's mixes derive counts from a fixed seed+site_type, so counts only grow across a page-mix band change; no reachable halt today because every current path emits equal-or-fewer positions. Deferred: promotion evidence is a mix/table change growing one site's kind count while its recorded slug stays in the pool — that path emits a duplicate `url_path` and halts `SCHEMA_VALIDATION_FAILED` instead of drawing a distinct value.

### N2 (Nit) — `excluded_url_slugs` repeats the whole network set under every kind key

Each call emits the full held set under each of the four kind keys (minus the site's own slugs). Correct but wider than needed — a `service` held value also sits under `about`, etc. Harmless today because exclusion across kinds is the intended criterion-1 property (equal slugs share `url_path`); the duplication is a data-shape nit, no behavior defect.

## Operator actions

None.

## Checks verdict

No `checks` failure; `cheap` receipt green. Report records base/head, commands, sizes. Criteria 1–6 each name the log that proves them.

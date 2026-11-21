# Review A: forms-declared-by-script

Date: 2026-11-20. Base: `ba779b2228` (origin/main). Reviewed head: `f4403a208d` — 6 commits, 6 files.

## Scope read

`brief.md`, `design.md`, `plan.md`, `implementation/report.md`, sub-briefs 1–5, full diff `origin/main..HEAD`, Buffalo `f772a0b07` head files (read-only source) for the three byte-identical ports, main's table/Step-6 context for the two surgical ports.

## Findings

### Fixes

None.

### Nits

**N1.** `declareForms` has no "check form-keys rows against --offer-slug scope" guard: a site run (no flag) declares offer-owned `form_key` entries in forms.yaml without writing offers.yaml `form_entries`. Realistic source would be an agent mistyping the flag; the run still produces a valid declaration (entries carry `owner: offer/<slug>` verbatim), the lock's CLI shape is this exact surface (ported verbatim, tested green), and no consumer reads `form_entries` except the offer joins that follow their own `offers.yaml` write. Evidence to promote: a real build that declared offer forms through a site-scope run and then diverged. Deferred as a Nit.

**N2.** Suite keeps `spawnSync`-free direct `declareForms` calls rather than CLI invocation; the doc's command line itself is asserted only by literals. The CLI surface is thin (`argValue` + `import.meta.main`) and I exercised it once manually (usage→2, missing file→ENOENT exit 1). Evidence to promote: a real arg-shape regression. Deferred as a Nit.

## Per-criterion judgment

1. **Writer + doc runs it, no `form_entries_log`** — covered: `declare-forms.ts` byte-identical to Buffalo (`cmp` verified by me, not only reported); suite green 11/11 on head incl. route dedupe, receipt `name`, offer `key_env`/`thank_you_path`, site-row cleanliness, doc literals, absent `form_entries_log`. The ported `forms-declaration.md` keeps `offers.yaml` out of `outputs_written` (stays with `prep/offer-reservation`, asserted).
2. **Refusals + byte-identical** — covered: per-field `RECEIPT_ENTRY_NOT_READY` variants, `OFFER_NOT_RESERVED`, deleted form-keys, and byte-identical pre-seeded files after refusal. Ordering holds in source: `readyName`/`reservedOffers` evaluate before `existing` is read and before any `writeAtomic`.
3. **Rerun + `forms: []`** — covered: owned/stale entries dropped, sibling `offer/offer-a` entry compared `toEqual` post-reserialization (rebuttal-B F1 as required), fresh empty map writes `forms: []`.
4. **Step 6 + provision prose = D3** — verified against lock text: Step 6 emits one item per distinct `form_key` and lists no routes; "only collects" paragraph names `scripts/declare-forms.ts`; provision's routes sentence records `/<slug>/v/<variant>` reservations and names routes the source of every per-route entry. The `outputs.form_entries` description now names the Step 8 tmp JSON consumer and the forms.yaml→CSP-compile downstream — matches plan.md D3's recorded note about the lock's "finalize CSP pre-check" wording resolving to `phases/build-verify.md:138` (reads `forms.yaml`, not the log). Not a deviation.

## Doc behavior

Documented behavior changed in all four touched docs; each change is the lock port or its F1/LR1 correction and each reads correctly against live code: `declare-forms.ts` exists at the documented path with the documented flags; `form-keys.yaml` lane matches `forms-provision.md` output; `formsKeyEnvFor`/`routeKey`/`loadReceipt` resolve at the ported import depths. No `AREA.md` in the diff. Stale prose in `formspark.md`/`forms-config.md`/`page-assembly.md` left per lock exclusion — recorded in plan.md, consistent.

## Verification evidence

- `check forms-suite-final: 0` (`check-forms-suite-final-1795213633426-710324.log`): 11 pass, 0 fail on `f4403a208d`, run after the last input change.
- `akrogon verify` on `f4403a208d`: `verify leaf f4403a208d…: green` — `cheap` covers `skills:typecheck`, `skills:scan`, `test:sb-forms-declaration`, `test:sb-offer-forms` among the full suite.
- Live CLI smoke (me, this pass): `--help`-less invocation exits 2 with usage; missing `--form-keys` exits 1 naming ENOENT.
- Report's commands, commits and check-line citations match the artifacts on disk. Grants: none claimed, none needed — count audit clean.

## Verdict

`ready` — no Fixes; two Nits recorded above.

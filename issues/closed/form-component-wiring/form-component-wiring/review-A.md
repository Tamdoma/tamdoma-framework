# Review A: form-component-wiring

Base `4b7d31ea58`, reviewed head `105f681366`. Diff inspected whole: 4 subroutine docs + `test/lead-trigger` fixture (`formspark-wired` project, spec, `run.js` entry/stub). Report and plan read; `akrogon verify` green on head per report; `test:lead-trigger` green; `test:sb-offer-forms` doc-contract red→green through `105f681366`. No AREA.md in the diff — skipped.

## Fixes

- **F1 — `formspark.md` retains claims that contradict its own new restricted branch.** Two spots in the file the leaf edited still describe receipt-only resolution:
  1. Step 2: "Apply library rule `botpoison` with **the receipt entry's `botpoison_public_key`**" — a batch worker that may not open the business folder cannot apply Step 2 as written; its key now lives in `form_keys`.
  2. Notes "**Receipt provenance:** … Step 1 resolves provider fields from the current receipt; the routine never trusts a transported ID or public key as proof of readiness." — directly contradicted by the inserted Step 1 clause, where the transported `form_keys` row *is* the readiness source for restricted workers.
  Realistic source: the next page-assembly batch run (or the two re-record leaves capturing this worker prompt) reading `formspark.md` top to bottom hits contradictory instructions in one file: Step 1 says resolve from the row, Step 2 and Notes say the receipt. Consequence today: a restricted worker either tries to open a receipt it may not read, or distrusts the row the locked design stamps for it — the exact failure class F5 corrected in Step 1 and provision. Hits done-criterion 2 ("the worker is no longer told to … re-read the receipt") and the design's `formspark.md` Step 1 clause scope (the clause landed; its contradicting siblings are residue). Repair: scope both claims — Step 2 uses "the resolved `botpoison_public_key`" (or "the Step 1-resolved key"), the Notes bullet resolves per caller restriction (receipt when readable, `form_keys` row when not).

- **F2 — prep/batch docs still name the receipt for the batch path.** Three instances of the same stale claim outside the edited files:
  1. `compute-batch-assignments.md` (~line 174): "forms/formspark resolves provider fields and readiness **from the current receipt**" — the sentence's own subject is batch workers receiving `form_keys` via `work.items`.
  2. `forms-provision.md` (~line 63): "the run finishes before the **first receipt consumer (page assembly)**" — page assembly is no longer the receipt's consumer on this path; it consumes the stamped row.
  3. `formspark.md` Step 2 + Notes as F1 covers (same family, one file over).
  Realistic source: any consumer-author or batch-lane change tracing where `form_id`/`botpoison_public_key` come from reads "current receipt" while the restricted branch resolves the stamped row — the plan's own checklist named every doc claiming this surface, and these claims were missed. Consequence today: stale contract text directing a restricted worker at the receipt it may not open, exactly the residue criterion 2 removes. Hits done-criterion 2. Repair: `compute-batch-assignments.md` resolves provider fields from the stamped `form_keys` row (readiness already verified at prep); `forms-provision.md` calls page assembly the first `form_keys` consumer.

## Nits

- **N1 — step 6 omits `source_ref`.** `page-assembly.md` step 6 now resolves `form_id` and `botpoison_public_key` but dropped `source_ref` from the resolution list without saying where the returned entry's `source_ref` comes from. Deferred: `form_keys`-v1 carries no `source_ref`, and the receipt path is the known constant the restricted branch can still record; no wrong output today. Promotes if B reads `source_ref` as unresolved under the new contract — one clause naming "source_ref: the canonical receipt path" closes it.
- **N2 — `forms-config-v1` field-producer story is implicit.** Step 6 names the prop object fields but not who builds them (`form_id`→action via `endpoint-shape`, `botpoisonPublicKey` from the row, redirect/error/pageUrl per `control-fields`/`source-fields` with `site_url`/`thank_you_path`). A careful worker can derive it from `formspark.md`; an explicit producer line would remove guesswork. Deferred: doc readability, no wrong behavior shown.
- **N3 — page-level script ownership unstated.** The `botpoison` loader and `source-fields` fill script are once-per-page emissions that stay outside the component (fixture mirrors this: layout carries them). Neither `formspark.md` Step 3's layout clause nor the new rule 8 says whether page assembly or the layout emits them under the prop contract. Deferred: the criterion's build renders them once per page correctly; the producer ambiguity is editorial.

## Evidence

- `check doc-grep-c2: 0` and `check lead-trigger-c1-final: 0` (implement logs under `implementation/`); `akrogon verify` green on `105f681366` per verify receipt.
- Live files inspected: `formspark.md` Step 1/2/Notes, `page-assembly.md` step 6/offer paragraph/`offer_slug` description/checklist, `forms-provision.md` Step 3, `component-build.md` rule 8 + checklist, `compute-batch-assignments.md` line ~174, `forms-declaration.md`, `kit/contracts.md`, `kit/quickref.md`, `dev-build-astro/SKILL.md` (no stale claims beyond the named items; `SKILL.md`'s forms-declaration row belongs to `forms-declared-by-script`).
- `Test-Change` trailers: only the test commit `8ae3a83f03` touches test-matched paths and carries per-path trailers; `105f681366` touches no test file (verified by `git show`).

## Verdict

`fix` — two doc defects (F1, F2) that are reachable stale-claim residue against the locked worker-resolution contract.

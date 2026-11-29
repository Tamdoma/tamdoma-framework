# review-A — research-sourced-facts (initial, blind)

Base reviewed: `26fe92195e` — head reviewed: `a752ba1e09` (tree `27a05767b9…`, byte-identical to the verified head `43b3f04abe`; the two commits past it are empty `Test-Change:` citation-trailer commits, so the `akrogon verify` green receipt on `43b3f04abe` covers the reviewed tree exactly).

## Verdict: nits

## What I checked and how

- Full diff `26fe92195e..HEAD` — 174 files, every one inside the design's owned surfaces (producer scripts/schemas/subroutines, write-side template, test fixtures/tests, fixture-network 04-content site-2, pilot-trials snapshot, plan-side test fixtures). Zero edits to excluded files: `content-weaver-contract.ts`, `page-brief.ts`, `assemble-page.ts`, `verify-network.ts`, `prepare-briefs-live-plan.test.ts` — confirmed by `git diff --name-only`.
- Product diff line-by-line against plan U1–U3: schema `required`/`minLength` matches; `TOPIC_PAGE_KINDS` append matches; halt fires inside the per-fact mapping before the atomic write (write-ordering verified in source); halt message names `site/slug`, source URL, and the `--capture --url <url> --publisher <name>` remedy; docs lines match the code's behavior (kinds list, halt remedies); comparison template gains exactly the splice line plus one duty, no restated fact rule.
- Schema coherence trap checked: `citations.schema.json` already had `publisher` `minLength: 1` when present — blank publishers never validate, so the halt-on-`undefined` design is coherent with old files (they carry no publisher key, not blank ones; verified empirically: 0 empty-string publishers in both frozen artifacts).
- Model-choice reading on the re-recorded artifacts (the reviewing-seat duty):
  - 219/219 snapshot citations carry publishers, 46 distinct names, all natural (`Consumer Reports`, `Infraspection Institute`, `Teledyne FLIR`, …). One host-like literal: `Energy.gov` (8 of 219) — Nit N2 below.
  - Comparison facts verified verbatim in their captures (4/4, checked by direct substring against capture text) and they answer the pages' comparison titles: efficiency comparisons for heater titles, acoustic-vs-infrared contrasts for the leak-detection title. Reading: sound.
  - Site-2 weave recordings: both comparison briefs carry `topic_facts` (ids `93900c6e202de645`, `2f0fb43d99fdf15b`); evidence records `topic_bindings` whose passages actually use the facts; rendered page attributes the claim to `Department of Energy` — fixture-network publishers there are "Department of Energy"/"Environmental Protection Agency" (the hand-written capture publishers), no host anywhere.
  - Snapshot judgments' comparison coverage is real-session output (excerpts verbatim from real captured pages `consumerreports.org`, `irinfo.org`, `flir.com`, `energy.gov`), not hand-written — done criterion 6 arrived through the real producer.
- Proof-validity audit: unit-proof check logs exist under `implementation/` for every claim in the report; the rebase mid-pass replayed onto unmoved main (pre- and post-refresh trees byte-identical, confirmed by tree-hash equality), so no proof was invalidated. `akrogon verify` green on `43b3f04abe` whose tree is the reviewed tree.
- Test-integrity audit:
  - `topic-facts-snapshot.test.ts` deletion of the STALE/refreeze legs: justified — the re-recorded artifact is frozen under the current producer, so the pre-leaf STALE verdict no longer exists as an input; the expectation would be false today. STALE semantics remain covered by `dilutor-fit.test.ts:99`, `pool-parity.test.ts:453/459/598`, `build-providers.test.ts:350`. Not the sole coverage — acceptable.
  - Byte baseline regeneration (`page-brief-baseline`): cited brief outcome (comparison fact must reach comparison briefs); verified empirically site-1 and site-2 fixture files are byte-unchanged (0 diff lines); the regenerated change is exactly the comparison brief plus site-3 routes rows.
  - `plumbing-plan-baseline.json` re-record: `_note` documents the capture procedure; my inspection of the key diff showed sitemap/persona hashes unchanged, only research-input keys moved — consistent with an input-following re-record, not an expectation rewrite.
  - `fit-helpers.ts` seed publisher and about-titles-stage drop: harness adaptations with in-code citations, no expectation moved.
  - Red-first evidence exists for the new behavior (`impl-red-prepare-briefs-c3`, plan-time red logs); plan-time red proofs recorded for the halt cases.
  - F1 missing-contact-pool leg considered and dismissed as a finding: with the current build writing no contact pool, the "present" leg is itself a no-pool scenario, so the contract coverage (contact draws independent of pools) is structurally intact — the `force: true` is the minimal correct adaptation.
- Docs sweep: no stale hostname-fallback text or six-kind lists anywhere in subroutines/docs; the two edited docs are the only kind-list/halt-text homes.
- AREA.md: no AREA.md files in the reviewed diff.
- Grants: weave re-record used 4 of 8 budgeted sessions in one invocation; snapshot re-record used its single covered session; both recorded with sizing rationale matching plan U4/U5. No unexplained paid activity.

## Nits

- **N1 — `--publisher ""` capture writes a blank publisher that slips the halt.** Reproduction: `topic-facts.ts --capture --url <u> --publisher ""` writes `publisher: ""` (the flag spreads its raw value); at freeze time `citation?.publisher ?? capture.publisher` yields `""`, which is not `undefined`, so `TOPIC_FACTS_INVALID` never fires and the fact is written with an empty publisher. Why deferred: schema-validated paths can never produce it (both schemas enforce `minLength: 1`); it requires an operator typing a deliberately empty flag value — a handcrafted input with no realistic source behind it; consequence is cosmetic (an empty string in an internal artifact). Promotion evidence: a real research/writer session or operator habit that actually produces blank `--publisher` values, or a consumer that misbehaves on empty publisher.
- **N2 — `Energy.gov` publisher literals (8/219) sit on the instruction's `never a host` line.** The re-recorded session chose `Energy.gov` for energy.gov sources. The captured text evidence is mixed: some captures print `Energy.gov` as the breadcrumb/masthead brand (4 hits on the articles pages, e.g. `Breadcrumb Energy.gov`), others extract no occurrence at all (0 hits, `Department of Energy` x3). The instruction `never a host or domain` collides with `exactly as the source page prints it` for a site whose brand is its domain — the rule has no satisfiable reading there, and the live pages do print ENERGY.GOV as the masthead even where extraction drops it. No recorded evidence contradicts the choice (the model browsed live pages, not the extraction). Why deferred: model-choice reading bar — a different reading is a Nit by rule; the ambiguity belongs to the instruction text, not this leaf's scope. Promotion evidence: a consumer-facing harm from the host-shaped label, or an operator ruling that domain-branded sites must resolve to the legal entity name.

## Operator actions

None.

## Footnote for the merge seat

Head `a752ba1e09` tree == verified tree; no re-verify needed for the tree. The two trailing commits are trailer-only empty commits the land gate itself demanded.

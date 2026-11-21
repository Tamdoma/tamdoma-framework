# Review A: about-reason-own-words (check.review)

Base `3e5b444c8`, reviewed head `e9b6e10f0`. Blind initial review. A also implemented this leaf.

## Verification evidence

- `akrogon verify` on the leaf head: green (receipt `450a37bc`, tree `5d36c204`, reused for the trailer-only amend of `778d853e4`, which has the same tree).
- Criterion proofs are in `implementation/report.md`: `check c1-direction-instructions-final: 0`, `check u2-record-l1: 0`, `check c3-fixture-network: 0`, `check u3-expectations-post: 0`, `check u3-refresh-recheck: 0`. No code changed after these runs except the README trailer amend, so nothing was rerun.
- Diff scope: 81 files. Outside `sites/site-{1..4}/04-content`, `sites/site-{1..4}/07-build` and `renderer-expectations/1.{0..11}.*.json`, only `page-kind-about.md`, `page-kind-home.md` and `fixture-network/README.md` changed. This matches plan U1–U3 and the design exclusions: no change to prep.md, page-kind-contact.md, `buildDirection`, `site_reason` values or About titles.
- Grant count: 1 of 2 invocations, 12 of 16 sessions, $4.48. One `check-u2-record-l*` log matches the one count line. No overrun.

## Criteria

- **C1:** both files carry the own-words rule naming both sources (field and quoting direction intent), in Duties and Validation. `site_reason` is gone from the "state only" parentheses, and the phrase stays for `topic_focus`, `research_method`, `voice`. The only other writer files naming `site_reason` are page-kind-contact.md and page-kind-thank_you.md (Inputs, plus contact's "consistent with" line). The design excludes those, and neither tells the writer to state the field.
- **C2 (model choice, read on recording `fixture-weave-rerecord-2026-11-20T08-45-46-666Z`):** I read all eight pages, body and frontmatter. Each gives its reason in new sentences. For example, site-2/home: "A job with several limits at once often needs a different answer than the textbook one", for "Complicated situations call for changes to standard advice." Also site-3/our-story: "The two meet badly when a quote leaves out costs your budget still has to carry", for "Honest budgeting counts the costs quotes tend to leave out." No page holds its reason sentence. Frontmatter besides `meta_description` is byte-identical to base (titles, slugs, url_paths), so About titles are untouched. Verify accepted the run.
- **C3:** the build records keep `renderer_version` 1.11.3, `site_url` and `built_at`. Only `dist_tree_hash`, `content` and `weave_manifest` moved (site-3 diff read). Each dist changed only its home and About-kind `index.html`. Expectations are green on head. The route correction in report C3 meets the equivalence guard: on base content the route reproduces every committed file except the coverage block from the `9db919131` helper change, wrong chrome inputs are rejected, and a rerun on head is byte-identical.

## Test-Change trailers

The phase move accepted the trailers. Every recorded fixture file and the README carry one, citing the recorder run, re-render or record step and the brief criterion.

## Docs

`fixture-network/README.md` line 66 now names this re-record. No other documented behavior changed.

## Findings

No Fix.

### Nits

- **N1, model-choice reading.** site-3/home line 20 and its `meta_description` reuse the clause "the costs quotes tend to leave out" from site-3's reason, inside reworded sentences. The rule forbids copying a sentence, and no sentence is copied. Deferred because this is a different reading of a recorded model choice, not a named harm. It would become a Fix with evidence that the clause repeats as a literal footprint across a real operator's networks, the harm #732 names.
- **N2, re-render route not committed.** The 07-build refresh had no runnable command in the repo, and each re-record leaf has rebuilt it (satellite-writer-contract, finding-remedy-records, this leaf's `implementation/proofs/refresh-07-build.ts`). Deferred because a committed runner is new machinery outside this leaf's scope. It would become a Fix if a re-record produced a wrong 07-build because the route was rebuilt differently.

## Verdict

nits

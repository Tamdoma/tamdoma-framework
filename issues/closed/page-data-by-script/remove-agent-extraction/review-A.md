---
verdict: nits
leaf: remove-agent-extraction
date: 2026-11-25
slot: A
base: 664098bb79ae6ab45b414d2a8dc31d069d3c768a
head: df1b3fa003a7
---

# Review A: remove-agent-extraction

Verdict: **nits**. Every done-criterion is proven and no Fix-grade defect found. Reverse confirmation found no surviving mirror read or write, no website blueprint `dev-extract-batch` dispatch, and no route of a website data defect to extraction. This review does not cover the paid live-proof re-recordings: implement correctly never ran them (the operator lane owns live `claude -p` re-recording), and the committed recorded evidence replays green.

Base `664098bb79` (rebased), reviewed head `df1b3fa003`, 20 branch commits. No `AREA.md` files in the diff. No `learnings/LESSONS.md` lines touched. No lesson claims to check.

## Per-criterion verification (green files in brackets)

1. **Mirror deletion.** `approved-page-data.js`/`verify-approved-page-data-fixtures.ts`/`test/approved-page-data/` gone; no `verification-gates.json` anywhere references `_approved` on main or head; EmDash strip/fill/convert clean; render-coverage kit migrated — `pass-verbatim-underscore-claim` migration claim verified against live kit source (no underscore-directory skip rule exists), `pass-approved-mirror-boundary` correctly deleted as mirror-only; offer-privacy runner reads `src/offers/<slug>/data/pages/privacy.json` `[end-pins, end-render-kit, ra-end-emdash, check-offer-privacy-run-fixtures-pass]`.
2. **parallel.md rewrite lane.** Diff is 3 lines exactly as planned: step 3 opens "The website lane extracts nothing: after the writer review, go to step 5"; extraction/finalize steps offer-scoped; step 5's "omit the website derivation inputs" corrected to "omit the derivation inputs" (accurate for the offer lane); L216 repair-exit text unchanged as plan required `[end-pins]`.
3. **Outcome evaluator.** `unit-outcomes.ts` keeps `ordinary`/`satellite-update`/`rendered-review`/`rendered-variety`; `extraction-review`, `familyEvidence`, `loadAssignments` and both call sites deleted; `batch-lane.ts` byte-identical to main — the verbatim-frozen carve-out per the corrected brief `[end-outcomes, ra-unit-outcome-proof, end-decomp]`. Rebase-conflict resolution against main's `statSync`/`artifactBytesAt` work re-verified green this pass `[ra-unit-outcomes-final]`.
4. **finished-site-review.md.** `write-batch` lane: rewrite steps 1–5 then gate rerun, no extraction. `design-compose-batch` lane: composition repair, build entry, gate rerun. Offer-lane correctness preserved because parallel.md steps 3–4 still carry the offer extraction repair — confirmed `development-render-verify` exists in the offer blueprint and this subroutine serves both lanes `[end-pins]`.
5. **Blueprints.** Three website blueprints + `_template.md` re-skilled to `dev-build-astro`/`route: data-extraction-finalize` on the vacuum phase; `repairs_with` absent from website data-verify; `advertising-landing-page.md` byte-identical (zero-diff verified); narrative blocks rewritten. The vacuum-phase route reading stands: contracts-verify requires a routed key, execution never dispatches it (zero-unit manifest advances without a skill), `default` is mandate-blocked for `parallel_mode: internal`, and the phase must survive because it owns the `--manifest` close sweep that commits derived `src/data` `[end-pins]`.
6. **Proof deletions.** `approved-render-coverage.test.ts` and `writer-proof.test.ts` deleted with documented pin corrections (each cites the real contradiction: mirror mechanism deleted / extraction-lane through and through); extraction legs of `run-unit-outcome-proof.ts`/`run-context-acceptance.ts`/`run-internal-gate-function-proof.ts` trimmed with offer-lane equivalents kept; spine stage-grep deletions for extraction-only stages 03/07 with kept-stage joins intact `[end-pins, ra-proof-deletions, end-voice-spine]`.
7. **Offer repair route.** `gate-repairs.ts`, `targeted/missing-fields`, `dev-extract-batch/SKILL.md` byte-identical to main; adapter test green post-change `[ra-gate-repairs]`. Website repair paragraph of `content-extraction-coverage.md` routes shape/copy to `write-batch` and binding counts to `design-create-compositions`; the `script:<family>/<page>` branch correctly retired (the website checker never runs, so the branch was dead).
8. **Census corpus migration.** 51 cases converted, 1 deleted (mixed-cohort, website-only shape — correct call). Sampled `pass-full` and `ref-list-or-prose-body`: unit-id substitutions in `expectIncludes` are input-shape consequences, not weakened expectations; census keys well-formed; `splitTitleDescription` credit carried into census form. Checker conversion verified in live source: single census mode, `missing --landing-census` halt, dead `--writer-manifest`/`--secondary` parsing gone, `writerSource` repointed `[end-corpus, end-regressions, end-rewrite]`.

## Changed-behavior docs check

- `coverage.md` (finalize): website lane now gates on derivation misfits only — matches the live check gating; offer lane command line uses census flags matching the converted checker. Stale sentence recorded as N1.
- `content-extraction.md`: mirror paragraphs replaced by the working-files-are-final statement — matches the deleted mirror and the brief's "no snapshot exists" model.
- `parallel.md` step 4–5, `finished-site-review.md` lanes: verified above.
- Index pointers: no `INDEX.md`/`docs/` pointers to deleted files survive (pins grep; render-coverage INDEX mirror mention reworded).

## Test-deletion legitimacy (sampled beyond the implementer's citations)

- `approved-render-coverage.test.ts`: deletion source is the deletion of the mirror CLI itself — an existing assertion can never pass again; verbatim pairing coverage remains in the kit fixture corpus. Legitimate.
- Regression-test trio (composition-spine/heading-only): deletion commits name the covering corpus cases per the duplicate rule; `splitTitleDescription` credit case carried into census form rather than dropped.
- `batch-lane-rewrite.test.ts` tests 7–8: migrated to a synthetic writer fixture with unchanged assertion shape — not weakened.
- Pin corrections `f33d00d937`/`7b03c2c01a`/`4d4c26c1ce`: each corrects an expectation contradicting a real, cited fact (pairing is synthetic coverage; the file is deleted by the leaf; the 300-char window is geometrically impossible beside the kept literal). All three meet the cited-source bar.

## Evidence and risks

- Frozen-citation guard passed at the phase move; receipt reuse legitimate: citation commits `3c5484536a`/`df1b3fa003` are empty commits carrying trailers (the sanctioned exception), tree byte-identical.
- Base-red separation documented in report §10; spot-verified the emdash build-seed reds reproduce at the base `[ra-base-red-emdash]` and are unchanged at head `[ra-end-emdash]`.
- `unit-outcome-consumers` test covers all evidence consumers of the deleted `family`/`representative`/`sampled_scope` fields — no orphaned consumer.
- Worker-provenance note: U4a (blueprints/docs) was completed and verified by A after its worker died mid-pass; the verification trail is in implement's check logs. Reviewed the resulting diff line-by-line this pass — nothing beyond the plan's D4/D8 readings.

## Nits

- **N1** — `finalize/coverage.md` frontmatter, `writer_content_path` description (line 50): says "the coverage checker's --writer and --writer-manifest on website runs". The `--writer-manifest` mode no longer exists and the coverage checker never runs on website runs. The input itself stays live and correctly required: `family-membership.ts check` consumes the writer manifest to resolve the coverage member set that scopes the hero gate. *Concern:* a future implementer editing this contract reads a false sentence. *Deferred because:* nothing reachable today consumes the input per the false description — the binding still resolves, the finalize runs correctly, and the sentence is documentation-inaccurate only. *Promoted to a Fix if:* any dispatch or contract-validation failure traces to this description, or a real run shows the input misbound.
- **N2** — `implementation/report.md` §9 cites "brief-4b.md's amendment block id lists" but brief-4b.md carries no amendment block; the per-case convert/delete detail survives only in commit messages and the worker transcript, not the leaf folder. *Concern:* future audits reconstructing the 51-case table must read commit trailers instead of one leaf artifact. *Deferred because:* the evidence chain is intact — every conversion is committed with its trailer and proven green by `end-corpus`/`end-regressions`; completeness of the audit trail, not correctness, is the gap. *Promoted to a Fix if:* a later audit or repair needs per-case reasoning that the commit messages do not in fact carry.

## Leaf question

None. The routed criteria are plain; the model-choice readings (vacuum-phase route, step-5 anchoring) are correctly reasoned and name their basis.

## Operator actions

None.

## Fix-checks

No repairs — nothing to re-check.

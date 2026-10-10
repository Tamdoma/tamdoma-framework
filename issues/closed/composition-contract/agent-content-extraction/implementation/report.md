# Implementation report: agent-content-extraction

Base: `1d0f1c422d82de316c2ecaaf64b7ed20d33ce416`. Head: `5bfa51b87` at implement close; check.fix head `d0faf7d06` (B repair `e490d4a94` + writer proof + checksums). Lane clean, no empty commits except the allowed trailer-only one.

## Execution mode (deviation recorded)

`implement: subagents` is configured, but all three Wave-1 workers returned
immediately with no filesystem or terminal tools (sa-1/sa-2/sa-3, transcripts
under the `agent-content-extraction-u{N}` session dirs), changing nothing.
Delegation was impossible, so A implemented inline in plan wave order
(U1→U2→U3→U4→U5→U6), committing one unit per commit on the lane. Briefs
`implementation/brief-1.md`…`brief-6.md` served as the work orders.

## Changed files and reasons

- U1 `93691e400`: all-agent dispatch (`compute-content-batch-assignments.md`),
  worker reads/steps/D6 rules (`dev-extract-batch/SKILL.md`), Mode A gate
  removal + dispatch wording (`content-extraction.md`), census → check pointer
  (`finalize/coverage.md`), `SECTION_SHAPE_MISMATCH` halt removal
  (`extract-template-family.ts`), `fail-shape-mismatch/` fixture deleted
  (form gates retired, brief criterion 5).
- U2 `d2fc57f2b`: new `check-extracted-entries.js` (post-extraction function
  check over the merged candidate-binding contract) + verifier + 18 fixture
  cases + `package.json` wiring.
- U3 `8163da576`: typed payload collection (`data-extractor.ts`, `INDEX.md`),
  opt-in `typed` floor exemption (mockup `types.ts`/`matcher.ts`, existing
  behavior unchanged), 3 render fixtures.
- U4 `af361206f`: writer free structure choice (`write-content` kit
  `contracts.md`/`templates.md`).
- U5 `f8c481607`: new `approved-page-data.js` save/diff + verifier + 3
  fixtures + Step 4 approval rewrite + assembly `_approved/` retarget +
  `package.json` wiring.
- Guard fix `c7ec183e7`: `check-batch-reads.ts` refuses explicitly marked
  modes (review_only/repair) with no declared reads — U1's lane removal had
  left review_only units passing preflight vacuously. Test updated with
  `Test-Change` trailer (brief criterion 1).
- Synthesis fix `89b9ea9d1`: match-all value coverage + exact cell matching
  (recorded output exposed both gaps); includes stage-6 recording, grown
  family, stub extensions, capture.ts stage-6.
- U6 `9bd918b07`: stage-10 re-record on stage-6 output, stage-6/7/11/12 spine
  cases, stage11-site scaffold, `stages.json`, README, capture.ts hardening;
  deleted duplicate `composition-authority-spine.test.ts` (covered by
  `composition-spine.test.ts` stages 2, 3, 10 over identical fixtures, plus
  5, 6, 7, 11, 12). `Test-Change` trailers on both test paths.

337 files changed, +5828/−799 (mostly fixtures + recordings).

## Commands run with results

- `bun run test:extract-template-family` → PASS (fewer cases; shape fixture gone).
- `bun run skills:scan` → compliant=91, failures=0.
- `bun run test:check-extracted-entries` → PASS, 18/18 cases.
- `bun run test:approved-page-data` → PASS, 3/3 cases.
- Render `verify-fixtures.ts` → PASS, 12/12 (9 existing + 3 typed).
- `bun run validators:verify-mockup-coverage-fixtures` → 30 pass, 0 fail.
- Criterion-1 grep (review_only/script_families in dispatch docs) → no match.
- Criterion-8 grep (mandate remnants in write-content kit) → no match.
- Criterion-9 grep (`extract-template-family` in spine test + stages.json +
  README + capture.ts) → no match.
- `test_changed` (parity + contracts:verify) → PASS (only pre-existing
  test-audit-backlink-portfolio warnings in an untouched skill).
- `test` (parity + contracts) → PASS.
- `bun run hooks:selftest` → 2605 pass, 6 todo, 0 fail, 180 files (111s).
- Deliberate breaks, each red then reverted: review_only line re-added (AC1
  grep), dropped step in pass-full entry (U2 suite), removed drift
  (approved-page-data drift case), removed caption in $TMPDIR copy (render
  verifier), dropped stat label in template copy (stage-12 negative).

Wall time (minutes+): selftest ~112s (×3 runs: baseline, guard-fix, final);
stage-6 live run ~90s; stage-10 live runs ~2–4 min each (5 attempts, see
below); astro fixture builds ~1s each (2 per suite run).

## Slow runs

- `--stage 6`: 1 run, kept. Sonnet-5-5 parent/medium/Skill-allowlist,
  sonnet-5-5/high child (15 transcript entries), consumer-u4. Recording:
  `recordings/stage-6/` with session/handoff/transcript/captures/output/meta.
- `--stage 10`: attempt a succeeded but session collection failed (stale
  consumer hook-state blocked the first Skill call; parent retried, leaving
  2 pretool captures); attempt b blocked by log-collision on attempt a's DONE
  log; attempt c failed on a stale consumer composer copy (fixed to read the
  committed recording); attempt d captured but its template broke `astro
  build` (shared MEMBERS const split away) and dropped `cta.body`; attempt f
  (final, kept) with objective lines for inline members + stored-field
  rendering. In-branch capture.ts fixes: full runtime-state wipe in
  syncConsumer (acceptance-consumer precedent), committed-recording input
  source, build-safety + stored-field objective lines.
- Reused stages: stage-2 recording untouched (bindings still cover grown
  sources; stage-5 suite guards it). Blocked checks: none — full cheap proof
  ran before the first live run; final proof after the last landing.

## Done-criteria evidence

1. Dispatch grep empty + contracts:verify PASS.
2. Stage-6 replay asserts items/rows/images/stats structures in both pages.
3. `test:check-extracted-entries`: 8 kinds fail named (11 cases incl. 3 N:1).
4. Same suite: `fail-missing-unit`.
5. Same suite: `form-mismatch-completes` (+ extractor suite green).
6. Same suite: 4 before/after pairs fail-then-pass.
7. `test:approved-page-data` + assembly `_approved/` retarget.
8. Writer-kit grep empty + canonical examples committed.
9. Stage-6 recording (launch/session/tier/meta verified) replayed in
   selftest; stage 7 real (exit 0); script stand-in deleted everywhere.
10. Stage-11 real build + stage-12 typed pass through `inputs.dist_root`;
    short typed values (`$50`) MATCHED, zero skipped.
11. Stage-12 mutated negative reds on both routes naming the dropped scalar.

## Known limitations

- N:1-shared sources: an H2 inside a shared source cannot be certified;
  shared slices with own price/step/caption relations may add noise.
  Fixtures keep N:1 slices to plain H3 paragraph slices.
- Nested-array price crossing surfaces as unbound-unit on the rows (still a
  named finding), not broken-relation.
- Coverage proves presence, not byte fidelity: unmatched values under
  matched keys pass silently beyond shape/blank/CTA rules.
- checkBinding's unbound-unit is replaced by a direct-match audit (headings
  never emit refs, avoiding expansion masking).
- Typed render census covers visible text only: no headings, alt, meta,
  link/image targets, or locators.
- Extractor script kept for legacy Mode B + reader-consistency,
  runner-reporting, extract-worker-reads-proof; dispatch and spine no
  longer invoke it.
- No identical-regeneration promise (approved diff is informational).

## Unverified criteria

None. All 11 done-criteria prove green above.

## check.fix 2026-10-09 (slot A, merge repair)

Finding: merge `framework:verify` red with two failures (review-B solo
merge attempt df030461, rebased head `9aa5918f3`). Both leaf-caused, both
repaired on that head.

- Runner reporting referenced the retired `fail-shape-mismatch` extractor
  fixture (brief criterion 5): now corrupts surviving `fail-field-empty`
  to prove failure aggregation. `test:sb-runner-reporting` 29/29 green.
- Offer-privacy model + doc contract pinned the pre-mirror privacy paths
  that U5 moved under `_approved/` (brief criterion 7): model, contract,
  seeds, and untouched-assertions retargeted to the mirror.
  `test:sb-offer-privacy` and `test:sb-offer-reporting` green.
- Full proof at final head: selftest 2803 pass / 0 fail / 196 files,
  test_changed (parity + contracts) green. Merge reruns `framework:verify`.

## check.fix 2026-10-08 (slot A, Handed to A: B/F6 only)

B repaired every other Fix (repair head `e490d4a94`); this pass owns only
B/F6, the locked real-writer proof. Lane work on top of the repair head:

- New proof fixture `.claude/hooks/tests/fixtures/writer-proof/`: two unit
  specs, per-page custom compositions, writer + extraction recordings,
  thin deterministic render scaffold, capture driver.
- Live writer run (write-batch, 2 units): attempt 1 superseded (worker used
  `/images/` paths, violating the locked `/public/` media prefix gate);
  attempt 2 kept — sonnet-5-5 parent/medium/Skill-allowlist, sonnet-5-5/high
  child (8 entries), consumer-u4, both units done. Output carries price
  tiers, bullets, comparison/spec tables, H3 feature rows, 2 captioned
  galleries, and links only to `/contact/` + own routes.
- Live extraction run (dev-extract-batch over the writer output): attempt 1
  superseded (my objective listed non-component keys; worker emitted a
  phantom `headline`); attempt 2 kept with keys pinned to SectionContent
  Props — CUSTOM `sections` envelope, items/rows/images structured.
- `check-extracted-entries.js` gained `--composition` dir mode
  (`<unit_id>.json` per unit, mirroring production `custom/[slug].json`)
  plus synthesis repairs the recorded output exposed: symmetric inline-
  marker stripping, markdown link-pair extraction, and joint coverage for
  units split across consecutive values (bold lead + body). U2 suite green
  (19 cases incl. new `pass-composition-dir`); proof check exits 0.
- New `writer-proof.test.ts` (15 tests): both recordings (dispatch, argv
  pins, tier, meta, logs), writer structures via real `buildInventory`,
  entry shapes, real check CLI over the recorded pair, real pinned-Astro
  build + publish contract, real typed coverage (shorts `$185`/`$165`/
  `$225` MATCHED, zero skipped).
- Render leg is deterministic harness (thin pages over recorded entries),
  not a third live run: assembly intelligence is already proven by the
  stage-10 recording; the render path is content-agnostic and proven by
  stages 11-12 over identical structure kinds. No recording hand-patched.
- Slow runs: writer ~2 min x2, extraction ~2 min x2. Prior criteria
  evidence reused; full proof below re-ran at final head.

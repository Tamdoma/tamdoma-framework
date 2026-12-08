# U2 ledger — composition chain trim

Written 2026-12-04 by worker U2 at worktree `site-build-spine-trim-u2`, creation commit a68771f027cb807fdd90e9891556d4f9f59483f2.

Rule (D2): the after-run case list plus this ledger's KEEP/MERGE entries account exactly for the baseline case list. Per-file reconciliation: every baseline case appears exactly once below as KEEP, MERGE (name changed, assertions kept or folded) or DROP. The junit diff (normalized testcase names, pass/fail kept) equals this ledger exactly.

## composition-spine.test.ts — 106 baseline → 63 after

Diff summary (added = merged/collapsed case names, gone = baseline names replaced or dropped):

```
+ finalize recording: receiving-contract run :: Gate 0 read the IA file bound as ia_path
+ finalize recording: receiving-contract run :: records one design-create-compositions dispatch at its pin
+ stage 10: dev-assemble-batch recording :: records one dev-assemble-batch dispatch at its pin, finishing DONE
+ stage 2: design-create-compositions recording :: records one design-create-compositions dispatch at its pin, finishing DONE
+ stage 5: candidate-binding function check :: link CTA positives: external destinations accepted and ref-bound href resolves
+ stage table :: lists all 12 stages exactly once, owned real and unowned stand-in
- (49 baseline names, itemized below)
```

### stage table (2 → 1)

- MERGE `lists all 12 stages exactly once` + `owned stages are real, unowned stages are labelled stand-ins` → `lists all 12 stages exactly once, owned real and unowned stand-in` — R-MERGE: one outcome (the stage table's classification), two assertions folded.

### stage 2 recording (7 → 4)

- MERGE `records exactly one design-create-compositions dispatch` + `child transcript matches the pin it was recorded at` + `the recorded Stage 2 composition finishes successfully` → `records one design-create-compositions dispatch at its pin, finishing DONE` — collapsed recording case per plan (dispatch+skill+tier+DONE).
- DROP `parent launch used the recorded model/effort with Skill allowlist` — R-DETAIL: capture-launcher argv/cwd membership pins, no pipeline outcome.
- KEEP `produced composition is template-composition-v1 service` — required-field verdict.
- KEEP `every recorded section carries a contract-shaped binding` — structure verdict.
- KEEP `recorded vocabulary manifest is keyed by consumer IDs` — consumer-key classification.

### stage 3 normalization (6 → 6)

KEEP all six: `authority unions match the four declaration forms`, `every section resolves a unique consumer ID`, `per-edge consumer counts: writer edges 2+0+2+1, props-only edge zero`, `conditional combined section carries conditional: true`, `multi-source and props-only sections require an explicit consumer`, `duplicate consumer across sections is detectable` — objective union/id/count/collision outcomes, plan-explicit.

### stage 5 candidate-binding (46 → 15)

KEEP:
- `unmodified recording produces zero findings on every member page` — the gate verdict.
- `crossed service/price claims across props are claimed units (V11 P18)` — the one positive crossed-claim arm of the collapsed V11 set.
- `reversed ordered steps fail broken-relation` — broken-relation negative + the V11 negative arm.
- `negative: a dropped bound unit reports unbound-unit naming page and consumer` — unbound-unit negative.
- `negative: an emptied source reports blank-shown on that member page only` — blank-shown negative.
- `negative: two bindings sharing a source without unique slices report n1-unresolved` — n1-unresolved negative.
- `negative: a non-array stats prop reports props-misfit` — props-misfit negative.
- `negative: a non-route ctaHref literal reports unresolved-ref` — unresolved-ref negative.
- `negative: binding identity, sources and ref membership report binding-invalid` — binding-invalid negative.
- MERGED KEEP `literal values are judged by shape, not prop name (#643)` — literal-shape merged case (now carries scalar primitive-type arms and prose/scheme-boundary arms folded in; placeholder-target negative lives here).
- MERGED KEEP `media values must exist beneath assetRoot after the prefix gate` — media merged case (now carries the external-media unresolved arm and the CLI media-absent arm folded in).
- MERGED KEEP `link CTA positives: external destinations accepted and ref-bound href resolves` — link-CTA positive arm (external-destination and ref-bound arms folded).
- KEEP `a ref list consumes multiple sources in order` — ref-list positive arm.
- KEEP `CLI derives shared-source consumers without shared_with metadata` — CLI exit-code + classification.
- KEEP `CLI prints an unmatched writer unit as EVIDENCE and exits clean (criterion 2)` — CLI exit-code + EVIDENCE classification.

MERGE (assertions folded into a kept case):
- `writer links and CTA literals accept supported external destinations` → `link CTA positives…` — positive arm consolidation per plan.
- `ref-bound ctaHref resolves through the claimed link or text href` → `link CTA positives…` — same.
- `CLI reports unresolved-ref for media absent beneath the asset root` → `media values must exist beneath assetRoot…` — media cases collapse to one per plan.
- `literal primitive types must match Props without coercion` → `literal values are judged by shape…` — literal-shape set collapse per plan.
- `prose and bad targets stay apart on the scheme boundary` → `literal values are judged by shape…` — same.

DROP (each with class):
- `dropping a price row leaves its units unbound` — R-DUP: unbound-unit negative kept (recording-mutated case).
- `crossed full-row claims across suffixed props are claimed units (V11 P18)` — R-DUP: V11 P18 positive arm (set collapsed 8 → 2 per plan).
- `separate unnumbered price destinations claim their units (V11 P18)` — R-DUP: same.
- `separate step props across props claim their units (V11 P18)` — R-DUP: same.
- `matching service/price prop suffixes pass` — R-DUP: same.
- `unpriced spec-table rows produce no price parts or price findings` — R-DUP: same positive family (zero broken-relation / zero findings over claimed price rows).
- `currency-code and symbol-adjacent rows yield service and price parts` — R-DETAIL: inventory-shape internal detail; the outcome (claims bind) is proven by the kept positive.
- `crossed bindings over code-priced rows are claimed units (V11 P18)` — R-DUP: V11 positive family.
- `crossed suffixed caption/image props bind nothing to document order (V11 P18)` — R-DUP: V11 positive family.
- `a price ref on an unpriced row fails unresolved-ref` — R-DUP: unresolved-ref negative kept.
- `a price ref on an unpriced row fails n1-unresolved when the source is shared` — R-DUP: n1-unresolved negative kept.
- `a link CTA target without its label fails` — R-DUP: blank-shown negative kept.
- `negative: a form CTA missing submit/action props reports blank-shown` — R-DUP: same.
- `shown optional CTA label requires its optional target` — R-DUP: same.
- `negative: a bare unresolvable ctaHref literal reports unresolved-ref` — R-DUP: unresolved-ref negative kept.
- `negative: a bound link CTA label without its href reports on the href` — R-DUP: blank-shown/unresolved-ref negatives both kept.
- `negative: a literal ctaHref on a form-shaped CTA reports the fake-href unresolved-ref` — R-DUP: unresolved-ref negative kept.
- `unsafe links and external media remain unresolved` — R-DUP: unresolved-ref negative kept; its external-media positive-negative arm folded into the media merged case.
- `an outside-source declaration covers an empty shown prop (criterion 4)` — R-DUP: negative arms are blank-shown/binding-invalid (both kept); positive zero-findings arm duplicates `unmodified recording produces zero findings`; outside-declaration positive not in the binding keep list.
- `negative: a prop outside the component Props map reports props-misfit` — R-DUP: props-misfit negative kept.
- `negative: scalar Props types reject mismatched literals and values` — R-DUP: props-misfit negative kept.
- `a literal "Word: text" heading or label is prose, never an unresolved ref` — R-DUP: prose arm folded into the literal-shape merged case.
- `ref bindings skip literal shape judgment but keep real findings` — R-DUP: dangling-ref arm is unresolved-ref negative (kept); skip arm duplicates zero-findings.
- `literal wrong shapes still report props-misfit` — R-DUP: props-misfit negative kept.
- `CLI rejects a numeric literal in the real stats heading string prop` — R-DUP: props-misfit CLI verdict, same rule proven.
- `loadComponentProps parses real stubs and fails closed on unparseable source` — R-DETAIL: parser internals; the loader behavior verdict is proven by the component-loader cases end to end.
- `CLI reports props-unavailable for a missing astroComponent file` — R-DUP: props-unavailable negative; the kept `matched unreadable entries are named findings, never crashes` case proves the same rule code on the same CLI including the missing-file arm.
- `CLI reports binding-invalid when binding identity disagrees with the section` — R-DUP: binding-invalid negative kept.

### stage 6 derivation (3 → 3)

KEEP all: `committed stage-10 composition byte-equals the migrated stage-2 recording`, `derived page data byte-equals the committed stage-10 inputs` (byte-equality, the spine mechanism), `committed inputs key entries by consumer ID under sections, conditional on plumbing only` (the one envelope copy per plan).

### stage 7 check (2 → 2)

KEEP both: `the derivation re-runs clean in check mode`, `check mode rejects a missing bound writer section` — verdict + PAGE_DATA_MISFIT refuse behavior.

### stage 10 assembly recording (7 → 4)

- MERGE `records exactly one dev-assemble-batch dispatch` + `child transcript matches the pin it was recorded at` → `records one dev-assemble-batch dispatch at its pin, finishing DONE` — collapsed recording case (dispatch+skill+tier+DONE).
- KEEP `output page reads derived data through normalizePage and renders the scaffold components` — required fields.
- KEEP `handoff names the root rest route file for the service family` — handoff root-route verdict.
- KEEP `output route file uses getStaticPaths at the project-relative data depth` — route-mechanism verdict.
- DROP `staged spec carries per-member writer routes` — R-DETAIL per plan (membership already proven in stage-6 inputs).
- DROP `recorded inputs carry the derived TEMPLATE envelope for both pages` — R-DUP per plan (stage-6 envelope copy kept).

### finalize recording (5 → 4)

- KEEP `drafted handoff binds ia_path, never the removed ia_pages alias` — classification.
- RENAME+TRIM `Gate 0 read the IA file bound as ia_path and passed its assignment check` → `Gate 0 read the IA file bound as ia_path` — behavioral IA-read proof kept; its assignment-check invocation hoisted to start position (D8) so the check runs once, not per-case. Counted as KEEP with renamed case.
- KEEP `the recorded run finishes with the gates passing` — verdict.
- MERGE/RENAME `records exactly one design-create-compositions dispatch at the pin it was recorded at` → `records one design-create-compositions dispatch at its pin` — already the collapsed tier case for this single-session recording.
- DROP `resolver draft resolved and wrote the dispatch handoff` — R-DUP per plan (the handoff-binds case proves the resolution outcome).

### landing recording (6 → 4)

- KEEP `prep resolved and planned the base page CUSTOM on the offer route` — prep-plan classification.
- KEEP `the composed page is custom/landing-page.json on the offer route` — composed-page verdict.
- KEEP `finalize resolved and Gates 0 + 12 passed on the composition` — gates-pass verdict.
- KEEP `each stage records one dispatch at the pin it was recorded at` — collapsed tier case (one case covering prep/compose/finalize).
- DROP `the recording names the copy recording it consumed` — R-REC per plan.
- DROP `landing components exist in the recorded producer map` — R-DETAIL per plan.

### stage 9 action check (5 → 4)

- KEEP `unmodified recording produces no action findings and no UNVERIFIED records` — zero-findings positive.
- KEEP `a cta-role section showing no action prop reports action-missing` — action-missing negative.
- KEEP `a conditional cta-role section whose sources are present reports condition-resolved` — condition-resolved target semantics.
- KEEP `flagged Gate 12/13 CLI emits no findings or UNVERIFIED on the recording` — flagged-CLI clean run.
- DROP `a placeholder ctaHref literal fails placeholder-target` — R-DUP per plan (placeholder-target negative covered in stage 5's literal merged case).

### stage 11 (2 → 2), stage 12 (9 → 9), component loader (4 → 4)

KEEP all: stage-11 build and dist-publish cases; all nine stage-12 typed-coverage classifier outcomes (typed verify, red lane, image-metadata, label-body pass, label-body fail, noncanonical shown, secondary archetype, unclassified path, nested unclassified, literal-CTA link classing); all four loader cases (needs-creation, inline, matched-unreadable, root-resolution) — distinct exists/refuse outcomes, plan-explicit.

## family-membership-spine.test.ts — 24 baseline → 15 after

KEEP: `recordings index lists the writer, planner and composer recordings`; `stage 1: recorded planner manifest carries the complete family members list`; `stage 1: published batch assignments carry the family unit and fit accounted for it`; `stage 2: recorded writer artifacts are a real writer manifest covering the census`; `stage 4: resolver on the recorded writer census resolves the recorded pages[] set` (exit-0 + spawn hoisted to start position per D8; the test asserts the hoisted result); `wireframe briefs: recorded prep specs carry the live briefs and H1…`; all eight stage-8 hero cases unchanged: `recorded service hero resolves on every member with no findings`, `recorded custom about hero resolves with no findings`, `bound title rendered outside H1 fails; display rendered as H2 fails` (already the merged H1/H2 negative — both arms in one case, so no further merge needed), `hero display without a bound H1 is a named missing value`, `H1-only writer source names its missing display value`, `recorded about hero carries the mockup eyebrow literal and reports the CTA conflict`, `planner emits approved evidence and the composer run reads it`, `hero without display props skips` (distinct skip classification, kept per plan §4.5).

MERGE: `writer recording: checkChildTier passes on every recorded dispatch` + `composer recording: checkChildTier passes on every recorded dispatch` → `writer and composer recordings: checkChildTier passes on every recorded dispatch` — one tier case covering both recordings per plan.

DROP (all R-STANDIN): `stage 3 stand-in …`, `stage 5 stand-in …`, `stage 6 stand-in …`, `stage 7 stand-in …`, `stage 9 stand-in …`, `stage 10 stand-in …`, `stage 11 stand-in …`, `stage 12 stand-in …` — fixture-presence exists checks whose substance is proven by the real replay cases.

## extract-template-family-spine.test.ts — 3 baseline → 3 after

KEEP all three unchanged: `extracted data matches the recorded goldens and passes render coverage`, `by_page members extract their own alt and manifest image`, `a child-links table extracts as child-listing items`.

## Validator hoist (D8)

- `check-page-plan.ts` — NOT hoisted. The CLI requires `--phrases --competition --marks --business` inputs (readInputs reads all four unconditionally) plus ia frontmatter and navigation markdown; the committed `family/ia/` inputs carry only `architecture.md` (a heading-and-ascii-tree document with no frontmatter) and `page-plan.yaml` (a stamped-shape route list). Per the brief this is a ledgered gap, not a patch. Gap evidence: `check u2-red-pageplan-tamper: 0` — one byte corrupted in `family/ia/page-plan.yaml` (`plumber` → `pluxber`), spine fully green (63 pass), restored after. The input fails no spine case because nothing validates it.
- `family-membership.ts check` — hoisted to a `beforeAll` at start position in both composition-spine (over stage-2 compositions + finalize-inputs census) and family-membership-spine (over the recorded census/compositions). Runs once per file, not per-case. Tamper proof: `check u2-red-pages-member: 1` — the beforeAll fails the whole file when the recorded census is inconsistent with `pages[]`.
- Wireframe inputs (`live/wireframes/`) and design-system tokens — no validator exists (per plan D8 + inventory); gaps stand.

## Planted reds (criterion 6) — all captured, all restored, fixtures clean after

- (a) corrupt one byte in `family/content/writer/service-pages/plumbing.md` (`repairs` → `repaixs` in the intro section) → red at `stage 6: derived page data byte-equals the committed stage-10 inputs` as planned: `check u2-red-plumbing-byte: 1` (62 pass, 1 fail, exactly the byte-equality case).
- (b) drop `drain-cleaning` from recorded `pages[]` in `recordings/stage-2/output/templates/service.json` → red: `check u2-red-pages-member: 1`. Mechanism note: the red surfaces at the hoisted family-membership validator in beforeAll (exit 1: the resolver's resolved family no longer matches the census expectation), which fails the file including the stage-5 zero-findings case, rather than at the zero-findings case's own assertions — the in-test stage-5 harness hardcodes its page list, so the validator hoist is what catches this mutation. Deviation from the planned surface ledgered here.
- (c) remove `plumbing-repair` from the writer census copy `recordings/write-content/artifacts/content/manifest.yaml` → red: `check u2-red-census-member: 1`, beforeAll hoist reports `FAMILY_MEMBER_NO_WRITER_PAGE plumbing-repair` — the resolver itself catches the missing census member ahead of the stage-1 assertions.
- (d) alter one golden byte in `recordings/stage-10/inputs/page-data/services/plumbing.json` (`Workmanship` → `xorkmanship`) → red at `extracted data matches the recorded goldens and passes render coverage`: `check u2-red-golden-byte: 1` (2 pass, 1 fail).
- After every mutation: `git checkout -- <file>` restore, `git status` verified clean of fixture changes (0 lines).

## Transcript strip — byte counts before → after (per transcript)

Rule applied: every entry keeps `type`, `agentId`, `sessionId` (+ `effort`, `message.model` where present); Bash tool_use blocks keep `{type, id, name, input.command}`; Read tool_use blocks keep `{type, id, name, input.file_path}`; the finalize transcript's IA-read pair keeps its paired `tool_result` with `{tool_use_id, is_error, content}` (exactly the one pair the finalize test inspects). All other entry types and fields stripped.

| transcript | before | after | reduction |
|---|---|---|---|
| design-compose-batch/dispatch-1/transcript.jsonl | 574679 | 12763 | 97.8% |
| finalize/transcript-child.jsonl | 694788 | 43140 | 93.8% |
| landing/compose/transcript-child.jsonl | 482415 | 5708 | 98.8% |
| landing/finalize/transcript-child.jsonl | 596710 | 19638 | 96.7% |
| landing/prep/transcript-child.jsonl | 472235 | 13901 | 97.1% |
| page-planner/transcript.jsonl | 512251 | 20834 | 95.9% |
| stage-10/transcript-child.jsonl | 695734 | 8846 | 98.7% |
| stage-2/transcript-child.jsonl | 708083 | 27919 | 96.1% |
| write-content/dispatch-1/transcript.jsonl | 640165 | 11295 | 98.2% |
| write-content/transcript.jsonl | 1003308 | 25542 | 97.5% |
| **total** | **6380368** | **189586** | **97.0%** |

Every transcript beats the ≥70% target. Consumer proof: all deletion-run readers green after the strip (below).

## Fixture deletions — deleted files with reasons

Static scan: capture scripts (`scripts/capture*.ts` — byte-frozen — plus `record-composition-spine.ts`) name transcripts, `captures/` hook snapshots, `claude-result.json`, `operator-values.json`, session/handoff/log/meta files, `create.txt`/`sync.txt`, `handoffs/*.json`, `artifacts/**` (wholesale copies: unit-specs, content, compositions, logs) and `copyCapture`'s loose pre/post/subagentstop files. Reader tests consume `family/` wholesale (seedFamilyConsumer copyDir), `stage11-site` wholesale (spineBuild cpSync), `happy`/`moved`/`negative`/`route-forms-distinct`/`oversized`/`wireframes/stem-set` wholesale or per-file through family-resolver/family-artifact/family-secondary-conflicts, `finalize-inputs` wholesale (withCompositions cpSync), `live/` entirely (T4-frozen). The only files neither a reader nor any capture names:

- DELETED `recordings/landing/compose/output/unit-outcomes.json` + `.lock` — batch-lane runtime state files accidentally committed in the recording output; no reader and no capture names them (output dir copies in capture-landing-composition enumerate specific outputs).
- DELETED `recordings/landing/finalize/output/unit-outcomes.json` + `.lock` — same.
- DELETED `recordings/write-content/artifacts/content/unit-outcomes.json` + `.lock` — same.

Restored files: none — no reader went red on any deletion (all deletion-run proofs green on first pass).

## Deletion-run evidence (all after transcript strip + deletions)

```
check u2-delrun-composition-spine: 0            (63 pass)
check u2-delrun-family-membership-spine: 0      (15 pass)
check u2-delrun-extract-template-family-spine: 0 (3 pass)
check u2-delrun-conditional-consumer-ts-binding: 0 (3 pass)
check u2-delrun-family-artifact: 0              (6 pass)
check u2-delrun-family-resolver: 0              (35 pass)
check u2-delrun-family-secondary-conflicts: 0   (2 pass)
check u2-delrun-batch-lane-fixtures: 0          (26 pass)
check u2-delrun-extracted-entries-regressions: 0 (5 pass)
check u2-delrun-finished-site-review: 0         (33 pass)
check u2-delrun-heading-only-ref: 0             (10 pass)
check u2-delrun-page-data-guidance: 0           (18 pass)
check u2-delrun-receiving-contract-draft: 0     (262 pass)
check u2-delrun-recording-driver-cleanup: 0     (12 pass)
check u2-delrun-recording-driver-inputs: 0      (8 pass)
check u2-delrun-removal-pins: 0                 (31 pass)
check u2-delrun-wireframe-readers-move: 0       (9 pass)
check u2-delrun-section-reader: 0               (12 pass)
check u2-delrun-client-voice-spine: 0           (198 pass)
```

csp-spine.test.ts NOT run here — U4 owns it this wave (per brief step 7); noted for A: csp-spine carries no content reference into composition-spine fixtures (only a comment mention), so U2's deletions cannot implicate it.

## T2 after-run junit evidence

```
check u2-final-composition-spine: 0             (63 pass, junit)
check u2-final-family-membership-spine: 0       (15 pass, junit)
check u2-final-extract-template-family-spine: 0 (3 pass, junit)
```

Normalized diffs vs baseline: composition-spine before 106 after 63 (added 6 merged/collapsed names, gone 49 — itemized above, exact match to this ledger); family-membership before 24 after 15 (added 1 merged tier case, gone 10 = 8 stand-ins + 2 tier cases); extract-template-family identical. No case absent from both ledger and after-run; no case skipped.

## T4 frozen-path re-verification

sha256 of all 23 frozen paths in scope (22 under `composition-spine/live/`, plus `composition-spine/family/ia/architecture.md`) re-verified against `implementation/baseline/t4-frozen-paths.txt` at the end of the unit: **23/23 hashes equal**. No capture script, no `live/` file, no `family/ia/architecture.md` modified (the transcript strip and deletions touch none of them).

## Log paths

All run-check logs under `implementation/`, pattern `check-u2-<label>-*.log`. Baseline comparison XMLs in `implementation/baseline/`; after XMLs at `$TMPDIR/u2-final-*.xml` of the run session (content reproduced by the diffs itemized above).

## check.fix reversal — 2026-12-04 (review-B F2)

REVERSED DROPS: three price-cell-evidence cases restored to stage 5 on the real-source evidence of the Korvat regression (332 false broken-relation findings on unpriced spec values; issues/closed/composition-finalize-findings/price-cell-evidence, Tamdoma/tamdoma-framework#557):

- `unpriced spec-table rows produce no price parts or price findings` — was dropped as redundant with the kept crossed-price positive; the reversal proof shows the positive does not catch the pre-fix matcher regression.
- `a price ref on an unpriced row fails unresolved-ref` — was dropped as covered by generic unresolved-ref negatives; no generic negative exercises price-part absence.
- `a price ref on an unpriced row fails n1-unresolved when the source is shared` — same reversal.

Deliberate-break proof: matcher reverted to pre-fix `/(?:\d|[$€£])/` form in a temporary edit → exactly these three cases red, all other 63 green (`check checkfix-red-price-matcher: 1`); product restored byte-identical, final green 66/66 (`check checkfix-green-restored: 0`). The `currency-code and symbol-adjacent rows yield service and price parts` positive stays dropped: B's paired run shows it passes even on the broken matcher, so the kept crossed-positive covers it. Composition final count: 66 cases.

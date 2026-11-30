# research-sourced-facts — execution plan

Combined leaf: publisher names on every citation (#921) plus comparison pages joining the sourced-fact page kinds (#925). Both threads modify the producer `scripts/topic-facts.ts` and its binding surfaces, and the second cannot exist without the first — comparison facts are meaningless unnamed. Zero regressions; every legacy path repaired in the same landing. No remaining ambiguities. Keyed findings and decisions in this plan cite `design.md` F1/F2/F3/D1–D7.

## Plan-time verification (facts established before the units below)

- **V1 — `readCitationPublishers` stays.** `design.md` F2 deletes it only if `FitInput.citations` already carries publisher. It does not: `scripts/dilutor-fit.ts:136` builds the fit input through `readPlanCitations`, and `skills/_shared/scripts/site-draws.ts:597-614` validates shape but drops `publisher`. `scripts/topic-facts.ts:279` reads the raw frozen file precisely to recover it. The helper stays as the single raw-read path; nothing is deleted. Citation `c1` in the design's verification surface is satisfied by this record.
- **V2 — the citations overwrite is dropped (the smaller repair).** `design.md` F1 names the plan choice. Dropping the overwrite means `test/topic-facts.test.ts` rebinds against the citations file the real `build-pools` freezes from `observations-pools.json`. That file's binding `citations_sha256` is rewritten in the same sandbox on every build, so no committed artifact's recorded hash moves: `00-network/citations.json` in the fixture network is a static input, never hash-asserted. No bound test sees a changed hash. Regenerating the 260-entry fixture would rewrite a real frozen input and cascade through every fixture-network executor (`run-fixture-network.ts` `execPoolBuild` probes accepted citation URLs byte-for-byte) plus the snapshot tree. Plan-time edits made the drop stand: `observations-pools.json` entries gained publishers, the overwrite and its comment are gone, and the EPA error-title capture case stopped relying on the overwrite's side effect (it seeds its own capture file).
- **V3 — the site-2 weave recording is bound; the conditional re-record is a unit, not a contingency.** Both fixture-network comparison pages are on site-2 (`standard-vs-high-efficiency-heaters`, `acoustic-vs-infrared-leak-detection`). The comparison template gains a facts duty (D5), so both briefs gain a `topic_facts` field and the recorded bodies must bind real fact ids. `readiness.yaml` grants[3] covers exactly this.
- **V4 — pilot-trials judgments need no hand-authoring.** The snapshot's network is the fixture-network control, so its draw includes the same two site-2 comparison pages. Re-recording the snapshot (D7) runs a real research session whose `--preview` lists the comparison pages and whose judgments cover them — done criterion 6 arrives through the real producer, not an edit.
- **V5 — the committed `00-network/citations.json` (260 entries, no publishers) stays publisherless on purpose.** It is the living proof input for done criterion 1's old-file leg; overwriting it in any consumer is refused.

## Unit registry

- **U1 — publisher requirement and fact-name halt (#921).** Schema, docs, producer, tests. Covers done criteria 1, 2 and design D2/D3/D4.
- **U2 — comparison joins the topic-fact kinds (#925 producer half).** Producer kind list, schema copy, quickref-adjacent docs, tests. Covers done criteria 3, 4 and design D6/D7 producer legs.
- **U3 — the comparison writer template gains the facts duty.** One file, plus byte-stability checks. Covers design D5.
- **U4 — fixture weave re-record of the two site-2 comparison units** (paid, granted). Covers done criterion 5.
- **U5 — pilot-trials snapshot re-record** (paid, granted). Covers done criteria 6, 7.

U1 and U2 are independent file sets except `topic-facts.test.ts` (already committed at plan time). U3 is independent. U4 and U5 require U1–U3 landed in the tree the recorders run, so they follow. No remaining ambiguities.

### U1 — publisher requirement and fact-name halt

1. **`schemas/pool-observations.schema.json`**: on the citation entry, add `publisher` with `minLength: 1` (the convention `title` and `url` already use — a whitespace-only string is not separately policed anywhere in this schema family) and add `publisher` to the entry's `required` array.
2. **`schemas/citations.schema.json`**: unchanged — publisher stays optional so old frozen files load (done criterion 1's leg, `design.md` D2).
3. **`subroutines/discovery/search-pools-citations.md`**: delete every "optional" framing of publisher; the instruction names the organization's name exactly as the source page prints it, never a host (done criterion 7's producer leg). Exact lines: the "URL, title, publisher where stated, source URL" enumeration becomes "URL, title, publisher as the source page prints the organization, source URL", and the surrounding sentences stop treating a missing publisher as acceptable.
4. **`scripts/topic-facts.ts`**:
   - `resolvePublisher` drops the hostname fallback entirely: citation publisher first, then capture publisher, and when neither exists the freeze raises `HALT: TOPIC_FACTS_INVALID` naming the page (`site_id/slug`), the fact's source URL, and the remedy `--capture --url <url> --publisher <name>`. The halt fires at resolve time for every judged fact, so it precedes any write (atomicity rule already in place: validation completes before the atomic write).
   - `boundFactsInput` is otherwise unchanged (V1); the preview already prints citations with `publisher?`.
   - Nothing else in this file changes: `--capture --publisher` already exists.
5. **`subroutines/finalize/topic-facts.md`**: state the halt and its remedy — an unnamed source refuses the freeze `TOPIC_FACTS_INVALID` naming page, URL and the `--capture --url <url> --publisher <name>` fix (done criterion 7's producer leg).
6. **Tests already committed at plan time** (`7f22cd3a8e`): `build-pools.test.ts` missing/blank-publisher halts and frozen-carry case; `topic-facts.test.ts` rewritten publisher/halt case; `pool-parity.test.ts` publisherless-citations compatibility fence. The implementation makes the red ones pass without touching them, except: `writeSeededFacts` in `test/fit-helpers.ts` must write its seeded capture **with a publisher** (`buildCaptureRecord({..., publisher: 'Seeded Fixture Publisher'})` or similar constant). This is a test-harness seed change, not a proof-test change: at HEAD the hostname fallback is gone, and the seeded capture is the seed facts' only name source when citations carry none (pool-parity strips publishers). Every `writeAllEligible` consumer depends on this.

### U2 — comparison joins the topic-fact kinds

1. **`scripts/topic-facts.ts`**: `TOPIC_PAGE_KINDS` gains `'comparison'` (append after `'geo_cluster'` to minimize diff).
2. **`schemas/topic-facts.schema.json`**: the second copy of the kind list in `pages.items.properties.page_kind` becomes `{ "type": "string" }` (design D1 — it was always redundant with the pattern-locked slugs, and deleting it removes the double-maintenance failure class entirely).
3. **`subroutines/finalize/topic-facts.md`**: the "Only `blog_post`, `article`, `topic_hub`, `question_detail`, `topic_cluster` and `geo_cluster` pages carry facts" sentence gains `comparison`.
4. **Tests already committed at plan time** (`7f22cd3a8e`): the fixture network's judgments file covers both site-2 comparison pages with verbatim excerpts from two new hand-written captures (`energy.gov/plumbing-note-heater-comparison` publisher "Department of Energy", `epa.gov/plumbing-note-leak-detection-comparison` publisher "Environmental Protection Agency"); `topic-facts.test.ts` has the preview/uncovered/freeze case. The implementation makes them pass without touching them.

### U3 — comparison writer template

1. **`subroutines/targeted/page-kind-comparison.md`**: add `topic_facts[]` to "Inputs to splice" (the brief entries with excerpt, publisher, source URL — matching what `page-brief.ts` already emits) and one duty: compare the subject's named options in prose using the facts where they bear on the comparison. No naming/attribution wording in the template — the quickref owns the fact-source rule once (the plan-time read of `topic-fact-docs.test.ts` confirms the test scans the template but only asserts the rule does not duplicate; the single-rule-mention test `the topic-facts writer rule lives once in the quickref` must stay green).
2. Byte-impact checks: `prepare-briefs` test fixtures embed `topic_facts` only when facts exist, and the template text is rendered into writer contexts — the byte baselines (`page-brief-baseline-fixture.ts`) do not embed template text, so no baseline moves. If implementation discovers one does, the baseline regenerates in the same unit and the diff is inspected.

### U4 — fixture weave re-record (paid, grants[3])

```bash
akrogon run-check --name fixture-weave-rerecord -- bun .claude/workflow/scripts/record-fixture-weave.ts --grant "fixture-weave re-record under the 2026-11-11 operator grant" --units site-2/standard-vs-high-efficiency-heaters,site-2/acoustic-vs-infrared-leak-detection --max-sessions 8
```

Sizing: `--max-sessions 8` = 2 create sessions + 1 copy judgment + headroom for finalize/verify/repair cycles on 2 units, capped well under the recorder's hard 24-session invocation limit. The green `fixture-weave-rerecord` observation in `issues/timings.jsonl` (about-identity-title, 2026-11-20) ran 10.6 minutes for eight units including two chrome units; two units here plan at a fraction of that, minutes not hours. The grant names no minute budget; the session count is the enforcement surface and it is enforced by the recorder's own launch guard.

Sequence: run once U1–U3 are green in the tree. The recording lands in `satellite-network/test/fixture-network/sites/site-2/04-content/` — the two pages' briefs, evidence, and rendered bodies gain real `topic_facts`/`topic_bindings`. The re-record runs inside the same paid-run check; the recording's own verify/repair cycle is the validator. `run-fixture-network.test.ts` is re-run after (see proof map).

### U5 — pilot-trials snapshot re-record (paid, grants[2])

```bash
akrogon run-check --name record-snapshot -- bun .claude/workflow/scripts/run-satellite-live-replay.ts trial --record-snapshot
```

Sizing: the grant covers at most one real network-research `claude -p` session, and the recorder's composition launches exactly one — no session flag exists or is needed. The full replay wall-clock is the prefix sum of recorded step durations (research ~10 min dominates, finalize/verify/render tails ~15–30 min) plus the session itself; previous full-network research sessions of this shape ran in the 10–20 minute band. Size: tens of minutes. Rerun trigger: research instructions, page kinds, or producer behavior changes that reach the recorded session (this leaf is exactly such a change).

Sequence: run last, after U1–U4 land and every free proof passes, because the snapshot re-records the whole research prefix at HEAD — including the new publisher instruction text in `search-pools-citations.md` and the comparison coverage in `--preview`. The re-record refreshes `topic-facts-judgments.json` and `topic-facts.json` with comparison pages judged by the real session and every citation carrying its publisher in `citations.json` (already true: sampled entries carry natural names). Then `topic-facts-snapshot.test.ts`'s reviewed-fact leg is re-checked and its exact-excerpt expectations updated only if the new session's verbatim excerpts differ — any such update is a test expectation regeneration in the same unit, inspected before commit.

## Done-criteria proof map

Every test command runs through `akrogon run-check` at check time; each line names the size and the rerun trigger. Commands run from the repository root of this worktree.

- **Done 1** (publisher required; named citations freeze carrying the name; old publisherless frozen files still load and pass):
  - `bun test ./.claude/skills/arch-discover-providers/test/build-pools.test.ts` — seconds (observed 2.5s). Rerun: schema or build-pools edits. Red proof: `plan-red-build-pools-c1` (the missing-publisher case fails at base; blank and carry cases pass as regression fences).
  - `bun test ./.claude/skills/arch-discover-providers/test/pool-parity.test.ts` — minutes (single-file suite; the publisherless case alone observed under 1s filtered). Rerun: citations, fit or facts binding edits.
- **Done 2** (hostname fallback deleted; named publishers credit; unnamed source halts naming page, URL, remedy; no host anywhere):
  - `bun test ./.claude/skills/arch-discover-providers/test/topic-facts.test.ts` — seconds (observed 0.5s). Rerun: topic-facts producer or schema edits. Red proof: `plan-red-topic-facts-c23` / `-c23b` (halt leg expects exit 1 and gets 0 at base because the fallback still saves the freeze).
- **Done 3** (comparison in kinds; schema copy plain string; drawn comparison pages preview, halt uncovered, freeze):
  - same `topic-facts.test.ts` run. Red proof: `plan-red-topic-facts-c23b` (preview lists zero comparison pages at base).
- **Done 4** (fixture-network `topic-facts --check` passes with comparison coverage):
  - `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/ -t "facts"` or the targeted `run-fixture-network.test.ts` — minutes. Rerun: fixture inputs, producer bindings, or the executors. The committed judgments + captures (plan-time inputs) are the coverage.
- **Done 5** (weave templates target comparison; writer sessions receive facts; bindings pass):
  - `bun test --isolate ./.claude/skills/write-satellite-content/test/topic-fact-docs.test.ts ./.claude/skills/write-satellite-content/test/write-templates.test.ts` — seconds. Rerun: template or quickref edits.
  - `bun test ./.claude/skills/arch-discover-providers/test/verify-network.test.ts` — seconds. Rerun: verify-network binding checks.
  - The re-recorded evidence itself (U4 output) is proof the writer session received facts and recorded bindings: `run-fixture-network.test.ts` green after the re-record, minutes.
- **Done 6** (snapshot judgments carry comparison entries; citations publisher names):
  - the U5 re-record itself plus `bun test ./.claude/skills/arch-discover-providers/test/topic-facts-snapshot.test.ts` — minutes. Rerun: snapshot contents or facts binding.
- **Done 7** (docs: instructions require the printed name, finalize names the remedy, template facts duty):
  - `write-satellite-content/test/write-docs.test.ts` (byte coverage) and `topic-fact-docs.test.ts` — seconds. Rerun: any of the three docs.
  - Plus the grep-level evidence quoted in this plan's implementation report.

## Sweep runs

After the unit proofs, in order:

1. `bun test --isolate ./.claude/skills/arch-discover-providers/test/` — minutes. The whole producer suite: build-pools, pool-parity, topic-facts, dilutor-fit, snapshot, docs.
2. `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/ -t facts` then the full `run-fixture-network.test.ts` — minutes to tens of minutes. The executor chain end-to-end over the re-recorded fixture.
3. `bun run test:satellite-content` — minutes. Write-side suites (verify-network, prepare-briefs, assemble-page, templates, docs).
4. `bun test .claude/skills/arch-plan-satellite-network/test/ --isolate --parallel=4 --timeout=30000` — minutes. Plan-side suites that seed facts through `writeAllEligible` (`run-plan-preview`, `swap-runner`, `trial-prepare`, cadence helpers) — the `writeSeededFacts` publisher seed is what keeps them green.

Free proof sizes observed at plan time: `topic-facts.test.ts` 0.5s, `build-pools.test.ts` 2.5s, filtered pool-parity case 0.7s. No restart boundaries needed; every suite re-runs whole.

## Citations

Design: `design.md` (F1 overwrite choice, F2 helper, F3 fixtures, D1 schema copy, D2 citations schema, D3 capture flag, D4 finalize doc, D5 comparison template, D6 kinds/test fixture, D7 snapshot). Brief: `brief.md` (done criteria 1–7, fail-first rule). Contracts: `docs/reference-index.md` satellite sections. Plan-time runs: `implementation/check-plan-baseline-topic-facts-*.log`, `implementation/check-plan-red-build-pools-c1-*.log`, `implementation/check-plan-red-topic-facts-c23-*.log`, `implementation/check-plan-red-topic-facts-c23b-*.log`, `implementation/check-plan-pool-parity-citations-*.log` (exit 0 — the publisherless-citations fence passes at base exactly as the criterion requires it to keep passing at HEAD).

## Implementation notes

- 2026-11-28: criterion 3's `prepare-briefs` leg was planned in the brief but the synthesis left it out. The case was written before any product change in implement: the baseline fixture gains one comparison page with a frozen fact, `prepare-briefs.test.ts` gains its brief-proof case, shown red at base (`impl-red-prepare-briefs-c3`: the facts schema enum refuses comparison, exit 1). The byte baseline regenerated with the comparison brief added and site-3 routes lists gaining the new page; site-1/guide-01.json and every site-1/site-2 file are byte-untouched as the criterion pins.
- 2026-11-28: `write-satellite-content/test/write-docs.test.ts` in the proof map does not exist; the template-doc proofs actually run through `page-kind-brief-fields.test.ts`, `cross-site-copy-rule.test.ts` and `topic-fact-docs.test.ts`. Corrected command evidence is in report.md.
- 2026-11-28: the comparison coverage case in `topic-facts.test.ts` drives the draw through the real fixture-chain executors (`execNetworkInit`/`execPoolBuild`/`execDilutorFit` over `seedRun`) instead of the hand-assembled sandbox: the hand version seeded a different ledger and ownership state and drew different comparison pages (four vs the chain's two), which no single committed judgments file can cover under the not-a-drawn-page refusal. Assertions unchanged.
- 2026-11-28: two test inputs gain publishers under the new rule (A's correction of wrong planned inputs, no expectation changed): `writeSeededFacts`' seed capture in `fit-helpers.ts` (without it every `writeAllEligible` seed halts the freeze) and the C4 shared-source capture in `topic-facts.test.ts`. The `readCitationPublishers` helper stays as plan decision V1 recorded.

- 2026-12-01: For brief criterion 5, the named pilot replay reads the recorded observations through the finalize route. The kept research execution log and identical before/after observations and citations hashes show that the session carried forward the seed publisher labels and judged fresh comparison facts. Apply seat judgment to the labels and comparison facts in those artifacts. The new discovery instruction’s effect on publisher selection remains unproven by this replay.

- 2026-11-29: check.repair F1 corrected one wrong plan premise. U1 step 1 parenthesized that "a whitespace-only string is not separately policed anywhere in this schema family"; in fact `reason`/`evidence` on the same schema's choice record carry `"pattern": "\\S"`, so `publisher` follows that family convention (`minLength` alone is a length rule, not a nonblank rule). The freeze resolve treats a whitespace-only publisher as absent on each source independently (blank never masks the other source's real name; blank on both halts like an unnamed source), and the `--capture --publisher` argument rejects a whitespace-only value as a usage error. No criterion weakened: the blank refusal criterion 1 states is exactly what is enforced.

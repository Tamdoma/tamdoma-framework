# Plan: photo-anatomy-crop

Slot A synthesis, 2026-11-28. Sources: `brief.md`, `design.md` (anatomy-view.md taken 1a/2a, signposts 4a/6a/7a/8a), `readiness.yaml`, live checkout at `/home/ivan/.akrogon/worktrees/framework/photo-anatomy-crop`.

## Decisions

- **D1 — Rule constant moves to 1.2.0 with one view-neutral sentence.** `PHOTO_RELEVANCE_RULE_VERSION = "1.2.0"` in `.claude/skills/_shared/libraries/satellite-review-records.ts`. `PHOTO_RELEVANCE_RULE_TEXT` gains exactly one sentence, placed after the anatomy-and-objects clause and before the closing "Judge from the image bytes" sentence: `Before a pass, view each visible hand, foot and face in a crop of the image at its own pixels or larger.` This is design 1a's verbatim sentence; the brief's rendering of it is a paraphrase of the same sentence, not a conflict (see conflict note below). Design locks the sentence as view-neutral: it states what the reviewer must see, not how, so placement lane and rendered review read one text. The model-knowledge reason (charting): vision input is downscaled near 1.15 MP, so a full 1600px-frame hand loses detail; a crop at native scale keeps digits countable.
- **D2 — Synced copies follow in both rule homes.** `rendered-satellite-review.md` and `photo-gate.md` are edited by hand (`check-photo-relevance-rule.ts` has no write mode): the stated rule text, the `` version `1.2.0` `` tokens in the rule paragraphs, and the two `"rule_version": "1.2.0"` strings in rendered-satellite-review.md's example review JSON. The checker pins these three homes verbatim; the drift tests in `photo-relevance-rule.test.ts` keep independent expected results. Both subroutine frontmatter `version:` lines stay untouched — #869's bump changed no frontmatter version either (8d71bdbe06).
- **D3 — Crop path and removal (Open for the plan, resolved).** Crops land under the working repo root's gitignored `.temp/photo-crops/<site_id>/entry-<index>.png` and are deleted after the verdict they fed. Grounding: `.temp/` is gitignored and already the recorder's scratch root; the forked reviewer's Bash is admitted by `pretool-bash-lease.ts` (which refuses only `select-mockup.ts`/`approve-checkpoint.ts` for forked callers) and `.temp` inside the repo passes `pretool-read.ts` `scopeAllows`; sharp cropped, enlarged and removed a real case photo at charting (readiness.yaml proof, 2026-11-28). Per-site folder keyed by `<site_id>` so nothing collides across units; removal after the verdict keeps nothing stale between rounds.
- **D4 — Both lanes get a crop-mechanics pointer (Open for the plan, resolved: yes).** The Photos paragraph in `rendered-satellite-review.md` and the placement instructions in `photo-gate.md` each gain one operational sentence in a paragraph separate from the verbatim rule copy (the checker's paragraph-scan constrains only the rule paragraph): name sharp (`sharp` ships in `package.json`), extract the region holding each visible hand, foot or face, enlarge to at least native size into `.temp/photo-crops/<site_id>/entry-<index>.png`, read the crop, delete it after the verdict. Reason: #869 taught that rule text alone did not produce the close view (anatomy-view.md, signpost 6a), and the crop mechanics are not obvious — extract coordinates, enlargement and the disposal path must be told once. The rule sentence itself stays view-neutral per 1a; the how lives in the lane instructions, the smallest possible addition.
- **D5 — `prior-review.json` rule_version moves to 1.2.0.** The photo-carry case's `case/sites/site-1/08-review/prior-review.json` verdict moves `rule_version` 1.1.0 → 1.2.0, exactly as #869's 8d71bdbe06 moved 1.0.0 → 1.1.0 with a Test-Change trailer. Reason: seeding rebinds every verdict `input_key` under the current rule at seed time (`seedPriorReview` → `photoInputKey` default), so a case verdict must read as judged under the *current* rule — otherwise the re-recorded recording's carry file carries entry 0 whose `rule_version` is stale, and `requirePhotoVerdicts` (rule_version must equal the current constant) plus the re-derived writer would refuse. A 1.1.0-keyed verdict expiring is what happens on real networks (signposts 4a, cost stated), but the case models a coherent current-rule prior, which is what makes the recording carry entry 0 like the recorded case intends.
- **D6 — Test-file maintenance rides the product commit.** `photo-carry.test.ts`'s `verdict()` helper moves `rule_version` "1.1.0" → "1.2.0" in the product commit (with Test-Change trailer): it must move with the constant, and moving it before the bump would break the current-suite comparisons. `photo-relevance-rule.test.ts` was already updated at plan time in the test commit (707024d1aa): the pin asserts `1.2.0` and the crop sentence. `photo-verdicts.test.ts` needs no edit: it reads the constant and its 1.0.0-refusal case stays valid.
- **D7 — Re-record all four cases serially after the product commit lands.** Order: stub, nav-wrap, photo-carry, distinct-15 (shortest recorded sessions first: 48 s, 76 s, 119 s, 151 s wall in current evidence.json; a failed case surfaces earliest). Each run: `akrogon run-check --name rerecord-<case> -- bun .claude/workflow/scripts/run-unit-outcome-proof.ts --kind rendered-review --case .claude/hooks/tests/fixtures/unit-outcome/rendered-review/<case>/case` from the leaf worktree, in the foreground, one at a time. Constraints driving this: the consumer rebuilds from the committed lane HEAD and throws on a dirty tree (so the product commit lands first), the lane `.flock` and the paid `claude` sessions forbid parallelism (the brief names `.temp/proof-34b/consumer` the shared resource making runs go one after another), `git archive HEAD` picks up the worktree's committed 1.2.0 rubric so `rubric_blob` in the new evidence.json matches the pin. Grant: `readiness.yaml` standing 3b grant covers exactly these operations on the logged-in claude account; the seat compares operation, target, identity and bounds per run and records the grant reference in implementation/report.md. After the four runs, commit every rewritten `recording/` tree plus the README provenance updates in one commit; then the criterion-3 proof runs.
- **D8 — Recording READMEs follow the re-record.** `nav-wrap` and `photo-carry` recording READMEs say "Captured on 2026-11-25 UTC under photo rule 1.1.0"; after re-recording they state the new date and photo rule 1.2.0. `copyEvidenceToFixtures` never touches README.md, so this is a two-line human-doc edit in the recordings commit. `distinct-15` and `stub` READMEs carry no rule version and stay untouched.
- **D9 — Proof commands are the brief's own, nothing added.** C1 proof `bun run framework:verify:cheap` (the brief names it; it is also `checks.cheap` verbatim), C2 proof the photo-carry test file, C3 proof the replay suite, C4 no proof (model choice). No `merge_checks` additions; the leaf adds no whole-suite requirement.
- **D10 — Conflict note for review.** The brief renders the crop sentence as "before a photo passes, each visible hand, foot and face is viewed in a crop of the image at its own pixels or larger" while the design's locked decision 1a states "before a pass, view each visible hand, foot and face in a crop of the image at its own pixels or larger". The design wins (its verbatim sentence is the locked one); the difference is voice only, same requirement. No other brief/design conflict found. Standing dissents stay out of scope per design: B's tiles plus paid catch-rate probe (rejected 1b/2b), C's malformed-hand recorded case (rejected 2b, expected-value case for a model choice).

## Read-first paths

- `.claude/skills/_shared/libraries/satellite-review-records.ts` — `PHOTO_RELEVANCE_RULE_VERSION`/`_TEXT` (lines 33-41), `photoInputKey` (rule identity in the key), `buildPhotoCarry` (carry match by recomputed key), `writeSiteReview`/`parseSiteReviewValue`.
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` — the rubric the recordings pin by blob id; Photos paragraph, example JSON, `carry_path` frontmatter description.
- `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md` — the placement lane's rule copy under `## Placement agent instructions`; photo-gate-scoped-run rewrites other lines of this file concurrently (file overlap only, no dependency, merge order).
- `.claude/skills/test-audit-satellite-network/scripts/check-photo-relevance-rule.ts` — the agreement checker: verbatim text, rule-paragraph semver scan, example-JSON verdict versions. Read before editing either subroutine.
- `.claude/skills/test-audit-satellite-network/test/photo-carry.test.ts`, `photo-relevance-rule.test.ts` — the criterion test homes (already extended at plan time).
- `.claude/workflow/scripts/run-unit-outcome-proof.ts` + `lib/rendered-review-case.ts` + `lib/context-acceptance-consumer.ts` — recorder, seed rebind mechanics (`seedPriorReview` recomputes `input_key` under the current rule), dirty-tree refusal, lane lock.
- `.claude/workflow/scripts/check-unit-outcome-proof.test.ts` — rubric pin and replay machinery (41 tests green at baseline).
- `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/*/recording/README.md` — provenance lines for nav-wrap and photo-carry.
- `issues/chart/satellite-repair-loop/forks/anatomy-view.md` + `forks/signposts.md` — decisions 1a/2a, cost statement (every placed photo re-judged once), vision-downscale finding.
- `docs/reference-index.md` (configured `grounding.index`), `.claude/skills/AREA.md`, `.claude/workflow/AREA.md` — area maps; `issues/config.yaml` — `checks.cheap = bun run framework:verify:cheap`, `merge_checks.verify = bun run framework:verify`.
- `learnings/LESSONS.md` — no lesson governs this mechanism directly; the 2026-09-26 doc-gate lesson (grep every claim describing a changed surface) is why D8 greps rule-version claims across READMEs.

## Interfaces needed

None new. `photoInputKey` and `requirementsFingerprint` already hash rule text and version, so carry expiry and fresh review requests need no code (design: consumers section). The leaf edits text, one JSON field, one test helper constant, and re-recorded fixtures.

## Waves

Every wave ends up holding exactly one unit — U2's paid recordings depend on U1's committed edits, and the four recorder runs inside U2 serialize on the shared `.temp/proof-34b/consumer` lane. **Serial-solo**: A implements this plan itself, no workers.

| Wave | Unit | Owns | Depends on |
|------|------|------|------------|
| 1 | U1: rule 1.2.0 in the three homes + case verdict + helper | `.claude/skills/_shared/libraries/satellite-review-records.ts`, `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md`, `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md`, `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-1/08-review/prior-review.json` (one field, Test-Change), `.claude/skills/test-audit-satellite-network/test/photo-carry.test.ts` (helper constant only, Test-Change) | test commit 707024d1aa (done at plan) |
| 2 | U2: four re-recordings + README provenance | `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/{stub,nav-wrap,photo-carry,distinct-15}/recording/**`, the two README lines | U1 committed; shared test resource: `.temp/proof-34b/consumer` lane + paid claude sessions |

Restart boundaries: the leaf restarts per case. Each recorder run is independent — a failed or interrupted run is re-run for that case alone; committed cases already re-recorded are not re-run unless their evidence deviates. A `check.fix` round mid-recordings restarts only the outstanding cases.

Doc checklist (one line each): `rendered-satellite-review.md` — reviewer-facing doc, edited (rule copy, version, example JSON, crop pointer, carry_path sentence). `photo-gate.md` — agent-facing doc, edited (rule copy, version, crop pointer). `rendered-review/{nav-wrap,photo-carry}/recording/README.md` — human docs, edited (capture provenance moves to rule 1.2.0 and the new date). `rendered-review/{distinct-15,stub}/recording/README.md` — checked, no rule-version claim, untouched. `docs/`, `.claude/docs/`, README.md, AREA files — checked by grep, no photo-rule version claims, untouched. `.claude/skills/test-rendered-satellite-batch/SKILL.md` — carries no rule version, untouched.

## Criterion proofs

### C1 — The three rule homes hold the 1.2.0 text and version and agree

- **Observation**: the real boundary is the verbatim-copy agreement across the constant and the two subroutine files. Before: all three hold 1.1.0, no crop sentence. After: constant, both paragraphs and the example JSON read 1.2.0 with the crop sentence; the checker prints `OK rendered-satellite-review` / `OK photo-gate`. Product failure caught: a half-done bump or drifted copy — one lane judging photos by a different rule than the other, which is exactly the silent-skew state the checker exists to refuse.
- **Command** (the brief's own; `checks.cheap` verbatim, minutes, rerun on any edit to the three homes or the checker):

```
akrogon run-check --name c1-cheap -- bun run framework:verify:cheap
```

- **Test**: `photo-relevance-rule.test.ts` (the version pin now asserts 1.2.0 + crop sentence; the three drift tests — text drift, version drift, example-version drift — already hold the agreement property at the checker boundary). Red at planning recorded: `check c1-rule-pin: 1` — `expect(PHOTO_RELEVANCE_RULE_VERSION).toBe("1.2.0")` fails, actual "1.1.0".
- **Condition trace** (three homes agree): decision D1/D2 can break it by editing only some homes. Case: the existing `photo-relevance-rule.test.ts` drift cases cover the checker; the live-surface half-bump violation was shown red at planning by a temporary edit dropping "digits," from the live `rendered-satellite-review.md` — `check c1-drift-break: 1` recorded `FAIL rendered-satellite-review: ... missing PHOTO_RELEVANCE_RULE_TEXT verbatim` — reverted. No other decision reaches this condition.
- **Baseline**: `check c1-cheap-baseline: 0` recorded green before any product edit.

### C2 — A photo verdict judged under 1.1.0 on unchanged bytes is not carried under 1.2.0 and is listed to judge

- **Observation**: the real boundary is `buildPhotoCarry` matching stored verdict keys against keys recomputed under the current rule identity over the staged site's unchanged inputs (photos, sitemap, page bodies). Before: a verdict keyed under rule 1.1.0 matches the current 1.1.0 key and is carried (the miss-forever state of #917). After: the same bytes produce no match, the entry lands in `judge`, and the entries keyed under the current rule still carry. Product failure caught: carried 1.1.0 verdicts surviving the bump, which would re-apply the exact carry-keeps-the-miss mechanism the leaf exists to break.
- **Command** (seconds, rerun on any edit to the carry key, the rule identity or the test):

```
akrogon run-check --name c2-carry-expiry -- bun test ./.claude/skills/test-audit-satellite-network/test/photo-carry.test.ts
```

- **Test**: the new case "a prior verdict keyed under rule 1.1.0 is judged again, not carried" — keys entry 0 under the embedded literal 1.1.0 rule identity (`RULE_1_1_0`), asserts `judge` equals `[0]` and `carried` is `[1, 2]`. Red at planning recorded (inherent violation state, no separate temporary break needed — the pre-bump rule *is* the violation the criterion removes): `check c2-carry-expiry: 1` — `expect(carry.judge).toEqual([0])` fails because the keys match while 1.1.0 is current; green after the bump.
- **Condition trace** ("on unchanged bytes"): the test stages inputs once and writes no byte between keying and carry-building, so a key drifted by input mutation cannot masquerade as rule expiry — and the input-mutation halt is separately proven by the existing case "an input_key that differs from the recomputed key halts naming the entry". Condition "is listed to judge": covered by the same assertion (`judge` `[0]`), not a count of passing cases. No plan decision can reachably break the inverse direction (current-rule verdicts still carry): `verdict(root, 1|2)` keys them under the current identity and asserts `carried` `[1, 2]`.

### C3 — The four committed recordings stand under the new rubric, re-recorded from real runs

- **Observation**: the real boundary is the rubric content pin plus the recorded-output replay: each recording's `evidence.json` `rubric_blob` equals the git blob id of the current `rendered-satellite-review.md` bytes, and every recording replays — seeded-file snapshot sha-verified, log facts re-parsed identical, evaluator dispositions identical, child tier pinned, case result asserted. Before: pins green under the 1.1.0 rubric. After U1's rubric edit lands and before re-recording: the pin names all four recordings stale — that red is expected mid-leaf and is the proof the pin catches a stale recording. After re-recording: 41 tests green. Product failure caught: recordings silently certifying reviewer behavior under instructions no longer shipped — fixtures lying about the current rubric.
- **Command** (seconds, rerun on any rubric edit or recording change):

```
akrogon run-check --name c3-replays -- bun test ./.claude/workflow/scripts/check-unit-outcome-proof.test.ts
```

- **Recording runs** (the live half; minutes each — 48-152 s recorded session walls plus consumer rebuild and `bun install`; sized hours for all four serially as an upper bound, expected well under one hour; rerun trigger per lifecycle paid-session rule: the rubric is a model-facing input and the edit reaches photo verdicts, so one fresh paid run per case is required and already granted):

```
akrogon run-check --name rerecord-stub -- bun .claude/workflow/scripts/run-unit-outcome-proof.ts --kind rendered-review --case .claude/hooks/tests/fixtures/unit-outcome/rendered-review/stub/case
akrogon run-check --name rerecord-nav-wrap -- bun .claude/workflow/scripts/run-unit-outcome-proof.ts --kind rendered-review --case .claude/hooks/tests/fixtures/unit-outcome/rendered-review/nav-wrap/case
akrogon run-check --name rerecord-photo-carry -- bun .claude/workflow/scripts/run-unit-outcome-proof.ts --kind rendered-review --case .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case
akrogon run-check --name rerecord-distinct-15 -- bun .claude/workflow/scripts/run-unit-outcome-proof.ts --kind rendered-review --case .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case
```

Model-facing inputs: the rubric bytes (1.2.0 text + crop pointer), the case seeds, the pinned child `claude-opus-5-5` medium. Recording: `<case>/recording/` (committed). Real consumers that replay it: `check-unit-outcome-proof.test.ts` and the `photo-carry.test.ts`/`photo-verdicts.test.ts` recording replays.
- **Condition trace** ("each re-recorded from a real run", "one after another"): the serial constraint is structural — the lane `.flock` serializes concurrent builds and a dirty-tree refusal stops a consumer rebuild over uncommitted output, so no decision in this plan can parallelize or fake the runs; the recorder itself launches real sessions (the launch argv and session metadata are asserted in the replay tests: `argv` carries no skip flag, `session_id` non-empty, child tier pinned). The pin-catches-stale property is proven by the existing machinery test "the rubric pin names each recording whose rubric_blob is wrong or missing" (constructs missing/wrong/one-byte-flipped blobs and asserts naming) — a count of passing cases would not prove it, and none is used.
- **Baseline**: `check c3-replays-baseline: 0` recorded green at plan (41 pass) before any rubric edit.
- **Budget note**: no parameterized minute/session budget exists for the recorder; cost evidence recorded per run in evidence.json (`wall_seconds`). Sized from current evidence walls (48+76+119+151 s sessions) plus consumer rebuilds; generous upper bound one hour for the four serial runs.

### C4 — Whether the re-recorded verdicts viewed each hand, foot and face in a crop (model choice)

No test, no case, no deliberate break — the choice itself is the reviewer's. The reviewing seat reads the new recordings' photo verdicts `shows` and evidence: the real artifacts are `<leaf worktree>/.claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/recording/files/seo/satellite-network/u8-photo-carry-net/site-1/08-review/site-review.json` (the only case carrying photo verdicts) plus its `log.md` and `agent-*.jsonl` transcript copy in the same recording dir. The run the leaf makes anyway is the photo-carry re-recording (C3); a choice never buys a paid call by itself. What stays unproven, stated in the implementation report: the catch rate on real malformed photos — whether reviewers actually open crops and whether malformed anatomy is caught at rate — and, per the brief, whether the #917 reviewer opened the photo files at all.

## Kept runs

Recorded at plan.synthesis (red states and baselines; implement-phase greens land in the implementation report):

- `check c2-carry-expiry: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-repair-loop/photo-anatomy-crop/photo-anatomy-crop/implementation/check-c2-carry-expiry-1795899946828-3506440.log` — intended red before the bump: `a prior verdict keyed under rule 1.1.0 is judged again, not carried` fails, `expect(carry.judge).toEqual([0])` — keys match while 1.1.0 is current. 30 pass, 1 fail.
- `check c1-rule-pin: 1 .../implementation/check-c1-rule-pin-1795899985845-3611551.log` — intended red before the bump: `expect(PHOTO_RELEVANCE_RULE_VERSION).toBe("1.2.0")` fails, actual "1.1.0". 7 pass, 1 fail.
- `check c1-drift-break: 1 .../implementation/check-c1-drift-break-1795899997644-3614337.log` — temporary drift of the live `rendered-satellite-review.md` ("digits," dropped): `FAIL rendered-satellite-review: missing PHOTO_RELEVANCE_RULE_TEXT verbatim`. Reverted, never committed.
- `check c3-replays-baseline: 0 .../implementation/check-c3-replays-baseline-1795899989542-3612027.log` — 41 pass, 0 fail at the pre-leaf head.
- `check c1-cheap-baseline: 0 .../implementation/check-c1-cheap-baseline-1795900035227-3616067.log` — `bun run framework:verify:cheap` green at the pre-leaf head.

Test commit on the leaf branch before any product code: `707024d1aa test(photo-anatomy-crop): rule 1.2.0 crop-sentence pin and 1.1.0 carry expiry, red before the bump` — two Test-Change trailers, one per existing-file case.

Credentials: `readiness.yaml` declares no inputs and `akrogon status photo-anatomy-crop` shows no `Missing:` lines — the standing 3b grant covers the paid recording sessions on the logged-in claude account; no operator blocker.

## Implementation notes

- 2026-11-28: brief/design rendering of the crop sentence differs in voice only; the design's verbatim locked sentence is used (D10).

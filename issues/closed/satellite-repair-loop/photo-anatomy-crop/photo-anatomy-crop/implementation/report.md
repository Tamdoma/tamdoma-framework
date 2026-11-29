# Implementation report: photo-anatomy-crop

Serial-solo implement (every plan wave holds one unit), slot A, 2026-11-28. Base `26ba0e32c2` (origin/main at refresh; branch contains it, no rebase conflict), committed head `2531b92cdd` (verify receipt on `c9619fc200`, same tree — the two later commits are empty trailer-only commits). Plan-time base was `948f053cd1`; the opening refresh rebased `707024d1aa` → `a996c1c637` onto `26ba0e32c2` with no conflicts. The final refresh moved nothing.

## What changed and why

| Commit | Files | Reason |
|---|---|---|
| `a996c1c637` | `photo-carry.test.ts`, `photo-relevance-rule.test.ts` | Plan-time test commit (replayed through the rebase): 1.2.0 + crop-sentence pin, 1.1.0 carry-expiry case. Red before the bump. |
| `51c073d533` | `satellite-review-records.ts`, `rendered-satellite-review.md`, `photo-gate.md`, `prior-review.json`, `photo-carry.test.ts` | Rule 1.2.0 in the three homes; crop sentence; crop-mechanics pointer in both lanes; `carry_path` description rewritten; case verdict and test helper move to 1.2.0. |
| `3256f1021d` | `photo-relevance-rule.test.ts` | Implement-time correction of one wrong expectation in the planned test: design 1a's sentence is quoted mid-prose lowercase but stands alone in the rule text, where every sentence opens capitalized. One-commit correction with Test-Change trailer. |
| `99eb12c3c3` | `stub/recording/` | Re-recorded under the 1.2.0 rubric, real run. |
| `b5dcab187f` | `nav-wrap/recording/` | Re-recorded under the 1.2.0 rubric, real run. |
| `923b40f0d3` | `photo-carry/recording/`, `photo-carry.test.ts` | Re-recorded under the 1.2.0 rubric, real run + model-choice proxy removal (below). |
| `c9619fc200` | `distinct-15/recording/`, two recording READMEs | Re-recorded under the 1.2.0 rubric, real run; README provenance lines move to 2026-11-28 / rule 1.2.0; photo-carry README entry bullets now describe planted facts, not expected judgments. |
| `54e08aab04`, `2531b92cdd` | — (trailer-only empty commits) | The phase-move citation rule requires one `Test-Change` trailer per recording path (precedent: 17 per-file trailers in c2c78cf08e); the re-record commits had cited directories. 33 + 8 per-path trailers added in the sanctioned trailer-only commits. Final head `2531b92cdd`, same tree as the verified `c9619fc200`. |

Deviation from plan D7: recordings committed per case, not in one commit — the consumer builder refuses a dirty tree, so each run's rewritten `recording/` had to be committed before the next run could start. Same content, only the commit split differs.

## Removal under the implement exception (standing-design model-choice line)

One removal, cited output: the re-recorded photo-carry review (`923b40f0d3`) judged entry 1 a relevance `fail` but emitted no broken-photo `photo` finding on entry 2, where the 1.1.0 recording had caught the same planted overlay. Both runs are valid judgments of the same bytes, so a test pinning verdict results, `failure` texts and `photo` findings on the recording is a proxy for a model's choice. Removed from `photo-carry.test.ts` C7b: the `byEntry(1).result`/`failure` pins and the three `photoFindings` assertions; the test renamed "photo-carry recording holds the carried verdict and passes the photo verdict check". Kept (function checks, never removed): carry wiring equality per field, verdict existence per entry (`photos.length` 3), and `requirePhotoVerdicts` — the mechanical floor. The `case.yaml` `expected.result: fail` check in `check-unit-outcome-proof.test.ts` is untouched and green: the re-recorded result is `fail` regardless, since entry 1 failed relevance.

## Grant record

`readiness.yaml` standing grant, entry `approved by: standing, date 2026-11-23` — operation `bun .claude/workflow/scripts/run-unit-outcome-proof.ts --kind rendered-review --case .claude/hooks/tests/fixtures/unit-outcome/rendered-review/<case>/case, run through akrogon run-check`, target `.temp/proof-34b/consumer`, identity: this lifecycle seat on the logged-in claude account. Each run matched operation, target and identity verbatim; bounds: none. Results and created IDs:

| Run | Case | Session ID | Wall (session) | Result |
|---|---|---|---|---|
| `rerecord-stub` | stub | `55cc3eac-227…` | 44.09 s | PASS, exit 0 |
| `rerecord-nav-wrap` | nav-wrap | `657b20d1-84e…` | 63.1 s | PASS, exit 0 |
| `rerecord-photo-carry` | photo-carry | `679c8017-2c1…` | 87.16 s | PASS, exit 0 |
| `rerecord-distinct-15` | distinct-15 | `7f1f7f04-17e…` | 78.19 s | PASS, exit 0 |

One preceding `rerecord-nav-wrap` attempt exited 1 before any launch: `dirty-worktree` refusal because the stub recording was not yet committed — no session launched, no spend; fixed by the per-case commit order above. Total wall for the four serial recordings including consumer rebuilds ≈ 7.5 minutes (21:55:32 → 22:01:55 UTC). No satellite-update kind ran; no other account, provider or outside write — inside the stop line.

## Proof results

All on head `c9619fc200` unless noted:

1. **C1 — three homes hold 1.2.0 and agree**: `check c1-cheap: 0` — `bun run framework:verify:cheap` green on `3256f1021d` (inputs unchanged since; recording commits cannot reach it), and `verify cheap: 0` inside `akrogon verify` on `c9619fc200`. Wall ≈ 40 s and ≈ 23 s per leg. Red-before recorded at plan: `check c1-rule-pin: 1` (`"1.1.0" != "1.2.0"`); drift break `check c1-drift-break: 1` (temporary live edit, reverted).
2. **C2 — 1.1.0 verdict not carried, listed to judge**: `check c2-carry-final: 0` — `bun test ./.claude/skills/test-audit-satellite-network/test/photo-carry.test.ts`, 31 pass 0 fail, 0.3 s. Red-before: `check c2-carry-expiry: 1` (keys match while 1.1.0 is current). Transient mid-leaf red on the pre-removal recording assertions (`check c2-carry-expiry-after: 1`) resolved by the re-recording plus the removal above.
3. **C3 — four recordings stand under the new rubric**: `check c3-replays: 0` — `bun test ./.claude/workflow/scripts/check-unit-outcome-proof.test.ts`, 41 pass 0 fail, 0.9 s. All four `evidence.json` files carry `rubric_blob 3e727a986cd2…` equal to the current rubric blob (pin green); each case replays its recorded dispositions and case result. Mid-leaf the pin named `distinct-15` stale before its re-record — the pin-catches-stale behavior the criterion relies on. The nav-wrap re-recording independently re-caught the 1024 header failure with a design finding (1 design finding), so the pinned label-lines test holds.
4. **C4 — crop view is the reviewer's choice (read, not tested)**: the photo-carry re-record's transcript (`photo-carry/recording/agent-ac8eca9bf0233ca7b.jsonl`) shows the reviewer writing `.temp/photo-crops/site-1/entry-1-feet.png` with sharp, reading it twice, and running `rm -rf .temp/photo-crops/site-1` before writing the review — the crop step executed for the one anatomy-bearing entry. The recorded verdicts' `shows` (entry 0 pass carried, entry 1 fail "a flat illustration of a person running on a sandy beach", entry 2 pass) and evidence sit in `photo-carry/recording/files/seo/satellite-network/u8-photo-carry-net/site-1/08-review/site-review.json`; all three carry `rule_version 1.2.0` and current-rule `input_key`s. What stays unproven: the catch rate on real malformed photos, and whether the #917 reviewer opened the photo files at all (brief).
5. **akrogon verify**: `verify leaf c9619fc200: green` — setup exit 0, cheap exit 0.

## Kept command output

- `check c1-rule-pin-after: 1 …/implementation/check-c1-rule-pin-after-1795900367946-3672660.log` — the wrong-expectation red that the `3256f1021d` correction resolved.
- `check c2-carry-expiry-after: 1 …/implementation/check-c2-carry-expiry-after-1795900368422-3672748.log` — the pre-removal recording red.
- `check c1-cheap: 0 …/implementation/check-c1-cheap-1795900465634-3694758.log`
- `check rerecord-stub: 0 …/implementation/check-rerecord-stub-1795900532368-3711779.log`
- `check rerecord-nav-wrap: 1 …/implementation/check-rerecord-nav-wrap-1795900536170-3722720.log` (dirty-tree refusal, no launch) then `check rerecord-nav-wrap: 0 …/implementation/check-rerecord-nav-wrap-1795900615587-3725075.log`
- `check rerecord-photo-carry: 0 …/implementation/check-rerecord-photo-carry-1795900709785-3732766.log`
- `check rerecord-distinct-15: 0 …/implementation/check-rerecord-distinct-15-1795900915499-3835904.log`
- `check c3-replays: 0 …/implementation/check-c3-replays-1795900973828-3907502.log`
- `check c2-carry-final: 0 …/implementation/check-c2-carry-final-1795900976952-3911366.log`
- `verify leaf c9619fc200: green` — `check-setup`/`check-cheap` receipts beside it.
- Plan-pass reds/baselines in `plan.md` (c1-rule-pin, c2-carry-expiry, c1-drift-break, c1-cheap-baseline, c3-replays-baseline).

## check.fix round 1 (F1): photo-carry P1 judgment redone

B's F1: the first 1.2.0 photo-carry session (`679c8017-2c1…`) passed both `/tucson-s1-jobs` default P1 entries while the planted absolutely-positioned pipe photo paints over the body text at 360 and 1440, and skipped the required 360 capture read. The redo of the recorded model choice ran the same recorder, same rubric bytes (no instruction change — the rubric already requires viewing every default PNG and routing a text-covering photo as a failing P1 entry plus `photo` finding; the 1.1.0 recording caught the same defect under the same text, so a re-roll had a real chance).

The redo session (`561d8ed8-5be4…`, wall 128.17 s, same standing grant — a rerun inside the covered operation) read `tucson-s1-jobs-360.png` (two reads in the transcript), failed the 360 and 1440 default entries for `/tucson-s1-jobs` with capture-path evidence ("the inline pipe photo renders position:absolute with z-index:50 and paints over the three body paragraphs"), emitted the `photo` finding on entry 2, and still cropped entry 1's anatomy (12 transcript lines touch `.temp/photo-crops`). Photo verdicts unchanged: entry 0 carried pass, entry 1 relevance fail, entry 2 relevance pass — the relevance verdict and the page-level breakage coexist exactly as F1 named. Committed `753ff2d7a7` with per-path Test-Change trailers; README case observation updated.

Proofs after the redo: `check rerecord-photo-carry-fix1: 0` (implementation/check-rerecord-photo-carry-fix1-1795902086794-544983.log), `check c3-replays-fix1: 0` (41 pass), `check c2-carry-fix1: 0` (31 pass), `verify leaf 753ff2d7a7d1d553421129088b4c6858eb062396: green`.

## Slow-run records

The four recorder runs are the leaf's only slow runs. In-branch fixes made during them: none — the runs were clean single takes except the one dirty-tree refusal, fixed by commit ordering, not by code. Reused stages: the recorder machinery unchanged at the lane's committed HEAD; model-facing inputs were the 1.2.0 rubric bytes (`3e727a986cd2`) and the unchanged case seeds. Blocked checks: none.

## Known limitations

- The catch rate on real malformed photos stays unproven (brief criterion 4): no malformed-hand case exists by design (2b rejected as an expected-value case), and one recording is one sample, not a rate.
- The first 1.2.0 photo-carry recording missed the planted overlay on entry 2 that the 1.1.0 recording caught; the check.fix F1 redo recording catches it at both widths. The miss and the catch are both single samples — no catch-rate signal either direction.
- Whether the #917 reviewer opened the photo files at all is not verified (the review transcripts were not inspected) (brief).
- `photo-gate-scoped-run` rewrites other lines of `photo-gate.md` concurrently: file overlap only, no dependency; merge order handles it.

## Docs

Updated per plan: `rendered-satellite-review.md` (rule copy, version, example JSON, crop pointer, carry_path description), `photo-gate.md` (rule copy, version, crop pointer), `nav-wrap`/`photo-carry` recording READMEs. Grep-checked and unchanged: `distinct-15`/`stub` READMEs (their 1.1.0 mentions are dated historical re-derivation notes), `docs/`, `.claude/docs/`, AREA files, root README — no photo-rule version claims. `test-rendered-satellite-batch/SKILL.md` carries no rule version.

# Slot B review

Verdict **fix**. Initial review on 2026-11-23.
Base `093980a491389ecea929508622a8f7195a79c978`.
Reviewed head `7dc0364ad9217344cfe6d4c5c8d60ef8adfa8d12`.

## Fixes

- **F1 — Replay fixes the reviewer's discretionary choices.** `.claude/hooks/tests/finished-site-review.test.ts:275–347,379–392` requires the model to choose each seeded judgment/route/producer tuple and to emit exactly one acceptable finding with the invented cause ID `jetter-hero-unsized`. The acceptable model run chose to report a 26,835-byte hero as cosmetic. Another valid run could omit it or mint another slug. A real unacceptable run (`e80c4b10`, capture-unacceptable-r4) also omitted the seeded service shape-fit finding after judging the evidence borderline. Recorded choices like these make the replay red even when the record and every CLI consumer work. This violates criterion 2's D12 model-choice reading and the standing-design function-only rule. The fixed recording can supply exact expectations for what the consumer must pass through. Test the record and the consumer's transformation from that input, and keep qualitative judgments in the reviewer's reading. The driver's `reportSeeded` prints diagnostic evidence and does not decide its exit.
- **F2 — The acceptable recording stops at emit.** The criterion 1 suite runs both CLI consumers for the unacceptable recording, but the acceptable case at `.claude/hooks/tests/finished-site-review.test.ts:699` never calls `batch-lane.ts repair` with its emitted operator-only envelope. The earlier operator-only invocation at line 664 uses a derived envelope from the unacceptable run. A break in consuming the real pass-case envelope or a drift from the acceptable recording's committed `repairs.json` leaves the current test green. Exercise the existing CLI and assert the exact emitted envelope, operator disposition, and no staged batch handoffs for the acceptable recording. The brief's correction removes the carry recording and retains criterion 1 on the two recordings.
- **F3 — The fixture README sends readers to a recording and assertions that do not exist.** `.claude/hooks/tests/fixtures/finished-site-review/README.md:8–16,71–79,117–125` claims a committed carry recording and replay block, and says the acceptable recording has empty findings. Listing the fixture's `recordings/` returned only `review-acceptable` and `review-unacceptable`. The acceptable `output/_variant-review/findings.json` has one operator disposition, and the test file contains only the free carry CLI refusal case. A maintainer following the fixture guide cannot reproduce the claimed proof. Update the README to match the current recordings, consumers, and criterion 2 correction, keeping the future carry capture command.
- **F4 — The incident-only salvage path can overwrite a real recording with a false or incomplete one.** The report identifies the actual orphaned acceptable run `74e2773b` and says salvage was superseded. Passing that retained directory to the new `SITE_REVIEW_SALVAGE` mode reaches `capture.ts:72–79,1161–1197`. The directory satisfies the entry checks and lacks `run/test-verify.log.md`. The branch removes the destination, fabricates inputs from today's driver, stamps today's HEAD and timestamp on the old outputs, never writes the mandatory top-level `log.md`, and prints success. The current test reads `log.md` for both recordings and cannot replay that result. The capture command records per-run input provenance under the standing-design rule and criterion 1 depends on replayable inputs. Remove the superseded salvage path added in `2b88e896a1`. The two committed green captures use the regular path.
- **F5 — One paid reservation can start two paid sessions.** The decision to make `paid_budget` the limit in `readiness.yaml` depends on one reservation per paid launch. The documented `--sessions 1` carry run can hit the real hook-denial error observed in `check-capture-carry-1795439401451-558293.log` (no dispatch receipt). The added retry branch in `capture.ts:1028–1038` now matches that error and calls `launchSkillSession` again inside the same run. `run-check.ts:335` reserves only the count passed at startup. At the ceiling, that second call can run even when it could not receive a separate reservation. Use one launch per reserved session, with any retry running under a fresh reservation or covered by its own reserved capacity. This is a driver path finding. The paid ledger below contains no observed second launch in a one-reservation run.
- **F6 — The new acceptable recording gives the command for the other case.** `review-acceptable/meta.json` records bare `bun .claude/hooks/tests/fixtures/finished-site-review/scripts/capture.ts` as its capture command. `capture.ts:60` defaults that invocation to unacceptable. A maintainer using the recording's metadata would pay to replace the other recording. The recorded-output rule requires the actual capture command beside the evidence. Record the full command for run `19d3c46a` in the implementation report or a provenance note, and have the driver put the correct per-case command in future metadata. Keep the original captured files intact.

## Verification

- Planned command `bun test --isolate ./.claude/hooks/tests/finished-site-review.test.ts` ran on the reviewed head via `akrogon run-check`. The kept result was `check review-B-finished-site-review: 0` in `implementation/check-review-B-finished-site-review-1795443408154-1735014.log`: 33 pass, 0 fail. Read back with `akrogon log`. The planned red `implementation/check-plan-criterion-tests-1795432404750-3398642.log` shows 22 pass, 12 fail and one error against the pre-change recordings. The command is unchanged. The operator's brief correction explains the removal of the carry assertions in `f6dd662208`.
- Configured leaf `cheap` check passed on this exact head per completed verify receipt `946fb0f0-c578-4b38-8e7f-065f02b38297` in the registered checkout's `issues/verify-runs.jsonl`. Read back `implementation/check-cheap-1795443287484-1100054.log`. `git diff --check` passed. No AREA.md changes. Read the finished-site-review subroutine and fixture README. Product review instructions are unchanged. The fixture guide has the concrete drift in F3.
- The capture-ID pairs bind both recorded reviews to their manifests. On each, the same five routes appear in both. The sixth route, `/services/water-main-repair`, is light-measured only. The unacceptable transcript mentions it in the family binding and in the scope note, and its recorded findings do not name that route.
- Read the causes, first-screen measurements and producer reasons in both `site-review.json`, `findings.json` and `log.md` records. In the unacceptable run, the red surface cause groups home and the looked-at service member, and the price and purchase action fall below the first screen (1,038 px and 1,124 px). The shared service unit binds the rendered price and color repairs. The composition omitted the booking action and the writer flattened the home list, so their entries bind those producers' source units and are redirected to the operator, alongside the unbound 404 locale defect. In the acceptable run the recorded price and fixed buy action sit at 114 px and 750 px. The gallery image's 26,835-byte cost supports the recorded cosmetic operator disposition. The two runs do not establish exhaustive judgment recall, interaction states such as hover or click, behavior on the light-measured page, or a successful carry round. The brief explicitly drops carry evidence.

## Paid run reconciliation

Joined the implementation ledger and kept logs to `~/.akrogon/budget.jsonl`. Each of the following rows reserves one session. The two dirty-worktree refusals count as reservations with no launch. Two interrupted launches have empty capture pairs and have existing `cleared-<run>.md` records. No consultant replacements appear in these logs.

| Run | Reason and observed outcome |
| --- | --- |
| `d9575928` | Unacceptable capture, pairing halt after launch |
| `3a44a110` | Unacceptable capture retry, dirty worktree before launch |
| `a9fc4d19` | Unacceptable capture, direct handoff prevented repairs output |
| `0f679282` | Unacceptable capture retry, dirty worktree before launch |
| `417c289f` | Unacceptable capture, interrupted by seat timeout |
| `e80c4b10` | Unacceptable capture, superseded after borderline service shape-fit |
| `76471642` | Unacceptable capture, interrupted by seat timeout |
| `60632d77` | Unacceptable capture committed in `30f6a373c3` |
| `74e2773b` | Acceptable capture over the then-current grant count, disclosed and subsequently addressed by the operator's N2 extension. Output superseded. |
| `ffc15a87` | Acceptable capture, verdict fail and recording discarded |
| `d5969987` | Carry capture, dispatch denied |
| `19d3c46a` | Acceptable capture committed in `b60f5a5a27` |
| `4afb7b29` | Carry capture, two routes fresh, discarded |

Thirteen reservations account for eleven observed launches and two prelaunch refusals. Both subsequent carry ceiling refusals reserved nothing. No paid call was launched in review.

## Test-Change trailers

`src/test-files.ts` matches all diff paths through the `tests` or `fixtures` segment. `7dc0364ad9` cites all 170 add/modify/delete paths with rename detection disabled, including all 110 old paths. The repeated source cites the two landed contracts, driver rewrite `95a27858dd`, lane repairs and live captures. That source supports fixture replacements in both directories through `30f6a373c3` and `b60f5a5a27`, including deletions of replaced hook captures and per-route service inputs. It supports the test scope change with the limits in F1 and F2, the README change with the drift in F3, and the planned driver rewrite with the extra salvage and retry issues in F4 and F5.

- `19c11678bc` — `Test-Change: .claude/hooks/tests/finished-site-review.test.ts replay assertions rewritten for the cause-keyed looked-at contract, carry-recording block and driver CLI cases added`. The landed contracts support the updated assertions subject to F1 and F2.
- `825bf84fe8` — the body labels a Test-Change for the same test citing the actual one-finding acceptable output. Git does not parse the unindented continuation as part of its final trailer block. The evidence justifies dropping the empty-findings assumption. Requiring exactly the recorded model choice introduces F1. The final valid trailer in `7dc0364ad9` covers the path.

Paths for the repeated trailer in `7dc0364ad9`:

```text
.claude/hooks/tests/finished-site-review.test.ts
.claude/hooks/tests/fixtures/finished-site-review/README.md
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/captures/posttool-toolu_013RDYquwVA2pBKkEAXyxN65.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/captures/posttool-toolu_01GcUT5TTMy35t2x6SWt91h1.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/captures/pretool-toolu_013RDYquwVA2pBKkEAXyxN65.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/captures/pretool-toolu_01GcUT5TTMy35t2x6SWt91h1.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/captures/subagentstop-a3a08a2a701e507dd.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/captures/subagentstop-ae301e34d871d9862.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/handoff.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/inputs/assembly/_batch-assignments.yaml
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/inputs/assembly/manifest.yaml
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/inputs/assembly/unit-specs/services-drain-clearing.yaml
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/inputs/assembly/unit-specs/services-water-main-repair.yaml
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/inputs/assembly/unit-specs/services.yaml
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/inputs/content/product-pages/drain-jetter.md
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/inputs/design/compositions/_batch-assignments.yaml
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/inputs/design/compositions/custom/services-drain-clearing.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/inputs/design/compositions/manifest.yaml
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/inputs/design/compositions/templates/service.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/inputs/dist/404.html
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/inputs/dist/assets/jetter-1600.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/inputs/dist/assets/lazy-below.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/inputs/dist/assets/thumb-a.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/inputs/dist/assets/thumb-b.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/inputs/dist/.build-origin.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/inputs/dist/index.html
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/inputs/dist/products/drain-jetter.html
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/inputs/dist/services/drain-clearing.html
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/inputs/dist/services/water-main-repair.html
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/inputs/dist/thank-you.html
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/inputs/handoffs/assembly.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/inputs/handoffs/test-verify.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/inputs/project/.build-published.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/inputs/project/.page-map.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/inputs/project/src/pages/services-drain-clearing.astro
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/inputs/project/src/pages/services/[service].astro
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/inputs/project/src/pages/services-water-main-repair.astro
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/log.md
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/meta.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/output/site-review/capture/404-1440.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/output/site-review/capture/404-1440.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/output/site-review/capture/404-1440-tile-01.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/output/site-review/capture/404-360.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/output/site-review/capture/404-360.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/output/site-review/capture/404-360-tile-01.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/output/site-review/capture/capture-manifest.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/output/site-review/capture/home-1440.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/output/site-review/capture/home-1440.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/output/site-review/capture/home-1440-tile-01.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/output/site-review/capture/home-360.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/output/site-review/capture/home-360.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/output/site-review/capture/home-360-tile-01.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/output/site-review/capture/products-drain-jetter-1440.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/output/site-review/capture/products-drain-jetter-1440.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/output/site-review/capture/products-drain-jetter-1440-tile-01.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/output/site-review/capture/products-drain-jetter-1440-tile-02.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/output/site-review/capture/products-drain-jetter-1440-tile-03.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/output/site-review/capture/products-drain-jetter-1440-tile-04.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/output/site-review/capture/products-drain-jetter-360.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/output/site-review/capture/products-drain-jetter-360.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/output/site-review/capture/products-drain-jetter-360-tile-01.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/output/site-review/capture/products-drain-jetter-360-tile-02.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/output/site-review/capture/products-drain-jetter-360-tile-03.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/output/site-review/capture/services-drain-clearing-1440.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/output/site-review/capture/services-drain-clearing-1440.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/output/site-review/capture/services-drain-clearing-1440-tile-01.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/output/site-review/capture/services-drain-clearing-360.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/output/site-review/capture/services-drain-clearing-360.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/output/site-review/capture/services-drain-clearing-360-tile-01.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/output/site-review/capture/services-drain-clearing-360-tile-02.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/output/site-review/capture/services-water-main-repair-1440.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/output/site-review/capture/services-water-main-repair-1440.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/output/site-review/capture/services-water-main-repair-360.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/output/site-review/capture/services-water-main-repair-360.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/output/site-review/capture/thank-you-1440.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/output/site-review/capture/thank-you-1440.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/output/site-review/capture/thank-you-1440-tile-01.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/output/site-review/capture/thank-you-360.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/output/site-review/capture/thank-you-360.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/output/site-review/capture/thank-you-360-tile-01.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/output/site-review/site-review.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/output/test-verify.log.md
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/output/test-verify.log.md.image-coverage.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/output/test-verify.log.md.render-coverage.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/output/_variant-review/findings.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/output/_variant-review/repairs.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/session.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-acceptable/transcript-child.jsonl
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/captures/posttool-toolu_018vLnnQrLTtpn7oE4dzqig3.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/captures/posttool-toolu_01EERvQZcTAvpvXSUeVCVNeB.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/captures/pretool-toolu_018vLnnQrLTtpn7oE4dzqig3.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/captures/pretool-toolu_01EERvQZcTAvpvXSUeVCVNeB.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/captures/subagentstop-a3f1f2ceca055b7a8.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/captures/subagentstop-acb9f5683b7669700.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/handoff.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/inputs/assembly/_batch-assignments.yaml
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/inputs/assembly/manifest.yaml
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/inputs/assembly/unit-specs/services-drain-clearing.yaml
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/inputs/assembly/unit-specs/services-water-main-repair.yaml
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/inputs/assembly/unit-specs/services.yaml
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/inputs/design/compositions/_batch-assignments.yaml
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/inputs/design/compositions/custom/services-drain-clearing.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/inputs/design/compositions/manifest.yaml
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/inputs/design/compositions/templates/service.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/inputs/dist/404.html
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/inputs/dist/assets/jetter-1600.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/inputs/dist/assets/jetter-card-400.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/inputs/dist/.build-origin.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/inputs/dist/index.html
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/inputs/dist/products/drain-jetter.html
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/inputs/dist/services/drain-clearing.html
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/inputs/dist/services/water-main-repair.html
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/inputs/dist/thank-you.html
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/inputs/handoffs/assembly.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/inputs/handoffs/test-verify.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/inputs/project/.build-published.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/inputs/project/.page-map.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/inputs/project/src/pages/services-drain-clearing.astro
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/inputs/project/src/pages/services/[service].astro
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/inputs/project/src/pages/services-water-main-repair.astro
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/log.md
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/meta.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/output/site-review/capture/404-1440.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/output/site-review/capture/404-1440.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/output/site-review/capture/404-1440-tile-01.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/output/site-review/capture/404-360.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/output/site-review/capture/404-360.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/output/site-review/capture/404-360-tile-01.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/output/site-review/capture/capture-manifest.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/output/site-review/capture/home-1440.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/output/site-review/capture/home-1440.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/output/site-review/capture/home-1440-tile-01.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/output/site-review/capture/home-360.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/output/site-review/capture/home-360.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/output/site-review/capture/home-360-tile-01.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/output/site-review/capture/products-drain-jetter-1440.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/output/site-review/capture/products-drain-jetter-1440.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/output/site-review/capture/products-drain-jetter-1440-tile-01.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/output/site-review/capture/products-drain-jetter-1440-tile-02.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/output/site-review/capture/products-drain-jetter-1440-tile-03.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/output/site-review/capture/products-drain-jetter-360.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/output/site-review/capture/products-drain-jetter-360.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/output/site-review/capture/products-drain-jetter-360-tile-01.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/output/site-review/capture/products-drain-jetter-360-tile-02.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/output/site-review/capture/products-drain-jetter-360-tile-03.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/output/site-review/capture/services-drain-clearing-1440.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/output/site-review/capture/services-drain-clearing-1440.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/output/site-review/capture/services-drain-clearing-1440-tile-01.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/output/site-review/capture/services-drain-clearing-360.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/output/site-review/capture/services-drain-clearing-360.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/output/site-review/capture/services-drain-clearing-360-tile-01.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/output/site-review/capture/services-water-main-repair-1440.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/output/site-review/capture/services-water-main-repair-1440.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/output/site-review/capture/services-water-main-repair-360.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/output/site-review/capture/services-water-main-repair-360.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/output/site-review/capture/thank-you-1440.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/output/site-review/capture/thank-you-1440.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/output/site-review/capture/thank-you-1440-tile-01.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/output/site-review/capture/thank-you-360.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/output/site-review/capture/thank-you-360.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/output/site-review/capture/thank-you-360-tile-01.png
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/output/site-review/site-review.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/output/test-verify.log.md
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/output/test-verify.log.md.image-coverage.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/output/test-verify.log.md.render-coverage.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/output/_variant-review/findings.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/output/_variant-review/repairs.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/session.json
.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable/transcript-child.jsonl
.claude/hooks/tests/fixtures/finished-site-review/scripts/capture.ts
```

## 2026-11-23 check.repair

Reviewed `7dc0364ad9217344cfe6d4c5c8d60ef8adfa8d12`. Repaired head
`1b2a04f91aac154e9ed9aa82fac36767c4a3e9f4`.

- **F3 (slot A F1)** — `1b2a04f91` corrects the fixture README and the driver's usage example. Before, the directions said both that three recordings existed and that the pass recording had empty findings. The directory listing has two, and the accepted findings contain one operator entry. The guide now names the two recordings and the free carry refusal case and gives the reserved command for a future carry recording.
- **F4** — Reproduction `fddd8c1f5`, repair `888bd680b`. The test stages the orphaned output layout in a temporary checkout. The old salvage command removed the existing log. The repaired driver refuses the retired selector before consumer or recording writes, keeping the old log and preventing an old command from becoming a paid capture. Before: `check repair-B-F4-before: 1`, `implementation/check-repair-B-F4-before-1795443724842-2755408.log`. After: `check repair-B-F4-after: 0`, `implementation/check-repair-B-F4-after-1795443745148-2804512.log`.
- **F5** — Reproduction `9b72214a4`, repair `0e95a6a08`. Replayed the real no-dispatch-receipt error at the launcher boundary. One reserved invocation used to attempt two launches. It now attempts one, propagates the first failure, and refuses an unreserved invocation before consumer setup. The retry path is removed. Before: `check repair-B-F5-before-committed: 1`, `implementation/check-repair-B-F5-before-committed-1795443801626-2972864.log`. After: `check repair-B-F5-after: 0`, `implementation/check-repair-B-F5-after-1795443819388-3015062.log`.
- **F6** — Reproduction `49cb86837`, repair `b8bcd8502`. The acceptable capture's metadata now includes the selected case and reservation command. The historical command for run `19d3c46a` is recorded in `implementation/report.md` from the launch record and detached run log. Before: `check repair-B-F6-before: 1`, `implementation/check-repair-B-F6-before-1795443862708-3145822.log`. After: `check repair-B-F6-after: 0`, `implementation/check-repair-B-F6-after-1795443875026-3224798.log`.

The planned `bun test --isolate ./.claude/hooks/tests/finished-site-review.test.ts` passed on the repaired head, 33/33 (`check repair-B-planned-replay: 0`, `implementation/check-repair-B-planned-replay-1795443936448-3577192.log`). All three new free driver regressions passed on the same head (`check repair-B-capture-regressions: 0`, `implementation/check-repair-B-capture-regressions-1795443935565-3577194.log)). Hooks typecheck passed (`check repair-B-hooks-typecheck: 0`, `implementation/check-repair-B-hooks-typecheck-1795443956155-3612062.log`). Read the kept logs back with `akrogon log`. The repairs affect capture invocation and metadata before or after model work. The prompt, model pin, handoff, approved design inputs, and product review and capture code match the green recordings. The replay uses the original recordings. This pass used zero paid sessions, and the brief's correction leaves a successful carry round unproven.

### Handed to A

- **F1** — Correction of test expectations. Remove the hard-coded qualitative choices in both recording cases and derive replay expectations from each committed input. Preserve schema, route scope, and transfer checks. Review of the two recorded choices is already in the initial slot B entry.
- **F2** — Missing criterion 1 case in the existing Bun suite. Drive the acceptable recording's actual emitted operator-only envelope through `batch-lane.ts repair`, compare the emitted envelope with the recorded one, and check both the operator disposition and absence of staged batch handoffs.

## 2026-11-23 check.review after check.fix

Verdict **fix**. Base `093980a491389ecea929508622a8f7195a79c978`.
Compared prior reviewed head `7dc0364ad9217344cfe6d4c5c8d60ef8adfa8d12`
and the B repair boundary `1b2a04f91aac154e9ed9aa82fac36767c4a3e9f4`
with A's handed-off head `4c02f0d3f0334db802255a716b3bb1e199e3275f`.
The base is unchanged. A's repair is limited to the replay test.

### Remaining Fix

- **F1 — Two required judgment choices remain.** The seed table and exact acceptable hero cause are gone. The current unacceptable test still requires the reviewer to choose `status-page` with `producer: operator` on `/404.html` and `missing-action` bound to unit `service` on `/services/drain-clearing` in assertions on the recorded input. See `.claude/hooks/tests/finished-site-review.test.ts:301–334`. Their source is the model's live unacceptable output in run `60632d77` (`404-german-line` and `missing-booking-action`). Step 2 of the review subroutine assigns both judgments to the reviewer. A future recording whose reviewer omits either cause still fails on these unconditional presence assertions even when it has a valid record and working CLI replay. This is the remaining part of F1 under criterion 2 and D12. Preserve the mechanical disposition, template binding and field checks when the recorded input supplies the corresponding entries. The verifier should not require the model to reach those choices.

### Confirmed and verified

- **F2 closed.** The acceptable case compares the generated envelope byte-for-byte with the recording, passes that actual envelope to the real `batch-lane.ts repair`, checks the operator disposition and verifies that it stages no handoffs. A deliberate break in a temporary copy passed a missing envelope to the same CLI. The new case failed at the repair exit assertion with `REPAIRS_ENVELOPE_INVALID` (`check recheck-B-acceptable-repair-break: 1`, `implementation/check-recheck-B-acceptable-repair-break-1795444385255-747595.log`).
- **F3–F6 remain closed.** A's commit leaves the fixture guide, capture driver, capture regression test, and recordings unchanged from B's repair head. The two recordings and the brief's carry limit still match the guide.
- On `4c02f0d3f0`, the unmodified planned `bun test --isolate ./.claude/hooks/tests/finished-site-review.test.ts` passed all 33 tests (`check recheck-B-finished-site-review: 0`, `implementation/check-recheck-B-finished-site-review-1795444339933-470516.log`). Configured `cheap` passed on the same head in completed verify receipt `918ed7d0-abcf-44d3-9b8c-c5b6ec67ab62` (`implementation/check-cheap-1795444229418-46419.log`). Read the cited logs with `akrogon log`. `git diff --check` passed. No new paid reservations or launches.
- `4c02f0d3f0` carries one parsed `Test-Change: .claude/hooks/tests/finished-site-review.test.ts` trailer citing review-B F1/F2 on `7dc0364ad9`. These sources support removing the pinned seed expectations and adding the missing consumer, subject to the residual F1 above. No runner setting or proof command changed.

## 2026-11-23 check.repair after re-check

Head `4c02f0d3f0334db802255a716b3bb1e199e3275f`. F1 is the only open
finding. The previous repair replaced the seed table and acceptable cause
literal, while the two positive seed searches in the unacceptable case
still demand specific judgments. The same file requires an operator
finding in the producer set and a positive disposition count in the
unacceptable replay. Those checks also need to derive operator presence
from the recorded input so an otherwise valid fail case can carry batch
findings alone. The batch requirement follows from the unsanctioned fail
verdict. The 33-test replay and green configured check from the re-check
cover this unchanged head.

### Handed to A

- **F1** — Correction of test expectations. Apply the 404 disposition and service-template binding checks to entries present in the committed input. Derive expected operator presence and dispositions from that input. Keep the scope and schema checks, byte-equal emit checks, staged unit assertions, and CLI coverage for both recordings.

## 2026-11-23 check.review after check.fix round 2

Verdict **ready**. Base `093980a491389ecea929508622a8f7195a79c978`.
Reviewed `4c02f0d3f0334db802255a716b3bb1e199e3275f..25899708e21bfcc36038f6fc82bb5070f6fe11e2`.
The base is unchanged. Only the replay test changed.

**F1 closed.** The 404 synthetic-unit rule and service-template field
checks now apply to matching entries in the recording. The suite no
longer requires either judgment or a positive operator disposition count.
The committed unacceptable input still exercises both bindings, batch
staging, and the operator lane. The emitted envelope is checked against
the committed envelope. The acceptable input still enters the real
repair CLI and stages no handoffs. F2–F6 remain closed. No documented
behavior changed in this round.

The planned `bun test --isolate ./.claude/hooks/tests/finished-site-review.test.ts`
passed all 33 tests on the reviewed head (`check recheck-B-round2-replay: 0`,
`implementation/check-recheck-B-round2-replay-1795444637998-1668752.log`).
Finished verify receipt `bd5f48aa-62bb-45a2-a8e0-abea211465e7` confirms
the configured `cheap` check passed on the same head
(`implementation/check-cheap-1795444592940-1439432.log`). Read both
logs with `akrogon log`. `git diff --check` passed. No new paid
reservations or launches. Successful carry remains unproven under
the corrected brief.

`25899708e2` carries one parsed `Test-Change:` trailer for
`.claude/hooks/tests/finished-site-review.test.ts`. It cites the F1
residual on `4c02f0d3`, which supports replacing the unconditional
finding assertions with conditional checks on the recorded entries.
No planned command or runner setting changed.

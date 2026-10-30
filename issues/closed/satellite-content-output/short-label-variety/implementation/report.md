# Implementation report: short-label-variety

Serial-solo run (plan holds one unit). Implemented the field-aware chrome repeat rule per plan.md D1–D8.

## Changed files

- `.claude/skills/test-audit-satellite-network/scripts/chrome-repeat.ts` — exported `isRepeatable(entry)` (label fields `nav_labels:*`, `not_found.return_link` ⇒ always repeatable; prose keeps the 4-word floor); `compareChromeStrings` hits on a normalized match when either side is repeatable; comments rewritten.
- `.claude/skills/write-satellite-content/scripts/dedupe-chrome.ts` — deleted local `isRepeatable` and the `.filter(...)` pre-gate; `findChromeCollisions` feeds `chromeStrings` unfiltered into the shared compare; self-pairs still skipped.
- `.claude/skills/write-satellite-content/subroutines/shared/chrome-copy-instruction.md` — Label rules state label fields never repeat across a network's sites at any length, prose fields and `menu_label` keep the 4-word rule, and N sites need N distinct destination-true labels per route meaning; the repeat enforcement sentence moves to its own paragraph attributing `chrome_copy_repeat` to verify and the audit only (D6).

Tests were committed at planning (`7c95d8ffee`, `9ae57b88aa` after rebase), before product code; product commit `7a9383a45f`. Branch `short-label-variety`, base `27bad176d1491eafd8d805a81b4edca25d00dc63` (rebased onto origin/main during this pass; prior base `66bf99d1ae`).

## Proof results (head `7a9383a45f`)

All run via `akrogon run-check`; logs under `implementation/`.

| Criterion | Command | Result | Log |
|---|---|---|---|
| C1 shared short label flags per site | `bun test --isolate .../verify-network.test.ts -t "chrome gate: a shared short nav label"` | pass | `check-impl-criteria-1793274274800-223983.log` |
| C2 short prose exempt; ≥4-word prose flags | same file `-t "short prose strings"`, `-t "four sites sharing only not_found.body"`; audit `-t "conventional prose"` | pass | same log |
| C3 intra-site dup not a finding; peer never attributed | `-t "label used twice on one site"`, `-t "read-only peer flags only the affected"` | pass | same log |
| C4 ten-site pair-only | `-t "ten distinct label sets"` + dedupe `-t "ten distinct"` | pass | same log |
| C5 audit halt / pass / package skip | `bun test --isolate .../chrome-repeat.test.ts` | 14 pass | same log |
| C6 fixture network | `bun run test:satellite-fixture-network` | pass (~22 s) | `check-c6-fixture-1793274397725-354450.log` |
| C7 instruction statements | recorded judgment (see check.fix entry) | pass | this file |

Suite proofs: `bun run test:satellite-content` 483 pass (`check-suite-satellite-content-1793274307928-231808.log`); `bun run test:audit-satellite-network` 86 pass (`check-suite-audit-1793274383535-288667.log`).

`akrogon verify` on head `7a9383a45f`: **green** (all configured `checks` commands, fresh checkout).

## Decisions carried out

- D3 (OR pair semantics): a label value repeating a peer's under-floor prose field flags on both sides; the AND alternative was shown red at planning (`check-v-and-pair-…`).
- D4: `dedupe-chrome.ts` imports no predicate — its only need was the pre-filter, which the OR compare obviates; the design's "one predicate, two callers" is met through `compareChromeStrings`.
- D6: `check-chrome-set.ts` is per-site only; the repeat claim names verify and the audit, no prep-time cross-site pass added.

## check.fix — 2026-10-29 (B-F1 handoff)

Prior reviewed base/head: `27bad176d1491eafd8d805a81b4edca25d00dc63` / `7a9383a45fb41640ae45b8a41ab1e251d8d11f96`. Handed-off base/head: `110489c79dadb9c17d18cc8b6b110df74c923077` / `95f49fd4ca` (rebased twice during this pass; the second rebase pulled main's `contact-no-reply.test.ts` +77 lines, accounting for the content suite count 483→480: +1 main test, −4 deleted wording tests).

- B-F1 repaired per `Handed to A`: `.claude/skills/write-satellite-content/test/chrome-copy-instruction.test.ts` deleted in `95f49fd4ca` with `Test-Change:` trailer citing B-F1. `plan.md` D7 and the C7 proof mapping corrected to recorded judgment; the C7 correction record (old command, new proof, reason, equivalence guard) is in `plan.md`. B's own repair `74d17de2f1` fixed A-F1's shadowing defect before this pass.
- Rerun proofs on head `95f49fd4ca`: `bun run test:satellite-content` 480 pass / `bun run test:audit-satellite-network` 87 pass (`check-fix-suites-1793275148314-867833.log`); `bun run test:satellite-fixture-network` pass (~22 s, `check-fix-c6-1793275164052-1017768.log`).

## check.fix — 2026-10-29 (M-F1, red merge)

Recorded command and failing output: `akrogon verify --attempt ca8e56f6-348d-42b8-8bf4-14a962371c00` (configured `bun run framework:verify`), exit 1 — `satellite-review spine: distinct-15 > stage 4:` both cases red with `CHROME_COPY_REPEAT: site-2:nav_labels:/mesa-s2-jobs = site-3:nav_labels:/chandler-s3-jobs: "Services"` (`check-verify-1793275740954-1127454.log`). Rejected run base/head: `7ecb37d31dc9091b175d1c8fc637f200e677d0df` / `a4487f285116230bfc6abc72f6fe44c204d9e526`.

Reproducing command (narrowest): `bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate ./.claude/hooks/tests/satellite-review-spine.test.ts -t 'stage 4:'`.

- Red on rejected head `a4487f2851`: `check-m-repro-1793275896853-1321927.log` — both stage-4 cases fail on `CHROME_COPY_REPEAT` before their assertions.
- Repair: `build-review-cases.ts` `chromeFor` emits per-site destination-true jobs/about labels from pinned 15-entry lists (the fixture's provenance, so a rebuilt case satisfies the rule); the 14 colliding committed `case/sites/*/04-content/chrome.json` files carry the same labels (site-1 kept `Services`/`About`, unchanged bytes). No recording file, payload or site-review touched — the recordings are replay output, not seed input. Committed `ddf3525f80`.
- Green rerun on repaired head `ddf3525f80`: `check-m-repro-final-1793276040185-1329449.log` — both cases pass.
- `akrogon verify` on `ddf3525f80`: green (configured `checks` receipt); the merge turn's `akrogon verify --attempt` reruns `merge_checks` (`framework:verify`).

## Criterion 7 recorded judgment (proof on head `95f49fd4ca`)

Judged `.claude/skills/write-satellite-content/subroutines/shared/chrome-copy-instruction.md` against `isRepeatable` in `.claude/skills/test-audit-satellite-network/scripts/chrome-repeat.ts` and both emitting callers:

1. Label fields never repeat at any length — instruction: "Label fields — every `nav_labels:<route>` label and `not_found.return_link` — may never repeat across a network's sites at any length". Matches `isLabelField` (`nav_labels:` prefix, `not_found.return_link`) feeding `isRepeatable` ⇒ `true`. TRUE.
2. N distinct destination-true labels per route meaning — instruction: "a network of N sites needs N distinct destination-true labels per route meaning"; the 1–3 word/22-char destination-meaning bullet directly above supplies "destination-true". TRUE.
3. Prose fields and `menu_label` keep the four-word rule — instruction's prose bullet lists `menu_label`, `not_found.heading`, `not_found.body`, `footer_line`, `strapline` under the 4-word floor; matches `isRepeatable`'s `MIN_REPEAT_WORDS` branch. TRUE, with the acknowledged nuance that under OR semantics a short prose string still flags when its value repeats a peer label field — the enforcement sentence's first clause covers it (A-N1 nit).
4. `chrome_copy_repeat` attributed only to verify and the audit — instruction: "Verify emits `chrome_copy_repeat` ... and the network audit halts `CHROME_COPY_REPEAT`"; the gate paragraph above names only `chrome_copy_invalid`/`CHROME_SET_INVALID`. Matches `chromeRepeatFindings` (verify items) and `checkChromeRepeat` (audit halt, pooled sites only). TRUE.

The earlier `check-c7-instruction-1793274008666-4190535.log` red record stays as planning evidence that the statements were absent/misattributed on the base file.

## Known limitations

- `menu_label` stays under the prose floor (D2); menu-label variety is parked under the chart Off route pending a paid fixture re-recording the operator must approve.
- Whether a writer supplies N distinct destination-true labels per route meaning at N=10 is unproven model supply (D8); deterministic refusal is proven, supply paid in chrome repair rounds.
- No advisory or merge checks run; `merge_checks` belongs to the merge turn.

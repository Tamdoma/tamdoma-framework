# Plan: short-label-variety

One field-aware predicate exported from `test-audit-satellite-network/scripts/chrome-repeat.ts` treats `nav_labels:*` and `not_found.return_link` as label fields that may not repeat across a network's sites at any word count; every other `chromeStrings` field (`menu_label` included) keeps the 4-or-more-word floor. `write-satellite-content/scripts/dedupe-chrome.ts` drops its own floor copy and feeds `chromeStrings` unfiltered into the shared compare. The chrome writer's Label rules state the same rule plus the N-distinct supply rule.

## Read-first

- `test-audit-satellite-network/scripts/chrome-repeat.ts` — predicate home, `compareChromeStrings`, `checkChromeRepeat` (package-skip via `hasSitePackage`).
- `write-satellite-content/scripts/dedupe-chrome.ts` — `findChromeCollisions`, own `isRepeatable` copy to delete.
- `write-satellite-content/scripts/verify-network.ts` `chromeRepeatFindings` — affected-vs-read-only-peer attribution, `colliding_fields`/`peer_strings` repair brief.
- `_shared/libraries/chrome-copy.ts` `chromeStrings` — the only field enumerator; field classes derive from the field names it emits.
- `_shared/libraries/site-design.ts` `hasSitePackage` — the package-site skip signal.
- `write-satellite-content/subroutines/shared/chrome-copy-instruction.md` — Label rules + enforcement paragraph (criterion 7 surface).
- Tests committed this leaf: `write-satellite-content/test/{dedupe-chrome,verify-network,chrome-copy-instruction}.test.ts`, `test-audit-satellite-network/test/chrome-repeat.test.ts`.
- `workspaces/seo/satellite-network/test/fixture-network/sites/*/04-content/chrome.json` — recorded chrome the criterion-6 run replays (labels distinct, shared strings all short prose).

## Decisions

- D1 — Field classes: label fields are exactly `nav_labels:<route>` and `not_found.return_link`; every other field `chromeStrings` emits (`menu_label`, `not_found.heading`, `not_found.body`, `footer_line`, `strapline`) is a prose field under the 4-word floor. Encoded once in `chrome-repeat.ts` from the emitted field names; nothing hand-copies the list elsewhere (design Correction 2).
- D2 — `menu_label` stays under the floor per Correction 2: the fixture network's recorded chrome repeats "Menu" on all four sites and refusing it needs a paid re-recording the operator has not granted; menu-label variety is parked under the chart Off route.
- D3 — Pair semantics OR, not AND: `compareChromeStrings` reports a normalized match when either side's entry is a repeat candidate (label field, or prose at ≥4 normalized words). Reason: under AND a label value repeating a peer's under-floor prose field (e.g. `nav_labels:/about` "Menu" vs `menu_label` "Menu") would escape the refusal while the label string still repeats across the network, defeating the rule. Consequence: a prose field repeats-as-a-label is flagged on both sites' rows; each site's own colliding field is named in its repair brief. Shown pinned: `v-and-pair` below.
- D4 — `dedupe-chrome.ts` deletes its `isRepeatable` and pre-filter; `findChromeCollisions` passes `chromeStrings(site.chrome)` unfiltered (the OR pair check in `compareChromeStrings` does the class gating). Self-pairs stay skipped (`peer.siteId === site.siteId`). Design's "imports it" is met through `compareChromeStrings`, the consumer of the exported predicate — no second use of the predicate exists in `dedupe-chrome` after the pre-filter is gone.
- D5 — Test fixture hygiene: `verify-network.test.ts` `writeChrome` default `nav_labels` embed the site id (matching the existing `return_link` pattern); the update-cycle two-site test's `'/about'` labels go site-distinct. Other fixtures already embed site ids (`canChrome`, `chromeJsonFixture`, e2e runners).
- D6 — Enforcement attribution (answers the design's open question): the `chrome-copy-complete` gate (`check-chrome-set.ts`) validates per-site shape only and emits `chrome_copy_invalid`/`CHROME_SET_INVALID`; `chrome_copy_repeat` items come only from verify (`chromeRepeatFindings`) and `CHROME_COPY_REPEAT` halts only from the audit (`checkChromeRepeat`). The instruction states exactly that — no prep-time cross-site pass is added (design exclusion).
- D7 — corrected 2026-10-29 under check.fix (B-F1): criterion-7 proof is recorded agent judgment in `implementation/report.md` against the actual instruction and the shared predicate, not a mechanical wording test. The original `chrome-copy-instruction.test.ts` asserted prose tokens and line layout a false statement could satisfy, violating the function-over-form rule; it is removed and no substitute wording checker is added.
- D8 — Open limitation preserved: whether a writer finds N distinct destination-true labels per route meaning at N=10 is model-judged supply, unproven here; deterministic refusal is proven, and supply is paid in chrome repair rounds (design C-L5).

## Interfaces

- `isRepeatable(entry: { field: string; value: string }): boolean` — exported from `chrome-repeat.ts`; label fields `true`, else normalized word count ≥ 4.
- `compareChromeStrings(left, right)` — exported, existing signature; right side indexed unfiltered; a hit requires `isRepeatable(left) || isRepeatable(matchedRight)`.
- `checkChromeRepeat(payloadPaths, payloads)` — unchanged signature; keeps `hasSitePackage` skip before `siteChrome`.
- `findChromeCollisions(sites)` — unchanged signature; inputs no longer pre-filtered.
- `ChromeCollision` rows flow into `chromeRepeatFindings` → `chrome_copy_repeat` items + repair brief `colliding_fields`/`peer_strings` — unchanged shape.

## Checklist (waves)

Wave 1 (the whole change; one unit, serial-solo):

- U1 — `test-audit-satellite-network/scripts/chrome-repeat.ts`: export `isRepeatable`; OR pair check in `compareChromeStrings`; rewrite the Brief-8 comment for the field-aware rule. Test: `test/chrome-repeat.test.ts` (committed).
- U1 — `write-satellite-content/scripts/dedupe-chrome.ts`: delete `isRepeatable` + `.filter(...)`; keep self-skip; unused `normalizeChromeString` import removed. Test: `test/dedupe-chrome.test.ts` (committed).
- U1 — `write-satellite-content/subroutines/shared/chrome-copy-instruction.md`: Label rules state label fields never repeat across a network's sites at any length, prose fields and `menu_label` keep the 4-word rule, and an N-site network needs N distinct destination-true labels per route meaning; the enforcement paragraph attributes `chrome_copy_repeat` to verify and the audit only (D6). Proof: recorded judgment (D7 corrected), not a wording test.

Every wave holds exactly one unit → serial-solo: A implements the plan directly, no workers.

## Docs affected

- `.claude/skills/write-satellite-content/subroutines/shared/chrome-copy-instruction.md` — Label rules + enforcement paragraph rewritten (U1).
- No other doc is affected: `repair-chrome.md` delegates to the instruction file; `prep.md` names it without restating the rule; `one-client-link-e2e-runner.ts`'s "no four-word repeats" comment stays true (domain-keyed labels already pass the new rule).

## Criterion proofs

C1 — two sites sharing a short `nav_labels:*` (or `not_found.return_link`) emit `chrome_copy_repeat` naming both fields for each affected site; base emits none.
- Observation: repairs.json `site-1/chrome` and `site-2/chrome` items name `nav_labels:/about` and `not_found.return_link` plus the peer field, `colliding_fields`/`peer_strings` populated.
- Failure it catches: verify missing the label-class exemption removal.
- Command: `bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t "chrome gate: a shared short nav label"` (suite `bun run test:satellite-content`). Size: seconds. Rerun: change to the predicate, `dedupe-chrome`, or `chromeRepeatFindings`.
- Red (base, 0 items vs expected 2): `implementation/check-c1-verify-1793273984994-4169819.log` — this is also the "base commit emits none" half of the criterion.

C2 — two sites sharing only short prose / `menu_label` emit no item; a ≥4-word prose repeat still emits one.
- Observation: repairs.json empty for shared `menu_label` + short `not_found.*` + `footer_line`; one `site-*/chrome` item per site for a shared `not_found.body` ≥4 words.
- Failure it catches: the predicate dropping the prose floor (every string refused, breaking every existing network incl. the fixture's shared "Menu").
- Commands: `bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t "short prose strings"`, `-t "four sites sharing only not_found.body"`; audit arm `-t "conventional prose"` in the audit test file. Size: seconds. Rerun: same as C1.
- Red: the exemption arms pass on base (behavior preserved, not new). Condition case — a decision breaking the floor: temporary `isRepeatable => true` shows all three arms red: `implementation/check-v-prose-floor-1793274052714-32999.log`. D3's OR semantics shown red under AND: `implementation/check-v-and-pair-1793274058419-36525.log`.

C3 — same label twice on one site is not a finding; a read-only peer is never attributed.
- Observation: single-site intra-`nav_labels` duplicate yields `repairs: []`; affected `site-1` sharing a label with ledger `peer-9` yields exactly one `site-1/chrome` item and `peer_strings` naming peer-9 — no `peer-9/chrome` unit.
- Failure it catches: self-pairs counted; peers counted as affected.
- Commands: `bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t "label used twice on one site"`, `-t "read-only peer flags only the affected"`. Size: seconds. Rerun: same as C1.
- Red: peer test red on base (0 items): `implementation/check-c3-verify-1793273989475-4173390.log`; intra-site passes trivially. Condition cases: self-skip removed → red at `implementation/check-v-self-pair-1793274070902-47079.log`; peers admitted to `affectedById` → red at `implementation/check-v-peer-attr-1793274079948-50209.log`.

C4 — ten sites all-distinct emit no item; one label repeat between two emits an item for that pair only.
- Observation: first run `repairs: []`; after copying site-3's label onto site-7, exactly `site-3/chrome` and `site-7/chrome` each with the single `nav_labels:/about` item.
- Failure it catches: group-size requirement unenforced or over-broad attribution at network scale.
- Command: `bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t "ten distinct label sets"`; unit mirror `dedupe-chrome.test.ts -t "ten distinct"`. Size: seconds. Rerun: same as C1.
- Red: distinct arm passed on base; repeat arm red (0 items): `implementation/check-c4-verify-1793273994737-4177338.log`; dedupe file red: `implementation/check-c-dedupe-1793273978243-4163016.log`.

C5 — audit halts `CHROME_COPY_REPEAT` for pooled sites sharing a short label, passes when labels differ, and keeps skipping package sites.
- Observation: `AuditHalt CHROME_COPY_REPEAT` naming `site-1:nav_labels:/about = site-2:nav_labels:/about`; no throw on distinct labels; no throw when a `05-design-system/site-design/manifest.json` site carries a colliding `chrome.json`.
- Failure it catches: audit missing the label class; package sites wrongly compared.
- Command: `bun test --isolate ./.claude/skills/test-audit-satellite-network/test/chrome-repeat.test.ts` (suite `bun run test:audit-satellite-network`). Size: seconds. Rerun: change to `chrome-repeat.ts` or `hasSitePackage`.
- Red: halt + compare cases red on base: `implementation/check-c5-audit-1793273980802-4165787.log`. Condition case — package skip removed → `CHROME_COPY_REPEAT` on the colliding package site: `implementation/check-v-package-skip-1793274087937-54729.log`.

C6 — `bun run test:satellite-fixture-network` passes.
- Observation: the fixture runner replays the recorded four-site chrome through the real `runNetworkComparison` → `checkChromeRepeat`; its `nav_labels:*` and `not_found.return_link` are already distinct per site and its shared strings ("Menu", "Page not found") are exempt prose, so the run stays green. This is the recorded-output leg: `run-fixture-network.ts` replays `per-site-content-weave` recordings unchanged and exercises the live check code over them.
- Failure it catches: the new rule refusing the shipped fixture network (which would mean either the rule is wrong or the recording needs the refused re-record).
- Command: `bun run test:satellite-fixture-network` (already in `checks.cheap` via `framework:verify:cheap`). Size: ≤75 s (script's own `timeout`). Rerun: any change to `chrome-repeat.ts`, the fixture chrome files, or `chromeStrings`.
- Red: not red at planning — proof is the unchanged recording satisfying the new rule; criterion's intent is preservation.

C7 — the Label rules state: label fields never repeat across a network's sites at any length; prose fields and `menu_label` keep the 4-word rule; N sites need N distinct destination-true labels per route meaning; the enforcement paragraph attributes `chrome_copy_repeat` only to verify and the audit (D6, correcting "the `chrome-copy-complete` gate ... emit").
- Observation: a reviewing agent reads the instruction file and the shared predicate and records the judgment in `implementation/report.md` — the criterion is a statement the writer reads, so the proof is judgment of that statement, not a mechanical check. The enforcement claims are separately pinned by the behavior proofs C1–C5.
- Failure it catches: instruction/code drift — a writer told the old rule writes colliding labels that verify then refuses.
- Command: none — recorded judgment; executable check for the corrected rule: `bun run test:satellite-content` stays green with the removed wording gate absent (no other test depended on it). Size: seconds. Rerun: edit to the instruction file.
- Red: shown by the missing statements at planning (`implementation/check-c7-instruction-1793274008666-4190535.log`, superseded per D7); the judgment is recorded against the committed file.
- Correction record (plan.synthesis proof-command rule): old proof `bun test --isolate .../chrome-copy-instruction.test.ts` → new proof recorded judgment in report.md. Reason: the test enforced wording tokens and line layout, not function — a false sentence satisfied every assertion (B-F1). Equivalence guard: the same outcome — the instruction's statements — is still proven, and a deliberate misstatement fails the judgment.

Satisfiability check — all new cases pass under the intended semantics (temporary near-impl edit, discarded before the test commits): `implementation/check-near-impl-all-1793274135396-76220.log`.

## Implementation notes

- 2026-10-29 (check.fix, B-F1): `chrome-copy-instruction.test.ts` deleted; C7 proof corrected to recorded judgment per D7. The instruction file itself is unchanged and was judged correct against `isRepeatable` and both emitting callers.

## Notes for review

- D3's OR pair check is the one place the design's wording is ambiguous ("label fields refused as cross-site repeats"); AND was measured against it and loses the label-vs-prose case, so OR stands — recorded for B.
- Standing dissent preserved: B's rendered package footers stay out (design step owns them); package sites stay skipped by the audit and uncovered in verify since they carry no `chrome.json` (design accepts verify as the enforcing leg).
- `menu_label` remains the one deliberate hold-back (D2).

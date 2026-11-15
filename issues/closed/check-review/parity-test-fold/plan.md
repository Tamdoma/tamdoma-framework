# Plan: parity-test-fold

Serial-solo leaf. One unit; every wave would hold one unit (single owned deletion surface plus in-place plants), so implement-issue's rule has A implement it with no workers.

## Read first

- `issues/open/check-review/parity-test-fold/design.md` — Taken 6a, foreclosed options, binding pitfall, named survivors.
- `.claude/skills/write-satellite-content/test/assemble-page.test.ts` — survivors: `exits 0, prints ASSEMBLY_OK, and writes page plus evidence` (~line 480), `body-position client link replaces the sentinel and stays judged` (~line 612, rewritten this pass), `a clean swap repair writes the retargeted body verbatim` (~line 1614).
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` — `swapContexts`, `finalBodyFor`, hash gate, `atomicWrite(pagePath, …)`.
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` — `injectClientLink`, `BODY_LINK_SENTINEL`.
- `.claude/workspaces/seo/satellite-network/test/body-binding.test.ts` — the deletion surface; `the check accepts the page the real assemble just wrote` stays.
- `learnings/LESSONS.md` — relevant lines: "multiple deliberate breaks can fail at an earlier assertion and leave the intended rule untested" (each plant below was run against its own named test and the failure verified as the intended one); "changed halt message sibling test" (proof commands run the whole owning file, and the sibling `test:satellite-network` file is run too).

## Decisions

- **D1.** Plant (a) is a wrong written body: in `assemble-page.ts` `atomicWrite(pagePath, serializeMarkdownDocument(frontmatter, finalBody.replace('shutoff', 'valve')))` — wrong page bytes under a correct stamped hash. Named red test: `exits 0, prints ASSEMBLY_OK, and writes page plus evidence`, failing at `expect(page.body).toBe(finalBody)`. Shown red this pass (evidence below).
- **D2.** Plant (b) is the old URL restored: in `assemble-page.ts` after `finalBodyFor` returns, `finalBody = swaps.reduce((body, swap) => body.split(swap.dilutorUrl).join(swap.replaceUrl), result.final_body)` — `replaceUrl` back over `dilutorUrl`. Named red test: `a clean swap repair writes the retargeted body verbatim` (exit 1, `anchor_judgment_body_mismatch` — the restored-old-URL body no longer hashes to the draft bound to `NEW_URL`). Shown red this pass.
- **D3.** Plant (c) is a wrong client-link placement: in `content-weaver-contract.ts` `injectClientLink`, `body.replace(BODY_LINK_SENTINEL, clientLinkSource(link) + ' ' + BODY_LINK_SENTINEL)` — link lands at the right text but leaves the sentinel, placing the emitted body off the judged contract. Named red test: `body-position client link replaces the sentinel and stays judged` (exit 1, `anchor_judgment_body_mismatch`). Shown red this pass.
- **D4.** Criterion-2 independence landed at planning in the test commit: `finalBody` is the literal `'\nCold mornings strain old pipe joints.\n\nAsk [Client Home](https://client.example/) about shutoffs.\n'` and the assertion is `page.body).toBe(finalBody)`. The helper `expectedFinalBody` stays for its ~45 call sites; only this call site changes. `toContain` → `toBe` is safe: `serializeMarkdownDocument` emits `'---\n…\n---\n\n' + body.trimStart()` with no normalization between written page and in-memory body, so the literal round-trips byte-exact.
- **D5.** Deletion removes, in `body-binding.test.ts` only: the test `assembled pages and evidence drafts are byte-identical to the pre-extraction assembler`, helpers `parityInputs`, `writeParityContent`, `writeParityPage`, `interface ParityInputs`, and the now-unreferenced `import * as os`, `spawnSync` import and `REPO` constant. Kept: `BRIEF_DIRECTION` (used by `baseBrief`), `boundHash`/`writePage`/`writeManifest` (used by the binding cases), `existsSyncPage` and `judgmentsFor` (used by the real-assemble survivor). The `describe('assemble parity (criterion 4)')` block stays, renamed nothing — it retains the real-assemble acceptance test. No edit outside this file.
- **D6.** Implementation order in the one unit: apply plant → run the named test → capture red → remove plant → confirm green, per plant (D1–D3, one at a time, never two live plants); then the D5 deletion; then full `test:satellite-network` and `test:satellite-content` reruns; then `implementation/report.md` naming each plant, its red test and output. Plants are never committed.

Open-for-the-plan answers: each plant turns one named test red (D1–D3 name it; all three confirmed red at planning), so no missing test for a real output property — the old-copy test adds no unique coverage for these failures. No other scope choices remain open.

## Waves

| Wave | Unit | Owns | Shared test resource | Must land after |
|---|---|---|---|---|
| 1 | U1: plant proofs (D1–D3) + deletion (D5) + report | `.claude/skills/write-satellite-content/test/assemble-page.test.ts` (committed at planning), `.claude/workspaces/seo/satellite-network/test/body-binding.test.ts` (implementation); plants touch `assemble-page.ts`, `content-weaver-contract.ts` uncommitted | none — temp fixtures only; plants serial within the unit | — |

No agent or human doc is affected: grep finds no doc naming `parityInputs`, `writeParityContent`, `writeParityPage`, `c13538d8c` or the deleted test's title.

## Criterion proofs and checked conditions

No credential variables are named by the design; `akrogon status` shows no `Missing:` lines.

### Criterion 1 — three plants each turn a named current test red, green after removal

Observation: run each named test with the plant applied (red) and removed (green) in the same working tree.
Command: `bun test --isolate ./.claude/skills/write-satellite-content/test/assemble-page.test.ts -t '<named test>'` (runner exists at AKROGON_BASE; no new machinery).
Size: seconds. Rerun trigger: any change to `assemble-page.ts`/`content-weaver-contract.ts` transform or write paths.

Planning evidence (run this pass, all three then reverted):
- D1 plant → `(fail) … exits 0, prints ASSEMBLY_OK, and writes page plus evidence — expect(page.body).toBe(finalBody), "shutoff"→"valve"`. Log: `implementation/check-plant-a-written-body-1794602211075-3323712.log`, exit 1.
- D2 plant → `(fail) … a clean swap repair writes the retargeted body verbatim — expect(res.exit).toBe(0), received 1` (`anchor_judgment_body_mismatch`). Log: `implementation/check-plant-b-old-url-1794602215217-3326994.log`, exit 1.
- D3 plant → `(fail) … body-position client link replaces the sentinel and stays judged — expect(res.exit).toBe(0), received 1`. Log: `implementation/check-plant-c-placement-1794602220419-3332060.log`, exit 1.

Condition check, criterion 1 (each decision against the criterion's "red with plant, green without"):
- D1's plant is inside `assemble`'s only write path; the named test's draft hash stays bound to the unplanted body while the file differs → the exact condition the criterion names; a count of passing cases cannot prove it, so the single planted-red + restored-green pair is the proof. Confirmed above; restored-green is the committed baseline (`check-rewritten-green`, `check-post-edit-assemble`, exit 0 each).
- D2's plant only fires when `swaps` is non-empty, which is exactly the swap path the named test exercises; it cannot silently pass because the `anchor_judgments_body_sha256` bound to `NEW_URL` mismatches the restored `OLD_URL` body before any write. Confirmed red; the draft-hash gate means the red is the intended failure, not an earlier unrelated assert (lesson applied: each plant verified against its own named test output).
- D3's plant fires only on the body-position client-link path the named test exercises; the leftover sentinel changes `finalBody` bytes → `anchor_judgment_body_mismatch`. Confirmed red.
- The criterion's "green again after the plant is removed" is proven per plant by the baseline/post-edit green runs on the same command.
- Traced boundary: the report's "names the plant" deliverable is `implementation/report.md`; U1 records each plant's one-line description, red test name and log path verbatim there.

### Criterion 2 — the (c) survivor checks a hand-written expected body

Observation: the committed test file holds the literal expected body and `page.body).toBe(finalBody)`; proven red against the D3 plant and green unplanted. The plant that proves it is a case the old shared-injector version passed — shown by running the pre-edit file under plant (c): green (old version blind, `expectedFinalBody` moved with the defect). Log: `implementation/check-plant-c-old-test-1794602223384-3333243.log`, exit 0 vs `implementation/check-plant-c-placement-…`, exit 1.
Command: `bun test --isolate ./.claude/skills/write-satellite-content/test/assemble-page.test.ts -t 'body-position client link replaces the sentinel'`.
Size: seconds. Rerun trigger: any change to `injectClientLink`, sentinel handling, or this test.
- Checked condition "expected written independently of the production link injector": the decision is D4; the condition is kept state in the committed test. Verified at planning by the D3-plant red vs old-file green pair (above) — the old version computed the draft hash through the planted injector so the defect moved the expectation; the new literal does not. Implementation reruns the two commands in U1 when re-proving plant (c).

### Criterion 3 — parity test, its only-used helpers, worktree/`c13538d8c` reads gone; real-assemble survivor stays

Observation: post-deletion `body-binding.test.ts` no longer contains the test or the three helpers, and the whole `test:satellite-network` run contains no git worktree and no `c13538d8c` read while staying green; the survivor test still passes.
Commands (run by U1 after the deletion):
- `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/` (the `test:satellite-network` body) — green with 7 tests, including `the check accepts the page the real assemble just wrote`.
- `grep -n 'worktree\|c13538d8c\|parityInputs\|writeParityContent\|writeParityPage' .claude/workspaces/seo/satellite-network/test/body-binding.test.ts` — no output.
Size: seconds. Rerun trigger: any edit to the file.
- Checked condition "no longer creates a git worktree or reads `c13538d8c`": a grep absence plus a green suite run where any surviving worktree call would still execute; the deletion decision is D5 and its violation (helper or worktree call left reachable) is covered by the same two commands — a lingering `spawnSync('git', …worktree…)` would appear in the grep, and a remaining caller of a deleted helper fails the suite at load. No break-case needed: there is no plant input that produces worktree creation; absence is the observable.

## Baseline logs this pass

- `baseline-assemble` exit 0 (130 tests), `baseline-body-binding` exit 0 (8 tests), `rewritten-green` exit 0, `post-edit-assemble` exit 0 (130 tests) — under `implementation/check-*.log`.

## Committed at planning

- `68df4b70d` `test(assemble-page): bind client-link expectation to a hand-written final body` — the D4 test change, before any product code, `Test-Change:` trailer on the touched file.

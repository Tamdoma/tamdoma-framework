# Review B: chrome-label-owner

Date: 2026-11-11. Phase: check.review. Verdict: **ready**.

Base: `d41fd0ce3f062f52158fe65d0539473eee82e8c5`.
Reviewed head: `ffa7d3117b17b3c6384ed9091a095fc77e7688d3`.
The worktree is clean. Initial review performed independently, without reading A's review or contacting A.

## Findings

No Fixes, Nits, or operator actions.

The seven-file diff implements the brief and plan without changing parser acceptance, the owner's value, renderer behavior, or cross-site collision enforcement. The builder imports the existing owner and appends the shared instruction plus its computed fact only for content prep and chrome-repair batches. Both injection and batch fit consume this same builder output. Existing selected-document deduplication covers multiple chrome repair units.

## Criteria and verification

The following kept logs were read with `akrogon log`. Paths below are relative to this leaf's `implementation/` directory.

1. **C1:** `check-c1-context-delivery-1794402624442-804038.log`, exit 0, 7 tests pass. Prep and chrome-repair contexts carry the instruction and limit once. The linked-copy case changes the owner to 34 and exercises both contexts and the real parser. No mocked builder or parser supplies the result.
2. **C2:** The same context log covers the two edited documents. `check-c2-brief-shape-1794402630120-808001.log`, exit 0, 154 tests pass, exercises real verify output and proves the chrome repair brief lacks `label_constraints`. A search of skill Markdown found no remaining chrome label cap or word-count instruction. The destination-meaning advice remains.
3. **C3:** `check-c3-label-edges-1794402628261-808006.log`, exit 0, 16 tests pass, covers four words in menu and navigation labels, the exact cap, one character over, and blank labels. The verify invalid-shape loop also proves an overlong navigation label emits `chrome_copy_invalid`.
4. **C4:** The context log compares a non-chrome batch and content verify/finalize/default routes with the base module's output. The explicit skill-and-selection guard leaves other skills and routes unchanged. The slot-render case proves the limit is inside `buildSlotRender`; `batch-size-fit.ts` measures that render's text.
5. **C5:** The context log verifies the existing prose repeat instruction remains. The diff changes neither `dedupe-chrome.ts`, its tests, nor `findChromeCollisions`; the checker still enforces the existing four-word threshold. The real verify suite's chrome-repeat cases also pass.

The deliberate-break logs were inspected: `check-c3-red-word-rule-1794402505715-681671.log` rejects the four-word case after a temporary word refusal; `check-c3-red-off-by-one-1794402509770-685861.log` rejects the exact-cap case after temporary tightening; `check-c4-red-unguarded-append-1794402516572-693368.log` fails the base-context comparison after an unconditional append. These are intentional red demonstrations, not unresolved failed checks.

Current-run ordering is supported by the saved output and filesystem times: the final context test edit is at 13:10:22 UTC and its green run ends at 13:10:24 UTC. The builder edit precedes that run. The other two changed tests were unchanged during implementation and their green runs end at 13:10:28 and 13:10:30 UTC. All three commands match the plan. No runner, filtering, or package configuration changed.

The committed head has green leaf verify receipt `c4a27323-23d7-4f0c-9be9-2789fdf91fa8` in `issues/verify-runs.jsonl`, setup 0 and cheap 0, ending 13:11:13 UTC. Its kept cheap log is `check-cheap-1794402673427-837078.log`. This receipt covers the leaf cheap check. The report's broader wording about core checks and `test:satellite-content` is not credited as evidence of a full-suite run. The direct criterion proofs above establish the leaf outcomes, and merge verification remains pending. No rerun was needed.

No known-red agreement is needed. The initial missing-dependency planning log and the intermediate assertion failure both have later green runs. No paid/model/live operation was launched in this review; the leaf's kept check logs and timing entries show local proof commands only, so no grant count applies.

## Test-Change trailers

Reviewed `git log` for `d41fd0ce3f062f52158fe65d0539473eee82e8c5..HEAD` against `akrogon/src/test-files.ts`.

| Commit | Trailer path and cited reason | Judgment |
|---|---|---|
| `9c25db2ac2d8e306dfb4a418354c885af9d18b2d` | `.claude/skills/write-satellite-content/test/verify-network.test.ts`: replace the `label_constraints` equality assertion with absence, citing design D5 | Accepted. Plan D5 and brief C2 explicitly remove the field; the parser boundary still catches overlong labels. |
| `9c25db2ac2d8e306dfb4a418354c885af9d18b2d` | `.claude/skills/_shared/libraries/chrome-copy.test.ts`: add four-word, cap, and blank cases, citing brief C3 | Accepted. Additions preserve all existing regression assertions. |
| `e462e693d5381a4d0b5aae1f4855ec18e60f632b` | `.claude/skills/write-satellite-content/test/chrome-label-context.test.ts`: scope the once assertion to the printed fact after documents name the section | This commit changes no test file. The surplus trailer does not substitute for the following commit's trailer. |
| `ffa7d3117b17b3c6384ed9091a095fc77e7688d3` | `.claude/skills/write-satellite-content/test/chrome-label-context.test.ts`: count the full fact section rather than inline references to its heading | Accepted. The edited instruction and repair documents are the actual source of the extra heading mentions. The intermediate red log shows that mismatch. Counting one printed fact preserves C1; the corrected test was run afterward. |

No old assertion, fixture, or recorded output was otherwise changed or deleted. The new context test was introduced by the planning commit.

## Documentation and scope

Read `docs/reference-index.md`, `.claude/skills/AREA.md`, both affected skills, the prep procedure, and both changed subroutines. The shared instruction remains the documented chrome-copy owner, and its existing prep/repair entry points match the new delivery. Referenced chrome schema and subroutine files exist. No `AREA.md` or index pointer changed. No lesson line changed, and no reusable Nit remains to record.

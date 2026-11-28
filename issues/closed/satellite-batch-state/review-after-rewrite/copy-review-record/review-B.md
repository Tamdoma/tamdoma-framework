# Review B — copy-review-record

- Date: 2026-11-25
- Base: `32ce6d03d3e19726e3c4ad1733a4389f4db22cb8` (`origin/main`)
- Reviewed head: `4ae58c291014bb3a0b321a4c965d95920f8826db`
- Verdict: `fix`

## Fixes

**F1 — The satellite Exit fails with canonical handoff paths.** The live satellite review handoff captured in `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/01-review/handoff.json:14` and `:23` supplies `/.spec/...` for the handoff and log. The framework requires consumers to resolve those values through the repository path helper (`.claude/workflow/orchestrator/handoff-schema.md:184`). The new invocation in `lanes/satellite.md:45` passes both fields without a resolution step. The seal opens them as native paths at `seal-copy-review.ts:97` and `:109`. Replayed the recorded network and DONE log with a seeded record. The sole change from repository-relative arguments to canonical handoff fields made the seal go from writing four entries to exit 1 with `ENOENT`. Passing the captured repository-rooted deliverable path also produced a false no-record exit. The documented Exit must consume the captured handoff paths successfully to meet criterion 1, and its no-record exit must describe the correct network for criterion 2. Evidence: `check review-b-satellite-boundaries: 0 implementation/check-review-b-satellite-boundaries-1795565971906-2316134.log`.

**F2 — Duplicate handoff ids can let the seal write an out-of-scope entry.** The satellite input at `write-review-copy/SKILL.md:39` is an array and framework array validation permits repeated items. Plan D3 requires equality as sets. The length and one-way inclusion check at `seal-copy-review.ts:125` accepts handoff `[site-1/about, site-1/about]` against before-record scope `[site-1/about, site-1/home]`. The seal then writes both entries, including home. The same handoff refuses against the equivalent set `[site-1/about]`. Reproduced both outcomes through the real record and seal CLIs over the captured network. Compare normalized scopes and prove both outcomes at the CLI boundary. This breaks criteria 1 and 2 and R6. Evidence: `check review-b-scope-sets: 0 implementation/check-review-b-scope-sets-1795566087159-2337707.log`.

**F3 — Criterion 4's proof does not catch a missing manifest check.** Both negative cases at `check-review-edit-selection.test.ts:207` request an id whose body file is absent. Body existence alone refuses both before the manifest is reached. In a temporary copy, removed only satellite manifest existence and membership enforcement and ran the exact planned test command. All six tests still passed. Keep a body present while its id is absent from the manifest, and keep a body present in the missing-manifest case. Criterion 4 and R6 require resolution through the weave manifest. Evidence: `check review-b-manifest-proof: 0 implementation/check-review-b-manifest-proof-1795566059858-2332283.log` (six green tests on both unchanged and deliberately broken code).

## Deferred observation

**N1 — The scan skips nested body paths.** An edit to the nested `contact/thank-you` body from the rendered-review seed passed a scoped check, and the before record omitted the body. The plan explicitly retains the old non-recursive scan. The seed generator hand-builds this layout for rendered review, and the current satellite sitemap, page brief and page evidence schemas require flat slugs. A source that feeds nested slugs into the supported content-review route would make this a Fix. Evidence: the satellite-boundaries log above.

## Verification and contracts

- Read the live skill, lane, quick reference, handoff path contract, blueprint, and reference-index pointers. The new Exit has the path-contract defect in F1. No `AREA.md` changed.
- Read back both exact planned proof logs on `e8a960d1b2`. The seal and reader suite passed 23 tests (`implementation/check-proof-rebased-review-copy-edit-1795565650245-2219755.log`), and the selection suite passed six (`implementation/check-proof-rebased-selection-1795565651522-2222643.log`). Both heads have tree `627bf00e0aaec9906f131c66999ab04d05e264c7`. The planned commands and runner settings are unchanged. Planning logs show the new cases red before the feature; the current targeted break exposes F3.
- The configured cheap check passed under `akrogon verify` receipt `8794108a-e4fd-43ba-a34d-8a5af6246578` on that same tree (`implementation/check-cheap-1795565676010-2223767.log`). The local diagnostic runs used synthetic or previously captured fixture data. No paid sessions or external stages ran.

## Test-Change trailers

Both paths match the test-file rule in the installed `src/test-files.ts`. These are all trailers in `origin/main..HEAD`.

- `69a8e59dae` — `Test-Change: .claude/hooks/tests/review-copy-edit.test.ts added copy-review seal/reader cases proving brief done-criteria 1-3, no existing expectation changed`. The diff adds cases without altering old expectations. The real seal, review checker, assembler and reader run; F1 and F2 identify the unproven live path and scope edge.
- `69a8e59dae` — `Test-Change: .claude/hooks/tests/check-review-edit-selection.test.ts added satellite --units cases proving brief done-criterion 4, no existing expectation changed`. The diff adds cases without altering old expectations. F3 shows the manifest part of the criterion remains unproven.
- `f651bab814` — `Test-Change: .claude/hooks/tests/review-copy-edit.test.ts planning commit duplicated the runMain import; correction drops the duplicate, no assertion changed`. Accepted. The diff deletes one identical import, and `implementation/check-u2-typecheck-final-1795565285629-2102680.log` shows TS2300 on both duplicate lines. The current proof keeps the same tests and cases.

## 2026-11-25 — check.repair

Slot A recorded Nits and no Fixes on the initial head. Slot B repaired F3 in `d2fe0f42d810249821f11485f63bbae011a3c7ff`. The sole branch change is to the existing Bun CLI test for criterion 4. Previously both refusal fixtures lacked the requested body, so the old test passed even when both manifest guards were removed (`implementation/check-review-b-manifest-proof-1795566059858-2332283.log`). The corrected fixture gives the unlisted `site-1/zzz` a body and removes the manifest while keeping `site-1/a`'s body for the second refusal. Both existing refusal and no-write assertions are preserved. The `Test-Change:` trailer cites criterion 4 and R6.

The proof command stayed `bun test ./.claude/hooks/tests/check-review-edit-selection.test.ts`. The same six test cases ran in each check.

- Removing only membership enforcement caused the missing-slug assertion to fail. `check repair-b-manifest-membership-break: 1 implementation/check-repair-b-manifest-membership-break-1795566201894-2364808.log`.
- Allowing absent manifests caused the missing-manifest assertion to fail. `check repair-b-manifest-presence-break: 1 implementation/check-repair-b-manifest-presence-break-1795566201970-2364809.log`.
- The committed correction passed all six tests with the original product code. `check repair-b-manifest-proof: 0 implementation/check-repair-b-manifest-proof-1795566216201-2366689.log`. The criteria 1–3 proof inputs did not change. No full verify was run for this `check.fix` handoff.

### Handed to A

- F1 — Repair the canonical handoff path handling and add a CLI regression case. The existing seal tests pass only native paths and would pass on the defective implementation. The initial satellite-boundaries log captures the failure on real handoff fields.
- F2 — Repair set equality and add CLI regression cases for repeated IDs in unequal and equivalent scopes. The existing scope-mismatch test uses distinct IDs and would pass on the defective implementation. The initial scope-sets log captures both wrong results.

## 2026-11-25 — check.review after check.fix

- Base `52f3f686f4eed1ac1e9bf8ae4f2405f28d7e9164`, reviewed head `3867b17b00ee8f621b3bb2f198602af1d476cec9`.
- Verdict: `ready`.

Recomputed `git range-diff 32ce6d03d3..4ae58c2910 52f3f686f4..3867b17b00`. The six initial commits are patch-equivalent. The repair range adds one patch-equivalent B proof correction (`d2fe0f42d8` → `d566beda38`) and A's four commits `984dc7c906`, `91024b07c6`, `6c36f405d2`, and `3867b17b00`. Repeating the range-diff with `d2fe0f42d8` as the old tip confirms that only A's four commits were added after the handoff.

- **F1 resolved.** The seal resolves the network, before record, log, and handoff paths through the standard resolver. The canonical-path CLI case writes the staged record, and the existing native-path case still works. The seal preserves the caller's log-path spelling in the record. The documented Exit command remains valid as written.
- **F2 resolved.** Cardinality of the distinct IDs plus membership enforces set equality. The CLI refuses `[alpha, alpha]` against `[alpha, beta]` without changing the record and accepts that same handoff against `[alpha]`.
- **F3 verified after refresh.** B's manifest proof correction is patch-equivalent after rebase and all six selection tests pass. B's two deliberate-break logs above still apply.
- N1 remains deferred. The repairs did not change the body scan or the current producer's flat-slug contract.

On a disposable copy, reran the final seal test file, including the explicit spawn environment, against the pre-fix seal from `272c41729d`. Exactly the two new cases failed: canonical paths gave a false no-record result and repeated IDs sealed two entries. The other 23 cases passed. `check recheck-b-final-regressions-before-fixes: 1 implementation/check-recheck-b-final-regressions-before-fixes-1795568317377-3439023.log`.

On the handed-off head, both exact planned proof commands passed: 25 seal/reader tests in `implementation/check-checkfix-final-proofs-1795567773890-3001385.log`, and six selection tests in `implementation/check-checkfix-final-selection-1795567775235-3005256.log`. The configured cheap check passed on the same SHA and tree under receipt `f2b675fa-0bdd-4746-b9f0-0fa0aab6037e` (`implementation/check-cheap-1795568199099-3006509.log`). No paid checks ran. There is no new `AREA.md` or docs diff to reconcile.

Repair `Test-Change:` trailers are supported by their diffs and sources. `d566beda38` isolates manifest presence and membership per criterion 4 and R6. `984dc7c906` adds F1/F2 cases to the seal test file and retains the original expectations. `6c36f405d2` fixes the child-process environment in the F1 reproduction and leaves its assertions intact. The follow-up run above confirms that the corrected reproductions discriminate the product repairs. The Bun 1.4.5 environment behavior was also reproduced in isolation (`implementation/check-recheck-b-bun-spawn-env-1795568310405-3439024.log`). Recorded the verified lesson in the registered checkout and left it uncommitted.

# Review B: content-batch (initial)

Base: `a96cd9eaf`. Reviewed head: `85d9c8f17` (82 files, all under
`.claude/`). Blind review; the peer review was not opened. No `AREA.md` in
the diff. `debate: no`, so no debate artifacts exist to consult.

Scope inspected: all four lane scripts and the contract additions end to
end; schemas; both skill manifests; new and rewritten subroutines; pool-smell
and both audit edits; every new test file's case list against its ACs; the
live-run report and its surviving `/tmp/cb-live-run` artifacts (manifest,
both verify runs, repair handoff all present).

## Verification evidence (this seat)

- Live repro 1 (`implementation/review-repro-refusals.ts`, real scripts on a
  staged tmp network): refused body client link assembles OK, finalize lists
  the refused link in the manifest, verify flags `link_target_missing`; NO
  verdict assembles OK with refusal recorded, verify flags
  `anchor_text_mismatch`. Both findings below reproduce exactly.
- Live repro 2 (`implementation/review-repro-multiswap.ts`): two-swap repair
  brief, body fixing one swap only assembles `ASSEMBLY_OK` with 1 residual
  `replace_url` link in the written page.
- `git grep -n -i -E "anthropic|llm_provider|LLM_CAPTURE|LLM_PROVIDER" --
  .claude/skills/write-satellite-content` returns 2 matches, both in
  `test/content-batch-negative.test.ts` (env scrub + absence assertion).
- `git grep -rn "scripts/llm|per-site-dispatch"` under the skill: no match.
- Doc checks: parent catalog has 31 rows (matches the count test); every
  `batch.units`/`batch.repairs` subroutine path exists; per-site documents
  the shared-script loop; repair tables name the 18 verify codes in
  `ITEM_KIND`; the SKILL hashing command was the one executed in the live
  run.
- Full-suite evidence in the report accepted without rerun (no code changed
  by this seat; targeted repros above cover the specific concerns).

## Fixes

- F1 Finalize lists refused client links in the manifest, making refused
  pages unclosable. `finalize-network.ts manifestEntry` takes the client
  link from brief/plan unconditionally, while assembly omits it when the
  draft carries a matching refusal. Verify then flags `link_target_missing`
  (repro 1), the worker re-records the refusal, and the loop never closes.
  Cites brief criteria 5 (manifest from evidence) and 6 (repair round then
  clean rerun), design "reruns assembly until clean or until it records a
  refusal". Repair: omit the client link when evidence refusals hold a
  matching `planned_target_url` (assembly's rule), plus a test proving a
  refused page verifies clean.
- F2 Verify flags NO verdicts unconditionally, making truly-incompatible
  anchors unclosable. Assembly records NO as a terminal refusal and
  completes the page; verify emits `anchor_text_mismatch` regardless of the
  recorded refusal (repro 1), so a second NO re-flags forever. Design says a
  NO verdict *records* the refusal reason while only a *mismatch* is a
  finding, and a NO is neither missing nor stale (criterion 4). Repair:
  exempt NO verdicts with a matching recorded refusal; keep flagging bare
  NOs. Plus a test for both halves.
- F3 Swap-mode assembly checks only the first applied dilutor idea.
  `swapContext` returns on the first match, so a two-swap repair fixing one
  swap assembles OK with a residual `replace_url` link (repro 2). Design:
  "Assembly of that repair refuses unless the body holds no `replace_url`
  link". Cites brief criterion 15. Repair: loop over all applied dilutor
  ideas; refuse on any residual or count mismatch. Plus a two-swap test.
- F4 The swap-repair hashing instruction is wrong. All three repair
  subroutines send the worker to the SKILL's final-body command, which
  always injects links — but swap bodies are already published. Footer
  links double-inject (wrong hash and judgments); body-link swap pages
  crash the command (`DILUTOR_COUNT_MISMATCH`, no placeholders). Deterministic
  from the code paths. Cites brief criterion 15 (swap repair with full
  anchor judgments). Repair: document swap hashing as hash-the-body-as-is
  with a corrected command variant.
- F5 Missing tests for explicit criterion-15 sub-cases: dilutor
  zero-occurrence `SOURCE_MISSING` (placeholder URL, manifest-but-not-body),
  two spanning ideas (two choice units, shared page both URLs, capped
  repair batches), and mixed page-plus-choice ideas on one page. Each is an
  explicit "Tests:" line of brief criterion 15 with no covering test.
  Repair: add the three tests (the spanning test also guards F3).
- F6 The criterion-9 grep now matches. `content-batch-negative.test.ts`
  names `ANTHROPIC_API_KEY` twice (env scrub, absence regex), so the
  mandated no-match grep fails. The test's proof is the right one; only the
  literal tokens trip the gate. Repair: construct the key name indirectly
  (e.g. split concatenation with a comment) so no-match stays the clean
  invariant, and rerun the grep empty.

## Nits

- N1 Accepted deviation (was M1): brief criterion 12's "shipped hvac pools
  pass" is false at base; the acceptance test asserts the exact known stub
  set instead. Correct call — pool content is research-pools' scope, the
  key demonstrably catches numbered pools on fixtures, and the exact match
  stays sensitive both ways. Research-pools must flip the expectation.
- N2 Accepted deviation (was M2): brief criterion 1's worker `low` pin is
  unshippable (slot-pin enforcement plus AC16's contracts:verify); worker
  ships `medium`, parent keeps `low`. Correct call under the machinery
  constraint.
- N3 Plan D3 says cumulative manifest; prep rewrites a per-run snapshot.
  Traced close, coverage, resume, and repair paths: behaviorally neutral
  (statuses derive from disk, records match by path). Align the plan text.
- N4 The batch SKILL says "Write the evidence draft to the unit's
  `evidence_path`", but repair items carry no such key (verify doesn't emit
  it); repair subroutines say derive by convention. Recommend verify emits
  `evidence_path` so the SKILL sentence holds for every mode.
- N5 Dead `try/catch` around `validateAnchorJudgments` in assembly: the
  manual multiset loops above provably agree with it and its result is
  discarded. Remove it or use it.
- N6 `check-batch-reads.ts` now runs `git rev-parse` at module scope,
  breaking its header's "no side effects on import" contract for library
  importers outside a repo. The root fix itself is correct; make it lazy.
- N7 Finalize writes `# Refusals\n\nNone.\n` for empty refusals while the
  contract helper renders `""`, so `assertRefusalsRenderingMatches` fails on
  finalize output. Use the helper directly.
- N8 Brief criterion 2 asks for the literal design manifest through create;
  the AC4.2 test proves every asserted property (resolution, no doubled
  prefix, spec/evidence forms) on real prep output instead. Cheap to add
  the literal one-unit case; low value beyond it.
- N9 Plan sloppiness, non-blocking: the Verification bullet still shows
  `bun ./<file>` while the implementation notes revise it to
  `bun test ./<path>`.

No documented behavior changed outside the pages above; every behavior
change in the diff is described by a touched doc, and the two doc
inaccuracies found are filed (F4, N4).

## Verdict

`fix`. F1 and F2 each describe an unclosable repair loop, F3 accepts a body
its contract refuses, F4 misdirects every swap repair, F5 leaves explicit
criterion-15 tests unwritten, and F6 breaks the criterion-9 gate. All six
are small, cited, and independently testable in one repair round.

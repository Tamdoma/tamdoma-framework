# Review A: provider-site-citations

Base `d26110e93704474a205e8c2e7d4213433b8c2ebc`, reviewed head `b54aead2e59acd9e0da7f08d51333a52b608c43b`. Blind initial review (no contact with B).

## Verification evidence read

- `implementation/report.md` complete: changed files with reasons, per-criterion proof rows with commit and result, base/head, deliberate-break evidence, limitations. Verify receipt: `verify leaf b54aead2e59acd9e0da7f08d51333a52b608c43b: green` (`check-cheap-1796218240573-3715057.log`, `check-setup-1796218216516-3715057.log`).
- Criterion proofs run after the final rebase on the reviewed tree; the only later commit (`b54aead2e5`, negative-suite expectation) touches no input of any criterion proof, and the corrected command itself has fail-before/pass-after evidence (red inside the first verify run, green in `check-proof-negative-suite-1796218208609-3705230.log`).
- Deliberate break present for C1: forced-false predicate turns exactly the two criterion-1 drop tests red (`check-proof-c1-deliberate-break-1796218056345-3678222.log`), reverted green. New behavior red-on-base evidence sits in the plan's red-run log.
- No proof ran before the latest change to its test or helper; no planned test skipped, filtered or disabled — the full-file runs (build-pools 53/53, pool-parity 28/28, about-titles full file, e2e 11/11) cover every planned case.
- Grep proof re-verified live in the worktree: `grep -rn "PROVIDER_WEBSITE_LINKED\|provider_website_linked" .claude/` prints nothing.

## Diff inspection notes

- Predicate D1: `hostOrSubdomainOf` normalization order correct (lowercase → one trailing dot → one leading `www.`); match requires a dot boundary, so `notfscj.edu` and `fscj.edu.evil.net` never match `fscj.edu` — the near-miss case is pinned in the C1 test. `matchField`'s new form is behavior-identical for non-trailing-dot inputs; criterion-5 tests unchanged and green.
- D2 loader: schema compile only as decided; providers schema leaves `website` values unconstrained (verified: `sourcedString.value` is `type: string, minLength: 1`, no uri format), so the unparsable-website-contributes-no-host path is real and matches the design line. Dedupe first-wins matches D2. Missing/unparsable/schema-invalid all halt `FROZEN_POOLS_INVALID` naming the file.
- D4/D5 drop placement verified against the code: fresh-build drop before `assertCitationsAccepted`; merge dedupes against the original frozen URL set then drops, returns null only when nothing dropped frozen-side and no fresh survives; `sources`/`item_sources` re-derived from kept entries — byte-identical to the old derivation for producer-written files (both derive `source_url` = own url and `observed_at` from the same entry, verified in `citationsPoolFile`).
- D6 refusal placement verified: `EMPTY` early return (line 1088) precedes the smell gate and the refusal in both check routes; refusal precedes `parityGate`; provider set loads lazily only when citations exist. The remedy's space-before-semicolon is forced by the locked test's greedy reparse regex (an attached `;` would corrupt the reparsed argv) and the tests prove the printed command reparses and runs — the strongest form of the criterion-2 proof.
- D7 prospective write verified: citations write sits before the ownership early return; the gate's candidate map still sets `citations.json` to the merged bytes after the read, so the draw certification is unchanged; the duplicated post-gate write is gone.
- Assembly deletion complete: code-list entry, map construction, threading, type entry and veto block all gone; `urlHost` retained and still feeding `sentenceCredit`; surviving refusals (`PROVIDER_LINK_WRONG_TARGET`, `OUTBOUND_LINK_UNPLANNED`) covered by the re-pointed tests, all green. Remedy sentence present verbatim in `outbound_link_unplanned`.
- Design exclusions respected: no touch of `satellite-ledger.ts`, `resolve-gate.ts`, `audit-core.ts`, `workflow/scripts/`; no restored veto; no public-suffix list.
- Test-expectation correction (`negative-suite.ts`): cites real output (the first red verify log), the corrected case still exercises the same corruption at the same step and proves the pipeline refuses a schema-violating `providers.json`; no case deleted, no assertion widened. Within the implement-seat exception.
- No `AREA.md` files in the diff; the doc pages describing the changed behavior (`build-pools-file.md`, `search-pools-citations.md`, SKILL.md) were read live. SKILL.md claims stay true. `dilutor-fit.md`/`topic-facts.md` need no change (staleness mechanics unchanged).
- No model-choice gates, no lesson-line removals, no paid sessions in this leaf — those review lanes are empty.

## Findings

### Nits

- N1 — `build-pools-file.md` line 53, planned-network paragraph: "Without `--ownership` it writes nothing and prints `ownership binding: <JSON>` for the candidate stock" sits two sentences away from "the merged citations write on either route … the plain build without `--ownership` is exactly the operator repair command". Read in isolation the first claim is false — the plain build does write `citations.json`. The consistent reading (stock-only scope, reinforced by "additionally" in the next sentence) is recoverable and the correct information is adjacent, so no operator is misled in practice today; deferred as wording. Evidence that would promote it to a Fix: an operator or agent actually skipping the citations verification or re-running the build because the paragraph read as "nothing was written".

### Operator actions

None.

## Verdict

nits

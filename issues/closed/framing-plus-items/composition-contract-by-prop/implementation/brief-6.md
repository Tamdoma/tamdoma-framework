# Brief 6: client-voice-spine prep-chain captures (leaf composition-contract-by-prop, capture wave U6)

## 1. Goal

Re-record the client-voice-spine website, ecommerce and local recordings whose prep sessions embed the writer-prep guidance this leaf changes (`extract-unit-specs.md`, `templates.md`). Plan decisions D9/D10, leaf criterion 5. NOT re-captured (A's recorded judgment): landing cases, research cases, review cases, verify case, pitch recordings (0% embedding of the edited files), and `website/refine` + `website/repair` (their sessions read `apply-site-annotations` text at runtime, but the leaf's edit there is additive flag documentation for an input the evidence pipeline never binds — the change cannot reach the proven property).

## 2. Numbered acceptance criteria

1. Each capture command below exits 0, runs serially (never two at once), and its recording tree is committed before the next capture starts.
2. Committed provenance matches the existing meta.json strings exactly — replicate these exact invocations:
   - `capture-website.ts --case happy+stop+neutral+no-voc+no-voc-approved` (chain, one invocation — it captures all five cases including happy's full lane; the older committed happy meta read a solo command because happy was once re-run solo, but the chain meta is equally true provenance and no test pins the solo string, so do NOT burn a second happy capture on meta cosmetics)
   - `capture-website.ts --case rewrite`
   - `capture-website.ts --case spec-sections`
   - `capture-website.ts --case unique-pages`
   - `capture-website.ts --case ecommerce` (writes ecommerce/good)
   - `capture-website.ts --case ecommerce --page-variant contradict-fact`
   - `capture-website.ts --case ecommerce --page-variant equivalent-fact`
   - `capture-website.ts --case ecommerce --page-variant omit-fact`
   - `capture-website.ts --case ecommerce --records missing-fact --prep-only`
   - `capture-website.ts --case ecommerce --records missing-record --prep-only`
   - `capture-local.ts --case local`
   - `capture-local.ts --case sab`
3. Final targeted proofs pass: `bun test ./.claude/hooks/tests/client-voice-spine.test.ts` and `bun test ./.claude/hooks/tests/capture-ecommerce.test.ts`. Failures caused by test expectations written against old recording shapes are a mismatch you return — you never edit tests.
4. Every re-recorded case dir carries fresh transcripts and meta.json with `capture_command`, `source_revision` naming your worktree's commit.

## 3. Read-first list

- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts` and `capture-local.ts` usage headers
- `.claude/hooks/tests/capture-ecommerce.test.ts` lines 200-230 (variant command pinning)
- `capture-local.ts` note: `--from S<n>` resume exists only for interrupted runs with intact consumer state — a completed run cannot partially re-capture; the whole chain re-runs.
- ponytail.md in the implement-issue skill folder

## 4. Hard rules for captures

1. **Serial only.** One capture at a time, each committed before the next. Total wall time is hours (historical timings: happy ~14 min, the local chain ~30+ min, ecommerce cases ~5-6 min each) — this is expected; use shell timeouts of at least 3600 s for capture-website chains and 5400 s for capture-local.
2. **Every capture runs through `akrogon run-check --name u6-<label> -- bun <driver> <args>`**. Cite the `check <label>: <exit> <path>` lines.
3. **Paid-session rule**: one launch per case. A red capture is not relaunched until a free reproduction of the cause passes after repair. If the cause is the leaf's model-facing edits making a session halt or produce unusable output, that is a mismatch — return it with evidence (which case, which session, the kept log's relevant excerpt).
4. Before the first capture: `pgrep -af 'capture-website|capture-local'` must print nothing. Report matches to A; never kill by pattern.
5. The worktree must be clean and committed before each driver starts.
6. `bun install --frozen-lockfile --backend=copyfile` first if node_modules is absent.
7. Never run `git stash`. Never edit test files. Never hand-patch recording output — captured bytes only.
8. If you approach your turn budget mid-unit: stop after completing the current capture+commit, and return normally listing what remains in `Unverified criteria` — A delegates the remainder as a new brief. Do not start a capture you cannot finish and commit.

## 5. Do-not

- Do not write or edit any test file — a red planned test after correct capture is a mismatch returned to A.
- Do not run `git stash` ever — worktrees share one stash.
- Do not hand-edit any file under the fixture recording trees — captured bytes only.
- No scope creep; return a mismatch with evidence instead — the exception is a revised brief from A.
- Restated: no test edits, no stash, no hand-patching, serial captures, mismatch over improvisation.

## 6. Ordered steps

1. `bun install` if needed; `pgrep` check.
2. Chain capture: `akrogon run-check --name u6-cv-chain -- bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case happy+stop+neutral+no-voc+no-voc-approved`. Commit the five case trees `website/{happy,stop,neutral,no-voc,no-voc-approved}/` in ONE commit.
3. `u6-cv-rewrite`: `--case rewrite`. Commit `website/rewrite/`.
4. `u6-cv-spec-sections`: `--case spec-sections`. Commit `website/spec-sections/`.
5. `u6-cv-unique-pages`: `--case unique-pages`. Commit `website/unique-pages/`.
6. `u6-ec-good`: `--case ecommerce`. Commit `ecommerce/good/`.
7. `u6-ec-contradict`: `--case ecommerce --page-variant contradict-fact`. Commit `ecommerce/contradict-fact/`.
8. `u6-ec-equivalent`: `--case ecommerce --page-variant equivalent-fact`. Commit `ecommerce/equivalent-fact/`.
9. `u6-ec-omit`: `--case ecommerce --page-variant omit-fact`. Commit `ecommerce/omit-fact/`.
10. `u6-ec-missing-fact`: `--case ecommerce --records missing-fact --prep-only`. Commit `ecommerce/missing-fact/`.
11. `u6-ec-missing-record`: `--case ecommerce --records missing-record --prep-only`. Commit `ecommerce/missing-record/`.
12. `u6-cv-local`: `capture-local.ts --case local`. Commit `local/recording/`.
13. `u6-cv-sab`: `capture-local.ts --case sab`. Commit `local/sab-recording/`.
14. Final proofs through run-check: `u6-replay-cv` (`bun test ./.claude/hooks/tests/client-voice-spine.test.ts`) and `u6-replay-ecom` (`bun test ./.claude/hooks/tests/capture-ecommerce.test.ts`).
15. Report: commit IDs in order, check lines, wall time per capture.

Ordering note: start with the longest capture (step 12 `u6-cv-local`, ~30+ min), then the chain (step 2, ~15+ min), then the rest in any order; never parallelize within this unit. Other lanes (specs-hold-no-copies' own recaptures, this leaf's other capture workers in other worktrees) run concurrently — that is expected and safe (capture-website/capture-local use tmpdir replay consumers); never touch their processes.

## 7. Commands

Exactly the run-check invocations in section 6.

## 8. Done-when, evidence and report

Criteria green or remainder honestly reported. **Test-Change trailers**: each capture commit's message ends with one `Test-Change: <recording tree path> composition-contract-by-prop D9/criterion 5: re-recorded because the prep session embeds the changed writer-prep guidance; fresh capture, no existing expectation changed` per tree.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

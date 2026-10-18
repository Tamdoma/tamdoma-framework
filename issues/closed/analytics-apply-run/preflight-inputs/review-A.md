# Review A — preflight-inputs

Base: `d8815709c` · Reviewed head: `bb581509c` (8 commits: test+proof, skill leaf, blueprints, fixtures/docs, test corrections, 2 proof-driver fixes, trailer commits)

Verdict: **nits**

## Verification evidence

Re-read brief, design (all binding decisions), plan D1–D7, report; walked the full diff `d8815709c..bb581509c`. Cited check logs under `implementation/`:

- `check-c1-2%20preflight%20live-1792252609353-1236147.log` — decline 7/7: `decision:"declined"`, `target_mode` absent, no Google URL in tool inputs, no AskUserQuestion, integrations byte-identical.
- `check-c1-2%20preflight%20live%20(apply)-1792252631241-1314354.log` — apply 8/8: MISSING_CREDENTIALS naming all three vars, no artifact, business file untouched.
- `check-c3-6%20election%20validator%2Bscan-1792252328208-1182254.log` — 7/7: validator requires `analytics_election` on the `preflight` route (accept-with / refuse-without per blueprint + non-enum refuse), blueprint ask steps, info-gathering writes, retired-vocabulary scan, resolve-target clean.
- `check-c7%20gates-1792252328206-1182256.log` — both gate self-tests pass on updated fixtures.
- `check-contracts-1792252331928-1182624.log` — 4/4.
- `check-verify-1792254047966-3321194.log` — `framework:verify` (fast+core) full pass.
- `check-cheap-1792254153877-4171543.log` — `akrogon verify` receipt green on `64c5b5fc`.

## Judgment against the plan

- D1/D2: `check-credentials` matches exactly — required `analytics_election` frontmatter (drives `resolveEffectiveInputManifest` on the sole `preflight`-route subroutine), `MISSING_ELECTION`/`INVALID_ELECTION`/`MISSING_CREDENTIALS` named, unconditional decline with artifact on both branches, `missing_env` carries NAMES only, empty counts missing.
- D3: `resolve-target.md` is single-path existing-resolution; all POST/parent inputs gone; `ALREADY_CONFIGURED` kept.
- D5/D6: all three website blueprints carry the ask + `inputs.analytics_election` + corrected preconditions/purpose; all four blueprints' info-gathering writes the three IDs with the unpublished-container instruction inside the `info-gathering` phase (gate-allowed, asserted).
- D7: repo-wide grep confirms no procedure/doc reader of `analytics_apply`, `target_mode`, `parent_account_id`; the one remaining hit is a historical `.jsonl` recording under `hooks/tests/fixtures/csp-spine/` — a recording, not a doc, out of criterion 6 scope.
- Contracts: artifact fields kept per plan; `verify-analytics-apply.js` reads only `decision`; execute-entry reads none of the removed fields.

## Nits

- **N1** — Proof objective tells the child "do not ask any question and do not call any Google API", priming two of the behaviors the transcript scan measures. A regression re-adding the question could be masked if the child obeys the objective over the procedure. Deferred: the artifact assertions (`decision`, artifact absence, MISSING_CREDENTIALS) are unprimed, and AskUserQuestion absence is separately pinned by the vocabulary scan. Promotion evidence: a red-to-green flip attributable to the objective text rather than the procedure.
- **N2** — Fixture `declined-pass/analytics-apply-branch.json` keeps `integrations_present: true` with all-null `existing_targets`, a combination the new check-credentials cannot produce. Harmless today because the gate reads only `decision`; stale if the gate later consumes those fields.
- **N3** — The criterion-5 test asserts the write-instruction needles anywhere in the blueprint body, not scoped to the `info-gathering` section; an instruction moved to the wrong phase would stay green until the write gate refused it at run time. Deferred: instructions are correctly placed today.
- **N4** — `PHASE_INDEX = 42` is hardcoded in the proof driver; a blueprint phase reorder points the seeded state at the wrong phase. Fails loudly at validation rather than silently, so it cannot produce false green.

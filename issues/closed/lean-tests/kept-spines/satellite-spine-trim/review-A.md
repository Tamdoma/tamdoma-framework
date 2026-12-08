# review-A — satellite-spine-trim check.review

Base: `a68771f027` · Reviewed head: `b7d06a6a8c` (U1 spine trims + U2 fixture trim + citation supplement) · Slot A initial review, blind.

Verification evidence read: implementation/report.md, plan.md, brief.md, design.md, all `implementation/check-*.log` names, t2-before/after runner output pairing, live greps in the worktree, `akrogon verify` receipt line in the report.

## Verdict: `fix`

## Fixes

### F1 · T3's deletion run was not performed — 8 reader executions, zero before-captures, ~94 reader files never run

Plan D7 (the procedure planning recorded for T3) requires: before-capture of every reader test (`t3-before-<n>` per file), deletions, after-capture of every reader test with exit/pass/fail counts unchanged. The implementation ran 8 grouped `t3-after-*` executions covering exactly 6 test files plus the runner — no `t3-before-*` log exists in `implementation/` (grep count: 0), and `git grep -l fixture-network -- '*.test.ts'` minus the owned folder counts 101 reader test files of which at most 6 ran.

Realistic source: a reader test referencing one of the 13 deleted files through a dynamically constructed path — e.g. a capture script globbing `recordings/s1-display-copy/dispatch-*/**` for evidence assembly, or a test reading `seed/00-network/dilutor-eligibility.json` via a computed path the census grep cannot see. The deletion run is exactly the empirical net for that class; static absence-of-string evidence cannot exclude it.

Consequence today: T3's stated proof ("shown by a deletion run over every tracked test that names the folder… every reader keeping the same output") has no evidence. The report's T3 section implies compliance ("each verified by a green deletion run before commit") while the plan's procedure was abandoned without an implementation note. `akrogon verify` green covers only readers inside `framework:verify:cheap`'s fixed command list, and even for those it proves they pass after — not the before/after output equality the criterion names.

Criterion hit: T3 deletion-run proof, material to verification; plan D7 deviation unrecorded.

### F2 · `seed/PROVENANCE.md` still describes the deleted `dilutor-eligibility.json` in the present tense

The leaf deleted `homepage-chain/seed/00-network/dilutor-eligibility.json` (541K). `seed/PROVENANCE.md` lines 80, 88, 94 still instruct consumers about it in the present tense: line 80 lists it among files whose embedded paths were rebased; lines 86-92 say "the binding hashes inside `dilutor-eligibility.json`… still describe the 4-site source run" and warn "Do not run `assertFitCurrent` or a binding check against these bytes; treat them as recorded content"; line 94 says "`dilutor-eligibility.json` and `topic-facts.json` `pages` are filtered to site-1/site-2".

Realistic source: the next editing session reading PROVENANCE (it is the tree's stated derivation record, and plan D13/T5 treats it as a stamp file that must stay truthful) concludes the file exists and carries binding semantics for the seed — and writes a consumer or re-trim reasoning on that basis.

Consequence today: the owned provenance document is wrong about what the tree contains and how its content may be read. Live listing trace: `ls .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/00-network/` shows no `dilutor-eligibility.json` (providers.json, citations.json, persona-seeds.json, pools/, homepage-design-specs, topic-facts.json present).

Criterion hit: T5's stamp-file truthfulness (plan D13: PROVENANCE is a stamp file), documentation correctness rule.

### F3 · T5 stamp audit materially incomplete in the report: recording-meta files, seed PROVENANCE and service-answer capture commands never audited or gap-listed

T5 requires: every kept model recording carrying model/date/commit/capture-command in its stamp file, every kept service answer carrying source/date/capture command — a stamp lacking a fact is listed in the report. The report's T5 table covers exactly one model recording (`s1-display-copy/meta.json`, gap: no `model` field — correctly listed) and the audit-evidence manifest. Missing from the audit:

1. `sites/site-*/04-content/recording-meta.json` (at least 4 model recordings, kept) — never audited. Live read of site-1's file: keys include `model`, `recorded_at_utc`, `source_revision`, `capture_command`, `grant` — complete, but the audit never says so.
2. `seed/PROVENANCE.md` — never audited as a stamp file (and see F2: it is now stale).
3. Service answers: `pool-observations.json` citations rows carry `source_url` + `observed_at` but no capture command anywhere in the file; `provider-observations.json` rows carry no source/date per row at all (`city/facts/maps_read/name/website` keys only). T5 demands these be listed as gaps when a fact is missing — the report is silent. The report's own gap list mentions observation rows only as an input-validation gap, never as a stamp gap.

Realistic source: the T5 audit is the only evidence the criterion has; a report that audits one of five-plus stamp-bearing artifact families cannot show the criterion.

Consequence today: T5's stamp clause is unproven for most recordings and all service answers in the owned tree.

Criterion hit: T5, material to verification.

## Nits

### N1 · H6's hash-binding mechanism is self-healing — disclosed, not fixed

`rebuildSessionBodies` rebases the manifest's `generation.body_sha256` to the rebuilt body's real hash when they differ, so H6's `hash_mismatch` comparison can never fire on committed bytes: corruption of either side is equalized before comparison. H6 still catches `body_missing`/`unverifiable` (P4g4 proved the `unverifiable` path red). The implementation disclosed this as an open limitation rather than repairing it. Deferred because: the defect is pre-existing test design, not introduced by this leaf; the leaf's scope is trimming, and the contract it guards is exercised in-run by `assertBodyBindings` downstream. Evidence that would promote it to a Fix: a shown regression path where the recorded-network binding acceptance masks a real body corruption that no downstream check catches.

### N2 · determinism-compare outcome has no T1 plant — recorded as planned

The runner's two-run determinism compare is a kept outcome with no planted defect in P1-P8 (plan D9 never assigned one). Deferred: plan synthesis is a model choice the planner recorded; the compare's machinery is exercised twice per green run, and a plant for it means breaking the runner's own comparison code, not fixture bytes. Evidence promoting it: a shown way the compare can silently no-op on corrupted inputs.

### N3 · plan-deviation discipline: P1/P2 plants reassigned from review-spine lattice to chain review legs without an implementation note

Plan D9's P1/P2 targeted `satellite-review-spine`'s synthesized lattice; implementation planted the chain review legs instead (plus P9, a package-corruption plant that does turn both review-spine stage-4 cases red). T1's criterion — each kept outcome goes red on a broken copy — is satisfied for the spine by P9 and for the verdict lattice by the chain plants, and the lifecycle locked-means rule allows means replacement with a dated note. The note is missing for this substitution specifically (the notes cover only the validate-inputs staging change). Deferred: the criterion evidence exists and is stronger than planned in one respect (P9 covers both stage-4 cases); the missing note is process hygiene inside the same outcome coverage. Evidence promoting it: a shown outcome of the review spine that neither P9 nor the chain plants turns red.

## Other checks performed

- T2 pairing verified independently: before-runner 25 rows / after 26 rows (only `validate-inputs` added), zero status diffs, zero skip strings in both logs; chain spine 9→8 cases matching the single ledgered H4 drop; review spine byte-identical 3/30.
- T2 no-skip scan over owned files: one remaining skip string in `phases/chain-negative.ts` (negative-fixture and favicon legs) — both shadowed: `execChainVarietyReview` throws `CHAIN_FIXTURE_MISSING` for the same missing fixtures before any phase runs, and `homepage-chain-review.test.ts` reads the favicon findings file directly. Not a finding.
- T4 scans confirmed: no step-bench capture scripts in owned folders; `git diff a68771f027...HEAD --name-only` empty outside owned paths.
- P3 renderer proof verified at the source level: `run-fixture-network.ts` line 436 writes `renderer_version` from imported `RENDERER_VERSION`; the P3 red output names `renderer 1.19.0`.
- Deletion commits carry Test-Change citation lines per path including the empty supplement commit for hook payloads.
- No documented behavior changed outside the fixture README/PROVENANCE issues in F2.
- `validate-inputs` runs in an isolated scratch copy; determinism compare passes with it (t2-after-runner green, both runs).

## Operator actions

None.

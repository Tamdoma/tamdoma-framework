# Direct review B

Verdict: **fix**.

Base: `54346de070245fd18c283240838c9833ed3d6ca5`. Reviewed head: `673ea4ab94013b4404e21bf931e7fda83b62d452`. Inputs: framework CHART.md and direct/report.md, akrogon direct/plan.md including revisions, and B's earlier plan review. Code was reviewed only in the supplied worktree.

## F1 — Fix: deleting the cheap-body equality also deletes its runner guarantee

`.claude/hooks/tests/verify-aliases.test.ts:231` retains the fast wrapper assertion but removes the entire cheap-body assertion. That assertion protected both the copied members and the functional `bun run --sequential --no-exit-on-error` prefix. The prefix is not a copied inventory.

Real source: a package-script edit or merge resolution removes `--sequential` from `framework:verify:cheap`, leaving all script names intact. Bun then executes only `bun:verify-pin` and passes the remaining names as arguments. Typechecks, lint, contracts and boundary proofs no longer execute in cheap. The retained closure traversal still counts every token as reached (`contracts-verify.ts:935`), so it cannot detect this. The generic sequential-run fixture tests use their own correctly flagged command, not the live cheap body. Existing root-state tests protect the core and fast prefixes, not the cheap prefix.

This loses an existing functional assertion and violates the chart's requirement to keep the property each deleted copy guarded. The current package.json still has the correct flag. The defect is in the replacement guard.

Proof: temporary copies of the base and head test, with only import/root paths relocated and the current manifest's cheap value changed to omit `--sequential`, produced **base: 16 pass, 1 fail** at the cheap-body equality and **head: 17 pass, 0 fail**. A separate real Bun fixture ran both members with the original prefix but only the first member without `--sequential`, still exiting 0. No worktree file was changed.

Fix: retain a cheap-runner prefix assertion, analogous to the checkout-guard change, without restoring `fastBaseline`. Keep `--sequential` and `--no-exit-on-error`, and show removal of the runner flag makes the guard red.

## Deleted lists

| Code | Deleted copy | Assessment and surviving property guard |
| --- | --- | --- |
| D1 | `fastBaseline` | Member names copy package.json. The expanded base whole-verify name comparison now protects non-file commands, addressing earlier plan F1, while allowing fast/core movement. The deleted equality also carried the runner guarantee above. |
| D2 | `heavyLanes` and rest-lane membership | Copies of core composition. Whole-verify file/name preservation catches removal. The retained lane-count check catches duplicate reachability. `run-with-root-state-guard.test.ts:62` retains the real core parallel-runner contract. No fixed rest-a/rest-b partition is required by this chart. |
| D3 | Full `hooks:selftest` body | Copies package.json flags and test path. The retained prefix guards actual checkout-guard wiring. File preservation guards loss of hook test coverage. Guard behavior is still exercised by tracked/untracked/ignored/spec drift and exit-status cases. |
| D4 | Unit skill names and named blueprint names | Unit names are discovered from skill frontmatter, with catalog counts, dispatch behavior and independent expected phase shapes retained. Blueprint names copy the shipped inventory. Its completeness is still independently checked by `blueprint-checkpoint-cadence.test.ts:90`, while blueprint-resolution retains placement/sentinel/handoff checks. This surviving inventory guard prevents the resolver from silently omitting a shipped blueprint. |

## Off-route lists

| Code | Kept list | Judgment |
| --- | --- | --- |
| K1 | Workspace artifact-root bindings | Keep. Independent reviewed security classification. Deriving the expected result from the classified manifests would accept an unintended classification change. |
| K2 | `CRITICAL_HOOKS` | Keep. Curated executable coverage subset, not equality with a live inventory. |
| K3 | Validation `CANONICAL_ORDER` | Keep. Independent ordering contract, also used with expected severity tables. |
| K4 | CSP directives | Keep. Expected emitted order and fallback semantics, not an incidental folder inventory. |
| K5 | Favicon shapes/accents | Keep. Append-only identity and fixed shape-major ordering contract, documented in catalog.ts. |
| K6 | Reader `MEMBERS` | Keep. Expected output for committed fixtures across independent readers. |
| K7 | Unpinned skills | Keep. Reviewed exceptions to effort pinning, not automatic approval of whatever the source omits. |
| K8 | Global blueprint set | Keep. Reviewed exclusions from named-workspace artifact-root enforcement. |
| K9 | Staged verify and fast bodies | Keep. They encode guard wiring, stage order and cheap-plus-selftest composition. Their low edit count alone would not justify retaining them. |

No Nits. No documented behavior changed.

## Verification and trailers

All probes used `akrogon run-check`. Setup ran under the install lock and own-modules passed before the dependency-using targeted run. With `AKROGON_BASE` set to the supplied base, the four changed tests plus blueprint-checkpoint-cadence passed **60 tests, 0 failures**. Full `akrogon verify` remains the landing step specified by the report.

- Targeted green: `/tmp/merge-green-rate-review-B.clDCaX/check-B-targeted-tests-1792015864116-820487.log`.
- Head accepts missing runner flag: `/tmp/merge-green-rate-B-guard-7026zr8g/check-B-head-cheap-runner-1792016096245-1185271.log`.
- Base rejects it: `/tmp/merge-green-rate-B-guard-7026zr8g/check-B-base-cheap-runner-1792016096498-1185660.log`.
- Real Bun execution difference: `/tmp/merge-green-rate-B-runner-b0bnl667/check-B-cheap-runner-runtime-1792016057233-1129315.log`.

The temporary test and runner fixtures were removed. An earlier preload probe did not affect the isolated test context and is not evidence for F1.

Commit `673ea4ab` has four Test-Change trailers, each citing this chart: verify-aliases (copied baseline/heavy lists and earlier B F1), run-with-checkout-guard (guard prefix), parallel-execution-mandate (discovered catalog), blueprint-resolution (named-folder copy/global exclusion). Their cited source authorizes the inventory deletions. The verify-aliases trailer's preservation claim is incomplete until this review's F1 is repaired. The other three preserve their properties as assessed above.

Worktree stayed clean and `git diff --check` passed. Only the requested review artifact was written in the chart. No commits, pushes or lifecycle phase calls.

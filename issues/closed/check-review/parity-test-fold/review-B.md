# Review B: parity-test-fold

Date: 2026-11-13. Phase: check.review, initial blind review.
Base: `cafcde718c1a720e4d0799a8ab7acd3e7d9ed8f7`.
Reviewed head: `7f3397faca4aaa8c03b08188285e4164d5050610`.
Verdict: **ready**. No Fixes, Nits, unresolved questions or operator actions.

## Scope and contracts

Read the brief, design, plan, implementation report, readiness grants, check-issue references, `docs/reference-index.md`, the writer skill entry point and its shared page-repair procedure. Reviewed both changed files and traced the surviving tests through the assembler, final-body transform, injector and judgment hash gate. No peer review was read or requested.

The diff removes only the old-copy comparison, its exclusive helpers/types/imports/constant, and changes the specified client-link survivor's expectation. All other tests, including `the check accepts the page the real assemble just wrote`, remain. No product code, test runner, package script, fixture or configuration changes are committed. There are no changed AREA.md files or lesson removals.

No documented behavior changed. The page-repair procedure still describes sentinel replacement, verbatim swap repairs and judgments bound to final-body bytes. The deleted test title, helpers and old commit have no remaining references in the relevant Markdown or TypeScript surfaces. A search of every TypeScript file under the satellite-network test directory found no `worktree`, `c13538d8c`, `parityInputs`, `writeParityContent` or `writeParityPage` reference.

## Criterion evidence

Logs below are under this leaf's `implementation/` directory. Each cited log was read with `akrogon log`; timing records corroborate the run exits. These are audited implementation runs, not new review runs.

| Criterion | Evidence and judgment |
|---|---|
| C1(a): wrong written body | `check impl-plant-a: 1`, `check-impl-plant-a-1794602344166-3377737.log`: the named clean-assembly test fails at the page-body equality, with `shutoff` changed to `valve`. `check impl-plant-a-green: 0`, `check-impl-plant-a-green-1794602348311-3378425.log`: the same test passes after removal. |
| C1(b): old swap URL restored | `check impl-plant-b: 1`, `check-impl-plant-b-1794602352708-3378876.log`: `a clean swap repair writes the retargeted body verbatim` fails because assembly exits 1. `check impl-plant-b-green: 0`, `check-impl-plant-b-green-1794602356874-3379861.log`: the same test passes after removal. The recorded plant replaces the new target with the old target after the swap transform. The independently seeded draft and exact repaired-body assertion protect this outcome. |
| C1(c): wrong client-link placement | `check impl-plant-c: 1`, `check-impl-plant-c-1794602360283-3380275.log`: `body-position client link replaces the sentinel and stays judged` fails because assembly exits 1 when the recorded plant retains the sentinel alongside the inserted anchor. `check impl-plant-c-green: 0`, `check-impl-plant-c-green-1794602363679-3380548.log`: the same test passes after removal. |
| C2: independent expected body | The specified survivor constructs its expected Markdown directly from literal prose and fixture anchor/URL, without `expectedFinalBody`, the production injector or the serializer. Both its draft hash and exact page-body assertion use that independent body. `check-plant-c-old-test-1794602223384-3333243.log` confirms the old shared-injector version stayed green under the same plant. |
| C3: deletion and surviving acceptance | Diff inspection confirms the requested deletion and exclusive-helper removal. `check impl-satellite-network: 0`, `check-impl-satellite-network-1794602979399-3659595.log`: 202 pass, 0 fail across 37 files, including the retained real-assemble acceptance test. The directory-wide TypeScript search confirms no old-commit read or git-worktree call remains. |

The planted failures are evidence for the outcomes explicitly named by the brief. They are not unexplained suite failures or known-red checks. The report identifies each plant, red test and output as required. Source inspection supports the reported hash-gate explanation for the swap and sentinel plants; their logs directly record the failing exit assertion.

## Verification and currency

- `check impl-satellite-content: 0`, `check-impl-satellite-content-1794603007906-3767641.log`: 914 pass, 0 fail across 43 files. All three named survivors pass in this whole suite.
- Leaf verify receipt `a9ff7179-927c-47b0-af96-b2c88c49a918`, recorded in `issues/verify-runs.jsonl`, binds the reviewed head and tree `df9baba20ce7118b5aba33dab3152cc136c02370`. Setup exits 0 and configured `cheap` exits 0. Its log is `check-cheap-1794603038632-3779955.log` and was read back.
- The planned plant commands retain their named-test scope, and the final satellite-network and satellite-content commands run their full planned suites. No proof-command correction, skipped planned test, disabled test or changed runner dependency appears in the diff. The independent expectation predates the implementation plant runs and final content suite. The body-binding deletion predates the final network suite. Nothing changed in those tests or their helpers afterward.
- The first network run is incomplete evidence and is excluded. Read both abandoned capture logs for run `7db3f8c3-a45b-48bd-935e-76f3b2cb6065` and its nonblank `cleared-7db3f8c3-a45b-48bd-935e-76f3b2cb6065.md`. The capture ends mid-suite without a runner verdict, and the clearance records process/temp discovery and absence before the complete rerun. With empty grants and no covered operations, no live-resource cleanup or authenticated resource read applies.
- Readiness has empty `inputs`, `produces`, `grants` and `retained`. Artifact logs and timing records show local checks, with no paid or live launches requiring a count. No missing environment input is reported.
- The worktree is clean. Existing current evidence satisfies every criterion and the configured check, so no check rerun is warranted.

## Test-Change trailers

Both changed paths match the installed akrogon `src/test-files.ts` rule through their `test` directory and `.test.ts` basename. The complete trailers in `cafcde718c1a720e4d0799a8ab7acd3e7d9ed8f7..HEAD` are:

1. `68df4b70d95c9434935cf4eadd22c1ede744fa96`:

   `Test-Change: .claude/skills/write-satellite-content/test/assemble-page.test.ts expected body is now hand-written so a wrong client-link placement or target turns the test red`

   Accepted against brief criterion 2 and the design's binding independent-expectation requirement. This strengthens the existing test and its deliberate-break proof.

2. `7f3397faca4aaa8c03b08188285e4164d5050610`:

   `Test-Change: .claude/workspaces/seo/satellite-network/test/body-binding.test.ts deletes the byte-identical parity test plus parityInputs/writeParityContent/writeParityPage helpers, per parity-test-fold criterion 3 after three plant proofs`

   Accepted against brief criterion 3 and Taken 6a. The named surviving tests and three red/green pairs supply the required replacement evidence. The design explicitly accepts loss of the old comparison's broader whole-output check.

## Findings

None. No reusable Nit requires a lesson entry.

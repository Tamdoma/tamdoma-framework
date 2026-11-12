# Review B — provider-ranking-contract

Date: 2026-11-11. Phase: initial `check.review`. Verdict: **ready**.

Base: `cd21483bd5e9c9affb12f3e38b39662bf426ef69`.
Reviewed head: `82dbcb9436fa56e4eab3dfe099c9ebfbb2467bce`.

## Findings

No Fixes, Nits or operator actions. Reviewed the whole nine-file diff against
the brief, design, plan and implementation report. No peer review was read.
No code or tests were changed during this review.

The shared check owns evidence membership, duplicate detection, finiteness and
ranking order. Each of the three callers invokes it and retains its error
envelope. The producer also imports its original comparator for construction.
The old evidence-rule blocks are removed. Sitemap drawable filtering, pool
size, slug checks and the separate null-criterion refusals remain in place.

Read the reference index, skills area, the three owning skill pages, provider
search/build instructions and ranked-page instructions. No documented behavior
needs changing. No AREA.md, lesson, runner configuration or recorded fixture
input changed in this diff.

## Verification

- **E1 — current criterion tests:** `check review-B-current: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/writer-checker-rule-source/provider-ranking-contract/implementation/check-review-B-current-1794406505563-2031766.log`.
  Replayed the report's nine-file `bun test` command on the reviewed head:
  **525 pass, 0 fail**. This includes the shared-rule matrix, three callers'
  verdicts, both directions of the shared-definition spy, reversed evidence,
  unrated-provider claim refusals and the complete prep/assembly/finalize/
  verification/render chain. The chain checks window `{start:8,length:5}`,
  the unrated fifth item without a number, and JSON-LD position 12.
- **E2 — existing suites:** `check review-B-regressions: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/writer-checker-rule-source/provider-ranking-contract/implementation/check-review-B-regressions-1794406609113-2086628.log`.
  Ran the plan/readiness commands unchanged: `bun run test:provider-discovery`
  (**146 pass**), `bun run test:satellite-anatomy` (**27 pass**),
  `bun run test:satellite-content` (**805 pass**), and
  `bun run test:render-satellite` (**272 pass**). All four had zero failures.
  The anatomy acceptance test exercises the existing undersized-pool and slug
  collision refusals. These suites are not part of `framework:verify:cheap`,
  so its green result alone would not prove this regression coverage.
- **E3 — saved-dossier producer verdict:** `check review-B-saved-dossier: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/writer-checker-rule-source/provider-ranking-contract/implementation/check-review-B-saved-dossier-1794406603815-2152770.log`.
  Built the shipped two-city observations, removed one Denver provider's
  `maps_read`, set its rating to null while retaining 356 reviews, removed its
  evidence and moved it to the tail. `validateProviders` accepted. E1's T6
  exercises the same transformation and confirms the sitemap still refuses
  with `null google_rating under google_rating criterion`.
- **E4 — configured checks and freshness:** read back the final implementation
  cheap log with `akrogon log`:
  `implementation/check-cheap-1794406398276-1894579.log`. Its recorded
  `check_end` in `issues/timings.jsonl` is exit 0, and the log identifies the
  reviewed head and base. The implementation report records the green verify
  receipt. The earlier duplicate-import lint error was repaired before this
  final run. E1 and E2 additionally prove all changed tests after their latest
  corrections, including the final import removal. `git diff --check` is
  clean and the worktree remains clean at the same head.

All three review runs used the configured frozen-lockfile setup under the
install lock before executing dependency-using proof commands. Their kept
logs were read back through `akrogon log`. No required check was skipped or
filtered. No proof-command replacement was needed.

## Test-Change trailers

Checked the trailers in `cd21483bd5e9c9affb12f3e38b39662bf426ef69..HEAD`
against akrogon's `src/test-files.ts` path rule and the cited sources.

`02d8801dc3` carries five path-only trailers. `851d32733d` supplies their
sources in the following five trailers. Judged together, they add planned
cases without deleting an old assertion or weakening an existing expectation:

| Test-Change path | Source supplied by 851d32733d | Judgment |
| --- | --- | --- |
| `.claude/skills/_shared/libraries/provider-ranking.test.ts` | Plan T1, new rule-matrix file, spec-first red on the absent module | Accepted. Hand-written expectations for the shared definition. |
| `.claude/skills/arch-differentiate-satellite-anatomy/test/provider-contract.test.ts` | Plan T2–T6, three-script verdict/mock cases for criteria 1, 3, 5, 6, red on the base loader bug | Accepted. Producer-built dossier crosses the real consumers. |
| `.claude/skills/arch-discover-providers/test/build-providers.test.ts` | Plan T7–T8, refusal rows and acceptance cases pinning the producer rule | Accepted. Existing table rows remain. |
| `.claude/skills/write-satellite-content/test/assemble-page.test.ts` | Plan T10, unrated-provider rating refusals for criterion 4, deliberate probes recorded in plan.md | Accepted. Existing claim-binding refusal is preserved. |
| `.claude/skills/write-satellite-content/test/verify-network.test.ts` | Plan T9, producer/prep/assembly/verification/render chain for criteria 1 and 2 | Accepted. Real scripts and renderer run with a hand-written body. |

The remaining three trailers cite these corrections:

- **T1 — d006bf4fd7**, `provider-contract.test.ts`: the sitemap error carries
  its reason in `details.reason`, and persistent `mock.module` stubs required
  the plan's `spyOn` alternative. Accepted: both clean and forced-refusal
  directions remain asserted, including the separate saved-dossier refusal.
- **T2 — 6e80eddbdf**, `verify-network.test.ts`: capture cwd before
  `activateRunRoot` changes it, preventing cleanup from leaving a deleted cwd.
  Accepted: fixture cleanup correction, with no changed product expectation.
- **T3 — 82dbcb9436**, `verify-network.test.ts`: remove the duplicate
  `writeDirectionForSite` import introduced by the upstream rebase.
  Accepted: the surviving import supplies the same helper, and current runs
  prove the chain still executes.

## Grants and counts

`readiness.yaml` has no grants or retained resources. Implementation records
zero paid calls, and the leaf's kept check files and timing entries describe
local tests/setup only. Review launched no covered live or paid operation.
No abandoned capture pair remains. There are no reusable Nits to record.

## Merge attempt — 2026-11-11

Attempt: `74641598-c3a4-4ed7-821e-85c0dd0b2656`.
Rebase target: `cd21483bd5e9c9affb12f3e38b39662bf426ef69`.
Tested head/top: `82dbcb9436fa56e4eab3dfe099c9ebfbb2467bce`.
The applied top is the reviewed head. No fetch, rebase, edit or commit was
performed in this merge pass.

The automatic land run's merge verification
`akrogon verify --attempt 74641598-c3a4-4ed7-821e-85c0dd0b2656`
failed in run `63f03dfb-8263-4744-909c-e8de1afac01e`.
The recorded configured command was **`bun run framework:verify`**.
Read back its kept output through `akrogon log`:
`implementation/check-verify-1794407041486-2254028.log`.
The core stage completed with exit 1 after 320.4 seconds.

### F1 — new shared-rule test is absent from configured merge coverage

Real source: the repository's configured `framework:verify` runs
`hooks:selftest`, including `.claude/hooks/tests/verify-aliases.test.ts`.
That test compares new tracked tests against the scripts reachable from
`framework:verify`. This leaf adds
`.claude/skills/_shared/libraries/provider-ranking.test.ts`, but no reachable
package script includes it. `package.json:132` includes the neighboring
`ranked-window.test.ts` in `test:satellite-content`, but not this new file.

The actual failing test was:
`verify-aliases > framework:verify closure preserves fast steps, base verify files and base verify names`.
Its output at the assertion on line 417 was:

```text
"unwired": [
  ".claude/skills/_shared/libraries/provider-ranking.test.ts"
]
```

`hooks:selftest` finished with 5020 pass and 1 fail. This is a leaf-caused
failure, not a known-red candidate. The consequence today is a blocked merge
and no automatic execution of the new shared-rule matrix on future merges.
It violates the configured verification-coverage check and the design's
requirement that merge verification run the owning tests. The prior manual
greens prove the cases themselves but do not supply the missing wiring.

### Handed to A

F1 changes the proof command/configuration, which the merge skill reserves
for A. Include the new shared-rule test in an existing appropriate suite,
retain all current cases and assertions, and record the command correction
and equivalence evidence under the plan.synthesis proof-command rule.
No product behavior or test expectation needs changing.

Narrow reproduction, with the base explicitly retained:

```sh
akrogon run-check --name provider-ranking-wiring -- env AKROGON_BASE=cd21483bd5e9c9affb12f3e38b39662bf426ef69 bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts
```

The configured `hooks:selftest` invocation that exposed it was:

```sh
bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate --parallel=8 --timings=.claude/hooks/selftest-timings.json --path-ignore-patterns=.claude/hooks/tests/backlink-audit-spine.test.ts ./.claude/hooks/tests
```

The log's remote-image `[FAIL] no network attempts during build` line is
the deliberate proxy-control negative. `proxy-control.js` requires that
child exit 1, then the ordinary image assertions pass. It is not a second
merge failure. The variant-parity failure lines likewise belong to its
expected-negative fixtures and its self-test completes successfully.

No unchanged-head retry or known-red run was launched because F1 has a
direct cause in this leaf. No push or merged gate was attempted. Routing
this attempt to `check.fix` for the missing suite wiring.

## Re-check after check.fix — 2026-11-11

Verdict: **ready**. F1 is resolved. No new Fixes, Nits or operator actions.

Prior reviewed/rejected head: `82dbcb9436fa56e4eab3dfe099c9ebfbb2467bce`.
Handed-off and reviewed repair head:
`722080894273e6fb1018b9ff2f130ead830fba68`.
Both bases are `cd21483bd5e9c9affb12f3e38b39662bf426ef69`.

Reviewed only the repair. The report records a no-op fetch/rebase. I computed
the required range-diff myself: all nine previously reviewed commits are
unchanged, and the only added commit is `7220808942`.

The entire repair is one package.json line: append
`./.claude/skills/_shared/libraries/provider-ranking.test.ts` to the existing
`test:satellite-content` invocation. It preserves `--isolate`, the previous
directory and ranked-window arguments, and every existing test. The file now
runs through the same suite as the neighboring shared library. No product,
assertion, fixture, helper or lockfile changed. There are no new Test-Change
trailers, and none is required for this package.json-only commit under
`src/test-files.ts`. No documented behavior changed; the testing guide was
read, and no AREA.md or index changed.

### Repair evidence

- **E5 — refresh audit:**
  `check review-B-repair-range: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/writer-checker-rule-source/provider-ranking-contract/implementation/check-review-B-repair-range-1794407301205-3182507.log`.
  Command: `git range-diff cd21483bd5e9c9affb12f3e38b39662bf426ef69..82dbcb9436fa56e4eab3dfe099c9ebfbb2467bce cd21483bd5e9c9affb12f3e38b39662bf426ef69..722080894273e6fb1018b9ff2f130ead830fba68`.
- **E6 — original failure reproduced and repaired:** read both A logs through
  `akrogon log`: `implementation/check-provider-ranking-wiring-1794407190976-3044373.log`
  (28 pass, 1 fail, names the unwired shared test) and
  `implementation/check-provider-ranking-wiring-1794407197491-3050978.log`
  (29 pass, zero failures). Both run the same recorded command and arguments:
  `env AKROGON_BASE=cd21483bd5e9c9affb12f3e38b39662bf426ef69 bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts`.
  The report records the rejected configured command, its failing output,
  rejected base/head, rerun command, repaired head, unchanged base and green
  result. This meets the red-merge handoff evidence requirement.
- **E7 — updated suite replay on the reviewed repair head:**
  `check review-B-repaired-suite: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/writer-checker-rule-source/provider-ranking-contract/implementation/check-review-B-repaired-suite-1794407319946-3182509.log`.
  Ran `bun run test:satellite-content` after configured frozen-lockfile setup
  under the install lock. Read its kept log back through `akrogon log`:
  **822 pass, 0 fail across 40 files**, including the 17 newly wired shared
  rule cases. This retains all 805 prior cases and the actual rendering chain.
- **E8 — configured cheap checks:** read
  `implementation/check-cheap-1794407252649-3103040.log` through
  `akrogon log`; it identifies the repaired head and unchanged base.
  `issues/timings.jsonl` records its exit 0. The report records the green
  `akrogon verify` receipt. `git diff --check` and worktree status are clean.

Accepted the report's proof-command correction: planned criterion commands
are unchanged, suite coverage gains the missing file, and no case is dropped,
filtered or disabled. E6 proves removing the wiring makes the coverage check
red, and E7 proves the full prior suite plus the new cases actually execute.
The repair introduces no product change requiring another product proof.
Full merge verification remains the next merge attempt's responsibility.

No covered live or paid operations ran. No abandoned capture pair or reusable
Nit remains. Requesting return to merge.

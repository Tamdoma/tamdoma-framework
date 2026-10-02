# Outcome inventory: independent slot B round

This round decides what each check protects and what evidence permits changing it. It does not choose changed-path selection, runner parallelism or post-merge scheduling. Research preceded repo sampling. No peer files or fork Findings were read.

## Grounding and practitioner synthesis

At inspected HEAD `ab700d4cc`, `package.json:95` has **72 outer `&&` segments**, not 72 atomic checks. Segment 2 runs three commands, and other segments expand into suites. `git ls-tree -r --name-only HEAD` finds **297 tracked `*.test.ts` files**, not the intake's 283. Non-`.test.ts` fixture runners also provide coverage. The inventory must use a recorded revision and include every executable child and test file, including tests not reached by the umbrella command.

`issues/config.yaml:13-14` now restores `merge_checks.verify: bun run framework:verify`. The earlier “no merge gate” observation is historical. None of the proposed dispositions waives its failures today. Config changes remain an operator step on main. Whole-repo Biome stays blocking under the supplied root-linter lock. No elapsed trigger, size gate or repair cap is proposed.

The practitioners agree that tests should preserve useful behavior and expose failures clearly. Their differences matter: Google emphasizes resistance to harmless refactoring, while Jane Street finds reviewed output diffs valuable. These fit together when the output is a stable product contract. Fowler's lowest sufficient level still preserves wiring tests that smaller checks cannot prove. Meta and Shopify improve execution selection with dependency and outcome evidence. Their selection work does not show that an expensive test lacks value, and Shopify's separate time-budget proposal conflicts with this chart's locks.

| Tier, source and publication | Date read | Finding | Effect on this round |
|---|---|---|---|
| operator · supplied akrogon `realistic-fix-bar/forks/test-bar.md:39-43` and `fix-bar.md:32-36` | 2026-10-02 | Smallest sufficient criterion proof, realistic bug evidence, no mocked unit under test. Failed checks and named scenarios still block. | Outcome evidence controls disposition. An audit label cannot excuse red. |
| practitioner · Erik Kuefler, Google, [Software Engineering at Google, Unit Testing](https://abseil.io/resources/swe-book/html/ch12.html), 2020 | 2026-10-02 | At Google's scale, tests tied to behavior survive internal refactoring. Test helpers should not hide the information needed to understand the assertion. | Review assertions and real consumers, not filenames. Keep expectations independent rather than copying the implementation. |
| practitioner · Ham Vocke, Thoughtworks, [The Practical Test Pyramid](https://martinfowler.com/articles/practical-test-pyramid.html), 2018-02-26 | 2026-10-02 | Prefer narrower sufficient tests, remove duplicate coverage, retain higher-level proof of integration that units cannot establish. Contract tests address whether doubles match providers. | “Merge” must preserve distinct failure detection and wiring. A passing fake is insufficient evidence of an outside interface. |
| practitioner · Yaron Minsky, Jane Street, [Testing with expectations](https://blog.janestreet.com/testing-with-expectations/), 2015-12-02 | 2026-10-02 | Jane Street uses recorded scenario output and reviewable diffs for CLI and OCaml tests. | No blanket snapshot ban. Distinguish stable artifact guarantees from arbitrary captured formatting. |
| practitioner · Mateusz Machalica, Alex Samylkin, Meredith Porth and Satish Chandra, Meta DevInfra, [Predictive test selection](https://engineering.fb.com/2018/11/21/developer-tools/predictive-test-selection/), 2018-11-21 | 2026-10-02 | Selection is learned and evaluated against historical changes and failures, including transitive dependents. | Do not infer deletion or advisory status from run cost or a directory name. This repository has not demonstrated comparable selection evidence. |
| practitioner · Christian Bruckmayer, Shopify Test Infrastructure, [Keeping Developers Happy with a Fast CI](https://shopify.engineering/faster-shopify-ci), 2021-02-24 | 2026-10-02 | With over 170,000 tests, Shopify traced fixture use as well as code dependencies. Disabling troublesome tests was a last resort involving their authors. | Fixture/schema inputs belong in inventory ownership. Failure or slowness alone does not authorize removing a safeguard. |
| practitioner · Shopify Test Infrastructure, [Test Budget](https://shopify.engineering/test-budget-time-constrained-ci-feedback), 2022-03-07 | 2026-10-02 | Time-limited prioritization explicitly accepts additional missed-failure risk. | That mechanism is excluded here by the no-clock lock, not adopted as a “fast gate” rule. |
| better-than-training · inspected live sources and commands listed below | 2026-10-02 | Suites mix runtime guarantees, copied expectations, instruction regexes and test-local algorithms. | A whole-file label would remove useful assertions together with weak ones. |

### 1 · Should each disposition require a named guarantee and evidence that the check detects its failure?

The same suite can protect deployment safety and also demand a particular JSON indentation. For example, `dev-cf-workers-deploy/test/deploy-core.test.ts:912-935` tests both formatted JSON bytes and preservation of existing YAML on invalid replacement. They need separate decisions.

Research: operator · supplied test-bar/fix-bar locks, read 2026-10-02 · criteria and reachable consequences justify tests; existing failures still block · recommends the following rule. Practitioner · Kuefler/Google and Vocke/Thoughtworks, sources above, read 2026-10-02 · behavior and distinct integration proof matter more than test count · requires assertion-level evidence.

- **1a (recommended): classify by guaranteed behavior and distinct failure detection.** For each assertion or coherent scenario, name the requirement, realistic input source, real unit/consumer exercised, independent expected result, failure it catches, and owning suite. Use code traces or representative real output. A bug replacement also carries the existing bar's before/after proof. Roll those decisions up to the test file and command, retaining mixed files until their protected assertions are preserved.
- **1b: retain the current suite membership while repairing its coupling.** Treat all existing checks as provisional contracts, improve fixtures and runners first, and postpone advisory/deletion decisions to owners. This lowers immediate removal risk but keeps checks whose useful outcome nobody can explain.

Under **1a**, the four dispositions mean:

| Disposition | Required reason and evidence |
|---|---|
| **Keep** | A required outcome, reachable security/data/unsafe-mutation consequence, or binding mechanical contract has distinct proof here. Keep it even when it is slow or currently broken. Repair an inadequate proof at the cheapest sufficient level. “Keep” does not mean run on every unrelated change. |
| **Merge** | Another named test/suite will catch the same failure, or a replacement tests the real behavior currently simulated. Identify the surviving owner and distinct scenarios it retains. Remove the redundant assertion only after replacement proof exists. Sharing a fixture or function name does not establish redundancy. |
| **Advisory** | Useful information for a human decision, with no required binary guarantee: qualitative prose/design preferences, heuristic architectural warnings, diagnostics. State who uses the finding. A required safety check never becomes advisory because it is flaky or slow. |
| **Delete** | No required outcome and no useful human decision remains, or it is proven redundant after a merge. State the harmless change it falsely rejects or the surviving equivalent proof. “Old,” “large,” “red” and “snapshot” are not reasons. |

Each inventory row needs its source location, outcome/requirement, realistic source, invoked implementation and consumer, disposition/reason, retained proof or replacement owner, and input/dependency paths. Missing evidence remains an explicit unresolved row with its current gate unchanged. A file with mixed assertions is split in the inventory, not deleted wholesale. No mandated coverage percentage, test count, per-file quota or minimum number of edge cases.

Pitfalls: deriving fixture **inputs** such as a phase's current index from the blueprint can remove accidental coupling. Deriving the expected approval order or expected safety decision from that same implementation can make the test incapable of detecting a bug. A passing result alone does not establish the test's value.

### 2 · Should exact output and instruction scans block only where the exact representation is itself required?

`record-expectations.ts:6-13,195-205` protects shipped renderer closure and version reproducibility. In contrast, `satellite-ledger-instructions.test.ts:10-12,22-36` searches for imperative words and exempts lines matching several phrases. Neither “all snapshots are bad” nor “all documented sentences are contracts” fits these examples.

Research: practitioner · Minsky/Jane Street and Kuefler/Google, sources above, read 2026-10-02 · useful recorded behavior differs from incidental internal structure · permits reviewed contract snapshots while rejecting prose spelling as a behavior oracle. Better-than-training · the two inspected files above · their consumers and failure meanings differ · requires explicit representation ownership.

- **2a (recommended): preserve real representation contracts, replace or demote incidental text matching.** Keep schema keys, protocol literals, command flags, parser-consumed paths, version pins and artifact hashes where their exact value matters. Prefer parsed semantic fields for JSON/YAML and DOM/runtime effects for browser behavior. Human instructions receive semantic review or real output/consumer evidence. A heuristic prose scan may be advisory, but it does not prove that an agent follows the instruction.
- **2b: retain exact-output and instruction scans as blocking change notices until each owner supplies a replacement.** Every update requires explaining whether the required behavior changed. This is conservative during migration, but continues blocking equivalent representations and harmless rewording.

For **2a**, recording a new snapshot is not its own justification. Name the approved changed requirement, inspect the diff, and keep independently reviewed expectations. An existing binding byte-stability promise remains binding. Syntax checks for configuration read by a machine remain valid even when the configuration is embedded in Markdown. Do not add a replacement model evaluation where no required property needs one.

Pitfalls: replacing all source scans with one browser smoke test can lose an unrelated policy boundary. Conversely, reproducing the production algorithm inside a fixture runner proves the reproduction, not the actual producer. Assertion style and merely hypothetical future coupling stay Nits under the supplied test bar.

### 3 · Should replacements land with their proof before a current gate is removed or weakened?

The verify merge check is restored. There are also 38 tracked tests under `dev-build-emdash`, while its explicit `test:emdash-launch` command at `package.json:126` is not in the 72-segment chain. “Listed test file” and “executed blocking coverage” are separate inventory facts.

Research: operator · failed-check/named-criterion lock and config-on-main boundary, read 2026-10-02 · no automatic waiver or leaf edit of config · requires a safe transition. Practitioner · Meta DevInfra and Shopify Test Infrastructure, sources above, read 2026-10-02 · selection depends on tested dependency/outcome evidence · requires identifying lost consumers rather than assuming suite names establish coverage.

- **3a (recommended): migrate outcome groups with surviving proof and an explicit gate change.** Each group records its old-to-new assertion and command mapping. Keep undecided gates in place. Add the replacement, prove the changed property, then remove the redundant check. An operator applies any config change on main after reviewing the concrete command mapping. Current named leaf criteria still require their stated proof unless separately amended by their owner.
- **3b: complete and review the entire revision-pinned inventory before changing any check.** This maximizes a single coherent review but delays independently useful replacements while the remaining inventory is investigated.

Pitfalls: a dependency/import error or stale fixture is not evidence that the outcome is optional. Fix the cause. Missing test discovery is a coverage gap to investigate, not automatic authorization to add every unexecuted test to the universal gate. This choice does not settle changed-path selection or main-run scheduling.

Reply `1a 2a 3a`, or give numbered free-text answers.

## Sample application: 23 of the 72 outer steps

These are source-inspected candidate dispositions, not a completed audit or claims of passing runs. Paths beginning `skills/`, `hooks/`, `workflow/` and `workspaces/` below are under `.claude/`. Mixed rows deliberately retain their protected part. Keep/merge/advisory/delete remain subject to the operator's answers and existing binding requirements.

| Step/segment | Candidate disposition | Inspected evidence and protected outcome |
|---|---|---|
| 1 `hooks:verify:core` | Keep; deduplicate repeated execution | `package.json:106` includes typechecks and hook suites; `hooks/tests/enforcement-parity.test.ts:4-7,24-37` exercises real spawned enforcement. Preserve rejection/state-transition proof. Audit overlap with separately invoked parity/selftest; remove repeated execution only, not unique coverage. |
| 2 typechecks + lint | Keep | `package.json:95,102` has actual compiler entry points; supplied root-linter `design.md:9` locks whole-repo Biome. Stale fakes are compilation failures to fix. Lint remains the explicit policy exception to a product-outcome-only filter. |
| 3 `contracts:verify` | Keep protected contracts; review mixed metadata | `workflow/scripts/contracts-verify.ts:17-31,84-90` parses phase coverage and generates skill dependencies. Preserve machine-readable references and working enforcement owners. Do not presume every prose/table check has the same value. |
| 4 `skills:scan` | Keep mechanical checks; advisory/delete incidental parts | `hooks/scripts/scan-skill-shape.ts:26-38,413-419,585-608` mixes catalog/input shape, line-count refusal and an exact cross-skill sentence. Preserve valid routes/inputs; remove procedural size gating under the supplied lock. Exact human phrasing becomes advisory only if somebody uses it, otherwise delete. |
| 5 `sections:scan` | Merge toward producer/consumer proof | `hooks/scripts/scan-section-shape-alignment.ts:159-185` compares detected writer shape with component declarations. Preserve “structured content is consumed correctly.” Source-pattern guesses alone are weaker than the real writer/parser/component path; consolidate after that proof exists. |
| 6 `validators:rule-consistency` | Keep machine policy agreement | `skills/_shared/libraries/humanizer-validator/scripts/verify-rule-consistency.ts:66-86` compares rule severity, bound pass and configured thresholds across adapters/frontmatter. These are structured policy fields, not general prose spelling. Trace their readers before removing any comparison. |
| 17 `validators:verify-secret-env-index` | Keep credential discovery; merge duplicated inventory | `skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts:105-128` extracts names from real consumers and compares `.env.example`; `:37-43` also pins coverage names. Preserve discoverable required credentials. Identify an actual setup consumer before calling example equality blocking or advisory. Do not treat an index mismatch as proof of a secret leak. |
| 29 `test:section-content-purity` | Keep | `skills/dev-build-astro/scripts/verify-section-content-purity-fixtures.js:30-64,79-85` invokes the real verifier over materialized page/composition data. Preserve refusal of disallowed content on actual page paths. Revisit only noncontract output wording. |
| 32 `test:analytics-id-gate` | Keep runtime validation; review prose citation separately | `skills/dev-build-astro/scripts/verify-analytics-id.js:89-96,178-193` rejects placeholders/wrong-provider IDs through the real verifier. `:168-174` additionally searches a Markdown citation. The former protects tracking configuration; the latter needs its own writer/consumer justification. |
| 35 `test:consent-jurisdiction` | Merge/replace the test-local mirror | `skills/arch-create-analytics-config/test/run-fixtures.ts:110-142,180-185` computes the actual result with `step2` defined in the test runner; `:193` pins doc markers. Preserve refusal/default-consent outcomes, but require proof through the real producer and consumer. Do not delete consent protection while retiring its simulation. |
| 37 `test:sitemap-finalizer` | Keep | `skills/dev-build-astro/scripts/prune-sitemap-noindex.js:32-55` checks removal of noindex routes and preservation of indexable routes/chunk references. Route literals are fixture inputs to a real output contract. |
| 47 `test:audit-design-impeccable` | Split: advisory preferences, keep real artifact safeguards | `skills/test-audit-design-impeccable/test/run-fixtures.ts:120-140,168-173` implements aesthetic detectors inside its runner; `:281-298,387-389` also invokes real run-directory scripts/concurrent allocation. Keep collision/isolation guarantees. Review style heuristics against explicit requirements rather than discarding the entire command. |
| 50 `test:satellite-network-blueprint` | Merge exact copies into semantic/runtime checks | `workflow/scripts/test-satellite-network-blueprint.ts:8-18,54-69` combines real gate/schema helpers with a full expected phase array. Keep approval-before-purchase/deploy and valid route checks. Replace redundant full copies only after independent ordering assertions cover those boundaries. |
| 54 `test:cf-workers-deploy` | Keep safety scenarios; split incidental formatting | `skills/dev-cf-workers-deploy/test/deploy-core.test.ts:924-955` tests invalid-write preservation and preview configuration without live routes. `:912-921` separately pins JSON indentation. Preserve the real safety mutations. Delete indentation-only assertions if no byte-format consumer/requirement exists. |
| 55 `test:token-contrast` | Keep | `skills/design-create-design-system/scripts/verify-token-contrast.ts:11,239-263` invokes the real contrast parser and verifies refusal of a failing foreground/surface pair. This protects readability; it is not an arbitrary palette snapshot. |
| 62 `test:satellite-vocabulary-enums` | Merge ownership duplication while keeping interoperability | `workspaces/seo/satellite-network/scripts/verify-satellite-vocabulary-enums.ts:92-100,127-155,194-205` mixes runtime owners, source-extracted type unions and pinned lists. Preserve producer values accepted by actual consumers/schemas. Retire hand-kept pins only with equivalent proof; deriving both sides from one array proves nothing about a stale consumer. |
| 63 `test:satellite-ledger-write-paths` | Advisory heuristic; retain authority outcome elsewhere | `workspaces/seo/satellite-network/test/satellite-ledger-write-paths.test.ts:9-14,30-42` matches ledger text and write-function names on the same source line. It cannot establish atomicity or find arbitrary aliases. The single-writer requirement remains; a genuinely enforced boundary must have its own proof. |
| 64 `test:satellite-ledger-instructions` | Advisory semantic-review aid | `workspaces/seo/satellite-network/test/satellite-ledger-instructions.test.ts:10-12,22-36` is a word/path scan with exemptions. Retain the instruction's mutation policy, but do not claim the regex proves agent behavior or that equivalent wording is a product failure. |
| 65 `test:satellite-ledger-concurrency` | Keep | `workspaces/seo/satellite-network/test/satellite-ledger-concurrency.test.ts:37-41,57-87,91-111` runs real process/CLI writers and verifies that both updates survive. Reachable data loss justifies this even without an observed production incident. |
| 66 `test:render-satellite` | Keep behavior; split incidental assertions | `skills/dev-render-satellite/test/site-nav-e2e.test.ts:28-79` checks a real plan/render/capture/gate pipeline. `variant-geometry.test.ts:257-260` checks mobile overflow, while `:98-102` pins CSS source spelling. Preserve browser behavior and distinct pipeline wiring. |
| 67 `test:renderer-colour` | Keep | `skills/dev-render-satellite/scripts/check-colour-allowlist.ts:4-9,23-34` inspects emitted CSS/HTML against generated tokens and real rendering. The closed grammar supports the contrast guarantee; it is more than a raw source grep. |
| 68 `test:renderer-expectations` | Keep contractual snapshots | `skills/dev-render-satellite/test/record-expectations.ts:6-13,195-205` verifies closure, old version pins and recorded output hashes. A frozen renderer must reproduce its artifacts. This is the sample's clearest reason not to ban snapshots. |
| 71 `test:satellite-update-discard` | Keep | `skills/admin-satellite-discard/test/discard-update.test.ts:18-29,37-85` restores snapshot bytes, preserves maintenance and reconciles only the target site's ledger state. The current suite provides real discard proof despite the intake's historical fixture-index failure. |

The shutdown proof, although outside this 23-row sample, also warrants retention: `skills/admin-satellite-network-decommission/test/shutdown-proof.ts:12-14,198-244` calls real teardown/link resolution and checks intended link removal while retaining unrelated content. “Teardown” and “snapshot” do not imply redundant tests.

## Applying the rule to tracked test files

Count files for inventory completeness, not test quality. Here are assertion-level rollups from inspected tracked files:

| File under `.claude/` | Candidate rollup |
|---|---|
| `hooks/tests/enforcement-parity.test.ts:4-7,24-37` | Keep real enforcement fixture behavior. Deduplicate invocation only if the same cases remain discovered with equivalent isolation. |
| `skills/dev-cf-workers-deploy/test/deploy-core.test.ts:912-935` | Mixed: keep mutation refusal/preservation; delete an indentation assertion only after confirming no exact-byte contract. Keep the file. |
| `workspaces/seo/satellite-network/test/satellite-ledger-concurrency.test.ts:57-111` | Keep real contention and preservation scenarios. |
| `workspaces/seo/satellite-network/test/satellite-ledger-instructions.test.ts:22-36` | Advisory word-scan file; preserve the semantic mutation policy independently. |
| `workspaces/seo/satellite-network/test/satellite-ledger-write-paths.test.ts:30-42` | Advisory heuristic, subject to retaining/establishing the actual authority proof. |
| `skills/dev-render-satellite/test/variant-geometry.test.ts:98-102,257-260` | Mixed: browser overflow stays. Replace CSS-spelling proof with boundary behavior when its independent coverage is shown. |
| `skills/dev-render-satellite/test/site-nav-e2e.test.ts:28-79` | Keep distinct real pipeline/gate coverage; do not duplicate every renderer unit assertion here. |
| `skills/dev-render-satellite/test/render-frozen-tight-list.test.ts:128,163-175` | Keep pinned renderer compatibility and balanced list output. Literal fixture content is an input/output example, not automatically prose policing. |
| `skills/admin-satellite-discard/test/discard-update.test.ts:18-85` | Keep restoration, target-only reconciliation and unrelated-state preservation. |

A test file absent from the invoked graph is recorded as **not executed**, separately from its disposition. Inventory also accounts for fixture runners such as consent-jurisdiction and renderer expectations that lack `.test.ts` filenames. No classification here claims all 297 files were inspected.

## Challenge check

The strongest challenge is that a static check can cheaply prevent a real defect even without executing the full product. I accept that for parsed contracts, typechecking, approved lint and proven boundary enforcement. The recommendation rejects incidental coupling, not static analysis itself. A source-policy check tied to a real unsafe path may merit keeping after its failure cases are inspected.

Jane Street challenges a blanket anti-snapshot policy, so the recommendation explicitly retains reproducible renderer artifacts. Google challenges blanket derivation from the implementation, so expected safety decisions stay independent. Meta/Shopify selection results cannot justify deleting this project's tests without its own dependency and failure evidence. The supplied test bar also forbids turning hypothetical assertion improvements into mandatory new coverage.

The consent mirror, mixed design-audit runner and ledger authority scans need owner/consumer inspection during the complete audit. Their provisional dispositions cannot silently retire a binding guarantee. A skeptical implementer can challenge a deletion by naming the lost realistic failure; that missing proof holds the disposition, not the unrelated inventory work. No peer agreement or operator answer is asserted.

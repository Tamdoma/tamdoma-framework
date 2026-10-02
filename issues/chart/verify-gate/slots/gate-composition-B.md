# Gate composition: slot B

This round decides which proof runs throughout a leaf and which waits for the rebased merge candidate. It also decides where membership lives. My recommendation is shared policy and enforcement checks plus targeted changed tests during implementation, selected larger suites at merge, and deliberately nonblocking human review signals in advisory. Selection rules, failure reporting, main-run operation and leaf-criterion wording remain with their open forks.

## Grounding and practitioner view

Research preceded repository inspection. Bors maintainers describe testing the exact integration before publishing it. Shopify's merge-queue team, Uber's SubmitQueue leads Zhongpeng Lin and Matthew Williams, and GitHub engineers Will Smythe and Lawrence Gripper report the same integration principle at larger scale. Google offers a different trade-off: Rachel Tannenbaum's CI chapter, including Adam Bender's TAP account, allows broader verification after submission, backed by active failure ownership and rollback. That is not equivalent to guaranteeing a green integrated result before landing. Here, akrogon already rebases and repeats checks after competing pushes, so the useful lesson is what proof to attach to that candidate, rather than adding a queue service. This is my inference from the sources below.

Research: practitioner · [Bors maintainers, Strict Mode for CI/CD](https://bors.tech/), read 2026-10-02 · Staging tests precede publication of the integrated result · Keep verification attached to the candidate that actually lands. Graydon Hoare's linked [original essay](https://graydon2.dreamwidth.org/1597.html) returned 403, so I do not claim to have read it or quote it.

Research: practitioner · [Shopify merge-queue team, Successfully Merging the Work of 1000+ Developers](https://shopify.engineering/successfully-merging-work-1000-developers), published 2019-11-14, read 2026-10-02 · Individually passing changes could fail together, so predictive branches were tested before merging · Require integrated-candidate proof. Its emergency bypass and flake-handling policies do not override this operator's blocking lock.

Research: practitioner · [Zhongpeng Lin and Matthew Williams, Uber Developer Platform, Bypassing Large Diffs in SubmitQueue](https://www.uber.com/ug/en/blog/bypassing-large-diffs-in-submitqueue/), published 2023-08-31, read 2026-10-02 · Affected packages are verified before landing, and reordered integration requires verified target versions · A prior green leaf is insufficient after integration changes. The dependency analysis and speculative infrastructure described there are not established capabilities of this repo.

Research: practitioner · [Will Smythe and Lawrence Gripper, How GitHub uses merge queue](https://github.blog/engineering/engineering-principles/how-github-uses-merge-queue-to-ship-hundreds-of-changes-every-day/), published 2024-03-06, read 2026-10-02 · GitHub validates candidate groups before advancing main and migrated its merge process in stages · Preserve protection while changing gate composition.

Research: practitioner · [Rachel Tannenbaum and Adam Bender, SWE at Google chapter 23](https://abseil.io/resources/swe-book/html/ch23.html), 2020, read 2026-10-02 · Fast presubmits and broader postsubmits trade waiting for possible breakage, with Build Cop ownership and rollback · Distinguish delayed detection from prevention. Google's permission to disable unreliable presubmits is not available under the taken inventory and blocking locks.

Research: better-than-training · [GitHub merge-queue documentation](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/configuring-pull-request-merges/managing-a-merge-queue), read 2026-10-02 · Required checks apply to the latest base plus queued predecessors, and Actions needs a separate `merge_group` trigger · Testing a PR head alone would not reproduce this guarantee. This round does not propose GitHub queue adoption.

Repository facts inspected on 2026-10-02:

- HEAD is `ab700d4cc16dba4c5dd5c3ef9bbd63aa0e6136af`. `issues/config.yaml:7-14` currently has parity, contracts, their repeated `test` and `test_changed` combinations, whole-folder hooks selftest, and the restored full verify merge check. The intake's absent-merge-gate claim is historical.
- `package.json:94-106` wraps full verification with the root-state guard, then expands a 72-segment chain with nested commands. The type/lint segment is already parallel. No current timings were measured here, and I ran neither full verification nor long suites.
- Akrogon `init-akrogon/SKILL.md:20`, `check-issue/SKILL.md:79`, and `merge-issue/SKILL.md:35` distinguish blocking checks throughout the lifecycle from merge-only checks. `implement-issue/SKILL.md:51,59` also requires changed-test proof during implementation. Its `brief-template.md:37-39` passes the resolved `test_changed` command to workers. Removing that key is not merely deleting a duplicate label.
- `merge-issue/SKILL.md:35,45,47` fetches, rebases, refreshes `AKROGON_BASE`, verifies, and pushes fast-forward. A competing push causes another integration and verification pass. This supplies serialization for participants following akrogon, not proof that every external write to main follows it.
- The taken outcome-inventory `1a|2a|3a` controls disposition, exact-output contracts and replacement-before-removal. Undecided rows keep running. Its step 4 line-budget interpretation is explicitly held, so this round does not resolve it.
- The supplied failed-check and named-criterion lock is binding. The current corroborating text is akrogon `check-issue/SKILL.md:53` and `implement-issue/SKILL.md:36,38`. The supplied `fix-bar.md:32` currently discusses realistic sources and reachable defects rather than that blocking rule.

### 1 · What should every leaf prove before leaving implementation or repair?

The current config runs the same parity and contract commands through several names, while lint and skills typechecking wait in the full merge chain. Moving every suite into checks would make each repair pay for unrelated integration work. Moving all proof to merge would delay shared enforcement and compilation failures.

Research: operator · `outcome-inventory.md:49-51`, root-linter `design.md:9`, read 2026-10-02 · Policy checks remain blocking, inventory migration preserves surviving proof, and Biome cannot become changed-files-only · Keep shared policy proof in the baseline and separate qualitative signals only after the approved audit.

Research: practitioner · [Google CI chapter 23](https://abseil.io/resources/swe-book/html/ch23.html), read 2026-10-02 · Early reliable feedback reduces later disruption, while broad integrations need different composition · Ask which shared guarantees merit repeated early proof, not which tests fit a cutoff.

- **1a (recommended)** Put a shared baseline plus the actual targeted changed-test command in `checks`. The baseline covers hook enforcement, machine contracts, configured typechecks, whole-repo Biome, and credential resolution/index guarantees. Retain `test_changed` as the worker interface. Remove repeated parity/contract registrations only after checking their consumers. This catches shared breakage before review while leaving larger integrated suites for merge.
- **1b** Keep the current early check families, deduplicate only proven redundant invocations, and put newly added shared policy proof in `merge_checks`. Lint and typechecking still block every merge, but implementation and review may complete before discovering those failures.

Proposed baseline owners under 1a:

| Guarantee | Existing proof owner | Composition constraint |
| --- | --- | --- |
| Hook enforcement and lifecycle boundaries | `hooks:parity`, existing `hooks:selftest` | Parity exercises spawned hooks (`enforcement-parity.test.ts:4-7,24-37`). Do not claim it replaces every selftest scenario. Keep current selftest coverage until the inventory proves any split or replacement. |
| Executable contracts and dependency freshness | `contracts:verify` | Keep machine proofs. Any qualitative or wording-only portion follows the taken inventory, not a wholesale advisory move. |
| Configured compiler guarantees | `hooks:typecheck`, fixture typecheck, `skills:typecheck`, `fingerprint:typecheck` | Preserve each configured scope and distinct consumer proof. These scripts do not establish that every repository package is typechecked. |
| Repository lint policy | `lint` | Run the configured whole-repo Biome scope, never diff-only lint (`biome.json:11-19`). |
| Credential resolution and declared-name coverage | `validators:verify-secret-env`, `validators:verify-secret-env-index` | The first tests resolution/redaction with synthetic values (`verify-secret-env.ts:6-23`). The second discovers consumers and compares `.env.example` names (`verify-secret-env-index.ts:105-128`). Neither proves live credentials are present or providers work. |
| Changed implementation and affected consumers | Resolved `test_changed` | Area-selection decides membership. This cannot remain a misleading alias for parity and contracts after changed-test selection is introduced. |

Pitfalls: A family name is not an audit verdict for every assertion inside it. Existing selftest, contract and credential-index commands contain broader or mixed checks, so migration needs the old-to-new proof mapping already taken. A named criterion can still require a larger run during implementation even if its ordinary placement is merge-only.

The fork's phrase “within what time budget” cannot introduce a cutoff under the locks. A's measurements may inform cost and duplication decisions, but they cannot skip, demote, kill or waive required proof. The proposed baseline is an intended composition, not a claim that these current commands already meet a seconds-to-low-minutes goal.

### 2 · When should the selected larger area suites block?

Implementation already needs targeted changed-test proof. The separate decision is whether larger integration suites repeat during each pass or wait until merge, where akrogon has integrated the latest main. Satellite planner/render wiring and deploy orchestration are examples of larger proof beyond the shared baseline.

Research: operator · akrogon `implement-issue/SKILL.md:51,59`, `check-issue/SKILL.md:79`, `merge-issue/SKILL.md:35,45`, read 2026-10-02 · Changed tests run during implementation, merge-only checks run after rebase, and changed integration invalidates previous evidence · Preserve both early targeted proof and final integrated proof.

Research: practitioner · [Shopify predictive branches](https://shopify.engineering/successfully-merging-work-1000-developers) and [Uber SubmitQueue](https://www.uber.com/ug/en/blog/bypassing-large-diffs-in-submitqueue/), read 2026-10-02 · Passing isolated changes does not establish that the combined candidate works · Required area integration proof must precede the push, not depend solely on a later main run.

- **2a (recommended)** Keep targeted changed tests in `checks`, and put selected larger area suites in `merge_checks`. Select again using the refreshed merge inputs after rebase, then test the rebased candidate. The area-selection fork must establish the affected-consumer coverage and the distinction between targeted proof and whole suites. This avoids repeating whole integrations during unrelated repair passes while preserving pre-push proof.
- **2b** Run the selected whole area suites through `checks` as well as the rebased merge pass. This gives earlier integration feedback, at the cost of repeated larger runs during implementation and repair.
- **2c** Keep all retained blocking suites at every merge, with targeted changed tests earlier. This gives stronger coverage against mistakes in area selection, but unrelated leaves continue paying for all areas. It preserves the current broad merge barrier while the selection design is unresolved.

Under 2a, an unselected area is outside this candidate's selected obligation, not advisory. Once selected, its required proof must pass. Required proof cannot be moved to advisory because it is expensive, flaky or red. The taken inventory alone decides whether a check is advisory, with a named reader. An advisory scan that still includes required machine checks must first be split or replaced.

Pitfalls: A postmerge full run detects escapes but cannot establish that the just-landed candidate was fully green beforehand. The recommended selected gate therefore guarantees the baseline and selected obligations, not every retained test on every commit. Retain the existing full merge barrier for unresolved inventory/selection groups until their replacement mapping is proven and the operator switches config on main. No existing explicit full-run criterion is waived by this placement decision.

### 3 · Where should authoritative gate membership live?

There are already overlapping command lists in config, the full chain and the hook chain. There is also a real consumer of those lists: `contracts-verify.ts:665-696` discovers framework evidence by following literal `bun run` package aliases and direct script paths from `framework:verify`. Replacing those strings with an opaque runner without updating this consumer can make valid enforcement evidence disappear.

Research: better-than-training · `package.json:94-106`, `issues/config.yaml:7-14`, `contracts-verify.ts:120-124,665-696`, akrogon `src/config.ts:35-37`, read 2026-10-02 · Command membership is repeated, contract reachability depends on its current representation, and advisory is a separate command array · Choose one executable membership source that preserves these consumers.

Research: practitioner · [GitHub's staged merge-queue migration](https://github.blog/engineering/engineering-principles/how-github-uses-merge-queue-to-ship-hundreds-of-changes-every-day/), read 2026-10-02 · Integration protection remained operative while the process changed · Change the membership owner and its consumers together rather than switching config ahead of working proof.

- **3a (recommended)** Use one executable inventory of retained check identities and existing package-command references, with their baseline/area/advisory role. Baseline, selected merge and full commands consume it. Outcome mappings reference those identities rather than maintaining another command list. Update the contract-evidence consumer to resolve the same inventory. Keep `framework:verify` as full retained blocking verification, preserve the root-state guard, and expose narrower commands separately. This removes competing membership lists without silently weakening existing command contracts.
- **3b** Keep explicit package-script compositions as the membership authority, with named baseline, selected-area and full aliases. Config references those aliases, and contract discovery keeps following them. This adds less new representation, but the aliases need evidence that their overlap and union preserve every retained obligation, and future changes can drift between lists.

Under either option, the operator changes `issues/config.yaml` on main only after the commands, worker interface and contract consumer work. Keep the full command's meaning stable while the leaf-criteria fork handles existing broad criteria. The full set is the retained blocking outcomes, not the historical count of 72 segments. Advisory commands are separate and their failures remain Nits. The root-state guard currently checks sentinel bytes and propagates child failure (`run-with-root-state-guard.ts:55-83`), so a replacement composition must preserve that functional contract.

Pitfalls: A document-only inventory does not control execution. A new inventory must not become a second dependency graph or a catalogue of prose formats. Area mappings belong to area-selection, run-all behavior and summary/error handling belong to reporting-main-run, and no scheduler, concurrency count or queue service is chosen here. The narrow and full commands must share membership without accidentally executing the same proof twice within one invocation. New integrated code still needs a fresh run even if that means repeating earlier leaf proof.

Reply `1a 2a 3a`, or give numbered free-text answers.

## Challenge check

The strongest challenge to 2a is that dependency selection can miss an interaction. Bors and the merge-queue practitioners demonstrate why testing the integrated candidate matters, but they do not prove this repository's future selector is sound. If area-selection cannot establish coverage for a group, keep its full merge proof. This round does not pick the unknown-path rule or claim that a later main run closes the prevention gap.

A practitioner could also prefer 2b because discovering integration failures at merge causes repair/rebase work. That choice depends on the measured suite costs and the adequacy of targeted proof. No timing threshold settles it, and I did not inspect A's measurements.

The challenge to 3a is extra machinery. It is justified only if it replaces the repeated lists and feeds the existing contract consumer. If it merely accompanies the package chain, prefer 3b. A single inventory also does not make duplicate or inadequate assertions valuable. The taken outcome audit remains required.

The existing akrogon merge protocol provides the necessary candidate refresh for participating seats. Enforcing this against direct external pushes would require different authority and is not established by reading the skill. I found no basis to add a second queue here.

Blindness preserved: no gate-composition peer files or other drafts were read. Only Question/Carries were read from this fork and Taken from outcome-inventory. The three related open forks were left unread. No framework verification or long suite was run. Performance claims remain provisional until measured, and the current binding criteria and gates remain in force until an authorized migration.

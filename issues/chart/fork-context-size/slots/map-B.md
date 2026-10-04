# Independent territory map: fork-context-size

Read 2026-10-04. Framework HEAD `89714d0ae`. Only the request was read in this chart's slots folder. Source was not edited. The current failure is context delivery, not merely oversized documentation. Preserve the selected contract and make incomplete delivery observable before work. Do not promise that an arbitrarily large document fits a finite model context.

## Findings

- **F1 — Selection is deterministic, delivery is unchecked.** Tier: better-than-training, inspected `.claude/skills/_shared/scripts/inject-context.ts:97-154,235-237`. The script resolves the handoff using its own checkout root, chooses explicit route argument, handoff.route, then effective blueprint phase route or default. It fails on unresolved blueprint context, missing routes and missing files. It concatenates strings and prints stdout with no output-size or delivery acknowledgment. A successful script proves that text was produced, not that the worker received it.
- **F2 — Every emitted section has a different ownership contract.** Tier: better-than-training, injector `:156-179,181-233,235`. Order: full handoff first; optional prefix principles; parent or local kit quickref and contracts; deduplicated always plus selected subroutine libraries, or full libraries when no subroutine is selected; batch-only external docs declarations; create-only unit brief files; selected subroutine documents. Batch reads validate required keys but do not preload those referenced files. Libraries are deduplicated, whereas different selected subroutines, briefs and their embedded repeated prose accumulate. A library merely named in frontmatter is not necessarily injected. Missing principles are tolerated; declared missing kit/library/subroutine files fail.
- **F3 — All live handoff skills use the vulnerable transport.** Tier: better-than-training, measured filesystem scan plus injector `:263-275`. There are 71 non-template handoff skills with exactly one injector line each, including the ten slots and ten batch workers. See the complete line inventory below. Their bodies remain outside the command result for ordinary skills. Changing only one popular skill leaves the same mechanism in every other route.
- **F4 — Current sizes substantially confirm the intake, but its threshold denominator needs separating.** Tier: better-than-training, real calls to the injector on HEAD, 2026-10-04. Measured 202 ordinary skill routes, excluding ten data-dependent batch workers and ten slot wrappers. Input was an existing scratch JSON file containing `{}`, with explicit route override. All ordinary routes returned zero. Combined injection bytes plus the frontmatter-stripped body, with the injector line removed: 87 above 30,000 bytes, 55 above 40,000, eight above 100,000. The intake's 212 is not independently reproduced as 212 fixed routes: ten batch workers must be specified by work.items. The matching ordinary counts do not establish their assumed batch inputs.
- **F5 — The host ceiling applies to command output, not the combined prompt.** Tier: better-than-training, real character measurements and [Claude tools reference](https://code.claude.com/docs/en/tools-reference#output-limits), read 2026-10-04. Of 202 ordinary routes, 46 injected outputs exceed 30,000 characters, 33 exceed 40,000, two exceed 100,000 and two exceed 128,000. Dev-build-astro default injects 208,118 UTF-8 bytes / 205,809 characters, versus 226,721 combined bytes. Write-content default injects 137,118 bytes / 136,158 characters, versus 158,725 combined bytes. IA default injects 38,712 bytes, combined 49,563; ecommerce 68,692 / 79,543; national-brand 72,739 / 83,590. KB, KiB, characters and tokens are distinct measurements. The full per-route byte inventory is below.
- **F6 — Batch slots change the payload, not the documented ceiling.** Tier: better-than-training, injector `:113-148,181-208,240-260`; `.claude/skills/_shared/scripts/make-batch-slots.sh:15-32`; `dev-assemble-batch/SKILL.md:13-27,40-49`. A slot calls --render, resolves handoff.skill, loads the canonical batch worker body, replaces its single injector line with fully resolved parent context and substitutes arguments. Returned placeholders are not executed recursively. Both ordinary and slot entry points still emit stdout through a skill ! command. The reported 60–92 KB inline transcripts are operator evidence, not proof of a permanent slot exemption. Compare original transcript/version/settings and actual first prompt before assigning the difference to a route. Current synthetic page-create renders: write-batch core-homepage 59,133 bytes, dev-extract-batch page 71,134, dev-assemble-batch page 119,542. Mixed payloads reach 132,450 for assembly and 267,230 for writing. Synthetic mixed cases are selection stress tests, not claims that the production batch planner emits that mix.
- **F7 — Batch contracts can prohibit the very recovery now needed.** Tier: better-than-training, `write-batch/SKILL.md:59-65`, `dev-extract-batch/SKILL.md:42-48`, `dev-assemble-batch/SKILL.md:45-49`. They assume everything is already above, restrict reads to work.items paths and prescribe two turns. Assembly permits a narrow external-doc lookup, not arbitrary context recovery. A saved context file is neither an approved unit input nor a guaranteed extra turn. A preload mechanism must explicitly reconcile these rules rather than tell the model to improvise.
- **F8 — The current generic recovery instruction is internally inconsistent.** Tier: better-than-training, `.claude/workflow/skill-shape-contract.md:77-79`, injector `:156-237`. The contract tells a worker lacking `<!-- BEGIN INJECTED LIBRARIES -->` to run the injector before dispatch. The current injector emits ## sections and no such marker. Even when followed, printing the same oversized output goes through the same host ceiling. This needs replacement or explicit exclusion, not another optional reminder.
- **F9 — Hooks validate admission and completion, not complete context consumption.** Tier: better-than-training, `.claude/settings.json:102,144,174-181,187`; `pretool/pretool-skill.ts:171-178,299`; `posttool/posttool-skill.ts:91-150`; `posttool/subagentstop-skill.ts:41-92`. Skill admission binds handoffs, effort and slot identities. Completion binds agent ID, transcript and logs. No SubagentStart entry exists in current settings. The context-embed rule (`infrastructure/enforcement/rules/context-embed.ts:64-153`) checks declared unit-spec embeddings, not the injector output or whether saved text reached the model. An end-of-run log cannot substitute for a before-work load gate.
- **F10 — Existing size checks are different checks.** Tier: better-than-training, `.claude/hooks/validation/validate-batch.ts:28-37,61-80`; `.claude/hooks/pretool/pretool-read.ts:15-18,28-44`; `contracts-verify.ts:302-327`. Batch checks target estimated response/output tokens; the 80,000-token context target is expressly not enforced there. The Read hook's optional 12,000-byte artifact warning/block concerns deliverables, not this command-output transport. Skill shape/contract scans validate metadata and source shape. None verifies that a fork's first prompt contains the full context or that subsequent reads cover all sections.
- **F11 — Installed host and primary docs confirm the reported mechanism.** Tier: better-than-training. Installed Claude Code is 2.1.289 on 2026-10-04, resolved with `mise which claude` to `/home/ivan/.local/share/mise/installs/claude/latest/claude`. The public launcher is a shell wrapper that runs mise first. Binary inspection finds persisted-output, Preview (first, BASH_MAX_OUTPUT_LENGTH and bashOutputMaxChars strings; this confirms presence, not control flow. [Skills docs](https://code.claude.com/docs/en/skills#how-injected-commands-run) say ! commands share Bash output handling. [Tools docs](https://code.claude.com/docs/en/tools-reference#output-limits) specify a roughly 30,000-character valid-output ceiling, a 2,000-character preview and a persisted file capped at 64 MiB. This is persistence with an access path, not full prompt delivery. Failure output has a different ceiling and no persisted-file path.
- **F12 — A documented setting is bounded mitigation, not a full fix.** Tier: better-than-training, same tools docs and [official changelog](https://raw.githubusercontent.com/anthropics/claude-code/main/CHANGELOG.md), entry 2.1.261. bashOutputMaxChars can raise the inline ceiling to 128,000 characters. BASH_MAX_OUTPUT_LENGTH affects read-back and does not itself raise that ceiling. Skill-listing budgets control descriptions, not injected bodies. taskOutputMaxChars covers background-task output, not this initial injection. Two ordinary routes and synthetic mixed batches already exceed the largest documented setting. Do not modify operator/global settings silently.
- **F13 — Real host measurement reproduces the preview loss, with limits.** Tier: better-than-training, disposable probe on 2.1.289, 2026-10-04. Scratch project `/tmp/fork-size-host-gj-38tr0` contained one context: fork skill, one python3 emitter and no framework hooks. The emitter printed STARTMARK, 5,000 padding lines and TAILMARK_91e7: 40,024 ASCII bytes/characters. Command: installed binary `-p --setting-sources project --no-session-persistence --tools Bash,Skill --allowedTools 'Bash(python3 *)' --max-budget-usd 0.30 --output-format json /context-size-probe`. The instructions forbade tools/reads. Exit zero, response explicitly reported STARTMARK but no tail marker, a 39.1 KB persisted output and a 2 KB preview. Cost $0.196445, reported duration 2,869 ms. Returned statistics reported spawned: 0 and local_command: custom, so this proves command substitution/spill and the model's received preview, not background fork lifecycle, slot parity or a successful recovery gate. Scratch skill/emitter and its own persisted-output project were removed and checked absent. No framework or account configuration changed.
- **F14 — Unit tests currently prove production, not host delivery.** Tier: better-than-training, `.claude/hooks/tests/inject-context.test.ts:1-14,67-105` and the rest of its route/failure cases; `slot-render.test.ts:74-95,97-171`; `batch-lane-fixtures.test.ts:245-249`; `direct-variant-route.test.ts:4-12`; `audit-routes.test.ts:4-16`. Tests invoke Bun directly and inspect returned text, ordered sections, selected libraries, failures and rendered worker-body replacement. Preserve these contracts. Add acceptance at the actual host boundary, including a late section and a handoff larger than the preview. A helper test that finds a marker cannot establish a worker consumed it.
- **F15 — Harness parity needs an explicit supported boundary.** Tier: better-than-training, [Claude skills docs](https://code.claude.com/docs/en/skills#using-skill-frontmatter-outside-claude-code), [Codex skills docs](https://learn.chatgpt.com/docs/build-skills) and [Pi's maintained skills documentation](https://raw.githubusercontent.com/earendil-works/pi/main/packages/coding-agent/docs/skills.md), read 2026-10-04. Claude's dynamic injection/fork fields are host extensions; Codex documents full skill loading after discovery, and Pi reads skills on demand with scripts/references. These sources do not establish that either executes this framework's ! command or its Claude hooks. Repository `.codex/.pi/.agents` searches yielded no matching injector adapter. A portable loader contract can be shared, but a Claude hook is not evidence of enforcement on the other hosts. No Codex/Pi runtime parity probe was run.

## Material forks, ordered

Each recommendation below is a proposal, not an operator answer. Tier: operator for the intake's full-context requirement; better-than-training for the mechanisms in F1–F15.

1. **Delivery mechanism.** Recommend a small, unconditional bootstrap plus a complete selected-context bundle and a before-work load gate that verifies complete range coverage for the actual run. Alternative: raise the documented inline ceiling and impose a maximum payload. Alternative: subdivide selected context into several inline outputs, each below a tested ceiling. A prompt saying “read the saved file” alone fails the intake's cannot-skip requirement. Chunked inline delivery avoids read tracking but needs a way to emit all chunks while respecting the single-call lock, actual tool ceilings and finite context. Settle this before choosing implementation machinery.
2. **What “cannot skip” means.** Recommend block worker actions until required context is delivered through verified host-visible results, with a terminal failure if it cannot load. Alternatives: stop-only rejection after work, or instruction-only compliance. Both weaker alternatives allow artifacts made without context. Decide which tools are work actions, which reads are permitted during preload, whether a final response without preload fails, and how a verified denied/missing read is reported. Do not treat a worker's self-reported acknowledgment as delivery proof.
3. **Finite context and growth.** Recommend preserve complete selected content and halt explicitly when measured host/model limits prevent its delivery. Alternative: sequential phase-local loading with a new operator-approved definition of “full context”. Alternative: trim libraries or summarize contracts. The latter choices change scope and may supersede content locks. “Whatever the size” can mean no silent partial execution, not infinite simultaneous tokens. Include the handoff and worker body in the capacity calculation, plus tools/system context and room for work.
4. **What is selected.** Recommend retain current route, parent, unit/repair and create/review selection contracts. Repair the transport first. Alternative: redesign always/full/subroutine library bindings or split large routes. That is a separate semantic change requiring evidence of quality preservation. Unit briefs are selected task input, not disposable documentation to omit.
5. **One contract or separate batch transport.** Recommend one context-delivery core used by ordinary and slot rendering, with explicit batch preload allowance and preserved canonical worker identity. Alternative: keep slots inline while ordinary skills preload. That relies on an unproved host exemption and creates two failure mechanisms. Settle two-turn accounting and read restrictions explicitly, including design variants' permitted on-demand references.
6. **Snapshot and lifecycle.** Recommend immutable run-specific content or a manifest of exact source revisions/hashes, bound to canonical worker, route, handoff and run identity. Cleanup only that run's artifacts after terminal completion, including failed/killed runs through a defined recovery path. Alternatives: reread live source files, or reuse a mutable shared cache. Both can mix old selection with new content during concurrent updates. Choose storage home, path permissions, expiry and whether resumes reuse the original snapshot. Avoid placing sensitive handoffs in tracked output or broad retention.
7. **Hook and harness ownership.** Recommend implement the selected guarantee for Claude's canonical Skill lane and explicitly state what Codex/Pi must invoke or where they are unsupported. Alternative: require enforced adapters for all three in this issue. That increases scope and needs host-specific admission/read/action evidence. Do not claim parity from shared Markdown alone. Reintroducing SubagentStart context injection would reverse a prior architectural removal and needs an explicit operator decision.
8. **Acceptance and release support.** Recommend installed-host checks for direct command, Skill-tool dispatch, foreground/background forks and slots, both sides of the ceiling, multi-chunk reads, oversized handoff, missing/mutated bundle, denied reads, concurrent runs and killed/resumed workers. Require a late-context-dependent behavior, not merely a load instruction or successful startup. Alternative: helper tests only, which cannot catch the reported host defect. Decide supported Claude versions and what happens when shell injection is disabled by managed policy or an updater changes the ceiling. Preserve meaningful error messages and no false success.
9. **Settings policy.** Recommend no mandatory global/user setting change and treat a bounded inline increase only as explicit mitigation if wanted. Alternative: ship a project bashOutputMaxChars setting with a minimum host version, still backed by a complete-context path for larger output. The setting affects all Bash output, cost and context pressure, not only skills.
10. **Measurement and cost contract.** Recommend source-by-source bytes/characters, actual delivered content, token/cache usage, latency, read turns, repairs and quality on the same task before/after. Alternative: bytes-only ceilings. Smaller bytes do not prove better results, and many preload turns can cost more despite a smaller first prompt. Define a functional growth regression check separately from a fixed textual count or an assumed bytes-to-tokens factor.

## Practitioner questions and pitfalls over the lifetime

These are questions to carry into the selected forks, not extra decisions silently assigned to an implementer. Tier: better-than-training evidence above; risks are explicitly engineering inferences from those mechanisms.

- **Q1** Can a worker recover from a split handoff without learning its own inputs from a truncated preview? Keep the bootstrap outside the large payload and bind its identity before enabling work.
- **Q2** Does one Read return the complete bundle, or a limited line/token slice? Chunk by content ranges and inspect actual returned data. Offset/limit requests alone do not prove all bytes were delivered. Consider a single giant line, Unicode, nested Markdown headings and document separators that appear inside source files.
- **Q3** Can the gate recognize a read through Bash, an alternative tool or a denied read without granting bypass? Define supported read channels. Verify content-result coverage, not command syntax or marker assertions. Do not let a child acknowledgment unlock another child or another route.
- **Q4** Can parallel slots collide on filenames or inherit the parent's preload state? Bind state to the worker's actual run/agent identity, handle PostToolUse receipt versus SubagentStop order, preserve lease/slot authority and clear only owned state.
- **Q5** How do interrupted preloads, compaction, resume and bfcache-like transcript replay behave? A file available earlier is not necessarily in the current context after compaction. State the guarantee's point in time and resume policy, rather than claiming permanent model memory.
- **Q6** What happens when the hook is disabled, times out, cannot see a tool response, or a managed policy disables ! execution? An enforced guarantee needs a supported-host admission check and explicit HALT. Hook output itself can have its own limits. Any new hook-delivered payload needs a real boundary probe.
- **Q7** Does the batch wrapper still limit each worker to its own brief, with exactly the required create/repair/review references? Keep route selection tests and read-fidelity rules. Do not re-add all parent libraries to make the preload “complete”.
- **Q8** Do hot edits/updater runs make later chunk reads inconsistent? Freeze selected content or validate its revision as a unit. Keep runtime files outside framework ownership deletion and document consumer migration only if the operator selects it.
- **Q9** Does removing repeated prose improve caching or reduce it? Handoff-first variable content can affect reusable prefixes, while per-run paths and hashes also vary. Measure actual provider cache counters and per-worker cost instead of assuming an improvement. Preserve deterministic content ordering and avoid multiplying entire context in every tool response.
- **Q10** What proves model use rather than receipt? Mechanical checks establish availability and coverage, not cognition. Use a harmless late-section-dependent task and inspect resulting behavior. Do not require magic words, a particular test name, or a fixed number of reads.
- **Q11** Which harness versions and extension settings are supported? Claude, Codex and Pi have distinct tool limits and skill activation. Any shared loader must not imply shared fork hooks. Future context growth and host updates require a repeatable compatibility probe.
- **Q12** Does a context bundle expose sensitive user inputs in tool-results/logs? Scope permissions and retention, avoid public artifacts and secrets in diagnostic output, and record a failed cleanup as a failure rather than successful retention.

## Prior locks and conflicts

- **L1 — Static argument-kind and one injection call.** Operator tier: `issues/chart/skill-lane-argument-kind/forks/argument-kind-contract.md:17-19`; `issues/chart/skill-fork-lifecycle/forks/argument-kind-lock.md:19-21`. Handoff versus positional is parsed statically, bare arguments pass to one injector, no file-existence inference, extra shell lines or || true. Live registry parse is `skill-registry.ts:156-157,238-239`. A multi-line chunking solution must explicitly resolve this lock, not smuggle additional shell calls into every skill.
- **L2 — Skill lane and slot identity.** Operator tier: `issues/chart/skill-fork-lifecycle/forks/batch-concurrency.md:67-71`. The latest correction chooses a committed thin slot pool, canonical batch bodies remain authoritative, selected body/context are rendered in one pass, no temporary copies, no Agent-lane replacement, occupancy released on that run's SubagentStop. Earlier temporary-copy answers are superseded. Completion lock is `forks/completion-contract.md:24-25`, per-worker async completion with reversed event order handled. A delivery fix must retain that identity/lifecycle or obtain a reversal.
- **L3 — Design context is deliberately small and partly on demand.** Operator tier: `issues/chart/design-homepage-variants/forks/context-trim.md:23-27`. Variant workers get a short functional contract and their own injected brief, exact paths for references, motion/reference reads on demand, no required skeleton. The direct route follows the same isolation. Required baseline delivery must not become “inject every reference”. Two-turn/read-allowlist changes for those workers were already authorized by that chart. Functional design principles stay while taste mandates are advisory.
- **L4 — Old SubagentStart injection was removed.** Operator tier: `issues/chart/hooks-reports-import/forks/library-load-residual.md:5-18`. The old library-injection/subagentstart-libraries mechanism was deleted; the residual library-loading report was closed as outside hooks. Current loading is skill-owned. This does not prohibit a new intake about transport, but moving all loading back into SubagentStart would need an explicit reversal. Changing full-library fallback remains a different semantic fork.
- **L5 — Leaf execution, not nested skill orchestration.** Better-than-training repo contract: `.claude/workflow/skill-shape-contract.md:65-75,120`. The canonical Skill lane and leaf executor boundaries remain binding. Replacing the mechanism with nested coordinators or Agent dispatch expands the problem. Some comments about host nesting may age, so preserve the framework rule independently of a remembered host restriction.

## Proposed split and dependencies

Recommend one standalone framework issue, completion owner #122. No consumer deployment, standalone tool or upstream Claude source edit is required to repair framework delivery. Send an upstream report only if a measured documented host behavior is defective, not because persistence exists.

- **Leaf 1: complete context delivery.** Own injector/bootstrap, chosen snapshot/gate core, ordinary and batch/slot integration, action admission, template and contract changes required by that mechanism, and actual-host acceptance. These surfaces are one outcome and cannot safely be presented as independent transport and enforcement leaves: neither alone establishes the guarantee. Include replacement of the stale marker fallback and batch preload rules.
- **Leaf 2, only if chosen: other-harness adapters.** Own explicit Codex/Pi delivery and enforcement. Depends on the settled core contract from leaf 1. If the operator limits the issue to Claude, record an exclusion and do not create this leaf.
- Optional semantic context slimming or route repartitioning is a separate chart/intake after delivery is fixed. It can conflict with L3 and requires quality measurement. Do not add it as cleanup here.

Host settings/version mitigation and all-required-load rules must be settled before leaf drafting. Before handoff, real probes must establish the chosen external host operations, their effective permissions and cleanup. The one synthetic probe above does not waive installed-framework Skill/fork/slot acceptance. Remaining fog: why the source consumer's batch results stayed inline, actual supported read-result coverage, and the exact enforcement surface selected by the operator.

## Measurement method and limits

All measurements executed the live Bun injector; source remained read-only. Ordinary routes used a tiny existing `{}` handoff and explicit route names, which measures source selection, not schema-admitted production handoffs or phase-state resolution. A real handoff adds its actual text and can itself exceed the preview. Combined bytes strip frontmatter and remove the outer injector command line, retaining worker body instructions. Slot-only heading/separator bytes are not added to ordinary rows. Batch rows execute --render with one declared type or repair kind, required path keys pointing at a disposable brief, then a mixed stress case. Unit brief bodies were 22 bytes. No production unit artifact or output was written. Scratch inputs were removed by TemporaryDirectory cleanup. These synthetic work items are valid injector selections, not full admitted workflow handoffs. No test suite was run because this is source research, not an implementation change.

| Skill | Route | Injected bytes | Combined bytes |
|---|---|---:|---:|
| admin-create-resume-state | default | 1182 | 8094 |
| admin-design-mini-blueprint | default | 2439 | 7303 |
| admin-emdash-fleet | default | 4478 | 8676 |
| admin-emdash-fleet | setup | 1965 | 6163 |
| admin-emdash-fleet | backup | 4478 | 8676 |
| admin-emdash-fleet | restore-drill | 4092 | 8290 |
| admin-emdash-fleet | register | 2459 | 6657 |
| admin-emdash-fleet | schedule-install | 2334 | 6532 |
| admin-emdash-fleet | health | 4659 | 8857 |
| admin-emdash-fleet | watch-install | 2380 | 6578 |
| admin-emdash-fleet | alert-test | 1824 | 6022 |
| admin-satellite-network-decommission | default | 1400 | 7557 |
| admin-satellite-network-decommission | abort | 1371 | 7528 |
| admin-satellite-network-decommission | cancel-pending | 1408 | 7565 |
| admin-satellite-network-decommission | stage-1 | 1468 | 7625 |
| admin-satellite-network-decommission | stage-2 | 1463 | 7620 |
| arch-create-analytics-config | default | 86990 | 100329 |
| arch-create-analytics-config | plan | 86990 | 100329 |
| arch-create-analytics-config | preflight | 41045 | 54384 |
| arch-create-analytics-config | execute | 39394 | 52733 |
| arch-create-analytics-config | targeted | 48520 | 61859 |
| arch-create-analytics-config | offer-import-preflight | 31141 | 44480 |
| arch-create-analytics-config | offer-import | 28850 | 42189 |
| arch-create-analytics-config | offer-import-verify | 28365 | 41704 |
| arch-create-ia | default | 38712 | 49563 |
| arch-create-ia | ecommerce | 68692 | 79543 |
| arch-create-ia | national-brand | 72739 | 83590 |
| arch-create-ia | targeted | 63614 | 74465 |
| arch-create-wireframe | default | 57243 | 64757 |
| arch-create-wireframe | prep | 15930 | 23444 |
| arch-create-wireframe | targeted | 18003 | 25517 |
| arch-define-entity | default | 5149 | 7172 |
| arch-design-landing-wireframe | default | 71291 | 86212 |
| arch-differentiate-satellite-anatomy | default | 4558 | 11147 |
| arch-discover-page-schema | default | 3268 | 6720 |
| arch-discover-providers | default | 21417 | 28307 |
| arch-plan-satellite-network | init | 1183 | 8968 |
| arch-plan-satellite-network | plan | 1183 | 8968 |
| cast-draft-changelog | default | 4980 | 10594 |
| cast-draft-changelog | dry-run | 4933 | 10547 |
| cast-satellite-status-report | default | 5748 | 9974 |
| cast-satellite-status-report | dry-run | 5603 | 9829 |
| design-bootstrap-image-slots | default | 8670 | 15511 |
| design-bootstrap-image-slots | manifest-only | 6495 | 13336 |
| design-bootstrap-image-slots | svg-only | 6216 | 13057 |
| design-create-components | default | 37946 | 46284 |
| design-create-components | prep | 13913 | 22251 |
| design-create-components | targeted | 13540 | 21878 |
| design-create-compositions | default | 72455 | 86294 |
| design-create-compositions | prep | 31036 | 44875 |
| design-create-compositions | finalize | 43378 | 57217 |
| design-create-compositions | targeted | 26571 | 40410 |
| design-create-design-system | default | 23189 | 37470 |
| design-create-design-system | satellite | 12171 | 26452 |
| design-create-design-system | targeted | 16010 | 30291 |
| design-create-mockup | default | 26091 | 34998 |
| design-create-mockup | mockup-refine | 32264 | 41171 |
| design-create-mockup | variant-planner | 36211 | 45118 |
| design-create-mockup | variant-finalize | 28798 | 37705 |
| design-create-mockup | targeted | 18141 | 27048 |
| dev-build-astro | default | 208118 | 226721 |
| dev-build-astro | data-extraction-prep | 65809 | 84412 |
| dev-build-astro | data-extraction-finalize | 53872 | 72475 |
| dev-build-astro | page-assembly-prep | 23231 | 41834 |
| dev-build-astro | page-assembly-finalize | 85310 | 103913 |
| dev-build-astro | finalize/forms-declaration | 22687 | 41290 |
| dev-build-astro | apply-change | 71897 | 90500 |
| dev-build-astro | targeted | 99366 | 117969 |
| dev-build-astro | site-annotations | 71600 | 90203 |
| dev-build-astro | analytics | 43665 | 62268 |
| dev-build-emdash | default | 11681 | 20261 |
| dev-build-emdash | convert | 10436 | 19016 |
| dev-build-emdash | import | 8536 | 17116 |
| dev-build-emdash | targeted/apply-change | 9601 | 18181 |
| dev-build-emdash | content-fix-plan | 8812 | 17392 |
| dev-build-emdash | content-fix-apply | 8786 | 17366 |
| dev-build-emdash | launch-preflight | 8849 | 17429 |
| dev-build-emdash | launch | 8967 | 17547 |
| dev-build-emdash | first-boot | 8547 | 17127 |
| dev-build-emdash | acceptance | 8598 | 17178 |
| dev-build-emdash | go-live-ready | 8626 | 17206 |
| dev-build-emdash | gate-close-recovery | 8548 | 17128 |
| dev-build-emdash | go-live-checks | 9110 | 17690 |
| dev-build-emdash | client-acceptance | 8587 | 17167 |
| dev-build-emdash | upgrade | 10999 | 19579 |
| dev-build-emdash | add-offer-check | 9137 | 17717 |
| dev-build-emdash | add-offer-schema | 9289 | 17869 |
| dev-build-emdash | add-offer-routes | 9235 | 17815 |
| dev-build-emdash | add-offer-publish | 9165 | 17745 |
| dev-build-emdash | end-offer | 9195 | 17775 |
| dev-build-redirects | default | 7846 | 10278 |
| dev-cf-domain-purchase | default | 12363 | 19700 |
| dev-cf-domain-purchase | per-site | 9308 | 16645 |
| dev-cf-domain-purchase | dry-run-availability | 8890 | 16227 |
| dev-cf-domain-purchase | account-status-report | 8331 | 15668 |
| dev-cf-domain-purchase | rollback | 8091 | 15428 |
| dev-cf-pages-deploy | default | 8929 | 16317 |
| dev-cf-pages-deploy | per-pitch | 10470 | 17858 |
| dev-cf-workers-deploy | default | 17259 | 32714 |
| dev-cf-workers-deploy | prep | 14973 | 30428 |
| dev-cf-workers-deploy | bring-up | 10568 | 26023 |
| dev-cf-workers-deploy | go-live | 10592 | 26047 |
| dev-cf-workers-setup | default | 10757 | 14492 |
| dev-create-pitch | default | 11211 | 15446 |
| dev-create-pitch | setup | 4418 | 8653 |
| dev-create-pitch | outline | 3554 | 7789 |
| dev-create-pitch | narration-synthesis | 3952 | 8187 |
| dev-create-pitch | composition | 5536 | 9771 |
| dev-create-pitch | render | 3679 | 7914 |
| dev-create-pitch | assemble | 4662 | 8897 |
| dev-create-pitch | publish | 4772 | 9007 |
| dev-index-urls | default | 3974 | 7349 |
| dev-index-urls | index-from-sitemap | 4901 | 8276 |
| dev-lens-connector | default | 23055 | 35291 |
| dev-lens-connector | site-review | 6627 | 18863 |
| dev-lens-connector | pull | 5468 | 17704 |
| dev-lens-connector | resolve | 9334 | 21570 |
| dev-lens-connector | verify-closures | 6289 | 18525 |
| dev-render-satellite | default | 7247 | 12527 |
| dev-render-satellite | photo-gate | 9816 | 15096 |
| meta-create-blueprint | default | 25781 | 47064 |
| meta-create-extension | default | 16044 | 21101 |
| meta-create-skill | default | 36367 | 42712 |
| meta-update-skill-subroutines | default | 54534 | 72870 |
| test-audit-backlink-portfolio | default | 42269 | 59353 |
| test-audit-backlink-portfolio | setup | 31360 | 48444 |
| test-audit-backlink-portfolio | pull | 26884 | 43968 |
| test-audit-backlink-portfolio | analysis | 27980 | 45064 |
| test-audit-backlink-portfolio | review | 25594 | 42678 |
| test-audit-deliverable | default | 47921 | 60248 |
| test-audit-deliverable | prep | 7196 | 19523 |
| test-audit-deliverable | finalize | 5841 | 18168 |
| test-audit-design-impeccable | default | 15352 | 23872 |
| test-audit-design-impeccable | rendered-variants | 19403 | 27923 |
| test-audit-journey-strategy | default | 24284 | 32979 |
| test-audit-journey-strategy | intake | 26546 | 35241 |
| test-audit-journey-strategy | harvest | 26305 | 35000 |
| test-audit-journey-strategy | recon | 26918 | 35613 |
| test-audit-journey-strategy | sweep | 27090 | 35785 |
| test-audit-journey-strategy | keywords | 27178 | 35873 |
| test-audit-journey-strategy | substrate | 27646 | 36341 |
| test-audit-journey-strategy | diffusion-curve | 30116 | 38811 |
| test-audit-journey-strategy | reach | 26316 | 35011 |
| test-audit-journey-strategy | relevance | 26467 | 35162 |
| test-audit-journey-strategy | relatability | 26114 | 34809 |
| test-audit-journey-strategy | manifesto | 26102 | 34797 |
| test-audit-journey-strategy | identity | 26499 | 35194 |
| test-audit-journey-strategy | nurture | 26056 | 34751 |
| test-audit-journey-strategy | crm | 25991 | 34686 |
| test-audit-journey-strategy | reliance | 26028 | 34723 |
| test-audit-journey-strategy | reality-pr | 26578 | 35273 |
| test-audit-journey-strategy | reality-audit | 26410 | 35105 |
| test-audit-journey-strategy | report | 27577 | 36272 |
| test-audit-journey-strategy | promote | 17264 | 25959 |
| test-audit-journey-strategy | distill | 28414 | 37109 |
| test-audit-satellite-network | default | 7879 | 14915 |
| test-audit-satellite-network | network-comparison | 7823 | 14859 |
| test-audit-satellite-network | rendered-review-prep | 10016 | 17052 |
| test-audit-satellite-network | rendered-review-verify | 10919 | 17955 |
| test-audit-technical-seo | default | 65058 | 74470 |
| test-audit-technical-seo | setup | 50435 | 59847 |
| test-audit-technical-seo | crawl | 50324 | 59736 |
| test-audit-technical-seo | analysis | 51535 | 60947 |
| test-audit-technical-seo | planning-ecommerce | 37770 | 47182 |
| test-audit-technical-seo | validation-ecommerce | 61834 | 71246 |
| test-audit-technical-seo | planning-local | 39991 | 49403 |
| test-audit-technical-seo | validation-local | 35094 | 44506 |
| test-audit-technical-seo | planning-national | 48498 | 57910 |
| test-audit-technical-seo | validation-national | 46860 | 56272 |
| test-audit-technical-seo | prep | 10642 | 20054 |
| test-audit-technical-seo | finalize | 26759 | 36171 |
| test-content-quality | default | 6297 | 11113 |
| test-content-quality | writing | 10867 | 15683 |
| test-verify | default | 22338 | 31626 |
| test-verify | writing | 9876 | 19164 |
| test-verify | mockup-content | 3908 | 13196 |
| test-verify | foundation | 8809 | 18097 |
| test-verify | render | 22338 | 31626 |
| test-verify | render-minimal | 9694 | 18982 |
| test-verify | fixture-final | 6175 | 15463 |
| test-verify | remediation | 6082 | 15370 |
| test-verify | report-coverage | 4696 | 13984 |
| test-verify | redirect-continuity | 4246 | 13534 |
| test-verify | css-output | 4900 | 14188 |
| test-verify | invariant-adherence | 4030 | 13318 |
| write-content | default | 137118 | 158725 |
| write-content | prep | 79996 | 101603 |
| write-content | finalize | 41924 | 63531 |
| write-content | targeted | 81397 | 103004 |
| write-draft-landing-copy | default | 37218 | 52279 |
| write-draft-landing-copy | prep | 23709 | 38770 |
| write-draft-landing-copy | execution | 17225 | 32286 |
| write-draft-landing-copy | targeted | 10205 | 25266 |
| write-draft-pitch-copy | default | 9211 | 10704 |
| write-network-link-plan | default | 13272 | 17328 |
| write-satellite-content | default | 6331 | 14213 |
| write-satellite-content | prep | 8312 | 16194 |
| write-satellite-content | finalize | 7907 | 15789 |
| write-satellite-content | verify | 8021 | 15903 |
| write-satellite-publish-cadence | default | 7141 | 12140 |
| write-satellite-publish-cadence | per-site | 7130 | 12129 |
| write-satellite-publish-cadence | dry-run | 7087 | 12086 |

### Batch measurements

| Worker | Case | Rendered bytes | Error |
|---|---|---:|---|
| arch-template-build-batch | create:template-type | 22616 |  |
| arch-template-build-batch | mixed | 22616 |  |
| design-compose-batch | create:custom | 37843 |  |
| design-compose-batch | create:template | 36907 |  |
| design-compose-batch | repair:missing_slots | 28556 |  |
| design-compose-batch | mixed | 51022 |  |
| design-shape-extraction-batch | create:buying-guide | 16573 |  |
| design-shape-extraction-batch | create:case-study-page | 16576 |  |
| design-shape-extraction-batch | create:category-page | 16574 |  |
| design-shape-extraction-batch | create:commerce-functional | 16580 |  |
| design-shape-extraction-batch | create:comparison-page | 16576 |  |
| design-shape-extraction-batch | create:core-about | 16571 |  |
| design-shape-extraction-batch | create:core-contact | 16573 |  |
| design-shape-extraction-batch | create:core-homepage | 16574 |  |
| design-shape-extraction-batch | create:core-pricing | 16573 |  |
| design-shape-extraction-batch | create:industry-page | 16574 |  |
| design-shape-extraction-batch | create:legal-page | 16571 |  |
| design-shape-extraction-batch | create:location-page | 16574 |  |
| design-shape-extraction-batch | create:product-page | 16573 |  |
| design-shape-extraction-batch | create:resource-page | 16574 |  |
| design-shape-extraction-batch | create:service-page | 16573 |  |
| design-shape-extraction-batch | create:solution-page | 16574 |  |
| design-shape-extraction-batch | mixed | 17389 |  |
| design-variant-batch | create:variant | 28113 |  |
| design-variant-batch | repair:functional | 28070 |  |
| design-variant-batch | repair:distinctness | 28072 |  |
| design-variant-batch | mixed | 28719 |  |
| dev-assemble-batch | create:page | 119542 |  |
| dev-assemble-batch | repair:failing_checks | 93942 |  |
| dev-assemble-batch | repair:site_annotations | 97282 |  |
| dev-assemble-batch | mixed | 132450 |  |
| dev-extract-batch | create:page | 71134 |  |
| dev-extract-batch | repair:missing_fields | 53296 |  |
| dev-extract-batch | mixed | 76368 |  |
| test-check-batch | create:universal | 42550 |  |
| test-check-batch | create:quality-criteria | 42163 |  |
| test-check-batch | create:category-rules | 42142 |  |
| test-check-batch | mixed | 47179 |  |
| test-meta-tag-batch | create:meta-tags | 18009 |  |
| test-meta-tag-batch | mixed | 18009 |  |
| test-rendered-satellite-batch | create:site | 21878 |  |
| test-rendered-satellite-batch | repair:assignment | 13184 |  |
| test-rendered-satellite-batch | mixed | 24463 |  |
| test-schema-batch | create:schema | 29729 |  |
| test-schema-batch | mixed | 29729 |  |
| write-batch | create:buying-guide | 68507 |  |
| write-batch | create:case-study-page | 67465 |  |
| write-batch | create:category-page | 66749 |  |
| write-batch | create:commerce-functional | 66499 |  |
| write-batch | create:comparison-page | 70813 |  |
| write-batch | create:core-about | 58919 |  |
| write-batch | create:core-contact | 58617 |  |
| write-batch | create:core-homepage | 59133 |  |
| write-batch | create:core-pricing | 65472 |  |
| write-batch | create:industry-page | 68221 |  |
| write-batch | create:legal-page | 59227 |  |
| write-batch | create:location-page | 63298 |  |
| write-batch | create:product-page | 68526 |  |
| write-batch | create:resource-page | 65609 |  |
| write-batch | create:service-page | 65501 |  |
| write-batch | create:solution-page | 68188 |  |
| write-batch | repair:missing_sections | 54084 |  |
| write-batch | repair:violations | 54014 |  |
| write-batch | mixed | 267230 |  |
| write-satellite-batch | create:home | 15139 |  |
| write-satellite-batch | create:service | 15033 |  |
| write-satellite-batch | create:service_city | 14760 |  |
| write-satellite-batch | create:about | 15817 |  |
| write-satellite-batch | create:contact | 15640 |  |
| write-satellite-batch | create:blog_post | 14596 |  |
| write-satellite-batch | create:topn_list | 17090 |  |
| write-satellite-batch | create:provider_review | 16208 |  |
| write-satellite-batch | create:comparison | 16285 |  |
| write-satellite-batch | create:article | 14707 |  |
| write-satellite-batch | create:topic_hub | 14679 |  |
| write-satellite-batch | create:question_detail | 13867 |  |
| write-satellite-batch | create:topic_cluster | 13797 |  |
| write-satellite-batch | create:geo_cluster | 13800 |  |
| write-satellite-batch | create:thank_you | 14884 |  |
| write-satellite-batch | create:dilutor_choice | 14815 |  |
| write-satellite-batch | repair:paragraphs | 19901 |  |
| write-satellite-batch | repair:links | 19940 |  |
| write-satellite-batch | repair:review | 19891 |  |
| write-satellite-batch | repair:chrome | 15525 |  |
| write-satellite-batch | mixed | 67199 |  |

## Complete handoff invocation inventory

Tier: better-than-training, inspected live files, 2026-10-04. Each line below is the host command boundary, not evidence of successful delivery.

```text
.claude/skills/admin-create-resume-state/SKILL.md:48 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-create-resume-state "$ARGUMENTS"`
.claude/skills/admin-design-mini-blueprint/SKILL.md:25 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-design-mini-blueprint "$ARGUMENTS"`
.claude/skills/admin-emdash-fleet/SKILL.md:36 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-emdash-fleet "$ARGUMENTS"`
.claude/skills/admin-satellite-network-decommission/SKILL.md:28 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-satellite-network-decommission "$ARGUMENTS"`
.claude/skills/arch-create-analytics-config/SKILL.md:183 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-create-analytics-config "$ARGUMENTS"`
.claude/skills/arch-create-ia/SKILL.md:184 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-create-ia "$ARGUMENTS"`
.claude/skills/arch-create-wireframe/SKILL.md:155 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-create-wireframe "$ARGUMENTS"`
.claude/skills/arch-define-entity/SKILL.md:53 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-define-entity "$ARGUMENTS"`
.claude/skills/arch-design-landing-wireframe/SKILL.md:85 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-design-landing-wireframe "$ARGUMENTS"`
.claude/skills/arch-differentiate-satellite-anatomy/SKILL.md:55 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-differentiate-satellite-anatomy "$ARGUMENTS"`
.claude/skills/arch-discover-page-schema/SKILL.md:58 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-discover-page-schema "$ARGUMENTS"`
.claude/skills/arch-discover-providers/SKILL.md:64 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-discover-providers "$ARGUMENTS"`
.claude/skills/arch-plan-satellite-network/SKILL.md:36 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-plan-satellite-network "$ARGUMENTS"`
.claude/skills/arch-template-build-batch/SKILL.md:37 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-template-build-batch "$ARGUMENTS"`
.claude/skills/cast-draft-changelog/SKILL.md:27 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" cast-draft-changelog "$ARGUMENTS"`
.claude/skills/cast-satellite-status-report/SKILL.md:29 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" cast-satellite-status-report "$ARGUMENTS"`
.claude/skills/design-bootstrap-image-slots/SKILL.md:49 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-bootstrap-image-slots "$ARGUMENTS"`
.claude/skills/design-compose-batch/SKILL.md:37 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-compose-batch "$ARGUMENTS"`
.claude/skills/design-create-components/SKILL.md:147 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-create-components "$ARGUMENTS"`
.claude/skills/design-create-compositions/SKILL.md:93 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-create-compositions "$ARGUMENTS"`
.claude/skills/design-create-design-system/SKILL.md:110 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-create-design-system "$ARGUMENTS"`
.claude/skills/design-create-mockup/SKILL.md:145 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-create-mockup "$ARGUMENTS"`
.claude/skills/design-shape-extraction-batch/SKILL.md:45 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-shape-extraction-batch "$ARGUMENTS"`
.claude/skills/design-variant-batch/SKILL.md:38 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-variant-batch "$ARGUMENTS"`
.claude/skills/dev-assemble-batch/SKILL.md:40 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-assemble-batch "$ARGUMENTS"`
.claude/skills/dev-build-astro/SKILL.md:366 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-build-astro "$ARGUMENTS"`
.claude/skills/dev-build-emdash/SKILL.md:111 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-build-emdash "$ARGUMENTS"`
.claude/skills/dev-build-redirects/SKILL.md:63 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-build-redirects "$ARGUMENTS"`
.claude/skills/dev-cf-domain-purchase/SKILL.md:52 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-cf-domain-purchase "$ARGUMENTS"`
.claude/skills/dev-cf-pages-deploy/SKILL.md:115 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-cf-pages-deploy "$ARGUMENTS"`
.claude/skills/dev-cf-workers-deploy/SKILL.md:173 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-cf-workers-deploy "$ARGUMENTS"`
.claude/skills/dev-cf-workers-setup/SKILL.md:30 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-cf-workers-setup "$ARGUMENTS"`
.claude/skills/dev-create-pitch/SKILL.md:83 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-create-pitch "$ARGUMENTS"`
.claude/skills/dev-extract-batch/SKILL.md:37 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-extract-batch "$ARGUMENTS"`
.claude/skills/dev-index-urls/SKILL.md:36 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-index-urls "$ARGUMENTS"`
.claude/skills/dev-lens-connector/SKILL.md:118 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-lens-connector "$ARGUMENTS"`
.claude/skills/dev-render-satellite/SKILL.md:55 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-render-satellite "$ARGUMENTS"`
.claude/skills/meta-batch-slot-1/SKILL.md:17 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" --render meta-batch-slot-1 "$ARGUMENTS"`
.claude/skills/meta-batch-slot-10/SKILL.md:17 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" --render meta-batch-slot-10 "$ARGUMENTS"`
.claude/skills/meta-batch-slot-2/SKILL.md:17 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" --render meta-batch-slot-2 "$ARGUMENTS"`
.claude/skills/meta-batch-slot-3/SKILL.md:17 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" --render meta-batch-slot-3 "$ARGUMENTS"`
.claude/skills/meta-batch-slot-4/SKILL.md:17 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" --render meta-batch-slot-4 "$ARGUMENTS"`
.claude/skills/meta-batch-slot-5/SKILL.md:17 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" --render meta-batch-slot-5 "$ARGUMENTS"`
.claude/skills/meta-batch-slot-6/SKILL.md:17 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" --render meta-batch-slot-6 "$ARGUMENTS"`
.claude/skills/meta-batch-slot-7/SKILL.md:17 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" --render meta-batch-slot-7 "$ARGUMENTS"`
.claude/skills/meta-batch-slot-8/SKILL.md:17 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" --render meta-batch-slot-8 "$ARGUMENTS"`
.claude/skills/meta-batch-slot-9/SKILL.md:17 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" --render meta-batch-slot-9 "$ARGUMENTS"`
.claude/skills/meta-create-blueprint/SKILL.md:81 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" meta-create-blueprint "$ARGUMENTS"`
.claude/skills/meta-create-extension/SKILL.md:46 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" meta-create-extension "$ARGUMENTS"`
.claude/skills/meta-create-skill/SKILL.md:73 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" meta-create-skill "$ARGUMENTS"`
.claude/skills/meta-update-skill-subroutines/SKILL.md:70 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" meta-update-skill-subroutines "$ARGUMENTS"`
.claude/skills/test-audit-backlink-portfolio/SKILL.md:210 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-backlink-portfolio "$ARGUMENTS"`
.claude/skills/test-audit-deliverable/SKILL.md:108 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-deliverable "$ARGUMENTS"`
.claude/skills/test-audit-design-impeccable/SKILL.md:57 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-design-impeccable "$ARGUMENTS"`
.claude/skills/test-audit-journey-strategy/SKILL.md:168 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-journey-strategy "$ARGUMENTS"`
.claude/skills/test-audit-satellite-network/SKILL.md:33 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-satellite-network "$ARGUMENTS"`
.claude/skills/test-audit-technical-seo/SKILL.md:318 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-technical-seo "$ARGUMENTS"`
.claude/skills/test-check-batch/SKILL.md:38 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-check-batch "$ARGUMENTS"`
.claude/skills/test-content-quality/SKILL.md:42 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-content-quality "$ARGUMENTS"`
.claude/skills/test-meta-tag-batch/SKILL.md:31 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-meta-tag-batch "$ARGUMENTS"`
.claude/skills/test-rendered-satellite-batch/SKILL.md:36 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-rendered-satellite-batch "$ARGUMENTS"`
.claude/skills/test-schema-batch/SKILL.md:31 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-schema-batch "$ARGUMENTS"`
.claude/skills/test-verify/SKILL.md:84 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-verify "$ARGUMENTS"`
.claude/skills/write-batch/SKILL.md:54 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-batch "$ARGUMENTS"`
.claude/skills/write-content/SKILL.md:206 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-content "$ARGUMENTS"`
.claude/skills/write-draft-landing-copy/SKILL.md:108 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-draft-landing-copy "$ARGUMENTS"`
.claude/skills/write-draft-pitch-copy/SKILL.md:47 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-draft-pitch-copy "$ARGUMENTS"`
.claude/skills/write-network-link-plan/SKILL.md:80 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-network-link-plan "$ARGUMENTS"`
.claude/skills/write-satellite-batch/SKILL.md:53 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-satellite-batch "$ARGUMENTS"`
.claude/skills/write-satellite-content/SKILL.md:68 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-satellite-content "$ARGUMENTS"`
.claude/skills/write-satellite-publish-cadence/SKILL.md:28 !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-satellite-publish-cadence "$ARGUMENTS"`
```

## Other injector callers, tests and contracts

Tier: better-than-training, exhaustive rg search for inject-context.ts outside SKILL.md/checksums. Tests and documentation are included so a transport change does not miss its verification or generation consumers.

```text
.claude/hooks/validation/validate-log-route.ts:13: * Subroutine file resolution mirrors inject-context.ts: flat
.claude/workflow/skill-shape-contract.md:28:The forked worker's context arrives through the handoff skill's single SKILL.md `!` line: `inject-context.ts` prints the handoff first, then the resolved route's subroutine documents and libraries into the fork (see Step 0 Library Discovery). Positional skills carry no `!` lines.
.claude/workflow/skill-shape-contract.md:79:Context delivery for `argument-kind: handoff` is the single SKILL.md `!` line running `.claude/skills/_shared/scripts/inject-context.ts <skill> $ARGUMENTS [route-name]` on the bare argument. The injector resolves the route (see Named Routes) and prints the handoff first, then principles, kit quickref and contracts, the route's libraries, and the route's subroutine documents into the fork. `argument-kind: positional` skills carry no `!` lines and read `$ARGUMENTS` in the body. A worker whose received context lacks the `<!-- BEGIN INJECTED LIBRARIES -->` block and whose invocation supplies a handoff path must run the injector itself before dispatching to any subroutine.
.claude/workflow/skill-shape-contract.md:103:An explicit `route-name` argument to `inject-context.ts` overrides this resolution for context printing; an override, `handoff.route`, or phase `route:` value naming no declared route is an error, never a silent `default`.
.claude/workflow/skill-shape-contract.md:164:Named routes describe the work and are authored per skill; they are not derived from blueprint phase scope or name. A blueprint phase names a route by name only, or nothing, which means `default`. The injector (`.claude/skills/_shared/scripts/inject-context.ts`) resolves the route in order: an explicit `route-name` argument, then the handoff's `blueprint`+`phase`(+`scope`) against the phase record's `route:` key, then `default`. It prints that route's subroutine documents. An explicit argument or phase `route:` value that names no declared route is an error, never a silent `default`.
.claude/workflow/orchestrator.md:9:The Skill lane is the framework skill envelope. `pretool-skill` normalizes the invocation, validates the handoff against the Skill-applicable enforcement rules, creates the declared output directories, and opens the handoff's path-scoped declared-output window. A handoff skill (`argument-kind: handoff`) runs in a fork whose single SKILL.md `!` line runs `inject-context.ts` on bare `$ARGUMENTS` to print the handoff first, then the resolved route's principles, libraries, and subroutine documents into context. A positional skill (`argument-kind: positional`) carries no `!` lines. `posttool-skill` records the log, runs verification gates, sets the checkpoint gate, and advances non-parallelizable phases; `parallelizable` and `repairs_with` phases close through `advance-phase.ts`. See [invoke-contract.md](./orchestrator/invoke-contract.md).
.claude/workflow/scripts/run-batch-lane-trace.ts:387:  const needle = '$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts';
.claude/workflow/scripts/run-batch-lane-trace.ts:388:  const replacement = consumer + '/.claude/skills/_shared/scripts/inject-context.ts';
.claude/workflow/scripts/run-effort-guard-live.ts:90:    '!`bun "__SCRATCH__/.claude/skills/_shared/scripts/inject-context.ts" ' + name + ' "$ARGUMENTS"`',
.claude/workflow/scripts/run-effort-guard-live.ts:97:  const needle = '$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts';
.claude/workflow/scripts/run-effort-guard-live.ts:98:  const replacement = scratch + '/.claude/skills/_shared/scripts/inject-context.ts';
.claude/hooks/tests/slot-render.test.ts:7:const script = path.join(repoRoot, '.claude/skills/_shared/scripts/inject-context.ts');
.claude/hooks/tests/slot-render.test.ts:114:  const inject = '!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" ' + name + ' "$ARGUMENTS"`';
.claude/workflow/scripts/lib/satellite-replay-consumer.ts:80:  const needle = '$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts';
.claude/workflow/scripts/lib/satellite-replay-consumer.ts:81:  const replacement = consumer + '/.claude/skills/_shared/scripts/inject-context.ts';
.claude/workflow/orchestrator/handoff-schema.md:100:- `inject-context.ts` (`.claude/skills/_shared/scripts/inject-context.ts`) runs from the `argument-kind: handoff` skill's single SKILL.md `!` line on the bare `$ARGUMENTS` inside the fork. It resolves the route — an explicit `route-name` argument, then `handoff.route`, then the handoff's `blueprint`+`phase`(+`scope`) against the phase record's `route:` key, then `default` — and prints the handoff first, then principles, kit quickref and contracts, the resolved route's `context_loading` libraries, and the route's subroutine documents into the worker's context. `argument-kind: positional` skills carry no `!` lines. It fails on a missing route, a missing listed file, or a malformed handoff file.
.claude/workflow/orchestrator/handoff-schema.md:310:`inject-context.ts` loads `context_loading.always` plus the `targets.subroutines[partition/name]` set for the resolved route entries, falling back to `targets.full` when no entries resolve. Library selection is contract-driven; the handoff carries no `libraries` field.
.claude/workflow/orchestrator/invoke-contract.md:129:The skill then runs in a fork. A handoff skill carries one SKILL.md `!` line running `inject-context.ts <skill> $ARGUMENTS [route-name]` on the bare argument, which prints the handoff first and then the principles, kit quickref and contracts, the route's libraries, and the route's subroutine documents into the fork's context. A positional skill carries no `!` lines and reads `$ARGUMENTS` in the body.
.claude/workflow/orchestrator/invoke-contract.md:148:Dispatch is route-based. The blueprint phase's `route:` key names the route; `inject-context.ts` resolves it against the skill's `routes:` frontmatter map and prints that route's subroutine documents into the fork. A phase without `route:` resolves the `default` route, which carries the whole-skill outcome path.
.claude/hooks/tests/satellite-replay-consumer.test.ts:38:const INJECTOR_NEEDLE = '$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts';
.claude/hooks/tests/satellite-replay-consumer.test.ts:140:  expect(skillMd).toContain(consumer.root + '/.claude/skills/_shared/scripts/inject-context.ts');
.claude/hooks/tests/inject-context.test.ts:2: * inject-context.ts Test
.claude/hooks/tests/inject-context.test.ts:22:const script = path.join(repoRoot, '.claude/skills/_shared/scripts/inject-context.ts');
.claude/hooks/tests/batch-lane-fixtures.test.ts:21:const injectContext = path.join(scriptsDir, 'inject-context.ts');
.claude/hooks/tests/direct-variant-route.test.ts:10: * - planner/finalize/rendered-variants stages render via inject-context.ts
.claude/hooks/tests/direct-variant-route.test.ts:12: * - slot stages render via inject-context.ts --render <slot> <handoff> with
.claude/hooks/tests/direct-variant-route.test.ts:25:const script = path.join(repoRoot, '.claude/skills/_shared/scripts/inject-context.ts');
.claude/hooks/tests/audit-routes.test.ts:4: * Renders test-audit-design-impeccable through the real inject-context.ts:
.claude/hooks/tests/audit-routes.test.ts:16:const script = path.join(repoRoot, '.claude/skills/_shared/scripts/inject-context.ts');
.claude/skills/_shared/scripts/make-batch-slots.sh:32:!\`bun "\$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" --render $member "\$ARGUMENTS"\`
.claude/skills/_shared/scripts/inject-context.ts:5:// Usage: bun .claude/skills/_shared/scripts/inject-context.ts <skill-name> <handoff-path> [route-name]
.claude/skills/_shared/scripts/inject-context.ts:6://        bun .claude/skills/_shared/scripts/inject-context.ts --render <slot-name> <handoff-path>
.claude/skills/_shared/scripts/inject-context.ts:266:    console.error('inject-context: usage: inject-context.ts --render <slot-name> <handoff-path>');
.claude/skills/_shared/scripts/inject-context.ts:272:    console.error('inject-context: usage: inject-context.ts <skill-name> <handoff-path> [route-name]');
.claude/skills/AREA.md:17:- `.claude/skills/_shared/scripts/inject-context.ts` runs from the `argument-kind: handoff` skill's single SKILL.md `!` line on bare `$ARGUMENTS` and prints the handoff first, then the dispatch context (principles, kit, route-mapped libraries, route subroutines, unit briefs) from the SKILL.md `routes:` and `batch.inject` maps; positional skills carry no `!` lines; `replay-injection.sh` reproduces a past handoff's injected prompt.
.claude/skills/_shared/subroutines/loading/kit-quickref.md:14:Default context loader for kit-based skills. Loads `kit/quickref.md` automatically. Required libraries are injected by the skill's SKILL.md `!` line running `inject-context.ts` against the skill's `context_loading` contract.
.claude/skills/write-satellite-content/test/batch-admission.test.ts:23:  ".claude/skills/_shared/scripts/inject-context.ts"
.claude/skills/write-satellite-content/test/batch-sentinel-instruction.test.ts:16:  ".claude/skills/_shared/scripts/inject-context.ts"
.claude/skills/dev-render-satellite/test/chrome-copy-e2e-run.ts:573:const INJECT = join(REPO, ".claude", "skills", "_shared", "scripts", "inject-context.ts");
.claude/skills/test-audit-satellite-network/test/run-fixtures.ts:2997:          resolve(repoRoot(), '.claude/skills/_shared/scripts/inject-context.ts'), 'test-rendered-satellite-batch', handoffFile
```

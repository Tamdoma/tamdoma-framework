# Review B: package-text-repeat

Date: 2026-11-03. Phase: check.review. Verdict: **fix**.

Base: `77206757568c265027fca044f970fc0e40d700df`.
Reviewed head: `2bcadfd79e65c428634aa3bb19c0ac2817360cc3`.

Read the brief, design, plan, implementation report, reference index, skills AREA, design skill and both package subroutines before judging the whole diff. No peer review was read and no implementation was changed.

## Fixes

### F1. Preserve HTML text boundaries when extracting sentences

Location: `.claude/skills/_shared/libraries/site-design.ts:916-926`, especially the replacement of every tag with a space at line 920.

The extractor joins separate labels and paragraphs into one sentence, while introducing spaces inside inline text. This breaks the outcomes explicitly named by brief criteria 1 and 2, so these are blocking criterion scenarios rather than a claim based only on a handcrafted source.

The real `check-site-design.ts --network` CLI was invoked on temporary networks copied from the committed homepage-chain packages, with their chrome text changed for the following cases:

| Criterion scenario | Chrome content | Expected | Observed |
| --- | --- | --- | --- |
| C1: repeated footer sentence | `<a>About</a><p>General education, not medical advice.</p>` on one site, `<a>Contact</a>` before the same paragraph on the other | Refuse both sites and name the shared sentence | Exit 0. The keys include the different preceding labels, so neither site is refused. |
| C2: shared short interface labels | Separate links `Home`, `About`, `Contact`, followed by a `Call now.` button on both sites | Accept | Exit 1 and repair requests for the fabricated sentence `Home About Contact Call now.` |
| C1: inline HTML ignored inside a sentence | `General education, not medical advice.` versus `General education, not medi<em>cal</em> advice.` | Refuse both sites | Exit 0. The latter key contains `medi cal`. |

Consequence today: the new closing pass can send clean packages into unnecessary repair and allow the repeated footer it was introduced to catch. These results directly contradict the shared published rule's claims about interface labels and inline HTML.

Repair the shared extractor so separate labels/blocks remain separate comparison candidates and inline markup preserves the underlying text. Keep normalization shared. Add a reproduction covering these criterion failures and show it red before the repair and green afterward. This changes no locked brief or design decision.

Trace, read back with `akrogon log`:

`check review-B-sentence-boundaries: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-spread/package-text-repeat/implementation/check-review-B-sentence-boundaries-1793714476681-3927293.log`

The diagnostic command exits 0 after printing each real CLI's expected and actual exit codes. Its exit is not a claim that these outcomes passed. Temporary networks were deleted in `finally` blocks. No repository code or test was mutated.

## Nits

### N1. Entity-encoded punctuation is not decoded

The same diagnostic also compared the footer's literal final `.` with `&#46;`. The encoded copy produced no sentence and the network passed. This is deferred because the only demonstrated source is the diagnostic input, with no saved designer package exhibiting this encoding. Evidence of a real package carrying an equivalent encoded sentence would promote it to a Fix. N1 is not an additional repair requirement.

## Verification and report assessment

- The report's `320ce3e8a93e114a387fcb2922a4c72dade62113` and the reviewed head have the identical tree `a7fb8326b99754f708d3be6ce860705485117afe`. The final commit adds trailers only. Evidence: `check review-B-tree-proof: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-spread/package-text-repeat/implementation/check-review-B-tree-proof-1793714545431-3976517.log`, read back with `akrogon log`.
- C1/C2/C3a planned command: `check network-text-repeat: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-spread/package-text-repeat/implementation/check-network-text-repeat-1793714356345-3783948.log`. Read back: 7 pass, including the actual request-to-prep handoff. The test file has not changed since its red-first commit. This run follows the final helper change, but its cases do not catch F1.
- C3b planned command: `check design-instructions: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-spread/package-text-repeat/implementation/check-design-instructions-1793714360897-3785258.log`. Read back: writer, repair and shared rule blocks agree. The skill places the pass after returned site dispatches and before phase completion, with refusal routed through prep.
- C3c planned command: `check site-design-chain: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-spread/package-text-repeat/implementation/check-site-design-chain-1793714360752-3784546.log`. Read back: 4 pass on the final implementation tree. The fixture stage invokes the real network CLI after its per-site checks.
- Configured checks: `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-spread/package-text-repeat/implementation/check-cheap-1793714349249-3762468.log`, read back. The final tree matches that verified implementation. No planned test or runner was skipped, filtered or disabled. No proof-command correction was recorded or needed.
- The report's original 125-test suite run preceded the final normalization-helper change. I closed that evidence gap by rerunning the configured `test:homepage-design` script after the required locked setup: `check review-B-homepage-current: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-spread/package-text-repeat/implementation/check-review-B-homepage-current-1793714538456-3964027.log`. Read back: 125 pass, 0 fail. This includes all 7 new tests on the reviewed head.
- Read back the planned red-first log `check network-text-repeat: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-spread/package-text-repeat/implementation/check-network-text-repeat-1793713873833-3632362.log`: 0 pass, 7 fail for absent network behavior. No existing test assertions or fixtures were removed or rewritten. `git diff --check` passed and the worktree is clean.

## Test-Change trailers

Listed from `77206757568c265027fca044f970fc0e40d700df..HEAD`, judged against `src/test-files.ts` in the installed akrogon repository:

```text
Test-Change: .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts chain-per-site-design-check now runs the real checker's --network pass; brief criterion 3 requires the fixture spine exercise it
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/README.md step description updated to name the network pass; brief criterion 3
```

Both paths match the `test` segment rule. Both citations match criterion 3. The runner adds the required network gate and the README describes that addition. Neither changes an existing expected result. The new network test file requires no old-file trailer.

## Documentation and operator actions

The changed skill, shared rule blocks, fixture README and blueprint describe the new behavior and routing. F1 is the concrete mismatch between those claims and the implementation. No AREA.md is changed, so no changed-area path listing applies. The normalization extraction preserves the existing public export and implementation without an import cycle. No lesson line is changed.

No operator action or live credential is needed. This review used local temporary packages only, with no model or external service calls.

## 2026-11-03 check.repair

Starting head: `2bcadfd79e65c428634aa3bb19c0ac2817360cc3`.
Repaired head: `dcf88a8b9add962337e908e3b5eadaef76eabb38`.

Both initial reviews were read. Each Fix has its own reproduction-test commit followed by its own product-fix commit. No existing expectation was corrected and no locked design decision changed.

### Review A F1: repaired

`17833df37cfa76ac09f1a47a8b96dc5df451c8a2` adds the reproduction: a saved manifest with an invalid font filename reaches the real network gate, whose output and written repair reason must retain `SITE_PACKAGE_FONT_NAME` as their rule. `e04e4885aaba2c5fcbfb0d0aed890bf77d231673` removes the extra manifest-rule prefix.

- Red, read back: `check repair-A-F1-red-final: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-spread/package-text-repeat/implementation/check-repair-A-F1-red-final-1793714725807-4092919.log`. The inner font rule exists, but is not the refusal's leading rule.
- Green, read back: `check repair-A-F1-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-spread/package-text-repeat/implementation/check-repair-A-F1-green-1793714733324-4102609.log`. Output and request reason agree on the original font rule.

### Review B F1: repaired

`fc94a4dcaf5b79a6e5baef7acb3587f7d89d3fbf` adds one reproduction covering the three reported criterion failures at the real network CLI. `dcf88a8b9add962337e908e3b5eadaef76eabb38` replaces tag-to-space substitution with the already-installed HTML parser's `structuredText` and splits its separate block lines independently. Inline text stays contiguous, and the existing shared sentence normalization remains unchanged.

- Red, read back: `check repair-B-F1-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-spread/package-text-repeat/implementation/check-repair-B-F1-red-1793714759548-4130476.log`. The three exits are `[0, 1, 0]` instead of `[1, 0, 1]`.
- Green, read back: `check repair-B-F1-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-spread/package-text-repeat/implementation/check-repair-B-F1-green-1793714774675-4148026.log`. The same cases now return `[1, 0, 1]` and refused sentences exclude the preceding labels.

The parser's structured text also decodes HTML entities, removing the cause of B N1 without a separate change or test. No reusable Nit from B's review remains open. A's nonblocking observations were not expanded into repairs.

### Current planned proofs

All proof invocations retain the plan's Bun command and arguments, with the configured locked setup run first. No proof command was corrected, no planned test was filtered, and no outside/model stage was invoked. Only the focused red/green reproduction runs used a name filter. Every local fixture uses the existing cleanup helper in `finally`.

- C1/C2/C3a: `check network-text-repeat: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-spread/package-text-repeat/implementation/check-network-text-repeat-1793714817789-4174643.log`, read back: 9 pass, including all 7 original planned tests written by A.
- C3b: `check design-instructions: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-spread/package-text-repeat/implementation/check-design-instructions-1793714816220-4174644.log`, read back: all shared rule blocks agree.
- C3c: `check site-design-chain: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-spread/package-text-repeat/implementation/check-site-design-chain-1793714818810-4174645.log`, read back: 4 pass, with the real network pass and renderer accepting the committed fixture packages.
- Homepage suite: `check repair-homepage-suite: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-spread/package-text-repeat/implementation/check-repair-homepage-suite-1793714857313-4183630.log`: 127 pass, 0 fail.
- `check repair-B-diff-check: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-spread/package-text-repeat/implementation/check-repair-B-diff-check-1793714838384-4183631.log`: the repair changes only the shared extractor, the one rule-prefix line and the two reproduction tests. `git diff --check` passes and the worktree is clean. Both test commits carry a `Test-Change` trailer citing their respective finding and source/criterion.

Nothing is handed to A and no operator action is open. The first merge move required a fresh receipt and left the phase unchanged. I ran `akrogon verify` on the committed repaired head: `verify leaf dcf88a8b9add962337e908e3b5eadaef76eabb38: green`. Its configured check is `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-spread/package-text-repeat/implementation/check-cheap-1793714914156-15713.log`, read back. No merge checks were run in this repair pass. The worktree remains clean.

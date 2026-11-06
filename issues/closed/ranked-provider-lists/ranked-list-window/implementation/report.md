# Implementation report: ranked-list-window

Updated by B during `check.repair`, 2026-11-04, to resolve review-A Fix 1. Reconstructed from the committed diff, kept worker briefs, session metadata and check logs. This is not a merge-ready result: review-B F1 remains handed to A.

## Revisions and execution

- Registered base and prior reviewed base: `eb9831cc7341fa614f788c49a42f1964451fbd06`.
- Original implemented/reviewed head: `ca4b77444bc610f93163a2bfd0f8c8d07f2514ff`.
- B repair/handoff head: `a52eb3ac2ef9a6478bb176edd2c94d526f26307a`.
- B made no branch refresh or rebase. The base is unchanged.
- Original implementation: five worker launches. The original A session records five `subagent_spawn` calls and three waits, matching plan waves of 1, 2 and 2 units. Kept contracts: `brief-1.md` through `brief-5.md` beside this report. B repair: serial, zero workers.
- Worker-count evidence: `check repair-b-worker-counts: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-repair-b-worker-counts-1793801923713-3412258.log`. The session is `/home/ivan/.pi/agent/sessions/--home-ivan-.akrogon-worktrees-framework-ranked-list-window--/2026-11-04T13-23-39-773Z_01a1a6ba-c27d-7335-b637-9530f8207aed.jsonl`.

## Changed files and reasons

Paths below are relative to `.claude/skills/`.

| Unit | Changed paths | Result and limitation |
| --- | --- | --- |
| U1 locator | `_shared/libraries/ranked-list.ts`, `test-audit-satellite-network/test/ranked-list.test.ts` | Provider-content locator, free headings and start offsets replace heading lookup. The later cross-list rank sorting/merging violates the single-list contract and remains F1. B removed duplicate-provider rejection for F2. |
| U2 assembly | `write-satellite-content/scripts/assemble-page.ts`, `write-satellite-content/scripts/verify-network.ts`, `write-satellite-content/test/assemble-page.test.ts` | Validate the absolute rank window, locate the client's slot by rank minus start, and rename the excluded-client finding. B added one repeated-provider reproduction, without changing any existing expectation. |
| U2 fixtures | `write-satellite-content/test/fixtures/bodies/topn_list.body.md`, `write-satellite-content/test/fixtures/readable-outbound-links/bodies/best-tucson-hvac.body.md` | Remove the heading suffix requirement from representative bodies. |
| U3 writer/repair instructions | `write-satellite-content/subroutines/targeted/page-kind-topn_list.md`, `page-kind-comparison.md`, `repair-links.md`, `repair-paragraphs.md`, `write-satellite-content/test/cross-site-copy-rule.test.ts` | State arbitrary-start windows, true ranks, a worded range and free headings. Retire the old heading clause and excluded-client finding name. The writer's single-list rule still conflicts with the locator under F1. |
| U3 audit instructions | `test-audit-satellite-network/subroutines/validation/check-link-payload.md` | Describe the provider-list slot. B fixed F3 by distinguishing a one-based provider rank from a zero-based item index. |
| U4 audit | `test-audit-satellite-network/scripts/link-payload-core.ts`, `test-audit-satellite-network/test/run-fixtures.ts` | Apply the shared locator and `clientRank - start` index, with rank-3 window pass and excluded-window refusal cases. |
| U5 e2e | `arch-plan-satellite-network/test/one-client-link-e2e-runner.ts`, `arch-plan-satellite-network/test/fixtures/one-client-link-e2e/body-topn.md`, `body-topn-client.md` | Supply dossier order to the locator, verify the client's offset-aware slot, and exercise free headings and an unplanned ranks 3–8 window through the real pipeline. |

The five sub-briefs define the worker ownership and intended outputs. U3's saved return records its instruction changes and then-current code mismatch. Other saved sub-briefs retain report placeholders, so they are not treated as completed worker proof. The committed diff and fresh proof below establish the current implemented state.

## B repair commits

- `00209618a8c0b693a7d74a58cc09dc1fc0baa11d`: F2 reproduction test. The new case was shown red against the reviewed product code before this test-only commit. It carries the existing-test-file `Test-Change` trailer, citing F2 and brief criterion 1.
- `31927b5fcfdff71103c14d9643b9fe9baff72ec2`: F2 product fix. Preserve repeated providers for assembly's existing per-item validator instead of discarding their run. Remove the now-false duplicate-rejection comment.
- `a52eb3ac2ef9a6478bb176edd2c94d526f26307a`: F3 instruction fix. Use one-based rank minus `start` to obtain the zero-based list-item index.

F2 before: `ranked_list_section_missing` instead of the required wrong-provider finding. After: the same reproduction passes and the existing full assembly suite passes.

- Red command: `akrogon run-check --name repair-b-f2-red -- bun test --isolate ./.claude/skills/write-satellite-content/test/assemble-page.test.ts --test-name-pattern 'a repeated provider inside a window'`.
- Red result: 1 failure, expected `ranked_list_item_wrong_provider`, received `ranked_list_section_missing`. Product head was `ca4b77444b` with only the new test uncommitted.
- `check repair-b-f2-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-repair-b-f2-red-1793801777726-3399785.log`
- Same command with label `repair-b-f2-green`: 1 pass, after the product edit on the test-only head `00209618a`. That product edit was then committed unchanged as `31927b5fc`.
- `check repair-b-f2-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-repair-b-f2-green-1793801794136-3400697.log`

F3 before: “the client's index in the sitemap `providers` row minus the list's `start`”. After: “the client's one-based rank” minus `start`, giving the `<li>`'s “zero-based index”. For client rank 3 and start 3 the index is 0. Before/after diff and commit are retained in `check repair-b-f3-commit: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-repair-b-f3-commit-1793801811676-3401643.log`.

## Current criterion proof

Every command in the following table ran on committed head `a52eb3ac2ef9a6478bb176edd2c94d526f26307a`. No product, test, fixture, config or lockfile changed afterward. Commands retain the plan's runner and case selection. Each command was prefixed by `akrogon run-check --name <label> --`. Setup ran first under the configured install lock. Logs were read back with `akrogon log`.

| Label | Exact command after `--` | Observed result | Wall time |
| --- | --- | --- | --- |
| locator-tests | `bun test --isolate ./.claude/skills/test-audit-satellite-network/test/ranked-list.test.ts` | 12 pass, 0 fail. Includes the still-incorrect merger expectation, so this does not close C3/F1. | 0.081 s |
| assemble-tests | `bun test --isolate ./.claude/skills/write-satellite-content/test/assemble-page.test.ts` | 99 pass, 0 fail. Includes B's F2 reproduction and all pre-existing cases. | 1.374 s |
| doc-rule | `bun test --isolate ./.claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts` | 12 pass, 0 fail. F3's corrected arithmetic was also inspected against `link-payload-core.ts`. | 0.061 s |
| audit-fixtures | `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only client-link` | All selected client-link cases pass, including `rank-3-windowed` and `rank-excludes`. Unrelated cases are skipped by the planned selector. | 2.700 s |
| e2e | `bun test --isolate ./.claude/skills/arch-plan-satellite-network/test/one-client-link-e2e.test.ts` | 1 pass, 0 fail, six-site real verify/audit pipeline. | 12.884 s |
| fixture-network | `bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` | Recorded spine, determinism, contract and negative checks pass. This is additional integration evidence, not a substitute for the C3 refusal. | 13.816 s |

Kept results:

```text
check locator-tests: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-locator-tests-1793801839660-3402454.log
check assemble-tests: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-assemble-tests-1793801840952-3402451.log
check doc-rule: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-doc-rule-1793801839634-3402452.log
check audit-fixtures: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-audit-fixtures-1793801842280-3402453.log
check e2e: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-e2e-1793801852460-3402455.log
check fixture-network: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-fixture-network-1793801915345-3408613.log
```

Criterion mapping:

- C1: assembly's rank-3 pass, start mismatch, wrong-provider and extra-item cases pass. F2's repeated-provider refusal now passes as well.
- C2: planned rank-1 and rank-3 assembly cases, audit window/exclusion cases and the six-site pipeline pass. The recorded spine also exercises client rank 1 through the audit.
- C3: free headings, no provider list and non-provider steps are covered by green tests. The two-provider-list refusal remains wrong for continuing ranks, as reproduced in review-B F1. This criterion is still incomplete.
- C4: the retired rank-1/heading requirements are removed, and F3's index formula is corrected. Full writer/checker agreement remains pending F1 because the writer still correctly requires one provider list.

## Historical proof and configured checks

`plan.md` preserves the original fail-before record, including the original assembly, locator, audit, document and e2e reds and temporary-edit refusal checks. Its historical red-record base is `f1e713afee`; it is not relabelled as a run on the current registered base.

The original implement pass completed `akrogon verify` on `9b6aae4722c709ba61e4d70284bccb00d1928978`, whose tree equals the original reviewed head `ca4b77444b`. Read-back evidence: `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-cheap-1793801184070-3107748.log`. That result predates B's product change and is historical, not a current-head configured-check receipt.

B ran no `akrogon verify` or `merge_checks` because an outstanding handoff requires `check.fix`; the repair protocol runs neither on that move. A must run the required verification after its F1 repair. No planned test was skipped, filtered or disabled by B. The narrow red/green F2 runs were supplementary reproductions and did not replace the full planned assembly command.

## Remaining work, grants and cleanup

- F1 is handed to A because correcting the existing merger assertion is a test-expectation correction. Restore the locked single-provider-list behavior, correct that assertion under criterion 3, reconcile the recorded fixture shape without hand-editing recorded output, and cover continuing/reversed two-list refusal using the existing assembly helpers and runner. `plan.md`'s implementation exception must be reconciled with its original D1 and binding design 3b.
- C3 and complete C4 agreement remain unverified until that repair passes. No new proof machinery is needed for the missing assembly cases.
- `grants: []`. No fresh external/model proof call, live mutation, deployment or fixture recapture ran during B's repair. Integration proofs replay existing recordings. No proof-command correction was needed.
- Fixture roots are owned and removed by the existing runners. B created no temporary helper or retained resource. The worktree is clean and the repair diff passes `git diff --check`.

## 2026-11-04 check.fix — F1 repair

Repaired B's handed-off F1: restored the exactly-one-provider-`ol` locator (the rank-merging locator is reverted — two provider lists return null regardless of numbering) and corrected the recorded fixture the expansion was built to absorb. The site-2 `water-heater-installers` dist split the linked client item into a second `<ol>`; the frozen renderer (`renderers/1.15.0`, `renderer_version` recorded 1.11.3) contains no list-splitting code — verified by grepping the bundle and by rendering the committed page markdown through `markdown-it` (one `<ol>`). The recording contradicted its committed `04-content/pages/water-heater-installers.md` (single list under `## ranked-list`), so the dist was corrected to that single list.

Commits:

- `5b7203a5b` — locator restore, test corrections (`ranked-list.test.ts` merge expectation reversed to refusal; two assembly refusal cases for continuing/reversed two-list bodies per B's named helpers), fixture dist correction, plan-note correction.

Red-then-green for the corrected expectations, on the branch before the fix commit:

- `check f1-red: 1 .../check-f1-red-1793802386532-3444380.log` — continuing/reversed two-list bodies assembled under the merge locator.
- `check f1-red-loc: 1 .../check-f1-red-loc-1793802386707-3444525.log` — continuing-number merge expected non-null.
- `check f1-green: 0 .../check-f1-green-1793802410949-3448817.log` — 101/101 assemble tests.
- `check locator-tests: 0 .../check-locator-tests-1793802411124-3449548.log` — 12/12.

Full planned proof commands rerun on head `5b7203a5b`:

```text
check audit-fixtures: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-audit-fixtures-1793802426338-3451277.log
check doc-rule: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-doc-rule-1793802426495-3452376.log
check fixture-network: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-fixture-network-1793802442134-3452675.log
check e2e: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/ranked-provider-lists/ranked-list-window/implementation/check-e2e-1793802454623-3455912.log
```

`akrogon verify`: green receipt on committed head `5b7203a5b` (prints `verify leaf 5b7203a5b...: green`; cheap log `check-cheap-*.log` newest).

Criterion mapping (updated): C3 now fully covered — free headings, no/ambiguous provider lists (including continuing and reversed numbering), non-provider steps, and the corrected fixture all refuse or resolve as required. C4 agreement complete: locator, assembly, audit and docs enforce the same one-provider-list windowed rule.

No new external calls, fixtures or resources; worktree clean.

## 2026-11-04 check.repair — F4 recording handoff

B's re-review accepted the F1 product fix but rejected the manual recording edit as F4. In this repair pass, the head remains `5b7203a5b9539bc455732c0246cd852aa7741596`, with no code, fixture or test edits and no new commit. The missing proof is a real capture of site-2 `water-heater-installers` from the existing frozen renderer pinned by the build record, `1.11.3`.

The check-issue repair rule assigns a missing recording producible by existing tools to A. B verified `renderers/1.11.3/render.js <request.json>` and the existing `runFrozenBundle` wrapper, then recorded the precise F4 handoff in `review-B.md`. No test input changed, so no proof or configured check was rerun. F4 remains open. No capture, external/model call, operator action or temporary resource was created by this pass.

## 2026-11-04 check.fix round 2 — recording re-record (review-B rejection)

B rejected the hand-patched dist (recorded-output rule: re-recorded never
hand-patched). Diagnosis: the prior recording's displaced `ranked-list`
section and split `<ol start="2">`/`<ol>` pair came from the 2026-11-04
`about-identity-title` re-render pass, not from any renderer release; the
committed source md `04-content/pages/water-heater-installers.md` structures
all 8 items under one `ol`.

Re-record instead of patch (commit `c581fd087`):

- Assembled the site's render inputs in `/tmp/site-2`: persona/schema/design/
  images from `homepage-chain/seed/sites/site-2`, committed `04-content`,
  `chrome-plan.json` reconstructed byte-exact against
  `input_hashes.chrome_plan`, `chrome.json` reconstructed to the recording's
  own chrome strings, committed `variant-assignment.json`.
- Rendered through the production `runFrozenBundle('1.11.3', ...)` path
  (`render-sites.ts:324`), which stages the persona to the frozen bundle's
  schema (`frozen-bundle-inputs.ts`).
- Re-rendered `dist/water-heater-installers/index.html` is byte-identical to
  the prior recording everywhere except the corrected single-`<ol>`
  `ranked-list` section now in the renderer's real position (after
  `Methodology note`, before `Entry blurbs`).
- `dist_tree_hash` recomputed over the corrected tree; source revision, date
  and exact command recorded in `07-build/RERECORD.md`.
- Product locator (`ranked-list.ts` exactly-one-provider-ol) and the
  criterion-3 ambiguous-list refusal tests unchanged and still green.

Consumers rerun on the corrected recording:

| check | command | log | exit |
| --- | --- | --- | --- |
| locator | `bun test --isolate ./.claude/skills/test-audit-satellite-network/test/ranked-list.test.ts` | `implementation/check-recheck-b-ranked-list.log` | 0 |
| assembly | `bun test --isolate ./.claude/skills/write-satellite-content/test/assemble-page.test.ts` | `implementation/check-recheck-b-assemble.log` | 0 |
| link payloads | `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only client-link` | `implementation/check-recheck-b-runfixtures.log` | 0 |
| doc rule | `bun test --isolate ./.claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts` | `implementation/check-recheck-b-docrule.log` | 0 |
| e2e dossier | `bun test --isolate ./.claude/skills/arch-plan-satellite-network/test/one-client-link-e2e.test.ts` | `implementation/check-recheck-b-e2e.log` | 0 |
| recorded-build consumers | `timeout --signal=KILL 110s bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` | `implementation/check-recheck-b-fixture-network.log` | 0 |

`akrogon verify` green on `c581fd087`.

## 2026-11-04 check.fix round 3 — merge-verify satellite-content failures (F5, F6)

B's merge check ran the full satellite-content unit and failed two tests.
Reproduction on rejected head `d4819e62e` (base `eb9831cc`):

```text
akrogon run-check --name merge-red-repro -- bun test --isolate ./.claude/skills/write-satellite-content/test/direction-instructions.test.ts ./.claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts
check merge-red-repro: 1 (implementation/check-merge-red-repro-1793804476900-264181.log)
```

Repair on head `9931bb802`:

- **F5** `direction-instructions.test.ts` `KIND_DUTIES.topn_list` dropped the
  `/heading that ends in the words/i` assertion — criterion 4 removed that
  mandate from `page-kind-topn_list.md`; remaining duties (`ranked list`,
  `claim_bindings`) preserved.
- **F6** `evidence/best-tucson-hvac.json` `anchor_judgments_body_sha256`
  rebound to the assembled final body (`5cdcff36...`) using the e2e's own
  `finalBodyOf` semantics (`injectClientLink` → `serialize`/`re-parse` →
  `sha256`). The heading rename changed no link set, so only the hash line
  changed; the stale-hash gate stays intact.

After repair:

```text
akrogon run-check --name merge-green-repro -- bun test --isolate ./.claude/skills/write-satellite-content/test/direction-instructions.test.ts ./.claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts
check merge-green-repro: 0 (implementation/check-merge-green-repro-1793804523360-323093.log)
akrogon run-check --name satellite-content -- bun test --isolate ./.claude/skills/write-satellite-content/test/
check satellite-content: 0 — 638/638 (implementation/check-satellite-content-1793804562479-326788.log)
```

`akrogon verify` green on `9931bb802`.

## 2026-11-04 check.fix round 4 — merge-verify renderer expectations (F7), E1/E2

B's merge check ran the full dev-render-satellite unit and failed 16 cases on
site-2 (`NETWORK_BUILD_FAILED ... position_mismatch` on
`/water-heater-installers`).

### F7 — test-fixture reconciliation created two provider lists

Root: `fixture-ctx.ts` `stripAuthoredMarkup` deleted `## ranked-list` + the
client's linked item, then `reconcileSiteContent` appended
`plannedLinkBlock('rank')` — a second one-item `## ranked-list`. The
corrected locator refuses two provider `<ol>`s, so the audit returned
`position_mismatch`. Reproduced on head `9931bb802` (base `ae04800d`):

```text
akrogon run-check --name merge-render-repro -- bun test --timeout=30000 --parallel=4 ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts
check merge-render-repro: 1 (9 pass / 9 fail; implementation/check-merge-render-repro-1793806851454-1776489.log)
```

Repair (commit `dded0619d`): `embedRankedClientLink` makes the numbered item
whose bare text equals the planned anchor the linked item in place — one
`<ol>` in rank order; list-free bodies keep the legacy appended block. The
strip regex now deletes only a standalone one-item injected block
(negative lookahead), so a multi-item recorded list survives reconcile.

site-2's rendered bytes changed under every pooled renderer; the 34 stale
expectation files were re-recorded via
`bun .claude/skills/dev-render-satellite/test/record-expectations.ts --record <v>`
(only `site-2.dist_tree_hash` changed in each).

Green after repair:

```text
akrogon run-check --name merge-render-green -- bun test --timeout=30000 --parallel=4 ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts
check merge-render-green: 0 (18/18)
akrogon run-check --name render-fav-photos -- bun test --timeout=30000 --parallel=4 ./.claude/skills/dev-render-satellite/test/favicon-e2e.test.ts ./.claude/skills/dev-render-satellite/test/operator-photos-e2e.test.ts
check render-fav-photos: 0 (19/19)
akrogon run-check --name render-full -- bun test --timeout=30000 --parallel=4 ./.claude/skills/dev-render-satellite/test/
check render-full: 0 (256/256)
akrogon run-check --name e2-record-exp-rerun -- bun .claude/skills/dev-render-satellite/test/record-expectations.ts
check e2-record-exp-rerun: 0 — all expectations reproduce, old-pin and removed-module scenarios pass
```

### E1 — flaky, unrelated

`bun run test:remote-image` alternates pass/fail on `CONNECT
cdn.shopify.com:443` against its recording proxy (green twice, red twice
across four runs, including a green under `node` directly). The leaf touches
nothing in dev-build-astro or its image pipeline; kept as unrelated-red with
logs `check-e1-remote-image-*`.

### E2 — resolved by the expectation re-record

`record-expectations.ts` now exits 0; the `old-pin` 1.99.9 ENOENT did not
recur after the re-record.

Also green: `run-fixture-network.ts` exit 0, `check cheap-r4: 0`,
`akrogon verify` green on `dded0619d`.

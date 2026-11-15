# Report: parity-test-fold

Serial-solo implementation, one unit (U1). Base `cafcde718c1a720e4d0799a8ab7acd3e7d9ed8f7`, head `7f3397faca4aaa8c03b08188285e4164d5050610`. No refresh moved the branch (already on current origin/main at implement start).

## Changed files

- `.claude/workspaces/seo/satellite-network/test/body-binding.test.ts` (commit `7f3397faca`): deleted the test `assembled pages and evidence drafts are byte-identical to the pre-extraction assembler`, helpers `parityInputs`, `writeParityContent`, `writeParityPage`, `interface ParityInputs`, and the now-unreferenced `import * as os`, `spawnSync` import and `REPO` constant (each referenced only by the deleted test — grep post-delete shows none remain). Kept per D5: `BRIEF_DIRECTION`, `boundHash`, `writePage`, `writeManifest`, `judgmentsFor`, `existsSyncPage`, and the real-assemble acceptance test in the same describe. −244 lines.
- `.claude/skills/write-satellite-content/test/assemble-page.test.ts` (commit `68df4b70d`, landed at plan.synthesis): the (c) survivor `body-position client link replaces the sentinel and stays judged` binds its draft to a literal expected final body and asserts `page.body).toBe(finalBody)` (D4).
- No product-code edits are committed. Plant edits below were applied, proven, and reverted in the working tree only.

## Criterion 1 — three plants, each red on a named test, green after removal

All plants ran serially in this worktree, none committed. Each pair below is implement-pass evidence on head `68df4b70d` (plants) and `7f3397faca` unaffected.

### Plant (a) — wrong written body

- Plant: `assemble-page.ts` `atomicWrite(pagePath, serializeMarkdownDocument(frontmatter, finalBody.replace('shutoff', 'valve')))` — wrong page bytes under a correctly stamped hash.
- Red test: `AC5.2 clean assembly writes contract output > exits 0, prints ASSEMBLY_OK, and writes page plus evidence`.
- Output (from `implementation/check-impl-plant-a-1794602344166-3377737.log`, `check impl-plant-a: 1`): `(fail) … exits 0, prints ASSEMBLY_OK, and writes page plus evidence` — diff `- Crews photograph each shutoff before work begins. / + Crews photograph each valve before work begins.` at `expect(page.body).toBe(finalBody)`.
- Green after removal: `check impl-plant-a-green: 0` (`check-impl-plant-a-green-1794602348311-3378425.log`).

### Plant (b) — old URL restored on the swap path

- Plant: `assemble-page.ts` after `finalBodyFor`, `finalBody = swaps.reduce((body, swap) => body.split(swap.dilutorUrl).join(swap.replaceUrl), result.final_body)` — each applied `replace_url` written back over its `dilutor_url` in the emitted body.
- Red test: `AC5.6 swap-repair assembly > a clean swap repair writes the retargeted body verbatim`.
- Output (from `implementation/check-impl-plant-b-1794602352708-3378876.log`, `check impl-plant-b: 1`): `(fail) … a clean swap repair writes the retargeted body verbatim` — `expect(res.exit).toBe(0)` received 1 (`anchor_judgment_body_mismatch`: the old-URL body no longer hashes to the draft bound to the new URL).
- Green after removal: `check impl-plant-b-green: 0` (`check-impl-plant-b-green-1794602356874-3379861.log`).

### Plant (c) — wrong client-link placement

- Plant: `content-weaver-contract.ts` `injectClientLink` emits `clientLinkSource(link) + ' ' + BODY_LINK_SENTINEL` — link placed at the right text but the sentinel retained, so the emitted body leaves the judged contract.
- Red test: `AC5.2 clean assembly writes contract output > body-position client link replaces the sentinel and stays judged`.
- Output (from `implementation/check-impl-plant-c-1794602360283-3380275.log`, `check impl-plant-c: 1`): `(fail) … body-position client link replaces the sentinel and stays judged` — `expect(res.exit).toBe(0)` received 1 (`anchor_judgment_body_mismatch`).
- Green after removal: `check impl-plant-c-green: 0` (`check-impl-plant-c-green-1794602363679-3380548.log`).
- Independence proof (planning): the pre-rewrite version of this test stayed green under the same plant because `expectedFinalBody` computed the draft through the planted injector — `check-plant-c-old-test-1794602223384-3333243.log` exit 0 vs the rewritten test's exit 1 in `check-plant-c-placement-…`.

## Criterion 2 — hand-written expected body for the (c) survivor

Proven by the committed test itself (`68df4b70d`): literal `finalBody` and `toBe`, verified green by `check impl-plant-c-green: 0` and `post-edit-assemble` (130/130), and by the plant (c) pair above — red with the plant, green without, where the injector-shared version never went red.

## Criterion 3 — parity test and only-used helpers gone; no worktree or `c13538d8c`; survivor stays

- `grep -n 'worktree\|c13538d8c\|parityInputs\|writeParityContent\|writeParityPage' .claude/workspaces/seo/satellite-network/test/body-binding.test.ts` → no output (ran post-delete).
- `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/` → `check impl-satellite-network: 0`, 202 pass / 0 fail across 37 files in 272.87 s (`check-impl-satellite-network-1794602979399-3659595.log`) — the `test:satellite-network` body, green with the survivor `the check accepts the page the real assemble just wrote` passing and no git worktree anywhere in the run.
- Sibling suite (changed-file rule, changed-halt-message lesson): `bun run test:satellite-content` → `check impl-satellite-content: 0`, 914 pass / 0 fail in 24.96 s (`check-impl-satellite-content-1794603007906-3767641.log`).

## Commands run

| Command | Result | Log |
|---|---|---|
| `bun test --isolate ./.claude/skills/write-satellite-content/test/assemble-page.test.ts -t '<test>'` ×6 (plant pairs) | 3 red + 3 green as above | `check-impl-plant-*` |
| `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/` | pass, 202/0, 272.87 s wall | `check-impl-satellite-network-…` |
| `bun run test:satellite-content` | pass, 914/0, 24.96 s wall | `check-impl-satellite-content-…` |
| `akrogon verify` on `7f3397faca` | `verify leaf 7f3397faca…: green` | verify receipt |

Wall-time record (commands sized minutes+): the satellite-network suite ran 272.87 s on the second attempt; its first attempt was killed by the seat's 300 s tool timeout mid-suite with no `check` line — recovered per the run-check rule in `implementation/cleared-7db3f8c3-a45b-48bd-935e-76f3b2cb6065.md` (no process or temp residue; rerun green). `akrogon verify` ran to a green receipt.

## Docs

No agent or human doc affected: planning grep found no doc naming the deleted test, its helpers, or `c13538d8c`; the deletion changes no surface any doc describes.

## Limitations

- The old-copy comparison's broad whole-output check on its two sample inputs is gone by design (Taken 6a option text); coverage for the three named defect classes rests on the surviving named tests shown above.
- `test:satellite-network` remains a ~4.5-minute suite.

# Review B: contact-form-copy

Date: 2026-10-26
Phase: check.review (initial, blind)
Base: `8d9d17959ff175d738886fcc161265f53d9d2cd7`
Reviewed head: `142f61e9e6a3bc75c9e0b5a97a49987c3348ecd8`
Verdict: **ready**

## Findings

No Fixes, Nits, unresolved questions or operator actions.

The four-file diff matches the brief, locked design and plan. The writer requires only the invitation, removes the instruction claiming messages cannot be sent, and removes its validation bullet. The complete no-invented-contact rule is byte-identical. The fixture now requires only `invitation`; its schema validation remains covered. Optional contact sections, thank-you expectations and the form-name exclusion remain unchanged. `prepare-briefs.ts` is unchanged and emits schema-validated brief fields rather than section instructions.

The real writer path is `write-satellite-batch`'s `contact` mapping to `targeted/page-kind-contact`, followed by `context-build.ts` reading and splicing the template verbatim. The criterion test runs the existing fixture-network producers and prep, checks emitted contact briefs, takes a real contact work item, and invokes the actual context CLI. It does not mock the changed instruction or its consumer.

Read the reference index, skills AREA, content and batch SKILL pages, contact template, quickref and review-copy lane. The changed documented behavior is confined to the edited contact template. Other pointers and generic section requirements remain accurate. No AREA.md, lesson, runner configuration or unrelated product change is in the diff. Form markup and recorded model output remain outside this leaf as the locked design specifies. No model or external service proof is required or claimed, and no grants were used.

## Verification

Read the retained logs with `akrogon log`; existing evidence covers the unchanged reviewed head, so no test rerun was needed.

| Evidence | Result |
|---|---|
| `check contact-anatomy: 1 issues/open/satellite-generated-design/contact-form-copy/implementation/check-contact-anatomy-1793032561462-2361378.log` | Before product edits: 60 pass, 2 fail. Failures identify the old `reach-note` anatomy and no-reply writer instruction. |
| `check contact-no-reply: 1 issues/open/satellite-generated-design/contact-form-copy/implementation/check-contact-no-reply-1793032566289-2361891.log` | Before product edits: real prep succeeds, then the injected contact template fails the no-reply absence assertion. |
| `check contact-anatomy: 0 issues/open/satellite-generated-design/contact-form-copy/implementation/check-contact-anatomy-1793032616164-2364892.log` | After product edits: 62 pass, 0 fail, including schema validation and the preserved contact-detail rule. |
| `check contact-no-reply: 0 issues/open/satellite-generated-design/contact-form-copy/implementation/check-contact-no-reply-1793032618487-2364998.log` | After product edits: 1 pass, 0 fail, 12 assertions through prep and injection. |
| `check satellite-content: 0 issues/open/satellite-generated-design/contact-form-copy/implementation/check-satellite-content-1793032630838-2365708.log` | 391 pass, 0 fail across 26 files, including the new test. |
| `check cheap: 0 issues/open/satellite-generated-design/contact-form-copy/implementation/check-cheap-1793032649130-2366967.log` | Required checks passed through the reported `akrogon verify` on the reviewed head. |
| `check review-b-byte-proof-current: 0 issues/open/satellite-generated-design/contact-form-copy/implementation/check-review-b-byte-proof-current-1793032801241-2386275.log` | Independently compared the complete writer edit against D1, confirmed the full contact-detail rule and prep file unchanged, and confirmed a clean worktree. |

Both proof tests were committed at `ef7a673e0520f2dfd8b08d47a1d714d6f92d383d` before product commit `142f61e9e6a3bc75c9e0b5a97a49987c3348ecd8`. Green proofs run after that product commit, with no later test, helper or fixture change. No planned case or configured check was skipped or disabled.

The report's `./` prefix corrects Bun's file-path selection without changing the selected files, cases or assertions. Its discarded-run explanation supplies the reason; the retained red and green logs show the same named cases, including the deliberate failure on the old instruction. This satisfies the proof-command equivalence guard without weakening the criterion.

The first `review-b-byte-proof` log is empty because run-check did not forward the here-document. It is discarded; the `python3 -c` invocation in `review-b-byte-proof-current` executed and printed the asserted result.

## Test-Change trailers

All trailers in `8d9d17959ff175d738886fcc161265f53d9d2cd7..HEAD`:

- `142f61e9e`: `Test-Change: .claude/skills/write-satellite-content/test/fixtures/page-kind-anatomies.example.json contact required_sections drops reach-note to match the removed writer part (contact-form-copy done-criterion 1)`
- `ef7a673e0`: `Test-Change: .claude/skills/write-satellite-content/test/content-weaver-contract.test.ts asserts contact required_sections ["invitation"] and adds contact subroutine no-reply absence plus no-invented-contact presence asserts — the criterion's instruction surface; red now because the part still exists, no expectation weakened beyond the intentionally removed part`
- `ef7a673e0`: `Test-Change: .claude/skills/write-satellite-content/test/contact-no-reply.test.ts is new: fixture-network contact briefs and injected contact subroutine carry no no-reply part — the criterion's script-boundary proof`

The path rule in `src/test-files.ts` covers the changed existing test and fixture through their `test`/`fixtures` segments. Their expectation changes are directly authorized by brief criterion 1 and plan D2/D3. The new-file trailer is extra provenance. No unrelated regression expectation was removed or weakened.

## Merge attempt: 2026-10-26

Attempt: `77bf15cd-0151-4803-926f-cff83ac57f53`, handed over with `wake=red`.
Recorded rebase target (`batch.built_on`): `8d9d17959ff175d738886fcc161265f53d9d2cd7`.
Reviewed, applied and tested head: `142f61e9e6a3bc75c9e0b5a97a49987c3348ecd8`.
The worktree is clean and unchanged. No fetch, rebase, repair commit or push was performed.

### Initial red

Run `641b90e5-08c1-472c-8998-30bc99b7c8a6`: setup passed, merge command `bun run framework:verify` exited 1.
Evidence: `check verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-generated-design/contact-form-copy/implementation/check-verify-1793033096774-2388666.log`, read with `akrogon log`.

The actual failing child was `bun .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts --self-test` (`test:variant-parity`). Output:

```text
[FAIL] forced-fallback:scenario:cards/card-reveal — opacity end: expected 1, got 0
[FAIL] fixture plain-css: expected pass, failures: forced-fallback:scenario:cards/card-reveal
test:variant-parity | Exited with code 1
```

The remote-image `CONNECT cdn.shopify.com:443` error is an expected negative control, not another failed unit. Its parent asserts the child exits 1, reports `remote-image proxy control: attempted fetch rejected`, and the subsequent real fixture reports all assertions passed.

### Required unchanged-head retry

Ran exactly `akrogon verify --attempt 77bf15cd-0151-4803-926f-cff83ac57f53`, exit 1. Receipt run `37a7531d-fe4d-4b43-96d5-e3cdd0be1914`: same target/head, setup passed, merge command `bun run framework:verify` exited 1.
Evidence: `check verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-generated-design/contact-form-copy/implementation/check-verify-1793033492107-2616757.log`, read with `akrogon log`.

The original `plain-css` case passes on retry, so that unit is inconsistent. The retry instead fails `test:sb-hero-first-paint`, whose exact command is `node .claude/skills/dev-build-astro/test/hero-first-paint/run.js`:

```text
[PASS] fixture plain-css
[FAIL] gate case hidden-scroll-io: missing finding /hidden-scroll-io 412x823 reveal :: FIRST_PAINT_HIDDEN:/hidden-scroll-io:1440x900:BODY > P.reveal:opacity:0 rule on BODY > P.reveal
test:sb-hero-first-paint | Exited with code 1
```

Both failing units live under `dev-build-astro`; the leaf changes only the contact instruction and its content tests/fixture. No changed runner, browser code, Astro input or dependency provides a plausible causal path from this diff. The logs show actual named cases running, not setup failures. This supports a retry and baseline comparison, not a product repair or an expectation change at merge.

### Known-red comparison and disposition

Ran exactly `akrogon verify --attempt 77bf15cd-0151-4803-926f-cff83ac57f53 --known-red`, exit 1: `verify known-red 142f61e9e6a3bc75c9e0b5a97a49987c3348ecd8: fail`.

Comparison receipt `ed67df25-2967-4f51-a83e-e946602d1050` compares retry `37a7531d-fe4d-4b43-96d5-e3cdd0be1914` with base `8d9d17959ff175d738886fcc161265f53d9d2cd7`. It reuses green base receipt `dfb460ca-b64e-42e3-bb9b-203134e02499` for the identical command `bun run framework:verify`:
`/home/ivan/Work/infra/tamdoma/framework/issues/open/check-speedups/playback-pause-wait/implementation/check-verify-1792962516067-1434740.log` (exit 0).

Read that base log with `akrogon log`: it contains `[PASS] gate case hidden-scroll-io`, `[PASS] fixture plain-css`, and completion of the first-paint runner. The retry's failing case does not fail on the recorded base. The comparison therefore cannot authorize merging as known-red. No green merge receipt exists for this head.

Receipt evidence, read back with `akrogon log`: `check merge-b-attempt-receipts: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-generated-design/contact-form-copy/implementation/check-merge-b-attempt-receipts-1793033513966-2824028.log`.
Exact narrow command and unchanged-head evidence, also read back: `check merge-b-narrow-command: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-generated-design/contact-form-copy/implementation/check-merge-b-narrow-command-1793033529022-2825164.log`.

Hand off to A through `check.fix`, as required after the failed comparison. Reproduce the rejected head's first-paint failure through `akrogon run-check --name merge-first-paint-repro -- node .claude/skills/dev-build-astro/test/hero-first-paint/run.js`, preserving its exit status. The original animation failure's narrow command is `bun .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts --self-test`. Neither is a request to change an expectation or weaken a check. Record the cause and current proof, then follow the repair workflow. Do not substitute another whole-suite run for the narrow reproduction.

## Re-check after check.fix: 2026-10-26

Verdict: **ready**. No new Fixes, Nits or operator actions.

Prior reviewed and rejected head: `142f61e9e6a3bc75c9e0b5a97a49987c3348ecd8`.
Handed-off head: `142f61e9e6a3bc75c9e0b5a97a49987c3348ecd8`.
Prior and handed-off base: `8d9d17959ff175d738886fcc161265f53d9d2cd7`.

Independently ran `git range-diff 8d9d17959ff175d738886fcc161265f53d9d2cd7..142f61e9e6a3bc75c9e0b5a97a49987c3348ecd8 8d9d17959ff175d738886fcc161265f53d9d2cd7..HEAD` after the report's no-op fetch/rebase. Both commits are identical (`=`); the repair diff is empty and the worktree is clean. Evidence, read back with `akrogon log`: `check recheck-b-scope: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-generated-design/contact-form-copy/implementation/check-recheck-b-scope-1793033801915-2850394.log`.

The report now records the rejected full command, failing cases, base/head, exact narrow rerun commands and arguments, unchanged rerun base/head, and green results. Read all four current proof logs with `akrogon log`:

| Evidence | Result |
|---|---|
| `check merge-first-paint-repro: 0 issues/open/satellite-generated-design/contact-form-copy/implementation/check-merge-first-paint-repro-1793033660424-2830747.log` | `node .claude/skills/dev-build-astro/test/hero-first-paint/run.js` passes, including `hidden-scroll-io`, real Astro build and gate negative cases. |
| `check merge-variant-parity-repro: 0 issues/open/satellite-generated-design/contact-form-copy/implementation/check-merge-variant-parity-repro-1793033720365-2836184.log` | `bun .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts --self-test` passes `plain-css`, native and fallback `card-reveal`, and all expected-failure fixtures. |
| `check contact-anatomy: 0 issues/open/satellite-generated-design/contact-form-copy/implementation/check-contact-anatomy-1793033729751-2843896.log` | 62 pass, 0 fail, including schema validation and preserved contact-detail rule. |
| `check contact-no-reply: 0 issues/open/satellite-generated-design/contact-form-copy/implementation/check-contact-no-reply-1793033730767-2843968.log` | Real fixture prep and contact context injection: 1 pass, 0 fail, 12 assertions. |

The first-paint unit is **inconsistent** between rejected run `37a7531d` (`check-verify-1793033492107-2616757.log`, failed `hidden-scroll-io`, recorded above) and the green narrow reproduction. The parity unit is **inconsistent** between rejected run `641b90e5` (`check-verify-1793033096774-2388666.log`, failed fallback `card-reveal`, recorded above) and its green narrow reproduction, and it already passed during full retry `37a7531d`. There is no product repair or proof-command correction, so no red-before-repair reproduction requirement applies. These runs establish inconsistent behavior; they do not establish a specific timing root cause.

Confirmed leaf receipt `90553633-fb7a-46c3-827a-63a38271b6a2`: setup 0, `cheap` command `bun run framework:verify:cheap` exit 0, same reviewed SHA and tree `17d1823b9ede97c8071f549cff328d1d956954ab`. Its retained log is `check cheap: 0 issues/open/satellite-generated-design/contact-form-copy/implementation/check-cheap-1793032649130-2366967.log`, previously read in this review. Receipt evidence, read back: `check recheck-b-receipt: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-generated-design/contact-form-copy/implementation/check-recheck-b-receipt-1793033815192-2851609.log`. Reusing the receipt is valid because code, configuration and integration inputs are unchanged.

The original criterion remains satisfied. No documented behavior changed in check.fix, and there are no new AREA or lesson changes. No tests, helpers, fixtures, expectations or runner settings changed, were skipped or disabled. The three `Test-Change:` trailers listed in the initial review remain the complete list in base..HEAD, with the same accepted sources; no new trailer is required.

No further tests were rerun during this re-check because A's retained current runs cover the unchanged head. Returning to merge requests a fresh full merge verification. The narrow green runs do not replace that required merge receipt.

# Review B: strategy-output-relocation

Verdict: fix

Base: `e9b0104bd61490c3cbe5abf4145e93412c3bdc58`
Reviewed head: `469f9368eaf710f7bf526754ba327aba738e0290`
Phase: initial check.review. Debate is off, so no B positions or rebuttal exist. Peer review was not read.

## Findings

### F1 — Fix: path binding and handoff client use different precedence

Location: `.claude/hooks/infrastructure/handoff-resolver.ts:284-288` and `resolveImmediateEntry`.

Realistic source: the documented resolver command accepts both `--existing-handoff` and `--overlay`. A resumed distill handoff preserves `inputs.client_slug: acme`, while an overlay supplies `client_slug: globex-corp`. `handoff-drafting.md` explicitly gives existing handoff values first precedence. The new strategy binding instead picks the overlay first. This is a supported handoff revision flow, not an attacker-only or malformed-input case.

Trace: reviewed the real extension via `readExtensionRegistry(process.cwd())`, took `journey-strategy-distill.inputs` unchanged, loaded its real manifest with `getSkillInputs(phase.skill)`, and called `draft` with workspace `website`, scope `distill`, existing inputs `{ scope: "distill", client_slug: "acme" }`, and overlay inputs `{ client_slug: "globex-corp" }`. No strategy path was fabricated. The resolver returned:

```json
{
  "status": "RESOLVED",
  "inputs": {
    "strategy_output_path": ".spec/workspaces/website/deliverables/audit/journey-strategy/globex-corp/distilled/",
    "scope": "distill",
    "client_slug": "acme"
  }
}
```

The resolved client field names `existing_handoff` as its source. The distill skill defaults `run_path` from that client, so it reads Acme's audit and writes Acme's consumables into Globex's folder. This can overwrite or misattribute another client's strategy today.

Contract hit: the design requires binding to the run's client before dispatch, and `handoff-drafting.md` requires existing-handoff precedence. D3's planned overlay-first client selection conflicts with that live contract. AC1's same-client agreement does not cover conflicting accepted sources. Current tests pass because they provide only top-level `clientSlug` and never exercise real handoff client precedence.

Required repair: derive path binding from the effective client selected by the handoff resolver, or reject conflicting client sources before returning a dispatchable handoff. Add a regression using existing handoff plus overlay that would catch this mismatch.

### F2 — Fix: an unused phase template blocks a concrete overlay path

Location: `.claude/hooks/infrastructure/handoff-resolver.ts:992`, before overlay application at `1011`.

Realistic source: extension-composition.md merges the real `information-architecture` contribution into phase inputs. An orchestrator can pass the already resolved producer path through the documented overlay lane without a separate `client_slug` input on `arch-create-ia`. The guide gives an explicit overlay precedence over defaults, and the extension only contributes `strategy_path` to this consumer.

Trace: loaded the real extension's `information-architecture` contribution and real `arch-create-ia` manifest, then called `draft` with workspace `website`, those contribution inputs as `phaseInputs`, and overlay inputs:

```json
{
  "strategy_path": ".spec/workspaces/website/deliverables/audit/journey-strategy/acme/distilled/"
}
```

The resolver threw before applying the concrete path:

```text
STRATEGY_BINDING_CONFLICT: input "strategy_path" value ".spec/workspaces/[workspace]/deliverables/audit/journey-strategy/[client_slug]/distilled/" requires client_slug but none was provided
```

The reproduction used `fileExists: () => true`, so an absent consumer file cannot explain the failure. The throw happens before any path existence checks. No filesystem state can rescue this valid concrete override.

Consequence today: a consumer draft is blocked even though the orchestrator supplied a concrete distilled folder with no unresolved token. The client is already encoded in that path and is not needed to bind the discarded default.

Contract hit: `handoff-drafting.md` overlay precedence and the design's requirement that every reader follow the concrete producer path. AC2 should reject unresolved effective paths, not unused defaults. Existing tests never supply a concrete strategy overlay alongside the real contribution template.

Required repair: select the effective strategy path before binding it. Preserve unresolved-placeholder rejection for the selected path. Add a regression for a concrete overlay overriding the contributed template without `client_slug`.

### F3 — Nit: discovery test pins prose wording

Location: `.claude/hooks/tests/strategy-output-relocation.test.ts:209-212`.

Concern: assertions require exact phrases such as `surface the staleness` and `older than the raw business folders`. An equivalent edit to the guide's wording fails the test without changing discovery behavior. The check-issue policy rejects prose wording checks outside executable commands, numbers, and fixed references.

Deferred because the current guide passes and this has no current behavior failure. Keep the fixed path/file checks, and let agent review judge precedence and staleness meaning. Evidence promoting this to Fix would be an actual required check blocked by a semantically equivalent guide edit, or a missing done-criterion proof after removing the wording checks.

## Verification and documentation

- Independently ran `bun test --isolate ./.claude/hooks/tests/strategy-output-relocation.test.ts`: 6 pass, 0 fail, 247 assertions. The two resolver probes above demonstrate defects despite those green tests.
- Accepted implementation report evidence at the unchanged reviewed head for parity (17 pass), contracts (exit 0), selftest (2001 pass), and typecheck (exit 0). No broad rerun was necessary to establish these specific precedence defects.
- Reviewed changed resolver, manifest, skill, distill subroutine, quickref, extension documentation, discovery guide, tests, and checksum entries. Reviewed the unchanged live handoff-drafting, invoke-contract, extension-composition, and three consumer skill contracts. Documentation describes relocation and nine strategy reads correctly, but the resolver violates the existing handoff precedence contract as traced above.
- Reviewed documentation targets exist. No AREA.md changed or was deleted, so no changed-area path listing is required. Raw business discovery rows remain unchanged. No peer review or learnings/LESSONS.md was read. No code was edited.

Request: check.fix for F1 and F2.

## Repair round 1 re-check

Verdict: nits

Repair base: `469f9368eaf710f7bf526754ba327aba738e0290`
Reviewed repair head: `474e6a2353bd8f8dcd04ae8997be5274f6b24f68`

Reviewed only the repair diff: resolver binding, two regression tests, and their surgical checksum updates. Read the updated implementation report and plan repair notes. No documentation or AREA.md changed in this repair.

- F1 resolved. Binding now uses the effective handoff client after input resolution. The original probe using the real extension phase and real skill manifest returns `RESOLVED`, `client_slug: acme`, and `.spec/workspaces/website/deliverables/audit/journey-strategy/acme/distilled/`. The committed regression also checks rejection when explicit `clientSlug` contradicts the effective client.
- F2 resolved. Binding now runs once after overlay application. The original probe using the real information-architecture contribution and real `arch-create-ia` manifest preserves the concrete Acme strategy path without requiring `client_slug` or leaving a placeholder. The committed regression catches the original premature throw.
- F3 remains a deferred Nit with the same rationale and promotion evidence as above. No blocking defect introduced by the repair was found.

Independently reran `bun test --isolate ./.claude/hooks/tests/strategy-output-relocation.test.ts`: 8 pass, 0 fail, 263 assertions. This includes the two regressions, the original 2x2 matrix, unresolved-token rejection, discovery references, and legacy-path scan. Independently reran both original real-registry/real-manifest probes as summarized above. Accepted report evidence at this repair head for full selftest (2003 pass), parity (17 pass), contracts (exit 0), and typecheck (exit 0). The worktree is clean and no code was edited during review.

Request: merge with F3 deferred.

## Merge verification

Prior reviewed head: `474e6a2353bd8f8dcd04ae8997be5274f6b24f68`
Old base: `e9b0104bd61490c3cbe5abf4145e93412c3bdc58`
Rebase target and refreshed AKROGON_BASE: `1d690f22e6fbbeecd74e9703f8b0b41524370a5a`
Reviewed rebased head: `50a0f06451ff1bd911997083dea288ed24b83bce`

Rebased without conflicts. `git range-diff` reports all six commits equivalent:

```text
1: 774d66851 = 1: 3c575e389 U1: strategy path binding in handoff-resolver
2: a29fb2594 = 2: c24e2eeea U2: relocate strategy outputs to workspace distilled template
3: c6a951ece = 3: 67de2d3f6 U3: move strategy discovery to strategy_path lane
4: a9cdbfcaa = 4: 6bb8ef2d4 Fix stale distill description to workspace distilled folder
5: 469f9368e = 5: c3dfa6d56 U4: leaf tests for strategy output relocation
6: 474e6a235 = 6: 50a0f0645 R1: repair review-B F1 and F2 strategy binding precedence
```

Every configured check ran at the rebased head:

- `parity`: `bun run hooks:parity`, exit 0, 17 pass.
- `contracts`: `bun run contracts:verify`, exit 0. Existing backlink frontmatter warnings remain unchanged.
- `test`: `bun run hooks:parity && bun run contracts:verify`, exit 0.
- `test_changed`: configured required-base assertion followed by parity and contracts, exit 0 with the refreshed base above.
- `selftest`: initial run degraded into subprocess timeout failures and was terminated after more than 25 minutes. Operator requested diagnosis before pushing. The subsequent exact-command, exact-environment rerun passed: `bun run hooks:selftest`, exit 0, 2012 pass, 0 fail, 11893 assertions, 130 files, 90.46 seconds (90.48 seconds including wrapper). `/tmp/sor-original-runner.log` retains the successful output. An additional visible diagnostic run with a 60000-millisecond per-test timeout also passed in 90.74 seconds. Details and uncertainty are recorded in `implementation/selftest-hang.md`.

No merge_checks or advisory commands are configured. `git diff --check origin/main..HEAD` passes, and the worktree is clean. The operator's subsequent merge prompt authorizes resuming the push after the diagnostic hold. A fresh fetch confirms the same remote target and unchanged code/integration, so the successful checks are reused.

F3 was saved as an active lesson plus `learnings/history/2026-10-01-discovery-prose-assertions.md` in the registered checkout, left uncommitted for the operator. Gathered all four business-data-writes leaf briefs before completion. Broadcast is conditional on the phase command printing issue or epic completion.

Push confirmed: `git push origin HEAD:main` exited 0 and advanced remote main fast-forward from `1d690f22e` to `50a0f0645`.

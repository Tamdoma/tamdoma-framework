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

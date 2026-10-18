# Design: phase-capture

## Binding decisions, verbatim

### System rules (blueprint-walk)
2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../../../../chart/blueprint-walk/slots/forks-merged.md) and [B's rebuttal](../../../../chart/blueprint-walk/slots/forks-rebuttal-B.md), applying the cross-chart rules in `issues/chart/framework-update-clean/slots/sysmap-merged.md` as corrected by its rebuttal R2 and R3.

1. A phase consumes what an earlier phase of its walk produces. The fix is in the producer chain, never a one-run overlay or a hand-built handoff (A,B).
2. Missing required evidence fails, and a valid empty scope passes (A,B).
3. Each repaired boundary has one real producer-to-reader good case. Synthetic variations are labelled synthetic (B).
4. One authority per shape: the receiving contract for dispatch inputs, producer declarations for `skill-dependencies.yaml`, one landing census for landing pages (A,B).
5. A leaf that changes a model procedure runs one real call through its consumer with existing capture machinery and re-records, never hand-editing a recording (standing design line 15, A,B).

### Walk sensor
Verbatim from [walk-sensor](../../../../chart/blueprint-walk/forks/walk-sensor.md) `## Taken`:

2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../../../../chart/blueprint-walk/slots/forks-merged.md) and [B's rebuttal](../../../../chart/blueprint-walk/slots/forks-rebuttal-B.md).

1. Option (a) (A,B). The check covers every blueprint, read from the blueprint folders, never a hand list.
2. It adds the consumer-to-producer direction on each phase's effective route required inputs, using the same receiving-contract selection as admission and drafting. A declared upstream source must come from an earlier phase of the selected walk. Operator or business inputs and output destinations are their own classes (B). Mutually exclusive branches are never combined into one order (B).
3. A required input with no modelled source is listed by name and counted in the check's output, never passed silently and never reported as order proof (A).
4. Findings name the blueprint, phase, route, required key, intended producer and the broken edge (B).
5. The same leaf owns the combined producer-chain proof: blueprint-derived drafts through admission, the re-recorded landing prep and execution outputs through the real landing census and verifier, and those outputs through the landing composition consumer. It reuses the producer leaves' fresh recordings and adds no model run. No proof substitutes a campaign brief for a wireframe or fabricates an IA or writer manifest (B R2).
6. Rejected: (b) (A,B: a second authority that can drift), (c) (A,B: spends a walk to find a deterministic gap).

Dissent: none open.

### Landing source
Verbatim from [landing-source](../../../../chart/blueprint-walk/forks/landing-source.md) `## Taken`:

2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../../../../chart/blueprint-walk/slots/forks-merged.md) and [B's rebuttal](../../../../chart/blueprint-walk/slots/forks-rebuttal-B.md).

1. Option (a) (A,B). Copy prep takes campaign, business and research inputs and writes `prep/section-sequence.md`. Execution, section drafting, named-proof checks and repair read that sequence as the single section authority. A supported direct wireframe call stays an explicit mode, never a silent pick of whichever file exists (B).
2. One landing census reads the landing deliverables: the base page, the variants present, the declared legal pages as SECONDARY, and the section sequence. Verify and composition both use it, and composition feeds it into the existing family rule (`family-membership.ts:49`, `:75`) (B, A adopts).
3. Scope (B, A adopts): no variants is a valid empty variant scope. A missing base page, sequence or required legal page fails. Routes follow the existing offer contract (`dev-build-astro/subroutines/prep/offer-reservation.md:84-85`), never filenames.
4. Rejected: (b) (A,B: the blueprint omits these phases on purpose, `advertising-landing-page.md:1355-1357`), (c) (B: it changes the separate landing pipeline and adds redundant artifacts), (d) (A,B: body and section procedures still need a wireframe, `write-draft-landing-copy/SKILL.md:201`, `sections/hero.md:19`).

Dissent: none open.

2026-10-17 correction to items 2 and 3, A's under autopilot after [B's leaf review](../../../../chart/blueprint-walk/slots/leaf-review-B.md) F3, F4 and F6:
- Variant pages leave this chart (A). The landing writer writes no variant pages and no alternatives bundle (`write-draft-landing-copy/SKILL.md:300-303`), though the blueprint lists `landing-page-variants.md` (`advertising-landing-page.md:553`, `:567`). No input selects which variant IDs publish, and reservation needs at least one (`dev-build-astro/scripts/reserve-offer.ts:108`). The census reads the base page, the legal pages and the sequence, and reports no variant pages. Composition plans the base page and the legal pages. The variant chain goes to the operator as a new seed, and producer-walk-check lists the bundle as an output with no producer (A).
- Offer routes come from the existing route calculation in `reserve-offer.ts:72-80`, shared as a pure function, so composition never reserves and no second route list exists (A,B).
- Copy verify fails with findings naming page, section and the landing producer. No landing repair loop is added: the landing writer has no repair entry and the copy-verify phase declares no `repairs_with`, so a repair loop is new work (A). The writing checks that read the write-content manifest, coverage and proper-noun consistency, read landing pages through the census (A,B).

### Other blueprint-walk decisions
Excluded: owned by the sibling leaves receiving-contract-draft, landing-copy-sequence, landing-census, landing-copy-verify, landing-composition, producer-walk-check.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Known-good case: one real research session (measured 325 s and $1.55 in `landing/happy/meta.json` sessions[0]) captured from a resolver draft.
- Deliberate break, durable: a case whose recorded operator values omit one required ask-user value stops as MISSING with no session. The copy-prep draft on main, which reports `wireframe_path` MISSING, is reproduced once as the historical case, since landing-copy-sequence removes it (A,B).
- The resolver reports AMBIGUOUS before MISSING (`handoff-resolver.ts:1033-1036`), so the launch condition is RESOLVED, never "not MISSING" (A,B).
- This leaf is the machinery other leaves use. It changes no product skill.
- No auth, secret or browser is involved.

## Leaf architecture
Owned surfaces: one shared capture entry beside the existing launcher, `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-landing.ts` moved onto it, and a recorded operator-values file per case.

Literal interfaces: `bun .claude/hooks/infrastructure/handoff-resolver.ts draft <skill> --mode blueprint --blueprint <blueprint> --phase <phase> --workspace <workspace>`, its report `status` of RESOLVED, MISSING or AMBIGUOUS (`handoff-resolver.ts:1033-1036`), `launchSkillSession` (`.claude/workflow/scripts/lib/session-trace.ts`), the consumer builder capture-landing already uses, and each recording's `meta.json` fields.

States and their consumers: a captured stage (handoff, transcript, outputs, meta). Consumers: the receiving-contract-draft, landing-copy-sequence, landing-copy-verify and landing-composition recordings, and `client-voice-spine.test.ts` replays.

Exclusions: the resolver itself (receiving-contract-draft), any product skill, and the existing composition-spine capture scripts, which keep working as they are (A).

Dependencies: none.

Open for the plan:
- Where the shared entry lives so fixture scripts import it without a cross-fixture relative path.
- How recorded operator values enter the draft through the resolver's explicit phase and overlay inputs.
- How upstream recorded artifacts are staged into the consumer, reusing capture-landing's existing staging.
- Which ask-user values the happy case records, read from its current handoffs.

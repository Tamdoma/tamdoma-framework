# Opening map, merged (A, B) — 2026-11-08

Sources: slots/map-A.md, slots/map-B.md. Tags name the agreeing seats. Every repo claim cites framework source read 2026-11-08.

## Shared evidence

- (B) Claude Code docs, fetched 2026-11-08 (better-than-training): skill `allowed-tools` grants tools without prompting and does not restrict availability (code.claude.com/docs/en/skills#pre-approve-tools-for-a-skill). Restriction lives in an agent's `tools`/`disallowedTools` (code.claude.com/docs/en/sub-agents#restrict-which-tools-a-subagent-can-use). Settings hooks run inside subagents (sub-agents#define-hooks-for-subagents).
- (B) Free local probes: #567 inspector (background Bash then `stop_sequence` gives open launch plus `ended`), #572 schema (a link with `body_link_planning` fails additionalProperties, the four-field projection passes), #573 sequential reservation (the second same-site idea exhausts, counts 3,3,0,0).
- (B) `codex features list` shows `image_generation stable true`, and `blepsis` is installed. Neither proves an image artifact or a Maps read.

## ended-child-launches (#567)

- Reproduces (A,B): `.claude/hooks/scripts/recheck-completion.ts:328-331` refuses open launches before the terminal shape. `.claude/hooks/infrastructure/effort-evidence.ts:611-624` closes Bash only by a completed notice before the terminal. The live and replay paths share inspectWorkerTranscript (A).
- Fork: what proves a harness-ended child's launches terminal. Options: accept the `ended` terminal as closing its Bash launches (A,B list; B warns an outliving shell), host absence evidence per launch (B), a retire command (A lists, forbidden by signpost 4a/6a). Where the exception applies: absent-child recovery only, or the shared inspector (B).
- Proof (A,B): the host's behavior for a subagent's background Bash when the subagent ends needs a real observation. Fixtures prove only ordering.
- Coverage (A,B): #466 (pipeline-plumbing/ended-child-terminal) added harness-ended acceptance, not nested launches. This is a new case.

## link-plan-drift (#572, #573, #574)

- #572 (A,B): `verify-network.ts:2563` copies `planRow.client_link` wholesale in the body-link branch, while prep projects (`prepare-briefs.ts:307`). One shared projection, keeping the strict schema. (B) Trace the other repair bases before fixing the helper inputs. Coverage: brief-plan-projection fixed prep only.
- #573 reservation (A,B): reserve only what a replacement needs. (B) This must preserve fair-share-candidates' rule that same-site pending lists do not overlap (`issues/closed/recorded-plan-fit/fair-share-candidates/brief.md:15`), and the global carrier cap.
- #573 withdrawn (A,B): verify-network never reads `withdrawn_dilutors`. Differ: A said halt. B says judge actual page bodies and route the finding through the existing repair cycle (`verify-network.ts:1177`, `:2682`), not an early halt. Merged: a repair finding on the existing path. This still blocks delivery (signpost 6a).
- #574 (A,B): `network-plan.ts:1088-1096` reuses the recorded pair without comparing it to `state.drawnSitemap`. Differ: A says slug equality (the reporter's measured patch). B says a semantic input key (targets, placements, page kinds, eligible citations), because slug-only misses changed targets. Fork.

## fork-tool-boundary (#568)

- Reproduces (A,B): no `mcp__` PreToolUse matcher (`.claude/settings.json`), Tier 4 is prose (`orchestrator.md:72`), and browser-default.md:71-73 carves out the harness browser for interactive agents (A).
- Fork, enforcement point. Options: a focused PreToolUse deny of personal-browser MCP for framework dispatches (A,B O2), native agent `tools` restriction (B O1), a project-wide deny (B O3, which blocks the operator-directed use orchestrator.md:74 allows). No generic allowed-tools interpreter (A,B).
- Fork, Maps route (A,B): wire the existing connectors/browser-automation (blepsis) into search-providers. A connector failure must not become "no profile" (B).
- Proof (A,B): a hook sees MCP calls and attribution inside a fork, and one free public Maps profile read through the connector.

## shopify-go-live-email (#571)

- (A,B) No framework file. The blueprint is consumer-local (Tamdoma/flexadur). The operator decided on 2026-10-03 that Shopify blueprint work goes to a future extension chart. No framework leaf. (B) Do not force app reply-to to equal the store contact (the intake says CroFisc's company reply-to is intended), and keep the 2027 shipping change out of an email contract.

## astro-output-gates (#569, #570)

- #569 (A,B): the only raw-img denial is `lib/architecture/structure-checks.js:39-71` over `src/pages` only. (B) prohibitions.md:13 states "without explicit width/height", narrower than the SKILL.md row, so align the rule's meaning before enforcing. The approved wrapper emits `<img>` itself (`kit/pattern-optimized-image-template.astro:203`), so a blanket built-img ban is wrong. Options: a source scan of authored local rasters outside the wrapper (A,B), or dist-level asset checks (A,B).
- #570 (A,B): no `/og-image.jpg` producer, no dist gate. One integrated leaf (B) or a producer plus a gate (A). Both: a local card from existing inputs (no paid image), and a dist gate on absolute, existing, PNG/JPG, matching og:image and twitter:image. `sharp` is installed (package.json).

## cross-network-design (#575)

- (A,B) Reproduces structurally: industry is the only steering (`design-prep.ts:415`). Rules are scoped to one network. No registry (signpost 3a). Options: a stable per-network creative input drawn deterministically from network_id (A seeded catalogs, B O1), or a bounded reference set copied into the consumer (B O2). Neither promises global uniqueness (B). The checker must verify the writer obeyed the drawn inputs (A).
- Proof (A,B): deterministic draw and check are free. Aesthetic success needs a model run with a paid grant, so it is separate.

## photo-sourcing-lane (#576)

- (A,B) Placement already says "inspect each candidate photo" (`photo-gate.md:50-51`) but has no topic-relevance rule, and canned placements bypass it (A). (B) Rendered review does carry photo findings (`test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md:94`) with a `PHOTO_REPAIR_REQUIRED` halt (`verify-rendered-review.ts:404`), but captures sample one page per kind (`satellite-site-capture.ts:132,151`), so review alone cannot cover every photo.
- Relevance first (A,B): judge every placed file against its page at placement, bound to image bytes and page inputs, and reuse the existing photo finding and halt.
- Generation (A,B): a separate optional leaf only with a proven artifact and per-run opt-in. Otherwise off route, and the operator's codex sequence stays the manual path.

## Systemic classes (A,B)

1. A declared rule with no enforcer at its real authority: #568, #569, #570, #573, #576. Fixed at each owner, never by a prose scanner.
2. Derived artifacts copied or reused instead of re-derived from current inputs: #572, #574, #573 (and #576 relevance verdict freshness, B). Earlier fixes (brief-plan-projection, recorded-plan-fit, swap-candidate-drain) each fixed one writer path. These are the paths they missed. Fix: one derivation per artifact, and reuse keyed to its inputs.
3. Local success that misses later or unobserved work: #567 (ended child, live launches), #573 (fair in one batch, not across appends), #575 (one network is not the corpus), #576 (sampled captures).
4. A required output with no producer or owner: #568 Maps route, #570 default card, #571 consumer settings, #576 sourcing.
These are shared diagnoses, not one shared implementation (B S6). No cross-chart dependency.

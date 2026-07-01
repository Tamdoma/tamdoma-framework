# Seeded Framework Issue

## User Intent Snapshot

After a round of post-launch changes to a **live** client site — a client-feedback fix cohort, a content revision pass, any mini-blueprint that mutates an already-deployed site — the operator wants to hand the client a **client-facing changelog**: a plain-English summary, grouped by the user-visible areas of the site (Home, About, a service page), where **every claimed change is proven by a real production link** the client can click. It must be a first-class, **user-invocable** framework skill with a consistent deliverable shape, a link-proofing discipline (production URLs, never localhost), an authenticity discipline (no change or claim that is not actually in the change surface), and a send-gating convention (the summary is written before deploy, so it must not imply the links are live until the change is published). Today this artifact is produced by hand, differently each time, with no owning skill and no verification.

## Observed Symptom

A completed 12-comment client-feedback mini-blueprint on a live site left the operator wanting a client-facing changelog. **No skill existed to produce one.** The orchestrator hand-authored a one-off markdown deliverable (`client-changelog-2026-07-01.md`) inline:

- It invented an ad-hoc `deliverable_type: client-changelog` in its frontmatter — a type the framework does not register, template, or verify anywhere.
- Nothing reconciled the changelog's claimed changes against the workspace `change_surface` (the actual modified/created files), so drift between "what we told the client" and "what actually changed" is possible and unchecked.
- Nothing verified that each cited link is a **production** URL that resolves on the canonical domain; the author had to remember to use live links (not the `localhost:4322` preview) and to add a hand-written operator note that the links only resolve after deploy.
- The authenticity discipline (no fabricated changes, no invented statistics, real client details only) was applied from memory, not from an owned skill contract or gate.

The result was correct, but only because it was carefully hand-built. The next fix round on the next site inherits none of that discipline.

## Expected Behavior

Across every blueprint whose site can receive post-launch changes:

- A **user-invocable broadcasting skill** owns the client-changelog artifact. The operator invokes it after a change mini-blueprint completes; it consumes the completed change surface (the mini-blueprint plan, the workspace `change_surface`, and the canonical domain) and emits a client-facing changelog.
- The changelog is **grouped by user-visible area** (page or site section), written in plain language, and **every listed change is proven by a production link** on the canonical domain.
- The skill carries a **deploy-gating convention**: because the summary is written before the change is published, it renders an explicit operator note that the links go live on deploy, so the client is never told something is live before it is.
- The skill enforces an **authenticity discipline**: every claimed change traces to a real `change_surface` entry; no invented changes, statistics, or client details.
- The deliverable has a **registered type and consistent frontmatter** and lands under the broadcasting deliverables path like every other `cast` output — not an inline one-off.
- A **verification gate** proves the changelog is honest: every listed change maps to a `change_surface` entry, every cited link is a well-formed production URL, and no claim is unsourced.

## Violated Framework Intent

The broadcasting (`cast`) domain is defined as the owner of **external communication** (`principles-cast.md`: "external communication, notifications"). A client-facing summary of what changed on the client's own live site is external communication in its purest form. Yet the domain surfaces exactly one skill — `cast-pbn-status-report`, a satellite-network STATUS surface — so the single most common external-communication artifact a service business hands a client (here is what we changed, here is the proof) has **no owning skill**. The domain advertises ownership of client communication but does not carry the skill that communication requires, so it degrades to ad-hoc inline authoring on every occurrence.

## Why This Is Framework-Owned

The gap lives in shared, blueprint-agnostic surfaces, not in one project:

- Every `local-business-website` launch — and every other blueprint that produces a deployed site — eventually takes post-launch change rounds; each one wants a client-facing summary. The need recurs identically across projects.
- The inputs the skill needs (a mini-blueprint plan, the workspace `change_surface`, a canonical domain) are **standard workspace state** present in every blueprint run, so a single skill can serve all of them.
- The absence is in the shared `cast` domain roster and the shared deliverable-type registry, not in any one project's configuration. Every project inherits the same missing surface and the same fall-back to hand authoring.

## Broken Systemic Contract

The broadcasting domain is contracted to deliver external-communication artifacts through **owned skills with a consistent shape and verification**. For the client changelog it instead delivered:

- **Not owned.** No `cast` skill produces it; the orchestrator authored it inline outside any skill envelope.
- **Not typed.** The artifact declared a `deliverable_type` the framework neither registers nor recognizes, so it is untracked and untemplated.
- **Not reconciled.** No mechanism checks the changelog's claims against the actual `change_surface`, so the external message can silently diverge from what shipped.
- **Not link-verified.** Nothing asserts the cited links are production URLs on the canonical domain, or gates the "these are live" framing behind an actual deploy.
- **Not gate-verified.** No verification proves the summary is honest and complete, so an inaccurate or fabricated changelog would pass unchallenged.

## Scope Of The Framework Problem

In scope (systemic):

- A user-invocable broadcasting skill that consumes `{mini-blueprint plan, change_surface, canonical_domain, optional per-change link map}` and produces a client-facing changelog deliverable.
- Grouping by user-visible area, plain-language rewrite discipline (reuse the shared humanizer library rather than reinventing it), and per-change **production-link proofing**.
- The deploy-gating convention (operator note; links live only after publish) as a first-class part of the skill, not a hand-written comment.
- The authenticity discipline as a skill contract plus a verification gate that reconciles claims against `change_surface` and validates every cited URL.
- Registration of the deliverable type and its frontmatter shape alongside the other broadcasting outputs.

Out of scope (incidental, local):

- The single `client-changelog-2026-07-01.md` produced by hand this session — evidence of the gap, not the work.
- The deploy/publish action itself (committing and pushing the change so the links resolve) — a separate, already-owned concern.
- Internal engineering changelogs / git history / release notes for a developer audience — this seed is about the **client-facing** artifact only.

## Recommended Direction

1. **Create a broadcasting skill** (e.g. `cast-client-changelog`, name TBD) via `meta-create-skill`, in the `cast` category so it inherits the broadcasting principles and deliverables path.
2. **Define its inputs** as standard workspace state: the completed mini-blueprint plan path, the workspace `change_surface`, the canonical domain, and an optional per-change link map for changes whose proof URL is not mechanically derivable from the change surface.
3. **Shape its process:** group changes by user-visible area; rewrite each into plain client language using the shared humanizer library (`run-validator` / the humanizer discipline already used for site copy) so the summary does not read as machine text; map each change to a production URL on the canonical domain; render the deploy-gate operator note; run the authenticity check against source before emitting.
4. **Register the deliverable** with a real `deliverable_type` and consistent frontmatter, written under the broadcasting deliverables path like other `cast` outputs, with a `status` field (e.g. `ready-to-send`) gated on deploy.
5. **Add a verification** that fails the deliverable if any listed change lacks a matching `change_surface` entry, any cited link is not a well-formed production URL on the canonical domain, or any statistic/claim is not source-backed — so a dishonest or link-broken changelog cannot pass as complete.
6. **Land it through shared surfaces** (the `cast` roster, the deliverable-type registry, the reference index) so every site-producing blueprint inherits the skill without per-blueprint edits.

## Acceptance Criteria

- After a change mini-blueprint completes, invoking the skill produces a client-facing changelog grouped by user-visible area, in plain language, with **every listed change proven by a production link** on the canonical domain and a deploy-gate operator note.
- Every change in the changelog maps to a real `change_surface` entry; the verification gate **fails** the deliverable if any listed change has no such entry.
- The verification gate **fails** the deliverable if any cited link is not a well-formed production URL on the canonical domain, or if any statistic/claim is not traceable to source.
- The deliverable carries a registered `deliverable_type` and consistent frontmatter, and lands under the broadcasting deliverables path — no inline one-off authoring.
- The behavior holds for every site-producing blueprint, delivered through the shared `cast` roster and deliverable-type registry rather than per-blueprint duplication.

## Constraints And Exclusions

- **No invention.** Every claimed change and every claim about the client traces to the `change_surface` or to client-sourced material; the skill may not add changes, statistics, or client details that did not happen.
- **Production links only.** Cited links must be canonical-domain production URLs, never preview/localhost URLs.
- **Send-gated on deploy.** The changelog is authored before publish; it must render the deploy-gate note and must not assert the links are live until the change is deployed. Sending the summary to the client remains an operator action.
- **Client-facing only.** This seed excludes developer-facing changelogs, release notes, and git history.
- Diagnosis-plus-direction seed only; full planning belongs to `consult-issue`.

## Sanitized Evidence Summary

A live local-business site completed a 12-comment client-feedback fix cohort (Home industries expansion, About corrections and real-review swap, four new industry sub-pages, carpet-page edits). When the operator asked for a client-facing changelog proving the changes with real links, no framework skill owned that artifact, so the orchestrator hand-authored a one-off markdown deliverable: it invented an unregistered `deliverable_type`, reconciled nothing against the workspace `change_surface`, relied on the author to remember to cite production (not preview) links, hand-wrote the "links go live on deploy" caveat, and applied the no-fabrication discipline from memory rather than from an owned contract or gate. The output was correct only because it was carefully built by hand. Root cause: the broadcasting domain is defined as the owner of external client communication but carries no skill for the client-changelog artifact, so the framework's most common client-communication deliverable degrades to unverified inline authoring on every fix round.

## Grounding Anchors

- `.claude/skills/_principles/principles-cast.md` (broadcasting domain defined as "external communication, notifications"; "Consistency Builds Trust" — same format every time; "Respect the Channel")
- `.claude/skills/cast-pbn-status-report/` (the only existing `cast` skill — a satellite-network STATUS surface, not a client-facing change summary)
- `.claude/skills/meta-create-skill/` (the surface that would author the proposed `cast-client-changelog` skill)
- `.claude/workflow/orchestrator.md` (Skill-Category Mapping: `cast` → broadcasting workspace `/.spec/broadcasting/`, principles `principles-cast.md`)
- `.claude/docs/reference-index.md` (roster/index a new `cast` skill and its deliverable type must be registered in)
- `.claude/docs/naming-convention.md` (deliverable naming + type registration the changelog artifact must conform to)
- `.claude/skills/_shared/libraries/` humanizer / `run-validator` discipline (already used to de-AI site copy; the changelog rewrite should reuse it, not reinvent it)
- `.spec/workspaces/website/deliverables/broadcasting/client-changelog-2026-07-01.md` (the hand-authored one-off that is the evidence for this seed)
- `.spec/workspaces/website/orchestrator/state.md` (`change_surface:` block the skill and its gate would reconcile against; `canonical_domain`)

## Doc/Code Tensions

- **"External communication" vs a single PBN-only skill.** `principles-cast.md` and the reference index frame the `cast` domain as the owner of external communication, but the only `cast` skill is `cast-pbn-status-report` — a satellite-network status surface. The most common external client communication (a change summary for the client's own site) has no owning skill, so the domain's stated ownership is not backed by a skill.
- **Unregistered deliverable type.** The hand-authored changelog declared `deliverable_type: client-changelog`, a type absent from the deliverable-type registry / naming convention. The artifact asserts a type the framework does not recognize, so it is untracked and untemplated.
- **Consistency principle vs one-off authoring.** `principles-cast.md` ("Consistency Builds Trust — use the same message format every time") is violated by producing the client changelog through inline, format-by-hand authoring that will differ on the next fix round.
- **No claim/link verification.** The framework gates site copy for authenticity and gates rendered HTML for link integrity, but nothing reconciles a client-facing changelog's claims against the `change_surface` or validates its cited URLs — so an inaccurate or preview-linked changelog would pass unchallenged.

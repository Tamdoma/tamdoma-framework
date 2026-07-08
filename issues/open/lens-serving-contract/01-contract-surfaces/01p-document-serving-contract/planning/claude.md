# Position

This leaf is a contract-publication task whose only real hazards are drift and duplication. The facts are already established: the live serve chain requires exactly a promoted `partners.mockup_host` match plus object existence, never reads project domains or review links, and is bounded by a 30s host cache (`tamdoma-lens/workers/mockups/src/index.ts`, cross-repo grounding). What the guide lacks is not knowledge but a *home* for it — the entire serving story is one clause inside an upload-mirroring paragraph (`integrations/lens/README.md:129`). The incident's diagnostic dead-ends (domain registration? review link? serving toggle?) map one-to-one to sentences this subsection must contain.

# Recommended Direction

Ship the subsection now with two clearly-marked pending-confirmation values (the settled preconditions statement and the frozen 404-class strings from the lens series), rather than holding until that series merges. The guide is the operator's diagnostic surface for exactly the failure mode currently live; an unpublished-but-known contract during the fix window repeats the original sin. Structure it as the brief recommends: two positive preconditions, one explicit decoupling sentence for `ensure-domain`/review links (`README.md:120` is where the misread was born — the pointer line there is as important as the subsection), the 30s propagation bound stated as a fault threshold ("longer than 30s is a fault, not propagation"), and a three-row 404 table whose *class strings* are quoted as the Worker's contract while the *connector's* reporting of them is delegated to leaf 02 — that split is what prevents this guide and the halt inventory from drifting against each other the way `publish.md:70` and `SKILL.md:113` already did.

# Risks

- Cross-repo wording drift: if the lens series lands different class strings (or a third precondition), a merged guide with stale wording is worse than none. Mitigation: pending-confirmation markers carry the source pointer (lens series leaf ids), and the check pass before merge resolves or re-verifies them.
- Duplication creep: the temptation is to restate the R2 key shape, upload caps, and lifecycle steps already documented elsewhere in the same README — the subsection must only *reference* those, or the guide gains internal drift surfaces.
- Over-promising immediacy: "serves immediately" is only true after promotion; the subsection must anchor the bound to the promoted state, not to upload completion, or a pre-promotion publish reads as a fault.

# Simpler Alternative

Amend the existing serving sentence in place (one paragraph, no subsection, no table). Cheaper, but it buries the 404 semantics — the incident's costliest gap — in prose, and the acceptance line "diagnosable from the guide's 404-class table" is precisely what a table satisfies. Reject unless synthesis prioritizes minimal diff over diagnosability.

# Checklist

- [ ] Subsection drafted with: two preconditions, decoupling sentence, 30s bound as fault threshold, three-row 404 table (class → meaning → operator action).
- [ ] Pointer line on the `ensure-domain` bullet naming what registration gates.
- [ ] Pending-confirmation markers naming their lens-series source leaves; resolved if that series has landed by execution.
- [ ] No restatement of upload-side rules, key shapes, or lifecycle steps — references only.
- [ ] Guide-wide grep for other serving claims; align or remove contradictions.
- [ ] Render check; vocabulary consistency (`mockup_host`, `client_slug`, mirror, prune).

## Rebuttal Addendum

Pending peer independent position in `codex.md`.

## Addendum Log

- 2026-07-08: Initial independent planning position written from the materialized brief and live-surface grounding pass.

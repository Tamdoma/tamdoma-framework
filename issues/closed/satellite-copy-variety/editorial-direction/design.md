# Design: editorial-direction

## Binding decisions, verbatim

### Outline source (forks/outline-source.md)

A's pick under autopilot, 2026-10-26: 1a. One network-wide editorial pass runs inside the existing prep phase before `prepare-briefs.ts`. It sees every site (read-only peers as context) and writes a persisted artifact giving each affected site a reader purpose and, per page kind it uses, an ordered list of section intents plus the required facts each page must still carry. Briefs and repair inputs carry the site's direction. A script checks schema, coverage of every used kind and that no two sites share a kind's section sequence literally. No new runner. Reason: one view of the whole network is the only option that spreads parallel writers; it reuses the ordered prep phase. Rejected: 1b (sessions converge, #398); 1c (a catalog, against the operator lock on predictable patterns). Consultant dissent: none after rebuttal (B,A).

Binding: what stays mandatory (A,B): supplied-fact limits, child coverage, attribution, client-link placement and sentinels. Fixed order, mandatory glossary, closing heading and sitemap presentation order go. Hubs say how children differ using supplied facts only, never invented summaries or dates. Existing snapshots stay authoritative: only new writes and operator-named rewrites use the pass (P4).

### Voice inputs (forks/voice-inputs.md)

A's pick under autopilot, 2026-10-26: 1b. The brief carries `tone_of_voice`, `temperament`, `writing_instructions` and the `voice_seed` sentence-length band, formality and clause depth. Pooled transition phrases are not passed. Precedence: the editorial pass direction, then editorial identity, then voice fields. Reason: real per-site voice at no new model cost, without adding a shared phrase pool. Rejected: 1a (pooled phrases repeat across sites), 1c (wastes existing per-site voice). Dissent: none (A,B).

### site_reason rewrite (forks/identity-reason.md)

A's pick under autopilot, 2026-10-26: 1a. Reason: removes the shared frame at its source and stops the instructions echoing it; the copy check catches leftovers. Rejected: 1b (moves identity out of the persona for the same effect). Dissent: none (A,B). Built personas keep their stored values; only new personas and new writes change.

### Part-label check (forks/part-label-check.md)

A's pick under autopilot, 2026-10-26: 1a. One label definition, read by the instructions' agreement test and the check; all-kind-design-review criterion 6 stays for rendered defects. Rejected: 1b (catches it only after render, on a model judgment). Dissent: none (A,B).

### Chain (A, autopilot, 2026-10-26; corrected after leaf review, A,B)

No chain spine applies: each leaf's model output is consumed only by code the same leaf owns. editorial-direction's direction file is read by its own gate, brief builder and repair inputs. site-nav-routes keeps the nav selection in `chrome.json`, which the prep session writes and `site-dist.ts` reads, and which build freshness already hashes (`_shared/libraries/build-record.ts`). network-copy-review's verdict is read by its own routing. `homepage-chain-spine.test.ts` inspects `buildSteps()` metadata only, so a proof that needs a stage to run uses `executeSteps` in `run-fixture-network.ts`. (A,B)

Operator locks: "make the websites in the satellite network unique from each other. For smaller forks, pick the best, most intuitive answer."; "All custom page templates have to look different across the network. Do not use any predictable patterns for any of them."; "let's not do any testing. We'll do the testing live and then check the results and file new seed issues if they don't work."

Not carried: forks/contact-naming.md, forks/nav-composition.md, forks/copy-check.md belong to other leaves of this issue.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation: the prep session's direction is a model stage, so its proof uses a committed hand-written direction labelled hand-written, run through the real gate, `prepare-briefs.ts`, repair input and assembly (no paid runs, operator lock). The writer and checker share one rule: the direction schema module is read by the gate, the brief builder and the prep instructions' agreement test; the part-label definition is read by assembly and the page-kind instructions' agreement test. What stays unproven until the operator's live run: whether a real prep session writes directions that differ in substance, and whether writers follow them.

## Leaf architecture

- Owned: `write-satellite-content/subroutines/phases/prep.md` (direction step before the script), a direction schema module and gate script under `write-satellite-content/scripts/` plus its entry in `verification-gates.json` (prep route, blocking, like `chrome-copy-complete`), `prepare-briefs.ts` (brief fields), repair input building for `paragraphs`, every `subroutines/targeted/page-kind-*.md`, `assemble-page.ts` (part-label refusal), `arch-define-entity/data/editorial-identities.json`, the hand-written direction fixture. (A,B)
- Direction file: one per site at `<site>/04-content/editorial-direction.json`, written before briefs. Per-site files keep existing snapshots authoritative: an update cycle writes directions only for affected sites and reads others read-only.
- Brief precedence, stated in instructions: direction, then `editorial_identity`, then voice fields.
- Consumers relying on fixed order: home and about validation require the current order (B map F2). Open for the plan: which validator enforces that order and how it changes to required coverage only.
- Excluded: contact route (contact-route), nav (site-nav-routes), cross-site copy check (network-copy-review), the no-reply line and contact form copy (issues/open/satellite-generated-design/contact-form-copy), rendered template-part headings (all-kind-design-review criterion 6). Personas already built keep their stored `site_reason`.

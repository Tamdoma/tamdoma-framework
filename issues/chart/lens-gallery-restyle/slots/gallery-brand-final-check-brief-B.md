# Brief: gallery-brand final-shape check, slot B (A's autopilot pick 1a 2a 3a)

Reading rule: read process text by named section for this step, locate a section before reading it, batch independent reads with bounded output, and read content you already hold at most once per session; unread, changed or compacted content stays readable; the full source is allowed when it is the subject of the work. Reads name sections, never line ranges.

Context you hold: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/lens-gallery-restyle/slots/gallery-brand-merged.md` and your rebuttal. Corrections from A's pick are marked [C].

## Final shape

1. Both paths. (A,B)
2. The handoff writer maps `tokens.yaml` by judgment to six required gallery values: accent, on_accent [C: adopted from B], background, surface, text, font_family; it logs the source token paths. `generate-gallery.ts` refuses a missing or partial set and its defaults (including hard-coded white chip text) are deleted. Font [C: B R1 adopted]: a non-system family must load in the gallery from its recorded resources without script tags, and the staged gallery passes the existing Step 2.9 font-delivery gate, which now covers `index.html`; an explicit system stack is valid when no client font supplies the role. The presentation is not persisted in `publish.json` (B's note, A rejects: no consumer). Required on every publish (round 1 and loop rounds) and on restyle; the three website blueprints' Lens phase Input names it, sourced from the design system.
3. Route `restyle: [connectors/restyle]`, same-phase override like `pull`. Targets only `session.active_round` with its `publish.json`, refused when any newer round folder exists. Source: the uploaded set in `_lens-publish/round-NNN/`, each path and hash checked against `publish.json`; missing or changed bytes refuse and name the paths. Links from the round's published HTML in published order (generator gets an explicit file-list input). Replace only `index.html` and gallery-only assets. [C: B R2 adopted] The replacement set is built in a separate directory; the original set stays until upload, identity check and `publish.json` write all succeed, then replaces it. Upload with the existing command; no `ensure-review-link`, the recorded link is reused. Identity round-trip checks title, links and the new style declarations. `publish.json` rewritten atomically after verified upload; session and `review-link.latest.json` unchanged.
4. Split: one issue `lens-gallery-restyle` with two parallel leaves, `gallery-brand-required` (point 2) and `gallery-restyle-route` (point 3), both sourcing #401, no blocked-by. Done-criteria are deterministic own tests; no live run (operator lock "let's not do any testing").

## Return

One focused check: does any marked correction break a mechanism, contradict a lock or leave the implementer guessing? Disagreements only, with evidence. One line if none. Write to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/lens-gallery-restyle/slots/gallery-brand-final-check-B.md`. Edit no other file.

# Design: gallery-restyle-route

## Binding decisions, verbatim

From `issues/chart/lens-gallery-restyle/forks/gallery-brand.md` `## Taken` (A's pick under autopilot, 2026-10-26):

> 1. Both paths. Reason: the requirement removes the silent default for new rounds; restyle repairs korvat's live round 1 and later corrections. Rejected 1b (korvat stays generic, #401 stays true), 1c (omission repeats every project).

> 3. Route `restyle: [connectors/restyle]`, a same-phase override like `pull`. Targets only `session.active_round` with its `publish.json`; refused when any newer round folder exists. Source check (C2): every reviewed path in `publish.json` (all but `index.html` and gallery-only assets) equal in path and hash in `_lens-publish/round-NNN/`; missing or changed bytes refuse and name the paths. Gallery links come from the round's published HTML in published order. Restyle writes the new `index.html` and gallery-only assets into that round directory in place, each file replaced atomically, removing gallery-only assets the new index no longer references; then uploads the full set with the existing upload command, skips `ensure-review-link` and reuses the recorded link, runs the identity round-trip checking title, links and the new style declarations, then rewrites `publish.json` atomically. Session and `review-link.latest.json` stay. Any interruption leaves reviewed bytes unchanged, so a rerun converges. Rejected 3b publish flag (two state transitions behind one switch); rejected separate replacement directory (B R2, superseded by C2 after B final check R1 showed its retry gap).

From decision 2, the part that binds restyle: the presentation is "Required on every publish (round 1 and loop rounds) and on restyle". Restyle passes the handoff's `gallery_presentation` to `generate-gallery.ts`. Requiring all six values and deleting defaults belongs to `gallery-brand-required`, a declared `blocked-by` prerequisite. This leaf adds no presentation validation of its own and relies on the generator's. (B,A)

Operator locks, scope every chart this session and the handed list: "let's not do any testing. We'll do the testing live and then check the results and file new seed issues if they don't work."; "You do this in autopilot, come on. Make your best decisions. Everything that doesn't belong, move to the Lens app if it belongs there."

Standing design: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`. Interpretation: no model stage and no live Lens call in the leaf. Criteria 1 to 4 are deterministic and proven by own tests at the new scripts' boundary in temporary deliverable directories, in the existing `test:lens-connector` suite. Criterion 1 includes the changed-selection case and a newer incomplete round folder. Criterion 4 runs the preparation and the `publish.json` rewrite again from each interrupted state. Criterion 5 is skill, subroutine and blueprint contract text that the existing contract checks (`contracts:verify`, `skills:scan`) keep green, not a test copying prose. The upload, served fetch and korvat restyle are run live by the operator after merge (operator lock). No machinery is built.

Held disagreement (B, leaf review R1, `issues/chart/lens-gallery-restyle/slots/leaf-review-B.md`): B reads the operator lock literally as no automated tests, contract checks or live calls, with verification by inspection only. A holds the reading above: the lock rules out live and model runs; the lifecycle's own `checks` and merge verify cannot be skipped; the earlier handed leaf `accent-safe-slugs` uses the same reading. (A)

## Leaf architecture

Owned surfaces:
- New `.claude/skills/dev-lens-connector/subroutines/connectors/restyle.md`: resolve session facts (as publish Step 1, without allocating a round or running provision), run preparation, run the Step 2.9 font gate on the round directory, upload the full round directory with `bun run integration lens upload --dir <_lens-publish/round-NNN> --agent-acknowledged-write true --connector-handoff <handoff>`, identity round-trip with style check, rewrite `publish.json`, report the recorded review link.
- New deterministic script(s) under `.claude/skills/dev-lens-connector/scripts/` for preparation (criteria 1, 2) and the post-upload `publish.json` rewrite (criterion 3), using `scripts/libraries/review-state.ts` (`scanRounds`, `readReviewSession`, `writeRoundArtifact` atomic writes).
- `.claude/skills/dev-lens-connector/scripts/generate-gallery.ts`: an explicit published-HTML file list input so links do not come from `readActiveSet`. This is the only change here. `gallery-brand-required` owns the token and default changes in this file and merges first. This leaf consumes that strict generator and the gallery-aware font gate through its declared dependency. (B,A)
- `.claude/skills/dev-lens-connector/SKILL.md` `routes:` and route documentation; Lens checkpoint contracts in `.claude/workspaces/website/blueprints/{ecommerce-website,local-business-website,national-brand-website}.md` and `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`.

Changed preconditions and their consumers:
- A complete round's `publish.json` and `_lens-publish/round-NNN/index.html` can now change after the round completes. Consumers: the checkpoint's relay resolution against `publish.json` path and hash (blueprint checkpoint contract, `select-mockup.ts`) reads reviewed artifact paths and hashes, which restyle keeps unchanged. `check-review-evidence.ts` already exempts `index.html` and gallery-only assets. `pull`, `resolve` and `verify-closures` read annotation and resolve records, which restyle does not touch. Open for the plan: confirm by reading each consumer that none reads the gallery hash.
- The upload mirrors the round directory, so the remote set equals that directory after restyle. That is the same set publish uploaded, with only gallery files changed.

Open for the plan:
- Reviewed paths are all published HTML paths except `index.html`, plus their transitive local dependency closure, derived from files verified against the round's recorded hashes. A dependency shared with the gallery remains reviewed. Gallery-only paths are recorded published paths outside that reviewed set, excluding `index.html`. Do not classify them from the mutable gallery index. This classification remains valid after index replacement or removal of an obsolete gallery asset. New gallery assets must not overwrite reviewed paths with different bytes. Open for the plan: which existing helper computes the closure (`_shared/scripts/mockup-dependencies.ts` `mockupDependencyFiles` is the candidate). (B,A)
- Whether the style check in the identity round-trip compares the served `--gallery-*` declarations against the presentation values.

External operation proof: `bun run integration lens upload` is linked in `readiness.yaml` `proofs`. No other external operation is new.

Exclusions: requiring six values and deleting generator defaults (owner `gallery-brand-required`). Lens app (no change). Restyling a round that is not the active round, or recovering a round whose uploaded bytes are gone (refused, criterion 1).

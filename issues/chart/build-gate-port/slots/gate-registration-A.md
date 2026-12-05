# Fork notes, slot A: gate registration

Written before reading B or C. Main 7277b65be1, 2026-12-03.

## Q1 pick: keep (register both on build-verify, delete both prose steps)

Reason: the block already exists, only its path changes. `post-build-gate.md` parity step says "a non-zero exit BLOCKS completion" and the CSP pre-check says `CSP_STALE` "blocks completion". Moving both into the runner removes the last two hand-run gates, which the landed one-gate-path leaf (#824) left for exactly these leaves. For CSP it also removes the caller's free choice of `--analytics`/`--forms` on the checker, so a writer run that dropped one of them fails `CSP_STALE` (the #810 defect class: exit 0 with a narrower policy because a caller left out a path).

Cost: parity's CLI inputs change (`--code`/`--record` leave; the script finds `_variant-code/manifest.json` and `_motion-record.json` under the library folder), fixtures move to those names, blueprints bind `chosen_variant_path` on development-build-verify, and the two gate-binding tests change. Parity and freshness run on build-verify only, not page-assembly-finalize, which also carries post-build-gate today.

## Rejected: drop

Leaves two prose gates, recorded by nobody, after one-gate-path promised they move. Keeps the checker's flags a caller choice, so the #810 class stays alive for analytics and forms. The "newly blocking gate on its first release" cost does not hold: both steps already block by prose.

## Evidence

- better-than-training · `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md` parity bullet in the first check list ("a non-zero exit BLOCKS completion") and `**CSP evidence pre-check:**` paragraph ("blocks completion"), main 7277b65be1, 2026-12-03.
- better-than-training · `issues/closed/one-gate-path/one-gate-path/brief.md` What, last sentence: the two prose steps "stay until their own leaves move them into the registry"; `issues/chart/truthful-gates/forks/gate-path.md` Taken Q1.
- better-than-training · `dev-build-astro/SKILL.md` route table: `build-verify: [phases/build-verify, phases/post-build-gate]`; the guidance line says page-assembly-finalize also carries post-build-gate.
- better-than-training · `local-business-website.md` development-build-verify inputs: `component_library_path` is bound there today as the components folder (`.../components/[project]/`), `forms_path` and `analytics_config_path` too; `chosen_variant_path` is bound on development-page-assembly only.
- better-than-training · `scripts/lib/component-map.js` `componentMapCandidateDirs`: takes a file or a folder and returns the folder. The truthful-gates draft says `component_library_path` "is the library HTML file"; on main's build-verify it is the folder.

## Pitfalls and what removes each

- page-assembly-finalize loses its prose parity run: build-verify follows it in every blueprint, so the gate still runs once per build. Recorded in the parity design.
- Draft reads `_variant-code/` beside a file: the script resolves the folder with `componentMapCandidateDirs` (file or folder), so both shapes work. Leaf architecture line.
- A mini-blueprint whose build-verify inputs omit `chosen_variant_path` or `forms_path`: the runner fails `GATE_INPUT_UNBOUND` naming the key (landed runner-names-unbound-route), loud, never a silent pass. To verify at drafting.
- A site with no `_variant-code/`: parity passes with a no-op line, as the draft says.

## Question the fork does not ask

- None material. The blueprint binding list is checked at leaf writing.

# Design: redirect-rebuild-route

## Binding decisions, verbatim

### Signposts (issues/chart/installed-site-recovery/forks/signposts.md, Taken; original in issues/chart/state-field-bugs/forks/signposts.md)

A's picks under full autopilot, not operator words: `1a 2a 3a 4a 5a 6a 7a`.

- 1a: decided by harm and speed. The first chart's five point defects are independent and quick to chart, and three of them stop live client work today (#631, #634, #649). Rejected 1b: no first-chart leaf depends on test-proof-integrity. Standing dissent: C would take test-proof-integrity and installed-site-recovery first.
- 2a: decided by the systems pass: the check stock only grows, and 19 seeds are checks that fail correct work or pass broken work. Removal over adding. Rejected 2b. No dissent.
- 3a: decided by the lessons-to-checks loop (12 lesson-mined seeds) and the operator's message 4 asking that the essence gets fixed so these do not recur. Rejected 3b. No dissent.
- 4a: decided by the self-pinning finding (C,D,E). Function over form. Rejected 4b. No dissent.
- 5a: decided by the fresh-install loop (all seats). Simplest rule that removes the dead ends without writing consumer project files. Rejected 5b (keeps the lockout) and 5c (writes client files from an update). No dissent.
- 6a: decided by 16 or more seeds read on older installed copies and #647's partial landing at head. Rejected 6b. No dissent.
- 7a: decided by the systems pass and every seat's leaf-size answer. Rejected 7b. No dissent.

Session account: this session prioritizes removing the four root mechanisms over patching each report, and it gives up speed on the low-harm text and feature seeds, which go last.

Hard limits, recorded once: charting proofs and leaves read client repos read-only; no live client writes, deploys, redirect reruns, network-plan reruns or paid calls without an operator grant row; committed fixtures use scrubbed synthetic domains.

Session instructions carried to every chart (operator messages 2 and 3, verbatim in INTAKE.md): after each chart is handed off, A nudges the w-framework tab agent (hc t1xw) so it can start `akrogon next`. The standing grant applies to leaf reviews as recorded under Needs.

### Recovery shape (issues/chart/installed-site-recovery/forks/recovery-shape.md, Taken and correction 2026-11-18)

A's picks under full autopilot, not operator words.

- 2a (decided by 2a and 7a): `dev-build-astro` route `rebuild` runs the project build only, with no gate bindings; `redirect-continuity` `redirect-rebuild` uses it with `project_path`/`output_path` inputs only; `build-verify.md` required inputs unchanged; the three `EXCLUDED_WALK_GAPS` rows and their test pins are deleted. Rejected optional inputs with per-gate skips and dummy documents. No dissent.
- Findings carried: `redirect-continuity-verify` reads `dist_root: website/dist` from `extension.yaml` and needs no build record; it owns the redirect property after the rebuild.
- Leaf review correction (A, from B,C,E; dissent D): the phase passes `project_path` only. `resolveReceivingManifest` (`subroutine-registry.ts`) takes the receiving inputs from the first route subroutine's frontmatter, so `phases/rebuild.md` declaring `project_path` alone is sufficient and `output_path` is not passed. D read `SKILL.md`'s manifest as requiring `output_path` and `project_name` on every dispatch.

Leaf split (7a): seven standalone issues, repo `framework`, no `blocked-by`: `redirect-region` (#675), `redirect-rebuild-route` (#676), `build-origin-recovery` (#677 refusal half, unsourced), `walk-rewind` (#678), `accepted-residue-close` (#680), `shared-pack-recovery` (#684), `main-session-writes` (#661). Shared files are a merge-order matter only.

Excluded here: the other questions' picks belong to their own leaves.

### Standing design

/home/ivan/.akrogon/current/skills/chart-issues/assets/standing-design.md: interpretation for this leaf. Every done-criterion is proven by a case at the script or hook boundary (the existing runner, `bun test` on the owning test file, or a fixture), the cheapest test that catches the failure. A bug-fix criterion shows its case red before and green after; new behavior shows one deliberate break turning its case red. No model stage, live run or outside call is involved. Committed fixtures use scrubbed synthetic domains. A deleted test or fixture names the case that still catches the same bug. Criterion 1 is red at head (the producer-consumer run reports `PRODUCER_PHASE_MISSING` for `technical-seo-fix | redirect-rebuild` keys `component_library_path`, `composition_maps_path`). The deliberate break for the new route is a handoff naming an undeclared route, refused as `phase-route-unknown` (`validate-handoff-schema.ts`) and by `contracts:verify` (`contracts-verify.ts`); it is proof, not a separate outcome (B,D,E).

## Leaf architecture

Owned:
- `.claude/skills/dev-build-astro/SKILL.md`: `rebuild: [phases/rebuild]` in `routes:`, its `## Subroutines` row, and `phases/rebuild: { libraries: [] }` under `context_loading.targets.subroutines` (C). The file has 498 lines at head and `scan-skill-shape.ts` `HARD_THRESHOLD` is 500, so the leaf trims existing `SKILL.md` text to make room without changing any rule it states (C).
- New `.claude/skills/dev-build-astro/subroutines/phases/rebuild.md`: frontmatter input `project_path` (`type: path`), run the project build there and log the result (B,C,E).
- `.claude/extensions/redirect-continuity/extension.yaml` `redirect-rebuild`: `route: rebuild`, scope and inputs trimmed to `project_path`.
- `.claude/hooks/validation/validate-producer-consumer-bindings.ts` `EXCLUDED_WALK_GAPS`: delete the three `technical-seo-fix | redirect-rebuild` rows; `.claude/hooks/tests/producer-consumer-bindings.test.ts` deletes its two pins of them (D).

Consumers of the changed state:
- `.claude/skills/dev-build-astro/verification-gates.json`: every gate binds `routes`; none lists `rebuild`, so `gateBindingMatches` in `verification-gates.ts` runs none (E).
- `redirect-continuity-verify` runs after `redirect-rebuild` on `website/dist`.
- `scan-skill-shape.ts` requires the route in `routes:`, in `## Subroutines` and typed `{key, type, description}` inputs; `context-build.ts` reads `context_loading.targets.subroutines` (C).

Excluded:
- `build-verify.md` inputs, other blueprints' `build-verify` callers, and build-origin (leaf `build-origin-recovery`).

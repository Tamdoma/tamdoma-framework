# Round 24 A view

HEAD 09f8b8047, 2026-10-06. Written blind to round24-B.md.

## Agreed facts (A)
- #132: the relay rule is RELAY_PATH_PATTERN (browser-policy.ts:102,665-668). The repo-tree selftest scans .claude/docs among other roots (default-browser-policy.ts:385-393) and asserts zero hits on the whole worktree (default-browser-policy.test.ts:23-27). The updater never removes HEAD-only paths, by lock (file-ownership/design.md Q36: owned set comes only from installed/incoming release trees, Markerless rules: "A markerless run retires nothing").
- The relay files are not in any release snapshot. `git log --all` finds no commit touching .claude/docs/browser-automation.md or .claude/services/browser-automation, and the genesis b8026b2b4 (run-factory-update.ts:16) lacks them. History was compacted (root 1b47c6a21 "compact local history"). So release history cannot prove them framework-owned.
- Retirement for marked consumers already works: replacement and removal use installed ∪ incoming (design.md Q35), so a file shipped by the installed release and dropped by the next is removed. The open class is files a consumer got before the release chain existed.
- #143: data-extraction-prep (dev-build-astro SKILL.md:257-265) always lists prep/offer-reservation, whose frontmatter requires `workspace` (offer-reservation.md:10-14) while its body table says "No" (:55). The validator unions required inputs of every route entry (validate-handoff-schema.ts:1197-1215). Users: local-business-website.md:133-137 (no offer), advertising-landing-page.md:99-103 (always one bound offer_slug, :11-12,297), global _template.md:72-75.
- #155 side: compositions `targeted` = apply-change + missing-slots (SKILL.md:88-90). apply-change needs only composition_maps_path. missing-slots needs output_path, component_library_path, content_path, ia_path, design_system_path, path, spec_path. Same bundle in dev-build-astro targeted (SKILL.md:293-296: apply-change + missing-fields + failing-checks, which add path, spec_path) and write-content targeted (SKILL.md:203: + missing-sections, violations, which add ia_path, wireframes_path, path, spec_path). Seven other skills' targeted route is apply-change only (arch-create-ia:180, wireframe:151, analytics:177, components:143, design-system:106, mockup:141, landing-copy:104).
- The bundled repair subroutines have their real dispatch path through batch repair maps: design-compose-batch SKILL.md:20, dev-extract-batch:20, dev-assemble-batch:27, write-batch:36-37 (repair.kind). orchestrator delegation.md:31,40 sends every focused Astro edit to `route: targeted`, so every focused edit currently owes path and spec_path.

## Q1 · Old relay files on consumers (#132)
- 1a (recommended): the repo-tree selftest scans only framework-owned files. Owned = the updater's own owned-set reader (one exported function, reused, not copied) over the marker's installed release. The framework source repo has no marker and keeps scanning its whole tree. Consumer leftovers stop failing, nothing is deleted, and every future fail-closed rule on a retired path inherits the fix. Cost: the inert relay doc stays on old consumers. Nothing links to it. A missing release object for the marker is a named error, not a fallback to the worktree.
- 1b: transition note in commands.md plus updater output telling the operator to delete the relay tree. Cost: conflicts with the update-ownership 37a direction "this has to be automated, dont ask the operator to do anything". Each future retirement needs another note, and the red test stays until someone acts.
- 1c: proven retired-file set. The updater removes HEAD-only paths whose exact path+mode+blob matches a release snapshot but is absent from incoming. Cost: cannot cover these files (pre-genesis, no history). A hand-kept tuple list would be the stored per-file table Q36 rejected. Changes the markerless "retires nothing" rule.
- Not offered: retiring the relay rule alone. It fixes this rule, not the class.

## Q2 · Offer reservation on non-offer builds (#143)
- 2a (recommended): split routes. `offer-data-extraction-prep` = data-extraction-prep + prep/offer-reservation in its current order. data-extraction-prep drops it. advertising-landing-page.md:103 switches. Each route names exactly what runs (route-required lock, brief.md:16), and the validator stays honest per route. Cost: two route lists of 8 and 9 entries must stay aligned. A shared prefix change touches both.
- 2b: one route, offer-reservation inputs become conditional on a bound offer_slug, and the subroutine no-ops without it. Cost: a multi-mode subroutine. The validator can no longer tell a non-offer build from an offer build that forgot offer_slug, so a landing page can skip reservation and collide with site routes (offer-reservation.md:75-76 protections lost silently).
- Plain repair either way: offer-reservation.md body table (:55) matches the frontmatter `required: workspace`.

## Q3 · Targeted route inputs (#155 side)
- 3a (recommended): `targeted` means apply-change only in every skill, matching the seven that already do. Remove missing-slots from compositions targeted, missing-fields/failing-checks from dev-build-astro targeted, missing-sections/violations from write-content targeted. Repairs stay reachable through their batch repair maps. Union validator unchanged. A one-file edit then needs only its own inputs. Cost: three skills' route tables and docs (SKILL.md subroutine tables, delegation.md stays correct). Done-criterion: each repair.kind still resolves and runs through its batch worker after removal.
- 3b: split compositions only (targeted = apply-change, repairs via batch). Cost: dev-build-astro focused edits from delegation.md:31 keep owing path and spec_path, the same bug one skill over.
- 3c: keep bundles, validator requires only the inputs of the subroutine the agent will run. Cost: the validator cannot know that before the run. Reintroduces runtime selection the route-required lock removed.

## Hook test budget (#133)
- Moot (A). The failing test (write-lane-reachability.test.ts:866, loop :906) spawns pretool-bash-astro-init.ts. bash-capabilities Taken deletes that hook in full and trims this file's Bash cases :590-1175 (operation-capability.md:27,30). The remaining spawns are 4 Write spawns at :542 and one at :576. Propose closing the fork and closing #133 on GitHub with the bash-capabilities leaf as deliverer when it lands.

## Aside (out of scope, one line)
- admin-design-mini-blueprint SKILL.md:101 example uses `route: apply-change` for dev-build-astro, which has no such route.

## Pitfalls (A)
- Q1 scan set comes from the updater's reader, so the selftest and the updater can never disagree about ownership.
- Q2 tests: a non-offer handoff validates without offer inputs, an advertising-landing-page handoff without workspace is refused.
- Leaves are designed from HEAD, never ported from Stopsol's local route patch (release dbfc9b7db).

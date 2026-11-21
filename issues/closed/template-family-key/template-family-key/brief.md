# Brief: template-family-key

## What

#744. Each template composition file is its own family, keyed by its file basename.

- `_shared/scripts/family-membership.ts` `loadCompositions` gives each template a key equal to its file basename without `.json`; `templateType` stays a label. `resolveFamilies` uses the key for sorting, `familyOf`, diagnostics (`EMPTY_FAMILY`, `PAGE_IN_TWO_FAMILIES`, `FAMILY_MEMBER_NO_WRITER_PAGE`) and the printed `families` map. The loader comment "templateType (lowercased) wins over basename" is rewritten, since dev-build-emdash still imports the function.
- `_shared/scripts/image-slot-assignment.ts` assign joins each template doc on its own key.
- `dev-build-astro/subroutines/phases/page-assembly.md` step 2: the parenthetical defining `<param>` names the template file key the resolver prints.

Observable outcome: ten Buffalo-shaped templates sharing four types resolve to ten families with every member page listed.

## Why

#744: families were keyed by `templateType`, and the planner writes one template per wireframe group, several sharing a type, so later files overwrote earlier ones (58 of 123 pages listed, exit 0) and the image assigner gave sibling templates the surviving page list.

## Done-criteria

1. #744 Expected behavior: two template files sharing a `templateType` with disjoint pages each appear in `families` under their own file basename with all their pages. Proof: a case in `bun test --isolate ./.claude/hooks/tests/family-resolver.test.ts`, failing on main.
2. `image-slot-assignment.ts assign` over those two files with different slot layouts gives each member its own template's slots. Proof: a case in `bun test --isolate ./.claude/hooks/tests/image-slot-assignment.test.ts`, failing on main.
3. A page listed in both files fails `PAGE_IN_TWO_FAMILIES` naming both file keys. Proof: the family-resolver case.
4. The family-membership spine, reader-consistency, build-routes, client-voice Gate 0 and landing census replays keep their `families` keys and verdicts (A,D; leaf-review-D P6). Proof: `bun test --isolate ./.claude/hooks/tests/family-membership-spine.test.ts ./.claude/hooks/tests/reader-consistency.test.ts ./.claude/hooks/tests/build-routes.test.ts ./.claude/hooks/tests/client-voice-spine.test.ts ./.claude/hooks/tests/landing-composition.test.ts`.

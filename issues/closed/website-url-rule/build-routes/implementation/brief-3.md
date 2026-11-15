# Brief 3: U3 write-content and design-create-compositions route examples (plan D7)

## 1. Goal
Route and href examples in seven instruction files show concrete root service slugs and the hub at `/services`. None shows a main service under `/services/<service>` (plan D7, criterion 6).

## 2. Numbered acceptance criteria
1. In these files, no example shows a main service route or href under `/services/<segment>`:
   - `.claude/skills/write-content/kit/templates.md` line 17
   - `.claude/skills/write-content/kit/quickref.md` line 90
   - `.claude/skills/write-content/subroutines/prep/init-manifest.md` line 135
   - `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` lines 346 and 399
   - `.claude/skills/design-create-compositions/SKILL.md` lines 317, 318 and 335
   - `.claude/skills/design-create-compositions/kit/contracts.md` lines 287, 288, 318 and 319
   - `.claude/skills/design-create-compositions/subroutines/prep/page-planner.md` lines 143, 146, 238 and 241
2. Replacements:
   - `/services/[service-slug]` -> `/[service-slug]`
   - `/services/[slug]` -> `/[slug]`
   - `/services/[related]` -> `/[related]`
   - `/services/plumbing` -> `/plumbing`
   - `/services/electrical` -> `/electrical`
   Keep each file's slash style. A hub entry stays `/services`. If a surrounding example's other fields (unit ids, slugs, labels) restate the old prefix, keep them consistent with the new route.
3. No URL rule prose is added (no sentence explaining how routes are chosen). Only example strings change.
4. Planned test (committed; do not edit): `.claude/hooks/tests/build-routes.test.ts` case "Q4 example files show no main service under /services/<service>" lists no hit in these seven files. Hits in dev-build-astro files belong to another worker.

## 3. Read-first list
- The seven files above, around the cited lines.
- `.claude/hooks/tests/build-routes.test.ts` (`Q4_FILES` and the regex `(?<![\w.-])/services/[\w[<{$]`)
- `/home/ivan/.akrogon/releases/d44920b8d45e0713450b374d9f0ec18bce5a2112/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces
Owned paths: exactly the seven files above. No prerequisite. No shared test resource.

## 5. Do-not, reasons and exceptions
- Do not edit dev-build-astro, arch-create-ia, test-audit-technical-seo or any fixture or test. Other units and leaves own them, and tests are locked.
- Do not rename data folders such as `src/data/services/`. Data names stay (design Exclusions).
- Do not add URL rule prose. It belongs only in arch-create-ia `kit/contracts.md`.
- Exception: a revised brief from A.
Reasons restated: owned paths only, locked tests, data names stay, and rule prose has one home. The only exception is a revised brief from A.

## 6. Ordered steps
1. Edit the seven files (criteria 1-3).
2. Run section 7 and confirm none of the seven files appears in the Q4 case's hit list.
3. Commit with the message `docs(write-content,design-create-compositions): root service route examples (build-routes D7)`. Do not add a co-author line.
Advisory size: 7 files, under 16 turns.

## 7. Commands
- `bun install --frozen-lockfile --backend=copyfile` once in your worktree.
- `akrogon run-check --name u3-q4 -- bun test ./.claude/hooks/tests/build-routes.test.ts -t "Q4 example files"` (it may still fail on dev-build-astro hits only).

## 8. Done-when, evidence and report
Done when criteria 1-4 hold and the commit exists. Return the commit ID, the `check u3-q4:` line and any remaining hits.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

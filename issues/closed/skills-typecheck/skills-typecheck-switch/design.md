# Design: skills-typecheck-switch

## Binding decisions, verbatim

### The approved block change (forks/signposts.md `## Needs`, N4 late item 2026-11-14 for skills-typecheck)

Operator answer 2026-11-14T08:38:23Z, door t3k, verbatim: "D1 yes any failure | D2 yes | D3 yes | D4 all as recommended". D3 is this item: "`skills:typecheck`, part of the blocking `framework:verify:cheap`, stops being a fixed list of 131 files and becomes `tsc --noEmit -p tsconfig.skills.json`, which type-checks every `.claude/skills/**/*.ts` script at strict as soon as the file exists ... Test files, `fixtures/` and the dev-build-astro `kit/` pattern files that only compile inside a client site stay out by one stated rule in that config. ... (b) The two merge-only checks `test:migrate-deploy-workers:typecheck` and `test:redirect-continuity:tsc` go, since their 20 files move into the cheap check." Resolved: "skills-typecheck yes with (b)".

N4 correction, 2026-11-14 (A, check-shape Taken): 16 of the 20 merge-only roots move into cheap; the 4 `test/live` roots of `test:migrate-deploy-workers:typecheck` (`dev-cf-workers-deploy/test/live/media-range-live.ts`, `media-range-live.test.ts`, `dev-build-emdash/test/live/cache-proof-live.ts`, `cache-proof-report.ts`) and 37 of today's 131 `skills:typecheck` roots (test files, a kit fixtures capture and the hooks fixture `build-slice-technical-pack.ts`) leave type checking under the same approved rule. Inside that approval.

### check-shape Q5 (forks/check-shape.md Taken, A's pick under full autopilot, not operator words)

`ahrefs:typecheck` and `tsconfig.ahrefs.json` are deleted in the switching leaf; not a change to what blocks (no chain runs it). Rejected: keep; fix and wire. Its 10 test files lose a check that never ran in verify; every non-test file it included is in the new program.

### check-shape Q1 to Q4

The config itself is leaf skill-type-fixes' and is excluded here; this leaf does not edit `tsconfig.skills.json`. Q3 recorded: `build-slice-technical-pack.ts` leaves type checking (fixtures-out rule); cheap still runs it through `.claude/hooks/tests/fixtures/backlink-audit-spine/replay.ts`.

### backlog-and-leaves Q2 (forks/backlog-and-leaves.md Taken, A's pick under full autopilot)

Leaf 2 `skills-typecheck-switch`, blocked-by leaf 1 (it is red until leaf 1 is on main): `skills:typecheck` becomes `tsc --noEmit -p tsconfig.skills.json`, the three old checks and `tsconfig.ahrefs.json` go with their chain entries, the lesson retires; it fixes a small straggler set at its base, and a large one becomes a new fix leaf. Reason: the block change stays small, separate and revertible. Binding: an undefined the compiler flags is first traced to its caller, parser or existing refusal; no new throw or fallback without a named behavior change and its proof. No AREA.md note: the `exclude` block is the one record; `.claude/skills/AREA.md` line 7 ("typechecks skill scripts") stays true.

### Signposts

1a, 3a, 4a (forks/signposts.md Taken). This leaf carries the operator's approved change to what blocks and no other.

## Standing design

Installed path: /home/ivan/.akrogon/releases/d44920b8d45e0713450b374d9f0ec18bce5a2112/skills/chart-issues/assets/standing-design.md (linked from /home/ivan/.claude/skills/chart-issues/assets/standing-design.md).

Interpretation for this leaf: criterion 2 is the new behavior's deliberate break, run by hand in the worktree and recorded in the report; it needs no committed test and no machinery (the repo's own `tsc` and a temporary file). The lesson retirement follows the lesson rule's Retire clause: this leaf removes the mechanism (the list), so it removes the line and appends `Applied` in the same diff.

## Leaf architecture

Owned surfaces:
- `package.json` scripts: `skills:typecheck` set to `tsc --noEmit -p tsconfig.skills.json`; `test:migrate-deploy-workers:typecheck` and `test:redirect-continuity:tsc` and `ahrefs:typecheck` deleted; `framework:verify:rest-d` loses its `test:migrate-deploy-workers:typecheck` member; `test:redirect-continuity` keeps `test:redirect-continuity:fixtures` as its one member (a `bun run --sequential` over one name, or the name's command directly: `Open for the plan:`, whichever keeps the public `test:redirect-continuity` command and its chain membership).
- `tsconfig.ahrefs.json`: deleted.
- `learnings/LESSONS.md` (the 2026-11-13 skills-typecheck line) and `learnings/history/2026-11-13-skills-typecheck-fixed-list.md` (append the `Applied` line).
- Straggler errors: errors `tsc --noEmit -p tsconfig.skills.json` reports at this leaf's base that landed on main after skill-type-fixes. When they are at most 5 errors in at most 2 files and no fix adds a branch, throw or default, the leaf fixes them under skill-type-fixes' fix rule (at the source, no suppression, no exclusion list) and owns those files for the lines the fixes need. Otherwise it fixes none, makes no `package.json` edit, and ends the pass with implement-issue's red-criterion stop (`akrogon phase skills-typecheck-switch failed --reason "criterion 1 red: <n> straggler errors in <files>"`) with the error list in `implementation/report.md`; the door charts a fix leaf and adds it to this leaf's `blocked-by` (C, D).

States and consumers the change alters:
- `framework:verify:cheap` (consumer of `skills:typecheck`): its program grows from about 333 files to about 627 and its run time stays about 4 to 5 s (measured 2026-11-14). Every open leaf whose base carries a new skill-script type error goes red on rebase: that is the intended block.
- `framework:verify:rest-d` and `test:redirect-continuity` (`framework:verify:rest-b` reaches it): lose only the deleted members.
- Consumers: `tsconfig.skills.json` reaches consumers through the generic release apply (`admin-factory-update/scripts/run-factory-update.ts` excludes only `root-files.ts` `SHARED_ROOT_PATHS`), and `package.json` scripts are key-merged; a consumer gets both on `framework:update`.

Exclusions with owners:
- `tsconfig.skills.json`, the devDependency and the fixes it delivered: leaf skill-type-fixes. Stragglers follow the rule above (B).
- Type-checking test files (604 to 671 strict errors): out of #621 by the operator's rule; not opened here.
- `fingerprint:typecheck`, `hooks:typecheck`, `hooks:typecheck:state-fixtures`: unchanged (fingerprint's roots sit mostly outside `.claude/skills` and cheap runs it).

Necessary dependencies: blocked-by skill-type-fixes.

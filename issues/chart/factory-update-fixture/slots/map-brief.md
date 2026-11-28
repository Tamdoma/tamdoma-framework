# Map brief: factory-update-fixture

You are a consultant on a charting door. Build your own independent territory map for this chart. Do not read any other seat's map (`map-A.md`, `map-B.md`, `map-C.md` in this folder) until you have written yours.

## Intake

Read `/home/ivan/Work/infra/tamdoma/framework/issues/chart/factory-update-fixture/INTAKE.md` whole. It holds one GitHub report copied verbatim: #864 (`bun run test:factory-update` fails `project-wrangler.fixtures.ts` in a consumer that has fetched `tamdomasource/main`: OLD_BASE 5234db46 exists as an object, so `requirePinned` lets the fixture run, but OLD_BASE is not on the first-parent release chain the updater walks, so `run-factory-update.ts` refuses "Genesis ... is not on the first-parent release chain of ...").

Goal (from INTAKE.md `## Scope`): `test:factory-update` passes in a consumer that has fetched the framework.

## Locks (the session's signposts, operator answers)

Read `/home/ivan/Work/infra/tamdoma/framework/issues/chart/factory-update-fixture/forks/signposts.md` sections `## Question`, `## Taken` and `## Needs`. The answers in force:

- 2a carried: one home per fact; one executable contract every side imports; hooks keep hard safety and spend guards only; a test exists only as a done-criterion's proof, the leaf deletes tests it makes redundant, and a limit, timeout or wait raise is never a fix; new walks only, no migration code; paid launches through `akrogon run-check` under the standing 3b answer.
- 3a: a new report asking for something an earlier chart rejected is re-decided against the earlier recorded reason; the new report is new evidence. For #864 the earlier decision is Q1 of `/home/ivan/Work/infra/tamdoma/framework/issues/chart/mirrored-seeds-617-630/forks/test-portability.md` `## Taken` (2026-11-13): the live-tree fixtures skip when a pinned object is absent ("A fixture whose pinned object (`PUBLISHED_RELEASE`, `OLD_BASE`) is absent throws an error with a fixed `name`"), and Q1's rejected options (b) recorded inputs and (c) hiding the update path. Read that fork's `## Proofs` too (P3 tested only a framework worktree).
- 4a: fix at the producer: remove the option or rule that makes the miss, add a check only where the producer cannot prevent it.
- Needs: N1 declined (fixtures are synthetic; consumer files are read as evidence only). No key is foreseen.

## Live surfaces (framework repo, `/home/ivan/Work/infra/tamdoma/framework`)

- `.claude/skills/admin-factory-update/test/fixture-harness.ts` (`requirePinned`, `FixtureSkip`, `cloneSharedFramework`, `publishFixtureRelease`, `WORKTREE_ROOT`)
- `.claude/skills/admin-factory-update/test/project-wrangler.fixtures.ts` (the failing fixture) and the other `requirePinned` callers: `transition-single.fixtures.ts`, `transition-five.fixtures.ts`, `wrangler-removed.fixtures.ts`, `bun-pin-drop.fixtures.ts`
- `.claude/skills/admin-factory-update/test/release-publisher.ts`, `scripts/release-build.ts` (`buildReleaseCommit`: parents [previous release, ref])
- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` (the genesis provenance walk: `rev-list --first-parent <incoming>` must contain genesis)
- `.claude/skills/admin-factory-update/test/run-fixtures.ts` (SKIP on `error.name`), `run-fixtures-proof.test.ts`, `fixture-harness-proof.test.ts` (the requirePinned skip case)
- `package.json` script `test:factory-update` and how a consumer receives these test files (release drops)
- Closed leaves from the earlier chart: `issues/closed/` folders `portable-framework-tests`, `fixture-clock` (find the update-fixture-portability leaf)
- A consumer with `tamdomasource/main` fetched is not on this host as the reporter's repo (`MDConsultingNY/mdconsultingny`); other MDConsultingNY consumers under `/home/ivan/Work/personal/MDConsultingNY/` may be read as evidence only (N1), never copied into fixtures.

Find others you need yourself.

## Task

Write a proportional territory map: the material forks that change the outcome, the questions a practitioner would ask (git first-parent history, shared clones, test skip semantics), and pitfalls over the work's lifetime, with what each option could break or invite later and not only now. Ground every claim in an inspected file and function (no line numbers needed) or name what you could not inspect. Say: what the right run/skip condition is for each `requirePinned` caller (does each also break in a fetched consumer?); whether the fix belongs in the harness's skip test, the fixtures' setup, or not shipping these fixtures to consumers (4a); how Q1 of test-portability is re-decided under 3a; and whether this is one leaf. Mark each fork you think evidence alone can settle. Name every outside operation a leaf would call, so the door can prove it before handoff. A free local reproduction (a scratch clone shaped like a fetched consumer) is welcome; keep scratch under your own temp dir and remove it.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges. Code files that are the subject of this chart may be read whole.

## Return

Write your map to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/factory-update-fixture/slots/map-<your slot letter>.md` (B writes `map-B.md`, C writes `map-C.md`). Then run:

`hc send t1xr "done <your slot letter>: <your return path>"`

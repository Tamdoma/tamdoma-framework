# Map brief: consumer-repo-runs, slot D

You are slot D, mapping independently. Do not read any other slot's map file (`map-*.md` in this folder) until told.

## Task

Write the opening territory map for this chart. Outcome sought: `framework:update` and `framework:verify` work inside a consumer repo. Two reports:

- #690: `finding-records.test.ts` `baseKinds()` falls back to `git merge-base HEAD origin/main` when `AKROGON_BASE` is unset. In a consumer, `origin` is the consumer's own repo (framework updates come from the pull-only `tamdomasource` remote), so the base is a consumer commit without `verify-network.ts`, and `framework:verify` stays red on every run, which the write-satellite-content content-finalize route turns into residue the operator must accept.
- #692: `framework:update` exits 1 with `refusal: package.json dep.wrangler newly claimed consumer name` on a consumer whose Astro site lives at the repo root and already lists its own `wrangler` (`^4.105.0`, needed by `@astrojs/cloudflare` peer `^4.125.0`), because the release now declares root `devDependencies.wrangler: 4.54.0` (from the #590 fix). The refusal names no way out, `--overwrite` does not help, and setting the root to 4.54.0 clears it but leaves the adapter's peer range unmet.

Intake (read in full, it holds each report verbatim): /home/ivan/Work/infra/tamdoma/framework/issues/chart/consumer-repo-runs/INTAKE.md

Live surface (repo /home/ivan/Work/infra/tamdoma/framework at HEAD 0c067142e, read-only; other landings move HEAD, record the sha you read). Starting points named by the reports; verify each at HEAD, the reports were read on older installed copies:
- #690: `.claude/skills/write-satellite-content/test/finding-records.test.ts` (`baseKinds`), and every other test or script that falls back to `origin/main`, `origin/HEAD` or another git base when `AKROGON_BASE` is unset (for example `.claude/skills/admin-factory-update/scripts/schema-producer-gate.ts`, `.claude/hooks/tests/verify-aliases.test.ts`, `.claude/skills/write-satellite-content/test/chrome-label-context.test.ts`, `.claude/skills/admin-emdash-fleet/test/backup-site.test.ts`; find the rest). Also how a consumer's remotes are set up (`.claude/docs/getting-started.md`, `admin-factory-update`), what the release ships to consumers (release-strip; #618 was the same class), and which consumer routes run `framework:verify` and treat a red as residue (write-satellite-content content-finalize).
- #692: `.claude/skills/admin-factory-update/scripts/root-files.ts` (`planPackage`, `ownedNameReason`, the newly-claimed branch), `.claude/skills/admin-factory-update/test/root-package-conflict.fixtures.ts`, `project-wrangler.fixtures.ts`, `.claude/skills/_shared/libraries/wrangler-bin.ts`, `dev-cf-pages-deploy/data/wrangler-version.txt` and `dev-cf-workers-deploy/data/wrangler-version.txt`, the root `package.json` wrangler pin and why it is at the root. Note the updater runs from the installed (older) release, so a fix in the incoming release reaches only the run after it lands.
- Prior charts (read each folder's CHART.md first, then only what you need): /home/ivan/Work/infra/tamdoma/framework/issues/chart/{root-dependency-ownership,consumer-repo-health,framework-update-clean,framework-update-recovery,legacy-update-adoption,release-hygiene,update-lockfile,verify-gate}/, plus `learnings/LESSONS.md` and `issues/closed/` leaves found by grep (for example #590, #565, #618). root-dependency-ownership holds operator Q39 on root package.json name ownership; treat its Taken answers as locks unless a seed shows them wrong.
- Consumer checkouts (read-only): /home/ivan/Work/mutual/flexadur (the #692 consumer, root-level Astro site); drc360 (#690) is not checked out locally.

Locks (session signposts): /home/ivan/Work/infra/tamdoma/framework/issues/chart/consumer-repo-runs/forks/signposts.md, sections `## Taken` and `## Needs`. In short: delete a check that cannot prove its claim and name what still catches the failure (2a); add a check only with owner, evidence, failure and recovery (3a); self-tests are one passing and one failing case on the property (4a); a check runs only on evidence the site can have, a missing artifact gets a named recovery, never a silent pass or dead end, and `framework:update` migrates state only where the value is derivable (5a); reproduce each seed at head, close a seed already fixed (6a); one leaf per root mechanism (7a). Hard limits: charting proofs and leaves read client repos read-only; no live client writes, deploys or paid calls without an operator grant row; committed fixtures use scrubbed synthetic domains.

Operator instruction for every map of this session (verbatim): "Make the consultants and yourself check if there are systemic issues and if something needs to be simplified Or cut down so that the system could work better. Think about it as a system stinker. Look at all the reinforcing and balancing loops and all of the stock and flow analysis to find the actual problems so the essence gets fixed and these don't pose future problems."

You may run read-only commands and existing tests (for example `bun test --isolate <file>`), and build scratch git repos or copies under /tmp/consumer-repo-runs-d/ only (for example a scratch clone whose `origin` points elsewhere, or a copy of a consumer package.json); write nothing in either repo or any consumer checkout. Do not run `framework:update` against a real consumer checkout, run no CPU load generators and no `framework:verify`; other landings share this host.

## Map parts

1. Reproduction at head: for each report, does the defect exist at HEAD, and how did you show it (command or inspected path:line, result, date)? Say if a report is already fixed and by what.
2. Mechanism: the cause of each, with path:line, and whether the two share a root mechanism (for example "framework code assumes it runs in the framework repo").
3. Systems: the loops and stocks that keep producing consumer-only failures (tests whose base or fixtures exist only in the framework repo, root-level files shared between framework and site, fixes that reach consumers one release late through the installed updater), and what removing one part would fix the class.
4. Forks: each material decision with options, what each could break or invite later, and your pick. Include the leaf split and the destination repo per leaf.
5. Pitfalls and what removes each.
6. Outside the intake: related findings recorded, not leaves.

Every claim carries path:line or a command result. Mark low confidence. Keep the map under 120 lines.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges.

## Return

Write your map to /home/ivan/Work/infra/tamdoma/framework/issues/chart/consumer-repo-runs/slots/map-D.md, then run:

hc send t1xr "done D: /home/ivan/Work/infra/tamdoma/framework/issues/chart/consumer-repo-runs/slots/map-D.md"

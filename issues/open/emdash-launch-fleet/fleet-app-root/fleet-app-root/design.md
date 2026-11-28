# Design: fleet-app-root

## Binding decisions, verbatim

### One app root (#892 #906, run-setup `--repo`) (/home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-launch-fleet/forks/app-root.md, `## Taken` and chosen option)

- 1a (recommended) `createFleetRunner` takes `Pick<SiteContext, "account" | "appRoot">` (the drill passes `{account, appRoot: worktree}`); run-setup's `--repo` and setup.md's `repo_root` are deleted (cwd like the others); health-site reads `EMDASH_TOKEN` from `<appRoot>/.env` with launch's reader moved into `secret-env`, registering the value for redaction, halting `MISSING_ENV` with variable and path when absent. Proof at the script boundary: a subfolder fixture site through `resolveSite`, recording Wrangler stub in `<repo>/website`, live calls faked.

Pitfalls avoided: the next script repeating the root bug (type plus boundary test, signpost 6a); token missing from redaction (B rebuttal D2); `website/website` from a relative `--repo`.

A's pick under full autopilot, not operator words: 1a. Reason: signposts 1a and 6a (fix at the owning layer, name why #197 missed it: the root stayed a free string and the pin test never ran a script). Standing dissent: none (C's fallback withdrawn in rebuttal).

### Signposts (/home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-launch-fleet/forks/signposts.md, `## Taken`, items that apply)

- 1a: one home per fact; remove the cause and delete what it makes redundant, add only what removal cannot prevent; fix once at the layer that owns the invariant; a deterministic test at the real boundary over fixtures and recorded output, live runs only where a fixture cannot hold the defect; new walks and builds only, no migration of live state.
- 4a: framework fixes reach new builds and walks; repairing a consumer's live state or records is consumer work, recorded only.
- 5a: done-criteria run over recorded responses or local wrangler/workerd; an outside contract a leaf relies on is observed once at charting by the smallest read-only call; no live change.
- 6a: a recurrence after a delivered fix (#892/#197) names why the earlier proof missed it and fixes that cause.
Operator instruction in force (door message 2026-11-28, whole handed list): "Come up with the easiest, most elegant solutions that will solve most of the problems. Always lean towards reducing complexity and reducing the lines of code instead of adding on top of them. Simplicity, clarity, and elegance."

/home/ivan/.akrogon/releases/54387e430cb8d2ad8d660e460509451348a9eec1/skills/chart-issues/assets/standing-design.md

Interpretation: every change here has one right answer per input and gets a deterministic test at the script boundary over fixtures; no live call. No fallback: the token comes from one file, and a missing one halts. The runner signature removes the accidental repo root; the script-boundary test removes the recurrence cause signpost 6a names (#197 fixed call sites and the pin test passed roots by hand, never ran a script).

## Leaf architecture

- Owned: `admin-emdash-fleet/scripts/libraries/fleet-runner.ts` (`createFleetRunner`), the six scripts' runner calls, `run-restore-drill.ts` worktree runner, `run-setup.ts` (`--repo` removed), `health-site.ts` token read, `scripts/libraries/health-checks.ts` check 6; subroutine docs `admin-emdash-fleet/subroutines/phases/{backup,health,schedule-install,register,setup}.md` (declarations, setup command line, health token line), `admin-emdash-fleet/SKILL.md` setup row; scripts `backup-site.ts`, `run-register.ts` and tests `wrangler-pin.test.ts`, `live-probe.ts` (call sites of the new signature; `live-probe.ts` is a live script only the typecheck covers); `_shared/libraries/secret-env/index.ts` (moved reader); `dev-build-emdash/scripts/launch-core.ts` (import of the moved reader only); admin-emdash-fleet tests.
- Consumers: `run-health.ts` spawns health-site with cwd `site.repo_root` (unchanged; the token no longer depends on cwd); `wrangler-bin.ts` builds its bin path from the root it is given (absolute once the context supplies `appRoot`); launch-core's two `EMDASH_TOKEN` reads (same reader, now redaction-registered); launch-core reads no passkey (`admin-session.ts` does, unchanged) (C).
- Open for the plan: the moved reader's name and signature in secret-env.
- Open for the plan: whether `skills:scan` or `contracts:verify` read the changed declarations.
- Excluded: `dist_root` declared `type: path` (B map R5, no report); other emdash scripts reading `EMDASH_TOKEN` from `process.env` (C map P9, no report). Both recorded only in CHART.md.

# Pages wrangler from the project

## Question

Q1. Where does the pages deploy get wrangler? Today `.claude/skills/dev-cf-pages-deploy/scripts/libraries/wrangler-runner.ts` (`createWranglerRunner`, `assertWranglerVersion`) and `.claude/workflow/scripts/run-satellite-update-replay.ts` (`stageLive`) spawn bare `wrangler` from the shell PATH. The workers lane already resolves `<project_root>/node_modules/.bin/wrangler`.

Q2. Which wrangler version does the pages lane run: keep 4.54.0 (its recordings are keyed to it) or move to the workers version 4.143.1?

Q3. What is the one record of the pages version, and what checks it: keep `data/wrangler-version.txt` plus the version assert, read the expected version from root `package.json`, or let `package.json` plus `bun.lock` alone decide? How is a missing binary reported?

### Carries

- Intake: issues/chart/pinned-toolchain/INTAKE.md (#590).
- Opening map: issues/chart/pinned-toolchain/slots/map-merged.md.
- Signposts (A's picks): 3a one simpler part, a fix in a sibling copy is merged into one shared part, not ported a second time; 4a every change to what blocks is the operator's (needs row N4); 5a outside behavior proven by a real reply recorded once; 6a path to built consumers; 7a one named record per internal fact.
- Operator 2026-11-12: "The goal is to always do more with less, even if it means removing redundant and overcomplicated part of the system that creates issues. But the functionality shouldn't be sacrificed, only if it's redundant."
- No needs row covers a Cloudflare token for pages (N7 is a workers deploy target, only if recorded replies do not suffice).
- Related fork: forks/bun-install.md (shares root `package.json` and `bun.lock`).

## Findings

Merged notes: slots/pages-wrangler-merged.md (A,B,C,D). Rebuttals: slots/rebuttal-B.md, rebuttal-C.md, rebuttal-D.md.

Research:
- Cloudflare, install and update Wrangler (https://developers.cloudflare.com/workers/wrangler/install-and-update/, read 2026-11-12 by B and C): install Wrangler locally in each project and run it through the package manager. Registry metadata (B, 2026-11-12): wrangler 4.54.0 `engines.node >=20.0.0`, 4.143.1 `>=22.0.0`.
- Proof W1, A, 2026-11-12: scratch project with devDependency `wrangler@4.54.0` and a `trustedDependencies` list not naming its dependencies, `bun install` → "Blocked 3 postinstalls"; `env -i PATH=/usr/bin HOME=<scratch> node_modules/.bin/wrangler --version` → `4.54.0`, exit 0. No identity, npm registry public. Cleanup: scratch removed. Limits: proves the binary starts without install scripts and without a global wrangler; does not prove any Cloudflare command. D observed the same plus `wrangler deploy --dry-run` on an assets-only config exiting 0, 179 MB, 0.6 s warm.
- Proof W2, A, 2026-11-12: of 15 framework consumers on this machine (folders holding the updater or a `tamdomasource` remote), none declares a root `wrangler`, so the updater's refusal for a consumer value at a release-declared name will not fire on them. Limits: the two reporting consumers are not on this machine.
- Proof W3: P5 in forks/bun-install.md (added release deps reach the consumer manifest) carries the root devDependency to consumers.
- Proof W4, A, 2026-11-12, baseline after leaf review B: existing `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts ./.claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts` at 07d7438ba6, bun 1.4.4 → 471 pass, 0 fail, including "wrangler runner halts WRANGLER_NOT_INSTALLED before spawn when the binary is missing" and "emdash preflight halts WRANGLER_VERSION_MISMATCH on the wrong project-local version". Limits: those tests assert codes and phase, not every message byte.
- Code read 2026-11-12 (A,B,C,D): pages runner spawns bare `wrangler`; workers resolves `<project_root>/node_modules/.bin/wrangler` with `WRANGLER_NOT_INSTALLED`; `_shared/libraries/repo-paths` exports `repoRoot()` (C); pages recordings `data/recordings/wrangler-4.54.0` key on `data/wrangler-version.txt` through `cases.json` `pin_file`, `recording-replay.ts` and `PAGES_PIN`; `recording-pin-stale` compares the text file with recordings only (B,D); workers `project_root: "."` appears only in git-helper tests (C).

Disagreements kept: B would make root `package.json` the one version record and retire the pages text file; B would give a non-zero exit without a version its own diagnostic rather than `WRANGLER_VERSION_MISMATCH`; C would add no standing drift test; B and D would list the halt rename under N4, C would not.

## Taken

A's picks, 2026-11-12, under full autopilot (operator's words in INTAKE.md). These are A's answers, not operator words. Round written in A's terminal; final shape slots/final-shape.md, focused checks slots/final-check-{B,C,D}.md.

- Q1: 1a. Root `package.json` devDependency `wrangler: 4.54.0` (exact), reaching consumers through the updater's existing dependency merge (P5 in forks/bun-install.md, W2). One shared function in `.claude/skills/_shared/libraries/` takes a root and returns `missing` (binary path absent), `failed` (non-zero exit, with stderr and status) or `ok` (parsed version). The pages runner and pages `assertWranglerVersion` use it with `repoRoot()` from `_shared/libraries/repo-paths`; the workers runner and its `assertWranglerVersion` use it with `project_root`, keeping their current messages and halt codes; `run-satellite-update-replay.ts` `stageLive` uses it with the consumer copy's root. The two runner bodies stay separate. Pages tests place their fake wrangler at the fixture root's `node_modules/.bin`. Reason (signpost 3a, a sibling fix is merged into one shared part; 7a): three callers find wrangler today in two ways. Rejected: PATH plus a documented global install (#590 itself); `bunx wrangler@<v>` (second provisioning outside the lock); copying the workers lines (three copies); merging the full runners (most lines differ by lane). Cost: 179 MB per consumer, also for consumers that never deploy a network (D).
- Q2: 2a. Pages stays on 4.54.0; workers keeps 4.143.1 in each site's own project. Reason (signpost 5a): nine real recorded replies are keyed to 4.54.0, no needs row covers a pages Cloudflare token, and the two versions never share a node_modules. Rejected: 4.143.1 now (recapture, token, Node >= 22); a floating range (trips `recording-pin-stale`). A later unification is deploy-lane's or a new intake (D).
- Q3: 3a. `dev-cf-pages-deploy/data/wrangler-version.txt` stays the one record of the tested version; root `package.json` carries the same exact string so the install delivers it; the existing preflight assert compares the installed binary's version with the text file before any change. Pages halt codes: `missing` gives a new `WRANGLER_NOT_INSTALLED` naming the path and `bun install --frozen-lockfile`; `failed` and a different version give `WRANGLER_VERSION_MISMATCH` with stderr and status, or expected and actual. The set of blocked runs is unchanged (C), so this is not a change to what blocks; the new code is shown at the handoff review. Rejected: root `package.json` as the record (B; re-keys the shared recording tooling); no assert (a stale node_modules fails later and less clearly).
- Correction after the focused check, A, 2026-11-12: the proposed framework test comparing root `package.json` with the text file is withdrawn. B found it adds a blocking condition (signpost 4a, operator's), and a drift is not silent: the consumer's preflight halts with expected and actual before any change (C). D's concern stands as dissent: a drifted release reaches every consumer before that halt shows.
- B dissent kept: a non-zero exit without a version should get its own diagnostic, not `WRANGLER_VERSION_MISMATCH`.

Pitfalls avoided, binding for the leaf: the proof runs with a PATH that has node and no wrangler anywhere (C); `bun run test:cf-workers-deploy` passes with workers messages unchanged (C); the new halt code is registered wherever pages halt codes are listed (halt-codes.ts, SKILL.md, preflight subroutine) (C); every pages entry that spawns wrangler is reached by the shared function (C); whichever of `drop-bun-pin` and `project-wrangler` lands second regenerates `bun.lock` from the merged manifest (C,D).

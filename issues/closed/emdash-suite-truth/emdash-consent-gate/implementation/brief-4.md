# Sub-brief 4: gate server switch to the production twin (unit U4)

## 1. Goal

Implement plan decisions D1 and D8 plus the 2026-12-01 implementation note (timeout refinement): `gate-script-execution.ts` serves converted projects through `startProductionEmDash` instead of `startLocalEmDash`, the two doc lines follow, and the emdash gates timeout covers build+boot. Leaf: emdash-consent-gate, criteria 1–2. Settled fact you rely on (planning probe, `implementation/check-prod-dev-verifier-probe-1796120063440-2737946.log`): the same converted project passes `verify-script-execution` on the production twin (`containerGlobal=true loaderRequest=true`) and fails on the dev server — the dev server was the whole defect.

## 2. Numbered acceptance criteria

1. `.claude/skills/dev-build-emdash/scripts/gate-script-execution.ts` imports `startProductionEmDash` instead of `startLocalEmDash` from `../../dev-build-astro/kit/emdash/local-dev` and calls it with the same `{ projectPath: args.projectPath, port, localId: args.localId }` input. Nothing else in the control flow changes: the probe/noop logic, `freePort`, `verifyArgs`, `GATE_STOP_FAILED` handling and `--local-id` default `emdash-src` stay byte-identical in behavior. The header comment is updated where it says the gate starts the project "through kit startLocalEmDash" and where it says `startLocalEmDash` needs Bun globals — `startProductionEmDash` also needs Bun (`Bun.spawn`, `Bun.spawnSync`, `Bun.write`), so the bun requirement stays, reworded.
2. `.claude/skills/dev-build-emdash/verification-gates.json` `script-execution` entry: `timeout_ms` becomes `300000`; the description's "starts the local EmDash site" becomes a production-twin statement (e.g. "starts the production-built twin of the local EmDash site"). No other entry changes.
3. `.claude/skills/dev-build-emdash/kit/quickref.md` step 9: "starts the local site and runs script-execution against it" becomes the production-twin equivalent (e.g. "starts the production-built twin of the local site and runs script-execution against it").
4. `.claude/skills/dev-build-astro/verification-gates.json` `script-execution` description: the sentence "Accepts a project with no analytics config or no declared container, which the gate reports as noop." stays; the fails-closed sentence is updated so it covers a bridge whose listener never applies the dispatched consent update — e.g. "fails closed on unsupported container types, on a missing accept control, on a bridge that never loads the provider, and on a bridge whose listener never applies the dispatched consent update". Nothing else in that file changes.
5. `bunx tsc --noEmit -p tsconfig.skills.json` (or the repo's configured skills typecheck script `bun run skills:typecheck`) passes — the import swap must typecheck.
6. `timeout 180 bun test --isolate ./.claude/skills/dev-build-emdash/test/gates/script-dist-binding.test.ts` passes (it exercises the wrapper's probe-phase error paths, which must not start a server — unchanged behavior).

## 3. Read-first list

- `.claude/skills/dev-build-emdash/scripts/gate-script-execution.ts` — the file you edit, whole (140 lines).
- `.claude/skills/dev-build-astro/kit/emdash/local-dev.ts` — `startProductionEmDash` signature and behavior; NOT edited.
- `.claude/skills/dev-build-emdash/test/gates/script-dist-binding.test.ts` — the wrapper consumer test; read to confirm which branches it exercises.
- The implement-issue skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

Owned paths (edit nothing else):

- `.claude/skills/dev-build-emdash/scripts/gate-script-execution.ts`
- `.claude/skills/dev-build-emdash/verification-gates.json`
- `.claude/skills/dev-build-emdash/kit/quickref.md`
- `.claude/skills/dev-build-astro/verification-gates.json`

Interface: `startProductionEmDash(input: { projectPath: string; port: number; localId: string; host?: string; deadlineMs?: number }): Promise<{ origin: string; stop: () => Promise<void> }>` — same return shape as `startLocalEmDash`. No preceding worker output consumed; no shared test resource. Worker worktree creation commit: `ead9da02d30d877ee8b20e1d05e140418704e8d3`.

## 5. Do-not, reasons and exceptions

- Do not edit `local-dev.ts` — both starters are explicitly not owned by this leaf (design). Exception: none.
- Do not edit any test, fixture, verifier script, or spine/route-fidelity file — sibling units and locked tests own them. Exception: none.
- Do not change gate CLI flags or add configurability (no `--dev` flag, no env switch) — production parity is the contract; the dev server is the defect, not an option. Exception: none.
- Do not run spine.test.ts or route-fidelity.test.ts — those are A's criterion proofs; your targeted commands are in section 7 only.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling worker's edit. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft ead9da02d30d877ee8b20e1d05e140418704e8d3` and make the unit's returned commit once.
- Run commands unattended: write no command that waits on a human; write no poll or sleep loop; run a slow command once in the foreground with the tool timeout above its expected run time and wait on its exit inside your turn; re-express a harness denial inside the same grant and identity, never around a secret, `.env` or grant rule — when no permitted formulation answers, return a mismatch with the denial text verbatim; name no env file path on a command line; a value you need that is not declared is a mismatch, not a formulation to work around. Reason: no human answers a seat's command; there is no exception.
- Do not stop any process by command-line pattern; `akrogon stop-run <run-id>` or return as stuck. Reason: the pattern matches every leaf's runs on the host.

## 6. Ordered steps

1. Read `gate-script-execution.ts` whole and `startProductionEmDash`.
2. Swap import and call; update the header comment.
3. Update the two `verification-gates.json` entries and `quickref.md` per criteria 2–4.
4. Run the commands in section 7; expect green.
5. Commit as ONE commit on top of the creation commit, message `fix(script-execution): gate serves the production twin` (or equivalent), body naming criteria 1–2 and the timeout source (240 s kit start deadline + verifier browser budget). These files are not matched by the test-file rule — verify with `git show --name-only`; no `Test-Change` trailer expected.
6. Fill section 8 and return.

Advisory size: 4 files, under 15 turns.

## 7. Commands

- `bun run skills:typecheck` — typecheck the swap.
- `timeout 180 bun test --isolate ./.claude/skills/dev-build-emdash/test/gates/script-dist-binding.test.ts` — wrapper probe-phase behavior unchanged.
- Run both from the worker worktree root after installing dependencies if `node_modules` is absent: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
- A runs criterion proofs (spine, route-fidelity) separately — never yours.

## 8. Done-when, evidence and report

Done when both commands are green and the four files carry exactly the scoped edits in one commit. Command output you keep goes through `akrogon run-check --name <label> -- <cmd>` citing the printed `check <label>: <exit> <path>` line. Paste at most a short excerpt in the report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

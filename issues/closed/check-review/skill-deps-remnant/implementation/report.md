# Report: skill-deps-remnant

Serial-solo run (every wave held one unit, per plan). No workers, no sub-briefs.

## Base and head

- Base (`AKROGON_BASE`): `cafcde718c1a720e4d0799a8ab7acd3e7d9ed8f7` (also `origin/main` tip at fetch — no rebase movement needed)
- Committed head: `b0d93e3bc1209a9b4f8cfe587b0f0be648462b97`
- Refresh: fetch 2026-11-13; `origin/main` == HEAD already, branch unchanged.

## Changed files

- `.claude/hooks/validation/validate-skill-deps.ts` — deleted (D1): imported nowhere, registered nowhere; `grep -rlnE "validate-skill-deps|validateSkillDeps" --exclude-dir=issues .` returns nothing after deletion.
- `.claude/skills/AREA.md` — line 33 replaced (D2): old line claimed hooks block skill invocations on `skill-dependencies.yaml`/shape contract (false); new line names only `skills:scan`/`sections:scan` inside `framework:verify:cheap` and states nothing checks the yaml is current.

One commit: `b0d93e3bc1 fix(skill-deps-remnant): delete unreached validate-skill-deps and correct skills AREA.md claim`. No test files touched — no `Test-Change` trailer required. No `issues/` files on the branch.

## Commands run

- `flock $(git rev-parse --git-path akrogon-install.lock) sh -c 'bun install --frozen-lockfile --backend=copyfile'` — first `bun run hooks:typecheck` attempt exited 127 (`tsc` not found, deps absent); setup installed 845 packages, then the typecheck ran.
- Criterion 1 proof: `akrogon run-check --name c1-deps-remnant -- sh -c 'test ! -f .claude/hooks/validation/validate-skill-deps.ts && ! grep -rlnE "validate-skill-deps|validateSkillDeps" --exclude-dir=issues .'` → `check c1-deps-remnant: 0 .../check-c1-deps-remnant-1794602198860-3321792.log` on `b0d93e3bc1`. (Planning red: `check c1-deps-remnant: 1` on `cafcde7` — file still present.)
- Criterion 2 proof: `akrogon run-check --name c2-area-line -- sh -c '! grep -q "block skill invocations" .claude/skills/AREA.md && grep -qF "run inside \`framework:verify:cheap\`" .claude/skills/AREA.md && grep -qF "nothing checks that it is current" .claude/skills/AREA.md && grep "\"framework:verify:cheap\"" package.json | grep -q "skills:scan" && grep "\"framework:verify:cheap\"" package.json | grep -q "sections:scan"'` → `check c2-area-line: 0 .../check-c2-area-line-1794602198990-3321942.log` on `b0d93e3bc1`. (Planning red: `check c2-area-line: 1` on `cafcde7` — old line still present.)
- Validation (design-named): `akrogon run-check --name c1-typecheck -- bun run hooks:typecheck` → `check c1-typecheck: 0 .../check-c1-typecheck-1794602208493-3322829.log` on `b0d93e3bc1`. First attempt before setup: exit 127 `tsc: command not found` (`check-c1-typecheck-1794602200497-3322173.log`), resolved by the printed `setup`, not a product failure.
- `akrogon verify` on committed head `b0d93e3bc1` → `verify leaf b0d93e3bc1209a9b4f8cfe587b0f0be648462b97: green` (all `checks.cheap` commands: install + `akrogon guard own-modules` + `framework:verify:cheap`).

## Done-criteria evidence

1. `validate-skill-deps.ts` is gone and no file outside `issues/` names it — proven by `c1-deps-remnant` exit 0 (absence assertion + whole-tree reference grep) plus `c1-typecheck` exit 0.
2. `.claude/skills/AREA.md` no longer says hooks block skill invocations, names as checks only scans that run, and says nothing checks `skill-dependencies.yaml` is current — proven by `c2-area-line` exit 0 (old phrase absent, both true claims present, `package.json` confirms both scans inside `framework:verify:cheap`).

## Known limitations

- Nothing checks that `skill-dependencies.yaml` is current — documented by the new AREA.md line, not closed by this leaf (plan D4).
- `check-skill-deps-sync.ts` remains unregistered and unread by any runner (design: recorded, out of scope).

## check.fix 2026-11-13 — F1 repair after operator amendment

First check.fix pass ended `failed` on the locked-premise stop below; the operator then decided (herdr t6, 2026-11-13): amend brief criterion 2 and the design premise — AREA.md must name `contracts:verify` as the existing freshness check, keep the validator deletion and scan descriptions, correct the C2 proof to check the true claim.

Refresh: `git fetch origin`; base `cafcde718c` unchanged, prior reviewed head `b0d93e3bc1`, repair head `4d3d656d0f`. No rebase movement needed; worktree clean.

### Amendments (leaf artifacts, registered checkout)

- `brief.md`: criterion 2 amended — now requires AREA.md to name `contracts:verify` inside `framework:verify:cheap` as the check that `skill-dependencies.yaml` is current; matching clause in `## What` corrected; amendment note appended.
- `design.md`: standing-design premise corrected (`contracts:verify` checks currency) and the facts bullet updated (`contracts-verify.ts` checks currency, not merely reads); amendment note inline.
- `plan.md`: D2 and D4 corrected in place (marked 2026-11-13, review-B F1); criterion 2 section, its condition checks and the Open limitation updated.

### Proof-command correction (plan.synthesis rule)

- Criterion 2, corrected command recorded in `plan.md`: old grep demanded the literal "nothing checks that it is current"; new command greps `contracts:verify` in AREA.md and inside `framework:verify:cheap` in package.json.
- Reason: the criterion's locked observable result was operator-amended; the old command enforced a false phrase.
- Equivalence guard: same tests and cases still run — AREA.md truth assertions plus package.json check-membership assertions; a deliberate break still fails (removing `contracts:verify` from AREA.md or from cheap fails the command); strictly more of the same assertions.
- Red before repair on `b0d93e3bc1` (new command, old AREA.md): `check c2-area-line: 1 .../check-c2-area-line-1794603047801-3811490.log`.

### Repair commit

- `4d3d656d0f fix(skill-deps-remnant): name contracts:verify as the skill-dependencies freshness check` — AREA.md line now names `contracts:verify` inside `framework:verify:cheap` as the freshness check. Before: `b0d93e3bc1`.

### Rerun results on `4d3d656d0f`

- C2 proof: `check c2-area-line: 0 .../check-c2-area-line-1794603057204-3816456.log`
- C1 proof (inputs unchanged, rerun anyway): `check c1-deps-remnant: 0 .../check-c1-deps-remnant-1794603060102-3817678.log`
- Validation: `check c1-typecheck: 0 .../check-c1-typecheck-1794603066286-3822340.log`
- `akrogon verify` on committed head `4d3d656d0f` → `verify leaf 4d3d656d0fb9497794d820f135705bb0dcf3181c: green`

No test files touched — no `Test-Change` trailer. No doc besides `.claude/skills/AREA.md` needed updating (workflow AREA.md already stated the generated-file fact).

## check.fix 2026-11-13 — earlier pass: blocked on locked brief/design premise (resolved by operator)

Refresh: `git fetch origin`; base `cafcde718c` and head `b0d93e3bc1` unchanged — no rebase needed, worktree clean, no commits made.

B's `review-B.md` check.repair hands one item to A: F1 — correct the brief's criterion 2 and locked design premise, then AREA.md, the affected plan proof and report, to acknowledge `contracts:verify` as the existing freshness check.

### Human-only blocker (resolved)

- Input name/ID: brief `brief.md` Done-criteria #2 and `design.md` Standing-design premise — both demanded `.claude/skills/AREA.md` state that nothing checks `skill-dependencies.yaml` is current. Plan D2/D4 inherited the premise.
- Attempted operation: correct `.claude/skills/AREA.md:33` per F1 so it names `contracts:verify` as the existing freshness check.
- Identity reference: akrogon seat A (pi harness, session `infra`, address `t1qh`).
- Error: criterion 2 required AREA.md to say nothing checks the yaml is current, but `bun run contracts:verify` (`package.json:10` → `contracts-verify.ts`) runs inside `framework:verify:cheap` (`package.json:182`) and `hooks:verify:core`, regenerates the expected yaml from live skill contracts and exits 1 when it is stale (`contracts-verify.ts:1289-1307`, failure output at `:1378-1383` telling the agent to run `bun run generate:deps`).
- Owner: operator. Resolution: operator amended the criterion and design premise via herdr t6, 2026-11-13 — F1 repaired above.

Verification of B's trace at head `b0d93e3bc1`: `contracts:verify` listed in `framework:verify:cheap` at `package.json:182`; staleness comparison and `return 1` confirmed in `contracts-verify.ts` source quoted above.

## Cost lines

No paid or live launches. All runs local.

# Review A: area-selector

Base `bbef1c5ad6216aeb2e409558f25f4ae2ce6e7e06`, reviewed head `264c134f4` (commits `1b34ec9b4`, `264c134f4`).

## Scope inspected

Diff = 4 files: `run-test-changed.ts`, `test-changed-ownership.json`, `run-test-changed.test.ts` (new), `package.json` (+1 alias). Plan D1–D8, brief criteria 1–6, design exclusions honored: no `merge_checks` added, `issues/config.yaml` untouched, traversal reused (`reachableScriptNames`), tests use real `git`/`bun` in temp repos.

## Verified against live state

- `bun test ./.claude/workflow/scripts/run-test-changed.test.ts`: 7 pass / 0 fail (implement-time run, re-confirmed by reviewer reading assertions; covers criteria 1–5 including uncommitted+untracked and multi-failure naming).
- `bun run contracts:verify` → `contracts: ok`; `bun run hooks:parity` → 17/0; `bun run hooks:typecheck` → clean after `264c134f4`.
- Live-manifest audit run by reviewer: `selectScripts` over real `package.json` + real ownership map → 70 leaves, `unowned: []`; a `dev-cf-workers-deploy` path selects 13 (12 `always` + owned) — criterion 1 shape holds on the real manifest, not only fixtures.
- Leaf-set math independently confirmed: `framework:verify` minus `:fast` minus root/composition aliases = the `framework:verify:core` list.
- Ownership map spot-audited: `skills:scan`/`sections:scan`/`_shared` validators correctly `always` (folders under `.claude/hooks/` or `_shared/` must not become owned, else shared-path changes would under-select); `integrations/` and satellite workspace folder entries cover the remaining non-skill leaves.
- Unowned-refusal is global over leaves, before selection (code line: unowned computed for all `leafScriptNames`) — matches brief "any area script has no owner", stronger than refusing only selected ones. Good.
- `test:changed` alias is not reachable from `framework:verify`; no self-recursion.
- Docs: `AREA.md` files name selected key files only (e.g. `contracts-verify.ts`); no documented behavior changed; plan's "no doc affected" confirmed.

## Findings

None blocking.

Nits considered and not raised: `spawnSync` error object not logged on missing `bun` binary (host lacks `bun` while running a `bun run` alias — unrealistic source); selection prints counts not names, but `bun run --sequential` echoes each `$ bun run <name>` command line, evidenced by the passing AC5 test asserting both failing names — criterion 5 met by run output, not the banner.

## Verdict

ready — all six done-criteria proven by the leaf's own tests plus `checks` commands; no Fix, no Nit.

## 2026-10-03 re-check after check.fix

Reviewed head `264c134f4` → current `55f4ec775` (B's F1 repair `4dd420bc4`/`55f4ec775` + rebase onto `bd0189e1b`). Repair-diff inspection only:

- `run-test-changed.ts`: one-expression fix — any changed path outside every owned folder selects all leaves. Matches brief Q2 2a literally; earlier `matched.size === 0` branch preserved for the no-change case. Correct.
- `run-test-changed.test.ts`: new `mixed owned and shared changes select every leaf script` test covers the F1 scenario across `_shared`, `package.json`, `bun.lock` with real temp repos. Test-Change trailer present, cites F1 + criterion 2 — justified: it asserts the criterion outcome the old expectation missed, no existing assertion touched.
- Re-run `bun test ./.claude/workflow/scripts/run-test-changed.test.ts`: 8 pass / 0 fail / 56 expects at this head.
- F2 (merge gate red on missing `node_modules`) repaired by `bun install --frozen-lockfile`: all five failed boundaries rerun green (see `implementation/report.md` repair entry). No code change; environmental defect.
- No defect introduced by the repair. A full `framework:verify` is in flight in this worktree (B's merge gate); its result belongs to the merge phase, not this re-check.

Verdict confirmed: ready.

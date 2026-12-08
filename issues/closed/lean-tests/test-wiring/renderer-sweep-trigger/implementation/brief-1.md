# Unit brief U1: renderer-sweep gate script

## 1. Goal

Create `.claude/skills/dev-render-satellite/scripts/renderer-sweep-gate.ts`: the one gate that decides whether the frozen renderer version sweep runs in merge verify, per plan decisions D1, D2, D3, D5 of the leaf plan. The script is self-contained (one file, node builtins + the repo's `typescript` dependency only) because `verify-root-collapse` will later move it unchanged.

## 2. Numbered acceptance criteria

1. `computeSweepTrigger({ repoRoot, base, bunVersion })` is exported and returns `{ run: boolean, base: string | null, triggers: string[], scanNotes: string[] }` with strictly typed inputs/outputs (no `any`, no `unknown` leaks).
2. Runtime trigger: any `renderers/*/runtimes.json` in the tree missing `bunVersion` from its `bun[]` array produces a trigger naming the version(s); an unreadable or unparseable `runtimes.json` produces a `runtimes-unreadable` trigger. Checked independent of base state.
3. Diff triggers evaluated only when no runtime trigger fired: `base` null/empty → trigger `base-unset`; `git -C <repoRoot> diff --name-only <base> HEAD` exiting non-zero → trigger `diff-failed`; otherwise each changed repo-relative path triggers when it is under `.claude/skills/dev-render-satellite/renderers/`, under `.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/`, or in the import closure of `.claude/skills/dev-render-satellite/test/record-expectations.ts` (the entry itself counts).
4. Closure scan: TypeScript compiler API (`import ts from "typescript"`) AST walk; collects import declarations, re-export declarations, `require()` calls, dynamic `import()`; resolves relative specifiers by probing base, `+.ts`, `+.tsx`, `+.js`, `+.mjs`, `+.json`, `/index.ts`, `/index.js`; builtins and bare package specifiers excluded. Dynamic `import(join(...))`: the literal string arguments are concatenated with `/` into a tail, probed first at `<repoRoot>/<tail>`, then at the importing file's directory and each ancestor up to repoRoot. Dynamic imports with non-literal arguments (variables) contribute nothing and add a scan note. Files unreadable/unparseable stay closure members; their edges are unknown, with a scan note.
5. CLI: `--bun <version>` flag overrides the Bun version the runtime check compares (decision only, documented in the header). Base comes from `process.env.AKROGON_BASE`, bunVersion defaults to `Bun.version`. Skip prints exactly one line to stdout `renderer-sweep: skip (base <base-or-unset>)` and exits 0. Run prints `renderer-sweep: run (base <base-or-unset>): <comma-joined triggers>`, spawns `bun <repoRoot>/.claude/skills/dev-render-satellite/test/record-expectations.ts` with `stdio: "inherit"` (spawnSync), and exits with the child's exit code. Scan notes print to stderr as `renderer-sweep: note <text>`.
6. CLI runs only under `if (import.meta.main)` so criterion 4's other consumer can import the module side-effect-free.
7. Self-check passes (section 7 commands): green skip line on an unchanged diff, correct `renderers/` trigger, correct runtime trigger via `--bun`, and `tsc --noEmit -p tsconfig.skills.json` passes for the file.

## 3. Read-first list

- `.claude/skills/dev-render-satellite/test/record-expectations.ts` — the sweep entry; note its import surface (static + dynamic `join(REPO, ...)`, `join(SKILL_DIR, ...)`).
- `.claude/skills/dev-render-satellite/test/fixture-ctx.ts` lines ~514-524 — the `import(join(realRepo, ...run-fixture-network.ts))` shape the scan must resolve.
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` head — the scripts-dir style (tabs, strict types, `import { ... } from "node:fs"`).
- `tsconfig.skills.json` — the file is included through `.claude/skills/**/*.ts`; strict mode.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.
- Pattern to copy for main-guard + exit-code style: `record-expectations.ts`'s own tail (`if (import.meta.main) { try { process.exitCode = await main(); } ... }`).

## 4. Change list and needed interfaces

Files: CREATE `.claude/skills/dev-render-satellite/scripts/renderer-sweep-gate.ts` (only file this unit owns). Nothing else — no package.json edit, no test edits (other units own those).

Needed interfaces:

- `git` binary on PATH; spawn `git -C <repoRoot> diff --name-only <base> HEAD` via `spawnSync` with `encoding: "utf8"`; non-zero `status` (or `error`) is the diff failure. Parse stdout into repo-relative paths, one per line.
- `Bun.version` global; `import.meta.main` guard.
- repoRoot derivation: the script lives at `.claude/skills/dev-render-satellite/scripts/`, so repoRoot = four levels up from its own directory (use `fileURLToPath(import.meta.url)` + `dirname`/`resolve` from `node:path`/`node:url`). `computeSweepTrigger` takes `repoRoot` as a parameter so tests and the criterion-6 consumer can point it at scratch trees; the CLI passes the derived root.
- Export `computeSweepTrigger` and keep every helper module-private.

Landed-first chunks: none (wave 1). Paths owned: the one new file. Shared test resources: none. Worker worktree created at commit `dcc8bc9d3f8118d3924095424c6a702f0eece432`; `node_modules` is already symlinked in the worktree.

## 5. Do-not, reasons and exceptions

- Do NOT edit `package.json`, `verify-on-demand.txt`, or `site-address-binding.test.ts` — other units own them; editing them collides at cherry-pick.
- Do NOT write any test file — the leaf proves by recorded scratch runs at implement end (standing-design line); a worker writes and edits no test. If you believe a permanent test is needed, return a mismatch instead.
- Do NOT add dependencies beyond `typescript` (already in devDependencies) and node builtins — the gate must stay self-contained for verify-root-collapse.
- Do NOT resolve bare package specifiers into `node_modules` — external deps are not trigger paths by design (recorded limitation N2a).
- Do NOT make scan notes or unresolvable dynamic imports trigger the sweep — the live tree contains one unresolvable variable-only dynamic import (`fixture-network/phases` loop) that must not permanently force the sweep; scan notes are diagnostics only.
- Return a mismatch with evidence instead of changing scope or interfaces; the exception is a revised brief from A authorizing the change.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling worker's edit; to check behaviour on the base use a second worktree of the base instead. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft <creation commit dcc8bc9d3f>` and make the unit's one returned commit.
- You run commands unattended: write no command that waits on a human, no poll or sleep loop; run a slow command once in the foreground with the tool timeout above its expected run time and wait on its exit inside your turn. Re-express a harness denial inside the same grant and identity (simpler single command, configured runner, read/edit tools), never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch with the denial text verbatim. Name no env file path on a command line; a value you need that is not declared is a mismatch. Reason: no human answers a seat's command, and you read only this brief; there is no exception.
- Do not run the full sweep yourself (`record-expectations.ts` end-to-end) — the run validation in section 7 uses a stub replacement inside a scratch copy; the real sweep runs are A's criterion proofs. Exception: none.

Restating: scope collisions lose work at cherry-pick, unasked dependencies break the self-containment contract, permanent notes-triggering would defeat the gate entirely, and unattended commands are the only kind that finish. The only exception to any exclusion is a revised brief from A.

## 6. Ordered steps

1. Read the read-first files. Write the gate script (est. 250-350 lines). Acceptance criteria 1-6.
2. Typecheck: `cd /home/ivan/.akrogon/worktrees/framework/renderer-sweep-trigger-u1 && tsc --noEmit -p tsconfig.skills.json` (use the worktree-local symlinked node_modules: `node_modules/.bin/tsc` or bare `tsc` if on PATH). Must exit 0. Acceptance criterion 7 partial.
3. Smoke the CLI in the worktree itself (the worktree is a real git checkout): `env -u AKROGON_BASE bun .claude/skills/dev-render-satellite/scripts/renderer-sweep-gate.ts` — must print `renderer-sweep: run (base unset): base-unset` and then START the sweep; you do not need it to finish: Ctrl-C equivalent is fine ONLY by running with a short `timeout 15` prefix and accepting the timeout exit — the decision line is the evidence. Better: run the scratch validation in step 4 instead and keep this to the printed first line via `timeout`.
4. Scratch validation (fixture harness, not a test): copy the tree with `rsync -a --exclude=node_modules --exclude=.git --exclude=.pi-command-logs <worktree>/ /tmp/rst-u1-scratch/` (then `ln -s <worktree>/node_modules /tmp/rst-u1-scratch/node_modules`), `git init -q -b main && git add -A && git -c user.email=w@w -c user.name=w commit -qm base` inside it, then:
   a. Replace `.claude/skills/dev-render-satellite/test/record-expectations.ts` in the scratch with a one-line stub `console.log("SWEEP-STUB-RAN")` — BUT keep the closure realistic: prepend the real file's import lines. Simplest correct form: `import "./record-expectations-impl-real"; console.log("SWEEP-STUB-RAN")` is wrong since no such file; instead write the stub as `await import("node:fs"); console.log("SWEEP-STUB-RAN")` and accept that the closure shrinks in scratch — the validation here targets the run/skip decision and spawn wiring, not closure membership (closure membership is A's criterion-2 proof on the real tree). Do not commit the stub into the base; overwrite it in the working tree AFTER the base commit and commit it as the head commit — the diff then touches `record-expectations.ts` which is itself in the closure, so the run trigger fires regardless.
   b. Unchanged-diff case: with the stub committed, base = head → `env AKROGON_BASE=<base-sha> bun .claude/skills/dev-render-satellite/scripts/renderer-sweep-gate.ts` must print exactly `renderer-sweep: skip (base <base-sha>)` one line, exit 0.
   c. renderers plant: `touch .claude/skills/dev-render-satellite/renderers/plant-trigger.txt`, commit, run with base at the pre-plant commit → `renderer-sweep: run` naming the renderers trigger, `SWEEP-STUB-RAN` in output, exit 0.
   d. runtime trigger: same command plus `--bun 99.99.99` on an unchanged diff → `renderer-sweep: run` naming the runtime trigger for versions missing it (all of them here), `SWEEP-STUB-RAN`, exit 0.
   e. unset base: `env -u AKROGON_BASE bun ...` → `renderer-sweep: run (base unset): base-unset`, exit 0.
   f. unknown ref: `env AKROGON_BASE=0000000000000000000000000000000000000000 bun ...` → `renderer-sweep: run` with `diff-failed`, exit 0.
   Keep each command's output through `akrogon run-check --name u1-gate-<case> -- sh -c 'cd /tmp/rst-u1-scratch && env ... bun ...'` from the LEAF worktree cwd (`/home/ivan/.akrogon/worktrees/framework/renderer-sweep-trigger`), citing the printed `check u1-gate-<case>: <exit> <path>` lines in your report. If run-check refuses (the command paths are all scratch-internal, it should not), fall back to direct output capture in your report. Delete `/tmp/rst-u1-scratch` when done.
5. One optional extra validation, seconds, high value: print the closure size — add a temporary `--scan-only` debug run or a small inline `bun -e` import of the module calling `computeSweepTrigger` on the worktree with a bogus base and printing `triggers`/`scanNotes`; verify scan notes do not include unresolvable noise beyond the known `phases` loop pattern. Not committed anywhere; evidence in report.
6. Commit the single file with message `feat(renderer-sweep-trigger): gate script deciding the frozen renderer sweep run` plus body summarizing D1/D2/D3/D5. Return the commit id.

Advisory size: about 1 file and under 12 turns. Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

- Typecheck: `cd /home/ivan/.akrogon/worktrees/framework/renderer-sweep-trigger-u1 && node_modules/.bin/tsc --noEmit -p tsconfig.skills.json`
- The step-4 scratch invocations as written, wrapped in `akrogon run-check` per case.
- No test-file commands: this leaf has no planned permanent tests for this unit; A runs criterion proofs separately.

## 8. Done-when, evidence and report

Done when: the file exists, typecheck exits 0, and the step-4 cases (b-f) each show the exact expected decision line and exit 0, cited by their `check <label>:` lines. The report links the acceptance criteria to evidence. Command output you keep goes through `akrogon run-check --name <label> -- <cmd>` citing the printed `check <label>: <exit> <path>` line; `akrogon log <path>` reads a cited log. At most a short excerpt of kept output is pasted into the report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

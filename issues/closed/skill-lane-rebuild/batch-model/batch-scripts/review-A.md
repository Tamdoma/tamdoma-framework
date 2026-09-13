# Review A: batch-scripts

Base: 89113b053b92e7cd62b27e17f4d340370c56c9bc (AKROGON_BASE)
Reviewed head: 5b532293e (branch `batch-scripts`, single leaf commit, clean worktree)

## Verification evidence

- `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-batch-scripts.ts` → 7/7 pass (rerun by A).
- `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-fork-probe.ts` → 4/4 pass (rerun by A).
- Report claims `hooks:selftest` exit 0 (1078 checks), `hooks:parity` 34/0, `contracts:verify` ok — consistent with the reruns above; full suite not rerun (no code concern beyond F1).
- Live contracts checked: `validate-handoff-schema.ts` (`work.items` requires `outputs.deliverable_dir` — emitted handoffs comply; `verified_inputs` keys all present in `inputs`), `manifest-enforcement.ts` (batch route needs integer `batch_id` + `batch_assignments_path` under `.spec/` containing a `batch_id: N` line — sibling `.batches.yaml` satisfies this), `skill-registry.ts` (`findSkillFiles` recurses into `_shared`, so the probe registers), `scan-skill-shape.ts` (filters `_shared` at top level, so the fixture escapes shape checks), `skill-invocation-non-canonical.ts` (registered; the documented live-dispatch blocker is real).
- AREA.md check: `.claude/skills/AREA.md` is the only AREA file in the diff; every path it names exists from repo root (verified by `test -e` on all 9 paths).
- No stale references to the deleted `write-content/scripts/sync-manifest.sh`; both write-content docs updated to the one-arg shared script. `.temp/` is gitignored. No `issues/` files committed on the branch.

## Findings

### F1 — Fix: nested probe dispatch can never run (done-criterion 4)

Criterion 4 requires the probe to dispatch "two dispatcher forks that each fork two workers and reports whether more than 2 ran at once." The delivered mechanism cannot do this:

- `.claude/skills/_shared/test-fork-probe/SKILL.md` sets `allowed-tools: [Bash]` — the `Skill` tool is not available to the fork, so a `dispatcher-d<N>` fork cannot invoke `Skill(test-fork-probe)` at all.
- The skill body instructs only timestamp/sleep and "Do nothing else" — even with `Skill` allowed, the dispatcher never invokes workers.
- Consequence: no `nested-*.log` is ever written, `report` always prints `nested=0`, and the probe can never answer the open question it exists for (whether a nested fork gets its own concurrency budget — design.md Q22). The leaf log's claim that the probe "can run in a consumer repo" holds only for the flat half.
- Plan D11 was self-contradictory ("`Skill` must be allowed for the nested dispatcher case" while listing `allowed-tools: [Bash]`); the implementation kept the half that breaks nested dispatch. The `skill-invocation-non-canonical` blocker is environmental and lifts with `skill-dispatch-rule`; this defect is in the artifact and survives it.
- Repair direction: give the dispatcher a dispatch path — e.g. add `Skill` to `allowed-tools` and branch the body on `dispatcher-*` args to invoke two `nested-d<N>-<i>` workers — or restructure message 2 around a distinct dispatcher skill.

### N1 — Nit: `sync-manifest.sh` never resets `inunit`

Once a `- unit_id:` line is seen, `inunit` stays 1 to EOF, so a top-level `path:`/`status:` line after the units block would be rewritten. Inherited verbatim from the deleted script; the manifest contract has no such keys. Latent, not a regression.

### N2 — Nit: `make-batch-handoffs.sh` swallows a missing `batches:` key

`jq -c '.batches[]'` errors to stderr inside a `while` pipeline; the script exits 0 having emitted nothing. `make-repair-handoffs.sh` fails loudly on the same class of bad input via command substitution under `set -e`. Silent success on malformed input is the worse behavior.

### N3 — Nit: `test-fork-probe.ts` can leave `run-dir` in the repo

`prepare` writes `.claude/skills/_shared/test-fork-probe/run-dir` in the real worktree; cleanup runs only after all tests, so a mid-file failure leaves the fixture file behind.

### N4 — Nit: objective passed via `--rawfile`, not the environment

Done-criterion 1 / D7 specify `OBJ_JSON` exported and read through `ENVIRON`; the scripts use `jq --rawfile` instead. Functionally satisfies the criterion's purpose (no `awk -v`; the test proves newlines and quotes survive), but deviates from the recorded mechanism.

## Verdict

`fix` — F1 is a concrete defect against done-criterion 4.

## Re-check after check.fix (round 1)

Repair diff reviewed: `5b532293e..3b7b15324` (7 files, +46/-6).

- F1 confirmed fixed: `allowed-tools: [Bash, Skill]`; dispatcher branch invokes `Skill(test-fork-probe)` twice with `nested-d<N>-<i>` args and writes no log; worker branch unchanged. New test pins frontmatter and dispatch body.
- N1 fixed: `inunit` resets on any top-level key line.
- N2 fixed: `jq -e '.batches | type == "array"'` guard exits 1 with a stderr message; new test asserts it.
- N3 fixed: `run-dir` residue removed at test start.
- N4 fixed: `OBJ_JSON` exported via `jq -Rs` and read through `$ENV.OBJ_JSON | fromjson`, matching D7.
- Bonus correctness: stale `inputs.units` reference in `write-content/SKILL.md` updated to `work.items`.
- No defects introduced by the repair.

Evidence (rerun by A): `test-batch-scripts.ts` 8/8, `test-fork-probe.ts` 5/5, `hooks:parity` 34/0, `contracts:verify` ok (pre-existing `test-audit-backlink-portfolio` warnings, unrelated).

Verdict: `ready`.

## Merge evidence (slot A)

Rebased `batch-scripts` onto `origin/main` (`acef96c93`, includes `skill-dispatch-rule` — the probe's live-dispatch blocker is now lifted on main). New head `7545d8b5c`. Clean rebase, no conflicts.

Checks on rebased head (AKROGON_BASE=acef96c93):
- `bun run hooks:parity` → 35 passed, 0 failed
- `bun run contracts:verify` → `contracts: ok` (pre-existing `test-audit-backlink-portfolio` warnings, unrelated)
- `bun run hooks:selftest` → all files 0 failed (incl. `test-batch-scripts.ts` 8/8, `test-fork-probe.ts` 5/5)

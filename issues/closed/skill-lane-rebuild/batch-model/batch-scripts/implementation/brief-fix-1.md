# Brief fix-1: nested probe dispatch + review nits

## 1. Goal

Repair the check.review findings against head `5b532293e`. F1 is blocking; the nits are one-line fixes folded in where cheap.

## 2. Acceptance criteria

- F1 (both reviews, done-criterion 4): the probe must be able to produce `nested-*.log` files. `test-fork-probe` needs `Skill` in `allowed-tools` and a dispatcher branch: when args match `dispatcher-*`, the fork invokes `Skill(test-fork-probe)` twice (`nested-d<N>-1`, `nested-d<N>-2`) instead of writing a timestamp log.
- A-N1: `sync-manifest.sh` must reset `inunit` when a top-level key line appears, so a `status:`/`path:` line after the units block is never rewritten.
- A-N2 / B-N1: `make-batch-handoffs.sh` must fail loudly (non-zero exit, stderr message) when the assignments file lacks a `batches:` array.
- A-N4: objective must pass through the environment per done-criterion 1's letter. Export `OBJ_JSON="$(jq -Rs '.' "$obj_abs")"` and emit `objective: ($ENV.OBJ_JSON | fromjson)` in both handoff scripts (replaces `--rawfile`). Content must survive byte-exact including trailing newline.
- B-N2: `write-content/SKILL.md:354` `inputs.units` → `work.items`.
- A-N3 / B-N3: `test-fork-probe.ts` must not leave `.claude/skills/_shared/test-fork-probe/run-dir` behind on failure — delete it before the tests run as well as after.

## 3. Read-first

- `../review-A.md` and `../review-B.md` (the findings)
- `.claude/skills/_shared/test-fork-probe/SKILL.md`, `.claude/skills/_shared/scripts/probe-fork-concurrency.sh`
- `.claude/skills/_shared/scripts/make-batch-handoffs.sh`, `make-repair-handoffs.sh`, `sync-manifest.sh`
- `.claude/hooks/tests/test-fork-probe.ts`, `test-batch-scripts.ts`
- `~/.agents/skills/implement-issue/ponytail.md`

## 4. Change list

- `.claude/skills/_shared/test-fork-probe/SKILL.md`: `allowed-tools: [Bash, Skill]`; body gains a dispatcher branch — args `dispatcher-d<N>` → invoke `Skill(skill="test-fork-probe", args="nested-d<N>-1")` and `args="nested-d<N>-2"` in one message, write no timestamp log, stop. Worker branch unchanged.
- `.claude/skills/_shared/scripts/make-batch-handoffs.sh`: after parsing `a_json`, guard `jq -e '.batches | type == "array"'` with a stderr error + exit 1. Switch objective to `$ENV.OBJ_JSON | fromjson`.
- `.claude/skills/_shared/scripts/make-repair-handoffs.sh`: same objective switch.
- `.claude/skills/_shared/scripts/sync-manifest.sh`: add `/^[a-zA-Z_]/ { inunit=0 }` before the unit rules (top-level keys reset; `- unit_id:` re-arms).
- `.claude/skills/write-content/SKILL.md`: `inputs.units` → `work.items` on the batch-writer line.
- `.claude/hooks/tests/test-fork-probe.ts`: pre-clean `run-dir` at module scope before tests; add a test asserting the SKILL.md frontmatter `allowed-tools` contains `Skill` and the body carries the `dispatcher-`/`nested-` branch (fixed references, not prose wording).
- `.claude/hooks/tests/test-batch-scripts.ts`: add a test that a manifest/assignments file missing `batches:` exits non-zero; keep the objective byte-exact assertion (it still holds via `$ENV`/`fromjson`).

## 5. Do-not

- Do not weaken any done-criterion or delete a failing test.
- Do not restructure the probe into two skills — the dispatcher branch in one fixture is the smaller fix.
- Do not touch `run-dir` handling in `probe-fork-concurrency.sh` itself; the residue fix is test-side only.
- Return a mismatch with evidence instead of changing scope; exception is a revised brief from B.

## 6. Ordered steps

1. Extend the two test files (red): new assertions above. Run both, watch the new ones fail.
2. Apply the five file changes.
3. Run both test files until green.
4. Run the Commands below; paste output in the report.

Advisory size: ~7 files, under 25 turns.

## 7. Commands

```
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-batch-scripts.ts
bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-fork-probe.ts
```

## 8. Done-when, evidence and report

F1 repaired (probe can dispatch nested workers), all listed nits fixed, both test files green, parity and contracts exit 0.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

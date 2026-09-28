# Intake: batch-and-bash-lane

## Scope
Batch lane core repairs (#55 #56) and the Bash guard scanner crash (#43), keeping the lane's contract for the whole framework.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#43
- GitHub: Tamdoma/tamdoma-framework#55
- GitHub: Tamdoma/tamdoma-framework#56
- Operator 2026-09-23: "Look at all the issues that came in. Lets consolidate and chart them out. Use slot B, its in the next pane."
- Operator 2026-09-25: Q3 A (six-chart split). Q6 "6a - but if the bugs are a result of bad design, fix the core bad design. Discuss with consultants"

## Source: Tamdoma/tamdoma-framework#43

# Bash pre-tool hook fails closed: process substitution with an inner pipe throws TypeError in shellSeparators

Source: Tamdoma/tamdoma-framework#43
URL: https://github.com/Tamdoma/tamdoma-framework/issues/43

Unverified intake.

## Observation

A Bash pre-tool hook throws an internal TypeError and hard-blocks the command instead of returning a policy decision. The hook fails closed, so a legitimate read-only command is refused.

Emitted output:

```
[tamdoma][BLOCK][browser-pre-enforcement-error] Pre-enforcement error, blocking
script=pretool-bash-astro-init.ts
error=null is not an object (evaluating 'command.slice(offset).match(/^(?:\r?\n|&&|\|...')
```

The throwing expression is at `.claude/hooks/validation/classify-spec-bash-mutation.ts:786`:

```ts
const separator = command.slice(offset).match(/^(?:\r?\n|&&|\|\||;;|;|\||&)/)![0];
```

The call that surfaces it is `.claude/hooks/pretool/pretool-bash-astro-init.ts:155`, which sits outside that file's inner try block, so the throw reaches the outer catch that emits `browser-pre-enforcement-error` and calls `exitBlock()`.

Observed on release `ea4d094a1d0c5e25c59a0bdfbcfd37f7ca74f068` immediately after `/admin-factory-update`. `classify-spec-bash-mutation.ts` is byte-identical to `tamdomasource/release` (diff against the release ref is empty), so no local modification is involved.

## Location

Project: tamdoma-framework consumer install (Calysta EMR), active workspace `website`.

Surfaces:
- `.claude/hooks/validation/classify-spec-bash-mutation.ts:786` (`shellSeparators`)
- `.claude/hooks/pretool/pretool-bash-astro-init.ts:155` (caller)

Triggered through the Bash tool on ordinary shell commands using process substitution.

## Reproduction

Reproduces every time when all four conditions hold together:

1. A process substitution `<( ... )` containing an inner pipe `|`
2. At least one shell separator outside the process substitution, such as `&&`
3. A `.spec/` token outside the process substitution
4. An active workspace

Calling `classifySpecBashMutation(cmd, "website", "<repo root>")` directly:

```
THROWS: comm <(ls | sort) && ls .spec/x
THROWS: comm <(ls | sort) <(ls | sort) && ls .spec/x
ok:     comm <(ls) && ls .spec/x          (no inner pipe)
ok:     ls | sort && ls .spec/x           (no process substitution)
ok:     comm <(ls | sort)                 (no .spec token, early ALLOW)
```

Originally hit through the Bash tool on a read-only command of this shape:

```
comm -23 <(git ls-tree --name-only <sha> .claude/skills/ | xargs -n1 basename | sort) <(ls .claude/skills/ | sort) && ls .spec/workspaces/*/orchestrator/state.md
```

## Expected behavior

The hook returns a policy allow/deny verdict for the command rather than throwing. A command the policy does not object to should run. If the command parser cannot segment an input, that should surface as a real decision rather than an unhandled TypeError that blocks the tool call.

## Urgency

Blocks common shell idioms whenever a workspace is active and a `.spec/` path is referenced, for example `diff <(a | sort) <(b | sort)` and `comm -23 <(... | sort) <(... | sort)`. Affects read-only inspection commands, not only mutating ones.

Known workaround: rewrite the command to avoid process substitution, for example by writing intermediate output to temporary files and comparing those, or by splitting it into separate tool calls. No operator configuration setting avoids it.

## Source: Tamdoma/tamdoma-framework#55

# Batch handoffs: nothing emits the work.items shape inject-context.ts requires

Source: Tamdoma/tamdoma-framework#55
URL: https://github.com/Tamdoma/tamdoma-framework/issues/55

Unverified intake.

## Observation

A batch handoff without a top-level `work` key causes every unit in the batch to fail, with no typed error.

`inject-context.ts` selects batch subroutines from `handoff.work.items[].unit_type`:

```ts
for (const item of handoff.work?.items ?? []) {
  for (const mapped of [item.unit_type && batch.units?.[item.unit_type], ...])
```

With units placed under `inputs.units` instead, that loop iterates an empty array, zero subroutines are injected, and the rendered worker context contains no `## Subroutine:` section at all. The batch contract then fails every unit for "no injected subroutine for unit_type `page`". The only signal is the worker noticing the absent section; nothing halts with a message naming the expected shape.

`make-batch-handoffs.sh` does emit the correct shape (`work: { batchId, parallel_max, items }`, each item carrying `path` and `output_path`, plus `inputs.batch_id`), but that script cannot be executed under the current Bash guard, so in practice there is no runnable generator for the shape. Filed separately.

Two adjacent mismatches noticed in the same area:

- `dev-extract-batch/SKILL.md` instructs the worker to read `work.items[].spec_path`, but `make-batch-handoffs.sh` never emits `spec_path` — only `path` and `output_path`.
- `dev-extract-batch` has no `reads:` block in its frontmatter, which `check-batch-reads.ts` inspects during handoff generation. `design-compose-batch` does have one.

Two different batch skills behaved differently against the same defect: `design-compose-batch` workers loaded the parent subroutine directly and completed anyway, while `dev-extract-batch` correctly refused and failed the units.

## Location

`.claude/skills/_shared/scripts/inject-context.ts` (subroutine selection, around the `handoff.work?.items` loop).

Related: `.claude/skills/_shared/scripts/make-batch-handoffs.sh`, `.claude/skills/dev-extract-batch/SKILL.md`, `.claude/skills/_shared/scripts/check-batch-reads.ts`, `.claude/workflow/orchestrator/parallel.md`.

Observed in a consumer repo running the `local-business-website` blueprint at phases `composition-maps` and `development-data-extraction`, against upstream `661df5789`.

## Reproduction

Reported steps: dispatch a batch skill with a handoff that carries its units under `inputs.units` rather than `work.items`, for example `Skill(meta-batch-slot-1, <handoff path>)` against `dev-extract-batch`. Every unit fails and no data file is written.

Frequency: every such dispatch.

## Expected behavior

Not provided as a preference between the two, but either would surface the problem: `inject-context.ts` falls back to `inputs.units` when `work` is absent, or it stops with a typed halt naming the expected `work.items` shape instead of injecting nothing and letting the batch contract fail each unit downstream.

## Urgency

Blocking for any parallel phase when the handoff is not produced by the generator script. Known workaround: hand-author the handoff in the `make-batch-handoffs.sh` shape — `work.batchId`, `work.parallel_max`, `work.items[]` with per-item `path` and `output_path`, plus `inputs.batch_id`. That was done in this consumer and both batches then completed.

## Source: Tamdoma/tamdoma-framework#56

# Bash guard blocks make-batch-handoffs.sh and git staging of .spec paths

Source: Tamdoma/tamdoma-framework#56
URL: https://github.com/Tamdoma/tamdoma-framework/issues/56

Unverified intake.

## Observation

`classify-spec-bash-mutation.ts` treats any Bash command whose text matches `/\.spec[\\/]/` as guarded, then allows it only if the executable is in `READ_ONLY_COMMANDS`, or is a `TRUSTED_RUNNERS` entry (`bun`, `node`) whose first argument resolves under `.claude/`. Blocked commands return:

```
[tamdoma][BLOCK][spec-bash-write] use the Write tool or dispatch a Skill
```

Three consequences observed:

1. `make-batch-handoffs.sh` cannot be executed. It is a `.sh`, so `bash <script>` is not a trusted runner, and its arguments name `.spec/` paths. `parallel.md` step 3 of the Round Dispatch Protocol instructs the orchestrator to generate each round's handoffs with exactly this script, so the documented parallel lane has no runnable generator.

2. `git add` on `.spec/` paths is blocked, so staging framework deliverables requires a pathspec that avoids naming the prefix, e.g. `git add -f -- '*workspaces/website/logs/*'` instead of `git add -f .spec/workspaces/website/logs`. Both stage the same files.

3. Read-only inspection is blocked when the command uses a glob, a pipe into a nested interpreter, or a shell variable. `grep -h page_type service-pages/*.md` and a `python3 -c` heredoc reading a `.spec` JSON file were both refused, while the same reads with fully literal paths succeeded.

The guard appears to key on the path appearing anywhere in the command string rather than on what the command writes. Every subagent dispatched during this session independently reported hitting it and worked around it via the Write tool.

## Location

`.claude/hooks/validation/classify-spec-bash-mutation.ts` — `TRUSTED_RUNNERS`, `TRUSTED_RUNNER_ROOT`, `isTrustedRunner`, `decideGuardedCommand`.

Invoked from `.claude/hooks/pretool/pretool-bash-astro-init.ts`.

Related: `.claude/skills/_shared/scripts/make-batch-handoffs.sh`, `.claude/workflow/orchestrator/parallel.md`.

Observed in a consumer repo against upstream `661df5789`.

## Reproduction

Reported steps, each blocked:

```
bash .claude/skills/_shared/scripts/make-batch-handoffs.sh <manifest> <batch-assignments> <handoff-dir> <id-prefix> 1 <objective-file> <log-dir> <phase> <skill>
git add -f .spec/workspaces/<ws>/deliverables
grep -h page_type .spec/.../service-pages/*.md
```

Frequency: every invocation.

## Expected behavior

Not provided as a specific policy, but the reported expectation is that the framework's own scripts under `.claude/skills/_shared/scripts/` remain runnable, and that read-only git plumbing such as `git add`, `git status` and `git diff` is not treated as a `.spec` mutation.

## Urgency

High friction rather than fully blocking, since the Write tool and pathspec globs are available. Known workarounds, both used in this consumer: hand-author batch handoffs with the Write tool instead of running the generator, and stage with a glob pathspec that omits the literal `.spec/` prefix. Neither carries a safety benefit over the blocked form.

## Agent findings
Territory map and peer exchange: issues/chart/satellite-network-simplify/slots/map-merged.md, map-rebuttal-B.md, lane-merged.md, lane-rebuttal-B.md.
- #56: the lane helpers are shell while the guard trusts only bun and node under .claude/ (classify-spec-bash-mutation.ts:62-64,909-921,972-975).
- #55: the headline is overstated. make-batch-handoffs.sh:144 emits work.items. A handoff without work loads nothing (inject-context.ts:152-164 at e12399723). dev-extract-batch lacks reads (B).
- sync-manifest.sh:30-35 parses YAML with indentation-sensitive awk and marks any existing file complete (:33-35). Create skips existing bad files (make-batch-handoffs.sh:105). Unassigned units only warn (:83-89). Repair chunks by count (make-repair-handoffs.sh:87-99) (B).
- At 58f525efb no gate wrote a repairs file (F B15). At e12399723 rendered-variant-review writes one (A, round 1). parallel.md:290 cites manifest-enforcement.ts, which exists but never checks batch handoffs (F, corrected in round 1).
- No same-HEAD blueprint run exists. The five-slot live run was at an earlier commit (issues/closed/batch-slot-pool/slot-pool-dispatch/review-B.md:20) (B).
- #43 lock: hooks-reports-import bash-scan-crash.md:12, crash-only repair with interpreter policy retained. A null guard that stops scanning is a policy bypass (B).

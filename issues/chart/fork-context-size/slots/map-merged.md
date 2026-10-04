# Merged map: fork-context-size (#122)

Sources: slots/map-A.md, map-B.md, map-C.md. 2026-10-04, framework HEAD 89714d0ae, Claude Code 2.1.289. Tags show which slots found or support each line.

## Findings

M1 (A,B,C) One builder, no size handling. `inject-context.ts` `buildContext` (:97-237) puts Handoff first, then principles, kit, route libraries, batch docs and unit briefs, subroutine docs, joined by `\n---\n\n`, printed as one stdout string. 71-72 SKILL.md files carry exactly one injector `!` line, including 10 slots and the batch workers.

M2 (A,B,C) Host rule. Each `!` command runs through the Bash tool. Output over the inline ceiling is replaced by `<persisted-output>`, a saved-file path and a 2,000-char preview. Ceiling default 30,000 chars, set by `bashOutputMaxChars` (4,000-128,000, Claude Code 2.1.261+). `BASH_MAX_OUTPUT_LENGTH` does not raise it. Docs: code.claude.com skills "How injected commands run", tools-reference "Output limits".

M3 (C, live probe on 2.1.289, fork transcripts) The ceiling is per `!` command. Two `!` lines of 29,000 each arrived inline (58K). With the setting at 128,000, two lines of 100,000 arrived inline (200K). A 60K static body arrived inline. `@file` in a forked body is not expanded. (B) A separate probe reproduced the 2KB preview loss at 40KB. (C, p9) Ten `!` lines at the default 30,000 setting, eight printing 29,000 chars: first prompt 232,440 chars, no persisted output, pages in order, body after them intact. An empty `!` line prints `(Bash completed with no output)`.

M4 (C) A server-side flag (`tengu_velvet_ibis`) can replace the ceiling per tool without a release. Not observed set. (A,B,C) The injector cannot reliably know the effective ceiling: user, local, managed settings and that flag all apply.

M5 (C) A non-zero `!` exit aborts the whole skill invocation (skills docs). This is the host's loud-failure primitive.

M6 (C) Hook output (`additionalContext`, stdout) is capped at 10,000 chars with no setting. Hook-delivered context is not a path.

M7 (A,B,C) The issue's 87/55/8 counts add the SKILL.md body. Only `!` output is capped. Output alone over 30,000: 47 routes in 16 skills by bytes (A), 46 in 15 by characters (B,C, the host's unit), 33-34 over 40,000, 2 over 128,000: dev-build-astro default 208KB and write-content default 137KB.

M8 (A,C) The bulk is route libraries and subroutine docs. Single files exceed 30,000: `dev-build-astro/subroutines/phases/whole-skill-default.md` 71K, `_shared/libraries/r1-r7-execution-method.md` 48K, `verification-gates.md` 38K, `extract-unit-specs.md` 34K, `design-create-components/kit/contracts.md` 31K and more. Section-boundary splits cannot fit 30K.

M9 (B,C) Batch renders are data-dependent. (B) One unit type: write-batch 54-71K, dev-extract-batch 53-71K, dev-assemble-batch 94-120K. Mixed: dev-assemble 132K, write-batch 267K. (C) write-batch 55-68K, dev-assemble 115K, all 16 write-batch unit types 259K. No bound in code.

M10 (C) No batch slot is exempt. In 124 local fork transcripts (2.1.276-2.1.285) every slot injection over 30K was persisted. Why the issue saw "60-92KB inline" is fog. C's guess: the worker's Read of the saved file. (A,B) found the same conflict in `batch-dispatch-lane/batch-startup-permissions/implementation/report.md:25`.

M11 (C) Read rate differs by path. Slot workers (persisted notice is their whole prompt) read the file 94 of 94 times. Skills with a real body skipped it 7 of 30 here. Stopsol reported 16 of 34.

M12 (C) The operator workaround is already live on this machine: `"bashOutputMaxChars": 128000` in Stopsol `.claude/settings.json` (uncommitted) and `~/.claude/settings.json`. arch-create-wireframe then arrived inline at 57-60K twice. The framework's own `.claude/settings.json` does not set it. Whether the updater ships `settings.json` to consumers is unknown.

M13 (A,B) Dead recovery rule: `skill-shape-contract.md:79` tells a worker lacking `<!-- BEGIN INJECTED LIBRARIES -->` to run the injector. Nothing emits that marker, and rerunning the injector hits the same ceiling.

M14 (A,B,C) Batch worker contracts forbid the recovery a saved file needs: exactly two turns, reads limited to `work.items` paths (`write-batch/SKILL.md:59-65`, `dev-extract-batch:42-48`, `dev-assemble-batch:45-49`). (B) Tools are `[Read, Write, Bash]` (`write-batch/SKILL.md:9` and the other two), widened by batch-concurrency `:71`. write-batch's body still says never use Bash (`:65`).

M15 (A,B,C) No check exists. Nothing under `.claude` mentions persisted output. `hooks:verify` has no size check. Existing size checks (`validate-batch.ts`, `pretool-read.ts`) cover other things. Tests prove injector text, not host delivery (`inject-context.test.ts`, `slot-render.test.ts`, `direct-variant-route.test.ts`). (A) A live harness exists: `workflow/scripts/lib/session-trace.ts` records the child transcript path.

M16 (B,C) Codex and Pi have no injector adapter in the repo. The `!` line and `bashOutputMaxChars` are Claude Code features.

M17 (A,B,C) Cost. (B) Characters are not tokens. Record real token, cache and latency numbers instead of a ratio. Full delivery where runs saw 2KB raises spend and changes worker behaviour. Context-trim K4 measured before and after usage.

## Forks

K1 (A,B,C) How does the full context reach the fork?
- O1 (C) Ship `bashOutputMaxChars: 128000` in framework settings. One line, already proven in Stopsol. Leaves 2 routes and large batches over, depends on the setting reaching every consumer, and the server flag or other settings can lower it.
- O2 (A, proven by C's probe) Paged injection: K fixed `!` lines per skill, page N prints chars N of the same output. Page size below the default ceiling so it works with no setting. Reopens the single `!` line lock (L1) and the slot one-pass render (L2). Pages split on line boundaries, not on `---`.
- O3 (B) Small bootstrap plus a run-specific bundle file plus a hook gate that blocks work until every range of the bundle has been read. Needs read coverage tracking, snapshot lifecycle, and changes to batch two-turn and read allow-list rules (M14). Adds turns.
- O4 (A,B,C) Shrink every route under the ceiling. Not a delivery fix. Belongs to skill-model-rewrite.
- Foreclosed: hook-delivered context (M6, L4), `@file` (M3), a saved-file reminder alone (fails "cannot skip").
- After rebuttals: (A,C) recommend O2. C withdrew O1: without trimming (now skill-model-rewrite) O1 leaves 3 cases failing, and it depends on consumer settings and widens every Bash result. (B) rejects O2 as first specified, not in principle: it needs a page-count and snapshot contract and an overflow abort. B still recommends O3. (C) against O3: batch workers would need several sliced Reads and extra turns, breaking their two-turn contracts, plus new per-fork hook state of the kind L4 deleted.
- O2 conditions (C): page by string length with margin under 30,000. Unused pages print one short fixed line. K pages times page size is the new ceiling, so overflow still fails closed. The slot renderer pages worker body plus context. Permission behaviour of K page commands inside the framework is unproven.

K2 (A,B,C) What happens when output still exceeds what can be delivered? (A,B,C) No truncated or partial context. (A,C) Fail closed in the injector with skill, route, size and limit, so the host aborts (M5). (B) The injector cannot know the effective ceiling (M4), so a size check there does not prove delivery. B wants a separate before-work enforcement decision: allowed load tools, returned range coverage, denied or truncated reads, final reply without preload.

K3 (B,C) Routes and batches above the limit. O1 trim the two oversized default routes (C, withdrawn: trimming is skill-model-rewrite), O2 keep selection and let delivery carry it (B), O3 cap batch composition by injected size at prep so a batch splits before dispatch instead of aborting (C). Boundary: content trimming belongs to skill-model-rewrite.

K8 (B) Snapshot and lifecycle. Pages (O2) or a bundle (O3) must all come from one content snapshot, not live files that may change between calls. For O3: storage home, binding to run, worker and route, cleanup after failed or killed runs, resume behaviour.

K4 (A,B,C) Regression check. O1 static: run every route and batch case through the injector in `hooks:verify`. O2 live: completion path (`subagentstop-skill.ts`) fails a run whose first prompt holds `<persisted-output>`. O3 both. All three lean to both: static catches growth, live catches host change.

K5 (B,C) Settings policy (moot under O2, C). Ship `bashOutputMaxChars` in framework settings (C), or no mandatory settings change and only optional mitigation (B). Depends on K1 and on how the updater treats `settings.json`.

K6 (B,C) Harness scope. Claude Code only with a recorded exclusion for Codex and Pi, or adapters for all three.

K7 (B,C,A) Acceptance. Live installed-host runs on a heavy ordinary route and a heavy slot, both sides of the limit, oversize handoff, with a late-section-dependent behaviour, not only a marker.

K9 (A,C) Dead `BEGIN INJECTED LIBRARIES` rule (M13): delete or replace with the chosen mechanism's real marker.

K10 (A,C) Handoff placement: under O2 a handoff under one page sits whole in page 1. An oversize handoff needs a rule.

## Fog

- G5 (C) Permission behaviour of K page commands under the framework's permission mode and hooks (changelog 2.1.271).
- G6 (C) Any total first-prompt limit above 232K. 267K is the largest measured need.

- G1 (C) Does the updater overwrite, merge or skip a consumer's `.claude/settings.json`?
- G2 (C) Are dev-build-astro `default` and write-content `default` ever dispatched as one fork?
- G3 (A,C) Minimum Claude Code version the framework supports.

## Pitfalls

- (A,B,C) Counting body plus output. Fix target is output.
- (A,C) A static gate passes while the host lowers the ceiling.
- (B,C) Splitting on `---` breaks, documents contain it.
- (C) stderr joins stdout in `!` output and counts toward the ceiling.
- (C) A fail-closed abort must be reported clearly and must release the batch slot.
- (A,B) Byte-for-byte render tests change with any output shape change.
- (C) Workers that ran on 2KB previews will behave differently with full context. Plan real phase runs on heavy skills.
- (C) Full delivery makes the large-route cost real for the first time. This chart delivers, skill-model-rewrite reduces. The operator should accept that order.
- (C) context-trim K2-A already changed the two-turn and allow-list rule for design variant workers. The two-turn rule is not uniform across batch workers.

## Locks

- L1 skill-lane-argument-kind argument-kind-contract, skill-fork-lifecycle argument-kind-lock: one strict injector call on bare `$ARGUMENTS`, no `|| true`, no third shell line. K1-O2 needs an explicit operator supersede.
- L2 skill-fork-lifecycle batch-concurrency: thin slot pool, canonical worker bodies, one-pass render, occupancy released on SubagentStop. Its prototype never measured a real injector payload against the ceiling.
- L3 skill-fork-lifecycle completion-contract: one completion path on SubagentStop. K4-O2 attaches there.
- L4 hooks-reports-import library-load-residual: hook loaders deleted, loading is skill-owned. This chart is the new intake it named.
- L5 design-homepage-variants context-trim: short contracts, references read on demand, judged by bytes plus usage with no byte target.
- L6 skill-lane-rebuild A2 (Read/Write only for batch workers) is superseded by batch-concurrency :71 (Read/Write/Bash). (B)

## Split

One issue, completion owner #122. Leaves depend on K1. Likely: (1) delivery plus fail-closed guard, (2) regression checks static and live, (3) oversize routes and batch prep cap if K3 keeps them. skill-model-rewrite is a separate chart and does not block this one.

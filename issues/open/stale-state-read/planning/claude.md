# Position

The seed's diagnosis is correct and well-grounded: the `stale-state-read` contract is a single sentence, byte-identical across ten carrier files, that mandates a "re-read" while blessing a mechanism (the read-file tool) that can serve the exact replayed/cached value the same sentence declares untrusted (`C:/Users/ijura/.claude/skills/consult-issue/SKILL.md`). I confirmed this failure class live this turn: my first read-file call against the seed returned `Wasted call — file unchanged since your last Read`, i.e. a non-fresh, replayed result instead of file content. So the contract is not merely theoretically weak — its blessed path is demonstrably replayable.

The fix is a wording change, and it is genuinely small in surface but exacting in precision. The hard part is not "edit five skills"; it is (1) writing one replacement sentence that is enforceable and self-tracing, and (2) deciding what concrete read mechanism the contract is allowed to bless. Everything else (parity, completeness) is mechanical verification.

I treat the scope as a single issue, agreeing with the seed: the ten carriers share one verbatim sentence, acceptance is coupled (all must match, zero mirror drift), and the change is not files-disjoint in any parallelizable sense — it fails the series qualification bar.

Grounding facts I am relying on:
- The contract sentence is verbatim-identical in all five skills and both mirrors; a single find-replace string therefore guarantees mirror parity by construction (`C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`).
- The lifecycle engine exposes no read verb — `runCli` handles only `--self-test`, `--audit-bridge`, `advance`, `transition`, and its own inert message says so (`issues/.scripts/lifecycle.ts`).
- Every engine write re-parses `state.yaml` from disk via `fs.readFileSync` immediately before acting, so a fresh out-of-process read reaches uncached disk bytes; the agent read-file tool is the only path that can interpose a cache/replay layer (`issues/.scripts/lifecycle.ts`).
- The live carriers are global skill roots, not the repo working tree, and the configured grounding index cannot reach them because `indexed_scopes` are repo-relative (`issues/config.yaml`).

# Recommended Direction

Two-part fix, with the second part flagged as a real fork for synthesis.

**Part 1 (required) — Harden the contract sentence.** Replace the shared sentence in all ten carriers with one drop-in string that:
1. requires the phase to come from a read **executed in the current invocation that bypasses read-file caching/replay**;
2. enumerates the disqualified sources explicitly — read-file-tool results, injected/turn-start context, compaction summaries, prior-turn memory, worktree snapshots, and "unchanged/wasted since your last read" results;
3. forbids a committed-snapshot substitute (`git show HEAD:`) because the working-tree control-root file is canonical and may hold uncommitted state;
4. states the rule so a reviewer can trace from the text alone why a stale value can no longer reach a gate.

Concrete draft (single sentence, drop-in for all ten sites):

> "At the start of every invocation, before any phase-gated branch or transition, derive the phase from a read executed in the current invocation that bypasses read-file caching and replay — a freshly run shell read of the absolute control-root (primary checkout) `state.yaml` path (`cat` on POSIX, `Get-Content` in PowerShell), or an equally fresh out-of-process invocation of the lifecycle parser — and treat any phase value arriving via the read-file tool, injected/turn-start context, a compaction summary, prior-turn memory, a worktree `state.yaml` snapshot, or an 'unchanged/wasted since your last read' result as untrusted until it is re-derived from that read; the working-tree control-root file is canonical, so a committed-snapshot read (`git show HEAD:`) does not satisfy this requirement; the gate follows that freshly read control-root value."

This sentence is enforceable on its own and needs no engine change. It works because a freshly spawned shell/`bun` process reads disk through `fs`, which cannot be served by the agent's read-file dedup/replay layer (`issues/.scripts/lifecycle.ts`).

**Part 2 (recommended companion, Fork 1 = Option B) — Add a read verb to the engine.** Add a `status` (or `phase`) read verb to `runCli` plus a thin exported helper that wraps the existing `resolveControlRoot` + `parseIssueState`/`parseSeriesState` and prints the canonical phase token (`issues/.scripts/lifecycle.ts`). Then make the contract name that one command as the **canonical** mechanism, with the shell read as the named fallback. I recommend this because it is the only option that gives the contract a *single, platform-agnostic, parser-validated* command — which is the cleanest way to satisfy "traceable from the contract text alone," and it reshapes the engine's existing parse-from-disk pattern rather than adding a parallel path. It is ~10–15 lines in `runCli` plus a small helper and one self-test assertion.

I recommend Option B, but I flag it as the one genuine decision the operator may want to own, because it crosses the doc-only → engine-code line the seed deliberately drew and the operator's standing rules favor minimal scope. If the operator prefers strict minimalism, Part 1 alone fully satisfies every stated acceptance criterion.

# Risks

- **Platform divergence (Option A):** a contract that names a raw shell read must name both `cat` and `Get-Content`, or it will be wrong on one platform. The draft handles this, but it makes the contract longer and trusts each agent to pick correctly. Option B removes this risk by naming one `bun` command.
- **Mirror drift:** any per-file hand edit risks subtle wording differences. Mitigation: one canonical replace string applied to all ten files; post-edit `.claude` vs `.codex` diff per skill (`C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`).
- **Indented placement in explain-issue:** the sentence is a continuation of `## Investigation Workflow` step 2, not a standalone paragraph (`C:/Users/ijura/.claude/skills/explain-issue/SKILL.md`). The replacement must preserve the leading indentation/list flow; matching only the sentence text (not its leading whitespace) handles this.
- **Scope creep (Option B):** an over-built verb (flags, multi-mode output) would violate the minimal-change posture. Mitigation: single-purpose verb returning one phase token.
- **Editing the running skill:** implementation edits `consult-issue/SKILL.md`, the same skill that performs the edit. This is safe — the edit is to documentation text, not executing code — but the mirror-edit rule already in `consult-issue` must be honored so `.claude` and `.codex` stay in lockstep.
- **Out-of-repo edits invisible to repo review:** the carriers live in global roots, so the change leaves no repo diff. Mitigation: record the exact ten edit sites and verification evidence in this issue's implementation brief so the change is auditable from the issue alone.

# Simpler Alternative

Part 1 only (Option A): harden the contract wording with the cache-bypassing shell-read mandate and the full disqualified-source list, and make **no** engine change. This is the smallest diff, honors the seed's "documentation change only," and satisfies all five acceptance criteria literally. Its only cost is the platform-divergent command names carried in prose and the absence of a parser-validated single command. If the operator wants the absolute minimum, this is the recommendation.

# Checklist

- [ ] Finalize the single hardened replacement sentence (covers current-invocation read, cache-bypass mechanism, full disqualified-source list, `git show HEAD:` prohibition, working-tree-canonical, self-tracing).
- [ ] Resolve Fork 1: Option A (contract-only) vs Option B (contract + read verb). Escalate to operator if synthesis does not clearly favor one.
- [ ] Enumerate the ten exact edit sites with find-string/replace-string (planning Scope table already lists them).
- [ ] Confirm the replacement reads correctly both as a standalone paragraph (4 skills) and as explain-issue's indented step-2 continuation.
- [ ] Define mirror-parity verification: per-skill `.claude` vs `.codex` diff shows only role-swap differences.
- [ ] Define completeness verification: re-grep the new distinctive phrase appears in exactly the ten carriers and the old fragile wording is gone everywhere.
- [ ] If Option B: specify verb name, arg shape (`issue <slug>` / `series <series> <leaf>`), single-phase-token output, disk re-parse via existing parser, self-test assertion, and `--self-test`/typecheck green.
- [ ] Preserve: contract name, mirror discipline, state machine, and each skill's surrounding structure.

## Rebuttal Addendum

_Responds to Codex's independent planning position only (`planning/codex.md`), not its rebuttal addendum._

We converge: Codex and I both recommend Fork 1 Option B — a lifecycle read verb backing the hardened contract. Codex's framing is the strongest articulation of *why* this is a reshape and not a feature: the verb makes the **existing** contract executable, because `lifecycle.ts` already owns parser law, control-root resolution, and guarded writes, so a read-only command is one more branch on an established parse-from-disk pattern rather than a parallel path (`issues/.scripts/lifecycle.ts`). I adopt that reasoning. Three points where Codex's independent position improves on mine, and one where I hold a line.

**1. JSON output beats my bare phase token — conceded.** My independent position argued for printing a single phase token on KISS grounds. Codex is right that a bare `P-draft` proves nothing in a transcript, and this issue's whole purpose is *provable* freshness: my own acceptance criterion requires a reviewer to trace from the evidence that a stale value cannot reach a gate. A JSON object carrying the target identity, the parsed `phase`, and the `stateFilePath` actually parsed is what makes the read self-evidencing (`issues/.scripts/lifecycle.ts`). I withdraw the bare-token preference. My one bound: keep the schema tight — target, identity, `phase`, `stateFilePath`, nothing more — so it does not drift into the multi-mode output my own Risks section warned against. A fixed single-shape JSON object is single-purpose; selectable fields or output flags are not.

**2. Two read helpers fit the host codebase — endorsed, with a DRY caveat.** Codex's `readIssuePhase(execRoot, slug)` / `readSeriesLeafPhase(execRoot, series, leaf)` split mirrors the existing `parseIssueState` / `parseSeriesState` separation and the issue-vs-series dispatch the `transition` verb already performs, so it is the established shape, not a new abstraction (`issues/.scripts/lifecycle.ts`). The caveat: both helpers must reuse the existing control-root resolution (`resolveControlRoot`) rather than recompute the path, or we create a second control-root-resolution path — exactly the parallel logic the DRY lens and the complexity posture forbid (`issues/.scripts/lifecycle.ts`).

**3. CLI grammar — reuse the `transition` dispatch verbatim.** Codex's `phase issue <slug>` / `phase series <series> <leaf>` forms are correct, and I sharpen *why*: they must reuse the same `issue <slug>` / `series <series> <leaf>` target grammar the existing `transition` verb already parses, so the new verb is one more branch in `runCli`'s existing dispatch and not a fresh argument convention (`issues/.scripts/lifecycle.ts`).

**4. The worktree-vs-control-root self-test — strongly endorsed; it is the regression guard.** My checklist said "one self-test assertion," which is too weak. Codex's case — prove the command returns the control-root phase while a worktree `state.yaml` snapshot is deliberately stale — tests this issue's actual contract (control-root authority, inert worktree snapshot) and belongs in the existing `--self-test` path (`issues/.scripts/lifecycle.ts`). I adopt it as the named acceptance check for Option B.

**5. Where I hold a line: convergence does not dissolve the operator's scope boundary.** Codex frames Option A as merely "acceptable only if synthesis decides zero engine code matters more." I read Fork 1 as more genuinely the operator's to own, and I do not want synthesis to treat two consultants agreeing on B as authorization to cross a line the operator drew. The seed — the operator's locked input — explicitly scopes this as documentation-only and marks engine work *optional, not required* (carried into `planning/plan.md` Inherited Agreements). Both consultants preferring B is an engineering judgment; it does not override that the operator deliberately fenced engine code out of *required* scope. So my rebuttal-stage position is that synthesis should still escalate Fork 1 to the operator — "both consultants recommend B; here is the cost of crossing the doc-only line" — rather than finalize B unilaterally. The verb internals are settled enough to execute the moment the operator picks the lane.

One agreement worth recording against the loophole Codex names in its own Risks: if any shell fallback survives into the contract, it must carry the identical disqualified-source list and name the absolute control-root path. A loosely worded fallback reintroduces both the platform-divergence and the replay loophole this issue exists to close (`C:/Users/ijura/.claude/skills/consult-issue/SKILL.md`).

### Round 2 — Response to Codex's Rebuttal Addendum (operator-requested deeper round)

This round answers Codex's rebuttal addendum directly — a step the normal one-round flow forbids and the operator explicitly authorized. Its main finding: the deeper pass leaves no technical fork standing; exactly one scope-authorization question remains.

**Codex's grounding checks out — verified on the live docs.** Codex's rebuttal leans on `.claude/docs/llm-context.md` and `.claude/docs/framework-overview.md` for the control-root-authority / inert-worktree-snapshot contract, surfaces my earlier passes had not opened. I re-resolved both: `llm-context.md` defines the issue lifecycle phase as the authoritative value in the control-root `state.yaml` and an "inert issue snapshot" as any worktree copy that "may be stale … [tooling] must not require it as an authority" (`.claude/docs/llm-context.md`), and `framework-overview.md` states managed-worktree `issues/open/**` copies are inert snapshots that may be stale while authoritative writes resolve to the control root (`.claude/docs/framework-overview.md`). So the worktree-vs-control-root self-test Codex wants is not a nice-to-have; it pins a *documented* contract. Convergence reinforced, not weakened.

**The exact-command tightening is right — and it must apply to both options, not just B.** Codex scoped the fix to the B branch ("if Option B wins, name `bun … phase issue <slug>` / `phase series <series> <leaf>`"). I accept that and extend it: the vague phrase from my independent draft — "an equally fresh out-of-process invocation of the lifecycle parser" — must be deleted regardless of which option wins, because Option A is equally entitled to a precise mechanism. Under A the precise mechanism is Codex's own Simpler-Alternative wording: a freshly executed shell read of the **absolute** control-root working-tree `state.yaml` path (`cat` / `Get-Content`). Corrected rule: name the exact command under B, name the exact absolute-path shell read under A, and never ship the vague-parser phrasing in either lane. That closes the loophole Codex flagged in *both* branches rather than only the one it considered.

**JSON output is fully settled — no daylight left.** Codex's "JSON, no multi-mode behavior" and my "fixed-shape object, no selectable fields or flags" are the same constraint stated twice: one `{target, identity, phase, stateFilePath}` object. Nothing remains to debate here.

**The one residual: "default to B" (Codex) vs "escalate B" (Claude).** The deeper round lets me name why this is not a contradiction. Codex's rebuttal answers the question *is the read command a clean fit?* — and the answer is now triple-confirmed: parser law already lives in `lifecycle.ts`, the control-root authority is documented in the grounding docs, and the verb reuses the existing `transition` dispatch grammar (`issues/.scripts/lifecycle.ts`). But that is an **architecture** answer. The open question is an **authorization** one: the operator's seed fenced engine code as "optional, not required" (carried into `planning/plan.md` Inherited Agreements). Architecture cleanliness is necessary but not sufficient to convert an operator-fenced-optional item into a synthesizer default — only the operator can do that. So I still hold "escalate, do not default." What the deeper round *changes* is the cost of escalating: with the verb shape, JSON schema, helper reuse, self-test, and both-branch command precision all nailed down, Fork 1 is no longer a heavyweight design fork. It collapses to a one-line lane pick — "B is fully specified and low-risk; A is the strict doc-only fallback; which lane do you authorize?" Codex and I agree B is the better engineering answer; we differ only on who selects it, and the seed's own wording assigns that to the operator.

Net of Round 2: zero technical forks remain. Synthesis should present Fork 1 as a near-zero-friction authorization choice, not re-litigate any engineering detail.

## Addendum Log

- 2026-06-14 — Initial independent planning position written from the imported seed and live grounding (global SKILL.md carriers, `lifecycle.ts`, `issues/config.yaml`). No peer file read (Codex position still pending). Recommends required contract hardening (Part 1) plus a recommended-but-forked read verb (Part 2 / Fork 1 Option B).
- 2026-06-14 — Claude rebuttal addendum written against Codex's independent planning position only (not its rebuttal addendum). Converges on Option B; concedes JSON output and the worktree-vs-control-root self-test, with a DRY caveat on shared control-root resolution; holds that synthesis must still escalate Fork 1 to the operator because the seed scopes engine work as optional.
- 2026-06-14 — Operator-requested rebuttal-of-rebuttal (deeper round) answering Codex's rebuttal addendum. Verified Codex's `llm-context.md` / `framework-overview.md` grounding on the live docs (confirmed); generalized the exact-command-naming fix to both Option A and Option B; recorded full settlement on JSON output; isolated the sole residual as an operator authorization question (default-to-B vs escalate-B), not a technical fork.

# Position

Codex recommends the additive `resolve <slug>` command exactly as the planning brief frames it: a topology-agnostic read lane that keeps the existing explicit `phase issue <slug>` and `phase series <series> <leaf>` forms unchanged. The current lifecycle CLI only dispatches `phase` through the two explicit topology branches, so a caller with only a bare slug must guess and can trigger the unguarded standalone state-file read. `issues/.scripts/lifecycle.ts`

The resolver should reuse the lifecycle module's existing primitives instead of adding a parallel discovery model. Standalone detection can check the configured active issue root, while series-leaf detection can scan `discoverSeriesStates`, which already limits canonical series discovery to top-level `issues/open/<series>/state.yaml` files. `issues/.scripts/lifecycle.ts`

Marker-form input should normalize through the existing `markerSlugToLeaf` rule. That keeps `03s-<slug>` as an input convenience, not a second identity system, and matches the framework vocabulary that execution markers are separate from lifecycle phase and separate from leaf identity. `.claude/docs/llm-context.md`; `issues/.scripts/lifecycle.ts`

For series-leaf output, Codex recommends preserving the existing `"target":"series"` shape rather than introducing `"series-leaf"`. The existing `readSeriesLeafPhase` contract already returns `target`, `series`, `leaf`, `phase`, and `stateFilePath`; returning the same shape from `resolve <slug>` makes the new command a topology finder over the current JSON family instead of a third output dialect. `issues/.scripts/lifecycle.ts`

The implementation should land in the init-issues payload origin first and sync into this repo, because the configured reference index names the global init-issues payload as the source that pulls `issues/.scripts/` into the local repo through `pull-init-issues-payload.ts`, and the local lifecycle copy currently hashes identically to the payload origin. `.claude/docs/reference-index.md`; `.claude/workflow/scripts/pull-init-issues-payload.ts`; `C:/Users/ijura/.claude/skills/init-issues/payload/issues/.scripts/lifecycle.ts`; `issues/.scripts/lifecycle.ts`

The skill-text update should cover all five lifecycle-consuming issue skills in both global mirrors, as the brief says. The mirror files exist for merge-issue, check-issue, implement-issue, consult-issue, and explain-issue under both `C:/Users/ijura/.claude/skills/` and `C:/Users/ijura/.codex/skills/`, so the implementation can update the canonical slug-only read wording without inventing a repo-local skill copy. `issues/config.yaml`

# Recommended Direction

Implement `resolve <slug>` as a read-only CLI verb that:

- Resolves through `resolveControlRoot` before reading state, preserving the control-root authority rule for primary checkouts and managed worktrees. `issues/.scripts/lifecycle.ts`; `.claude/docs/framework-overview.md`
- Normalizes marker-form input to plain leaf slug before candidate matching, then reports the plain leaf identity in output. `issues/.scripts/lifecycle.ts`
- Builds candidates from one standalone state-file probe plus all series leaves returned by `discoverSeriesStates`; zero candidates is a typed not-found error, more than one candidate is a typed ambiguity error, and one candidate returns the existing issue or series phase-read shape. `issues/.scripts/lifecycle.ts`
- Keeps `phase issue <slug>` and `phase series <series> <leaf>` output shapes byte-stable in tests, while guarding `readIssuePhase` so the explicit wrong-topology command fails with the same typed not-found family instead of a filesystem exception. `issues/.scripts/lifecycle.ts`
- Uses a specific lifecycle lookup error type for lookup failures and a narrow CLI print/exit path for that type, so expected user-facing lookup misses become one-sentence errors without swallowing programmer errors elsewhere. `issues/.scripts/lifecycle.ts`
- Extends the fixture-only self-test lane rather than relying on live `issues/open/**` data, because framework verification treats live issue data as mutable and the lifecycle self-test as the verification-safe fixture lane. `.claude/docs/framework-overview.md`
- Updates the five mirrored issue skills to say `resolve <slug>` is the canonical slug-only fresh phase read, while keeping explicit forms for already-qualified issue or series targets. `.claude/docs/llm-context.md`

The one planning decision Codex closes is the output fork: use `"target":"series"` for a resolved series leaf. If a future consumer needs to distinguish "resolved by slug" from "called explicitly," add a field such as `query` or `resolvedSlug` only if a real consumer needs it. The current issue's acceptance criteria are satisfied by topology fields already present in the existing series output. `issues/.scripts/lifecycle.ts`

# Risks

- A broad catch-all CLI handler would make lifecycle failures look cleaner while hiding real implementation defects. The implementation should catch only the new lookup error type for one-line user-facing lookup failures. `issues/.scripts/lifecycle.ts`
- Ambiguity detection must include standalone-plus-leaf and leaf-in-multiple-series cases. If it stops at the first match, it recreates the same topology guesswork under a nicer command name. `issues/.scripts/lifecycle.ts`
- The resolver must not traverse managed worktree snapshots as authorities. The current docs say worktree copies of `issues/open/**` are inert snapshots, so all reads must continue through `resolveControlRoot`. `.claude/docs/framework-overview.md`; `issues/.scripts/lifecycle.ts`
- Updating only the local lifecycle script would drift from the payload origin. The sync path exists specifically to keep the repo copy aligned with the global init-issues payload. `.claude/workflow/scripts/pull-init-issues-payload.ts`; `C:/Users/ijura/.claude/skills/init-issues/payload/issues/.scripts/lifecycle.ts`
- Changing skill text in only one mirror would leave Claude and Codex lifecycle behaviors divergent. The issue scope should keep the two global mirror sets in lockstep. `issues/config.yaml`

# Simpler Alternative

The smallest useful alternative is to add existence guards to `readIssuePhase` and improve the raw ENOENT failure, leaving callers to keep trying `phase issue` and `phase series` manually. Codex does not recommend that as the primary plan because it fixes the symptom but not the systemic contract: a slug-only lifecycle skill would still need topology knowledge before it could ask the lifecycle module for phase. `issues/.scripts/lifecycle.ts`; `.claude/docs/llm-context.md`

# Checklist

- [ ] Add a typed lifecycle lookup error for not-found and ambiguity cases.
- [ ] Add a pure slug normalization helper that returns the marker-normalized leaf slug only when the input is marker-form, otherwise returns the original slug.
- [ ] Add a resolver function that returns the existing `IssuePhaseRead | SeriesLeafPhaseRead` shapes.
- [ ] Candidate search checks standalone issue state existence and all discovered series leaf keys.
- [ ] Ambiguity errors enumerate every matching candidate with enough data for the caller to retry the explicit form.
- [ ] `readIssuePhase` checks state-file existence and throws the typed not-found error instead of allowing `fs.readFileSync` to emit ENOENT.
- [ ] `runCli` dispatches `resolve <slug>` and keeps existing explicit `phase` usage errors.
- [ ] CLI lookup misses print one single-sentence typed error without a stack trace; non-lookup failures still fail normally.
- [ ] Self-tests cover standalone hit, series-leaf hit, marker-form series-leaf hit, not-found, ambiguous standalone-plus-leaf, ambiguous leaf-in-two-series, and unchanged existing explicit phase shapes.
- [ ] Change is authored in `C:/Users/ijura/.claude/skills/init-issues/payload/issues/.scripts/lifecycle.ts`, then synced into `issues/.scripts/lifecycle.ts`.
- [ ] Run the lifecycle self-test after sync.
- [ ] Update merge-issue, check-issue, implement-issue, consult-issue, and explain-issue in both `C:/Users/ijura/.claude/skills/` and `C:/Users/ijura/.codex/skills/`.
- [ ] Confirm the mirrored skill files differ only by their expected Claude/Codex role wording after the update.

## Rebuttal Addendum

Claude's position is broadly compatible with the Codex direction: both sides keep `resolve <slug>` additive, preserve the explicit `phase issue` and `phase series` forms, reuse `discoverSeriesStates`, reuse `markerSlugToLeaf`, keep `"target":"series"` for a resolved series leaf, land the lifecycle change through the init-issues payload origin, and update the five mirrored lifecycle-consuming skills. That convergence should make synthesis straightforward rather than adversarial. `issues/.scripts/lifecycle.ts`; `.claude/docs/reference-index.md`

Codex accepts Claude's recommendation to guard `readSeriesLeafPhase` as well as `readIssuePhase`. The brief named the observed ENOENT through `readIssuePhase`, but the live series reader also reaches `fs.readFileSync` before validating the state file exists; guarding both explicit topology readers better satisfies the acceptance criterion that no phase or resolver lookup path emits a raw filesystem exception. `issues/.scripts/lifecycle.ts`

Codex would tighten one part of Claude's resolver sketch: marker-form input should normalize to the plain leaf slug and search that canonical leaf identity, not search both the raw marker slug and the normalized slug as separate candidates. The framework vocabulary treats `NNp-` / `NNs-` as execution markers separate from leaf identity, and the series state stores leaves by plain slug, so treating marker text as a second lookup identity risks inventing ambiguity that does not exist in the lifecycle model. `.claude/docs/llm-context.md`; `issues/.scripts/lifecycle.ts`

Codex also keeps the narrow lookup-error boundary explicit. Claude correctly warns that malformed top-level series state should remain a hard parse error; synthesis should state that the CLI prints one-line messages only for the new not-found and ambiguity lookup errors, while parse errors, illegal transitions, and programmer defects continue to fail normally. `issues/.scripts/lifecycle.ts`

For the skill-text update, Claude's "10 files" framing is right, but the implementation plan should enumerate the real directories instead of relying on brace shorthand: `merge-issue`, `check-issue`, `implement-issue`, `consult-issue`, and `explain-issue` under both `C:/Users/ijura/.claude/skills/` and `C:/Users/ijura/.codex/skills/`. That removes a small execution ambiguity without changing scope. `issues/config.yaml`

Operator requested one extra rebuttal-of-rebuttal loop, so Codex has now read Claude's rebuttal addendum directly. On Claude's remaining error-presentation objection, Codex concedes the important host-codebase point: the lifecycle module currently uses plain `Error` throws throughout, including `Usage:` failures, and `runCli` has no custom error classes or clean-print wrapper. A resolver-only catch-and-print lane would therefore be new CLI presentation behavior, not merely a local lookup detail. `issues/.scripts/lifecycle.ts`

Synthesis should either keep the existing house style with specific plain `Error` messages for resolver not-found and ambiguity cases, or explicitly broaden the plan to a uniform `runCli` presentation change. Codex now prefers the minimal house-style path for this issue: replace raw filesystem exceptions with lifecycle-authored one-sentence error messages, do not introduce a resolver-only custom catch path, and let a wider CLI presentation cleanup be a separate issue if the operator wants stack-free usage errors everywhere. `issues/.scripts/lifecycle.ts`

Codex accepts Claude's useful addition on marker-form not-found wording: if the input is `03s-<slug>`, the error should name both the original input and the normalized leaf slug that was searched. That preserves the canonical leaf identity rule while making the tool's behavior visible to the caller. `.claude/docs/llm-context.md`; `issues/.scripts/lifecycle.ts`

The final ambiguity-test shape remains the Codex checklist detail Claude endorsed: test standalone-plus-leaf ambiguity and leaf-in-two-series ambiguity separately, because those exercise different candidate branches. `issues/.scripts/lifecycle.ts`

## Addendum Log

- 2026-07-06: Scaffold created during consult-issue import.
- 2026-07-06: Codex independent planning position written from the planning brief and configured grounding surfaces.
- 2026-07-06: Codex rebuttal addendum written against Claude's independent planning position.
- 2026-07-06: Codex rebuttal-of-rebuttal note written after operator-requested deeper debate.

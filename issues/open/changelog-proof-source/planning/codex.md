# Position

Codex recommends implementing the expansion as a proof-source widening, not as a downstream changelog pipeline rewrite. The existing pipeline already has the right anti-fabrication choke point: `reconcileProof` returns a normalized `ProofResult.changedFiles`, `assertClaimsSourced` rejects rendered claims whose source files are outside that proof set, and link validation also checks against the same proof result before humanizer/write stages run (`.claude/skills/cast-draft-changelog/scripts/reconcile.ts`, `.claude/skills/cast-draft-changelog/scripts/run-dry-run.ts`, `.claude/skills/cast-draft-changelog/scripts/link-check.ts`). The planning contract should therefore make every new mode produce the same normalized file-list proof set plus one evidence-tier label, leaving render, link-check, humanizer, and atomic-write behavior structurally unchanged (`.claude/skills/cast-draft-changelog/scripts/render-changelog.ts`, `.claude/skills/cast-draft-changelog/scripts/humanizer-wrapper.ts`, `.claude/skills/cast-draft-changelog/scripts/atomic-write.ts`).

The exact `proof_source` shape I recommend is:

```ts
type ProofSource =
  | { type: 'git-workspace' }
  | { type: 'provided-file-list'; files: string[] }
  | { type: 'committed-range'; pre_ref: string; post_ref?: string }
  | { type: 'attested-file-list'; files: string[]; lookback_commits?: number }
  | { type: 'trusted-claim-set'; claims: TrustedClaimSource[] };

interface TrustedClaimSource {
  source_files: string[];
}

type EvidenceTier =
  | 'working-tree'
  | 'git-verified-range'
  | 'attested-list'
  | 'trusted-claim-set';

interface ProofResult {
  workspaceRoot: string;
  changedFiles: string[];
  evidenceTier: EvidenceTier;
}
```

This keeps the external schema explicit, uses snake_case for handoff JSON fields like the existing handoff surface does, and lets `parseInputs` normalize only path spellings and defaults at the boundary before internal code trusts the typed shape (`.claude/skills/cast-draft-changelog/data/handoff.schema.json`, `.claude/skills/cast-draft-changelog/scripts/lib/types.ts`). `post_ref` should default to `HEAD` inside `parseInputs`, because the operator locked "post defaults to latest commit"; `pre_ref` should stay required so the range never becomes an implicit guess (`issues/open/changelog-proof-source/planning/plan.md`).

`committed-range` should call `git diff <pre_ref> <post_ref> --name-only`, normalize the resulting paths with the existing repo-path helpers, and never read uncommitted workspace state for that mode (`.claude/skills/admin-factory-update/scripts/run-delta-scan.ts`, `.claude/skills/cast-draft-changelog/scripts/lib/types.ts`). The implementation should validate each endpoint with a commit-specific ref check before diffing, halt on a bad endpoint, and halt when the diff yields no files. It should not require changed files to exist on disk, because committed ranges may legitimately include deletions or moved-away files, and the selected evidence source is the git range rather than the current filesystem.

`attested-file-list` should be a separately named mode rather than a relaxed version of `provided-file-list`, because the operator explicitly locked existing `provided-file-list` behavior as byte-identical (`issues/open/changelog-proof-source/planning/plan.md`). For each normalized file, the mode should require filesystem existence and require the file to appear in recent git history within `lookback_commits`, defaulting to `50` when omitted. If the workspace is not a git repository, this mode cannot satisfy the history condition and should halt with the same lookback-miss class rather than degrade into existence-only behavior (`.claude/skills/cast-draft-changelog/scripts/reconcile.ts`).

`trusted-claim-set` should keep a deliberately narrow contract: it contributes a trusted set of source files, not a second renderer input. The mode should require at least one claim entry and at least one `source_files` path per entry in schema, normalize all paths in `parseInputs`, require every listed file to exist, and derive `ProofResult.changedFiles` from the union of all claim-set source files (`.claude/skills/cast-draft-changelog/data/handoff.schema.json`, `.claude/skills/cast-draft-changelog/scripts/lib/types.ts`). This choice keeps `renderChangelog` as the only narrative-to-client-copy renderer and lets `assertClaimsSourced` continue to enforce that rendered narrative claims cite only files admitted by the trusted claim set (`.claude/skills/cast-draft-changelog/scripts/render-changelog.ts`, `.claude/skills/cast-draft-changelog/scripts/reconcile.ts`). The tradeoff is honest: the system verifies file existence and source-file membership, not the truth of the operator's prose; that is why the evidence tier must be logged as `trusted-claim-set`.

The halt taxonomy should be additive and small. I recommend adding:

- `GIT_REF_INVALID` for a committed-range endpoint that does not resolve to a commit.
- `COMMITTED_RANGE_EMPTY` for a valid committed range with no changed paths.
- `ATTESTED_FILE_NOT_IN_LOOKBACK` for an attested file that exists but is absent from the bounded history window, and for non-git workspaces where the required history check cannot be performed.

The existing `CLAIMED_FILE_MISSING` should remain the file-existence halt for `provided-file-list`, `attested-file-list`, and `trusted-claim-set`, because the condition is already named and tested as a claimed source path missing from disk (`.claude/skills/cast-draft-changelog/scripts/lib/halt-codes.ts`, `.claude/skills/cast-draft-changelog/test/run-fixtures.ts`). Keeping this reuse avoids a parallel missing-file vocabulary that would make the same failure look different across modes.

The execution-log requirement needs one explicit implementation decision because the live code currently exposes `outputs.log_path` in schema/types/quickref and the skill prose promises a log, but no script writes that log today (`.claude/skills/cast-draft-changelog/data/handoff.schema.json`, `.claude/skills/cast-draft-changelog/scripts/lib/types.ts`, `.claude/skills/cast-draft-changelog/kit/quickref.md`, `.claude/skills/cast-draft-changelog/SKILL.md`). I recommend adding a small typed log writer at the script layer, not putting evidence-tier text in the changelog markdown. The least disruptive shape is a `VerifiedChangelogRun` helper used by both dry-run and write paths:

```ts
interface VerifiedChangelogRun {
  changelog: RenderedChangelog;
  proof: ProofResult;
}
```

`runDryRun` can keep returning `RenderedChangelog` for existing callers by delegating to this helper, while `atomicWrite` or a thin top-level runner can use the helper's `proof.evidenceTier` when writing the execution log. That preserves current test call sites while creating a real place to satisfy the operator-locked evidence-tier stamp (`.claude/skills/cast-draft-changelog/scripts/run-dry-run.ts`, `.claude/skills/cast-draft-changelog/scripts/atomic-write.ts`, `.claude/skills/cast-draft-changelog/test/run-fixtures.ts`).

# Recommended Direction

Plan the implementation around five bounded workstreams.

1. Update schema and types:
   - Add three `proof_source.oneOf` branches in `.claude/skills/cast-draft-changelog/data/handoff.schema.json`.
   - Add `ProofSource`, `TrustedClaimSource`, `EvidenceTier`, and `ProofResult.evidenceTier` in `.claude/skills/cast-draft-changelog/scripts/lib/types.ts`.
   - Normalize `post_ref` to `HEAD`, `lookback_commits` to `50`, and all handoff file paths in `parseInputs`.
   - Preserve `$schema: "handoff-v1"` and keep existing `git-workspace`/`provided-file-list` branches byte-compatible.

2. Extend proof reconciliation only:
   - Keep `observeChangedFiles` and the existing two mode branches behaviorally unchanged for `git-workspace` and `provided-file-list`.
   - Add `observeCommittedRangeFiles(workspaceRoot, preRef, postRef)` using `git diff <pre> <post> --name-only`.
   - Add `assertInLookback(workspaceRoot, file, lookbackCommits)` using git history for one normalized file at a time.
   - Add `trusted-claim-set` union logic that checks file existence and returns unique sorted source files.
   - Return `evidenceTier` from every branch.

3. Keep downstream validation wired to the same proof result:
   - Leave `assertClaimsSourced` as the enforcement point for source-file membership.
   - Do not change claim parsing, body rendering, link semantics, humanizer validation, or atomic markdown content.
   - Only pass through the expanded `ProofResult` object where callers already pass proof today.

4. Add a real execution-log path:
   - Introduce a small typed log result that includes at least `proof_source.type`, `evidence_tier`, `changed_files`, mode, output path/write result when available, and rendered claim ids/sources.
   - Use `handoff.outputs.log_path` when provided; if absent, write the framework default under `.spec/broadcasting/logs/client-changelog/run.json` so "every run" can be true.
   - Keep evidence-tier metadata out of the client-facing markdown deliverable, honoring the operator-locked exclusion.

5. Update docs and fixtures:
   - Update `.claude/skills/cast-draft-changelog/SKILL.md`, `kit/quickref.md`, and `subroutines/prep/gather-change-proof.md` so the modes, evidence tiers, and halt codes match code.
   - Extend `.claude/skills/cast-draft-changelog/test/run-fixtures.ts` with pass and halt coverage for all three new modes.
   - Include regression assertions that current `git-workspace` and `provided-file-list` fixture outcomes are unchanged.
   - Run `bun run test:cast-draft-changelog` as the primary verification command, because it is the package-registered skill fixture suite (`package.json`).

# Risks

- **Execution-log ambiguity:** The issue assumes an execution-log write path, but the live code has only schema/docs references to `log_path`, not a writer (`.claude/skills/cast-draft-changelog/data/handoff.schema.json`, `.claude/skills/cast-draft-changelog/kit/quickref.md`, `.claude/skills/cast-draft-changelog/scripts/atomic-write.ts`). The implementation plan must explicitly add that writer or narrow the acceptance criterion before execution.
- **Claim-set overtrust:** A trusted claim set cannot prove the operator's prose is true. It can only prove the cited files exist and that rendered claims cite files from the trusted set. The evidence tier needs to make that weaker proof level visible in the execution log.
- **Range semantics around deletions:** Requiring committed-range files to exist would make deletion/removal changelogs impossible. Not requiring existence is correct for range proof, but tests should cover a deleted file so the rule is intentional.
- **Lookback cost and precision:** Per-file history checks over a bounded window are simple and explainable, but large file lists can become slower. The default `50` commit window should stay configurable through `lookback_commits`; no date/since-ref option is needed for this issue.
- **No silent compatibility drift:** `provided-file-list` currently rejects clean paths in git workspaces with `CLAIMED_FILE_UNCHANGED`; that behavior has a fixture and must remain intact (`.claude/skills/cast-draft-changelog/test/run-fixtures.ts`, `.claude/skills/cast-draft-changelog/scripts/reconcile.ts`).

# Simpler Alternative

The smallest acceptable version would implement only `committed-range` plus the evidence-tier log, because that directly fixes the clean-working-tree committed-change trigger. I do not recommend stopping there because the operator locked all three new modes during planning, and the current proof boundary is compact enough that adding all three modes in one proof-source union is lower net complexity than returning later with another schema/typing/documentation migration (`issues/open/changelog-proof-source/planning/plan.md`, `.claude/skills/cast-draft-changelog/scripts/reconcile.ts`).

# Checklist

- [ ] Schema contract: add `committed-range`, `attested-file-list`, and `trusted-claim-set` branches in `.claude/skills/cast-draft-changelog/data/handoff.schema.json`.
- [ ] Type contract: extend `ProofSource`, add `EvidenceTier`, extend `ProofResult`, and keep `ChangelogInputs` strictly typed in `.claude/skills/cast-draft-changelog/scripts/lib/types.ts`.
- [ ] Boundary normalization: normalize `post_ref` to `HEAD`, `lookback_commits` to `50`, handoff paths to repo paths, and trusted claim source paths during `parseInputs`.
- [ ] Halt codes: add `GIT_REF_INVALID`, `COMMITTED_RANGE_EMPTY`, and `ATTESTED_FILE_NOT_IN_LOOKBACK` in `.claude/skills/cast-draft-changelog/scripts/lib/halt-codes.ts`.
- [ ] Existing modes: verify `git-workspace` still uses status plus unstaged diff and still halts `NO_CHANGED_FILES` when empty.
- [ ] Existing modes: verify `provided-file-list` still requires existing files and still rejects clean files in git workspaces with `CLAIMED_FILE_UNCHANGED`.
- [ ] Committed range: validate refs as commits, diff `pre_ref` to `post_ref`, ignore concurrent uncommitted state, return unique sorted files, and halt on bad refs or empty range.
- [ ] Attested list: require file existence, require lookback history within `lookback_commits`, return unique sorted files, and halt on missing files or lookback misses.
- [ ] Trusted claim set: require existing source files, derive proof files from the union of `claims[].source_files`, and leave rendered narrative claim parsing unchanged.
- [ ] Proof result: return the correct evidence tier for every branch.
- [ ] Pipeline compatibility: keep `assertClaimsSourced`, `renderChangelog`, `applyAndCheckLinks`, `runHumanizer`, and markdown rendering semantics unchanged except for accepting the richer `ProofResult` object.
- [ ] Execution log: add a typed log writer and include evidence tier, proof mode, proof files, claim ids/sources, run mode, and output/write result when applicable.
- [ ] Client deliverable: confirm evidence-tier text does not appear in the generated changelog markdown.
- [ ] Docs: update `SKILL.md`, `kit/quickref.md`, and `subroutines/prep/gather-change-proof.md` with mode shapes, evidence tiers, and halt codes.
- [ ] Tests: add committed-range pass, bad-ref halt, empty-range halt, and mixed-state ignored fixtures.
- [ ] Tests: add attested-list pass, missing-file halt, and absent-from-lookback halt fixtures.
- [ ] Tests: add trusted-claim-set pass and phantom-path halt fixtures.
- [ ] Tests: add execution-log evidence-tier assertions for each mode.
- [ ] Regression: preserve the existing `PROVIDED_FILE_LIST_UNCHANGED_FAIL`, `UNSOURCED_CLAIM_FAIL`, link-check, humanizer, and atomic-write fixture expectations.
- [ ] Verification: run `bun run test:cast-draft-changelog`.

## Rebuttal Addendum

Claude and Codex agree on the important architectural boundary: the change should stay in the proof layer, because `reconcileProof` is the only place that currently turns handoff proof into `ProofResult.changedFiles`, and `assertClaimsSourced` plus link checking already consume that normalized proof set without caring how it was observed (`.claude/skills/cast-draft-changelog/scripts/reconcile.ts`, `.claude/skills/cast-draft-changelog/scripts/run-dry-run.ts`, `.claude/skills/cast-draft-changelog/scripts/link-check.ts`). I would carry that agreement straight into synthesis.

My main pushback is on Claude's proposed external shapes. The handoff schema already uses snake_case names (`workspace_root`, `proof_source`, `change_narrative`, `canonical_domain`, `link_overrides`, `frozen_date`, `log_path`), so `committed-range` should expose `pre_ref` and `post_ref`, not terse `pre` and `post` (`.claude/skills/cast-draft-changelog/data/handoff.schema.json`, `.claude/skills/cast-draft-changelog/scripts/lib/types.ts`). The operator-locked brief also names the concept as explicit refs, and `post_ref?: string` defaulting to `HEAD` keeps that meaning visible while still matching the existing two-tree `git diff <pre> <post> --name-only` pattern (`issues/open/changelog-proof-source/planning/plan.md`, `.claude/skills/admin-factory-update/scripts/run-delta-scan.ts`).

I would not add Claude's `lookback?: { commits?: number } | { since_ref?: string }` union for `attested-file-list`. The planning brief only locked a bounded, operator-settable recent-history check with a default, and `lookback_commits?: number` is the smallest schema/type surface that satisfies it (`issues/open/changelog-proof-source/planning/plan.md`, `.claude/skills/cast-draft-changelog/data/handoff.schema.json`). A `since_ref` alternative turns attestation into a second range mode and creates another ref-validation branch, another docs branch, and another fixture family without solving the triggering failure better than `committed-range`.

I also disagree with unioning current working-tree observation into `attested-file-list`. The operator locked that an attested file must exist and appear in recent committed history; letting an uncommitted dirty file satisfy the history half would blur attested proof with the existing working-tree modes (`issues/open/changelog-proof-source/planning/plan.md`, `.claude/skills/cast-draft-changelog/scripts/reconcile.ts`). If a run is meant to prove dirty files, `git-workspace` or unchanged strict `provided-file-list` is already the matching contract; if it is meant to prove committed-but-clean files, `attested-file-list` should stay committed-history based.

Claude is right that reconcile must not parse narrative text or create a second narrative parser. That does not require flattening `trusted-claim-set` to `{ files: string[] }`. A structured `{ claims: [{ source_files: [...] }] }` shape still lets reconcile derive the union directly from handoff data, without reading `change_narrative`, while preserving the operator's "claim set" vocabulary and leaving `renderChangelog` as the only renderer/parser for client-facing narrative (`.claude/skills/cast-draft-changelog/scripts/render-changelog.ts`, `.claude/skills/cast-draft-changelog/scripts/reconcile.ts`, `.claude/skills/cast-draft-changelog/data/handoff.schema.json`). The synthesis should make clear that `trusted-claim-set` trusts source-file membership only; it does not prove the truth of operator prose.

For halt names, I still prefer additive, condition-specific codes that match the existing descriptive taxonomy: `GIT_REF_INVALID`, `COMMITTED_RANGE_EMPTY`, and `ATTESTED_FILE_NOT_IN_LOOKBACK`, while reusing `CLAIMED_FILE_MISSING` for existence failures (`.claude/skills/cast-draft-changelog/scripts/lib/halt-codes.ts`). Claude's `INVALID_RANGE_REF`, `RANGE_EMPTY`, `FILE_NOT_IN_LOOKBACK`, and `NOT_GIT_WORKSPACE` are understandable, but `NOT_GIT_WORKSPACE` is a fourth failure class not named in the planning brief; if synthesis keeps it, it should be explicit that both committed-range and attested-list are git-required modes and tests must pin that separate halt (`issues/open/changelog-proof-source/planning/plan.md`).

On evidence tiers, the log should carry both the proof source type and a tier label, but the tier label should describe proof strength rather than merely repeat the mode. `git-verified-range`, `attested-list`, `trusted-claim-set`, and `working-tree` are more operator-readable in a later audit than `committed-range`, `attested`, and `trusted` alone (`.claude/skills/cast-draft-changelog/scripts/lib/types.ts`, `.claude/skills/cast-draft-changelog/kit/quickref.md`). The live scripts confirm the log requirement needs a real writer: `outputs.log_path` exists in schema/types/docs, but `runDryRun` returns only `RenderedChangelog`, and `atomicWrite` only writes the markdown deliverable today (`.claude/skills/cast-draft-changelog/data/handoff.schema.json`, `.claude/skills/cast-draft-changelog/scripts/lib/types.ts`, `.claude/skills/cast-draft-changelog/scripts/run-dry-run.ts`, `.claude/skills/cast-draft-changelog/scripts/atomic-write.ts`). Claude flagged the uncertainty; synthesis should upgrade it from "confirm writer surface" to "add a small typed log writer."

Round 2, at explicit operator request, answering Claude's rebuttal addendum directly.

Most of Claude's second-round rebuttal is now convergence rather than disagreement. I accept the refined log-writer boundary: do not route the new evidence log through `atomicWrite`, because `atomicWrite` currently owns only markdown persistence and already calls `runDryRun` internally (`.claude/skills/cast-draft-changelog/scripts/atomic-write.ts`, `.claude/skills/cast-draft-changelog/scripts/run-dry-run.ts`). A thin runner or helper that composes validation, write result, and log write is the cleaner implementation-planning target. I also accept that any default `log_path` belongs in `parseInputs`, the existing boundary-normalization site, not inside the writer (`.claude/skills/cast-draft-changelog/scripts/lib/types.ts`).

I also accept `NOT_GIT_WORKSPACE` as a distinct halt code. My earlier concern was that the planning brief did not name it, but Fork C intentionally left halt names and semantics to the consultants. The code condition is real and distinct: `committed-range` cannot run without git, and `attested-file-list` cannot satisfy a committed-history requirement without git, while existing `provided-file-list` has a different non-git behavior guarded by `isGitWorkspace` (`.claude/skills/cast-draft-changelog/scripts/reconcile.ts`). Synthesis should require explicit non-git fixtures for both new git-backed modes.

On `trusted-claim-set`, Claude's second-round argument changes my recommendation. The live enforcement surface flattens everything to source-file membership: `reconcileProof` returns `ProofResult.changedFiles`, `assertClaimsSourced` compares rendered claim source files against that flat set, and `renderChangelog` remains the only parser that creates per-claim objects from `change_narrative` (`.claude/skills/cast-draft-changelog/scripts/reconcile.ts`, `.claude/skills/cast-draft-changelog/scripts/run-dry-run.ts`, `.claude/skills/cast-draft-changelog/scripts/render-changelog.ts`). A nested `claims: [{ source_files }]` payload would imply per-claim proof grouping that no consumer actually enforces. The better synthesis shape is therefore `{ type: 'trusted-claim-set'; files: string[] }`: same flat payload convention as `provided-file-list`, separate mode name and evidence tier, existence floor only, and no false promise of per-claim validation.

That leaves the planning synthesis with no operator-level fork from my side. I would carry forward: `pre_ref`/`post_ref`, `lookback_commits`, history-only attestation, `NOT_GIT_WORKSPACE`, strength-oriented tier labels plus logged `proof_source.type`, and flat `trusted-claim-set.files`.

## Addendum Log

- 2026-07-06: Scaffold created at issue import.
- 2026-07-06: Codex independent planning position written from the planning brief and grounded live surfaces.
- 2026-07-06: Codex rebuttal addendum written against Claude's independent planning position.
- 2026-07-06: Round-2 Codex rebuttal appended at explicit operator request, answering Claude's rebuttal addendum and converging the claim-set payload to flat files.

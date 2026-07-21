# Position

The planning synthesis left no design forks, so the implementation question is purely operational: turn the six-point planning decision into a deterministic, replayable run whose evidence a future auditor can reconcile without re-deriving any judgment. A pre-write verification pass this turn confirms the inherited facts still hold on the live tree: the `learnings`/`corrections.md` token footprint under `.claude/` is exactly the five pre-seeded files (14 occurrences total: `ensure-spec-exists.ts` 4, `test-mode-drift-pretool.ts` 4, `test-migrate-patch-archive.ts` 3, `test-migrate-mode-source.ts` 1, `test-write-lane-reachability.ts` 2) `.claude/hooks/infrastructure/ensure-spec-exists.ts`; the three public gates remain registered with `hooks:verify:core` composing `hooks:typecheck`, `hooks:typecheck:state-fixtures`, `hooks:selftest`, `hooks:parity`, and the library/mojibake scans, and `framework:verify:core` composing `hooks:verify:core` plus the contracts, docs-drift, lifecycle self-test, and wider framework checks `package.json`; and the eight-prefix skill inventory remains the live category vocabulary `.claude/docs/llm-context.md`.

Two things planning deliberately left to implementation must be fixed here: the exact scan commands (with their exit-status contract) and the concrete shape and location of the evidence artifact. Both are decided below. The leaf-03 belt-and-braces term list also resolves concretely: the retired skill folder names are exactly `test-review-code` and `admin-review-handoff`, which are already primary scan terms, so the belt-and-braces pass adds path-shaped patterns (`.claude/skills/test-review-code/`, `.claude/skills/admin-review-handoff/`) rather than new tokens.

# Recommended Direction

Execute in five ordered steps on the primary checkout's merged tree; enter a managed issue worktree only if a blocking straggler requires a fix.

**Step 1 — enumerate the candidate set once.** `git ls-files -z --cached --others --exclude-standard -- . ':(exclude)issues'` produces the tracked-plus-non-ignored-untracked list, null-delimited, excluding `issues/`. `--cached` and `--others` are disjoint, so no dedup pass is needed. Record the command and the file count in the evidence. Root `CLAUDE.md` must appear in this list (it is tracked despite the `**/CLAUDE.md` ignore rule); its presence is a recorded sanity assertion, not an assumption.

**Step 2 — run one scan per term over that list.** Pipe the same null-delimited list into `xargs -0 grep -nHE -- '<pattern>'` per term. Pattern table (extended regex, case-sensitive):

| Term family | Pattern |
| --- | --- |
| learnings | `learnings` |
| corrections.md | `corrections\.md` |
| COR-N | `COR-[0-9]` |
| improvements.md | `improvements\.md` |
| improve category tokens | `improve-` and `principles-improve` and `/\.spec/improvement/` and `\bimprovement\b` (the last is the prose-eligible pattern; the first three are identifier-shaped and prose-ineligible) |
| test-review-code | `test-review-code` |
| admin-review-handoff | `admin-review-handoff` |
| leaf-03 paths (belt-and-braces) | `\.claude/skills/(test-review-code\|admin-review-handoff)/` |

Exit-status contract per invocation: grep status 0 = matches to classify; status 1 = clean term (record "0 matches, exit 1"); status ≥ 2 = execution error — the run aborts and is re-executed, never recorded as clean. Because `xargs` folds grep's status, wrap each term as an explicit `run → capture status → branch` step rather than chaining with `||`; no unconditional `|| true` anywhere.

**Step 3 — reconcile every match into the ledger.** The ledger is one markdown table written into this file's evidence section of `implementation/plan.md` at execution time: columns `file`, `line`, `term`, `class` (prose / negative-proof fixture / legacy-migration), `reason` (one line). Every matched occurrence gets exactly one row or is blocking. The five legacy-migration files and the `test-validate-mode-source.ts` retired-prefix fixtures are expected candidates only — each of their occurrences is re-derived and judged individually; a pre-seeded filename earns no row it cannot justify per occurrence. Prose rows are admissible only for the `\bimprovement\b`/plain-verb `improve` family. Any blocking match is fixed inside an issue worktree via the normal implement flow, attributed in the fix commit and ledger notes to leaf 01, 02, or 03, and the **entire** scan set (all terms, fresh candidate enumeration) re-runs afterward.

**Step 4 — positive-state registry check.** Confirm the live category registries expose only `admin`, `arch`, `cast`, `design`, `dev`, `meta`, `test`, `write` — checked against the skill inventory vocabulary `.claude/docs/llm-context.md` and the prefix-validation surface the negative fixtures exercise `.claude/hooks/tests/test-validate-mode-source.ts`. This is an assertion recorded in the evidence, not a new test.

**Step 5 — gates, then evidence.** Run `bun run hooks:typecheck`, `bun run hooks:verify`, `bun run framework:verify` in that order on the final tree (cheapest-first so a type failure is not paid for with the long framework suite) `package.json`. Then write the closure evidence into `implementation/plan.md`: candidate-set command and count, per-term command, exit status, and raw match list, the reconciled ledger, the registry assertion, and the three gate results. The evidence lives in the implementation plan itself — no new evidence file, no scanner script, matching the no-new-machinery non-goal.

# Risks

- **`xargs`/quoting portability.** The scan commands must run in one declared shell (Git Bash / POSIX sh in this environment); PowerShell quoting of `':(exclude)issues'` and regex escapes differs and could silently change the pathspec. Mitigation: record the shell alongside the commands in the evidence; a command that cannot be replayed verbatim is not closure evidence.
- **`improvement` prose volume.** `\bimprovement\b` may match legitimate prose in many docs, bloating the ledger with low-value rows. Accepted cost: the planning decision requires per-occurrence rows and prohibits blanket exemptions; if volume is large, rows may share identical one-line reasons but never collapse into a directory or file wildcard.
- **Untracked-file drift between enumeration and scan.** The candidate list is a snapshot; an edit between Step 1 and Step 5 could desynchronize evidence. Mitigation: run the whole sequence from a clean `git status` and re-enumerate after any straggler fix (already mandated by the full re-run rule).
- **Gate runtime.** `framework:verify:core` chains dozens of suites `package.json`; a mid-chain failure unrelated to this leaf (environment, network-dependent check) would block closure. Protocol: an unrelated gate failure is recorded as `Status: Blocked` with the failing sub-command named, not "fixed" inside this leaf — fixing it would violate the no-unrelated-edits constraint.

# Simpler Alternative

Run `git grep -nE` per term directly (tracked files only) and skip the `ls-files`/`xargs` pipeline. Rejected: it silently drops non-ignored untracked files from the candidate set, which the planning decision explicitly includes — a new untracked doc re-teaching a removed concept would pass unseen. The two-command pipeline is the smallest shape that honors the decided candidate set.

# Checklist

- [ ] Confirm clean `git status` on the primary checkout before enumeration.
- [ ] Step 1: enumerate candidate set (`git ls-files -z --cached --others --exclude-standard -- . ':(exclude)issues'`); record command + count; assert root `CLAUDE.md` is present.
- [ ] Step 2: run all term scans from the pattern table with explicit per-term exit-status capture; no `|| true`.
- [ ] Step 3: build the per-occurrence ledger (file, line, term, class, reason); verify the five legacy-migration files and the negative-proof fixtures occurrence-by-occurrence; block anything unclassified.
- [ ] Fix any blocking straggler in an issue worktree, attribute it to its source leaf, re-enumerate and re-run the full scan set.
- [ ] Step 4: record the eight-prefix registry assertion.
- [ ] Step 5: run `hooks:typecheck`, `hooks:verify`, `framework:verify` in order; record results.
- [ ] Write the full closure evidence block (commands, shell, exit statuses, raw output, ledger, registry assertion, gate results) into `implementation/plan.md`.
- [ ] Preservation check: no edits outside blocking-straggler fixes; `migratePatchArchive`, its test matrix, and the retired-prefix rejection coverage byte-identical.

## Rebuttal Addendum

Codex's independent position and mine agree on everything the planning decision fixed — Git candidate set, three-class per-occurrence ledger with blocking-by-default, pre-seeded-files-as-hints-not-trust, full re-run after any fix, the three public gates, evidence in the implementation record, no committed scanner. The real divergence is scan mechanics, and on that fork Codex's transient Bun scanner beats my shell pipeline on my own risk list; I concede it with placement tightenings.

1. **Transient Bun scanner over `ls-files | xargs grep` — conceded.** My position named shell/quoting portability as its top risk and admitted that `xargs` folds grep's exit status, forcing awkward per-term wrapping to keep no-match distinct from execution error. Codex's scanner dissolves both: one Bun process, no cross-shell quoting, and purpose-built exit statuses for clean-reconcile / unledgered-residue / scanner-failure. It also fits the host convention — this repo's entire verification surface is Bun-executed TypeScript, not shell pipelines `package.json`. The planning non-goal bans a *permanent* scanner and new verification abstractions; an uncommitted, evidence-recorded one-shot script does not cross that line provided the tightenings below hold.
2. **Placement tightening: the scanner must sit outside its own candidate set.** Codex says "an ignored temporary location or recorded inline Bun source" — this needs to be concrete, because the scanner's source contains every scan term, and a non-ignored untracked scanner would enter the candidate set and self-match. The live ignore file makes this easy: `.temp/` is ignored and is already the repo's designated scratch location (`clean:scratch` removes it) `.gitignore`. Resolve the vagueness to: scanner lives at `.temp/`, its full source is embedded verbatim in the closure evidence for replay, and the final candidate enumeration is asserted not to contain it.
3. **Occurrence keys and the two-pass shape — adopted.** Path/line/column/term keys are strictly finer than my file/line/term rows, and duplicate-row / multi-class ledger states becoming blocking defects closes reconcile loopholes my table format left implicit. Likewise Codex's explicit baseline-then-rebuild-from-zero rule ("do not reuse the baseline result as final evidence") is the sharper statement of my re-run requirement; adopt both verbatim.
4. **Registry matrix breadth — adopted after live verification.** My position checked two vocabulary surfaces; Codex enumerates the full inherited registry inventory including the enforcement code. I verified the load-bearing one this pass: `VALID_PREFIXES` in `.claude/hooks/validation/skill-naming.ts` carries exactly the eight canonical prefixes `.claude/hooks/validation/skill-naming.ts`. Exact-equality matrices over every named surface are cheap and turn the positive-state check from an assertion into evidence; the synthesis should carry Codex's full surface list.

Two points I hold from my own position, as additions rather than disputes:

- **Blocked-not-fixed protocol for unrelated gate failures.** Codex's plan has no branch for a `framework:verify` failure unrelated to this leaf (its chain runs dozens of suites `package.json`). Fixing such a failure here would violate the no-unrelated-edits constraint; the synthesis should keep my rule: record `Status: Blocked` naming the failing sub-command instead of absorbing the fix.
- **Root `CLAUDE.md` presence assertion.** The candidate enumeration must positively assert root `CLAUDE.md` appears (tracked despite the `**/CLAUDE.md` ignore rule) `.gitignore` — a one-line evidence row that guards the one known ignore-rule/contract-surface collision. Codex's position does not mention it; it costs nothing and closes a silent-scan-loss hole.

Minor harmonization: Codex runs the audit "in the managed implementation root"; my position ran scans on the merged primary tree and reserved the worktree for fixes. Either is sound since the worktree branches from merged main — the synthesis should just pin one (worktree throughout is simpler if any fix is plausible, and keeps consult artifacts in the control root per the worktree rule). No operator fork: the merged shape is Codex's scanner and audit structure plus my placement tightening, blocked protocol, and `CLAUDE.md` assertion.

## Addendum Log

- 2026-07-17: Scaffold created at series materialization; independent position pending.
- 2026-07-21: Independent implementation position written from the approved planning synthesis; re-verified the five-file legacy-migration footprint (14 occurrences), the three-gate script composition, and the eight-prefix vocabulary on the live tree; fixed the scan-command and evidence-shape decisions planning left open.
- 2026-07-21: Rebuttal addendum written against Codex's independent implementation position; conceded the transient Bun scanner after verifying `.temp/` is ignored and `VALID_PREFIXES` is live; adopted occurrence keys, two-pass rebuild, and the full registry matrix; held the blocked-gate protocol and root `CLAUDE.md` assertion.

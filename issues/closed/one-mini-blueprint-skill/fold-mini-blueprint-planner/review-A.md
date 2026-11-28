# Review A: fold-mini-blueprint-planner

- Base: `0c64f004569e1784aa03c90712646338140cfc30` (origin/main at refresh)
- Reviewed head: `1e9e7c33a9f87ae568147fee6f54433a7b865936`
- Diff: 18 files, +559/−467 across three commits (`6174d5531b` tests+text, `4fdad2ab50` deletion+oracle, `1e9e7c33a9` test correction)

## Independent verification evidence (rerun by this seat, not trusted from report)

| Evidence | Command / method | Result |
|---|---|---|
| Criterion 1 sweep | exact brief `rg` command + folder absence + coverage grep via `akrogon run-check review-a-sweep` | exit 0: folder absent, sweep returns no file, count exactly 1 — `implementation/check-review-a-sweep-1795797228343-810161.log` |
| Criteria 2–5 mechanical tests | `bun test` on all 7 touched/criterion test files via `akrogon run-check review-a-criterion-tests` | 96 pass 0 fail — `implementation/check-review-a-criterion-tests-1795797245808-811346.log` |
| Leaf receipt | `issues/verify-runs.jsonl` | run `9fe32435` records sha `1e9e7c33a9…` (the reviewed head exactly), `cheap` exit 0 — receipt matches head |
| Planner carry-over | `git show 0c64f00456:` deleted SKILL.md/quickref vs folded sections | Steps 1–4 text identical; keys table identical; Design Request Walk yaml and walk-rules verbatim (only "log's"→"plan file's" per D11); quickref example yaml identical except the `deliverable_path`→`deliverable_dir` correction and added `parallel-with` guidance |
| Non-Goals integrity | section-by-section diff of runbook | Handoff Construction, Verify-Phase Handoffs, Orchestration Hints, Route Resolution, Parallel Walking, Non-Goals all byte-identical |
| Freeform-lane claim | empirical `bun -e` call of `validateOrchestratorWork` on `.spec/user/mini-blueprint/<file>` with no window | `allowed: true` for main caller — confirms `.spec/user/` is outside `spec-owned` (orchestrator/, patches/, config.yaml, schema.yaml) and outside skill-output families, so no declared-output window is needed; shared-hook-untouched reasoning holds |
| Exclusions | `git diff --stat` of validation/pretool/posttool/infrastructure/scripts | zero edits in any excluded file; only `contracts-verify.ts` in scripts, the planned oracle rename with `W3/H-A` basis verbatim |
| Docs | `rg` over `.claude/README.md`, `.claude/guides/`, `docs/reference-index.md`, root README/CLAUDE | neither skill named anywhere; no doc made stale beyond the two rows already edited in the leaf's own diff |
| AREA.md | none in the diff — no path-existence check owed | — |
| Junk scan | `git status` untracked | clean (harness `.pi-command-logs` is gitignored, untracked, outside the diff) |

## Criterion-by-criterion judgment

1. **Removal** — green in my own rerun: exact brief sweep returns no file, folder absent, coverage scan passes with `admin-mini-blueprint` exactly once.
2. **Folded skill** — planner rules carried verbatim (diff evidence above); `contracts:verify` green per report and the leaf receipt; frontmatter/typed-expansion tests green in my rerun. Operator pin `W3/H-A` reassigned without re-deciding (diff-verbatim, basis object unchanged).
3. **Plan paths** — judges tested end-to-end against the real modules (no mocks of the unit under test); hostile/friendly cases discriminating (red evidence at planning showed the copy-shape mutation failing); main-workspace and root folders both proven passing.
4. **Handback** — `mini-blueprint-handback` proves `Plan:` resolves and `Log:` blocks at the real block site; the file's regression guard (block list regression) is the additional break case.
5. **Runbook reads** — all assertions green; the folded skill statement against the deleted skill was read by this seat against git history (see carry-over row).
6. Quickref key — corrected to `deliverable_dir` everywhere; matches `validate-handoff-schema.ts`'s hard block of `deliverable_path` and the design's own `## Taken` correction.

Tests locked after planning: the one post-planning test edit (`1e9e7c33a9`) is a test-correction with `Test-Change` trailer citing criterion 1's sweep as the real source; the correction composes a needle rather than weakening an assertion — polarity and target unchanged. No planned test is skipped, filtered or disabled; runner config untouched. All recorded proof runs postdate the final change to their inputs (proofs ran after `1e9e7c33a9`).

## Findings

### Fixes

None.

### Nits

- **N1 — exact-phrase coupling in the runbook test.** `mini-blueprint-entry.test.ts` pins runbook phrases that are model-written text rather than fixed references (`'exact parsed plan file'` in orchestrator.md, `'never the newest'`/`'asks for missing essential details'` in the runbook, `'no longer exists'` in skill-shape-contract.md). Reproduction/concern: a faithful rewording of any of those files that preserves the rule but not the phrase fails the test. Deferred because: the coupling does not fail today — current text passes and the criterion is proven green; the phrases are load-bearing as presence-signals of the governed rules. Promoted to a Fix if a correct rewording of orchestrator.md or skill-shape-contract.md is wrongly blocked by these assertions.
- **N2 — tautological test leg.** The "main session without output window" case (`validateOrchestratorWork` on `.spec/user/mini-blueprint/…`) can never fail: user-family paths are never `spec-owned` and never match skill-output patterns, so the validator allows every caller regardless of plan-path recognition — verified empirically above. Deferred because: harmless duplication of an invariant that is structurally guaranteed; the discriminating fork/positional legs in the same test do real work. Promoted if a user-family window rule is ever added, which would make the leg meaningful, or when the test file is next touched for another reason.

### Operator actions

None. Zero paid sessions in this leaf (all proofs local and deterministic); nothing unexplained.

## Verdict

`nits` — no Fix; two Nits recorded above. Verdict aggregation and movement are the command's.

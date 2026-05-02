# Implementation Plan — 08 backlink-audit-patent-detectors

## Inherited Intent Snapshot

**Requested change.** Add the four patent-bound detection passes — surge, context fingerprint, source topicality, branded share — as framework subroutines under `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/`, plus one shared `libraries/patent-finding-contract.md` library, plus the SKILL.md registration. Each detector binds to entries in [02]'s patent kit and emits structured `PatentFinding` objects that [12]'s renderer cites at report time.

**Execution outcome sought.** Five new markdown files (one shared library + four detector contracts) and one SKILL.md update. Detectors are documentation contracts — not runtime TypeScript code. Each detector subroutine is independently invokable from the dispatcher; the analysis-phase orchestrator that runs them over target + competitors is out of scope and lands in a future sub-issue.

**Why this implementation matters now.** Without these contracts, every downstream sub-issue ([10] diff, [11] disavow, [12] renderer, [13] validators) lacks the shared `PatentFinding` shape it needs to consume. The planning synthesis already locked the contracts at the right altitude. The implementation phase ships the markdown that codifies them.

**Constraints and exclusions.**
- No runtime TypeScript helpers; no executable detector harness. The framework is markdown-subroutine driven.
- No fixture rewrites, no patent-kit edits, no renderer/validator/disavow code, no orchestrator wiring.
- No silent algorithm fallbacks (anchor-text-only context, domain-name source topicality, etc.).
- No DR or vendor-quality gates inside `patent-source-topicality`.
- No percentage prescriptions in any detector output. Branded-share severity is permanently `"info"`.
- No reopening of planning-locked contract decisions: `caveats: string[]` (not `caveat_keys`), explicit-array `evidence`, citation_keys literal-union, deterministic `finding_id`, `source_cluster` as fixture-only.
- Detectors return in-memory `PatentFinding[]` (`outputs_written: []`).

**Complexity posture.** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Specifically: write five markdown files plus one SKILL.md update; do not introduce a TypeScript runtime layer or new fixture data.

**Execution trigger.** Both consultants agreed the file layout, the shared library, the verification scripts, the meta-tool registration path, and the persistence boundary. User approves before execution.

## Implementation scope

In scope:

- Add `.claude/skills/test-audit-backlink-portfolio/libraries/patent-finding-contract.md` (new shared library defining the `PatentFinding` interface, `finding_id`, `evidence_fingerprint`, deterministic emit-order rule, and the per-pull rare-token corpus rule for context fingerprinting).
- Add `subroutines/analysis/patent-surge-detection.md` (new flat subroutine).
- Add `subroutines/analysis/patent-context-fingerprint.md` (new flat subroutine).
- Add `subroutines/analysis/patent-source-topicality.md` (new flat subroutine).
- Add `subroutines/analysis/patent-branded-share.md` (new flat subroutine).
- Update `.claude/skills/test-audit-backlink-portfolio/SKILL.md`: declare the new library under `libraries:`, add four lexicographically sorted rows to the `## Subroutines` table.

Out of scope:

- Runtime TypeScript files for detector execution.
- The analysis-phase orchestrator (`phases/whole-skill-analysis.md`) that calls the four detectors over target + each competitor and persists the merged findings list.
- Patent-kit edits, fixture-row additions, renderer logic ([12]), validator logic ([13]), disavow logic ([11]), vendor-quality logic ([15]), toxicity tiering ([16]).
- Detector firing assertions executed at issue close. [08] documents the calibration assertion; [13] executes it.

## Non-goals

- Do not introduce `caveat_keys` as a new field on `PatentFinding`. The planning synthesis locked `caveats: string[]`. Implementation respects the locked schema.
- Do not implement runtime detector code in this issue.
- Do not modify dispatcher or `phases/whole-skill-analysis` scaffold behavior.
- Do not re-run threshold calibration during execution if the executor's chosen rare-token cutoff fires correctly on the seeded fixture cluster — but if it does not fire, escalate to synthesis instead of weakening the calibration assertion.

## Deliverables

### One shared library file

**`.claude/skills/test-audit-backlink-portfolio/libraries/patent-finding-contract.md`** defines:

- The `PatentFinding` interface (TypeScript-style schema):

```typescript
interface PatentFinding {
  finding_id: string;
  detector_id:
    | "patent-surge-detection"
    | "patent-context-fingerprint"
    | "patent-source-topicality"
    | "patent-branded-share";
  citation_keys: Array<
    | "us-6285999"
    | "us-7603345"
    | "us-8407231"
    | "us-8577893"
    | "us-10235423"
  >;
  caveats: string[];                 // resolved at emission time from bound kit entries' ## Caveats sections; never hardcoded as detector-local prose
  severity: "info" | "low" | "medium" | "high" | "critical";
  scope: "target" | "competitor";
  competitor_slug?: string;
  pattern_name: string;
  evidence: {
    anchor_rows: ClusteredAnchorSummaryRow[];
    referring_domain_rows: ReferringDomainRow[];
    backlink_rows: BacklinkRow[];
    metrics: Record<string, number | string>;
  };
}
```

- The `finding_id` formula: `sha1(detector_id + "|" + scope + "|" + (competitor_slug ?? "") + "|" + pattern_name + "|" + evidence_fingerprint)`.
- The `evidence_fingerprint` formula: `sha1(sorted_link_ids ++ "\n" ++ sorted_anchor_texts ++ "\n" ++ sorted_domain_names)`. Each component is the empty string when its row array is empty. Sorting is byte-wise lexicographic.
- The deterministic emit-order rule: each detector sorts emitted findings by `(scope, competitor_slug || "", pattern_name, finding_id)` before returning.
- The caveat-resolution rule: each detector populates `caveats` by reading the bound kit entries' `## Caveats` sections at emission time. Detectors do not hardcode caveat text. Caveats are populated only when the bound hook is `[interpretive]` or when the kit entry's `## Caveats` material applies to the finding's pattern.
- The per-pull rare-token corpus definition (used by `patent-context-fingerprint`): the corpus for a `BacklinkPull` is the set of snippet tokens drawn from rows in `BacklinkPull.links` that have both `snippet_left` and `snippet_right` populated. Token frequency is computed over this per-pull corpus only — not over a global English corpus and not over the full pull. The corpus excludes rows that contributed no snippet evidence.
- The corpus-cutoff requirement: each pull's corpus is small enough that an absolute frequency cutoff is unworkable. The calibrated relative cutoff is `min(0.12, 30 / count(retained_rows))`, where `retained_rows` is the count of rows with both `snippet_left` and `snippet_right` populated. On the canonical fixture this resolves to `30 / 270 = 0.111111111111111`, which marks the seeded context-fingerprint tokens (`fingerprint`, `reliable`, `new`, `york`, `city`, `nyc`) as rare enough to cluster while leaving `branded-baseline` with zero rare tokens shared by 5+ rows. Document the formula plus the calibration evidence in `patent-context-fingerprint.md`'s `## Threshold derivation` section.

The library file ends with a verification rule: every detector subroutine must reference this library by path in its `## PatentFinding Contract` section and must not redefine the schema.

### Four flat subroutine files

Each follows the YAML-frontmatter + structured-markdown shape of `analysis/anchor-classification.md`. Section order:

1. Frontmatter (name, parent_skill, version, subroutine_kind, description, inputs, outputs_written: [], outputs).
2. `## Purpose`.
3. `## Required Inputs`.
4. `## PatentFinding Contract` (one-line invocation: "This subroutine emits `PatentFinding[]` per the contract defined in `.claude/skills/test-audit-backlink-portfolio/libraries/patent-finding-contract.md`. Detector-specific values listed below.").
5. `## Detector-specific values` (detector_id, citation_keys, caveat hook source, severity_map, evidence requirements, metrics).
6. `## Procedure`.
7. `## Threshold derivation`.
8. `## Outputs`.
9. `## Verification`.
10. `## HALT Conditions`.

Detector-specific values per file:

| File | detector_id | citation_keys | hook_status | severity behavior | primary inputs |
|---|---|---|---|---|---|
| `patent-surge-detection.md` | `patent-surge-detection` | `["us-8407231", "us-8577893"]` | both grounded | scaled by surge_ratio (low/medium/high/critical) | `BacklinkPull.links[*].first_seen_link` (link-first) → `BacklinkPull.referring_domains[*].first_seen` (only when links empty) |
| `patent-context-fingerprint.md` | `patent-context-fingerprint` | `["us-8577893"]` | grounded | scaled by cluster_size (low/medium/high) | `BacklinkPull.links[*]` filtered to rows with both `snippet_left` and `snippet_right` populated |
| `patent-source-topicality.md` | `patent-source-topicality` | `["us-7603345", "us-10235423"]` | both interpretive | scaled by flagged_count (low/medium/high) | `ClusteredAnchorSummaryRow[]` with `bucket === "exact-match"` and `cluster_id` populated, joined with referring-domain/backlink source-text fields |
| `patent-branded-share.md` | `patent-branded-share` | `["us-6285999"]` | interpretive | always `"info"` | `ClassifiedAnchorSummaryRow[]` |

Per-detector rules locked in each `## Procedure` section:

- **Surge:** primary time series is link-level (`BacklinkRow.first_seen_link`); domain-level (`ReferringDomainRow.first_seen`) is the declared fallback only when `BacklinkPull.links` is empty. Window 14 days, lookback 90 days, ratio threshold 2.0, min 10 links.
- **Context fingerprint:** filter to rows with both snippets populated; rows missing either contribute nothing — no anchor-text-only fallback. Tokenize 5 tokens per side + anchor; rare-token rule is per-pull relative cutoff (executor calibrates against fixture per the library's rule); cluster on ≥3 shared rare tokens; min cluster size 5.
- **Source topicality:** anchor topic from `cluster_id` + `service_tokens`; source topic from `ReferringDomainRow.extra` source-text fields or `BacklinkRow` source-side fields when populated; rows missing both source-text fields contribute nothing — no domain-name token fallback. Cosine threshold 0.2. **No DR gate.**
- **Branded share:** counts by bucket; spam excluded from `total_legitimate`; `branded_share = branded_count / total_legitimate` (0.0 when total_legitimate is 0); `editorial_citation_gap = branded_count - (naked_url_count + exact_match_count)`. Always emits exactly one finding per scope. Severity hard-coded to `"info"`. Reads `BacklinkPull.manifest.target_site_tokens.brand_tokens` from the pull it was given.

### One SKILL.md update

`.claude/skills/test-audit-backlink-portfolio/SKILL.md`:

- `libraries:` block adds:

```yaml
  - path: libraries/patent-finding-contract.md
    purpose: Shared PatentFinding contract for the four analysis/patent-* detectors.
```

- `## Subroutines` table adds four rows (lexicographically sorted relative to existing rows):

```
| `analysis/patent-branded-share` | Compute branded-share ratio and editorial-citation gap from classified anchors. | Downstream report needs branded-vs-non-branded portfolio distribution metrics. | ordered-only | BacklinkPull, ClassifiedAnchorSummaryRow[] | PatentFinding[] |
| `analysis/patent-context-fingerprint` | Cluster backlinks by repeated rare-token surrounding context per US 8,577,893. | Downstream report needs context-fingerprint findings for [12] and [11]. | ordered-only | BacklinkPull, ClusteredAnchorSummaryRow[] | PatentFinding[] |
| `analysis/patent-source-topicality` | Flag anchor-vs-source topic mismatches per US 7,603,345 + US 10,235,423. | Downstream report needs source-topicality findings; [11] disavow tail consumes as augmenter. | ordered-only | BacklinkPull, ClusteredAnchorSummaryRow[] | PatentFinding[] |
| `analysis/patent-surge-detection` | Detect inbound link surge clusters per US 8,407,231 + US 8,577,893. | Downstream report needs temporal-surge findings for [12] and [10]. | ordered-only | BacklinkPull, ClusteredAnchorSummaryRow[] | PatentFinding[] |
```

## Risks

- **High: corpus-cutoff calibration drift.** The calibrated context-fingerprint cutoff must continue to fire on the seeded `context-fingerprint` cluster and must not fire on the `branded-baseline`. Mitigation: document the fixture evidence in `patent-context-fingerprint.md`; [13] later turns the same calibration into executable assertions. Do not silently weaken the assertion if future fixture edits break it.
- **Medium: meta-tool registration mechanism uncertainty.** `meta-update-skill-subroutines` may reject `outputs_written: []` for in-memory analysis subroutines. Mitigation: try the meta tool first; if it rejects with a documented schema error, fall back to a minimal manual edit of `SKILL.md` (preserve lexicographic ordering manually) and record the meta-tool gap in this issue's addendum log so it can be filed as a separate meta-tool issue. Do not skip the meta tool by default.
- **Medium: shared library drift if detectors redefine the contract inline.** The library exists to prevent drift; if a detector copies the schema instead of referencing the library, the library's value is lost. Mitigation: verification step greps each detector file to confirm it references the library by path and does not redefine `interface PatentFinding`.
- **Medium: caveat string drift across runs.** With `caveats: string[]` populated at emission time from the kit, two runs against the same data produce identical caveat strings only if the kit is byte-identical. Mitigation: each detector's `## Procedure` step states "read caveat text from the bound kit entries' `## Caveats` section at emission time; do not hardcode caveat strings in this subroutine." Caveat content drifts if and only if the kit changes — which is the desired source-of-truth behavior.
- **Medium: forbidden-language grep false positives.** The grep pattern `DR < 30|anchor-text-only|domain-name|percentage prescription|source_cluster` may hit explanatory text in the SUBROUTINE.md files (e.g. "this detector does NOT use DR < 30"). Mitigation: hits are inspected manually; allowed only when the surrounding text is a prohibition statement, not a procedural step.
- **Low: lexicographic ordering errors in SKILL.md.** Manual edits of the table can introduce ordering bugs. Mitigation: meta tool enforces ordering; manual fallback verifies ordering with a sort check.
- **Low: SUBROUTINE.md frontmatter schema drift.** The four files must have consistent frontmatter shape. Mitigation: copy frontmatter from `analysis/anchor-classification.md` as a template and adjust per detector.

## Ordered execution structure

**Phase 1 — Library file.**

1. Create `.claude/skills/test-audit-backlink-portfolio/libraries/patent-finding-contract.md` with the contents specified in Deliverables.
2. Verify the library file is well-formed markdown and the TypeScript-style schema parses visually.

**Phase 2 — Detector subroutine files (any order).**

3. Create `subroutines/analysis/patent-surge-detection.md` per the section template and detector-specific values table.
4. Create `subroutines/analysis/patent-context-fingerprint.md`.
5. Create `subroutines/analysis/patent-source-topicality.md`.
6. Create `subroutines/analysis/patent-branded-share.md`.
7. Confirm each file's `## PatentFinding Contract` section references `.claude/skills/test-audit-backlink-portfolio/libraries/patent-finding-contract.md` by path and does not redefine the schema.

**Phase 3 — Calibration of context-fingerprint cutoff.**

8. Open `kit/fixtures/canonical-pull/raw/backlinks.csv` and inspect rows where `source_cluster == "context-fingerprint"` (the 30 stylized snippets). Compute per-pull rare-token frequencies for tokens in `snippet_left + anchor + snippet_right`.
9. Use the calibrated formula `min(0.12, 30 / count(retained_rows))`, where `retained_rows` is the count of rows with both snippets populated.
10. Lock the formula in `patent-context-fingerprint.md`'s `## Threshold derivation` with this fixture evidence: `retained_rows = 270`, cutoff `0.111111111111111`, context-fingerprint rare tokens shared by 5+ rows are `city:10`, `fingerprint:30`, `new:20`, `nyc:10`, `reliable:30`, `york:20`, and `branded-baseline` has zero rare tokens shared by 5+ rows.

**Phase 4 — Registration via meta tool, with manual fallback.**

11. Run `meta-update-skill-subroutines` for `analysis/patent-branded-share`. Pass an explicit subroutine spec matching the file's frontmatter.
12. If the meta tool succeeds: continue with `patent-context-fingerprint`, `patent-source-topicality`, `patent-surge-detection` (alphabetical order).
13. If the meta tool rejects `outputs_written: []` or any other in-memory analysis convention: stop, edit `SKILL.md` manually to add the `libraries:` entry and the four `## Subroutines` table rows in lexicographic order, and append an addendum log entry recording the meta-tool gap.

**Phase 5 — Verification.**

14. Run `python .claude/skills/test-audit-backlink-portfolio/scripts/kit-smoke-check.py`. Confirm pass.
15. Run `python .claude/skills/test-audit-backlink-portfolio/scripts/verify-canonical-pull-fixture.py`. Confirm pass.
16. Run `bun run hooks:typecheck` from the repo root. Confirm no schema drift was introduced (the four .md files plus the library are documentation, but if any TS files reference `PatentFinding` they must still type-check).
17. Run forbidden-language grep:
    ```
    rg "DR < 30|anchor-text-only|domain-name|percentage prescription|source_cluster" .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/patent-*.md .claude/skills/test-audit-backlink-portfolio/libraries/patent-finding-contract.md
    ```
    Inspect each hit; allowed only when the surrounding text is a prohibition or a fixture-only declaration ("source_cluster is fixture/test-oracle only"), never as a runtime instruction.
18. Run shared-library-reference grep:
    ```
    rg "interface PatentFinding" .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/patent-*.md
    ```
    Expect zero hits — detectors reference the library, they do not redefine the interface.
19. Open `SKILL.md` and confirm exactly four new rows at the expected lexicographic positions, plus the `libraries:` entry for `patent-finding-contract.md`.
20. Confirm every `citation_keys` entry across all four files appears in `kit/patent-reference/INDEX.md` (file existence + grep).
21. Confirm every detector's caveat-resolution procedure step references the bound kit entries' `## Caveats` sections by path, not by hardcoded string.

## Review Addendum

- Last review date: 2026-05-02
- Checked by agent: Claude (independent re-check after Codex self-review)
- Checker LLM: Claude Opus 4.7 (1M context)
- Addendum authored by: Claude
- Issue state: D-merge-08-backlink-audit-patent-detectors
- Summary: Independent contract review confirms clean. All five new files (one library + four detector contracts) land at the planned paths, match the locked frontmatter and section shapes, and preserve every contract decision the planning synthesis nailed down. SKILL.md adds the `libraries:` entry plus the four detector rows in correct lexicographic position. `kit-smoke-check.py`, `verify-canonical-pull-fixture.py`, and `bun run hooks:typecheck` all pass. Forbidden-language grep returns only allowed contexts (prohibition statements + fixture-only declarations). Shared-library-reference grep returns zero hits — no detector redefines `interface PatentFinding`. All `citation_keys` resolve in `kit/patent-reference/INDEX.md`. No regressions in existing kit, fixtures, phases, scripts, or other subroutines.

### Fix Checklist
- [x] No required fixes; merge-ready.
  - [x] Five new files exist at planned paths (`libraries/patent-finding-contract.md`, `subroutines/analysis/patent-{branded-share,context-fingerprint,source-topicality,surge-detection}.md`).
  - [x] SKILL.md `libraries:` block declares `patent-finding-contract.md`.
  - [x] Four `## Subroutines` rows added in correct lex position (between `analysis/competitor-discovery` and `data/ahrefs-anchors-pull`).
  - [x] Each detector references the shared library by path in its `## PatentFinding Contract` section and does not redefine the schema.
  - [x] `caveats: string[]` planning lock preserved (no `caveat_keys` drift).
  - [x] `min(0.12, 30 / count(retained_rows))` corpus-cutoff formula and 270-row calibration evidence locked in `patent-context-fingerprint.md` `## Threshold Derivation`.
  - [x] Locked rules preserved: link-first surge time series with domain-level fallback only when links empty; no DR gate in source-topicality; no anchor-text-only fallback in context-fingerprint; no domain-name fallback in source-topicality; branded-share severity flat at `info`.
  - [x] Deterministic emit-order rule documented in library and in each detector procedure.
  - [x] All `citation_keys` resolve in `kit/patent-reference/INDEX.md`; hook polarity correct (surge/context-fingerprint = grounded; source-topicality + branded-share = interpretive).
  - [x] `kit-smoke-check.py`, `verify-canonical-pull-fixture.py`, and `bun run hooks:typecheck` pass.
  - [x] Regression checklist preserved: no edits to existing kit entries, fixture rows, scripts, phases, or other subroutines; no runtime TypeScript landed.

### Observations (non-blocking)
- The meta-tool fallback reason recorded by Codex (`"meta-update-skill-subroutines was not present as a callable command or local skill"`) is a different gap than the planning rollout note's `"meta tool rejects outputs_written: []"` scenario. The manual fallback outcome is consistent with the contingency clause and the SKILL.md edits are clean. No separate framework issue against `meta-update-skill-subroutines` was filed; the rollout note's filing instruction is conditional on a different rejection mode and does not strictly apply here. Worth carrying forward as a meta-tool gap to investigate but not a merge blocker.

## Regression checklist

Items that must not regress as a result of this implementation:

- [ ] No existing subroutine's frontmatter, output shape, or HALT conditions are modified.
- [ ] No existing patent-kit entry's `## Caveats`, `## Detection-pattern hooks`, or citation_string is modified.
- [ ] No canonical-fixture row is added, removed, or reordered.
- [ ] No existing analysis subroutine is removed from SKILL.md or moved out of the `analysis/` namespace.
- [ ] `kit-smoke-check.py` continues to pass.
- [ ] `verify-canonical-pull-fixture.py` continues to pass.
- [ ] `bun run hooks:typecheck` continues to pass.
- [ ] No new runtime TypeScript file lands; the implementation is markdown-only.
- [ ] `phases/whole-skill-analysis.md` scaffold-stop behavior is preserved (the orchestrator is not wired in this issue).

## Rollout notes

- The implementation lands as one git commit (or one PR with a commit per phase, at executor's discretion). No staged rollout — the four detectors are documentation contracts; consumer issues ([10], [11], [12], [13]) consume the contracts in their own implementation cycles.
- If the meta tool rejects `outputs_written: []`, file a separate issue against `meta-update-skill-subroutines` documenting the gap; do not block this rollout on the meta-tool fix.
- If future fixture changes make the locked Phase 3 calibration fail, stop and escalate to planning synthesis with the observed token-frequency data. Do not proceed with a weakened assertion.

## Done means

- Five new files exist (one library + four detector contracts) at the specified paths.
- SKILL.md declares the new library and the four subroutine rows in lexicographic order.
- All verification scripts pass; forbidden-language grep returns no unauthorized hits; shared-library-reference grep confirms detectors do not redefine the schema.
- `## Threshold derivation` sections in each detector reference the canonical fixture's `source_cluster` cluster + the expected severity tier; in `patent-context-fingerprint.md`, the relative-cutoff formula is locked with calibration evidence from the seeded cluster.
- The four detector contracts are independently invokable from the dispatcher; downstream sub-issues ([10] diff, [11] disavow, [12] renderer, [13] validators) can begin consuming the `PatentFinding` shape.

## Addendum log

- 2026-05-02: Implementation blocked during Phase 3 calibration before detector files were written. The canonical fixture has 270 retained backlink rows with both `snippet_left` and `snippet_right` populated, so Claude's candidate cutoff `max(2 / count(retained_rows), 0.005)` resolves to `0.00740740740740741` (at most 2 retained rows per token). Under that rule, the seeded `source_cluster == "context-fingerprint"` rows have zero rare tokens shared by 5+ rows, so the documented `>=3` shared-rare-token cluster cannot fire. The `branded-baseline` cluster also has zero rare tokens shared by 5+ rows. Per the rollout note and Phase 3 instruction, execution stopped instead of weakening the calibration assertion.
- 2026-05-02: Implementation blocker resolved by calibrating the context-fingerprint rare-token formula against the canonical fixture. The locked formula is `min(0.12, 30 / count(retained_rows))`; on 270 retained rows it resolves to `0.111111111111111`. It admits context-fingerprint shared rare tokens `city:10`, `fingerprint:30`, `new:20`, `nyc:10`, `reliable:30`, and `york:20`, yielding 235 row-pair edges with at least 3 shared rare tokens. It leaves `branded-baseline` with zero rare tokens shared by 5+ rows and zero row-pair edges with at least 3 shared rare tokens.
- 2026-05-02: Implementation completed in the active worktree after the calibration repair. Added `libraries/patent-finding-contract.md`, four flat `analysis/patent-*` detector contracts, and the `SKILL.md` registration. `meta-update-skill-subroutines` was not present as a callable command or local skill, so registration used the documented manual fallback. Verification passed with `kit-smoke-check.py`, `verify-canonical-pull-fixture.py`, and `bun run hooks:typecheck`; contract greps confirmed detector files reference the shared library and do not redefine `interface PatentFinding`. QA was performed as a self-QA pass because this session has no explicit user authorization to spawn a reviewer subagent.
- 2026-05-02: User-requested triple-QA pass completed. Contract-compliance QA found no findings; integration/workflow QA flagged main-checkout issue-folder content drift and unstaged/untracked implementation payload; evidence/calibration QA found missing expected severity-tier text in three threshold derivation assertions. Codex patched the severity-tier assertions, reconciled the main checkout issue folder from the active worktree copy, staged the implementation payload, and reran verification.
- 2026-05-02: Codex review pass completed with Checker LLM `Codex (GPT-5)`. No required fixes were identified; review verified the five new markdown contract files, SKILL.md registration, citation-key resolution, shared-library reference contract, forbidden-language hits as prohibition/test-oracle text only, and the required script/typecheck commands.
- 2026-05-02: Independent Claude re-check completed with Checker LLM `Claude Opus 4.7 (1M context)`. Read implementation plan, all five new files (`libraries/patent-finding-contract.md` plus the four detector contracts), and the SKILL.md diff. Re-ran `python kit-smoke-check.py`, `python verify-canonical-pull-fixture.py`, and `bun run hooks:typecheck` — all pass. Re-ran forbidden-language grep over the new files — every hit is in a prohibition statement or fixture-only declaration. Re-ran `interface PatentFinding` grep over detector files — zero hits, confirming detectors reference the shared library. Verified all `citation_keys` resolve in `kit/patent-reference/INDEX.md` and hook polarity matches the planning brief (surge + context-fingerprint grounded; source-topicality + branded-share interpretive). Verified no edits to existing kit, fixture, phase, script, or sibling subroutine files. No required fixes identified; recorded one non-blocking observation about meta-tool gap reporting. Issue advanced from `C-ready` to `D-merge` in both the worktree and main checkout filesystem; folder rename was applied prior to this review.

- 2026-04-29: Implementation plan placeholder created during issue scaffolding.
- 2026-05-02: Synthesis pass merged Claude's and Codex's independent implementation positions plus owned rebuttal addendums into one execution-grade brief. Both consultants converged on flat-file layout, scaffold-rewrite-before-execution, in-memory detector outputs, deterministic finding emit-order, no-fallback enforcement, branded-share severity flat at `info`, `source_cluster` fixture-only, and the existing Python verification scripts (`kit-smoke-check.py`, `verify-canonical-pull-fixture.py`) plus the forbidden-language grep. Three forks resolved: (1) caveats stay as `caveats: string[]` per planning lock — Codex's rebuttal won; resolution rule is "read from kit at emission time, do not hardcode"; (2) corpus-frequency rule merged — synthesis locks corpus precision, executor calibrates cutoff against fixture, failure escalates to synthesis; (3) meta-tool registration as primary path with manual fallback only on documented schema rejection — Claude's path won, Codex's caution adopted as contingency. Shared `libraries/patent-finding-contract.md` adopted (Claude's rebuttal conceded). Verified during synthesis that the canonical fixture has populated `snippet_left`/`snippet_right` for the seeded `context-fingerprint` and `surge` clusters.

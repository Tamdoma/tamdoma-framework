# Position

The planning synthesis settled the shape questions. The implementation phase's only real risks are mechanical — frontmatter mismatch, registration drift, fixture skew, and under-specified diagnostic content. None of these are visible in the rendered output until something breaks at runtime, so the implementation has to over-specify them.

I take five positions:

1. **Read before write.** The frontmatter convention is the single most fragile contact point. Read at least three sibling subroutines (`subroutines/analysis/diff-vs-prior-run.md`, `subroutines/analysis/disavow-tail-build.md`, `subroutines/prep/justification-gate.md`) and one or two `libraries/` siblings (`run-diff-contract.md`, `patent-finding-contract.md`) before writing a single new file. The body shape, frontmatter keys, dependency declaration syntax, and section ordering must match. Deviation produces a renderer that exists on disk but never gets dispatched — silent failure.

2. **Contracts → fixtures → renderers, in that order.** The shared `libraries/citation-resolver-contract.md` and `libraries/caveat-banner-contract.md` are the smallest commitments and the highest-leverage anchors. Write them first. Then build the 8-case fixture matrix from the contracts (the fixtures are what _exercise_ the contracts, including the five hard-fail cases). Then write the renderer subroutines against fixtures-and-contracts. This is not TDD ceremony — it's the natural order because the contracts encode the invariants and the fixtures encode the failure cases the renderers must respect.

3. **The `disavow-justification-stance` row is a real new artifact, not a stub.** The caveat banner cites this row; the citation_string must be a durable, source-bound claim. Source: Google Search Central documentation on the disavow tool (the stable, citation-able reference for Google's stance). If `kit/disavow-rules/sources-considered.md` already documents this source, reuse the existing entry; otherwise, add a row that points at the Search Central URL with retrieval date. The banner must not cite a tweet, blog post, or unmaintained reference — those rot and the renderer will hard-fail when they 404.

4. **Hard-fail diagnostics must be over-specified.** A failure that says only `citation key not found` is a debugging dead end. Each of the five cases must produce a structured error with: failing `citation_key`, kits searched in declaration order, source row id (`finding_id` or equivalent), target report name (`report-team.md` / `report-client.md`), and the case label (`MISSING_KEY` / `DUPLICATE_KEY` / `INDEX_ROW_MISSING_FILE` / `CITATION_STRING_MISMATCH` / `MISSING_CAVEAT_FIELD`). Verification fixtures assert the error shape, not just that an error was thrown.

5. **Use `meta-update-skill-subroutines`; never hand-edit `SKILL.md`.** The registration table has implicit ordering and partition-grouping that hand-edits will silently break. The skill is the only safe registration path. The implementation phase invokes it as a tool call, not as a one-off edit.

The trap on this implementation is the temptation to write the renderer subroutines first and "figure out the contracts as we go." That inverts the dependency and produces two renderer files that drift in citation behavior even though both claim to implement the same contract. The contracts go first because they are the source of truth.

A second trap: building only the happy-path fixtures (`01-baseline-clean`, `02-populated-second-run`, `03-justification-override`) and skipping the five hard-fail fixtures. The hard-fail cases are the core safety property of the renderer — the whole point of the planning synthesis was to move from "validator catches it later" to "renderer halts at the source." Without fixtures, that property is unverified.

A third trap: silently treating `kit/disavow-rules/INDEX.md` as append-only without checking [11] disavow-tail-build's consumer. If [11] iterates every row assuming it's a rule, the new `disavow-justification-stance` row breaks [11]. Read [11]'s consumer first; if needed, partition the index with `## Rules` and `## Stances` headers and update the kit-naming convention to reflect that.

# Recommended Direction

**Execution order (concrete):**

```
Phase 1 — Read live skill (mandatory, no skip)
  1.1 Read subroutines/analysis/diff-vs-prior-run.md
  1.2 Read subroutines/analysis/disavow-tail-build.md   ← consumer of kit/disavow-rules/
  1.3 Read subroutines/prep/justification-gate.md       ← producer of disavow_justification.status
  1.4 Read libraries/run-diff-contract.md               ← renderer will consume this
  1.5 Read libraries/patent-finding-contract.md         ← shape sibling for resolver contract
  1.6 Read kit/disavow-rules/INDEX.md + adopted/rejected/sources-considered
  1.7 Read SKILL.md registration table
  1.8 Read at least one per-kit INDEX.md (e.g. kit/patent-reference/INDEX.md)
       to confirm citation_string + caveat field shape

Phase 2 — Shared library contracts (write first)
  2.1 Create libraries/citation-resolver-contract.md
        Sections: Purpose, KITS list (six entries),
        Resolve function (semantics + return shape),
        Hard-fail cases (5 with named labels),
        Sources section (dedup + kit grouping rule),
        Kit-naming convention table (6 prefixes),
        Verification cases.
  2.2 Create libraries/caveat-banner-contract.md
        Sections: Purpose, Trigger condition,
        Banner template (Markdown block),
        Citation binding (cites disavow-justification-stance),
        Placement (team: above [15]/[16]; client: above Recommended Actions),
        Verification cases.
  2.3 Inspect [11] disavow-tail-build's consumer of kit/disavow-rules/INDEX.md.
        If it iterates every row as a rule, partition the index:
          ## Rules    (existing rows)
          ## Stances  (new row)
        Otherwise, append directly with `disavow-` prefix preserved
        (or use distinct prefix `stance-` per kit-naming convention).
  2.4 Add disavow-justification-stance row to kit/disavow-rules/INDEX.md.
  2.5 Create kit/disavow-rules/justification-stance.md (or similar) with
        ## Citation string  (Google Search Central, disavow tool guidance)
        ## Caveats          (override conditions: manual-action / known-PBN /
                             coordinated-negative-SEO surge)
        Frontmatter consistent with kit/disavow-rules/rules-adopted.md.

Phase 3 — Fixture matrix (build from contracts, before renderers)
  3.1 Under kit/fixtures/render-team-report/:
        01-baseline-clean/         input + expected output
        02-populated-second-run/   input + expected output
        03-justification-override/ input + expected output (banner present)
        04-citation-miss/          input + expected error (MISSING_KEY)
        05-duplicate-key/          input + expected error (DUPLICATE_KEY)
        06-missing-file/           input + expected error (INDEX_ROW_MISSING_FILE)
        07-string-mismatch/        input + expected error (CITATION_STRING_MISMATCH)
        08-missing-caveat/         input + expected error (MISSING_CAVEAT_FIELD)
  3.2 Mirror under kit/fixtures/render-client-report/.
  3.3 Each fixture's input JSON uses the field names and types from the actual
        upstream subroutine output contracts (cross-check with [05]-[11], [15], [16]).

Phase 4 — Renderer subroutines (write against contracts + fixtures)
  4.1 Create subroutines/report/render-team-report.md
        Frontmatter mirrors a sibling. Body documents:
          ## Purpose
          ## Inputs (16 named structured inputs)
          ## Outputs (report-team.md path + Sources section behavior)
          ## Procedure
            - resolve-citation pseudocode (calls libraries/citation-resolver-contract.md)
            - render-caveat-banner pseudocode (calls libraries/caveat-banner-contract.md)
            - render-diff pseudocode (calls libraries/run-diff-contract.md)
            - 16 sections in order, each with table shape and citation source
            - markdown table safety: pipe escaping, backtick wrapping, newline replacement
            - empty-toxicity adaptation (per_domain_count == 0)
          ## Verification
            - References fixtures 01-08 and expected results.
  4.2 Create subroutines/report/render-client-report.md
        Body documents:
          - 16-section Buffalo-shape sequence (encoded directly)
          - Always-5 Finding headings; empty slots emit
            "No additional citation-bound pattern surfaced for this slot."
          - Five-findings selection rule (severity desc, alphabetical tie-break)
          - Forbidden-prescription pattern list
          - Citation/banner/diff calls
          - Markdown table safety
          - Empty-toxicity adaptation in Recommended Actions
          - Verification references mirrored fixtures.

Phase 5 — Registration
  5.1 Invoke meta-update-skill-subroutines to add:
        partition: report
        names: render-team-report, render-client-report
  5.2 Verify SKILL.md table now contains both rows; existing rows unchanged.
  5.3 Verify dispatcher resolves both names against the new entries.

Phase 6 — Verification (run every fixture)
  6.1 Cases 01-03 produce expected markdown.
  6.2 Cases 04-08 produce hard-fail with structured error matching expected shape.
  6.3 Forbidden-prescription scan on every produced client report: zero hits.
  6.4 [15]/[16] vocabulary spot-check on every team report:
        grep "clean|low|medium|high|critical|ungraded" → present (Ahrefs vocab)
        grep "Tier 0|Tier 1|Tier 2|Tier 3"             → present (4-tier vocab)
  6.5 Client section sequence diff against canonical sequence in planning/plan.md:
        line-by-line match.
  6.6 Markdown table safety:
        anchor text containing |, `, and embedded \n renders correctly.
  6.7 Empty-toxicity case:
        per_domain_count == 0 → both reports emit
        "No disavow candidates identified this run."
  6.8 If .spec/workspaces/seo/deliverables/buffaloexterminators...md exists,
        log section-sequence diff for review (non-blocking).
  6.9 bun run hooks:typecheck   ← must pass
  6.10 bun run hooks:verify     ← must pass

Phase 7 — Reviewer pass (per implement-issue contract)
  7.1 One QA reviewer-agent pass.
  7.2 Reviewer asserts: contract paths match, six-kit resolver enumerated,
        five hard-fail cases enumerated, banner citation-bound,
        empty-toxicity adaptation present, fixtures exercise every case,
        registration done, regressions absent.
```

**Hard-fail error shape (concrete):**

```
RenderError {
  case:        "MISSING_KEY" | "DUPLICATE_KEY" | "INDEX_ROW_MISSING_FILE"
             | "CITATION_STRING_MISMATCH" | "MISSING_CAVEAT_FIELD"
  citation_key: string
  kits_searched: string[]   // declaration order
  source:       { kind: "finding"|"recommendation"|"banner"|"reference",
                  id: string,
                  source_subroutine: string }
  target_report: "report-team.md" | "report-client.md"
  detail:       string      // case-specific (e.g., file path that doesn't exist)
}
```

The renderer halts before any final write. Partial output (the buffer it was building) is discarded. No `report-team.md` or `report-client.md` is left on disk in a broken state.

**Frontmatter alignment rule:**

Whatever frontmatter shape sibling subroutines use, the new renderer subroutines use the same shape, in the same field order. If `subroutines/analysis/diff-vs-prior-run.md` declares `partition: analysis`, then the new files declare `partition: report`. If it declares `inputs` and `outputs` as YAML lists, mirror that. The implementation phase does not invent a new frontmatter shape.

**Kit-naming convention (six kits, expressed precisely):**

```
| Kit                      | Citation key prefix | Example                       |
|--------------------------|---------------------|-------------------------------|
| patent-reference         | us-                 | us-8577893                    |
| data-studies             | study-              | study-ahrefs-anchors-2020     |
| ahrefs-signal-reference  | ahrefs-             | ahrefs-ss-spec                |
| toxicity-rules           | tier-               | tier-3-direct-spam            |
| spam-signals             | spam-               | spam-cloaking-cluster         |
| disavow-rules            | disavow-           | disavow-pbn-cluster           |
```

The `disavow-justification-stance` row may use a `stance-` prefix instead of `disavow-` if the index is partitioned (`## Rules` vs `## Stances`); this is decided in Phase 2.3 based on what [11]'s consumer accepts.

# Risks

- **Frontmatter mismatch silent failure.** New renderers exist on disk but the dispatcher never dispatches them. Mitigation: Phase 1 read-before-write; Phase 5 dispatcher-resolve check before declaring registration done.

- **`meta-update-skill-subroutines` invocation skipped.** Implementation hand-edits `SKILL.md` and breaks implicit ordering or partition grouping. Mitigation: Phase 5 explicitly requires the skill invocation; review the diff before commit; verify all existing rows preserved.

- **`disavow-justification-stance` source rots.** Citing a blog post or tweet means the citation_string can become stale or 404. Mitigation: source from Google Search Central documentation; record retrieval date in the provenance file.

- **[11]'s consumer of `kit/disavow-rules/INDEX.md` breaks.** Adding a non-rule row may break [11]'s iteration. Mitigation: Phase 2.3 reads [11]'s consumer; partitions the index if needed.

- **Hard-fail diagnostic too thin.** A failing render with only `citation key not found` is a debugging dead end. Mitigation: structured `RenderError` with all six fields specified; fixtures 04-08 assert the diagnostic shape, not just that an error was thrown.

- **Fixture-input drift from real upstream output.** Hand-built fixtures may use field names or types that diverge from what [05]-[11], [15], [16] actually produce. Mitigation: Phase 3.3 cross-checks fixture inputs against upstream subroutine output contracts.

- **Always-5 Finding ordering inconsistency.** If the slot rule isn't deterministic, slot 4 might shuffle between runs and [10]'s diff readability breaks. Mitigation: rule is deterministic — severity descending, alphabetical tie-break by `detector_id`; documented in `render-client-report.md` and verified by a fixture that has ties.

- **[15]/[16] vocabulary collapse pressure.** A future maintainer renames "Per-link toxicity audit (Ahrefs vendor signals)" to a generic "Toxicity" header. Mitigation: section titles pinned in the renderer doc; verification 6.4 grep asserts both vocabulary sets present in rendered fixture team reports.

- **Empty-toxicity edge case missed.** Recommended Actions (client) and Disavow Candidates (team) both adapt; easy to miss one. Mitigation: explicit fixture; verification 6.7 asserts the fixed line on both reports.

- **Markdown safety under-tested.** Pipe / backtick / newline cases all break tables in different ways. Mitigation: one fixture row exercises all three.

- **Buffalo file later restored with conflicting shape.** Mitigation: verification 6.8 logs the diff non-blocking; the canonical sequence in `planning/plan.md` remains authoritative.

# Simpler Alternative

**Inline the citation resolver contract in both renderer files instead of `libraries/citation-resolver-contract.md`.** Rejected because the contract spans six kits, five hard-fail cases, kit-naming convention, and Sources dedup logic — non-trivial enough that byte-aligned duplication will drift on the first edit. The `libraries/run-diff-contract.md` precedent is decisive: shared analytical contracts live in `libraries/`, period.

**Implement the resolver as a TypeScript runtime helper (`scripts/citation-resolver.ts`) instead of a markdown contract.** Rejected because the existing pattern for analytical contracts in this skill is markdown (see `libraries/run-diff-contract.md`, `libraries/patent-finding-contract.md`, etc.). Subroutines are markdown documents the dispatcher reads at run time; introducing a parallel TS-based contract layer is more complexity, not less.

**Build only happy-path fixtures (cases 01-03) and skip the hard-fail fixtures (04-08).** Rejected because the hard-fail behavior is the core safety property of this renderer — the whole point of the planning synthesis was "fail at the source of the violation, not later." Without fixtures, that property is asserted but unverified.

**Skip the `disavow-justification-stance` row and use a hard-coded banner string.** Rejected because the banner is the only free-text claim in the entire renderer if it isn't citation-bound. Every other claim resolves through a kit; the banner must too. The added scope (one row + one provenance file) is tiny relative to keeping the contract uniform.

# Checklist

**Phase 1 — Read live skill**
- [ ] Read `subroutines/analysis/diff-vs-prior-run.md`.
- [ ] Read `subroutines/analysis/disavow-tail-build.md`.
- [ ] Read `subroutines/prep/justification-gate.md`.
- [ ] Read `libraries/run-diff-contract.md`.
- [ ] Read `libraries/patent-finding-contract.md`.
- [ ] Read `kit/disavow-rules/INDEX.md`, `rules-adopted.md`, `rules-rejected.md`, `sources-considered.md`.
- [ ] Read `SKILL.md` registration table.
- [ ] Read at least one per-kit `INDEX.md` to confirm `citation_string` + caveat shape.
- [ ] Identify [11]'s consumer of `kit/disavow-rules/INDEX.md` and whether it iterates every row as a rule.

**Phase 2 — Shared library contracts**
- [ ] Create `libraries/citation-resolver-contract.md` with all sections.
- [ ] Create `libraries/caveat-banner-contract.md` with all sections.
- [ ] If [11]'s consumer requires it, partition `kit/disavow-rules/INDEX.md` into `## Rules` and `## Stances` and update kit-naming convention.
- [ ] Add `disavow-justification-stance` (or `stance-...`) row to `kit/disavow-rules/INDEX.md`.
- [ ] Create the referenced provenance file (e.g., `kit/disavow-rules/justification-stance.md`) with `## Citation string` and `## Caveats`; source from Google Search Central; record retrieval date.

**Phase 3 — Fixture matrix**
- [ ] Build 8 fixtures under `kit/fixtures/render-team-report/`.
- [ ] Build 8 mirrored fixtures under `kit/fixtures/render-client-report/`.
- [ ] Each fixture input cross-checked against upstream subroutine output contracts ([05]-[11], [15], [16]).

**Phase 4 — Renderer subroutines**
- [ ] Create `subroutines/report/render-team-report.md`; frontmatter matches sibling shape; 16-section contract; calls into resolver / banner / diff contracts; markdown table safety; empty-toxicity adaptation.
- [ ] Create `subroutines/report/render-client-report.md`; Buffalo-shape 16-section sequence encoded directly; always-5 Finding headings + fixed non-finding line; selection rule; forbidden-prescription patterns; calls into resolver / banner / diff contracts; markdown table safety; empty-toxicity adaptation.

**Phase 5 — Registration**
- [ ] Invoke `meta-update-skill-subroutines` to add both rows to `SKILL.md`.
- [ ] Verify all existing rows preserved.
- [ ] Verify dispatcher resolves both new subroutine names.

**Phase 6 — Verification**
- [ ] Cases 01-03: well-formed markdown produced.
- [ ] Cases 04-08: structured `RenderError` with all six fields; no markdown file written.
- [ ] Forbidden-prescription scan on every produced client report: zero hits.
- [ ] [15]/[16] vocabulary spot-check on every team report.
- [ ] Client section sequence diff against canonical sequence: match.
- [ ] Markdown table safety case (`|`, backtick, embedded `\n`): renders correctly.
- [ ] Empty-toxicity case: both reports emit fixed no-candidates line.
- [ ] Buffalo file diff (if file present): logged, non-blocking.
- [ ] `bun run hooks:typecheck`: passes.
- [ ] `bun run hooks:verify`: passes.

**Phase 7 — Reviewer pass**
- [ ] One QA reviewer-agent pass logged.
- [ ] Reviewer assertions all pass: contract paths, six-kit resolver, five hard-fail cases, citation-bound banner, empty-toxicity adaptation, fixtures exhaustive, registration done, no regressions.

**Sign-off prerequisites**
- [ ] Both consultants agree the execution order (contracts → fixtures → renderers).
- [ ] Both consultants agree the structured `RenderError` shape.
- [ ] Both consultants agree the `disavow-justification-stance` source choice.
- [ ] Both consultants agree the [11] consumer compatibility approach (append vs partition).
- [ ] User approves before implement-issue runs.

## Rebuttal Addendum

Codex's independent implementation position is sharper than mine on five concrete repo-grounded points and softer on five others. I concede the five. I hold on the five. I respond only to Codex's independent position; Codex's owned rebuttal addendum is not in scope here.

### Where Codex is right and I am updating my position

1. **Three of the six resolver kits do not exist in this worktree yet.** I framed the implementation as if the resolver could verify "all six live kits" today. Verified against the live tree: `kit/` contains `INDEX.md`, `quickref.md`, `data-studies/`, `disavow-rules/`, `humanizer-contract/`, `patent-reference/`, and `fixtures/`. `ahrefs-signal-reference/`, `toxicity-rules/`, and `spam-signals/` are absent — those kits land with sibling issues [15] and [16], which are still in `P-draft-*`. My plan would have implicitly required either (a) waiting for [15]/[16] before [12] can ship, or (b) silently creating those kits under [12], which is sibling-scope creep. Concede. The synthesis must add an explicit Phase 0 prerequisite gate:
   - If `kit/ahrefs-signal-reference/INDEX.md`, `kit/toxicity-rules/INDEX.md`, and `kit/spam-signals/INDEX.md` exist, perform live six-kit verification.
   - If they do not exist, build mock kit indexes inside [12]'s fixture corpus only (`kit/fixtures/render-team-report/<case>/mock-kits/`, `kit/fixtures/render-client-report/<case>/mock-kits/`) and explicitly defer live six-kit verification to post-[15]/[16] integration smoke.
   - Under no circumstances does [12] create the live `kit/ahrefs-signal-reference/`, `kit/toxicity-rules/`, or `kit/spam-signals/` directories. That is [15]/[16] ownership.

2. **`kit/disavow-rules/INDEX.md` is not a resolver-table-shaped index, and "add a row" was naive.** Verified: `disavow-rules/INDEX.md` is a research-trail document with `| file | purpose |` columns and a "Runtime contract" section pointing at `rules-adopted.yaml` as the machine source. `patent-reference/INDEX.md` is the resolver-table shape with `| citation_key | patent_number | title | citation_string | file | binds_to_subroutines |`. My Phase 2.3's "append vs partition" framing accidentally described the right hedge but for the wrong reason — it's not just about [11]'s consumer iteration semantics, it's that the disavow index doesn't yet have a citation-resolver column structure to append to. Concede the framing. The synthesis should:
   - Preserve `rules-adopted.yaml` as the machine contract for `analysis/disavow-tail-build`. Untouchable.
   - Preserve the existing `| file | purpose |` table and "Runtime contract" section. Untouchable.
   - Add a NEW section `## Citation resolver entries` to `disavow-rules/INDEX.md` with explicit columns `| citation_key | citation_string | file | required_caveat_field |`. This section is the resolver's read-target for any disavow-namespace key.
   - Add `disavow-justification-stance` as the first row of that new section.
   - Create `kit/disavow-rules/disavow-justification-stance.md` with a `## Citation string` section, frontmatter mirroring `rules-adopted.md`, and a required caveat/provenance block sourced from Google Search Central documentation on the disavow tool.
   This shape is additive, preserves both existing consumers ([11]'s YAML reader and the index's research trail), and gives the resolver a stable home for stance/non-rule rows.

3. **Frontmatter must mirror `outputs_written` plus `outputs`, not just `outputs`.** Verified: `subroutines/analysis/diff-vs-prior-run.md` declares both fields. `outputs_written` lists `path` + `type` for files written to disk; `outputs` lists `key` + `type` + `description` for in-memory return values. My plan said "match the sibling frontmatter shape" but did not pin this distinction. Concede. The synthesis should specify renderer frontmatter explicitly:
   ```yaml
   name: "report/render-team-report"
   parent_skill: test-audit-backlink-portfolio
   version: "1.0.0"
   subroutine_kind: "report"
   description: |
     ...
   inputs:
     required:
       - key: "manifest_path"
         type: "path"
         ...
       - key: "run_artifacts"
         type: "RunArtifacts"
         ...
   outputs_written:
     - path: "seo/<site-slug>/backlink-pulls/<run_id>/report-team.md"
       type: "MarkdownReport"
   outputs:
     - key: "report_team_path"
       type: "path"
       description: "Resolved path to the written team report."
   ```
   The same shape mirrors for `render-client-report.md` with `report-client.md`. The implementation phase reads `diff-vs-prior-run.md`, `disavow-tail-build.md`, and `justification-gate.md` frontmatter fields one-by-one before writing.

4. **Verification must split into four explicitly named layers.** My Phase 6 conflated structural assertion (file exists, frontmatter parses) with runtime assertion (renderer hard-fails on missing key). Codex is right that "run both renderers" is not a normal automated command in a markdown-subroutine skill — the dispatcher executes a renderer only through an explicit `handoff.subroutines` target. Concede the layering. The synthesis should split Phase 6 into:
   - **6a Static contract verification.** Files exist at the live skill paths. Frontmatter parses against the sibling shape. `SKILL.md` registration table contains both `report/render-team-report` and `report/render-client-report` rows after `meta-update-skill-subroutines` runs. All existing rows preserved.
   - **6b Fixture-shape verification.** Each fixture under `kit/fixtures/render-*-report/<case>/` contains the required input JSON and either expected `report-*.md` (cases 01-03) or expected RenderError with all six fields (cases 04-08). Fixture inputs match the field names and types declared in upstream subroutine output contracts ([05]-[11], [15], [16]).
   - **6c Resolver verification.** Citation resolver contract enumerates six kits, five hard-fail cases, kit-naming convention, and Sources dedup/grouping. If live kits exist, run live resolution; otherwise run mock-kit resolution against fixture-local mock indexes. Live-kit pass is explicitly marked deferred-pending-[15]/[16] when those kits do not exist.
   - **6d Dispatcher smoke.** Only when an `analysis`-scope handoff with `handoff.subroutines: ["report/render-team-report"]` (or the client equivalent) can be constructed end-to-end. If the dispatcher cannot reach renderer subroutines through any existing scope, escalate as a blocker (synthesis should pre-resolve this — see point 5).
   - **6e Hook gates.** `bun run hooks:typecheck` and `bun run hooks:verify` always run. They may catch frontmatter parse errors, registration breakage, or downstream regression. If they pass with no assertions touching the new files, record that as observed coverage rather than as skipped verification — this is the runtime safety net regardless of how many of 6a-6d ran in mock mode.

5. **No new `report` scope. Renderers reach the dispatcher as explicit subroutine targets under an existing scope.** Verified: `SKILL.md`'s `inputs.required[scope].values` is `[setup, pull, analysis, review]`. There is no `report` value, and adding one is sibling-scope creep into [14] promotion territory. My plan's "register both renderers in `SKILL.md`" was correct but under-specified — the renderers register as ordinary `subroutines/<partition>/<name>.md` targets reachable via `handoff.subroutines: ["report/render-team-report"]`. The dispatcher's existing explicit-target branch (lines 158-159 of `SKILL.md`: "If `handoff.subroutines` is non-empty, read each `subroutines/<partition>/<name>.md` target in the supplied order, execute only those targets inline") already accommodates them. Concede the under-specification. The synthesis should explicitly state:
   - No `scope: report` is added to the SKILL.md inputs enum.
   - Both renderers are registered with partition `report` and reachable via explicit `handoff.subroutines` under `scope: analysis` (the closest semantic fit) until [14] decides whether to introduce a `report` scope. [12] does not pre-empt that decision.

### Where my position holds

1. **Mock kits live inside the fixture corpus only — never in the live `kit/` tree.** Codex's "Simpler Alternative" floats "fixture-local mock indexes for all six citation namespaces" inside [12]'s scope but is ambiguous about whether those mock indexes go under `kit/<namespace>/` (live) or `kit/fixtures/render-*/<case>/mock-kits/` (fixture). The synthesis must be explicit: mock kits go under `kit/fixtures/render-team-report/<case>/mock-kits/` and `kit/fixtures/render-client-report/<case>/mock-kits/`. They never sit at `kit/ahrefs-signal-reference/`, `kit/toxicity-rules/`, or `kit/spam-signals/`. Hold this strictly — it preserves [15]/[16] ownership of those live kit paths.

2. **The structured `RenderError` shape with six named fields stays.** Codex's checklist asks for "precise expected error text for hard-fail cases" but does not specify the shape. My position pins it concretely: `case` (one of `MISSING_KEY` / `DUPLICATE_KEY` / `INDEX_ROW_MISSING_FILE` / `CITATION_STRING_MISMATCH` / `MISSING_CAVEAT_FIELD`), `citation_key`, `kits_searched` (declaration order), `source` (kind/id/source_subroutine), `target_report`, `detail`. Without this shape, fixtures 04-08's "expected error" is undefined, and the diagnostic regression risk (R5 in my Risks list) returns. The synthesis should keep this shape verbatim.

3. **Mandatory `meta-update-skill-subroutines` invocation.** Codex's checklist says "Register both renderers in `.claude/skills/test-audit-backlink-portfolio/SKILL.md`" but does not pin the registration mechanism. My position pins it: invoke the existing `meta-update-skill-subroutines` skill, never hand-edit `SKILL.md`. The registration table at lines 80-100 has implicit ordering and partition grouping (alphabetical within partition; `analysis/...` then `data/...` then `phases/...` then `prep/...`); a hand-edit can silently break dispatch ordering or duplicate-row detection. Hold this — it is the single most error-prone manual step in the implementation.

4. **`hooks:typecheck` and `hooks:verify` are non-negotiable runs, not "if meaningful".** Codex's last checklist item ("Run `bun run hooks:typecheck` and `bun run hooks:verify` only if they are meaningful for this markdown-only change; otherwise record why they do not exercise the new contracts") is too soft. The hook suite is the project-wide regression net per `CLAUDE.md`. Even when the new files are markdown-only, the hooks run on every change to catch unrelated breakage caused by the registration table edit, the disavow-rules INDEX modification, or the new fixture corpus. Hold this — synthesis records both as mandatory runs in 6e, with documented coverage when their assertions don't touch the new contracts.

5. **`disavow-justification-stance` source is Google Search Central, not a vague "stable reference".** Codex's checklist says "stable citation string and required caveat/provenance content" without naming the source. My position pins Google Search Central's documentation on the disavow tool as the source, with a recorded retrieval date in the provenance file. The reasoning was in my original position: blog posts and tweets rot; Search Central is the durable, citation-bindable source for Google's official stance. Hold this — synthesis pins Google Search Central as the source and records the retrieval date in `kit/disavow-rules/disavow-justification-stance.md`'s frontmatter.

### One clarification on Codex's "renderer-contract-only" Simpler Alternative

Codex floats reducing [12] to "pure renderer-contract landing" — two renderer docs, two library contracts, fixture-local mock kits, registration, deferred live verification. I do not object to that scope, but the synthesis should NOT treat live-kit verification as the only deferred item. The right framing is:
- [12] ships: contracts, fixtures (with mock kits), registration, structural verification, mock-kit resolver verification, hook gates.
- [12] defers: live-kit resolver verification (Phase 6c live branch), end-to-end dispatcher smoke through a real handoff (Phase 6d), and the [13]-validator pass against rendered outputs (Phase 6c-equivalent in [13]).
- [15] and [16] add the live kits during their own implementation; that flips [12]'s deferred verification into live verification without re-opening [12].
- [13] adds the validator-against-rendered-output verification during its implementation; that adds a second-layer safety net without re-opening [12].

This framing keeps [12]'s implementation actionable today, avoids sibling-scope creep, and explicitly names the cross-issue handoff conditions.

### Net effect on the synthesis

The synthesis (`I-synth`) should rewrite `implementation/plan.md` to:

- Add a Phase 0 prerequisite gate: detect whether `kit/ahrefs-signal-reference/INDEX.md`, `kit/toxicity-rules/INDEX.md`, `kit/spam-signals/INDEX.md` exist; choose live-kit or mock-kit verification path accordingly.
- Reshape the disavow modification: NOT "add a row to the existing table" but "add a new `## Citation resolver entries` section with explicit columns, leaving the existing `| file | purpose |` table and 'Runtime contract' section untouched."
- Pin renderer frontmatter explicitly: `name`, `parent_skill`, `version`, `subroutine_kind: "report"`, `description`, `inputs.required[]`, `outputs_written[]`, `outputs[]`. Keep my read-three-siblings rule as the verification step that produces this exact frontmatter.
- Keep my structured `RenderError` shape with all six fields as the contract; fixtures 04-08 assert that shape verbatim.
- Keep mandatory `meta-update-skill-subroutines` invocation; explicitly forbid hand-edits to `SKILL.md`.
- Pin `disavow-justification-stance` source as Google Search Central with retrieval date.
- Split Phase 6 verification into 6a static / 6b fixture-shape / 6c resolver (live-kit or mock-kit) / 6d dispatcher smoke / 6e hook gates.
- Document explicitly that [12] does NOT add a `report` scope; renderers register as ordinary `report/...` subroutine targets reachable via `handoff.subroutines` under `scope: analysis` until [14] decides on scope expansion.
- Document explicitly that [12] does NOT create live `kit/ahrefs-signal-reference/`, `kit/toxicity-rules/`, or `kit/spam-signals/` directories. Mock kits go under fixture corpus only.
- Carry forward the contracts-then-fixtures-then-renderers ordering (Phases 2 → 3 → 4 in my Recommended Direction).
- Carry forward the [11]-consumer compatibility check (Phase 1 reads `disavow-tail-build.md` to confirm it consumes `rules-adopted.yaml` and not the markdown index).

## Addendum Log

- 2026-05-04: Rebuttal addendum written against Codex's independent implementation position. Conceded five points (sibling kits absent in this worktree → Phase 0 prerequisite gate plus mock-kits-in-fixture-corpus path; disavow INDEX is not a resolver-table-shape so add a new `## Citation resolver entries` section instead of a row; pin frontmatter to `outputs_written` plus `outputs` per `subroutines/analysis/diff-vs-prior-run.md`; split verification into 6a static / 6b fixture-shape / 6c resolver / 6d dispatcher smoke / 6e hook gates; no new `report` scope, renderers reach the dispatcher as explicit `handoff.subroutines` targets under `scope: analysis`). Held five points (mock kits live only inside `kit/fixtures/render-*/<case>/mock-kits/` not the live `kit/` tree; structured `RenderError` shape with six named fields stays as the contract; mandatory `meta-update-skill-subroutines` invocation, no hand-edits to `SKILL.md`; `hooks:typecheck` and `hooks:verify` are non-negotiable runs not optional; `disavow-justification-stance` source is Google Search Central with recorded retrieval date). Verified four concrete factual claims against the live worktree: `kit/` contains only patent-reference, data-studies, disavow-rules, humanizer-contract, and fixtures (ahrefs/toxicity/spam absent); `disavow-rules/INDEX.md` has `| file | purpose |` columns not citation-resolver columns; `subroutines/analysis/diff-vs-prior-run.md` declares both `outputs_written` and `outputs`; `SKILL.md` scope enum is `[setup, pull, analysis, review]` with no `report` value. Did not read Codex's owned rebuttal addendum.
- 2026-05-04: Initial independent implementation position written from `implementation/plan.md` and inherited `planning/plan.md`. Did not read `implementation/codex.md`. Position emphasizes read-before-write to avoid frontmatter drift, contracts-then-fixtures-then-renderers execution order, structured `RenderError` shape with all six diagnostic fields, citation-bound `disavow-justification-stance` sourced from Google Search Central, mandatory `meta-update-skill-subroutines` registration (no hand-edits to `SKILL.md`), and explicit handling of [11]'s `kit/disavow-rules/INDEX.md` consumer compatibility (append vs partition decision in Phase 2.3).

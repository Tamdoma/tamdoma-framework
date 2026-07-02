# Implementation Plan

Issue root: `issues/open/polish-framework-quality/02-skills/05p-polish-shared-skills/`
Status: implemented and reviewed; C-ready, merge-ready pending operator approval.

## Inherited Intent Snapshot

Requested change: Polish `.claude/skills/{_shared,_principles,_template}` (~24.1k lines) to quality-standards Part I (code) and Part II (prose).
Execution outcome sought: the shared surface reads clean while every consumer-visible behavior — exported APIs, subroutine IDs, anchors, scanner-matched strings, template output — is byte-for-byte preserved and proven so by freeze-map diffs and green gates.
Why this implementation matters now: every skill leaf leans on this material; it is the denominator of the whole framework.
Constraints and exclusions: seed Operator-Locked Decisions bind in full (1, 2, 4, 5, 6, 7, 8, 9, 10, 16, 20); structural change is confined to the closed five-candidate list from `planning/plan.md`; no edits to consuming skills (leaves 06–12).
Complexity posture: prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
Execution trigger: issue reaches I-ready after operator approval of this synthesis.

## Implementation Scope

All code and markdown under `.claude/skills/_shared/**`, `.claude/skills/_principles/**`, and `.claude/skills/_template/**`, excluding `.claude/skills/_fixtures/**`. Implementation edits happen in the managed issue worktree; consult artifacts and lifecycle state stay in the control root.

Live-surface inventory corrections that bind the freeze artifacts (both consultants adopted):

- The subroutine ID map covers all thirteen live partitions of `_shared/subroutines/`: `batch`, `connectors`, `conventions`, `detection`, `discovery`, `invoke`, `loading`, `logging`, `mapping`, `media`, `prep`, `targeted`, `validation` — not the three the planning symptom section names illustratively.
- The export/import map includes the loose prose-library `.md` files at the libraries root (`7r-journey-canon.md`, `7r-methodology.md`, `conversion-copy.md`, `html-artifact-fidelity.md`, `r1-r7-execution-method.md`, `report-build-method.md`, `report-structure.md`, `seo-conversion-manual.md`, `usability-readability.md`), distinguishing loose prose libraries from folder-internal documents because the two have different reference-path shapes.
- The template placeholder inventory sweeps all five `_template/` entries: `SKILL.md`, `kit/`, `libraries/`, `scripts/`, `subroutines/`.

## Non-Goals

- No library API changes, subroutine ID changes, `common-boilerplate.md` anchor changes, scanner-matched string changes, or `_principles` policy changes.
- No edits to consuming skills (leaves 06–12) and no fixes to pre-existing red gates (those block the leaf instead).
- No structural change beyond the five named candidates; a candidate whose gate fails is deferred with evidence, never retried with widened scope.
- No resolution of the `patterns/index.md` test-requirement tension — it stays deferred to the operator at series closeout.

## Deliverables

- The five freeze artifacts recorded in this plan (via Review Addendum updates during execution), each with its reproducible generation command recorded next to its output.
- Recorded baseline exit codes for all ten targeted gates plus `framework:verify` before any edit.
- Polished library code and prose with a parity-note ledger entry per changed file.
- Each executed structural candidate's evidence-gate output; failed candidates in the deferred-findings ledger.
- Deferred-findings ledger: skip-marker rejected dedup, `patterns/index.md` policy fork, template-vs-population drift model as known property, plus any gate-failed candidates.
- Index rows updated only where purposes changed.

## Risks

- Anchor/scanner drift: no scanner verifies `common-boilerplate.md` anchors, so the pre/post anchor grep recorded at that checkpoint is the only regression net; an anchor-affecting edit without it is a review-rejectable defect.
- Baseline pollution: a pre-existing red gate makes later failures ambiguous; handled by the recorded baseline and the Blocked-status rule.
- Freeze-artifact staleness: sibling leaves may merge while this worktree is open; handled by re-generating all five artifacts at closeout against the merge-time tree.
- Candidate cascade: the OAuth-refresh extraction touches three connector files at once; handled by the atomic-candidate rule (lands whole with its gate evidence or not at all).
- Volume fatigue: ~24.1k lines put the highest-risk files (`common-boilerplate.md`, `_template/`) at the end of the prose pass where fatigue peaks; the checkpoint protocol for exactly those two steps is the counterweight.

## Ordered Execution Structure

Checkpoint semantics (merged from both consultants): execution proceeds through auditable checkpoints — each checkpoint's gate output is recorded before the next begins, and each structural candidate is atomic and independently reversible. The default realization is one commit per library, per prose tier, and per candidate; the binding requirement is the checkpoint audit trail and candidate atomicity, not one exact commit choreography.

1. **Step 0 — worktree and baseline.** Open the managed issue worktree. Run all ten targeted gates plus `framework:verify`; record exit codes here. Any pre-existing red → `Status: Blocked`, `Blocked by: <gate>`, `Unblocks when: <gate green on main>`; no in-leaf drive-by fixes.
2. **Step 1 — freeze artifacts.** Generate artifacts 1–5 with reproducible grep/glob commands, recorded verbatim with their outputs, honoring the three inventory corrections in `## Implementation Scope`:
   1. Export/import map for `_shared/libraries/**` (including loose root `.md` files) and `_shared/schemas/**`, with consumers under `.claude/skills`, `.claude/hooks`, `.claude/workflow`.
   2. Subroutine ID map across all thirteen partitions (two-segment kebab-case, dispatch-table references).
   3. Template placeholder/scaffold inventory across all five `_template/` entries.
   4. Scanner-matched string list from `scan-skill-shape.ts` and `scan-section-shape-alignment.ts`, the 13 `section-shape-contract.ts` exports, and the humanizer-contract machine-parsed blocks.
   5. Anchor-ID inventory for `common-boilerplate.md` with per-anchor reference counts.
3. **Step 2 — code polish, one checkpoint per library**, in order: `secret-env`, `image-slot-coverage`, `mockup-paragraph-coverage`, `humanizer-validator`, then the two CommonJS libraries (`markdown-leak-walker`, `meta-slice`) format/comment-only unless a Locked-Decision-10 restructuring case is recorded here first. Each checkpoint requires its consuming runner green and its parity note written. Part I rules apply; the sync/async equivalence trap (`readJson` → `Bun.file().json()`) is restructuring, not polish. The `verify-secret-env-index.ts` self-test split executes as its own atomic candidate checkpoint under `validators:verify-secret-env-index`.
4. **Step 3 — prose polish, one checkpoint per blast-radius tier:**
   1. `_principles/` — meaning frozen, filenames and category bindings untouched; add the `principles-meta.md` cross-reference to the scanner's 500-line ceiling (discoverability only).
   2. `_shared/subroutines/` across all thirteen partitions — Part II pass; IDs, injected tokens, and HALT codes frozen. Candidates executed here: frontmatter normalization + `gsc-api-cookbook.md` type fix (gate: `skills:scan`); OAuth token-refresh extraction from `gsc-api.md`/`ga4-admin-api.md`/`gtm-api.md` (gate: injection mechanism resolves the extracted reference from each connector, halt tokens and step semantics byte-stable; atomic across all three files).
   3. Library docs and INDEX files — humanizer-contract machine-parsed blocks byte-frozen. Candidate executed here: `digital-pr-angles/digital-pr-angle-library.md` per-topic split, `git mv`-derived (gate: no consuming skill references the current path).
   4. `common-boilerplate.md` — its own checkpoint; anchor inventory grep-verified pre/post and recorded; bold-as-heading promotion only if existing anchor slugs are proven heading-derived and unchanged.
   5. `_template/` — last, preservation-first rubric; artifact-3 items stay. Candidate executed here: inline-dispatch-summary trim to a pointer at `common-boilerplate.md#dispatch-contract` (gate: `meta-create-skill` generated output structurally byte-equivalent).
5. **Step 4 — closeout.** Re-generate all five freeze artifacts against the merge-time tree and diff against Step 1 (empty modulo candidate-sanctioned deltas, each mapped to its recorded gate evidence). Run `framework:verify`. Write the deferred-findings ledger. Update index rows only where purposes changed.

Fallback if the leaf proves too large for one pass: split the review payload at the Step 2/Step 3 boundary (code increment first, prose increment second), running `framework:verify` and the closeout diff-audit at the end of each increment. The candidate list does not shrink as a fallback; candidates exit only through their gates.

## Review Addendum

### Step 0 — baseline (worktree `issues/worktrees/polish-shared-skills`, branch `worktree-polish-shared-skills`, base commit `d8306364`)

All ten targeted gates plus `framework:verify` run before any edit; every exit code `0`:
`validators:verify-fixtures=0`, `validators:verify-mockup-coverage-fixtures=0`, `validators:verify-image-slot-coverage-fixtures=0`, `validators:verify-secret-env=0`, `validators:verify-secret-env-index=0`, `validators:rule-consistency=0`, `sections:scan=0`, `skills:scan=0`, `test:migrate-deploy-workers:typecheck=0`, `framework:verify=0`.

### Step 1 — freeze artifacts

Full outputs are stored at `implementation/freeze-artifacts/` (control root); each file's sha256 below is the diff-audit reference. All commands run from the worktree root.

1. **Export/import map** —
   exports: `{ grep -rn "^export" .claude/skills/_shared/libraries .claude/skills/_shared/schemas --include="*.ts" --include="*.js" ; grep -rn "module.exports" .claude/skills/_shared/libraries --include="*.js" ; } | sort` → `a1-exports.txt` (128 lines, `b6ed380a…0fc616bb`)
   consumers: `grep -rhoE "_shared/(libraries|schemas)/[A-Za-z0-9._/-]+" .claude/skills .claude/hooks .claude/workflow | sort | uniq -c | sort -rn` → `a1-consumers.txt` (71 lines, `f6234ca2…22fe0445e` — includes the nine loose root `.md` prose libraries)
2. **Subroutine ID map** — `grep -rn "^name:" .claude/skills/_shared/subroutines --include="*.md" | sort` → `a2-subroutine-ids.txt` (29 IDs across all thirteen partitions, `6a54cda0…41fe25480`)
3. **Template placeholder inventory** — `grep -rhoE "\[[a-z|/_-]+\]|\[[A-Z][A-Z0-9 ._|-]*\]" .claude/skills/_template | sort | uniq -c` → `a3-template-placeholders.txt` (44 distinct bracketed tokens, `1a0159f8…439dd4f6c32`)
4. **Scanner-matched strings** —
   contract exports: `grep -n "^export" .claude/skills/_shared/schemas/section-shape-contract.ts` → `a4-contract-exports.txt` (5 export statements; `SECTION_SHAPE_VOCABULARY` carries the 13 role entries, confirmed via `grep -c "role:"` = 13)
   scanner literals: `grep -noE "'[^']+'" .claude/hooks/scripts/scan-skill-shape.ts` → `a4-scan-skill-shape-literals.txt` (170 lines); same for `scan-section-shape-alignment.ts` → `a4-scan-section-alignment-literals.txt` (138 lines)
   humanizer machine-parsed blocks: `grep "^|" …/humanizer-contract/INDEX.md | sha256sum` = `06d73a32…298fa40`; `awk '/^```yaml$/,/^```$/' …/INDEX.md | sha256sum` = `73a29ce4…8997833` → `a4-humanizer-blocks.txt`
5. **Anchor inventory** — `grep -noE "\{#[a-z-]+\}" .claude/skills/_shared/common-boilerplate.md` → `a5-anchors.txt` (11 anchors); per-anchor reference counts via `grep -ro "#<id>" .claude/skills .claude/hooks .claude/workflow | wc -l` → `a5-anchor-refs.txt`: input-validation 7, no-fill-in-contract 2, subroutine-execution-contract 38, dispatch-contract 42, subroutines-catalog 3, size-check 2, log-requirements 3, validation-checklist 2, halt-protocol 1, acceptance-criteria 2, delta-acceptance 2.

Deviation note: full artifact outputs live as files under `implementation/freeze-artifacts/` with sha256 references here, rather than pasted verbatim into this plan — the outputs total ~590 lines and the file-plus-hash form keeps the closeout diff mechanical (`re-run command | sha256sum` vs recorded hash).

### Step 2/3 — checkpoint commits (worktree branch `worktree-polish-shared-skills`)

- `f9587a15` polish(secret-env): self-test split candidate EXECUTED — gates `validators:verify-secret-env-index=0`, `validators:verify-secret-env=0`, output byte-identical
- `b77f24ba` polish(image-slot-coverage) — gate `validators:verify-image-slot-coverage-fixtures=0` (28/28)
- `e8f95002` polish(mockup-paragraph-coverage) — gate `validators:verify-mockup-coverage-fixtures=0` (20/20)
- `5a3b0f97` polish(humanizer-validator) — gates `validators:verify-fixtures=0` (31/31), `validators:rule-consistency=0`; CLI output byte-diffed identical across all 28 fixture files pre/post
- `4b0d6b70` polish(principles) — gates `skills:scan=0`, `sections:scan=0`; sanctioned scanner cross-reference added to `principles-meta.md`
- `0bedd722` polish(subroutines, 13 partitions) — frontmatter normalization + `gsc-api-cookbook.md` type fix (`reference` → `shared`) EXECUTED, gate `skills:scan=0`; OAuth extraction DEFERRED (see ledger)
- `3b256627` polish(library-docs) — gates `skills:scan=0`, `sections:scan=0`, `validators:rule-consistency=0`; humanizer INDEX machine-block sha256s verified unchanged; digital-pr-angles split DEFERRED (see ledger)
- `common-boilerplate.md`: zero edits (clean file); anchor grep run pre/post, 11/11 anchors identical (outputs recorded in QA evidence); no commit needed
- `b14605b8` polish(template) — preservation-first grammar fix; dispatch-summary trim DEFERRED (see ledger); gate `skills:scan=0`
- `3b7d3d07` docs(reference-index) — rows added for the two secret-env verifier split modules
- CommonJS libraries `markdown-leak-walker`/`meta-slice`: zero edits needed (no stale comments, formatting consistent, all string literals consumer-matched); both verified loading cleanly via `node -e "require(...)"` exit 0

### Parity-note ledger

Code files:
- `secret-env/scripts/verify-secret-env-index.ts` (+ new `-shared.ts`, `-self-test.ts`) — exported surface re-exported unchanged (`computeIndexDrift`, `assertConsumerCoverage`, `parseExampleKeys`, three collectors, `SecretEnvDriftReport`); no repo import sites exist (package.json + prose only); gate output byte-identical; bodies moved verbatim, only module boundaries changed; `-shared.ts` naming follows the existing `pack-manifest-shared.ts` convention.
- `image-slot-coverage/scripts/lib/types.ts` — `isFailClassification` checks a `ReadonlySet` built from the same literals (assertion removed); same boolean for every input; gate 28/28.
- `image-slot-coverage/scripts/lib/handoff.ts` — deleted `optionalStringField` (provably identical to `stringField` for `undefined`), 16 call sites rewired; inlined two private one-line wrappers; no exported surface changed; gate 28/28.
- `image-slot-coverage/scripts/lib/slot-discovery.ts` — `as EvidenceSource` assertion replaced with explicit callback return annotation; identical emitted object; gate 28/28.
- `image-slot-coverage/scripts/lib/src-resolution.ts` — thrice-repeated backslash normalization hoisted to one `normalizedRoot`; identical strings compared; gate 28/28.
- `mockup-paragraph-coverage/scripts/lib/writer-extractor.ts` — hoisted per-iteration `trim()` (pure, idempotent); every branch condition and pushed value byte-identical; gate 20/20.
- `mockup-paragraph-coverage/scripts/lib/coverage-core.ts` — whitespace-only rewrap of one 180-char expression; identical tokens; gate 20/20.
- `humanizer-validator/scripts/lib/paragraph-splitter.ts` — verbatim helper extractions (`discardPendingSkip`, `pushParagraph`, `LIST_MARKER_PATTERN`), dead private functions removed; byte-parity proven by CLI diff across 28 fixture files; gates 31/31 + rule-consistency.
- `humanizer-validator/scripts/lib/rule-runner.ts` — per-paragraph matches computed once, violation literal deduplicated via local builder; emission order identical; same byte-parity proof.

Prose files (Part II rule / frozen tokens):
- `_principles/principles-meta.md` — sanctioned scanner cross-reference (§5 link-don't-restate); no policy meaning changed. `_principles/principles-improve.md` — article fix (§1); aphorism meaning intact.
- `subroutines/README.md` — 8 missing catalog rows added for on-disk subroutines, stale partition sentence fixed (§5 staleness); no IDs/paths altered. `connectors/_principles.md` — stale env-var example corrected to the contractual `GOOGLE_OAUTH_*` names. `connectors/gtm-api.md`, `connectors/ga4-admin-api.md` — broken setup-guide path fixed to the live `connectors/setup/google-oauth.md` location, credential-sharing note aligned with siblings; HALT codes/endpoints/blocks byte-identical. `media/resolve-assets.md` — expiring-word fix (§2). Frontmatter normalization: `targeted/apply-change.md`, `conventions/deliverable-metadata-boundary.md` (4-key block added, name = scanner's path-derived ID), `discovery/semantic-search.md` (`>` → `|`), `connectors/gsc-api-cookbook.md` (`type: reference` → `shared`; scanner ignores `type:`, taxonomy conventional, planning named the defect).
- `libraries/impeccable-design-contract/reference/{document,extract}.md` — severed-sentence fixes (§1). `libraries/report-structure.md` — 16→17 contradiction fix, stale section-number fix (§2), zero heading consumers verified. `libraries/humanizer-contract/exceptions.md` — example dash aligned with its own rule (§6); rule prescription unchanged; rule-consistency green.
- `_template/SKILL.md` — one grammar fix in instructional prose (phrase unique to the file; scanner excludes `_template`); all placeholders/frontmatter/headings frozen.

### Closeout diff-audit (all ten artifact files re-generated and diffed)

Identical: `a1-consumers` (no consumer path changed), `a3-template-placeholders`, `a4-contract-exports`, `a4-scan-skill-shape-literals`, `a4-scan-section-alignment-literals`, `a4-humanizer-blocks` (both sha256s match), `a5-anchors` (11/11), `a5-anchor-refs` (all counts unchanged).
Candidate-sanctioned deltas only:
- `a1-exports`: line-number shifts from polish plus the secret-env split — identical export names now re-exported from `verify-secret-env-index-shared.ts`/`-self-test.ts`; maps to commit `f9587a15` gate evidence.
- `a2-subroutine-ids`: one added ID `conventions/deliverable-metadata-boundary` — the frontmatter-normalization candidate adding the block all 16 siblings carry, name identical to the scanner's path-derived ID; maps to commit `0bedd722` gate evidence.
Final `framework:verify=0` after all checkpoints.

### Deferred-findings ledger

1. Skip-marker dedup across libraries — REJECTED in planning; both `skip-marker.ts` copies left frozen.
2. `patterns/index.md` test-requirement tension — deferred to operator at series closeout; file untouched.
3. Template-vs-population drift model — known property, unchanged.
4. OAuth token-refresh extraction (candidate) — DEFERRED: `library-injection.ts` injects only verbatim listed file content with no transitive resolution; no skill lists the three connectors for injection (consumers invoke them standalone), so an extracted reference would not mechanically carry the procedure; only ~6 lines were extractable with HALT tokens/step IDs required to stay in place.
5. `digital-pr-angles/digital-pr-angle-library.md` per-topic split (candidate) — DEFERRED: gate failed; `test-audit-7r/subroutines/phases/build-reality-pr.md:31,37` binds the exact current path.
6. `_template` inline-dispatch-summary trim (candidate) — DEFERRED: gate failed; `meta-create-skill/subroutines/phases/whole-skill-default.md` step 6.6 mandates the full inline paragraph in generated output and real generated skills carry it, so a pointer-only form changes generated bytes.
7. `mockup-paragraph-coverage/scripts/verify-fixtures.ts` double-JSON-encodes paragraph expectations — behaviorally sound; touching the parity harness was out of scope.
8. `image-slot-coverage/scripts/lib/types.ts` — exported `Citation` interface has zero references repo-wide (dead export); `ImageCoverageError.code` not `readonly`; both frozen surfaces this leaf could not change.
9. `humanizer-validator/scripts/run-validator.ts` — floating `Bun.write` promise in the `--stdin` path (latent race); fix is restructuring, not polish.
10. `_template/` tracked-vs-on-disk drift: the control root holds untracked `kit/quickref.md`, `libraries/.gitkeep`, `subroutines/.gitkeep` that the worktree (tracked files only) does not; freeze artifact 3 covers the tracked tree.

QA verdict (mandatory reviewer pass, 2026-07-02): APPROVE. Independently re-ran all ten targeted gates plus `framework:verify` at worktree HEAD — every exit code 0 (`skills:scan` regenerated `context-loading-coverage.md` with only the known unrelated `cast-draft-changelog` drift row; reverted, worktree clean). Full diff `d8306364..HEAD` audited: all 28 changed files inside the sanctioned surface (`_shared`/`_principles`/`_template` + two `reference-index.md` rows); `common-boilerplate.md` and `patterns/index.md` untouched by git; 11/11 anchors present; subroutine IDs 29→30 with the single sanctioned `conventions/deliverable-metadata-boundary` addition; entry-module exported surface of the secret-env verifier re-exported name-for-name; deleted helpers in `handoff.ts`/`paragraph-splitter.ts` verified private and behaviorally identical (`stringField` returns `''` for non-strings, so the `optionalStringField` removal is equivalent for all inputs, not only `undefined`). Prose fact-checks: `report-structure.md` genuinely has 17 sections with the 7R table as section 12; the corrected setup-guide path `connectors/setup/google-oauth.md` exists; all 8 added README catalog rows match on-disk subroutine `name:` frontmatter; no validator literal-matches the `March–April` example. Two non-blocking observations: (a) the final commit `3b7d3d07` (reference-index rows) is absent from the Step 2/3 checkpoint list, though the change itself is the sanctioned index-rows deliverable; (b) `discovery/semantic-search.md` `>`→`|` changes YAML scalar folding (description whitespace), scanner-neutral and candidate-sanctioned.

### Review - Claude

- Last review date: 2026-07-02
- Checked by agent: Claude
- Checker LLM: Claude Fable 5 (claude-fable-5, Claude Code CLI)
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Independent re-verification at worktree HEAD `3b7d3d07` found no contract misses, regressions, or overscope. All ten targeted gates plus `framework:verify` re-run green; frozen surfaces re-checked live (11/11 anchors, humanizer machine-block sha256s match recorded values, secret-env export surface re-exported name-for-name, `optionalStringField` deletion behavior-identical for all inputs, reference-index rows present and well-formed); all 28 changed files inside the sanctioned surface. Stale plan `Status:` line corrected during this review pass.

#### Fix Checklist

No required fixes. Residual risk: freeze-artifact staleness if sibling leaves merge before this branch does — mitigated by re-running the closeout diff-audit commands at merge time; the `context-loading-coverage.md` regeneration drift (unrelated `cast-draft-changelog` row) belongs to main, not this leaf.

## Regression Checklist

- [x] Baseline recorded: `validators:verify-fixtures`, `validators:verify-mockup-coverage-fixtures`, `validators:verify-image-slot-coverage-fixtures`, `validators:verify-secret-env`, `validators:verify-secret-env-index`, `validators:rule-consistency`, `sections:scan`, `skills:scan`, `test:migrate-deploy-workers:typecheck`, `framework:verify` — all green before any edit.
- [x] Targeted gates re-run at each checkpoint whose surface they cover; recorded green before the next checkpoint.
- [x] Freeze-map grep-diffs at closeout: exported names, subroutine IDs (thirteen partitions), INDEX contracts, anchor IDs, injected-token strings, HALT codes, template placeholders (five entries), fixture expected values, package script names — byte-identical modulo candidate-sanctioned deltas.
- [x] Each executed candidate has its named gate output recorded; each skipped candidate has a deferred-findings entry with failure evidence.
- [x] Parity-note ledger complete: code files name exported API + consumer runner + behavior-unchanged reason; prose files name the Part II rule applied + frozen tokens preserved.
- [x] `patterns/index.md` untouched; its tension present in the deferred-findings ledger.
- [x] `framework:verify` green at leaf completion.

## Rollout Notes

No runtime deployment surface — all changes are repo-internal shared skill material verified by repo gates. Rollout is the merge itself: merge the worktree branch only after the closeout diff-audit and `framework:verify` are green, so consuming leaves (06–12) planning against this surface see either the old state or the fully verified new state, never an intermediate one.

## Done Means

Every changed file has its parity note, all ten targeted gates and `framework:verify` are green, the five freeze-artifact diffs are empty modulo gate-evidenced candidate deltas, every candidate landed or is deferred with evidence, and no consumer can observe any difference.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/quality-standards.md`
- `package.json`
- `.claude/skills/_shared/common-boilerplate.md`
- `.claude/hooks/scripts/scan-skill-shape.ts`
- `.claude/skills/_shared/schemas/section-shape-contract.ts`
- `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md`
- `.claude/skills/_shared/subroutines/`
- `.claude/skills/_shared/libraries/`
- `.claude/skills/_shared/libraries/digital-pr-angles/digital-pr-angle-library.md`
- `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts`
- `.claude/skills/_template/`

## Doc/Code Tensions

- The planning brief's split candidate names `digital-pr-angle-library.md` without its containing folder; the live path is `.claude/skills/_shared/libraries/digital-pr-angles/digital-pr-angle-library.md`, inside a library folder that already holds `SKILL.md`, `INDEX.md`, and sibling documents. Resolved: this plan and the candidate's consumer-reference check use the live path.
- The planning brief's symptom section names three subroutine partitions illustratively; the live tree has thirteen. Resolved: freeze artifact 2 and the Step 3 prose pass cover all thirteen.
- `patterns/index.md` test-requirement tension inherited from planning; stays deferred (recorded in the deferred-findings ledger for operator disposition at series closeout).

## Addendum Log

- Scaffold created at series materialization.
- Implementation synthesis merged both independent implementation positions and both rebuttal addendums into this execution brief (2026-07-02).
- Check-issue review by Claude (Claude Fable 5): independent gate re-run and freeze spot-checks all green, no findings, merge-ready recorded awaiting operator approval; issue held at C-ready (2026-07-02).

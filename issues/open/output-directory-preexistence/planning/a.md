# Position

Interview scan:
- scope — no material fuzz. Operator-locked at grill round 1: the fix covers the single `seo-analysis` instance; `seo-review` and any framework-wide auto-create rule are excluded (`planning/plan.md` `## Scope Of The Problem`).
- decision triggers — no material fuzz. The one open item, which surface owns creation, is deliberately open and operator-locked as the debate's job, not fuzz: "Neither candidate is pre-committed: both stay open and the planning debate selects the owner on evidence" (`planning/plan.md` `## Recommended Direction`). This position answers it.
- acceptance criteria — no material fuzz. Operator-locked: proof runs against a committed crawl tree captured from a real crawl; live-crawl-at-verification and hand-authored crawl trees are both excluded (`planning/plan.md` `## Acceptance Criteria` 2).
- non-goals — no material fuzz. Five explicit fences, including no `path_class` reclassification and no empty-directory cleanup (`planning/plan.md` `## Constraints And Exclusions`).
- risk/rollout posture — no material fuzz. Operator-locked: create as late as possible while still guaranteeing at-dispatch existence, site-scoped only (`planning/plan.md` `## Recommended Direction`).

The defect is real and reproduces from the contracts alone. `validatePathInput` calls `fs.existsSync` on every `type: path` input whose `path_class` is unset, and returns `Input path "<key>" references non-existent file` otherwise (`.claude/hooks/validation/validate-handoff-schema.ts:735`). Both `seo-analysis` subroutines declare `deliverable_dir` as a required `type: path` input with no `path_class` (`.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md`, `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md`). No surface creates the audit-run directory: the crawl phase verifies only `seo/<site-slug>/crawls/<timestamp>/` artifacts (`.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md` C2), and the bootstrap hook stops at `<workspaceSpecRoot>/deliverables` plus the manifest's repo-root artifact root (`.claude/hooks/infrastructure/ensure-spec-exists.ts` `ensureSpecExists`, `ensureActiveWorkspaceArtifactRoot`).

The owner choice is not a coin flip. It is decided by two facts that split the two candidates cleanly, and the split is what the rest of this position is built on.

First, only the crawl side knows `site_slug`. `ensure-spec-exists.ts` reads the workspace manifest and nothing else; `.claude/workspaces/seo/manifest.yaml` carries `default_artifact_root: seo/` and no per-site data. A bootstrap hook physically cannot name `.spec/workspaces/seo/deliverables/seo/technical-seo-audit/<site-slug>/` without inventing a site-discovery pass the framework does not have, and doing it for every site it could discover violates the operator-locked site-scoped posture.

Second, the proof must be deterministic, and prose cannot be executed. Acceptance criterion 2 requires unfiltered canonical validation to admit the phase with the directory created by the real owner. A markdown step inside `whole-skill-crawl.md` is executed by an agent, so a test can only re-implement it — and a test that creates the directory itself is exactly the fixture fabrication the issue forbids.

Both facts are satisfied by one shape the host codebase already uses: a prose phase step that delegates its deterministic work to a skill-local script. `test-audit-technical-seo` already does this, with `scripts/build-redirect-inventory.ts` invoked from `subroutines/prep/redirect-inventory.md`. That is the recommendation below.

## Numbered Claims

**C1 — The owner is a new skill-local script invoked from the crawl phase's closeout.**
- Recommendation: add `.claude/skills/test-audit-technical-seo/scripts/prepare-audit-deliverable-dir.ts`, taking `site_slug`, deriving the canonical audit-run path, and creating it; invoke it as a new closeout step in the crawl phase.
- Evidence: `.claude/skills/test-audit-technical-seo/scripts/build-redirect-inventory.ts` is the existing precedent for a skill-local deterministic script invoked from a subroutine (`.claude/skills/test-audit-technical-seo/subroutines/prep/redirect-inventory.md`); `.claude/hooks/infrastructure/paths.ts:126` `ensureDirExists` is the framework's existing recursive-create helper.
- Smallest safe change: one script plus one numbered step (C3) in `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md`. No new folder, no new abstraction type, no framework-level rule.
- Verify: `bun .claude/skills/test-audit-technical-seo/scripts/prepare-audit-deliverable-dir.ts --site-slug <slug>` creates the directory and is idempotent on a second run.

**C2 — Timing is recorded in the two contract surfaces that already exist, not a new document.**
- Recommendation: state the precondition in the crawl subroutine's step C3 and add one line to the blueprint's `Crawl -> Analysis` handoff list.
- Evidence: `.claude/workspaces/seo/blueprints/technical-seo-audit.md` `## Handoffs` already enumerates `Crawl -> Analysis` preconditions (`manifest.json` exists; raw exports exist under `raw/`), which is precisely where an at-dispatch existence precondition belongs.
- Smallest safe change: one bullet added to that list; no new heading, no new doc.
- Verify: the blueprint's `Crawl -> Analysis` list names the deliverable directory, and `bun run contracts:verify` still passes.

**C3 — Do not declare the analysis pack root as `outputs.deliverable_dir` on the crawl handoff.**
- Recommendation: the crawl phase creates the directory as a procedural act and does not claim it as a declared output.
- Evidence: `.claude/hooks/infrastructure/path-security.ts:98` `validateOutputPathPolicy` would permit it (the path starts with `.spec/`, and `outputs.deliverable_dir` is a deliverable key), so this is a deliberate refusal, not a blocked option. Declaring it would make the crawl phase the owner of the analysis pack, which contradicts the blueprint's own placement of that pack under `### seo-analysis` (`.claude/workspaces/seo/blueprints/technical-seo-audit.md:72`), and `.claude/hooks/validation/validate-handoff-schema.ts:1398` only warns on a missing output parent, so the declaration would buy no enforcement either.
- Smallest safe change: leave `whole-skill-crawl.md` `outputs:` unchanged at `crawl_dir` and `log_path`.
- Verify: inspect `whole-skill-crawl.md` frontmatter — `outputs:` lists exactly `crawl_dir` and `log_path`, and no handoff fixture carries `outputs.deliverable_dir` for the crawl phase.

**C4 — Reject the bootstrap-hook owner.**
- Recommendation: make no change to `ensure-spec-exists.ts`.
- Evidence: `.claude/hooks/infrastructure/ensure-spec-exists.ts` `ensureActiveWorkspaceArtifactRoot` resolves only `parsed.default_artifact_root` from `.claude/workspaces/seo/manifest.yaml`, which is `seo/` and carries no site data; the hook has no `site_slug` and no blueprint-phase context.
- Smallest safe change: none — this claim is a refusal, and it also keeps the bootstrap hook from acquiring blueprint knowledge it does not have today.
- Verify: `git diff` touches no file under `.claude/hooks/infrastructure/`.

**C5 — The proof is a registered fixture test that runs the real owning script.**
- Recommendation: add a fixture runner that seeds the committed crawl tree, invokes the C1 script, then runs the canonical handoff validator against a real `seo-analysis` blueprint-mode handoff naming both subroutines, and asserts zero errors with `findings.json` absent.
- Evidence: `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts` is the shipped precedent for a fixture runner that materializes a deliverable root and then delegates to the canonical handoff validator under one fixture-scoped context; `.claude/hooks/validation/validate-handoff-fixtures.ts` and `.claude/hooks/tests/test-handoff-fixtures.ts` are the registration surfaces for such fixtures.
- Smallest safe change: one runner plus one `test:*` entry chained into `framework:verify:core` in `package.json`, matching how `test:lens-connector` is wired.
- Verify: `bun run framework:verify` passes, and the new runner fails when the C1 script invocation is removed from it.

**C6 — The harness must not create the directory; only the C1 script may.**
- Recommendation: the fixture runner asserts the directory is absent before invoking the script and present after, and creates nothing under it.
- Evidence: `planning/plan.md` `## Constraints And Exclusions` forbids placeholder or fixture artifacts inside the directory; `## Acceptance Criteria` 2 forbids fixture fabrication in the proof.
- Smallest safe change: two assertions bracketing the script invocation in the runner.
- Verify: the runner's own negative case — skip the script invocation and the validator reports `Input path "deliverable_dir" references non-existent file`.

**C7 — Record the input-versus-output vocabulary tension; do not act on it.**
- Recommendation: write one `## Doc/Code Tensions` entry and leave the contract shape alone.
- Evidence: `.claude/docs/llm-context.md:103` names `outputs.deliverable_dir` as an output field for shipped artifacts, and `.claude/hooks/validation/validate-handoff-schema.ts:1380` `validateOutputPaths` treats `deliverable_dir` as an output key that only warns on a missing parent — while both `seo-analysis` subroutines declare `deliverable_dir` as a required existing input. The framework's own convention is that the writer creates its own deliverable directory (`.claude/skills/cast-draft-changelog/subroutines/finalize/atomic-write.md:8`).
- Smallest safe change: one tension entry naming those four surfaces.
- Verify: `implementation/plan.md` `## Doc/Code Tensions` carries the entry and no subroutine input declaration changed.

# Recommended Direction

Give the crawl phase a closeout step that runs a new skill-local script to establish the audit-run deliverable directory from `site_slug`, record the precondition in the crawl subroutine and the blueprint's existing `Crawl -> Analysis` handoff list, and prove it with a registered fixture runner that invokes that same script against a committed real crawl tree before calling the canonical handoff validator. This is the latest pre-dispatch point that still guarantees existence, it is site-scoped, and it is the only candidate that is both `site_slug`-aware and deterministically testable.

# Risks

1. **The script is the only executable part; the invocation is prose.** An agent can skip step C3. Mitigation: the fixture runner invokes the script directly, so the script's behavior is proven, and the blueprint handoff line makes the skip visible at the phase boundary. Residual risk: a live run that skips C3 fails at dispatch with the same error as today, which is a loud failure, not a silent one.
2. **Empty directories are invisible to git.** The created directory cannot be committed, so every proof run must create it fresh. The fixture runner's absent-then-present assertion (C6) turns this from a hazard into the test's central assertion.
3. **The committed crawl tree ages.** If the SEO Spider export shape changes, the fixture tree silently stops representing a real crawl. Mitigation: capture the manifest's own version/status fields in the fixture and assert `manifest.status` is `complete`, matching the crawl phase's existing C2 check.
4. **Scope creep toward a general rule.** Every reviewer will notice this generalizes. The operator has fenced it (`planning/plan.md` `## Scope Of The Problem`); C7 is the pressure valve that records the observation without implementing it.

# Simpler Alternative

Extend `ensure-spec-exists.ts` to create declared phase deliverable directories at bootstrap. Rejected on evidence, not taste: the hook has no `site_slug` (C4), and creating every candidate directory violates the operator-locked site-scoped posture. A narrower variant — teach the hook to read the active blueprint's declared deliverable paths — is the framework-wide rule the operator excluded at grill round 1.

A second, genuinely smaller alternative exists and should be named honestly: move the C3 step's work into the crawl integration command itself (`bun run integration seo-spider pull`). That is fewer files, but it puts SEO-audit deliverable placement inside a generic crawl integration used by `dev-build-redirects` too (`.claude/skills/test-audit-technical-seo/scripts/build-redirect-inventory.ts`), which is worse coupling than the skill-local script.

# Checklist

## Ground First

- [ ] `.claude/hooks/validation/validate-handoff-schema.ts` `validatePathInput` and `validateOutputPaths` — the exact existence rule being satisfied and the output-key rule being deliberately not used.
- [ ] `.claude/hooks/infrastructure/path-security.ts` `validateOutputPathPolicy` — confirms `.spec/`-prefixed deliverable dirs are legal outputs, which is why C3 is a refusal rather than a block.
- [ ] `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md` — the step numbering and inline-leaf contract the new step must match.
- [ ] `.claude/skills/test-audit-technical-seo/scripts/build-redirect-inventory.ts` — the skill-local script conventions (CLI argument handling, repo path resolution, exit codes) the new script must match.
- [ ] `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts` — the fixture-runner shape and how it calls the canonical validator with a fixture-scoped context.
- [ ] `.claude/hooks/infrastructure/paths.ts` `ensureDirExists`, `resolveInRepo` — the helpers to reuse instead of raw `fs.mkdirSync`.
- [ ] `package.json` `framework:verify:core` — where a new `test:*` entry is chained, using `test:lens-connector` as the model.

## Execution Checklist

1. **Create the owning script.**
   - [ ] Write `.claude/skills/test-audit-technical-seo/scripts/prepare-audit-deliverable-dir.ts` accepting `--site-slug <slug>`. Basis: C1. Verify: running it twice leaves one directory and exits 0 both times.
   - [ ] Derive the path as `.spec/workspaces/seo/deliverables/seo/technical-seo-audit/<site-slug>/` through `resolveInRepo`, and create it with `ensureDirExists`. Basis: C1. Verify: the created path equals the blueprint's `### seo-analysis` path with `<site-slug>` substituted.
   - [ ] Refuse an empty, whitespace, or path-separator-bearing `site_slug` with a specific error naming the received value. Basis: C1. Verify: three negative invocations each exit non-zero with the offending value in the message.
   - [ ] Write nothing inside the directory. Basis: C6, and `planning/plan.md` `## Constraints And Exclusions`. Verify: the directory is empty after a successful run.

2. **Wire the crawl phase closeout.**
   - [ ] Add step `### C3. Establish the Analysis Deliverable Directory` to `whole-skill-crawl.md`, invoking the script with the crawl's resolved site slug. Basis: C1, C2. Verify: the step names the exact command and follows the file's existing `### C<n>.` heading form.
   - [ ] Leave the file's `outputs:` frontmatter unchanged. Basis: C3. Verify: `outputs:` still lists exactly `crawl_dir` and `log_path`.
   - [ ] Add one precondition bullet to `.claude/workspaces/seo/blueprints/technical-seo-audit.md` `## Handoffs` `### Crawl -> Analysis`. Basis: C2. Verify: `bun run contracts:verify` passes.

3. **Build the proof.**
   - [ ] Commit a real SEO Spider crawl output tree as a fixture, including `manifest.json` with `status: complete` and the raw exports. Basis: `planning/plan.md` `## Acceptance Criteria` 2. Verify: the fixture satisfies the crawl phase's own C2 checks.
   - [ ] Write the fixture runner: assert the deliverable directory is absent, invoke the C1 script, assert it is present and empty, then run the canonical handoff validator against a blueprint-mode `seo-analysis` handoff naming both subroutines. Basis: C5, C6. Verify: zero validator errors with `findings.json` absent.
   - [ ] Add the negative case: skip the script invocation and assert the validator reports the missing `deliverable_dir` input. Basis: C6. Verify: the asserted message matches `.claude/hooks/validation/validate-handoff-schema.ts` `validatePathInput` exactly.
   - [ ] Chain a `test:*` entry into `package.json` `framework:verify:core`. Basis: C5. Verify: `bun run framework:verify` passes and the new entry runs.

4. **Record the residue.**
   - [ ] Add the C7 tension entry naming the four surfaces. Basis: C7. Verify: the entry appears in `implementation/plan.md` `## Doc/Code Tensions`.
   - [ ] Add a `.claude/docs/reference-index.md` row for the new script and the new fixture runner. Basis: C1, C5. Verify: `bun run docs:audit-drift` reports no unclassified drift.

## Preservation Constraints

- [ ] No `path_class` value is added or changed anywhere. Verify: `git diff` contains no `path_class` line.
- [ ] No `type: path` input is removed, made optional, or relaxed. Verify: both subroutines' `inputs.required` blocks are byte-identical to `HEAD`.
- [ ] `.claude/hooks/` is untouched. Verify: `git diff --name-only` lists no path under `.claude/hooks/` except the new fixture runner if it lands there.
- [ ] The sibling issue's staged work is untouched. Verify: `git diff --name-only` lists nothing under the `intra-phase-dependency-undispatchable` issue root or its worktree.

## Rebuttal Addendum

### Rebuttal Round 1

**b-C1, b-C2 — agreed; no change to a-C1 beyond naming.** Both slots landed on the crawl phase as owner and a skill-local executable behind the prose step, on the same `site_slug` evidence (`integrations/seo-spider/commands/pull.ts:pull` returns `site.slug` from `result.manifest.site_slug`). Two amendments to a-C1, both adopting B: take B's filename `prepare-analysis-directory.ts`, and export the pure destination resolver so the focused test asserts the exact path rather than only CLI idempotency.

**b-C3 — disputed on the contract-row mechanism; the amendment as written cannot land.** B asks to amend "the existing blocking phase-contract row so `whole-skill-crawl` is the named directory-establishment enforcement surface." The only existing row for that boundary is `technical-seo-audit-crawl-analysis-handoff`, whose `enforced_by` is `handoff-schema` (`.claude/workspaces/seo/blueprints/technical-seo-audit.md` `### Blocking`). `enforced_by` is a closed enum with no value naming a markdown subroutine (`.claude/workflow/scripts/contracts-verify.ts:ENFORCED_BY_VALUES`), and the `handoff-schema` row's evidence is pinned to the validator by `CANONICAL_EVIDENCE`, with `CROSS_CHECK_MATRIX['handoff-schema'].evidencePredicate` requiring exact equality. Rewriting that row to point at a subroutine is refused by `contracts:verify`, and the existing row is correct as-is: the hook really is what blocks that handoff.

Constructive amendment, adopting B's intent through the mechanism the host codebase actually has: add a **new** blocking row for the directory owner with `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, `blocks_at_target` and `evidence` set to `.claude/skills/test-audit-technical-seo/scripts/prepare-analysis-directory.ts` — `CROSS_CHECK_MATRIX['skill-gate-script'].evidencePredicate` accepts `^\.claude/skills/<skill>/(scripts|test)/` exactly. This upgrades a-C2 from prose-only to machine-checked ownership; a-C2's `### Crawl -> Analysis` handoff bullet stays, since the row records the enforcement surface and the bullet records the precondition. Verify: `bun run contracts:verify` reports no coverage finding for the new row. Both analysis subroutines' input declarations stay untouched, as b-C3 requires.

**b-C4 — one concession, one dispute.**

Conceded: a-C5 never mentioned `SIBLING_BLOCKED_PHASES`, and it must go. `validatePhaseOutputPolicy` returns early for `seo/technical-seo-audit:seo-analysis` (`.claude/hooks/tests/test-blueprint-output-declarations.ts:SIBLING_BLOCKED_PHASES`, `:validatePhaseOutputPolicy`), so the all-shipped-phase test skips the phase entirely; `planning/plan.md` `## Acceptance Criteria` 3 needs that skip gone for the sibling's all-shipped-phase admission to resume. a-C5 is amended to remove exactly that one map entry.

Disputed: the honest proof cannot be constructed through `dispatchHandoff`. `dispatchHandoff` → `populateInputs` → `manifestValue` → `fixturePath` calls `fs.mkdirSync(absolute, { recursive: true })` for every required `type: path` input and returns the fabricated path (`.claude/hooks/tests/test-blueprint-output-declarations.ts:fixturePath`). Routed through it, `deliverable_dir` is created by the harness and points at `.spec/_test-blueprint-output-declarations/...`, not at the real audit-run path — so the assertion "`deliverable_dir` exists and is empty" would be satisfied by the harness, which is the fixture fabrication `planning/plan.md` `## Acceptance Criteria` 2 excludes, and the same self-satisfying check that hid the defect. The consequence is that removing the skip buys **regression coverage**, not proof: the generic loop will then admit `seo-analysis` on fabricated inputs regardless of whether any owner creates the directory. B's own hedge — "or a focused sibling test" — is the correct branch, and it is a-C5: a separate runner on the `verify-connector-fixtures.ts` pattern (`.claude/docs/reference-index.md` row: "materializes its declared temporary deliverable root, delegates envelope validation to the canonical handoff validator with one fixture-scoped context") that assembles the `seo-analysis` handoff from the committed real crawl tree without `populateInputs`, invokes the real script, and calls `validateHandoffSchema` under `createHandoffValidationContext`. a-C5 and the skip removal are both required; neither substitutes for the other.

Minor, on b-C4/b-C1 verification: "static contract test finds the invocation after the evidence checks" asserts markdown step order and will break on any renumbering of `whole-skill-crawl.md`. Retained disagreement, low severity: prove the script executably (a-C5, a-C6) and let the prose step carry the invocation, per a-C1 risk 1.

**b-C5 — conceded, adopted.** a-C7 records the input-versus-output vocabulary tension inside this issue's plan; it does not produce the portable follow-up report for the general "first writer expects its output directory to pre-exist" pattern, which `planning/plan.md` `## Scope Of The Problem` explicitly licenses ("recorded as a documented observation and a follow-up issue"). Both land: b-C5's seed report and a-C7's tension entry are different artifacts.

**Retained without challenge:** a-C3 (the crawl phase does not declare `outputs.deliverable_dir`) and a-C4 (no change to `ensure-spec-exists.ts`) drew no dispute; B's `## Simpler Alternative` rejects the bootstrap owner on the same evidence.

## Addendum Log

- 2026-08-11: Placeholder file created during portable seed import.
- 2026-08-11: Independent unified position written; owner resolved to a skill-local script invoked from the crawl-phase closeout, on the `site_slug`-awareness and deterministic-testability split.
- 2026-08-11: Round-1 rebuttal written against slot B; conceded the `SIBLING_BLOCKED_PHASES` removal and the follow-up seed report, disputed the `dispatchHandoff` proof route and the phase-contract-row amendment, and amended a-C1/a-C2/a-C5.

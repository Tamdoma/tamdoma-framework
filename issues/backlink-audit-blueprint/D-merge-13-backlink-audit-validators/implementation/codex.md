# Position

The implementation plan is directionally correct and executable as a contract/documentation issue, but it needs two implementation guardrails before it is treated as ready-to-execute:

1. Do not create sibling-owned live kit content in [13]. The live audit skill currently has `kit/patent-reference`, `kit/data-studies`, `kit/disavow-rules`, `kit/humanizer-contract`, and `kit/fixtures`; it does not currently have live `kit/ahrefs-signal-reference`, `kit/toxicity-rules`, or `kit/spam-signals` directories. The live citation resolver contract already anticipates this by allowing fixture-local mock indexes for those [15]/[16] namespaces. [13] should declare six-kit resolution and test all six namespaces, but fixture cases for absent sibling kits should use fixture-local mock kit roots rather than inventing live [15]/[16] kit directories.
2. Match the repo's actual fixture idiom. The existing audit skill fixtures use `INDEX.md`, `input.json`, expected markdown, expected JSON, and expected halt/error artifacts. I did not find an existing per-fixture verifier-script convention in the live skill tree. The implementation should not add a new script convention just because the draft says "verifier scripts beside fixtures"; it should either use the existing expected-artifact fixture shape or first identify a real local verifier interface and copy it exactly.

With those corrections, I support the plan's core implementation: add `validation/source-citation-check` and `validation/anti-ai-smell` as first-class validation subroutines, register them in `.claude/skills/test-audit-backlink-portfolio/SKILL.md`, build the validator fixture corpus under `kit/fixtures/validation/`, calibrate humanizer TBD thresholds only in the existing density-capped rule files, and keep the validators blocking on both `report-team.md` and `report-client.md`.

# Recommended Direction

Proceed in this order:

1. Author the two subroutine contracts first.
   - `subroutines/validation/source-citation-check/SUBROUTINE.md` should mirror the existing validation subroutine style: frontmatter, purpose, required inputs, validator contract, procedure, outputs, verification, and HALT conditions.
   - `subroutines/validation/anti-ai-smell/SUBROUTINE.md` should do the same and include the explicit "Reconciliation with kit" section from the implementation plan.

2. For `source-citation-check`, bind to the live resolver contract instead of reimplementing it.
   - Surface resolver diagnostics verbatim.
   - Search all six namespaces in contract order.
   - Use fixture-local mock indexes for absent [15]/[16] namespaces.
   - Preserve the plan's narrow vendor-signal integrity scope: invented rendered SS values fail; [15], [16], [11], and renderer correctness are not revalidated here.

3. For `anti-ai-smell`, keep the two mechanisms separate.
   - Pass 1 reads `kit/humanizer-contract/INDEX.md` and respects pass-1 severities exactly.
   - Pass 1 calibrates only existing `TBD` density thresholds in the density-capped rule files.
   - Pass 2 uses the fixed prompt/schema described in the plan and blocks on validator-produced medium/high tells, while kit advisory rules remain advisory.

4. Build fixtures as expected-artifact fixtures under `kit/fixtures/validation/`.
   - Include `INDEX.md` as the corpus map.
   - Include `input.json`, report markdown inputs, expected pass/fail artifacts, and mock kit directories where needed.
   - Do not add `kit/test-corpus/`.
   - Do not add per-fixture scripts unless a real existing local verifier pattern is found before implementation.

5. Register the validators in the skill dispatch table.
   - Add `validation/source-citation-check`.
   - Add `validation/anti-ai-smell`.
   - Keep analysis scaffold behavior intact: explicit subroutine handoffs can run these validators now; [14] owns full promotion/phase sequencing later.

6. Treat `meta-update-skill-subroutines` as a verification item only after confirming the actual local command or skill entry exists. I did not find a matching script path by filename search in the live worktree, so the implementation should not fabricate a command invocation.

# Risks

- **Absent [15]/[16] live kit directories.** The implementation plan says six live kit namespaces, but the live tree only has patent, data, disavow, humanizer, and fixtures. Creating `kit/ahrefs-signal-reference`, `kit/toxicity-rules`, or `kit/spam-signals` content in [13] would invade sibling issue ownership. Use fixture-local mock indexes unless those sibling kits are already present by execution time.
- **Fixture-script overreach.** The draft mentions verifier scripts, but the current fixture tree appears artifact-driven rather than script-driven. Adding a new script harness is a new framework-ish path and should be avoided unless an existing convention is found.
- **Pass-2 determinism is not fully grounded in a local runtime surface.** The subroutine can pin prompt, schema, and intended low-temperature invocation, but the implementer must confirm how this skill runtime enforces structured output. If the runtime cannot enforce the schema, the subroutine must state the HALT condition instead of pretending determinism.
- **Threshold calibration can become pseudo-scientific if fixtures are too small.** The midpoint formula is acceptable only when each calibrated rule has a clean fixture and a failure fixture that actually separate. If they do not separate, record the escalation to [03] instead of choosing a decorative number.
- **Unsupported-claim detection can overflag prose.** Keep the claim scanner to the closed classes from the planning synthesis. Do not revive "every analytical claim" as an implementation shortcut.
- **Placeholder leakage must be based on actual renderer output.** The live render contracts block `RenderError` before write, but they do not enumerate all placeholder strings. The source-citation validator should explicitly list the strings it rejects and ground them in the renderer contract or fixtures.
- **`SKILL.md` registration can accidentally imply full phase sequencing.** Add the validators to the dispatch table, but do not wire promotion, default analysis order, or [14] behavior in this issue.

# Simpler Alternative

If implementation time gets tight, ship the minimal contract-complete version:

- two validator `SUBROUTINE.md` files;
- `SKILL.md` dispatch table rows;
- `kit/fixtures/validation/INDEX.md`;
- one clean case and one blocking case per major failure family for each validator;
- calibrated threshold notes for every existing density-capped `TBD`.

Do not simplify by dropping team-report validation, pass-2 notes, six-namespace resolver coverage, or the Buffalo folklore percentage failures. Those are core issue objectives.

# Checklist

- [ ] Resolve issue root as `I-draft-13-backlink-audit-validators` in the active worktree; do not write to the stale `P-synth` path.
- [ ] Keep all edits under `.claude/skills/test-audit-backlink-portfolio/` plus this issue folder.
- [ ] Read `libraries/citation-resolver-contract.md` immediately before authoring `source-citation-check`.
- [ ] Read `kit/humanizer-contract/INDEX.md` and all density-capped rule files immediately before authoring `anti-ai-smell`.
- [ ] Confirm whether `kit/ahrefs-signal-reference`, `kit/toxicity-rules`, and `kit/spam-signals` exist at execution time.
- [ ] If those sibling kit roots are absent, use fixture-local mock indexes for their namespace coverage.
- [ ] Create `subroutines/validation/source-citation-check/SUBROUTINE.md`.
- [ ] Create `subroutines/validation/anti-ai-smell/SUBROUTINE.md`.
- [ ] Add both validator ids to `.claude/skills/test-audit-backlink-portfolio/SKILL.md`.
- [ ] Create `kit/fixtures/validation/INDEX.md`.
- [ ] Create source-citation fixtures under `kit/fixtures/validation/source-citation-check/`.
- [ ] Create anti-AI-smell fixtures under `kit/fixtures/validation/anti-ai-smell/`.
- [ ] Create cross-cutting validator-leak fixtures under `kit/fixtures/validation/cross-cutting/`.
- [ ] Use the repo's existing expected-artifact fixture style unless a real local verifier-script pattern is found.
- [ ] Replace only existing `TBD` threshold values in existing density-capped humanizer rule files; do not change rule severity, pass binding, or advisory behavior.
- [ ] Verify no `kit/test-corpus/` root was created.
- [ ] Verify no third validator was added.
- [ ] Verify no renderer, [11], [15], [16], or [14] behavior was modified.
- [ ] Verify both validators document independent evaluation of `report-team.md` and `report-client.md`.
- [ ] Verify every blocking case has a structured failure shape and every clean case has an expected pass artifact.
- [ ] Verify the final diff does not create sibling-owned live kit content unless those directories already existed and were explicitly part of the execution plan.

## Rebuttal Addendum

Claude's implementation position is mostly additive and useful. I agree with its big implementation instincts: Phase 1 is a real drift audit, clean-pass fixtures should come before failure fixtures, pass-2 needs pinned invocation semantics, calibration failure must be visible to the user, and source-citation is the lower-risk deterministic validator to prove first.

My rebuttal is that three of Claude's proposed pins should be softened or redirected before synthesis:

1. **Do not hard-pin an unverified model identifier in the implementation plan.** Claude proposes `claude-sonnet-4-6`. The live skill frontmatter says `model: sonnet`, and I did not find a local runtime contract proving that exact model id is available or stable in this repo. The synthesis should require a concrete model/runtime pin, but make the implementer verify the current supported identifier during Phase 1 and record it in `anti-ai-smell/SUBROUTINE.md`. A stale exact model id is worse than an explicit Phase 1 pin because it turns implementation guidance into future drift.

2. **Do not make retry-on-invalid-structured-output the default validator behavior without a local runtime contract.** Claude is right that invalid pass-2 output needs deterministic handling. But "retry once, then fail" is still a retry/fallback policy. The stricter path is: use the strongest structured-output enforcement the runtime actually supports; if the structured response is invalid after the runtime's normal enforcement, emit a blocking `pass-2-structured-output-invalid` failure. If synthesis keeps retry behavior, it should be named as an explicit model-call retry policy with the same input and a structured warning, not an implicit rescue path.

3. **Treat the two-PR shape as implementation ergonomics, not the issue contract.** I agree source-citation should be built and verified end-to-end before anti-AI-smell. I do not agree that the implementation plan should recommend partial skill registration or split delivery as a normal route. The issue objective is two validators; [14] depends on both. The synthesis can say "construct source-citation first inside the implementation," but the issue should remain one completion gate unless the user explicitly chooses staged shipping.

Claude also assumes a few things my independent pass found shaky in the live tree:

- Claude repeats the "existing fixture+verifier convention" wording, but I found expected-artifact fixtures (`INDEX.md`, `input.json`, `expected-*.json`, expected markdown) and did not find a concrete per-fixture verifier-script interface. The synthesis should require matching the live fixture idiom after Phase 1 inspection, not pre-commit to scripts.
- Claude's cross-cutting `sibling-surface-version` field is a good idea, but it should live in fixture metadata only if the repo already has a comparable expected-artifact shape. Otherwise, record sibling surface provenance in `kit/fixtures/validation/INDEX.md` and expected artifacts without inventing a mini schema.
- Claude's Buffalo regression fixture addition is worth adopting, but as a named validator regression fixture under `kit/fixtures/validation/` only if the historical source material exists or can be reconstructed from local artifacts. Do not fabricate a Buffalo case from memory.

Recommended synthesis merge:

- Adopt Claude's Phase 1 emphasis: written implementation notes in both subroutine contracts before the rest of each contract is considered complete.
- Adopt clean-pass-first construction for each validator.
- Adopt source-citation-first construction and verification, while keeping one issue-level completion gate for both validators.
- Adopt pass-2 runtime pinning, but require Phase 1 to verify the supported model id and structured-output mechanism instead of hard-coding `claude-sonnet-4-6` blindly.
- Prefer fail-fast structured-output invalidation over retry-by-default; if retry is kept, make it explicit and blocking on second failure.
- Adopt calibration escalation visibility: any `ESCALATED-TO-[03]` rule must be surfaced in the implementation completion report before `C-ready`.
- Keep Codex's two guardrails: no sibling-owned live kit creation for absent [15]/[16] namespaces, and no invented verifier-script convention.

## Addendum Log

- 2026-04-29: Placeholder file created during issue scaffolding. Awaits planning synthesis.
- 2026-05-04: Codex independent implementation position written from `implementation/plan.md`, inherited `planning/plan.md`, and live audit-skill contract inspection. Peer implementation position was not read.
- 2026-05-04: Codex rebuttal addendum written in response to Claude's independent implementation position only.

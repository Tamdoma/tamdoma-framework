# Position

This issue should move forward, but the planning brief needs one important correction before implementation: the source of truth should be "markdown-typed render fields," not "anything that looks prose-shaped." The framework already separates work through ordered workspace, blueprint, phase, skill, and subroutine boundaries, so this belongs in the Astro-emitting development skills and their verification lanes rather than in writer skills or one consumer project patch (`.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md`).

The seed symptom is convincing. The local-business failure repeated across 9 section components and 26 rendered pages, while the live `dev-build-astro` checker only blocks bare interpolation for five literal prop names: `body`, `text`, `description`, `answer`, and `content`. That is a framework contract gap, not a project-specific component mistake. The existing docs already say markdown values must render through `md()` or `mdInline()`, and the verification system is designed to block deterministic skill-specific failures before phase progression (`.claude/docs/validation.md`, `.claude/workflow/orchestrator/verification.md`).

I would not implement the plan exactly as written where it makes `contentArea.proseFields` the universal marker for every markdown-bearing prop. The live component contract defines `contentArea` as the intentional long-form prose path, while most custom-page sections are supposed to stay block-first. If every markdown-capable block prop gets routed through `contentArea`, the fix risks blurring "render this field as markdown" with "render this component as prose." The cleaner contract is a separate markdown-field declaration consumed by `dev-build-astro`, with `contentArea.proseClasses` still reserved for block-level prose containers and overflow styling.

# Recommended Direction

Approve the issue direction with a tightened implementation contract:

1. Add a first-class markdown field contract in the component/data handoff.
   - `design-create-components` should emit a field-level declaration for props that may contain writer markdown.
   - `dev-build-astro` should consume that declaration during component generation.
   - Keep `contentArea` for visual prose container styling, overflow, and block-level markdown surfaces. Do not overload it as the only field typing mechanism.

2. Make helper selection context-aware.
   - Block containers use `md()` on a non-`p` container.
   - Inline contexts use `mdInline()`.
   - Paragraph arrays use the existing `paragraphs.map(p => <p set:html={mdInline(p)} />)` pattern.
   - This matches the live `content-separation-patterns.md` and avoids nested paragraph output.

3. Add the built-output leak gate as the broad safety net.
   - A rendered HTML scanner should strip `script` and `style`, then fail on visible markdown leaks such as bold, links, headings, and inline-code tokens.
   - This gate should be registered in `verification-gates.json` for `dev-build-astro`.
   - `dev-create-pitch` needs a parallel skill-local gate or wrapper because `client-pitch-presentation` assembles Astro through the pitch skill, not through `dev-build-astro`.

4. Harden source-side verification after the field contract exists.
   - Replace Check 13's prop-name allowlist with contract-driven detection.
   - Keep the output leak gate even after source checks pass, because generated source can look correct while rendered HTML still leaks due to missed paths, pitch assembly, or template-specific rendering.

5. Fix the Phase Contracts refresh in implementation.
   - The planning brief says the six blueprints already carry advisory rows for `P-draft-section-markdown-piping`, but a live search of the worktree found no `section-markdown-piping` or `markdown-leak` rows in those blueprint files.
   - The implementation plan should explicitly add those advisory rows first, then promote them to blocking rows when the runtime owner lands.
   - The blocking row shape should follow `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, with evidence under a skill-local `scripts/` or `test/` path, because that is what the Phase Contracts verifier accepts (`.claude/workflow/orchestrator/verification.md`).

This keeps the fix blueprint-agnostic while respecting the framework's normal ownership split: writers author markdown, design/component artifacts declare render intent, development skills render and verify, and blueprint Phase Contracts make the boundary visible to `framework:verify` (`.claude/docs/framework-overview.md`, `.claude/docs/validation.md`).

# Risks

- **Contract overreach**: Treating `contentArea` as the universal markdown marker conflicts with the block-first component model for custom pages. The plan should separate field typing from prose-container styling.
- **False confidence from source checks**: Check 13 can miss rendered leaks if the output comes from a path it does not scan. The built HTML gate must be blocking, not advisory.
- **False positives in leak scanning**: A raw regex over HTML can flag JSON-LD, code examples, escaped attributes, or script payloads. The scanner needs deterministic HTML/text extraction before matching.
- **Pitch path drift**: `dev-create-pitch` currently has no `md()` / `mdInline()` contract in its skill or assembly subroutine. The pitch blueprint will stay uncovered unless it gets its own gate or an explicit wrapper.
- **Phase Contracts drift**: The brief records advisory rows as if already present, but the live blueprint files do not contain them. Implementation must reconcile this before claiming the Phase Contracts refresh is done.
- **Type-source ambiguity**: If markdown typing is inferred only from prop names, this issue will recur with fields like `lead`, `quote`, `verbatim`, `point`, or `statement`. The plan should require explicit field metadata.

# Simpler Alternative

A smaller acceptable version would ship the built-output leak gate first, wire it into `dev-build-astro` and `dev-create-pitch`, and update the skill docs/principles so all Astro emitters know writer prose is markdown. That would catch the original failure reliably, but it would not prevent source-generation mistakes until Check 13 is moved from name-based detection to markdown-field metadata.

I would use this only as a staged implementation if the full contract is too large for one pass. The final plan should still include source-side contract detection because the framework prefers deterministic verification over relying on downstream rendered-output failures alone (`.claude/docs/validation.md`, `.claude/workflow/orchestrator/verification.md`).

# Checklist

- [ ] Amend the implementation plan so "markdown-typed fields" is the source of truth and `contentArea` remains the prose styling/overflow contract.
- [ ] Define where markdown field metadata lives in the component map or generated data typings.
- [ ] Update `design-create-components` docs/contracts to emit that metadata without weakening the block-first rule.
- [ ] Update `dev-build-astro` component generation guidance to choose `md()` vs `mdInline()` by render context.
- [ ] Replace `verify-astro-architecture.js` Check 13's fixed prop-name list with contract-driven detection.
- [ ] Add a deterministic built HTML markdown-leak scanner and register it as a blocking `dev-build-astro` gate.
- [ ] Add pitch-path enforcement through `dev-create-pitch` so `client-pitch-presentation` is covered.
- [ ] Add or correct advisory Phase Contracts rows in all six affected blueprints, then promote them to blocking rows when the runtime gate exists.
- [ ] Update `_principles/principles-dev.md` and `.claude/docs/reference-index.md` so future Astro-emitting skills inherit the rule.
- [ ] Verify with focused fixture coverage for both source-side and rendered-output failures, then run `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify`.

## Rebuttal Addendum

Claude is right on the lifecycle framing: this sibling should stay advisory until the runtime owner lands, then promote the relevant blueprint Phase Contracts rows to blocking in the same implementation pass. That matches the framework split where blueprints expose phase-boundary promises, while deterministic skill-specific failures are owned by skill gate scripts and verification phases (`.claude/docs/validation.md`, `.claude/workflow/orchestrator/verification.md`).

I would not let that become the whole planning decision. Claude's position is almost entirely a Phase Contracts refresh note. It does not answer the main implementation fork in this issue: what object tells `dev-build-astro` and `dev-create-pitch` which writer-authored fields are markdown, and how the generator chooses `md()` versus `mdInline()` without overloading `contentArea`. The live design-components contract still describes `contentArea` as an intentional prose-region/styling surface, while `dev-build-astro` separately needs field-level markdown typing for structured block components. Treating `contentArea` as the universal markdown marker would blur a visual prose-container contract into a render-type contract, which is the avoidable complexity my independent position flagged (`.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md`).

Claude's advisory-row recommendation should therefore be included, but as a Phase Contracts workstream rather than as the decision center. The synthesized plan should keep three separate obligations visible:

1. Add or correct advisory Phase Contracts rows now, then promote them when the gate exists.
2. Define a field-level markdown contract consumed by Astro-emitting skills.
3. Add both source-side and built-output verification so the framework blocks bare markdown before another project ships literal emphasis tokens.

One live-code correction also matters for synthesis. The planning brief says the affected blueprints already carry advisory rows for this issue, but a targeted search of the six named blueprint files found no `section-markdown-piping`, `markdown-leak`, or `verify-markdown-leak` entries. Claude's "carry an advisory row" wording is the safer current-state statement. The implementation plan should explicitly add the missing advisory rows before promoting any row to blocking; otherwise the plan records a state the worktree does not yet have.

### Rebuttal Of Claude's Rebuttal Addendum

Claude's rebuttal usefully narrows the debate rather than reopening it. I agree with the concessions that `contentArea` should stay a prose-container styling contract, not become the universal render-type marker, and that the six blueprint Phase Contracts rows are not live yet and must be authored before any promotion claim. That preserves the framework split where blueprints expose phase-boundary promises, while the Astro-emitting skills own rendering and deterministic verification inside their development phase lanes (`.claude/docs/framework-overview.md`, `.claude/workflow/orchestrator/verification.md`).

The only wording I would tighten is the "built-HTML leak gate is not a broad safety net" pushback. My intended meaning was not "fallback" or "secondary"; the output gate is independently blocking because it proves what the browser-visible artifact actually contains. Source-side detection and rendered-output scanning should be co-equal, but they enforce different contracts: source checks prove the generator honored markdown-field metadata, while the dist scanner proves no downstream assembly path leaked writer tokens into user-visible HTML (`.claude/docs/validation.md`, `.claude/workflow/orchestrator/verification.md`). The synthesis should phrase them as two required gates, not primary plus backup.

Claude is also right to sharpen the scanner implementation. The plan should require deterministic HTML extraction before matching: strip `script`, `style`, `pre`, and `code`; decode entities; report file/line/column; and scan user-visible text plus any framework-owned attribute surface that intentionally carries rendered writer text. I would avoid an unbounded "all `data-*`" rule unless the implementation can identify which attributes are render-visible or writer-content-bearing, because scanning every private machine payload risks false positives unrelated to the user-facing markdown leak this issue is meant to stop.

Net decision for synthesis: no user fork remains. The merged plan should adopt an explicit `markdownFields`-style field metadata slot or equivalent typed data annotation, keep `contentArea` for intentional long-form prose styling, add the missing advisory Phase Contracts rows first, then make both source-side markdown-field verification and built-output leak scanning blocking when the runtime owner lands. That path matches the framework's workspace > blueprint > phase > skill > subroutine ownership model and its preference for deterministic verification over manual checklist trust (`.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md`, `.claude/docs/validation.md`).

## Addendum Log

- (entry) Initial Codex independent planning position authored from `planning/plan.md` plus live framework surfaces. Did not read `planning/claude.md`.
- (entry) Rebuttal addendum authored against Claude's independent planning position only. Did not read or answer Claude's rebuttal addendum.
- 2026-05-24: Rebuttal-of-rebuttal addendum authored at operator request. Read `planning/claude.md` including Claude's rebuttal addendum, rechecked the live `contentArea` contract, markdown helper rules, Check 13 allowlist, `verification-gates.json`, `dev-create-pitch` markdown absence, and the six named blueprint Phase Contracts surfaces.

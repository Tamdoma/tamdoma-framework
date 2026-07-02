# Position

The implementation phase is allowed to start, but the current `implementation/plan.md` is still a scaffold, not an execution contract. Codex's implementation position is therefore: synthesize the implementation plan before code edits, and make the first execution contract a parity-first decomposition plan that inherits the planning synthesis exactly.

The implementation should treat `.js` entrypoints and `verification-gates.json` as frozen compatibility surfaces. The live gate registry has 11 blocking `dev-build-astro` gates and still points at `scripts/verify-composition-coverage.js` and `scripts/verify-astro-architecture.js`, so implementation must split internals behind those stable paths instead of changing registered gate identity or arguments. `.claude/skills/dev-build-astro/verification-gates.json`

The runtime constraint is dual-runner, not purely Bun or purely Node. Package fixture lanes invoke the dev-build-astro scripts with `node`, while the hook gate runner spawns registered gate scripts through `process.execPath` from the posttool hook path. `package.json`; `.claude/hooks/posttool/posttool-skill.ts`

The highest-risk implementation work is the two giant verifiers. `verify-astro-architecture.js` currently owns `walkFiles`, a large `main`, self-test branches, and exported `checkHeadSlotCarrier` / `checkInlineUrlSynthesis`; `verify-composition-coverage.js` owns required-field HALTs, image-prop HALTs, N:1 source checks, TypeScript composition extraction, and its own `walkFiles`. `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`; `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`

# Recommended Direction

First rewrite `implementation/plan.md` from the synthesized planning brief into a checkpointed execution contract. The plan should name target files, frozen outputs, test lanes, and stop conditions before any code edit begins. The scaffold's "To be synthesized during I-draft" sections should not be treated as permission for opportunistic implementation.

Recommended execution order:

1. Baseline and freeze map.
   - Record all 11 registered gate ids, scripts, arguments, and timeout values from `verification-gates.json`.
   - Build a frozen-token map with byte-exact stdout fixtures, assertion-matched HALT strings, and prose-cited contract sentences.
   - Baseline the dev-build-astro package runners, `hooks:verify`, and the relevant self-test branches before moving code.

2. Decompose `verify-astro-architecture.js` first, CommonJS-first.
   - Keep the entrypoint filename and CLI behavior stable.
   - Seed `scripts/lib/` from helpers proven inside this verifier, starting with file inventory and component-map loading.
   - Move check families behind required CommonJS modules, with check numbering and verdict text frozen.
   - Split `checkHeadSlotCarrier` and `checkInlineUrlSynthesis` last, then preserve their entrypoint exports exactly.
   - Add the single-walk inventory optimization in this workstream only after before/after runtime evidence.

3. Decompose `verify-composition-coverage.js` second.
   - Split along existing fixture lanes: required section fields, canonical dataSource checks, image-prop wiring predicates, N:1 source derivation, TypeScript composition extraction, and CLI/report orchestration.
   - Preserve `SECTION_FIELD_EMPTY`, `IMAGE_PROP_*`, and `N1_SOURCE_*` strings byte-for-byte. `.claude/skills/dev-build-astro/kit/contracts.md`; `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`; `.claude/skills/dev-build-astro/subroutines/phases/image-prop-wiring.md`
   - Keep known lenient catches and heuristic TS extraction behavior unchanged; log them as deferred findings instead of "fixing" them during polish.

4. Extract shared helpers one consumer at a time.
   - Start with the two instrumented giant verifiers.
   - Leave `walkFiles` duplicates in `verify-mockup-fidelity.js`, `verify-metadata-boundary.js`, and `verify-astro-data-granularity.js` unless a later approved plan adds acceptance instruments for those gates.
   - If component-map tolerances differ between checks, keep thin named wrappers over a shared reader rather than collapsing semantics.

5. Polish prose after verifier parity is stable.
   - Sequence libraries, then `SKILL.md`, then phase subroutines.
   - Preserve contract wording and HALT-adjacent wording according to the frozen-token map.
   - Do not edit kit templates unless a byte-identity proof is attached; template-linked architecture checks and phase prose should be documented in parity notes, not patched into templates casually.
   - Carry the two known behavior forks as explicit escalations or documented divergences, not silent prose cleanup.

6. Treat TypeScript conversion as optional and evidence-gated.
   - A moved module may become TypeScript only when the Node fixture lane and the hook-spawned gate lane both prove it loads and behaves identically.
   - Otherwise keep the module CommonJS and record the no-conversion reason. This satisfies the quality-standards behavior-preserving protocol without manufacturing runtime risk. `.claude/docs/quality-standards.md`

# Risks

- The implementation plan scaffold is the main process risk: if execution starts from it directly, the implementer has no durable ordered contract for freeze maps, checkpoints, or stop conditions.
- TypeScript conversion can break either the Node package-runner lane or the hook-spawned gate lane even if one runtime passes.
- Helper extraction can accidentally normalize deliberately different component-map or file-walk tolerances.
- Byte drift can come from harmless-looking template comments, stdout formatting, assertion text, or phase prose copied into generated outputs.
- The existing silent catches and regex-based TypeScript extraction are tempting cleanup targets, but changing them would alter gate outcomes and belongs in deferred findings, not this polish leaf.
- The two prose/gate behavior forks can be made worse by tidy wording that implies enforcement the live gates do not provide.

# Simpler Alternative

The simpler acceptable alternative is to synthesize an implementation plan that performs only prose polish plus deferred findings, leaving both giant verifiers untouched. Codex does not recommend that as the main path because the synthesized planning brief explicitly chose verifier decomposition as part of the leaf's outcome, and the two oversized verifier surfaces have enough fixture coverage to support staged movement.

# Checklist

- [ ] Rewrite `implementation/plan.md` before code edits, preserving the inherited intent, non-goals, frozen contracts, and planning decision.
- [ ] Name every target surface: `verification-gates.json`, both giant verifier entrypoints, any new `scripts/lib/*` helpers, SKILL/prose files, kit contract files, and parity-note artifacts.
- [ ] Require `verification-gates.json` path/id/arg stability in the execution contract.
- [ ] Require CommonJS-first decomposition for the first helper modules.
- [ ] Require per-checkpoint runs of the affected fixture runner plus `hooks:verify`.
- [ ] Require full dev-build-astro runner family and `framework:verify`-appropriate umbrella verification at the final checkpoint.
- [ ] Require frozen-token diff checks across stdout fixtures, HALT strings, and prose-cited contract sentences.
- [ ] Require template byte comparison for any touched kit template, with "untouched" as the default.
- [ ] Require a deferred-findings ledger for silent catches, regex-vs-parser extraction, uninstrumented walker duplicates, and unresolved prose/gate behavior forks.
- [ ] Keep the implementation rebuttal pending until the peer implementation position exists.

## Rebuttal Addendum

Claude's implementation position is mostly a sharper execution version of the same plan, and I would adopt most of it into synthesis.

The strongest correction is the fresh Stage 0 inventory. Claude confirmed the live `scripts/` surface is 24 files / 7,832 lines, with `verify-astro-architecture.js` at 2,661 lines and `verify-composition-coverage.js` at 1,794 lines. That makes the planning-time counts stale enough that implementation must not copy the old cluster map mechanically. The execution plan should explicitly require re-deriving line counts, exports, self-test lanes, and cluster boundaries from the live files before the first move. `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`; `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`

I also accept Claude's firmer TypeScript default. My initial position said TS conversion was optional and evidence-gated; Claude is right that the lowest-net-complexity version is stronger: convert zero modules in this pass unless synthesis explicitly records a later exception. The dual-runtime bar still matters, but as a deferred-migration proof requirement rather than work to spend on this byte-parity leaf. `.claude/docs/quality-standards.md`; `package.json`; `.claude/hooks/posttool/posttool-skill.ts`

I agree with the five-stage structure and would merge it with Codex's checkpoint language: baseline/freeze map, architecture verifier, composition verifier, prose, final parity. Claude's stdout harness should become the concrete Stage 0 instrument, with exit code and stderr capture included so a failed gate cannot look "byte-identical" just because stdout stayed quiet. The harness should be an implementation artifact, not a production verifier.

Artifact placement is another useful sharpening. The frozen-token map, parity notes, and deferred ledger belong under this issue's `implementation/` folder, not under `.claude/skills/dev-build-astro/`, because they are execution evidence rather than shipped skill behavior. The only caveat is that nothing wired into `framework:verify` may depend on live `issues/open/**` artifacts; those issue-root files can guide the implementer and support review, but runtime gates must remain self-contained in the framework surfaces. `.claude/docs/framework-overview.md`; `.claude/docs/llm-context.md`

One synthesis nuance: Claude's "no TS conversion" should not weaken the planning decision that `.js` entrypoints and `verification-gates.json` are frozen compatibility surfaces. It should sit underneath that decision as the default module format. The implementation plan should still record the dual-runtime constraint so future work understands why TypeScript stayed deferred, not merely absent. `.claude/skills/dev-build-astro/verification-gates.json`

Net: accept Claude's fresh inventory, issue-root evidence artifacts, no-TS default, and stage structure. Keep Codex's emphasis that `implementation/plan.md` itself must be synthesized before code edits and that `I-ready`, not `I-draft`, is the execution gate. The implementation synthesis should now be straightforward rather than a real fork.

## Addendum Log

- Scaffold replaced with Codex independent implementation position after lifecycle entered I-draft; peer consultant file was not read.
- Codex implementation rebuttal addendum written against Claude's independent implementation position.

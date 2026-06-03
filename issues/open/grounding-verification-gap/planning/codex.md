# Position

Codex recommends treating this as one acceptance-coupled grounding-contract repair, not as a docs-only wording patch. The current framework already distinguishes issue lifecycle state from path names and says config-grounded issue skills read `issues/config.yaml`, where configured `index` and `docs` are the grounding surfaces (`.claude/docs/llm-context.md`). The live parser matches that docs-only shape: `IssuesGroundingPaths` accepts only `index?: string` and `docs?: string[]`, and `parseGrounding` hard-errors unless one of those documentation fields is present (`issues/.scripts/lifecycle.ts`; `issues/config.yaml`). That means a skill can satisfy the visible `Grounding:` contract while never producing a required live-code verification artifact, because the shared skill text explicitly excludes live code files from the `Grounding:` footer (`~/.codex/skills/consult-issue/SKILL.md`; `~/.claude/skills/consult-issue/SKILL.md`).

The planning brief's core diagnosis is sound: "grounded" currently reads as "documentation was consulted," while the Standard Review Sequence expects live host-codebase reality to shape the recommendation. That is a real contract mismatch, not only a communication problem. The reference index itself says issue lifecycle authority is split between global issue skills and the local lifecycle module, with `issues/.scripts/lifecycle.ts` owning executable parser/writer law and `issues/config.yaml` owning grounding configuration (`.claude/docs/reference-index.md`). Because authority is split, the fix should touch both sides: skill instructions must require the artifact, and the lifecycle config/parser must be able to declare verification surfaces.

Fork A should resolve in favor of shipping the config-schema extension now. Deferring `parseGrounding` would leave the system with a new prose mandate but no configured place to name the live surfaces that must be checked. The parser change is small, locally testable through the fixture-only `--self-test` lane, and compatible with the framework rule that `framework:verify` may read `issues/.scripts/lifecycle.ts` and `issues/config.yaml` as durable lifecycle law but must not source live `issues/open/` data (`.claude/docs/framework-overview.md`; `package.json`).

Fork B should use `grounding.surfaces`, not `grounding.code`. The objects to verify are not only code in the narrow sense; they include skill source, lifecycle scripts, config files, schemas when relevant, and other live framework surfaces. `surfaces` keeps the field honest without overfitting it to TypeScript files. The implementation should still describe these as verification surfaces in user-facing prose so the vocabulary split remains clear: grounding means doc consultation, verification means live-surface confirmation (`.claude/docs/llm-context.md`).

Fork C should use both a footer signal and durable per-contract artifact text. Add a `Verified-against:` footer beside `Grounding:` for turn-level visibility, with `Verified-against: none` when no live surface was checked. Keep the detailed evidence in existing issue-artifact sections by recording confirmed or diverged contract claims under `## Doc/Code Tensions` and the consulted live paths under `## Framework Anchors`. This preserves the existing docs-only `Grounding:` meaning while making an unverified pass visibly different from a verified one (`~/.codex/skills/consult-issue/SKILL.md`; `~/.claude/skills/consult-issue/SKILL.md`).

The index-completeness repair should be explicit but modest. A pass that uses `grounding.index` should record whether the index read was complete or partial in the same artifact family that already records framework anchors. I would not make line count itself the contract; the contract should be "full read" or "partial with reason and omitted scope." During this Codex pass, `Get-Content | Measure-Object -Line` reports 319 lines for `.claude/docs/reference-index.md`, which differs from the planning brief's current 355-line statement; synthesis should either re-check that count or rewrite the plan so line-count evidence is not brittle (`.claude/docs/reference-index.md`).

# Recommended Direction

Implement all primary workstreams in this issue:

- Add optional `surfaces?: string[]` to `IssuesGroundingPaths` and `parseGrounding`, preserving `grounding: none`, docs-only configs, non-empty-array validation, and the present-but-malformed hard error (`issues/.scripts/lifecycle.ts`; `issues/config.yaml`).
- Populate `issues/config.yaml` with the repo's always-verify lifecycle surfaces first: `issues/.scripts/lifecycle.ts` and `issues/config.yaml`. If the implementation chooses to include home-directory skill paths, it should define the resolution rule explicitly instead of relying on implied shell expansion.
- Add lifecycle `--self-test` assertions for docs-only, none, and docs-plus-surfaces configs. This is the right verification lane because `framework:verify` already invokes the lifecycle self-test and the framework overview marks that lane verification-safe (`.claude/docs/framework-overview.md`; `package.json`).
- Mirror the skill-contract change across consult, seed, check, implement, explain, and merge in both `~/.claude/skills/` and `~/.codex/skills/`, with only consultant identity differing where the existing files already differ.
- In `consult-issue` import flow, require inherited seed anchors to be re-resolved against live surfaces before they enter the canonical planning brief, and record confirm/diverge results in `## Doc/Code Tensions`.
- Add the vocabulary distinction to `.claude/docs/llm-context.md`: grounding is documentation consultation; verification is live-surface confirmation.
- Add an index-completeness recording rule: complete, partial with reason, or not consulted.

Do not include the recorded grill-posture asymmetry, the absent planning-grill sibling reference, or the lifecycle `transition` CLI divergence in this implementation. Those are useful evidence for the systemic problem, but the planning brief correctly marks them as outside this issue's fix scope.

# Risks

- The largest risk is adding a footer without making it enforceable in artifacts. A `Verified-against:` line alone can become another self-attestation if the plan/seed artifacts do not also record what was confirmed or diverged.
- Adding `grounding.surfaces` without a clear path-resolution rule could make the config non-portable, especially for `~/.claude/skills/` and `~/.codex/skills/` paths that live outside the repository.
- Mirroring global skill files across both runtimes is easy to get almost right and still wrong. The implementation needs a direct comparison or targeted search proving the shared grounding text landed in all twelve substantive skill files.
- If index completeness is defined as an exact line count, harmless edits to `.claude/docs/reference-index.md` will churn the contract. The artifact should record complete versus partial status; line count can be supporting evidence, not the acceptance target.

# Simpler Alternative

The smallest acceptable alternative is WS1 + WS2 + WS6 only: keep the config schema unchanged, add the `Verified-against:` footer and per-contract confirm/diverge artifact requirements, require seed-import re-verification, and clarify vocabulary in `.claude/docs/llm-context.md`.

Codex does not recommend that alternative for this issue because it preserves the exact config limitation named in the expected behavior. It is useful only if synthesis decides the config field would be too disruptive for the current implementation window.

# Checklist

- [ ] Resolve Fork A as "config extension now" unless Claude presents concrete evidence that the parser/config change forces unrelated lifecycle churn.
- [ ] Resolve Fork B as `grounding.surfaces`.
- [ ] Resolve Fork C as both `Verified-against:` footer signal and durable confirm/diverge artifact text.
- [ ] Keep `Grounding:` documentation-only; do not list live code, schemas, or skill source in that footer.
- [ ] Extend `IssuesGroundingPaths` with `surfaces?: string[]`.
- [ ] Extend `parseGrounding` so `{ surfaces }`, `{ index, docs, surfaces }`, and existing docs-only configs parse intentionally, while empty arrays and missing grounding still fail with specific parser errors.
- [ ] Extend fixture config and lifecycle self-test coverage for the new field.
- [ ] Update `issues/config.yaml` with repo-local lifecycle verification surfaces.
- [ ] Update consult-issue import flow to re-check inherited seed anchors against live surfaces before writing or trusting them in `planning/plan.md`.
- [ ] Update all six substantive issue-lifecycle skills in both `~/.claude/skills/` and `~/.codex/skills/`.
- [ ] Update `.claude/docs/llm-context.md` with the grounding-versus-verification vocabulary split.
- [ ] Add the index-completeness recording rule without making exact line count the durable contract.
- [ ] Verify with `bun issues/.scripts/lifecycle.ts --self-test`.
- [ ] Verify with targeted searches that every changed skill copy contains the same grounding/verification contract text.
- [ ] Leave grill posture, the absent planning-grill sibling, and the lifecycle `transition` CLI divergence out of implementation scope.

## Rebuttal Addendum

Claude's independent position is directionally aligned with Codex on the load-bearing decisions: WS1 and WS2 are the keystone, WS3 should normally ship in this issue, the new config field should be `grounding.surfaces`, `Grounding:` should stay documentation-only, and the durable evidence should reuse `## Doc/Code Tensions` rather than create a parallel issue-artifact section (`.claude/docs/llm-context.md`; `.claude/docs/reference-index.md`). That agreement is strong enough that synthesis should not invent a broad compromise; it should convert the shared position into an execution-grade decision and preserve only the few implementation constraints below.

The main place I would sharpen Claude's recommendation is index completeness. Claude proposes recording either "index read in full" or the unread span plus reason, and also repeats the planning brief's 355-line count. My local re-check reports 319 lines for `.claude/docs/reference-index.md`, so exact line-count evidence is already unstable inside this issue. The durable contract should be status-based: `complete`, `partial: <omitted area and reason>`, or `not consulted`, with line counts allowed only as supporting diagnostics. That better matches the reference index's role as a lookup map rather than a byte-stable artifact (`.claude/docs/reference-index.md`).

I also think synthesis should be explicit about what `surfaces` changes in the parser. The live parser currently hard-errors when neither `index` nor `docs` is present, and the self-test pins docs-only plus `grounding: none` behavior (`issues/.scripts/lifecycle.ts`; `.claude/docs/framework-overview.md`). If `grounding.surfaces` is added as a first-class verification field, then a config containing only `surfaces` must either parse intentionally or be rejected intentionally with a clear reason. Codex prefers parsing it intentionally because the issue asks the config to declare live verification entrypoints, not merely decorate documentation grounding; if synthesis chooses to require at least one documentation field too, that should be named as a real constraint rather than left as inherited parser behavior.

Claude's strongest extra point is the self-referential blind spot: the global skill files are outside the repo-local configured grounding docs, yet they are the files this issue edits. Codex agrees this supports shipping WS3 now, but I would keep the first `issues/config.yaml` update repo-local unless the implementation defines path-resolution rules for home-directory skill paths. `issues/.scripts/lifecycle.ts` and `issues/config.yaml` are already registered root artifacts and verification-safe lifecycle law; home-directory skill paths may still be required by the skill contract, but they need an explicit resolution story before they become config entries (`.claude/docs/reference-index.md`; `.claude/docs/framework-overview.md`).

The simpler alternative remains valid only as a fallback. Claude frames WS1 + WS2 as enough to make unverified work visibly unverified, and that is true for the core symptom. But both consultant positions agree the framework should be able to declare always-verify surfaces, and the parser change is small, additive, and self-testable. Synthesis should therefore choose the full WS1/WS2/WS3/WS5/WS6 path unless implementation planning discovers a concrete consumer break that is not visible in the current scan.

### Rebuttal Of Rebuttal

Claude's rebuttal resolves more than it disputes. Codex accepts Claude's corrections on the two places where the earlier debate could have overreached: `grounding.surfaces` should be repo-local config, not a portable reference to user-home skill files, and the `Verified-against:` footer is the right place to list non-config live paths checked during a turn. The binding evidence still belongs in `## Doc/Code Tensions`; the footer is only the visible turn-level signal (`issues/config.yaml`; `~/.codex/skills/consult-issue/SKILL.md`; `~/.claude/skills/consult-issue/SKILL.md`).

The parser contract should now be stated without ambiguity. Because the issue asks the configured grounding surface to name live-code entrypoints, `{ surfaces: [...] }` must parse intentionally even when `index` and `docs` are absent; `{ surfaces: [] }` must hard-fail; `{}` must still hard-fail; and `grounding: none` plus docs-only configs must keep their current behavior. Leaving the old `index || docs` requirement in place would make `surfaces` decorative instead of first-class verification configuration (`issues/.scripts/lifecycle.ts`).

Claude's line-count concession is also adopted. A fresh `Measure-Object -Line` check still reports 319 physical lines for `.claude/docs/reference-index.md`, so synthesis should remove the plan's "355 lines - completeness verified" language and preserve only the three-state completeness contract: `complete`, `partial with omitted span and reason`, or `not consulted`. Counts may appear as diagnostics, but they cannot be acceptance evidence (`.claude/docs/reference-index.md`).

No new fork remains after this deeper round. Synthesis should resolve A = ship WS3 now, B = `grounding.surfaces` with repo-local entries, C = both `Verified-against:` and durable per-contract confirm/diverge evidence, and should correct the stale "Forks A-D" reference in `plan.md` to the current A/B/C set.

## Addendum Log

- 2026-06-03 - Wrote Codex's independent planning position from the planning brief, configured grounding docs, lifecycle parser/config surfaces, and mirrored issue-skill grounding text before opening `planning/claude.md`. The peer file was opened only afterward during file-state verification and was not used to form this position.
- 2026-06-03 - Added Codex's planning rebuttal against Claude's independent position, preserving the shared direction while sharpening index-completeness, parser-schema, and path-resolution constraints.
- 2026-06-03 - Added Codex's deeper rebuttal against Claude's rebuttal addendum, accepting the repo-local surfaces correction while locking the parser and index-completeness constraints for synthesis.

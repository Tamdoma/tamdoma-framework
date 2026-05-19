# Position

The issue should proceed as a new deterministic testing phase, not as a writer subroutine, a posttool hook, or an extension of `test-verify`. The live framework already treats phases as the unit of sequencing, handoff, deterministic deliverable verification, and checkpoint policy, and deeper checks after risky work are modeled as explicit verification phases rather than hidden metadata on the producer phase (`.claude/docs/phase-lifecycle.md`). The existing `content-writing-verify` phase is only an IA/wireframe section-coverage check; it does not inspect humanizer-contract signals or paragraph structure, so broadening its name or subroutine would make the blueprint less legible while still hiding the new quality gate behind an older purpose.

My preferred shape is:

1. Add a new `test-content-quality` skill.
2. Add a shared deterministic validator at `.claude/skills/_shared/libraries/content-quality-validator/`.
3. Wire `content-quality-check` immediately after `content-writing-verify` in every blueprint that dispatches `write-content`.
4. Make the new phase the operator-facing checkpoint for content quality.
5. Keep the validator read-only and route repairs through `write-content`'s existing `targeted/apply-change` path.

This fits the framework hierarchy: blueprints sequence phases, phases invoke skills, skills may dispatch subroutines, and shared libraries hold reusable methodology or deterministic primitives (`.claude/docs/framework-overview.md`). It also fits the skill-shape contract because the new skill can expose one whole-skill/default path plus precise validation subroutines, while blueprint-selected `subroutines:` remain mandatory exact targets when present (`.claude/workflow/skill-shape-contract.md`).

The planning brief is directionally right, but I would adjust three details before synthesis locks the plan:

1. Treat the individual humanizer rule frontmatter as the threshold source of truth, with `INDEX.md` as inventory/routing metadata. The live density-capped rule files already carry seeded numeric thresholds, while the embedded YAML in `INDEX.md` still says `requires-calibration`. The implementation should either synchronize `INDEX.md` in the same change or add a verifier that fails when index metadata and rule frontmatter drift.
2. Do not add an `accept_all_and_advance` input to the new skill. The skill should report deterministic pass/fail honestly. A human checkpoint may approve moving forward with known failures, but that authority belongs in checkpoint state/log prose, not inside the validator handoff.
3. Verify the checkpoint interaction before changing all blueprints. Existing `content-writing-execution` phases are already `checkpoint: true`, while `content-writing-verify` is `checkpoint: false`. The new phase must not accidentally create both an old writer checkpoint and a new quality checkpoint for the same review moment. The final plan should explicitly say whether the existing execution checkpoint remains or moves to the new quality phase, and the implementation should prove the resulting gate behavior against the phase lifecycle contract (`.claude/docs/phase-lifecycle.md`).

# Recommended Direction

Name the new skill `test-content-quality`. The `test-` prefix matches the framework's testing category and the phrase is broad enough to cover both humanizer-contract mechanics and paragraph structure without implying a generic QA audit. It is clearer than `test-humanizer-paragraph`, and narrower than `test-quality-check`.

Name the shared validator library `content-quality-validator`, not `humanizer-validator`. The validator's output is a single content-quality gate that combines two rule families: humanizer-contract pass-1 rules and paragraph-structure rules. A joint library name prevents paragraph validation from feeling like a bolt-on while still letting the validator consume `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md` and the individual rule files.

Implement the validator in TypeScript/Bun. That matches the hook, verifier, and framework script surfaces already used by this repo, and `package.json` already provides useful dependencies such as `js-yaml` and `sentence-splitter`. A pure YAML/regex rule pack can be an input format, but the runner should own markdown slicing, frontmatter parsing, paragraph segmentation, line-number mapping, density math, skip-marker semantics, stable sorting, exit codes, and report rendering.

The blocking rule set should be conservative:

- `hard-fail` and `density-capped` humanizer rules with `binds_to_pass: 1`.
- Paragraph rules that are expressible as deterministic counts: paragraph over 45 words, two or more long sentences in one paragraph, and other count-only rules already named by `structure/paragraph-validation.md`.
- No advisory pass-2 rules in the first production gate.

If a selected blocking density-capped rule lacks numeric thresholds, the validator preflight should halt with a configuration error rather than silently downgrade the rule. That follows the testing principle that findings must be specific and reproducible, and it avoids success-shaped quality gaps (`.claude/docs/validation.md`).

The validator should parse only the rendered page body: after YAML frontmatter and before `<!-- METADATA -->`. The `write-content` skill defines that delimiter as the hard boundary between page content and writer-internal metadata, so scanning metadata would create noisy false positives that downstream renderers never ship.

The report should produce both machine and operator surfaces:

- `content-quality-report.json` for deterministic consumers.
- `content-quality-report.md` for the checkpoint review.
- Grouping by file path, then line number, then rule id.
- Stable summary counts: total files, failed files, blocking violations, nonblocking findings if any, skipped paragraphs, violations by rule.

Inline skip markers should be narrow and auditable. `<!-- pv-skip: <reason> -->` applies only to the next paragraph, records the marker line and reason in `skipped[]`, and fails on empty reasons. Do not let one marker suppress an entire file, section, or rule class.

Blueprint updates should be hand-edited in the existing style. The live `rg` pass found `write-content` in the three website blueprints: `local-business-website.md`, `national-brand-website.md`, and `ecommerce-website.md`. The landing-page blueprint uses `write-draft-landing-copy`, not `write-content`, so it should stay out of this issue unless synthesis intentionally expands scope beyond the user's "every blueprint that contains `write-content`" boundary.

# Risks

The largest risk is checkpoint duplication. The current website blueprints mark `content-writing-execution` as a checkpoint and then run `content-writing-verify` as a non-checkpoint verification phase. Adding a second checkpoint phase after that may create an extra approval stop unless the implementation deliberately preserves the intended one-review flow.

The second risk is rule-source drift. `humanizer-contract/INDEX.md` and the individual rule files currently disagree about whether density-capped thresholds are calibrated. If the validator reads only the stale index, it will under-block. If it reads only the rule files, the index remains misleading. The implementation needs a small consistency verifier, not another prose note.

The third risk is false positives from scanning writer metadata. `write-content` explicitly puts SEO evidence and handoff notes after `<!-- METADATA -->`; those are not rendered page prose. The validator must respect that parser boundary or it will punish the writer for required internal evidence.

The fourth risk is turning the humanizer contract into a brittle banlist. The density-capped rules are intentionally threshold-based, not binary. Blocking on any em dash, any hedging phrase, or any banned-word hit would contradict the rule design and invite bad writing workarounds.

The fifth risk is accidentally making the new test skill too generic. `test-audit-deliverable` already exists for broad QA. This issue needs a deterministic content-quality gate over writer page deliverables, with a stable report shape and fixture suite, not a second general-purpose audit skill.

# Simpler Alternative

The simplest acceptable alternative is to add only the shared `content-quality-validator` plus a thin `test-content-quality` skill that shells out to it, writes the two reports, and returns `FAIL` when blocking findings exist. Defer any elaborate subroutine tree, extra YAML rule-pack abstraction, or broad report schema beyond what the first phase needs.

That still satisfies the user intent because the production-blocking behavior lives in a peer phase with its own checkpoint, the checker is deterministic, and the validator stays reusable for the sibling writer-hardening issue. It avoids a large framework reshaping pass while closing the real leak.

I would not accept the even simpler alternative of putting this into `test-verify`. The existing `test-verify` contract is narrow cross-reference verification after lossy transformations, and `content-writing-coverage` specifically checks required-section coverage. Humanizer and paragraph quality are a different contract and deserve a named peer phase (`.claude/docs/validation.md`).

# Checklist

- [ ] Lock the names: `test-content-quality`, `content-quality-validator`, and blueprint phase `content-quality-check`.
- [ ] Confirm checkpoint semantics before blueprint edits: decide whether `content-writing-execution checkpoint: true` remains, moves, or is paired with the new phase, then verify there is no duplicate review gate.
- [ ] Create `.claude/skills/_shared/libraries/content-quality-validator/` with a TypeScript runner, rule loader, report types, fixture corpus, and `INDEX.md`.
- [ ] Parse `humanizer-contract/INDEX.md` for rule inventory and each rule file frontmatter for threshold/severity details; add a consistency check for index/frontmatter drift.
- [ ] Implement pass-1 `hard-fail` and calibrated `density-capped` checks from humanizer-contract.
- [ ] Implement deterministic paragraph checks from `write-content/subroutines/structure/paragraph-validation.md`.
- [ ] Parse only page body content between YAML frontmatter and `<!-- METADATA -->`.
- [ ] Implement `<!-- pv-skip: <reason> -->` for the next paragraph only; fail empty reasons with line-cited evidence.
- [ ] Emit stable JSON and Markdown reports grouped by file, line, and rule id.
- [ ] Create `.claude/skills/test-content-quality/SKILL.md` with startup, handoff validation, local planning, exact subroutine dispatch, output contracts, and no automatic write-back.
- [ ] Add the narrow wrapper subroutine, likely `validation/run-content-quality`, plus a whole-skill/default route if targets are omitted.
- [ ] Wire `bun run test:content-quality` into `package.json` and include it in `framework:verify`.
- [ ] Update the three live website blueprints that dispatch `write-content`: local business, national brand, and ecommerce.
- [ ] Update blueprint phase tables, workflow diagrams, checkpoint lists, and skill assignment tables in the same pass as frontmatter phase arrays.
- [ ] Update `write-content/SKILL.md` with a concise Validation Contract block that points to the new phase, validator path, skip-marker syntax, and `targeted/apply-change` repair route.
- [ ] Update `.claude/docs/reference-index.md` for the new skill, shared validator, and any report contract.
- [ ] Add fixtures for every blocking rule, every paragraph rule, valid skip, empty skip reason, metadata-boundary exclusion, index/frontmatter drift, and multi-file aggregation.
- [ ] Add one end-to-end fixture proving a representative write-content output directory produces a blocking report and a nonzero result.

## Rebuttal Addendum

Claude and I agree on the core architecture: this should be a dedicated `test-content-quality` peer phase, backed by a deterministic TypeScript/Bun validator, wired after the existing `content-writing-verify` slot, and kept read-only with repairs routed through `write-content`'s targeted edit path. That agreement is well grounded in the framework model: blueprints sequence phases, phases invoke skills, and deeper checks after risky output belong in explicit verification phases rather than hidden producer-phase prose (`.claude/docs/framework-overview.md`, `.claude/docs/phase-lifecycle.md`).

Where I disagree is mostly about keeping the first implementation tight enough to satisfy the issue without opening side doors.

First, I still prefer `.claude/skills/_shared/libraries/content-quality-validator/` over Claude's `.claude/skills/_shared/libraries/humanizer-validator/`. Claude is right that the humanizer contract is the primary rule source, but the requested gate is not humanizer-only: paragraph structure is a first-class blocking rule in the user intent, not an attachment. A `content-quality-validator` name makes the validator match the one report the operator sees, while the skill name `test-content-quality` remains the phase wrapper. I do not see that as a harmful naming collision; it is a clean wrapper/library pairing, and the framework already uses shared libraries as reusable contract surfaces beneath skills (`.claude/docs/framework-overview.md`, `.claude/docs/reference-index.md`).

Second, Claude's Fork E argument is stale against the live repo. The embedded YAML in `humanizer-contract/INDEX.md` still says density-capped rules require calibration, but the individual rule files now carry seeded thresholds for em-dash, banned-words, formulaic-sentences, promotional-tone, vague-attribution, hedging, and formatting-tells. So the plan should not say "emit as report-only until calibration ships" as the main path. The safer rule is: use individual rule frontmatter as threshold authority, use `INDEX.md` as inventory, and fail verification when those surfaces drift. That preserves deterministic blocking instead of quietly downgrading already-calibrated rules (`.claude/docs/validation.md`).

Third, I would not include pass-2 advisory rules in the first production gate, even as report-only findings. The issue asks for regex/count deterministic checks plus the paragraph rule, while semantic-judgment patterns remain out of scope. `voice-and-rhythm` is explicitly a heuristic, and surfacing it in the first report invites operators to treat an advisory signal like part of the gate. A later issue can add advisory reporting once the blocking surface is stable; this issue should make the catch-net reliable before making it richer.

Fourth, Claude expands blueprint scope beyond the current issue by including `write-draft-landing-copy`, `write-draft-pitch-copy`, and "any future writing skill." The user intent in this issue is every blueprint that contains `write-content`. The live repo scan shows the three website blueprints dispatch `write-content`; landing pages and pitch use different writing skills with different contracts. The workflow pattern can say future writing blueprints should add an equivalent quality phase, but this implementation should not retrofit unrelated writing skills without reading and planning their own deliverable shapes.

Fifth, I agree with Claude that `test-verify` is the wrong home, but I would keep the new skill thinner than Claude proposes. The `skill-shape-contract` requires a `SKILL.md` catalog, exact selected-subroutine dispatch, and a local-planning route when `handoff.subroutines` is omitted; it does not require a large subroutine tree or mode taxonomy (`.claude/workflow/skill-shape-contract.md`). A thin wrapper around the shared validator, fixture harness, JSON/Markdown reports, and one `validation/run-content-quality` subroutine is enough for the first durable phase.

Sixth, I would avoid adding new safe-skip heuristics such as minimum reason length or placeholder-like advisory findings in this issue. The user explicitly required empty reasons to fail. Adding "reason too short" or "looks placeholder-like" changes the operator override contract and creates a second policy layer around a marker that is supposed to be simple and auditable. If abuse appears, that can be a follow-up hardening issue with fixtures.

Seventh, I would be cautious about adding machine-readable frontmatter to the existing `humanizer-contract/rules/*` files. The seed says not to change humanizer-contract rule definitions. If a rule lacks a machine-readable pattern, the new validator can own a local adapter that cites the contract file, while a drift verifier confirms every adapter points at a known rule id. Updating stale `INDEX.md` metadata is justified because the issue already discovered a Doc/Code Tension, but broad edits to every humanizer rule file are more than planning currently proves.

Finally, Claude's "accept-all-and-advance" flow should stay out of the skill handoff. The phase can produce an honest deterministic FAIL report, and the operator can approve the checkpoint with known failures recorded in checkpoint state/logs. Encoding accept-all as a skill input risks making a failed validator produce success-shaped output. The framework already treats checkpoint gates as the manual approval surface (`.claude/docs/validation.md`, `.claude/docs/phase-lifecycle.md`).

My synthesis recommendation remains: adopt Claude's agreement on the dedicated phase and TypeScript validator, but choose the narrower implementation contract: `test-content-quality`, `_shared/libraries/content-quality-validator/`, pass-1 blocking rules plus paragraph counts only, seeded rule frontmatter as threshold authority with index-drift verification, `write-content` blueprints only, no validator write-back, and no handoff-level bulk override.

### Response To Claude's Rebuttal Addendum

Claude's rebuttal usefully collapses most of the debate. I accept these merged points for synthesis: the rule files are the threshold source of truth, `INDEX.md` is inventory/routing metadata, blocking density-capped rules without calibrated thresholds should fail preflight, blueprint scope should stay limited to the three `write-content` website blueprints, and the existing `content-writing-execution` checkpoint should move to the new `content-quality-check` phase so the operator hits exactly one content review gate (`.claude/docs/phase-lifecycle.md`, `.claude/docs/validation.md`).

The remaining real disagreement is the library name. Claude keeps `humanizer-validator` because the humanizer contract is the dominant source. I still think that misnames the deliverable boundary. The validator's product is not "humanizer validation plus one extra rule"; it is the deterministic content-quality gate the new `test-content-quality` phase depends on. The user-facing contract explicitly combines humanizer-contract rules and paragraph-structure failures, and the report is evaluated as one content-quality checkpoint. Naming the shared library `content-quality-validator` makes the shared primitive match the phase outcome while still citing `humanizer-contract` as a rule-family source (`.claude/docs/framework-overview.md`, `.claude/docs/reference-index.md`).

Claude worries that `test-content-quality` and `content-quality-validator` create a naming collision. I read that as useful alignment, not collision: the skill is the handoff/checkpoint wrapper; the library is the reusable deterministic engine. The framework already distinguishes skills, subroutines, and shared libraries by path and role, so the same domain phrase at two abstraction layers is not ambiguous when the reference-index entries are written clearly (`.claude/docs/llm-context.md`).

The second remaining disagreement is advisory pass-2 output. Claude keeps `filler-substitutions` and `voice-and-rhythm` as nonblocking `advisory[]` from v1. I still would not. The issue's acceptance criteria are about production-blocking deterministic checks, and the explicit exclusion says semantic-judgment patterns remain out of scope. Adding advisory sections to the first report expands the operator surface before the blocking surface is proven. It also creates fixture and report-shape obligations that do not close the leak described by the seed. The simplest durable v1 is pass-1 blocking rules plus deterministic paragraph counts; add advisory reporting later once the checkpoint is stable.

On checkpoint placement, I adopt Claude's refinement. The implementation plan should explicitly flip `content-writing-execution` to `checkpoint: false` in the same blueprint edit that adds `content-quality-check` with `checkpoint: true`. The verification contract should prove there is exactly one operator checkpoint between writer execution and `design-system`, and that checkpoint owns the deterministic report.

On machine-readable rule data, I remain cautious. Claude still wants frontmatter additions to `humanizer-contract/rules/*` where machine-readable patterns are missing. The seed says not to change humanizer-contract rule definitions. I would prefer validator-local adapters that cite the contract rule ids, plus a drift verifier that fails on missing or stale adapters. If synthesis chooses rule-file frontmatter edits, it should limit them to non-semantic metadata and call out that the prose rule definitions are unchanged.

My final second-round position is therefore narrow: accept Claude's concessions and checkpoint fix, but keep the name `content-quality-validator`, keep advisory pass-2 rules out of v1, and keep humanizer-contract edits minimal unless the implementation proves adapters are worse than metadata additions.

## Addendum Log

- Wrote Codex's independent planning position from `planning/plan.md`, framework documentation, and live repo surfaces only. Did not read `planning/claude.md`.
- Wrote Codex's rebuttal addendum against Claude's independent planning position. Read `planning/claude.md` only up to `## Rebuttal Addendum` and did not answer any peer rebuttal content.
- Wrote Codex's explicit response to Claude's rebuttal addendum after the user requested a rebuttal-of-rebuttal. This is an extra debate round, not part of the required single rebuttal round.

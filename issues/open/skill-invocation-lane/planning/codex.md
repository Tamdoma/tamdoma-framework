# Position

The sharpened brief identifies the right root cause and the right repair layer. A composed skill currently tells an executor *which skill* to run without telling it *how* to cross that boundary; `admin-factory-update` is the clearest example because its merge-owner step says `Run admin-fetchmerge` while preserving ownership in that sibling skill. (`.claude/skills/admin-factory-update/SKILL.md:49`)

The framework cannot rely on the existing PreToolUse rule to repair this mistake. The canonical invoke runbook currently claims that the rule blocks native `Skill` calls, but the same runbook separately records that a `disable-model-invocation` rejection can happen before recovery and then requires handoff drafting plus `Agent` delegation. (`.claude/workflow/orchestrator/invoke-contract.md#Scope`; `.claude/workflow/orchestrator/invoke-contract.md#Step-6-Spawn`) The rule itself only receives a `Skill` invocation, resolves its name through the registry, and blocks registered names; it has no earlier interception mechanism. (`.claude/hooks/infrastructure/enforcement/rules/skill-invocation-non-canonical.ts#rule`) The plan should therefore treat skill-body guidance as the primary prevention mechanism and the rule as a conditional backstop.

I support the five operator-set decisions, with two implementation clarifications:

1. The scanner must recognize a bounded grammar, not claim to understand arbitrary English. It should resolve backticked tokens against discovered registered skills, recognize an explicit directive-verb set, and require the canonical sentence immediately after the directive statement. This fits the scanner's existing `check*` composition model and repository-wide skill discovery. (`.claude/hooks/scripts/scan-skill-shape.ts#scanRepo`)
2. Intentional teaching examples should be written in compliant form rather than exempted if at all possible. The current tracker is keyed by skill and feeds classification for all findings on that skill, so using it as a narrow exemption may weaken unrelated checks unless its semantics are changed. (`.claude/hooks/scripts/scan-skill-shape.ts#parseTrackerTable`; `.claude/hooks/scripts/scan-skill-shape.ts#scanRepo`)

# Recommended Direction

Proceed with the plan's layered repair:

- Add a cross-skill directive clause to `skill-shape-contract.md`, adjacent to its existing delegation boundary and canonical `Agent`-lane contract. That document already says skills cannot orchestrate by spawning sibling workers themselves and identifies `Agent` as the framework-owned worker lane, making it the correct normative home. (`.claude/workflow/skill-shape-contract.md#Composition-vs-Orchestration-Boundary`)
- Define one exact canonical sentence there and reproduce it immediately after each directive. “Single authoritative definition” should mean the contract owns the wording and semantics; copied occurrences are conformance instances, not competing definitions.
- Repair all registered `SKILL.md` directive sites, not only the six known examples. Keep subroutine markdown excluded as the operator decided.
- Extend `scan-skill-shape.ts` rather than add another scanner. `skills:scan` already runs in `framework:verify:core`, so this provides the required merge gate without changing package wiring. (`package.json#scripts`)
- Correct both overbroad statements in `invoke-contract.md` and the rule header. Preserve the rule implementation and its priority because it remains valid for any registered invocation that actually reaches PreToolUse. (`.claude/workflow/orchestrator/invoke-contract.md#Scope`; `.claude/workflow/orchestrator/invoke-contract.md#Step-6-Spawn`; `.claude/hooks/infrastructure/enforcement/rules/skill-invocation-non-canonical.ts#rule`)
- Add the same authoring requirement to `_template/SKILL.md` and the `meta-create-skill` templates. Those templates retain `disable-model-invocation: true` but currently provide no sibling-skill lane instruction. (`.claude/skills/_template/SKILL.md`; `.claude/skills/meta-create-skill/kit/skill-template.md`; `.claude/skills/meta-create-skill/kit/partitioned-skill-template.md`; `.claude/skills/meta-create-skill/kit/orchestration.md`)
- Keep the real `admin-factory-update` observation as a merge-readiness gate. Static checks prove the required prose exists; they do not prove an executor follows it in the real composed context.

For the scanner, “immediately after” should be represented structurally: the canonical sentence must be the next non-empty prose unit after the directive, with table-cell directives requiring the sentence in the same cell or a contract-defined adjacent cell form. This avoids an implementation that passes merely because the boilerplate appears somewhere later in the file.

# Risks

1. **Detection overclaim.** A regex cannot reliably identify every possible natural-language directive. The contract and test fixtures must publish the recognized directive grammar so “full sweep” means all registered-skill references matching that grammar, plus a manual review of remaining registered-name references.
2. **Broad tracker exemptions.** The scanner's tracker maps one row to a skill before classifying its findings, so an exemption introduced for an example could suppress more than the new finding kind. (`.claude/hooks/scripts/scan-skill-shape.ts#scanRepo`) Prefer compliant examples; alter tracker granularity only if implementation proves it is necessary and can preserve existing semantics.
3. **False compliance through distant boilerplate.** Exact-string matching alone is insufficient. Adjacency must be tested for plain paragraphs, list items, and table cells.
4. **Template self-triggering.** Authoring guidance may quote the anti-pattern and become a scanner finding. Template examples should include the canonical sentence rather than demonstrate a bare directive.
5. **Verification sequencing.** The live factory-update run may mutate framework state and depends on an actual upstream update context. It should remain an operator-recorded check gate, not be folded into automated verification.
6. **Documentation drift.** The reference index currently describes `skill-shape-contract.md` and `invoke-contract.md` at the correct subject level, but implementation must spot-check rows after their responsibilities change. (`.claude/docs/reference-index.md` rows for `.claude/workflow/skill-shape-contract.md` and `.claude/workflow/orchestrator/invoke-contract.md`)

# Simpler Alternative

The smallest safe alternative is prose-only repair: annotate known directives and correct the inaccurate reachability text. I do not recommend it because it has no deterministic regression barrier and does not protect newly generated skills.

A frontmatter `invokes:` declaration is also simpler to scan but does not solve the observed decision point: the executor encounters the body directive while choosing a tool. Keeping the lane sentence beside that directive is therefore the lowest-complexity solution that addresses both human/model routing and verification.

# Checklist

- [ ] Place the normative clause beside the existing composition/orchestration and `Agent`-lane contract.
- [ ] Finalize one exact sentence that names `handoff-resolver.ts`, the handoff artifact, and `Agent`, and states native `Skill` invocation is non-canonical or rejected by design.
- [ ] Define directive grammar, adjacency, paragraph/list/table behavior, and registered-name resolution before implementing the check.
- [ ] Sweep all registered `SKILL.md` bodies and separately inspect every remaining backticked registered-skill reference that the grammar does not classify.
- [ ] Preserve each composed skill's existing ownership and halt semantics while adding only lane wording.
- [ ] Add scanner fixtures for bare, exact, paraphrased, distant, mid-sentence, list, table, and non-skill-token cases.
- [ ] Avoid tracker exemptions unless a compliant example is impossible; if tracker changes are required, prove exemptions are finding-kind-specific and preserve all existing classifications.
- [ ] Correct reachability prose without weakening the native-`Skill` prohibition or the no-inline-recovery rule.
- [ ] Update authoring templates and ensure their examples pass the new check.
- [ ] Run `skills:scan`, scanner fixtures, hooks verification, docs drift audit, and `framework:verify:core`.
- [ ] Record the final directive count and the real `admin-factory-update` first-attempt lane observation before merge approval.

## Rebuttal Addendum

Claude found a blocking defect in the brief, and I accept the core correction. A newly added non-`size` finding would currently be routed to `shape_findings`, while `toExitCode` ignores that array; therefore the check described in the plan would report a bare directive but still let `skills:scan` exit successfully. (`.claude/hooks/scripts/scan-skill-shape.ts#isShapeFinding`; `.claude/hooks/scripts/scan-skill-shape.ts#classifyFindings`; `.claude/hooks/scripts/scan-skill-shape.ts#toExitCode`) The synthesis must amend Workstream D and the preservation constraint so the new finding is explicitly blocking while all six legacy shape kinds retain their current report-only behavior. An exit-code fixture is mandatory, not optional.

I also accept Claude's tracker correction. Normal `skills:scan` supplies no `--tracker`, so an operator-supplied tracker row cannot serve as a committed verify-suite allowlist. (`package.json#scripts`; `.claude/hooks/scripts/scan-skill-shape.ts#scanRepo`) `_template` and `_shared` are excluded from skill discovery, and kit markdown is outside a check that reads only `skill.content`; therefore template guidance does not itself require an exemption. (`.claude/hooks/scripts/scan-skill-shape.ts#findSkillDirs`; `.claude/hooks/scripts/scan-skill-shape.ts#Skill`) The plan should replace the tracker deliverable with “no exemption required” unless implementation discovers a genuine directive example in a registered `SKILL.md` body.

Two refinements to Claude's proposed repair are needed:

1. The scanner should make the new kind blocking deliberately, not accidentally rely on “all future kinds block.” An explicit legacy-shape allowlist is acceptable because it preserves current behavior, but fixtures should pin each existing kind's classification and the new kind's exit code. TypeScript cannot automatically prove at runtime that a string array exhausts a compile-time union without adding a typed construction; implementation should use a compile-time exhaustive typed map or equivalent rather than promise a fixture that introspects the union.
2. Claude overstates the existing fence primitive. `checkSingularResidue` tracks fences, but it does **not** skip their contents generally: it still tests `singularHandoffPattern` on every non-fence line and uses fence state only for YAML/JSON `subroutine:` keys. (`.claude/hooks/scripts/scan-skill-shape.ts#checkSingularResidue`) Fence exclusion for cross-skill examples is still sensible, but it is new behavior, not a helper that already exists and merely needs extraction. The implementation should add one small, well-named markdown-line iterator or fence predicate only if both checks can share identical semantics; it should not reshape `checkSingularResidue` and risk changing its current detection contract merely to satisfy DRY.

Claude's static `skillNames` recommendation is stronger than my earlier generic registry wording. `scanRepo` already constructs the discovered-name set, and neighboring checks already receive discovered context as arguments, so `checkCrossSkillLane(skill, skillNames, root)` avoids a runtime registry dependency while reusing live scanner discovery. (`.claude/hooks/scripts/scan-skill-shape.ts#scanRepo`; `.claude/hooks/scripts/scan-skill-shape.ts#checkCatalogPresence`; `.claude/hooks/scripts/scan-skill-shape.ts#checkIdSurjection`)

I agree that descriptive prose must be a negative fixture. The live sentence “`admin-fetchmerge` owns and invokes `admin-pre-update-check`” describes ownership rather than instructing the current executor, whereas “Run `admin-fetchmerge`” is the actual directive. (`.claude/skills/admin-factory-update/SKILL.md#2-Blocking-pre-update-policy-fetchmerge-owned`; `.claude/skills/admin-factory-update/SKILL.md#3-Fetch-and-merge-connector-owned-transaction`) The scanner's grammar must preserve that distinction and must prove adjacency across paragraphs, lists, and tables.

Finally, Claude is right that the contract text needs reconciliation. Its current scope says it does not update templates or scanner behavior, and its deferral section assigns those surfaces to earlier numbered issues; adding a scanner-enforced cross-skill clause without updating those statements would create an internal contradiction. (`.claude/workflow/skill-shape-contract.md#Purpose-and-Scope`; `.claude/workflow/skill-shape-contract.md#What-This-Contract-Does-Not-Govern`) Synthesis should require a narrow current-state rewrite of those passages and a new frozen citation anchor. The duplicate `Agent(` finding in `checkLeafStatic` is confirmed but remains out of scope. (`.claude/hooks/scripts/scan-skill-shape.ts#checkLeafStatic`)

## Addendum Log

- 2026-07-25 — Wrote Codex's independent planning position from the sharpened planning brief and live invocation, rule, scanner, template, index, and verification surfaces.
- 2026-07-25 — Added rebuttal round 1: accepted the blocking exit-code and tracker findings, corrected the fence-helper characterization, and refined the smallest classification and scanner-context changes.

# Position

Codex's independent implementation position is that this issue is ready for implementation-plan synthesis, but not ready for `implement-issue` from the current implementation brief. The implementation `plan.md` is still scaffold text, while the sibling planning synthesis contains the real execution contract and says all planning forks are resolved. The next implementation synthesis should rewrite `implementation/plan.md` from that planning decision before any code or skill prose edits begin.

The implementation boundary should be the live glob, not a stored count: `.claude/skills/admin-*/**` plus `.claude/skills/meta-*/**`, currently resolving to 29 folders, with fixture corpora excluded. (`.claude/skills/`)

The implementation should preserve behavior by freezing machine-matched text before edits: frontmatter except meaning-preserving `description`, halt codes, aliases, `intent_id` values, gate names, schema keys, dispatch tables, JSON contract fields, fixture expectations, and exact return tokens. This follows the behavior-preserving protocol for existing material. (`.claude/docs/quality-standards.md`)

The current planning artifact has one path correction the implementation synthesis should carry forward: the bootstrap pre-gate test lives at `.claude/skills/admin-bootstrap-operator-ds/test/pre-gate-core.test.ts`, not under `scripts/`. The test is still a valid explicit-run gate, but the path in the synthesized implementation plan must be corrected before execution. (`.claude/skills/admin-bootstrap-operator-ds/test/pre-gate-core.test.ts`)

# Recommended Direction

Synthesize the implementation plan as a four-workstream execution contract:

1. Inventory and freeze map. Re-enumerate the 29 live admin/meta folders, record per-skill scripts and gates, and capture byte-frozen tokens before any edit. This includes teardown `HaltCode`, PBN wrapper aliases and `intent_id` values, `context_loading.mode`, and discovery metadata. (`.claude/skills/admin-pbn-network-teardown/scripts/contracts.ts`; `.claude/workflow/scripts/test-satellite-network-blueprint.ts`; `.claude/hooks/infrastructure/skill-registry.ts`)
2. Prose polish in risk bands. Start with thin PBN wrappers and ordinary admin skills, then script-bearing admin skills, then meta skills. Use Part II to remove ambiguity and duplication only when an anchor exists; keep literal tokens such as `DONE`, `Log:`, and halt-code text inline where tests or operators may depend on them. (`.claude/docs/quality-standards.md`; `.claude/skills/_shared/common-boilerplate.md`)
3. Script measurement and narrow edits. Measure every in-scope script against Part I, but edit only parity-provable issues. The live script idiom drift is concentrated in `admin-pbn-approve/scripts/resolve-gate.ts`, `admin-pbn-reject/scripts/resolve-gate.ts`, and `admin-pbn-resume/scripts/force-reset.ts`; convert `require.main === module` only after proving each file is direct-executed and not imported through CommonJS. (`.claude/skills/admin-pbn-approve/scripts/resolve-gate.ts`; `.claude/skills/admin-pbn-reject/scripts/resolve-gate.ts`; `.claude/skills/admin-pbn-resume/scripts/force-reset.ts`)
4. Verification and parity record. Run umbrella gates plus explicit gates. `framework:verify` includes `skills:scan`, factory delta scan, apply-framework reconciliation, and satellite-network blueprint tests, but it does not include `test:pbn-network-teardown`, so teardown remains an explicit-run gate. (`package.json`)

The execution plan should say that `skills:scan` is a static markdown/filesystem scanner, not runtime behavior proof; it validates skill shape and line/partition contracts, then the fixture runners prove behavior for the touched runtime surfaces. (`.claude/hooks/scripts/scan-skill-shape.ts`)

`run-delete-worker.ts` should receive a prose-only dependency note in the teardown skill because it imports `_shared` Cloudflare worker helpers. That is a documentation clarity change, not permission to move shared code in this leaf. (`.claude/skills/admin-pbn-network-teardown/scripts/run-delete-worker.ts`)

# Risks

The largest risk is executing from the placeholder implementation brief. It would omit the planning synthesis's real frozen-token map, path correction, per-script measurement requirement, and explicit-run gates.

The second risk is confusing measurement with modernization. Every script should be measured against Part I, but a Part I smell only becomes an edit when parity can be proven within this leaf. Otherwise it is a recorded deferral.

The third risk is flattening deliberate wrapper differences. The PBN wrappers look repetitive, but their aliases, `intent_id` values, state preconditions, and checkpoint effects are separate behavior surfaces covered by satellite-network tests. (`.claude/workflow/scripts/test-satellite-network-blueprint.ts`)

The fourth risk is editing discovery metadata too casually. Skill discovery reads `description`, so description rewrites need the same parity discipline as other frontmatter-adjacent edits. (`.claude/docs/framework-overview.md`; `.claude/hooks/infrastructure/skill-registry.ts`)

# Simpler Alternative

A safer-but-incomplete alternative is a prose-only pass: polish SKILL.md files and subroutines, measure scripts, and record all script Part I changes as deferred. I do not recommend making that the primary plan because the planning decision requires every script to be measured and allows parity-provable script edits. It is acceptable only as a cut-short fallback recorded as a deferred finding, not as meeting the full issue acceptance criteria.

# Checklist

- [ ] Rewrite `implementation/plan.md` from the planning synthesis before implementation begins.
- [ ] Correct the bootstrap explicit gate path to `.claude/skills/admin-bootstrap-operator-ds/test/pre-gate-core.test.ts`.
- [ ] Re-enumerate `.claude/skills/admin-*` and `.claude/skills/meta-*`; record the live folder count and per-skill script inventory.
- [ ] Build the frozen-token map before edits: frontmatter except `description`, halt codes, aliases, `intent_id`, gate names, schema keys, dispatch tables, JSON contract fields, fixture expectations, and literal return tokens.
- [ ] Baseline verification: `bun run skills:scan`, `bun run test:pbn-network-teardown`, `bun .claude/skills/admin-bootstrap-operator-ds/test/pre-gate-core.test.ts`, and the targeted runners relevant to touched files.
- [ ] Polish prose in risk bands: PBN wrappers, ordinary admin skills, script-bearing admin skills, then meta skills.
- [ ] For each script, record a Part I outcome: edited with parity note, already acceptable, or deferred with justification.
- [ ] Treat `require.main === module` conversions as per-file parity edits only after direct-execution proof.
- [ ] Document `run-delete-worker.ts` `_shared` dependency in the teardown skill without moving shared code.
- [ ] Run final umbrella gates: `bun run skills:scan`, `bun run hooks:typecheck`, `bun run hooks:verify`, and `bun run framework:verify`.
- [ ] Run explicit final gates outside the umbrella: `bun run test:pbn-network-teardown` and `bun .claude/skills/admin-bootstrap-operator-ds/test/pre-gate-core.test.ts` when bootstrap changed.
- [ ] Diff audit frozen surfaces and ensure every changed file has a parity note.

## Rebuttal Addendum

Claude's implementation position is mostly a useful refinement of Codex's first pass, not a competing plan. I would adopt the lane structure, the idea that script audit should precede script-bearing prose polish, and the fast per-lane scanner cadence. Script-bearing SKILL.md prose describes script behavior, so auditing scripts first reduces the chance that the prose pass restates stale assumptions. (`.claude/docs/quality-standards.md`; `.claude/skills/admin-pbn-network-teardown/scripts/contracts.ts`)

The main correction is the bootstrap gate path. Claude's position cites `.claude/skills/admin-bootstrap-operator-ds/scripts/pre-gate-core.test.ts`, but the live file is `.claude/skills/admin-bootstrap-operator-ds/test/pre-gate-core.test.ts`; the implementation synthesis must use the `test/` path in Lane 0 and in every final-gate checklist. (`.claude/skills/admin-bootstrap-operator-ds/test/pre-gate-core.test.ts`)

Claude's flat frozen-token artifact is stronger than a prose-only map, but it should remain an execution scratch artifact in the implementation root/work area and feed the final parity table; it should not become a new canonical issue-root file. That matches Claude's own "no new canonical files" constraint and preserves the existing consult file model. (`.claude/docs/quality-standards.md`; `.claude/docs/framework-overview.md`)

I would tighten Claude's `require.main` edit gate. A `require(`-only grep is too narrow because the satellite-network verifier imports `force-reset`, `resolve-gate`, and related PBN helpers through ESM imports, so direct-consumption proof must search for all import, require, dynamic import, and package-script references before converting any entrypoint idiom. The result may still be "edit per file," but the proof surface has to include ESM consumers. (`.claude/workflow/scripts/test-satellite-network-blueprint.ts`)

Checkpoint commits after every lane are good implementation hygiene if they fit the managed worktree flow, but they should not replace the required parity record in `implementation/plan.md`'s `## Review Addendum`. Check-issue needs a consolidated surface to inspect after execution, while commit messages are supporting evidence. (`.claude/docs/framework-overview.md`)

With those corrections, the synthesis should largely merge Claude's operational lanes into Codex's earlier four-workstream contract: baseline and freeze first, wrappers and ordinary prose next, universal script measurement before script-bearing prose, meta and descriptions last, then umbrella plus explicit gates. `skills:scan` remains a static markdown/filesystem scanner, so it is necessary after prose lanes but never sufficient as runtime behavior proof. (`.claude/hooks/scripts/scan-skill-shape.ts`; `package.json`)

## Addendum Log

- Scaffold created at series materialization; no consultant pass had run yet.
- Codex initial independent implementation position added from implementation scaffold, inherited planning synthesis, and live codebase grounding; peer implementation file was not read.
- Codex rebuttal added against Claude's independent implementation position; Claude's rebuttal addendum was not read.

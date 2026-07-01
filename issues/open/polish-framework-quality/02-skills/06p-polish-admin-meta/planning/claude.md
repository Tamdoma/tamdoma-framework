# Position

Independent planning position for `polish-admin-meta`, written from `planning/plan.md` plus a live scan of the 21 skill folders. The peer consultant file was not read.

Measured inventory confirms the brief's shape: ~11.9k lines across 17 admin skills (including the 11 thin pbn operator wrappers) and 4 meta skills. Most admin skills are prose-only and thin (20–150-line SKILL.md); the code weight concentrates in five: `admin-apply-framework-update` (`scripts/run-reconcile.ts` 432 lines plus fixtures), `admin-bootstrap-operator-ds` (core 724 + test 648), `admin-pbn-network-teardown` (`teardown-core.ts` 934 + `run-fixtures.ts` 474 + `run-delete-worker.ts`), `admin-factory-update` (`run-delta-scan.ts` 109), and the small pbn gate scripts (`resolve-gate.ts` 34/16, `force-reset.ts` 104). Meta prose weight concentrates in `meta-create-blueprint` (SKILL.md 463) and `meta-update-skill-subroutines` (459) (`.claude/skills/`).

The frozen-surface map, confirmed live, is larger than the brief's summary and must land in the implementation plan verbatim:

- Bootstrap halt codes: a 12-member as-const tuple (e.g. `OPERATOR_PERSONA_MALFORMED`, `FORCE_REBOOTSTRAP_ROLLED_BACK`) matched byte-for-byte by test assertions (`.claude/skills/admin-bootstrap-operator-ds/scripts/pre-gate-core.test.ts:374`).
- Teardown halt codes: a `HaltCode` union in `contracts.ts` used with `satisfies HaltCode` at emission sites (`MISSING_INPUT`, `MISSING_CONFIRM`, `SNAPSHOT_HASH_MISMATCH`, `CONNECTOR_FAILED`, `LIVE_VERIFY_FAILED`, …) (`.claude/skills/admin-pbn-network-teardown/scripts/teardown-core.ts:399`).
- `intent_id` frontmatter in 9 pbn skills is matched by a workflow test — three skills share the `teardown` intent and map onto one test branch, so those frontmatter values are cross-file coupled (`.claude/workflow/scripts/test-satellite-network-blueprint.ts:373`).
- `context_loading.mode` values `legacy_full|conditional` are schema-bound (`.claude/hooks/infrastructure/skill-registry.ts:351`); `context: fork` and `disable-model-invocation` are matched by the library-injection test (`.claude/hooks/tests/test-library-injection.ts:91`).
- `_schema_version: "3.0.0"` appears in admin handoff examples but is NOT hook-enforced (test assertions only cover 1.0.0/1.1.0) — worth recording as a known-unenforced surface rather than "frozen," but still not worth touching.

Prose findings the plan should turn into concrete work items:

- The Step-0 "Load Handoff (BLOCKING)" block appears near-verbatim in at least five SKILL.mds despite `common-boilerplate.md` carrying the canonical contract (`.claude/skills/admin-apply-framework-update/SKILL.md:38`, `admin-create-resume-state/SKILL.md:38`, `admin-design-mini-blueprint/SKILL.md:35`, `meta-create-blueprint/SKILL.md:114`, `meta-update-skill-subroutines/SKILL.md:197`). This is the leaf's largest evidence-backed dedup candidate — but the replacement must be a pointer to the existing `#subroutine-execution-contract`/handoff anchors, not a new shared file, and the leaf must verify the pointer form matches what the other 30+ skills already use (leaf 05 owns the anchor file; this leaf only consumes it).
- The "Return ONLY this format: DONE\nLog:" output block is verbatim ×3 (`admin-apply-framework-update/SKILL.md:280`, `meta-create-blueprint/SKILL.md:356`, `meta-update-skill-subroutines/SKILL.md:323`). Same treatment: pointer to the boilerplate anchor if one exists; otherwise leave in place and log, because the return-format text is what spawned agents literally emit — it is a frozen token sequence under Decision 2, polishable only around the tokens (Decision 11).
- `meta-create-blueprint` states its Pure-Manifest Convention three times (`SKILL.md:159`, `:399`, `:443`) — a within-file dedup to one canonical statement plus references, safe because no scanner matches those paragraphs.
- `meta-update-skill-subroutines` has a heading `### 5b.` out of sequence between Steps 8 and 9 (`SKILL.md:298`) and two blocking-handoff sections with restarting step numbers (`:119` vs `:197`) — structural Part II §3 fixes; renumbering is safe only if no other file references the step numbers, which the plan must grep for before renumbering.
- Consistency gaps: `admin-pbn-teardown-abort` lacks an `## Input` section its siblings carry; 10 admin skills lack `version:` frontmatter (hook-unenforced — adding it is a mechanical consistency fix, but it *adds* frontmatter keys, so verify `skills:scan` and the registry parser tolerate the addition before batching it); `admin-review-handoff` lists 4 checks with no commands; `admin-schema-sync` is 20 lines with no diff-tool path — the latter two are thin-content findings where Part II §1 (actionability) argues for adding the missing command lines, which is a substance change to record per-file in parity notes as clarity-not-behavior.
- ALL-CAPS overuse peaks in `meta-update-skill-subroutines` (29 HALT / 6 BLOCKING / 2 CRITICAL in 459 lines) — Part II §4 token-economy pass, keeping every literal halt token intact.

Code findings: all scripts are TypeScript already (no JS→TS question in this leaf despite the brief raising it); no bare `as any` in the three largest scripts; catches narrow properly. The closest thing to an unsafe cast is `parsed as WorkspaceStateFrontmatter` after an object guard (`.claude/skills/admin-apply-framework-update/scripts/run-reconcile.ts:113`) — acceptable, note-only. The real Part I item is idiom drift: the older pbn scripts use `require.main === module` CLI detection while newer scripts use `import.meta.main` (`.claude/skills/admin-pbn-approve/scripts/resolve-gate.ts`, `admin-pbn-resume/scripts/force-reset.ts`). Both work under Bun, but unification is a behavior-adjacent edit (module-scope evaluation differs under import vs require) — verify each script's actual invocation path (bun direct-run only) before converting, and treat it as a per-file parity-note item, not a blind find-and-replace. Local `writeAtomic`/`readJson`/`writeJson` helpers recur per file but are bounded within skills — cross-skill dedup would need a new shared home and fails the reuse bar; record as considered-and-rejected (Decision 4 evidence). One undocumented coupling: `run-delete-worker.ts` imports `_shared/libraries/{secret-env,cf-workers-deploy}` — the only runtime `_shared` code dependency in the set, absent from the SKILL.md (`.claude/skills/admin-pbn-network-teardown/scripts/run-delete-worker.ts:5`); documenting it is a one-line clarity fix.

Two prose/code drift hazards to log (not fix): `LIVE_WORKFLOW_STATES` is defined in code (`run-reconcile.ts:78`) and restated as prose (`admin-apply-framework-update/SKILL.md:165`) — any future state addition desyncs them; and `admin-select-blueprint`/`-extensions` prose embeds `specPath()`/`isWorkspaceScoped()` call semantics without pointing at their definitions (`.claude/hooks/infrastructure/paths.ts:175`). Both get cross-reference lines, not restructuring.

# Recommended Direction

Adopt the brief's workstreams with this concretization:

1. Workstream A produces the per-skill frozen-token map with the five surfaces above enumerated verbatim (bootstrap tuple, teardown union, `intent_id` values, registry-schema enums, scanner-matched shape strings), plus a baseline run of `skills:scan`, the bootstrap test, the teardown fixtures, and `test-satellite-network-blueprint.ts`.
2. Sequence prose by family: the 11 pbn wrappers first as one batch (they share structure; polish is Part II §4 token economy per the brief's own finding, and the batch surfaces whether their shared boilerplate is verbatim — answering the brief's Decision-Framing question with grep evidence rather than judgment); then the heavy admin skills; then the four meta skills last, with `meta-create-skill` checked against `_template` after every edit (the brief's rule: this leaf follows the template's structure, never edits it).
3. The Step-0 and DONE-format dedups replace only prose that is provably duplicated from `common-boilerplate.md` anchors, with the frozen output-format tokens kept byte-identical in place; anything not anchor-backed stays and gets logged.
4. Workstream C runs Part I per script in code-weight order (teardown-core, bootstrap core, run-reconcile, the small gate scripts), with the fixture/test runner for each as the acceptance instrument. The CLI-idiom unification is proposed per-file with invocation-path verification, and skipped wholesale if any script is consumed via `require()` anywhere.
5. Perf: everything here is operator-invoked cold path (Decision 6 scopes benchmarks to hot paths), so no benchmark obligation — state that explicitly in the plan so implementers don't burn time on it.

# Risks

- The `intent_id`/frontmatter surface is the sharpest trap: 9 pbn skills' frontmatter is matched by a workflow test with a shared-branch structure, and the brief freezes all frontmatter except `description` — but `description` rewrites in pbn wrappers must still be checked against that test in case it matches description substrings (verify, then edit) (`.claude/workflow/scripts/test-satellite-network-blueprint.ts:373`).
- Adding `version:` frontmatter to 10 skills and `## Input` to teardown-abort changes file shape that `skills:scan` inspects; both must be trialed on one skill and gate-verified before batching.
- Step renumbering in `meta-update-skill-subroutines` risks breaking references from its own subroutines or from `meta-create-blueprint` prose; grep for `5b`/step-number references first.
- The Step-0 dedup changes what spawned skill agents literally read at their most failure-prone moment (handoff loading). If the pointer form is even slightly weaker operationally than the inline block, the safe call is keep-inline-and-log; the plan should make that reversal criterion explicit.
- `run-delete-worker.ts`'s `_shared` imports couple this leaf to leaf 05's library polish; sequencing does not guarantee ordering, so pin the imported call signatures in the frozen map and re-run the teardown fixtures if leaf 05 lands first.

# Simpler Alternative

Prose-only, wrappers-only: polish the 11 pbn wrappers and thin admin skills, leave the five code-bearing skills and meta family untouched. That covers file count but abandons the highest-value targets (the two 450+-line meta skills that author the framework, and the safety-critical teardown prose) and fails Decision 20 (uniform depth). Rejected; the family-batched sequencing above already front-loads the cheap wins without truncating scope.

# Checklist

- [ ] Workstream A: 21-skill inventory with per-skill line counts, scripts, gates, runners; frozen-token map covering the five confirmed surfaces verbatim; baselines green.
- [ ] Workstream B: pbn-wrapper batch (token economy, verbatim-boilerplate evidence for the Decision-Framing question); heavy admin skills (Step-0/DONE-format dedup with anchor verification or keep-and-log; teardown safety prose polished around frozen tokens); meta family (Pure-Manifest single-statement, 5b renumber after grep, template-consistency check per edit); description rewrites 40–80 words meaning-preserving.
- [ ] Workstream C: Part I pass per script with fixture/test acceptance; CLI-idiom unification per-file with invocation verification or skipped; `run-delete-worker` dependency documented; parity note per file.
- [ ] Workstream D: `skills:scan`, `hooks:typecheck`, `hooks:verify`, `framework:verify`, bootstrap test, teardown fixtures, satellite-blueprint test green; frontmatter/halt/alias/JSON-contract grep-diff empty except description; deferred findings recorded (LIVE_WORKFLOW_STATES drift, `_schema_version` unenforced note, rejected cross-skill helper dedup).

## Rebuttal Addendum

Pending rebuttal against the peer's independent planning position.

## Addendum Log

- Scaffold created at series materialization; no consultant pass has run yet.
- Claude independent planning position written from plan.md plus live scan of admin-*/meta-* skill folders (2026-07-01); rebuttal pending Codex's independent position.

# Brief 4 (U4): the research phase in four blueprints, gate text, routing, R0 reuse

## 1. Goal

LBW, NBW, ECOM and landing run `info-gathering-research` (skill `write-research-voc`, route `default`) directly after `info-gathering`. The website journey-strategy-buildout extension anchors after it, and its R0 harvest reuses the research file. Phase 1 and gate text say inputs come from the operator, or from the agent when asked. Testimonials live only at `customers/testimonials.md`. Plan decisions D7, D8, D9, D6 (dependency file), brief done-criteria 1, 4, 5, 6, 8. Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/client-voice-writing/client-research/voc-research-step/plan.md`.

## 2. Acceptance criteria

1. Each blueprint's `phases:` YAML gets, right after the `info-gathering` entry:
   ```yaml
     - name: info-gathering-research
       skill: write-research-voc
       checkpoint: false          # true in advertising-landing-page.md
       route: default
   ```
   Files: `.claude/workspaces/website/blueprints/local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`, `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`.
2. Website blueprints: the `extension_points` entry for journey-strategy-buildout changes `after_phase: info-gathering` to `after_phase: info-gathering-research` (LBW :275, NBW :258, ECOM :256). Prose that says the extension runs after info-gathering is updated to match.
3. Each blueprint's human sections follow the new phase:
   - Metadata `Complexity: N phases` count goes up by one (LBW 45→46 etc., use the live number).
   - Workflow Diagram, Phase Index table (new row after info-gathering, no renumbering of other rows; use a sub-id like `1r` or the table's own style), Skill Assignments, Required Skills, User Checkpoints (landing only, since its phase is a checkpoint), Handoffs (`Phase 1 → Phase 2` becomes Phase 1 → research → Phase 2, or add a research handoff block).
   - A new `### Phase 1r: Info Gathering Research` section (match the file's heading style) after Phase 1: skill `write-research-voc`, route `default`, input `business_data_path`, handoff `outputs.deliverable_dir` for the draft, output `/.spec/shared/business/voc/research.md` declared in the handoff's `outputs.business_paths`, reuse/refresh by scope, empty result stops writing for the operator (website prep and landing writer halt `NO_CUSTOMER_WORDS` unless `no_customer_words_approval`).
4. Phase 1 text in all four blueprints (LBW :642-655 "Collect all business information from user", "User populates files", NBW :622, ECOM, landing :427-450): the business inputs come from the operator, or from the agent when the operator asks during info-gathering. Keep the phase `actor: user` and `checkpoint: true`.
5. Phase Contracts (PCC tables, LBW :1508, NBW :1491, ECOM :1407, landing :1332):
   - The existing `PCC-<X>-002` row keeps its id and moves its from-phase to `info-gathering-research`, renamed: `local-business-research-ia-handoff`, `national-brand-research-ia-handoff`, the ECOM equivalent, and landing `landing-research-copy-prep-handoff`.
   - New row `PCC-<X>-002A`: name `<prefix>-info-research-handoff`, from `info-gathering` to `info-gathering-research`, same columns as 001/002 (handoff-schema, hook, validate-handoff-schema, `.claude/hooks/validation/validate-handoff-schema.ts`).
   - No other row is renumbered.
6. Trees:
   - LBW Phase 0 tree (:633) `media/testimonials.md` becomes `customers/testimonials.md`. LBW Phase 3 input "testimonials" (:723) points at `customers/testimonials.md`. Sweep LBW for any other `media/testimonials`.
   - Landing Phase 0 tree (:396-418): remove `voc/testimonials.md`, add `customers/testimonials.md` if absent, keep `voc/research.md` but mark it as written by `info-gathering-research`, not by the owner. Landing Phase 1 "Recommended Files" drops `voc/testimonials.md` and `voc/research.md` as owner files. Phase 2a Copy Prep inputs: `voc/research.md` (required, from the research phase) and `customers/testimonials.md` (optional).
   - NBW and ECOM trees already use `customers/testimonials.md`; add `voc/research.md` (written by the research phase) where the tree lists `voc/` or business files.
7. `.claude/hooks/infrastructure/enforcement/rules/user-phase-gate.ts`: the header comment (:1-15, "e.g., populating /.spec/shared/business/ during info-gathering phases") and the block message say the operator supplies the inputs, or asks the agent in the main session to fill them; skills and tasks still do not run in a user phase. Do not change the gate's logic. No test greps the old message; if one does, update it citing brief criterion 6.
8. `.claude/workflow/orchestrator/domain-routing.md:54`: the landing-copy row drops "VOC research" from its triggers. Add a row or keyword for the research skill only if the table lists every skill (check the table; if it does, add `write-research-voc` with triggers like "customer quotes, voice-of-customer research").
9. `.claude/skills/test-audit-journey-strategy/subroutines/r0/harvest-surfaces.md`: Procedure gains a step before harvesting: when `/.spec/shared/business/voc/research.md` exists, read it whole and carry its entries with their `source_tag` and `bucket` into `harvest.md`; harvest only the source classes and VOC buckets it lacks. Verification gains a matching check.
10. `.claude/workflow/skill-dependencies.yaml`: run `bun run generate:deps`. Confirm the generated `voc_research_path` entry has `producer_skill: write-research-voc` and `output_path_pattern: /.spec/shared/business/voc/research.md`. Add the manual fields `canonical_paths: [/.spec/shared/business/voc/research.md]` and `shared_business_mode: exact` (copy the `business_data_path` entry's style). Rerun `generate:deps` and confirm the manual fields survive. `business_data_path` keeps `producer_skill: null`.
11. `.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts` (:96 exact sets): the landing set gains `info-gathering-research`. Website sets unchanged (the phase is not a checkpoint there). Cite design Q8-8a ("landing's research phase is `checkpoint: true` ... blueprint-checkpoint-cadence test moves with it") in the trailer.
12. Proof: `bun run contracts:verify` green (it fails with `unclassified-phase` until the PCC rows exist, and on a stale skill-dependencies.yaml). `bun test --isolate` green on: blueprint-checkpoint-cadence, phase-actor, user-phase-gate, business-write-process, hook-state, validate-photo-intake, handoff-resolver, validate-phase-sequence, validate-parallel-execution, parallel-with-phase-flow, page-line-contract, skill-effort-pins. Wave 1 made those tests read positions from the blueprint, so they should pass unchanged. If one fails, paste the output and return a mismatch rather than hard-coding a number.

## 3. Read first

- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- The four blueprints (phases YAML near the top, extension_points, Metadata, Phase Index, Phase 0/1 sections, Handoffs, Phase Contracts)
- `.claude/skills/write-research-voc/SKILL.md` (landed in wave 1)
- `.claude/hooks/infrastructure/enforcement/rules/user-phase-gate.ts`
- `.claude/workflow/orchestrator/domain-routing.md`
- `.claude/skills/test-audit-journey-strategy/subroutines/r0/harvest-surfaces.md`
- `.claude/workflow/skill-dependencies.yaml` (`business_data_path` entry :43-49)
- `.claude/workflow/scripts/contracts-verify.ts` (PCC classification, `unclassified-phase`)
- `.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts`

## 4. Change list and interfaces

Owned paths: the four blueprints, `user-phase-gate.ts`, `domain-routing.md`, `harvest-surfaces.md`, `skill-dependencies.yaml`, `blueprint-checkpoint-cadence.test.ts`.

Interfaces: phase name `info-gathering-research`, skill `write-research-voc`, dependency key `voc_research_path`, PCC ids `PCC-<X>-002A`. Prereqs: U1 (skill exists, oracle row), U2 (tests read positions). Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not add `route: local`, `facts/local.md` or area-fact text. Leaf local-area-facts owns them; LBW uses `route: default` in this leaf. Exception: none.
- Do not renumber PCC rows or Phase Index rows. Brief criterion 8. Exception: none.
- Do not edit tests other than blueprint-checkpoint-cadence. Wave 1 owns the index-free tests; a failure is a mismatch for A. Exception: none.
- Do not edit the landing writer, write-content, or business-data-discovery.md. U3 and U5 own them in parallel. Exception: none.
- Do not change user-phase-gate logic. Only text. Exception: none.
- Mismatch: return evidence instead of widening scope. Exception: a revised brief from A.

Reasons restated: another leaf owns the local route, no renumbering, parallel ownership, text-only gate change.

## 6. Steps

1. Phases YAML + extension anchor in all four (criteria 1, 2). Run contracts:verify to see the unclassified-phase findings.
2. PCC rows (criterion 5). contracts:verify again.
3. generate:deps + manual fields (criterion 10).
4. Human sections, Phase 1 text, trees (criteria 3, 4, 6).
5. Gate text, domain-routing, harvest-surfaces (criteria 7-9).
6. Cadence test (criterion 11), proof (criterion 12).

Advisory size: about 9 files, under 50 turns.

## 7. Commands

Install first: `bun install --frozen-lockfile`.

Changed-test command:
`AKROGON_BASE=d112fde3ade107402c0655d4e1670fa62ac36ae1 sh -c 'bun install --frozen-lockfile && bun run hooks:parity && bun run contracts:verify'`

Plus the `bun test --isolate` list in criterion 12.

## 8. Done-when, evidence, report

One commit, repo style (e.g. `feat(blueprints): ...`), no co-author line. Final trailer line:
`Test-Change: .claude/hooks/tests/blueprint-checkpoint-cadence.test.ts design voice-voc Q8-8a: landing's info-gathering-research phase is checkpoint true, so the landing checkpoint set gains it`

Return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
Commit: <sha>

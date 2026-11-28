# Plan: render-evidence-contract

## Acceptance

- C1. Page creation, review and page repair batches receive one evidence-draft section. Its field names, allowed values and meanings come from the page evidence schema, including anchor judgments, complete refusals, dossier keys and verbatim topic passages. It omits assembly/provenance fields and does not reach choice-only batches (including choice repairs), chrome/display-only repairs, empty batches or other skills.
- C2. The three named agent docs no longer enumerate draft shapes or run inline hashing. They still explain when to write the body, run the committed command, complete the draft and assemble it.
- C3. The committed command prints the final body and the hash accepted by assembly. It uses the revised partial-match anchor in a draft and does not re-inject a link on a swap body already carrying it.
- C4. Unmodified batch-size-fit fixtures still pass against the real worker with the block included.

## Decisions and interfaces

- D1. Answer to the open question: mark non-writer properties with `"x-script-stamped": true` in `page-evidence.schema.json`: `_schema_version`, `slug`, `generation` at the root, and `session_id`/`tool_use_id` at the root and on anchor entries. Skipping the entire `generation` object hides its descendants. Do not delete fields or change validation/version; the validators compile with `strict: false`. Use `description` for writer meaning, especially `claim_binding.dossier_ref.key` and `topic_binding.passage`. `resolveBinding` also accepts the old literal `ranking_evidence` key; teach the criterion name as the writer rule without changing the legacy reader. Keep judgment guidance, not a mechanical verdict preference.
- D2. Keep `renderEvidenceDraftContract(schemaPath: string): string` in `write-satellite-content/scripts/evidence-draft-contract.ts`: typed projection of the committed JSON, read with `node:fs`. Render field bullets with their descriptions, declared enum/constant choices and nested entry fields referenced by `items.$ref`. No schema validator, workspace imports or cache in the injection graph. In `buildContext`, after batch mapping/read checks, add the section once when the worker is `write-satellite-batch` and at least one item is not `dilutor_choice` and is either not a repair or has a kind in `PAGE_REPAIR_KINDS`. Mapping already rules out invalid create/review types. Apply the choice exclusion before inspecting the repair kind: verify-network emits stale choice repairs with `kind: links`.
- D3. Use `bun .claude/skills/write-satellite-content/scripts/assemble-page.ts hash-final-body <spec_path> <body_path> <evidence_path>`. Print JSON `{final_body, hash}` without writes; leave the old two-positional assembly entry intact. Validate/read the same brief, read the partial draft (do not require its not-yet-written hash/judgments), share the effective client-link projection with assembly, and use `swapContexts(brief.update, brief.slug)` and `finalBodyFor` before `sha256`. A matching refusal or no body-position link means no injection. A swap is chosen from the brief, not a finding string or the existence of a client link. Preserve assembly diagnostics; the hash submode propagates failures rather than falling back to other bytes.
- D4. In the docs replace the removed lists with a reference to the injected section; preserve the remaining workflow instructions and quote the command once in batch Work. A draft must exist before hashing but need not contain the pending hash or judgments. Repair instructions distinguish published-body swap from draft conversion and point to Work. Keep the quickref's topic publisher rule and the repair route rule; they are not copies of shapes.

## Read first

- `docs/reference-index.md`, `.claude/skills/AREA.md`, `.claude/guides/testing.md` and `.claude/workflow/orchestrator/invoke-contract.md` for Bun checks and paged injection.
- `.claude/skills/_shared/scripts/{context-build,inject-context,gate-repairs}.ts` and `.claude/hooks/tests/batch-size-fit.test.ts` for worker selection, private fixture imports and fit.
- `.claude/skills/write-satellite-content/data/page-evidence.schema.json` and `scripts/{assemble-page,content-weaver-contract,verify-network}.ts` under that skill for validation and real repair handoffs.
- The three agent docs below and both committed proof files before changing code. `learnings/LESSONS.md`: explicit `./` Bun paths, independent test expectations, and separate deliberate breaks so earlier assertions do not mask the condition.

## Waves and file checklist

- U1, wave 1: C1/C4. Own `.claude/skills/_shared/scripts/context-build.ts`, `.claude/skills/write-satellite-content/scripts/evidence-draft-contract.ts` (new), and `.claude/skills/write-satellite-content/data/page-evidence.schema.json`. No prerequisite. Context and fit use separate local scratch fixtures, no shared account or test site. Tests are locked at the planning commit.
- U2, wave 1: C3. Own `.claude/skills/write-satellite-content/scripts/assemble-page.ts`. No prerequisite. Proof uses independent temporary `04-content` fixtures; no shared test resource with U1. Tests are locked at the planning commit.
- U3, wave 2: C2. Own the three agent docs listed below. Depends on U1's delivered section and U2's command. No shared fixture. Rerun fit on the final combined worker text.

Affected docs:
- `.claude/skills/write-satellite-batch/SKILL.md`: replace both inline recipes and the evidence shape list with the hash submode and the injected contract reference.
- `.claude/skills/write-satellite-content/kit/quickref.md`: remove hand-copied draft fields and move the passage rule to the schema; retain writer flow and fact attribution.
- `.claude/skills/write-satellite-content/subroutines/shared/repair-page-procedure.md`: remove refusal and anchor-entry lists; point to the rendered section and command without changing repair branches.
- No human doc describes the removed field lists or commands.

## Proofs

**C1 (D1/D2).** `akrogon run-check --name render-evidence-context -- bun test --isolate ./.claude/skills/write-satellite-content/test/writer-contract-context.test.ts`. Seconds. Real slot render with a worker handoff; read the actual schema for each writer field/description and its enclosing item rather than restating a field inventory. Before, no evidence block; after, schema entries and meanings reach the right worker. This catches a missing refusal key, lost nested rule, leaked stamp or unrelated worker receiving page instructions. Selection is local to each build; render positive and negative handoffs in the same process. Rerun on changes to the schema, renderer, batch selection or worker instructions.

- Missing section on base (create, review, repair red; 22 other cases green). `check plan-red-on-base-context: 1 implementation/check-plan-red-on-base-context-1795640984162-894253.log`
- Rendered schema states and positive/negative handoffs on the restored prototype (25 pass). `check render-evidence-context: 0 implementation/check-render-evidence-context-1795640953392-883152.log`
- D2: dropping the item predicate leaked to empty, choice, choice repair, chrome and display batches. `check plan-empty-or-non-page: 1 implementation/check-plan-empty-or-non-page-1795640922473-870437.log`
- D2: dropping the page repair leg lost the section from the repair handoff. `check plan-drop-repair-leg: 1 implementation/check-plan-drop-repair-leg-1795640922640-870595.log`
- D2: moving choice exclusion into the create/review arm leaked the section into a links-kind choice repair. `check plan-include-choice-repair: 1 implementation/check-plan-include-choice-repair-1795640922809-870731.log`
- D2: dropping the skill guard leaked the section to dev-assemble-batch. The non-batch route cannot reach the conditional because it has no batch metadata. `check plan-unscoped-worker: 1 implementation/check-plan-unscoped-worker-1795640941597-877707.log`
- D1/D2: rendering stamped root fields leaked `_schema_version`. `check plan-leak-stamp: 1 implementation/check-plan-leak-stamp-1795640923002-870871.log`
- D1/D2: permitting a stamped entry leaked `session_id` inside the anchor judgment. `check plan-leak-nested-stamp: 1 implementation/check-plan-leak-nested-stamp-1795640942176-878160.log`
- D2: dropping a refusal entry failed on the missing `page_slug`. `check plan-drop-refusal-entry: 1 implementation/check-plan-drop-refusal-entry-1795640923177-871013.log`
- D2: keeping nested keys without rendering their schema descriptions failed on the `dossier_ref` meaning. `check plan-drop-nested-meaning: 1 implementation/check-plan-drop-nested-meaning-1795640923373-871166.log`
- D1: removing the rule from the schema itself left `key` without meaning. `check plan-drop-dossier-key-rule: 1 implementation/check-plan-drop-dossier-key-rule-1795640941983-878029.log`
- D1: removing the verbatim-text rule left `passage` without meaning. `check plan-drop-topic-passage-rule: 1 implementation/check-plan-drop-topic-passage-rule-1795640941794-877854.log`
- D2: omitting schema `anyOf` constants lost the anchor verdict options separately from prose. `check plan-drop-verdict-options: 1 implementation/check-plan-drop-verdict-options-1795640941409-877577.log`

**C2 (D4).** B reads the three texts listed above, comparing the Work/quickref/repair sections against the base via `git --no-pager diff <base>...HEAD -- <three paths above>` and opening the full sections. Before: copied shapes and two inline recipes. After: references replace shapes, one actual command remains, and the draft-to-assembly sequence still works. Shape duplication is judged by meaning rather than a phrase scan. Minutes. Rerun if any of the three docs or the hash interface changes.

**C3 (D3).** `akrogon run-check --name render-evidence-hash -- bun test --isolate ./.claude/skills/write-satellite-content/test/assemble-page.test.ts`. Seconds. Run the actual hash CLI, insert its hash into the draft, then run the actual assembler on the same files. Draft uses sentinel + replanned anchor text; swap uses a `brief.update` with an applied refresh, a pre-repair publication and an edited body already carrying the client link. Verify the body independently from the CLI result so shared prep cannot make both producer and consumer agree on the wrong bytes. Before: no committed command. After: each invocation prints the accepted hash and assembly publishes the intended body. Catches ignored `client_anchor_text`, accidental reinjection and disagreement with assembly. Rerun if CLI inputs, link resolution, swap detection, final-body bytes or evidence validation changes.

- Missing submode on base (3 new cases exit 2 with assembly usage; all 130 existing cases pass). `check plan-red-on-base-hash: 1 implementation/check-plan-red-on-base-hash-1795640986105-894442.log`
- Both modes and matching refusal on the restored prototype (133 pass). `check render-evidence-hash: 0 implementation/check-render-evidence-hash-1795640966008-887110.log`
- D3: ignoring `client_anchor_text` prints the brief anchor instead of the fixture anchor. `check plan-ignore-client-anchor: 1 implementation/check-plan-ignore-client-anchor-1795640925090-871320.log`
- D3: forcing draft mode on the already-linked swap body fails with `NO_NATURAL_HOST`. `check plan-reinject-swap: 1 implementation/check-plan-reinject-swap-1795640926849-872049.log`
- D3: hashing different bytes yields `anchor_judgment_body_mismatch` in both modes, even while the printed body is correct. `check plan-reject-stale-hash: 1 implementation/check-plan-reject-stale-hash-1795640928590-872842.log`
- D3: ignoring a draft refusal requests a sentinel in a body deliberately written without one and fails `NO_NATURAL_HOST`. `check plan-ignore-draft-refusal: 1 implementation/check-plan-ignore-draft-refusal-1795640964117-886840.log`

**C4 (D2/D4).** `akrogon run-check --name render-evidence-fit -- bun test --isolate --timeout=30000 ./.claude/hooks/tests/batch-size-fit.test.ts`. Seconds. Existing actual `write-satellite-batch` sized pool through `batch-lane.ts fit`, no change to fixtures or budget. Before: pool fits without the block. After: pool fits with it. This catches oversized context or an overlong line, not a later larger batch outside the fixture. Rerun on render/worker text changes or after merging/rebasing overlapping `context-build.ts` work.

- Existing fit suite on the prototype with the new block and updated docs (23 pass). `check render-evidence-fit: 0 implementation/check-render-evidence-fit-1795640945960-878306.log`
- D2/D4: a temporary 30,000-character line in the added section makes the existing real satellite pool fail `line-over-page` without changing the fixture or budget. `check plan-fit-overlong-block: 1 implementation/check-plan-fit-overlong-block-1795640953209-882967.log`

Configured implementation check: `bun run framework:verify:cheap` through the lifecycle verify command. No additional merge suite. No new proof machinery, credentials, paid/model launches, or outside stages. This is deterministic output and assembly wiring, not a test of any writer's chosen prose or verdict. Existing assembly still rejects bad judgments/bindings; the hash helper does not preflight the whole page. Existing batches and schema consumers are not migrated. The #880 file overlap sets merge order only.

## Implementation notes

- Tests-only commit: `b8694211be`. No product code committed at planning. `implementation/planning-prototype.patch` is an optional starting point, split by the owned paths above. It applies cleanly to the tests-only checkout. Verify the final diff and run the listed proofs after integrating all waves. Keep the useful behaviors, not the prototype's exact wording. In particular, avoid reprinting the schema's enum values in prose and keep the link projection shared without duplicating assembly checks.
- The prototype was read against C2. B repeats the read on the actual product diff. Keep the draft path (`bodies/<slug>.body.md`) distinct from the input published `path`, direct byte reads for hashing, and the command response consumed by both draft and swap instructions.
- The live code no longer emits the old `DILUTOR_COUNT_MISMATCH` named in the removed recipes. Do not keep that stale explanation. The binding brief and design otherwise agree.
- Implement D4 with one common assembly loop: bypass draft sentinel conversion for an already-linked swap body, record a refused link in the draft before hashing, and rerun the hash step after any change to the body or the inputs that affect its links. The shared repair procedure applies only to page repairs, not stale choice repairs (`kind: links` with `unit_type: dilutor_choice`).
- 2026-11-25, check.repair B: D2's satellite-skill renderer path made the shared injector unloadable in private fixture copies. The design's shared context and private-copy constraint holds with the same renderer beside `context-build.ts` in `_shared/scripts/`. The paired runs are `check review-a-private-context: 1 implementation/check-review-a-private-context-1795641773355-1589305.log` and `check repair-b-private-context: 0 implementation/check-repair-b-private-context-1795642189362-1987139.log`.

# Map B: website-run-defects

## 1. Classification per finding

### rebuild-on-skill-lane findings

| # | Subject | Live tree | Status |
|---|---|---|---|
| F13 | Validators flag contract-correct content | `render-ready-prohibitions.json` has `privacy` + `conditions`, no `terms` entry; `paragraph-splitter.ts:79` tags only `kind: 'table'`, no blockquote kind; `paragraph-structure.yaml` has no blockquote skip | **Open** (A24/A25 unimplemented) |
| F21 | Mockup coverage gate unusable | `coverage-core.ts`/`pairing.ts` have no `pages` filter; `writer-extractor.ts` has no `<!-- section:` skip; `normalizer.ts` strips punctuation/whitespace only, no markdown syntax; `run-coverage.ts` prints nothing to stdout (only `console.error` on failure) | **Open** (A47-A50; the five library fixes never shipped upstream) |
| F22 | Model/effort default | All SKILL.md now `effort: medium` (68+1); models are `claude-opus-4-8` (57) / `claude-fable-5-1` (11), not opus-5 — the specific version moved on, but per-file copies remain | **Partially open**: A51 install-wide default and A52 reference-as-constraint unimplemented |
| F23 | Reference must be built site; browser-core blocked | `browser-policy.ts` allows `bun run browser-core:*` script lines and `node browser-core.mjs` adapter form, blocks raw `cdp-core.mjs`/`render.mjs` (RAW_BROWSER_CORE_PATTERN :63); `CDP_PORT_FILE` env override exists (`browser-core.mjs:280`, `cdp-core.mjs:247`) | **Partially open**: A56 mostly satisfied by script-path allowance; A53 `reference_site_path` handoff field and A54 section-mapping rule open; A55 port-file write open |
| F24 | Killed fork wedges pending-log; batch route; phase skip | `pending-log-read` rule blocks Agent+Skill at 5 calls with no in-flight or dead-path exemption (`rules/pending-log-read.ts:30-55`); `validate-phase-sequence.ts:629-639` hard-blocks skipped phases; design-components `compute-batch-assignments` has `unit_type` normalization (:73-113) but still batches per page | **Open** (A57, A59; A58 partially — stem sampling is a content decision the batch-model leaf doesn't make) |
| F25 | Audit handoff `deliverable_dir`; pass-2 dead; orchestrator can't repair | A63 fixed (`validate-handoff-schema` accepts `deliverable_dir` for file candidates). Pass 2 still halts `VALIDATION_BLOCKED` by design (`anti-ai-design-smell.md:61-64`); orchestrator-write block unchanged (`validate-orchestrator-work.ts:254`) | **Open** (A60 handoff template, A61/A81 pass-2 decision, A62 scoped repair write) |
| F26 | `type: object` required inputs | `page-planner.md` `component_map` retyped to `path` (:18-21); other `type: object` inputs remain (analyze-requirements optional, template-build-batch, content-extraction-batch, component-build, etc.) | **Partially fixed**; A64 lint rule **open** |
| F27 | `isTemplatePath` on `.spec/` | Fixed: `validate-placeholders.ts:123-126` returns false for `.spec/` paths | **Fixed on main**; A66 generator → covered by skill-lane-rebuild `batch-scripts` leaf (`make-batch-handoffs.sh` under `_shared/scripts`) |
| F28 | `unit_specs_path` not on batch contract; no repair route | `design-compose-batch` no longer exists; `design-create-compositions` SKILL.md:60 + template/page-composition subroutines carry `unit_specs_path` hydration (:126, :107) — A67 satisfied by redesign. Repair route: batch-model decision ships `repair {kind, items}` + `targeted/<kind>.md` + `repairs_with` + `make-repair-handoffs.sh` | **Fixed by design**: A67 done on main; A68 covered by `skill-lane-rebuild/batch-model` leaves |
| F29 | Literal framing props on templates | Gate 9 still requires non-empty literal `props.eyebrow/headline/subhead` on `comp-section-service-area-grid` (`composition-validator.md:224`); no `dataSource` projection or `props.source` escape | **Open** (A69/A70) |
| F30 | Derivable inputs required | Fixed: `analyze-requirements.md` moved both to `optional` (:9-11) | **Fixed on main**; A71 required-vs-optional audit **open** |
| F31 | Navigation pre-pass gate | `compute-content-batch-assignments.md:42-45` still HALTs on missing `navigation.json` and names Steps 2.5/1.6 of content-extraction; no `prep/shared-data-prepass` subroutine exists | **Open** (A72) |
| F32 | Batch size 5; missing generator; orphan FAQ | `units_per_agent_per_round: 5` unchanged (`compute-content-batch-assignments.md:76,98`); generator covered by batch-scripts leaf; orphan-section gate absent | **Partially covered**: A73 generator + 8-units default by batch-model; per-class sizing and A74 orphan gate **open** |
| F33 | Cost profile | Two-turn rule + Read/Write-only batch workers + script-lane skills are decided in `cost-controls.md` (A11, A23, A2) → batch-model leaves. `validate-handoff-schema.ts` has no CLI entry (no `import.meta.main`/`argv`) | **Partially covered**: A76/A79/A80 by skill-lane-rebuild; A77 dry-run CLI, A78 log frontmatter, A82 deterministic template extraction **open** |
| F34 | enum without values | Fixed: `media_manifest_mode` has `values: [auto, require, skip]` (:22-24) | **Fixed on main**; A83 frontmatter-lint test **open** |
| F35 | `path_class` missing | Fixed: `font-setup.md:14-16` carries `path_class: workspace-artifact-root` | **Fixed on main** (covered by A83 lint, still open) |
| F36 | Five gaps | A84 log-stamp naming: batch logs still `batch_log_path` per handoff, no stamp rule. A85 surface_foreground: template + color-system.md require it (:64) but no mechanical gate in brand-tokens or impeccable audit. A86 generator → batch-scripts leaf. A87 in-flight pending-log: still blocks (rule has only the parallelizable exemption). A88 brand assets: media-asset-integration copies `media_path` only, no brand-assets lane. A89 reflow: Gate 6 still WARN-only (:135-138) | **Open** except A86 (covered) |
| F37 | Nine gaps | A90 output lane: `compute-batch-assignments.md:107-109` writes `batch_assignments_path` under output_path — lane naming still loose. A91 hero required fields: no per-page-type required-field schema. A92 site-chrome.json: no producer anywhere (`site-chrome` grep empty). A93 typed-nav: kit templates exist (`typed-header-template.astro`) but component-build doesn't mandate them; `nav-render-coverage.md` greps markers (:10) — check exists, instantiation rule doesn't. A94 `spa_mode: true` hardcoded in apply-config template (:180) — worse than reported. A95 contrast_verified re-run: open with A85. A96 slug-keyed joins + unrendered-key listing: absent from page-assembly-batch | **Open** (A90-A96; A93 half — the grep gate exists, the build rule doesn't) |
| F38 | `IMAGE_COVERAGE_NO_DIST` | Resolver fixed (0ceeb1f00): `repo-paths/index.ts:120-128` resolves any rooted first segment existing under repo root; `dist_path`/`project_path` accepted in handoff.ts (:20-21,38-40); phase-sequence direct-mode skip fixed (9448ba8e2). Report-to-log_path collision: `run-coverage.ts` still writes report via log path | **Fixed on main** for the halt; A97 shared-resolver dedup, A98 input-key lint, A99 report-not-log **open** |
| F39 | 433 dropped paragraphs | No `section-content.ts` helper exists anywhere; `render-coverage.md` still samples one page per template type (:13-16), no census; meta-content-coverage runs `extract-meta-slice.js` per route (:31) but plan self-check is still prose | **Open** (A100-A103) |
| F40 | Blueprint prose vs phase YAML | `page-assembly-finalize.md` covers noindex robots meta (:79-126) but no JSON-LD/robots.txt outputs; `pattern-layout-template.astro:64,89` emits canonical unconditionally alongside `noIndex` — the exact bug; `deploy-accounts.yaml` produced only by `dev-cf-workers-deploy/prep/emit-deploy-config`, no earlier intake | **Open** (A104-A107) |

### Standalone reports

| Report | Live tree | Status |
|---|---|---|
| component-slot-coverage | No slot-coverage gate exists; `component-coverage.md` has no slot check | **Open** |
| html-comment-annotation-leak | `LEAK_PATTERNS` (index.js:5-13) has no comment/lexeme patterns | **Open** |
| rendered-annotation-leak | Same — no lexeme detector | **Open** (same leaf as above) |
| sanctioned-canon-invisibility | Only `impeccable-exceptions.md` per-workspace waiver exists (impeccable-design-contract/exceptions.md) — the pattern to generalize, not the fix | **Open** |
| press-release-playbook | No press-release skill or library exists; this is a playbook seeking a home | **Open** — destination fork, not a defect |
| wireframe-traceability-gate-and-split-stems | `verify-section-traceability-fixtures.ts` still the only home; `contracts.md:127-128` still maps SERVICE-AREA/COMBO to single stems | **Open** |
| detector-rendition-blindness | `verification.md` has no coverage-basis requirement for verdicts | **Open** |
| script-firing-unverified | `verification-gates.json` all static; `gtm.md:235` still delegates to manual DevTools | **Open** |

## 2. Material forks

- **MF1 — Coverage unit: paragraph vs sentence (D12).** Sentence-level survives layout splits and only fails on invented/dropped copy; recommend sentence for mockup-coverage, paragraph for render-coverage census. One reason: the two gates answer different questions (fidelity vs presence).
- **MF2 — Sanctioned-deviation register shape.** Generalize the `impeccable-exceptions.md` pattern (per-workspace file, rule_id + scope + authority + justification, downgrade-not-suppress) into a shared contract all verify-class skills read. Reason: the semantics are already proven in one gate; inventing a second mechanism splits the vocabulary.
- **MF3 — Template framing props (F29).** `dataSource` projection vs `props: {source: "page-section"}` escape on templates. Recommend the dataSource projection: it keeps props literal-free and reuses the binding machinery Gate 9 already validates.
- **MF4 — Template-family extraction (A82).** Deterministic script per family vs per-page agents. Recommend the script: 150 of 188 extractions were near-identical; agents remain for CUSTOM pages and one representative review per family.
- **MF5 — Phase-skip transition (A59).** New `skipped` workflow_state vs a handoff-level `skipped_phases` record that relaxes downstream input names. Recommend the handoff-level record: it keeps the state enum small and the skip scoped to the blueprint that feels it.
- **MF6 — Pass-2 audit (A61/A81).** Set `disable-model-invocation` vs delete pass 2. Recommend delete until structured-output enforcement exists: a check that always halts is paid for and produces nothing.
- **MF7 — Press-release playbook destination.** New `write-press-release` skill vs a library under `write-content`. Recommend a library under the writing skill: it is raw-material guidance, not a dispatchable unit, and Rule Zero's fetch-during-session discipline fits the writer's research phase.
- **MF8 — Pending-log semantics (A57/A87/F36.4).** Exempt in-flight runs vs clear-on-kill vs frontmatter-only read (A78). Recommend all three together as one hook change: in-flight exemption + kill-clear + first-20-lines read — they are one rule's behavior.
- **MF9 — F40 ownership.** JSON-LD/robots.txt/404-canonical belong in `page-assembly-finalize` outputs (producer side), with `seo-validation` gaining `validation/schema-validation`. Reason: phase YAML is the only executed contract; prose promises must become declared outputs.

## 3. Practitioner questions and pitfalls

- **Q1** Does `skill-lane-rebuild/batch-model` own the `unit_specs_path` carry into the new generic `make-batch-handoffs.sh`? A67 is satisfied for compositions, but the generic generator must forward prep-handoff inputs or the same gap reopens.
- **Q2** A83's frontmatter lint overlaps `skill-lane-rebuild/skill-injection/skill-frontmatter-sweep` — who owns the manifest-loader conformance test? Propose it lands here as a validator, not in the sweep.
- **Q3** The sanctioned-deviation register needs a write path: which surface appends entries — the phase skill, the checkpoint, or both? Needs an operator decision on the register's schema location (`.spec/workspaces/<name>/` vs shared).
- **Q4** `spa_mode: true` is hardcoded in the apply-config template — is the fix "read ClientRouter from astro.config" (A94) or "delete the field and derive at emit"? Confirm which contract downstream consumes `spa_mode`.
- **P1** Many findings land in `dev-build-astro` — split leaves by subroutine family (prep/batch/finalize/verify), not by finding number, or one leaf becomes a rewrite of the whole skill.
- **P2** `design-compose-batch` no longer exists; any finding naming it must be re-anchored to `design-create-compositions` or the incoming `<prefix>-<verb>-batch` skills.
- **P3** Hook-side changes (pending-log, orchestrator-write, dry-run CLI, placeholder/template paths) collide with `hook-test-consolidation` test moves — land hook changes with their tests in the same leaf and confirm file ownership first.
- **P4** The `terms` exemption is data (`render-ready-prohibitions.json`), not code — but A25 wants it derived from IA-emitted standard pages, which is the durable fix; a one-line `terms` entry without the derivation rule re-opens the class.
- **P5** F38's report-to-log_path collision (A99) recurs in other runners — check `run-coverage.ts` siblings before scoping the fix to image-slot-coverage only.
- **P6** `verify-closures`-style partition audits exist for Lens; the annotation-leak detectors should follow the same fixture shape (`markdown-leak/{pass,fail}`) already in `dev-build-astro/scripts/fixtures/`.

## 4. Proposed destination and split

**Issue 1 — coverage and leak gates** (test-verify + `_shared` libraries + dev-build-astro scripts)
- L1: mockup-paragraph-coverage library fixes (F21 A47-A49: pages filter, comment/table/blockquote extraction, markdown strip, stdout summary, deliverable-path report) + `design-create-mockup` self-run.
- L2: annotation-leak detectors (html-comment pattern + authoring-lexeme gate, one leaf — same walker, same fixtures).
- L3: render-coverage census-by-default + `section-content.ts` shared reader + meta-plan script check (F39 A100-A102).
- L4: component slot-coverage gate + per-page-type required hero fields (component-slot-coverage + A91).

**Issue 2 — batch and assembly contracts** (dev-build-astro + design-create-compositions)
- L1: extraction prep — `prep/shared-data-prepass` subroutine (A72), per-class `units_per_agent` (A73), orphan-section gate (A74), deterministic template-family extraction (A82/MF4).
- L2: assembly — `_batch-assignments.yaml` lane constant (A90), `site-chrome.json` producer (A92), typed-nav instantiation + marker check (A93), slug-keyed joins + unrendered-key listing (A96), batch log stamp naming (A84).
- L3: composition — template framing-prop binding (A69/MF3), CTA-terminal + one-geo-surface rules (A70), Gate 6 background reflow (A89).
- L4: media/deploy — brand-assets copy lane + navigation logo path (A88), `.env`-free environment-check (A75), deploy-accounts intake step (A107).

**Issue 3 — design-system and token gates** (design-create-design-system + test-audit-design-impeccable)
- L1: `surface_foreground` mechanical gate in `finalize/brand-tokens` + `contrast_verified` re-run on palette rewrite (A85+A95).
- L2: pass-2 decision (MF6) + audit handoff `deliverable_dir` template (A60).

**Issue 4 — hook and orchestrator ergonomics** (`.claude/hooks` + workflow docs)
- L1: pending-log semantics (MF8: in-flight exemption, kill-clear, frontmatter-read A78).
- L2: handoff dry-run CLI (A77) + orchestrator scoped repair write (A62/A103) + phase-skip record (A59/MF5).
- L3: frontmatter/input lint (A64 object-type, A71 required-vs-optional, A83 manifest-loader conformance, A98 runner input-key check) — one validator leaf.
- L4: path/resolver dedup (A97 shared artifact-root resolver, A99 report-path rule across runners).

**Issue 5 — verification semantics** (workflow docs + verify-class skills)
- L1: sanctioned-deviation register (sanctioned-canon-invisibility, MF2).
- L2: coverage-basis verdict qualifier (detector-rendition-blindness).
- L3: runtime script-execution gate (script-firing-unverified) — needs the browser-pack path; check skill-lane-rebuild lane status first.
- L4: wireframe gate extraction + multi-stem contract (wireframe-traceability).

**Issue 6 — content authoring** (write-content + design-create-mockup)
- L1: press-release playbook as a library (MF7).
- L2: mockup reference contract — `reference_site_path`/`reference_url` handoff fields (A53), reference-as-constraint (A52), section-mapping rule (A54), install-wide model/effort default (A51).

**Prerequisites/locks:** hook leaves wait on or coordinate with hook-test-consolidation file moves; batch-generator and repair-lane items are already owned by skill-lane-rebuild — do not duplicate; `dev-build-astro` leaves should sequence after `batch-model` lands so they write against the new batch contract, not the deleted one.

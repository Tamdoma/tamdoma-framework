# Implementation Brief

## Inherited Intent Snapshot

- Requested change: Materialize the Formspark provider-contract surface (`_shared/libraries/formspark/INDEX.md` + `_shared/subroutines/forms/formspark.md`), the `forms-config-v1` provenance schema and per-project `forms.yaml`, and extend `validation/form-integration` so PASS requires delivery evidence — per the approved planning decision in `planning/plan.md`.
- Execution outcome sought: A validation PASS on a Formspark-backed lead form is backed by evidence the provider records submissions and the form ID traces from operator intake through the declared config to the rendered action URL; every framework-built Formspark form is wired through one documented surface whose normative rules live in exactly one place.
- Why this implementation matters now: Two silent-delivery failure modes (multipart `FormData` dropped with `formspark-status: empty`; wrong-but-live form ID) shipped to production and passed framework validation.
- Constraints and exclusions: No re-fix of the two remediated client sites; no fleet audit of shipped projects; Formspark-only first pass without precluding other providers; probes bounded, per-run consented, loudly labeled as test traffic; generated state stays in workspace deliverables (`.claude/docs/llm-context.md:98-99`).
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Every deliverable maps onto an existing host pattern: INDEX.md-fronted contract library, shared-subroutine frontmatter/section shape, frontmattered schema doc, README registration rows.
- Execution trigger: Operator approval advancing this issue to `I-ready`, then `implement-issue`.

## Implementation Scope

- New: `_shared/libraries/formspark/INDEX.md`, `_shared/subroutines/forms/formspark.md` (new `forms/` partition), `_shared/schemas/forms-config.md` (`forms-config-v1`).
- Extended in place: `.claude/skills/_shared/subroutines/validation/form-integration.md` (provider detection, static gate, provenance check, consent-gated probe, rewritten Return Values, report fields).
- Edited: `.claude/skills/_shared/subroutines/README.md` (subroutine + schema registration rows), `.claude/docs/reference-index.md` (two new entries), `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` (form-integration contract text), `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` (step 6 invocation) and `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md` (`forms.yaml` single-writer merge).
- Emitted at build time by wired projects: `/.spec/workspaces/[workspace]/deliverables/development/forms/forms.yaml`.

## Non-Goals

- Re-fixing the two client sites already remediated locally.
- Auditing or re-validating already-shipped form-bearing projects.
- Implementing providers other than Formspark (the `forms.yaml` shape must not preclude them).
- CRM-record or email-delivery verification; unbounded or unlabeled test traffic.
- Standing consent flags or config-stored probe permission; consent is per-run only.
- Restructuring dev-build-astro's batch partitioning, state machine, or verification gates — the build-time change is confined to invoking `forms/formspark` inside the existing step 6 and adding one merge item to the existing finalize pass.

## Deliverables

1. `_shared/libraries/formspark/INDEX.md` — single file, sole normative home of pinned Formspark facts: rules table (rule_id, category, severity, official-doc section citation) fronting short per-rule prose sections. Rules: endpoint shape (`https://submit-form.com/<id>`), static-POST requirements, JS/AJAX header/body requirements (`Content-Type: application/json`, `Accept: application/json`, `JSON.stringify` body), raw-`FormData` prohibition with the `formspark-status: empty` consequence, control fields (`_redirect`, `_append`, `_email.*`), honeypot convention, `formspark-status: ok|empty` response-header semantics. Every fact re-verified against the current <https://documentation.formspark.io/> at authoring time, not transcribed from issue text.
2. `_shared/subroutines/forms/formspark.md` — standard shared-subroutine frontmatter (`name: forms/formspark`, `type: shared`, `version`) and section order mirroring `validation/form-integration.md` (Purpose / Process / Output / Return Values / Usage from Skills / Notes / Reference). Covers static-POST and JS/AJAX wiring, cites library rule IDs without restating them, and defines the split write: per-page wiring emitted inline by the caller's batch; the `forms.yaml` entry (with `source` and `source_ref`) handed to the caller's single-writer finalize step for emission — never written from inside a parallel batch.
3. `_shared/schemas/forms-config.md` — `forms-config-v1` in the media-manifest shape: canonical path `/.spec/workspaces/[workspace]/deliverables/development/forms/forms.yaml`, top-level structure, per-entry field table (`provider`, `form_id`, `name`, `owner`, `action`, `mode`, `source`, `source_ref`), example block. Provider-neutral.
4. Registration: new `forms/` partition row for the subroutine and a `forms-config-v1` row in the schema table of `_shared/subroutines/README.md`; `forms/formspark` and `validation/form-integration` (currently unindexed) added to `.claude/docs/reference-index.md`.
5. Extended `validation/form-integration.md`:
   - Provider detection: action matching `https://submit-form.com/<id>` loads `_shared/libraries/formspark/INDEX.md` and activates the Formspark branch.
   - Always-on static gate (both modes): FAIL when submission JS posts raw `FormData` to a Formspark action — match the POST **body expression**, not the `FormData` constructor (`new URLSearchParams(new FormData(form))` is legitimate); check the subroutine's sanctioned emitted patterns first, generic heuristics second.
   - Two-link provenance check (Formspark branch, both modes): parse `forms.yaml` against `forms-config-v1`; FAIL on rendered-ID-undeclared, `source_ref` not resolving to `/.spec/shared/business/integrations/form-access-key.txt`, or missing `forms.yaml` on a Formspark-form-bearing project.
   - Consent-gated live probe (both modes): blocking per-run Y/N prompt immediately before one direct HTTP POST with library-sanctioned JSON headers and loudly-labeled test values ("TAMDOMA VALIDATION TEST — ignore" in fields and subject); assert `formspark-status`. The probe is a direct POST, never a browser-driven page submission. An unanswerable prompt (non-interactive run) resolves to declined → WARN with the delivery-unverified marker, mirroring `blocked_pending_operator_approval` (`.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts:138`) — never silent consent, never a hang. In fallback mode a consented probe still runs as a delivery diagnostic: a completed response proving `empty` FAILs; `ok` is recorded as evidence but the fallback verdict stays capped at WARN because client-side behavior was not verified.
   - Report fields: mode, consent decision, probe outcome, delivery-unverified marker.
6. Rewritten Return Values, verbatim per planning Fork 4: PASS (structure + client-side healthy + two-link provenance + consented probe asserted `ok`); WARN (structure passes, delivery unverified — probe declined/unavailable/errored — with explicit `delivery-unverified` marker; fallback never exceeds WARN); FAIL (structure broken, client-side validation missing, static gate hit, provenance violation, or consented completed response proved `empty`); SKIP (no form on the target page).
7. dev-build-astro routing: `forms/formspark` invoked from page-assembly step 6 (island/interaction wiring, `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md:129`); `forms.yaml` create/update merge added to `finalize/page-assembly-finalize.md` as another single-writer shared output.
8. Blueprint contract text: advertising-landing-page phase-5 references to `validation/form-integration` updated to the new verdict semantics (locate by content — the planning brief's line anchors 135/702 will drift); all six doc citations of `forms/formspark` verified to resolve.

## Risks

- **Lost update on `forms.yaml`** if the entry write lands inside parallel page-assembly batches. Mitigation is designed in: emission is finalize-owned by contract in both the subroutine (deliverable 2) and the dev-build-astro edit (deliverable 7) (`.claude/skills/dev-build-astro/SKILL.md:285`).
- **Unpinned intake-artifact shape.** Nothing pins what `form-access-key.txt` contains (`.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md:360` requires only existence). Execution decision gate: inspect a real intake artifact first. If the form ID is recoverable, pin the required parseable shape as a contract decision in `forms/formspark` inputs, `forms-config-v1`, and the blueprint's intake requirement, and enforce the strong ID-recoverable-from-intake check. If not, implement the weaker documented check — rendered ID matches `forms.yaml` and `source_ref` resolves to the intake artifact — and record the downgrade in the Review Addendum. No ad hoc dependence on one local sample.
- **Static-gate false positives**: gate on FormData-as-POST-body, not constructor presence.
- **Probe flakiness**: probe errored / incomplete response → WARN delivery-unverified; only a completed response proving `empty` FAILs.
- **dev-build-astro blast radius**: page assembly is state-machine-driven with verification gates; the edit must not alter batch partitioning or gate semantics — hence it lands last, after every surface it depends on exists and is verified.
- **Provider doc drift**: per-rule official-doc section citations make re-verification a bounded diff.
- **Line-number drift**: all blueprint/doc anchors cited by line in planning are located by content during execution.

## Ordered Execution Structure

Steps 1–4 are verifiable before the highest-blast-radius edit begins; all five ship in one change (validation's provenance check FAILs every project until wiring populates `forms.yaml`, so intermediate states are not shippable).

1. **Provider library.** Create `_shared/libraries/formspark/INDEX.md` (deliverable 1), verifying every fact against current official Formspark documentation.
2. **Wiring subroutine + schema + registration.** Create `_shared/subroutines/forms/formspark.md` (deliverable 2) and `_shared/schemas/forms-config.md` (deliverable 3); add both README rows (deliverable 4). Resolve the intake-artifact decision gate (Risks) here, since it fixes the subroutine's inputs and the schema's `source_ref` contract.
3. **Validation extension.** Extend `validation/form-integration.md` in one edit (deliverable 5): provider detection, static gate, provenance check, consent-gated probe, report fields.
4. **Contract + docs.** Rewrite Return Values verbatim per Fork 4 (deliverable 6); update the README row description for `validation/form-integration`; update reference-index entries; update blueprint contract text and verify the six `forms/formspark` citations resolve (deliverable 8).
5. **Build-time routing (last, highest blast radius).** Insert the `forms/formspark` invocation into page-assembly step 6; add the `forms.yaml` single-writer merge to `finalize/page-assembly-finalize.md` (deliverable 7).

## Review Addendum

- Intake-shape decision gate resolved to the **weaker documented check**: no real `form-access-key.txt` exists anywhere under the local checkout tree to inspect (glob for `**/form-access-key.txt` under `D:\Code\Tamdoma` returned nothing), so no parseable shape could be pinned as a contract decision. The shipped provenance rule is: rendered action ID matches `forms.yaml`, and `forms.yaml.source_ref` resolves to the intake artifact. The subroutine's Notes section documents that the caller extracts `form_id` from the unpinned intake artifact.
- `formspark-status` response-header semantics are absent from official Formspark documentation (verified 2026-07-02 across setup, AJAX, and troubleshooting pages); the library pins them as `observed-behavior` provenance from the reproduced production incidents, with official troubleshooting corroborating the silent-discard mechanism ("Formspark may treat the body as something other than JSON and silently discard it").
- QA review (2026-07-02): all eight deliverables verified present and contract-conformant in the worktree; all nine fixture cases walked against the rewritten `validation/form-integration.md` text and each yields the specified verdict; every `forms.yaml` write path is finalize-owned in both the subroutine's single-writer contract and the dev-build-astro finalize Step 7 (page-assembly step 6 explicitly forbids batch-context writes); every `forms/formspark` doc citation (creating-components, input-manifests, input-manifest, input-resolution, blueprint-quickref, `_template`) now resolves to the shipped surface; no findings required worktree fixes.
- QA note — reachability probe removed: the pre-change browser-mode `HEAD`/`OPTIONS` reachability probe and the "action-URL concerns" report field no longer exist for any form, including non-Formspark ones. This is a behavior deviation from a strict reading of the non-Formspark preservation constraint, but it is the direct consequence of the approved Fork 4 reconciliation (planning identified reachability probes as passing by construction and removed the "action path invalid" FAIL they fed); non-Formspark verdict semantics are unchanged. Accepted, not fixed.
- QA note — Return Values wording: the shipped Return Values match the plan's deliverable-6 compressed Fork 4 rendition clause-for-clause; they are not word-for-word identical to the planning `plan.md` Fork 4 bullets (e.g., "probe declined, unavailable, or errored" vs planning's "probe declined, browser/network unavailable, or probe errored before a completed provider response"). Semantics are identical; every verdict is achievable from permitted evidence. Also inherited from Fork 4 verbatim: the PASS bullet's provenance/probe clauses read as vacuous for non-Formspark forms — a strict-reading ambiguity carried from the approved planning wording, not an implementation defect.
- QA note — reference-index scope: four rows were added (library, wiring subroutine, schema, validator), where the plan's scope line said "two new entries" (deliverable 4 named only `forms/formspark` and `validation/form-integration`). The two extra rows register the library and schema surfaces the deliverables themselves created; judged in-spirit registration, not overreach requiring removal.
- QA note — the `git status` entry for `.claude/hooks/tests/context-loading-coverage.md` in the worktree is a line-ending (LF→CRLF) artifact with an empty content diff; no unlisted file was actually modified.

## Regression Checklist

Nine-case fixture matrix (each walked against the rewritten subroutine text, both modes where applicable):

- [x] Raw `FormData` posted to a Formspark action → FAIL (static gate), browser and fallback alike.
- [x] Rendered action ID undeclared in `forms.yaml` → FAIL.
- [x] Declaration whose `source_ref` does not resolve to the intake artifact → FAIL.
- [x] Formspark-form-bearing project with no `forms.yaml` → FAIL.
- [x] Consent declined → WARN with delivery-unverified marker; probe never fires.
- [x] Consented probe, completed response `formspark-status: empty` → FAIL (both modes).
- [x] Consented probe, `formspark-status: ok` → PASS in browser mode; WARN cap holds in fallback mode with the `ok` evidence recorded.
- [x] Fallback mode without probe → coherent verdict, honest evidence labels, capped at WARN.
- [x] No form on target page → SKIP.

Preservation constraints:

- [x] Healthy declared urlencoded static form: existing structure checks unchanged; no false FAILs.
- [x] Non-Formspark and no-form surfaces: behavior identical to pre-change. (Verdict-level behavior verified identical; one intentional deviation — the old browser-mode `HEAD`/`OPTIONS` reachability probe and the "action-URL concerns" report field were removed for all forms. Documented in the QA addendum bullet below; consistent with the approved Fork 4 reconciliation, which removed the "action path invalid" FAIL that probe existed to feed.)
- [x] `new URLSearchParams(new FormData(form))` wiring: not flagged by the static gate.
- [x] dev-build-astro batch partitioning, state machine, and verification gates: unchanged semantics.
- [x] No normative Formspark rule stated outside `_shared/libraries/formspark/INDEX.md` (subroutine, validator, blueprint cite rule IDs only).

Verification commands:

- [x] `bun run hooks:verify` after steps touching skill surfaces.
- [x] `bun run framework:verify` as the final gate (superset: contracts, docs drift, skills scan — `package.json:56`).

## Rollout Notes

- Single change: all five steps land together; there is no shippable intermediate (see Ordered Execution Structure preamble).
- The stricter validator intentionally blocks Formspark misconfigurations pre-deploy; it must not regress no-form or non-Formspark validation paths (preservation constraints above).
- Accepted, documented probe cost: one client-visible labeled notification email and one plan-quota submission per consented validation run.
- The probe consent prompt is per-run and blocking; unattended runs degrade to declined-WARN by design — document this in the subroutine's Usage notes so CI-style invocations are not misread as failures.

## Done Means

`forms/formspark` exists at the doc-cited ID and is invoked by page assembly with finalize-owned `forms.yaml` emission; all normative Formspark facts live once in the library; the extended `validation/form-integration` FAILs both shipped failure modes statically/provenance-wise, PASSes only with consented `formspark-status: ok` evidence, and its Return Values are achievable from permitted evidence; the nine-fixture matrix and `bun run framework:verify` pass.

## Grounding Anchors

- `.claude/skills/_shared/subroutines/validation/form-integration.md`
- `.claude/skills/_shared/subroutines/README.md`
- `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md`
- `.claude/skills/_shared/schemas/media-manifest.md`
- `.claude/skills/dev-build-astro/SKILL.md`
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`
- `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md`
- `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts`
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`
- `.claude/docs/llm-context.md`
- `.claude/docs/reference-index.md`
- `package.json`

## Doc/Code Tensions

- Codex's checklist referenced "the repo's framework verification command"; confirmed against `package.json:56` — `framework:verify` exists and wraps `hooks:verify` plus contract/docs/skills scans (confirmed). Both commands are pinned in the Regression Checklist.
- The intake artifact `/.spec/shared/business/integrations/form-access-key.txt` is blueprint-required to exist but has no pinned content shape — the provenance chain's strong form is undecidable until execution inspects it (carried as the execution decision gate in Risks).
- Planning-brief line anchors into the advertising-landing-page blueprint (135, 702) are drift-prone; execution locates edit sites by content.

## Addendum Log

- 2026-07-02: Scaffold created at issue import; awaiting planning synthesis.
- 2026-07-02: Implementation synthesis — both independent positions plus both rebuttal addendums merged into this execution brief. Adopted: Claude's single-writer `forms.yaml` split (Codex concurred), page-assembly step 6 insertion (both), direct-POST probe with Codex's both-modes widening, Claude's validation-before-build-wiring ordering, Codex's intake-shape contract-decision framing merged with Claude's inspect-first gate, Codex's doc-pinning and nine-fixture matrix, and the confirmed `framework:verify` final gate. Codex's pre-synthesis plan-migration step resolved as moot — this synthesis is the migration.

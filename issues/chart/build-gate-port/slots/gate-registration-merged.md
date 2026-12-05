# Merged notes: gate registration

Sources: gate-registration-A.md, -B.md, -C.md, written blind, 2026-12-03, main 7277b65be1.

## Q1 options

- Keep (A,B,C): register `variant-parity` and `csp-freshness` on route `build-verify`, delete both prose steps in `post-build-gate.md`. Reason: both steps already block by prose (post-build-gate.md parity bullet, CSP pre-check), so only the path changes (A,B); one-gate-path (#824) left exactly these two for these leaves and `one-gate-path.test.ts` criterion 6 pins them in prose until then (A,B,C); the checker's caller-chosen `--analytics`/`--forms` keeps #810's defect class alive, while the registry binds them from the handoff (A,B,C). Cost: parity CLI change, fixture moves, gate-binding tests (A,B,C).
- Drop (none): leaves two unrecorded prose gates and the #810 class alive. B withdrew its map reason ("newly blocking gate"): wrong on the facts.
- Keep CSP, drop parity (B's second choice, C's open question): cheapest truthful option; leaves one prose gate and its pin.

## Where parity gets the mockup file (slots differ)

- Bind `chosen_variant_path` on development-build-verify in all five blueprints and make it `required` in `phases/build-verify.md` (A,C). Every placeholder must be a required input or binding fails `GATE_INPUT_UNBOUND` (C: verification-gates.ts, gate-input-sources.test.ts).
- Derive it from what build-verify already binds: the manifest's `variant` field plus `bundle_path` (B), to avoid repeating #810's mini-blueprint omission trap. B says the leaf must first confirm the field identifies the file.
- Fact checked by A after the notes: the `variant` field has no fixed form. Buffalo: `"final.html"`; tamdoma website: `"/.spec/shared/business/case-studies/pregled/index.html"`; declared-surfaces fixture: a repo-relative path. contracts.md says only "The chosen variant HTML file".

## Evidence (agreed)

- post-build-gate.md parity bullet and CSP pre-check (A,B,C).
- one-gate-path/brief.md What; one-gate-path.test.ts criteria 3 and 6 (B,C).
- verification-gates.ts unbound-placeholder failure `GATE_INPUT_UNBOUND`; directory artifact `GATE_ARTIFACT_NOT_FILE` (B,C).
- `component_library_path` on build-verify is the components folder, not an HTML file (A,C); resolve file-or-folder as `componentMapCandidateDirs` does (A) or stat (C).
- forms_path, analytics_config_path, component_library_path already required on build-verify (B,C); advertising-landing-page.md and _template.md need checking for component_library_path (B,C).

## Pitfalls and what removes each

- Mini-blueprint omits a new input (B,C): the runner fails `GATE_INPUT_UNBOUND` naming the key, loud (A,B,C); B removes it by adding no input.
- Sites with no `_variant-code/` (A,B,C): no-op line, exit 0.
- Artifacts (C): `artifacts: []`, since the report is not written on a no-op and the out folder is refused.
- Timeout (B): sized like `first-paint`, 600000 ms.
- Freshness order (B): it needs `dist/.build-origin.json` from the build; the leaf proves freshness passes through the runner on a fresh build.
- page-assembly-finalize also carries post-build-gate (A): build-verify follows it in every blueprint, so the gate still runs once per build.
- Two leaves edit post-build-gate.md and verification-gates.json (B): CSP leaf after the parity leaf. one-gate-path.test.ts criterion 6 is updated in each leaf (C).

## Open questions raised

- Port and registration as separate leaves, the port landing first byte-true to the walk (B). A: a split-proposal item.
- `whole-skill-default.md` may carry the same hand-run commands (B). A: checked at leaf writing.

## Points where slots differ

- Variant input source: bind (A,C) vs derive (B).

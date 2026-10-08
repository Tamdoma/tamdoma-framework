# Verification

Verification has two layers:

1. hook-owned deterministic deliverable verification
2. explicit blueprint-authored `test-verify` phases

## Deterministic Deliverable Verification

After a non-manual, non-internal skill phase completes, hooks verify:

1. the execution log exists and is non-empty
2. legacy top-level deliverable paths still resolve when present
3. output paths declared in the handoff exist on disk
4. canonical deliverables referenced by the handoff or log exist
5. scanned canonical deliverables do not contain the literal tokens `[TODO]`, `[PLACEHOLDER]`, or `[Your `, or a case-insensitive `lorem ipsum` match
6. shared outputs promote successfully before progression

If these checks fail, progression does not advance.

This token check does not judge authored completion. `test-audit-deliverable` owns that judgment, including whether text is quoted client copy or unfinished authored content.

## Explicit Verification Phases

Blueprint authors add `test-verify` when they want deeper cross-reference checks after risky output phases.

Recommended placements:
- after content extraction
- after content writing
- after component build / composition realization
- after rendered page assembly

Recommended subroutines:
- `verify/content-extraction-coverage`
- `verify/content-writing-coverage`
- `verify/component-coverage`
- `verify/invariant-adherence`
- `verify/render-coverage`
- `verify/meta-content-coverage`

## Verdict Contract

Every `test-verify` verdict must carry a `coverage_basis` field:

```text
coverage_basis: { scope: "census" | "sample", surface: string, renditions: string[] }
```

- `scope` declares whether the check enumerated its full surface (`census`) or a representative subset (`sample`).
- `surface` names what was searched.
- `renditions` names which representations of one logical source were checked.

A verdict without `coverage_basis` is invalid. Log-form verdicts carry it as a `coverage_basis:` line; machine-checked reports enforce it by schema.

## Verifier Allocation Rule

Deterministic defects detectable from an upstream artifact must be allocated to the
earliest verification phase that holds that artifact. Downstream audit phases
(such as `seo-validation` via `test-audit-technical-seo`) serve only judgment-bound
checks — keyword-density curves, link-graph anchor distribution, schema-quality
judgments, JSON-LD semantic validity beyond parse correctness, route-class
indexability policy.

Concretely, when an artifact is present at phase N, every cross-reference that
can be expressed as a deterministic per-record assertion against that artifact
belongs in the verification subroutine that runs at phase N — not at phase N+k.

## Sanctions

A matching entry in `.spec/workspaces/<workspace>/sanctions.yaml` downgrades a
gate finding to WARN citing the entry's `authority`, `justification`, and `date`.
Sanctioned findings stay visible in gate output; no entry suppresses a finding.
Hard contract errors always block and are never downgraded. Absent an entry the
gate default applies. A malformed register fails validation.

## Execution Order

```text
skill completes
  -> log recorded
  -> deterministic deliverable verification
  -> shared-output promotion when needed
  -> checkpoint or auto-advance
  -> explicit test-verify phase only if the blueprint inserted one
```

## Notes

- `test-verify` is modeled as a normal skill phase, not hidden hook behavior.
- Verification-gate scripts remain separate from deliverable verification and may still block progression for skill-specific contract failures.
- When a step ends with problems, triage follows [residue-triage.md](./residue-triage.md): report every problem in plain words and take the operator's per-problem answer.
- Manual and internal phases do not receive automatic deliverable verification beyond normal log handling rules.

# Impeccable Two-Pass Audit Contract

## Purpose

The design gate separates deterministic pass-1 checks from future model-judgment pass-2 checks. Pass 1 is enforceable today. Pass 2 is deliberately blocked until the runtime can guarantee structured output.

## Pass 1

Pass 1 loads `INDEX.md`, validates every listed pass-1 rule file, then scans source artifacts resolved from the phase handoff. Any unwaived `hard-fail` match emits `HALT: VALIDATION_FAIL: anti-ai-design-smell`.

Density-capped rules with `threshold.state: requires-calibration` emit findings with `blocking: false`. They exist to collect evidence without silently turning uncalibrated heuristics into hard policy.

## Pass 2

Pass 2 runs only when the runtime can enforce the structured-output schema in `validation/anti-ai-design-smell`. The current skill frontmatter uses `disable-model-invocation: true`, so pass 2 cannot run and must emit:

```text
HALT: VALIDATION_BLOCKED: anti-ai-design-smell: pass-2 runtime cannot enforce structured output
```

Fixture proof records this HALT mode in `fixtures/pass-2-stability.json`. Future activation replaces fixture HALT proof with runtime-capture proof in the same file.

## Expected Artifacts

The validator writes:

- `impeccable-audit.json`
- `impeccable-audit.md`

Each JSON rule result includes `pass_2_applicability: applicable | non_applicable`. Non-renderable artifact classes must include `pass_2_non_applicable_reason` when marked `non_applicable`.

## Framework Verification

`test:audit-design-impeccable` is a standalone script and part of `framework:verify` because the gate touches shared libraries, skill shape, design skill redirects, browser policy, docs, and blueprint phase manifests. This differs from blueprint-bounded fixture suites whose blast radius stays inside one workspace family.


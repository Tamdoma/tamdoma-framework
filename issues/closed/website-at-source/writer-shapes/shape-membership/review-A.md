# Review A: shape-membership

Base `3761ce3f62`, reviewed head `a922629c4` (verify receipt on `0b336b242` + two trailer-only commits).

## Scope reviewed

Full diff `3761ce3f62..a922629c4`: contract exports, both consumer rewires, validator Gate 4.7 +
contracts rule 17, components-step prose (`["hero"]`, `block_shapes`), two canonical sections,
membership fixtures + `validateShapeMembership`, runner swaps (`package.json`, `aggregation.test.ts`,
`reader-consistency.test.ts`), test commits and trailer citations.

## Verification evidence

- `check-criterion-composition-rules-*.log` — `[PASS] composition rules fixtures verified`; the
  three membership fixtures (negative/`COMPONENT_SHAPE_MISMATCH` on `comp-hero`,
  undeclared/`COMPONENT_SHAPE_UNDECLARED`, positive/Buffalo-shaped) all run and assert.
- `check-criterion-contract-test-*.log` — 6/6: union cases, no-second-copy greps, `["hero"]`,
  canonical files, `block_shapes`.
- `check-criterion-sections-scan-*.log` — `COMPLIANT`, fixtures=6 violations=0.
- `check-regression-hook-tests-2-*.log` — 151/151; `check-regression-aggregation-*.log` — 2/2;
  `check-hooks-typecheck-*.log` clean; `akrogon verify` green on `0b336b242`.

## Judgment

- Union semantics in `componentRequiresShape` is the smallest rule preserving each retired copy's
  refusal power (prefix under the TS copy, signals under the JS copy, `content_rendering` under the
  TS fixture path, optional-category exemption under the JS copy). Verified: no committed map or
  fixture changes verdict; fidelity replay map satisfies the union; `sections:scan` unchanged.
- Gate 4.7 documents exactly the verifier's semantics, including map-sweep ordering and deferrals;
  contracts rule 17 fills the pre-existing numbering gap; both `HALT:` codes literal — the docs
  assertion is function-checked.
- Canonical files follow `client-gallery.md`'s structure, name verified roles/props only, and cite
  the Buffalo compositions they mirror; `zero_card_grid` text is quoted from the recorded Buffalo
  rationale verbatim.
- Proof-command correction (`node`→`bun` on three call sites) meets the equivalence guard: same
  fixtures and cases run, missing `HALT:` docs still fail the docs assertion (planning-era red log).
- Model-authored surfaces (validator gate, canonical templates, prose contract rows): keys valid,
  references resolve, choices readable; the choice parts read as stated in plan.md.
- Report maps each criterion to its proof with kept logs; no paid launches, matching plan.

## Findings

### Nits

- N1 — `.claude/docs/llm-context.md` L165 lists only `SECTION_SHAPE_UNDECLARED`,
  `SECTION_SHAPE_MISMATCH`, `COMPONENT_SHAPE_UNDECLARED` as the shape-alignment halt family.
  The leaf's new `COMPONENT_SHAPE_MISMATCH` fires only at finalize (inside the composition step),
  not on the writer/extractor/component surfaces that line describes, so the sentence is still
  true; promoting the new code there is a docs judgment B may weigh. No consequence today: the
  line is an overview, not a contract.
- N2 — `shape-membership-negative` halts `COMPONENT_SHAPE_MISMATCH: //hero …` for `page: "/"`:
  `pageLabel` + `sectionLabel` produce `//hero` since the content-source id is `hero`. Cosmetic;
  the section is still unambiguously named. A `customSlug`-style normalization exists two
  functions up and could trim the slash.
- N3 — `shape-membership-contract.test.ts` doc assertions (`toContain('["hero"]')`,
  `toContain('block_shapes')`) match literal contract text. Acceptable under the literal-runs
  clause, but brittle to rewording the same contract; noted as the leaf's known coupling.

## Verdict

`nits` — no Fix: every done-criterion has a green proof on the reviewed head, no contract broken,
no maintainability defect with a consequence today.

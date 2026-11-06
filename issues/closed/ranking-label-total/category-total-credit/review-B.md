# Review B: category-total-credit

Date: 2026-11-06. Phase: check.review. Verdict: **ready**.

- Base: `b30897538c0b2fe2bfe6607addd142c1a1d95fb5`.
- Reviewed head: `577dc588b2d0744f3b46e66462395493e8166420`.
- Reviewed the complete initial diff against brief C1–C5, design, plan D1–D11, implementation report, and affected caller contracts. Working tree was clean. No peer review was read.

## Findings

No Fixes or Nits.

The exemption masks individual total occurrences, preserves offsets, reads owner names from unmasked prose, and checks every enclosing heading section. Supplied bindings still resolve before masking. The field path and existing attribution rules remain unchanged. The final deriveRankingLabel repair uses the same derivation as parseRanking on validated dossiers while retaining the existing empty-geography caller behavior.

The shared location reaches review and non-review assembly and verification, and record-fixture-weave. No additional caller implementation is needed. The recorded Apollo House owner-guard failures remain intentional under the locked design.

## Verification

Existing proof was read back with `akrogon log`; no unchanged suite was rerun.

| Criterion | Evidence and judgment |
| --- | --- |
| C1 | Recorded replay covers all 22 sentence excerpts, committed-page parity, and Source-line-removed pages. The current unit run passes. An independent local integrity audit confirms all excerpt sentences are verbatim slices and all Source-removed pages differ only by deleting complete Source lines. |
| C2 | Seven refusal tests pass, including sentence and nested-heading owner guards, unrelated equal-valued figures, invalid bindings, missing bindings, and unchanged field coverage. |
| C3 | All three no-total excerpt matrices pass. With no totals, the mask returns its original input and the existing coverage scan retains its behavior. |
| C4 | Both assembly cases and the checkPage positive/negative case pass through the real callers. |
| C5 | Read the Writing brief bullet at quickref.md:48. It expresses the unconditional quoted-label/criterion exception, otherwise the two of-forms, and the owner-name/source restriction. |

Kept evidence, paths relative to this leaf's `implementation/` directory:

- `check total-credit-unit: 0 check-total-credit-unit-1793967678094-2901650.log` — 19 pass, 0 fail, 64 assertions.
- `check total-credit-callers: 0 check-total-credit-callers-1793967681577-2901853.log` — 3 pass, 0 fail, 8 assertions. The report combines the two planned caller invocations into one run with the same `--isolate`, `-t category-total-credit`, and both planned files. The log contains every planned caller case. This preserves the tests and cases; no planned case or runner configuration was skipped or disabled.
- `check total-credit-unit: 1 check-total-credit-unit-1793966838052-2828669.log` — red before the implementation, including recorded total-only excerpts. Together with the current green run, this establishes the deliberate absence of the exemption makes its proof red.
- `check total-credit-V1b: 1 check-total-credit-V1b-1793966913083-2835698.log` — dropping the owner guards makes their refusal tests fail. This is intentional negative proof, not an unresolved configured check failure.
- `check u2-quickref: 0 check-u2-quickref-1793967159989-2857594.log` — writer rule at line 48.
- `check cheap: 0 check-cheap-1793967699317-2902160.log` — configured verification passed. Receipt `71b3048f-d034-4c14-becf-fa285a2d2076` binds that result to the reviewed head, tree `3dc4f6e89420304cd22b6538ad6ad59f2b0404b5`, with setup exit 0.
- `check b-receipt: 0 check-b-receipt-1793967845336-2924389.log` — receipt and last test-input commit inspection. Tests and fixtures last changed at `3718c845c38735072ce300463c6286530dd006c5`, before the current green proofs. No package, lockfile, AREA.md, or lesson-list changes appear in the diff.
- `check b-fixture-integrity: 0 check-b-fixture-integrity-1793967857694-2925218.log` — 13/4/5 verbatim excerpts and exact Source-line derivatives. The earlier `b-fixture-audit` stdin invocation ran no audit and is not evidence.
- `check b-diff: 0 check-b-diff-1793967752756-2917071.log` — reviewed SHAs, full commit messages, change inventory, product and writer-rule diff.

The implementation's earlier label-derivation regression was repaired before the reviewed head. Current unit/caller proofs and the configured verification receipt are later than that repair. No known-red disposition is required.

## Test-Change trailers

The only pre-existing files matched by `src/test-files.ts` that change are the two caller test files. Commit `3718c845c38735072ce300463c6286530dd006c5` carries both trailers:

```text
Test-Change: .claude/skills/write-satellite-content/test/assemble-page.test.ts adds the 'category-total-credit through assemble' describe (recorded total-only excerpt assembles clean, provider-owned 15 flags); no existing expectation changed
Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts adds the 'category-total-credit through checkPage' describe and a targetCity parameter on writeConfig (default 'Tucson' unchanged); no existing expectation changed
```

Both cite the commit's category-total-credit brief/#566 outcome and implement C4. Existing expectations are retained. The helper's default remains Tucson. New tests and fixture files need no old-expectation correction source.

## Documentation and operations

Opened docs/reference-index.md, .claude/skills/AREA.md, write-satellite-content/SKILL.md, quickref.md, and the fixture README. The changed documented behavior matches C5. No AREA.md changes or deleted area pointers require a path listing. No lesson removal or reusable Nit remains.

No live or paid operation was launched in this review. The plan and report use local recorded replay only; their logs and timing entries show no unexplained covered launch. Grants consumed: none. Operator actions: none.

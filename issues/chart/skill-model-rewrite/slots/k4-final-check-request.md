# Final-shape check: K4 answers 3 and 5a

Read `forks/contradictions.md` (Answer section) and `slots/contradictions-merged.md` section 4. Operator answer verbatim: "1a | 2a | 3 - I'm leaning towards A but I don't want any personal approvals in the process. Of course I approve of everything automatically | 4a | 5a"

Write exactly `slots/k4-final-check-<your slot letter>.md`. Short. Disagreements only, with file:line evidence.

1. Answer 3 removes per-row operator approval for fixes that change tests, fixtures, byte-stable client text or delete unused text. Propose the smallest replacement guard that keeps the safety 3a promised without a human: who signs off, what each such row must record, what stops a test being weakened to pass. Also say whether dead-text removal stays safe with no human (consumer projects may still run old phases, K11).
2. The answer may also mean no personal approvals anywhere. That would cover 1a's no-evidence rows, 4a wrong facts, and scope 5a stale facts (forks/scope.md Answer). Say what should decide a no-evidence row if no human does, and the failure that invites.
3. 5a: pageType keeps CUSTOM/SECONDARY/uppercase TYPE. The three consumers that mean "which page" read the TYPE column instead: `write-content/subroutines/prep/extract-unit-specs.md:602-620`, `dev-build-astro/subroutines/phases/page-assembly.md:131-136`, `design-create-components/scripts/verify-local-business-coverage.ts:141-143`. Check each consumer: does TYPE give it every value it needs (e.g. `service-detail`, `industry-detail`, `about`, `privacy`)? Name any value TYPE cannot express, and whether the verifier repair belongs in this chart (fix commit) or a code leaf.

Write only that file. Edit nothing else.

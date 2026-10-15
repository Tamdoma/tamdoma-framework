# Issue 208 owner

## Question
Operator chose 3a at handoff review 2026-10-13 (`1a | 22a | 3a |`): add Tamdoma/tamdoma-framework#208 to flaky-test-fixes. #208 is already a Source in handed-off framework chart `issues/chart/merge-gate/INTAKE.md:90`, whose CHART.md:22 records "#208 scratch rule: no live conflict". No leaf carries it and it is still open on GitHub. Move it to flaky-test-fixes as the completion owner, or leave it with merge-gate?

### Carries
- [flaky-tests](flaky-tests.md) 4a.

## Findings
- #208: parallel `framework:verify:core` lanes share one tree; tests writing fixtures inside the repo race with tree-walking suites. One bounce (hero-role-fields). One case fixed in 5b7da1ff5. 22 test files still write under repo `.temp/`.

## Taken
Operator 2026-10-13: `1a`

flaky-test-fixes is the completion owner of #208: its `sources` carry the identity, its brief adds the in-repo scratch sites and a done-criterion. merge-gate's handed-off records stay unchanged. Reason: no leaf owned #208 and it is open. Foreclosed: 1b leave with merge-gate.


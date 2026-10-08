---
slots:
  a: {harness: pi, model: meta/muse-spark-1.3, effort: max}
---
# Issue: phase-outcomes

- [selection-active-set](selection-active-set/brief.md): free design count, one active artifact set, guarded selection writer and operator-design import
- [unit-outcome-evaluator](unit-outcome-evaluator/brief.md): one shared per-unit outcome for every batch unit, read by retries, prep and close
- [residue-triage](residue-triage/brief.md): accepted residue as its own outcome, orchestrator triage per problem, one scope-aware disposition
- [phase-close-obligations](phase-close-obligations/brief.md): a phase closes against current obligations keyed by walk, phase and unit
- [excluded-worker-stop](excluded-worker-stop/brief.md): selection retires excluded obligations and stops excluded workers with confirmed termination

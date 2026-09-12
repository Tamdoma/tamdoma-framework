# 2026-09-12 injector-and-routes: leaf-log record vs criterion

## Case

Brief criterion 2 required the consumer-repo port differences to be "handled, recorded in the leaf log", naming three: route input (skill `routes:` vs `handoff.subroutines`), the workspace→principles map matching `_principles/`, and the flat `libraries.required` fallback.

## Evidence

The implementation report described the port in one sentence ("filename-scan blueprint lookup, prefix-derived principles, strict errors") without listing the three named differences. Review A recorded it as N2 — the handling was verifiable in code, the record was thin. Not repaired: the report is a historical artifact and the differences are documented in `plan.md` D1/D5/D9 and `rebuttal-A.md`.

## Learning

When a done-criterion enumerates items to record, the report should name each item verbatim. A prose summary of the same work does not satisfy the record requirement and costs a review round-trip to verify.

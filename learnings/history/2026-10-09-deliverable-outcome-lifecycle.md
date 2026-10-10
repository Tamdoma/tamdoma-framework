# Preserve verification outcomes through their lifecycle

Date: 2026-10-09. Case: deliverable-obligations initial slot B review, head fa36ead84107c5fcc264d9826f26d5170637ae37.

Evidence: issues/open/log-contract/deliverable-obligations/review-B.md F1-F3 and implementation/review-B-probes.log. A false placeholder check produced empty structured failures and the real approval hook approved. Unknown problems shared one phase-level ID across attempts and lacked the skill field used by the no-dispatch approval filter.

Learning: when verification becomes durable triage, trace every failing check through recording, dispatch-scoped identity, recheck, acceptance and expired-dispatch handling. A verifier-only false assertion cannot prove refusal. Exercise the operator boundary for each distinct failure representation and each dispatch-retention state.

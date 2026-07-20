# Dry-Run Feasibility Phase

## Purpose

Validate whether the planned site can be woven without generating prose.

## Procedure

1. Execute `validation/preflight`.
2. Check body-link feasibility against page-kind anatomy.
3. Check dilutor count ranges against planned dilutor payload.
4. Check planned dilutor URLs against the network ledger snapshot.
5. Write `04-content/dry-run-report.json`.

## Output

The report records `site_id`, input hashes, checked pages, body-link feasibility, dilutor feasibility, and halt codes that would block a real run.

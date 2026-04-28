# Technical SEO Orchestration

## Mode Routing

`scope` chooses the Direct Mode route when `handoff.subroutines` is omitted or empty:

| scope | selected phase |
|---|---|
| `setup` | `phases/whole-skill-setup` |
| `crawl` | `phases/whole-skill-crawl` |
| `planning` | `phases/whole-skill-planning` |
| `validation`, `full`, `crawl-only`, `architecture-only`, `security-only` | `phases/whole-skill-validation` |

A non-empty `handoff.subroutines` array is mandatory and ordered. Execute those targets inline after startup.

## Planning Flow

Planning mode reads the IA deliverable, determines LOCAL/NATIONAL/ECOMMERCE scope, applies the hybrid ecommerce rule when `has_ecommerce` is true, executes the selected planning leaf procedures inline, and writes metadata/schema deliverables plus an execution log.

## Validation Flow

Validation mode detects live-site versus codebase audit mode, reads the default-loaded technical SEO libraries, evaluates the applicable crawlability, indexation, architecture, schema, international SEO, security, mobile, and on-page dimensions, classifies findings by severity, and writes the audit report plus execution log.

## SEO Spider Flow

Setup mode runs doctor-first preflight until the environment is ready or a real external blocker remains. Crawl mode runs the remote crawl, then verifies latest, manifest, and raw export artifacts before returning success.
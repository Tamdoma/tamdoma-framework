# Review mode composition

## Question
Q1: In client review, does the Lens wrapper hand /api/* to the upload handler, or does the upload handler wrap the wrapper?

### Carries
- assertReviewConfig requires run_worker_first true (deploy-core.ts:663-690).

## Findings
See INTAKE.md Agent findings.

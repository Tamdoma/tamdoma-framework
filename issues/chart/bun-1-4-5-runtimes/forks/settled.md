# Settled: register Bun 1.4.5

## Question

How does the frozen renderer list come to admit host Bun 1.4.5?

## Findings

- record-expectations.ts appends a Bun version only after every expectation reproduces (record-expectations.ts:704-714). The probe reproduced all 51 versions (INTAKE.md `## Agent findings`).

## Taken

The operator decision relayed by t1xw: run the sanctioned path record-expectations.ts on Bun 1.4.5; stop and report on any mismatch; no hand edit of runtimes.json; no Bun downgrade. No mismatch occurred.

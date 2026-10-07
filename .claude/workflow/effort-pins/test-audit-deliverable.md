# test-audit-deliverable pin basis: claude-sonnet-5-5 / medium

Basis for the `EFFORT_ORACLE` `paired_check` entry in
`.claude/workflow/scripts/contracts-verify.ts`.

The `placeholder-binding-scope` leaf requires a live proof with the
`test-audit-deliverable` child on Sonnet 5.5 (brief done criterion 4, plan
D10). `context: fork` skills run under their frontmatter `model` pin, so the
skill pins `claude-sonnet-5-5` for the forked audit session to be dispatchable
on sonnet.

The operator chart required only a model move; effort stays `medium`, matching
the pre-change pin. The leaf's consumer proof at
`issues/open/placeholder-scope/placeholder-binding-scope/implementation/proof-test-audit-deliverable.md`
records the paired check.

# Leaf review brief (slot D), issue website-url-blocks

You are slot D. A drafted two leaf contracts for the second website-url-rule issue: /home/ivan/Work/infra/tamdoma/framework/issues/chart/website-url-rule/slots/leaf-drafts-2/ (ISSUE.md, block-changes/, emdash-routes/: brief.md, design.md, readiness.yaml, state.yaml). The binding decisions are the Taken sections of ../forks/blocks.md and ../forks/emdash-routes.md, which you checked earlier. The operator approved W1–W5 on 2026-11-14T08:38:23Z. Leaves build-routes and url-rule are merged on main (c511720e62), and #620 is closed.

Review as the implementer would, on main as it is now:
1. Can each done-criterion be met within the leaf's owned surfaces, with no guessing? Name any criterion that rests on something unproven (check readiness.yaml proofs and their limits) or that names a test file, assertion or count.
2. Is every binding decision either carried or explicitly excluded? Is anything carried wrongly?
3. Are the corrections marked [C] in each design.md sound (helper inline in the kit writer plus a parity test, W4 dist timing, leading-slash pattern, 63-character limit in the schema API)?
4. Anything that would break or invite trouble later.

Return findings only, each with evidence (path:line or a command you ran and its result). Write "none" if you find nothing. Free local probes are fine, and you must delete their scratch. Run no paid or model call.

SECURITY: never read .env files (.env.example included) or token values. Read-only in the repo.

Write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/website-url-rule/slots/leaf2-review-D.md, then run:

hc send t3k "done D: /home/ivan/Work/infra/tamdoma/framework/issues/chart/website-url-rule/slots/leaf2-review-D.md"

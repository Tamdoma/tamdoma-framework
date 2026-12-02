# Synthetic wrapper proof can miss caller catches

Case: audit-errors review B, F1, 2026-10-10. The reporting selfcheck calls capture directly, while a real Lighthouse fixture catches runNamedCheck errors and replaces them with a generic condition failure.

Evidence: review-B.md at issues/open/merge-gate/audit-errors records the passing 13-assertion selfcheck and a probe using the existing malformed Lighthouse command output. The real catch loses the original URL message and audit-core.ts:1316 stack. Removing the catch in an isolated comparison retains both. Both runs continue and exit 1.

Learning: when judging diagnostic coverage, trace errors through the real caller's catches and verify a representative caller path. A synthetic wrapper-only proof does not establish that callers preserve the same message and stack. This is a judgment lesson: choosing representative paths and distinguishing expected from unexpected exceptions requires review, rather than a fixed text-pattern guard.

Transferred 2026-12-01 to /home/ivan/.akrogon/releases/6305f37da31b9527aed7220ba75420f5d424b98c/skills/plan-issue/SKILL.md § plan.synthesis "plan.md maps each done-criterion's mechanical behavior" at release 6305f37da31b9527aed7220ba75420f5d424b98c, approved by Ivan Juras

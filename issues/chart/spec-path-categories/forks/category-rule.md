# Category rule

## Question
Q1. Where does the set of legal deliverable folder categories come from: none (any well-formed segment), a hand-kept list with `seo`, `audit`, `voice` added, or a list derived from declarations?

## Findings
- The allowlist (`.claude/hooks/validation/validate-spec-path.ts:104-136`) can only hold the 8 skill-prefix categories plus orchestrator and user; its orchestrator parse matches the same prefixes and the catch duplicates the list (A,C).
- Shipped writers use `seo`, `audit` and `voice` folders that no prefix produces (B,C). Reproduced blocked on main 92b9f3131 (A).
- The category segment is not a safety boundary: traversal (:609), cross-workspace namespaces (:577-591), framework-owned families (:51-57) and malformed shapes (:605-607) carry the protection (B,C).
- Derivation depends on placeholder-rooted prose declarations and client-repo file sets, and the catch fails closed (B,C).

## Taken
Operator 2026-10-13: "1a |". 1a: deliverable categories are open. Any well-formed lowercase-and-dash segment in a known lane shape is accepted. Traversal, cross-workspace, framework-owned and malformed-shape blocks stay. The orchestrator parse and the duplicated fallback list are removed. Typo cost accepted: a misspelled category creates a wrongly named folder.

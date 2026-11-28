# Case

Offer-analytics-join slot B review, 2026-09-30. A guide test locates operator instructions by exact phrases, then substitutes placeholders inside the assertion.

# Evidence

`.claude/hooks/tests/analytics-config-contracts.test.ts`, `assertImplementationGuideOfferGate`, searches for `exports the container first` and `no Deleted rows`. The current suite passes. Review B N1 is nonblocking because no current generated guide failure was established.

# Learning

For agent-authored operator instructions, validate artifact references, bound values and the behavior they require. Exact prose checks reject equivalent instructions without demonstrating a broken contract. Keep literal checks for executable commands, numeric values and fixed references.

## Case: heading-only-ref, 2026-11-05

Slot B review N1 at head `d3ea4ee1b0ca8b3644bfd2cc48c334eaf225d851`.
`.claude/hooks/tests/heading-only-instructions.test.ts:33` requires
`@heading` and `steps` or `rows` on the same physical line. A line wrap can
preserve the instruction's meaning while failing that regex. The current
criterion run passes all 17 tests, so this remains a nonblocking concern.

Evidence: leaf `issues/open/composition-finalize-findings/heading-only-ref/review-B.md`;
`check review-b-final-audit: 0 implementation/check-review-b-final-audit-1793874555052-3858390.log`;
`check final-resolver: 0 implementation/check-final-resolver-1793874369701-3684634.log`.
Logs are relative to that leaf.

Learning: mechanically check the literal ref syntax. Judge whether the
instructions explain its use without requiring particular English words
on the same physical line.

Transferred 2026-11-25 to /home/ivan/.akrogon/releases/4325f9ce566c5d8588f84b7a214422e1dffe62a0/skills/chart-issues/assets/standing-design.md § Standing design lines "A script decides only what has one right answer" at release 4325f9ce566c5d8588f84b7a214422e1dffe62a0, approved by Ivan Juras

# Kit Resolver Index

This file is an index of per-kit resolvers. It does not duplicate per-entry resolver rows. Runtime consumers read the appropriate per-kit index directly.

| kit | resolver | source_types |
|---|---|---|
| ahrefs-signal-reference | ahrefs-signal-reference/INDEX.md | vendor_documentation, search_documentation |
| patent-reference | patent-reference/INDEX.md | patent |
| data-studies | data-studies/INDEX.md | data_study |
| humanizer-contract | .claude/skills/_shared/libraries/humanizer-contract/INDEX.md | humanizer_contract |
| disavow-rules | disavow-rules/INDEX.md | disavow_rule |
| toxicity-rules | toxicity-rules/INDEX.md | toxicity_rule |
| spam-signals | spam-signals/INDEX.md | spam_signal |

## Maintenance check

Run `python .claude/skills/test-audit-backlink-portfolio/scripts/kit-smoke-check.py` after editing kit entries or resolver indexes.

# T3 reader comparison

Original fixture tree: 4726897681. Final fixtures: repaired leaf. Both use the same repaired spine and unchanged cross-reader tests, with bun test --timeout=30000 --isolate --reporter=junit. Every case name, status and assertion count is identical.

| Reader | Passing cases before/after | Expects before/after |
|---|---:|---:|
| .claude/hooks/tests/business-facts-check.test.ts | 53 | 147 |
| .claude/hooks/tests/business-record-lane.test.ts | 11 | 62 |
| .claude/hooks/tests/capture-bench-flags.test.ts | 6 | 15 |
| .claude/hooks/tests/ia-spine.test.ts | 147 | 11105 |
| .claude/hooks/tests/keyword-intent.test.ts | 17 | 65 |
| .claude/hooks/tests/page-identity.test.ts | 39 | 594 |
| .claude/hooks/tests/pretool-personal-browser.test.ts | 9 | 86 |
| .claude/hooks/tests/projection-builder.test.ts | 6 | 911 |
| .claude/hooks/tests/trust-facts.test.ts | 26 | 82 |
| .claude/hooks/tests/validate-handoff-schema.test.ts | 323 | 1483 |
| .claude/skills/dev-build-astro/test/emit-site-chrome.test.ts | 5 | 29 |
| .claude/skills/test-audit-live-site/test/analysis-instructions.test.ts | 6 | 14 |
| .claude/skills/test-audit-live-site/test/blueprint-checkpoint.test.ts | 3 | 22 |
| .claude/skills/test-audit-live-site/test/evidence-pack.test.ts | 13 | 136 |
| .claude/skills/test-audit-live-site/test/evidence-pages.test.ts | 9 | 44 |
| .claude/skills/test-audit-live-site/test/evidence-records.test.ts | 8 | 69 |
| .claude/skills/test-audit-live-site/test/live-site-audit-e2e.test.ts | 10 | 341 |
| .claude/skills/test-audit-live-site/test/plan-audit.test.ts | 28 | 940 |
| .claude/skills/test-audit-technical-seo/test/meta-row-edits.test.ts | 10 | 67 |

Total: 729 passing cases, 16212 expects, zero skipped cases.

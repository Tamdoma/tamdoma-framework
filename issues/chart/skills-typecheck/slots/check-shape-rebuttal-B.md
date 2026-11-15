# Check-shape rebuttal: B

2026-11-14. Disagreements with the merged notes only.

- **E4 attribution.** B measured disabling `isolatedModules`, not disabling `forceConsistentCasingInFileNames` or both together. Remove B from the latter measurement attribution. Evidence: `better-than-training`, B's recorded 2026-11-14 scratch variant changed only isolatedModules relative to the ES2023/import-flags variant, yielding the same 167 errors.

- **E8 fact.** “Import no `@playwright/test`” is wrong if it means no imports from that package. `setup-claim.playwright.ts` and `freeze-check.spec.ts` dynamically import its `chromium`; the scripts also use its types. Say they are executable automation scripts rather than test-runner suites. Evidence: `better-than-training`, source of those scripts inspected 2026-11-14 during B's blind notes.

- **Q2 spec suffix.** I now agree with C,D: omit `*.spec.ts`. The only additional excluded file would be an operational freeze proof copied by the upgrade route, so suffix-only exclusion loses useful script coverage. Evidence: `better-than-training`, `dev-build-emdash/scripts/run-upgrade.ts:820,843–844`, inspected 2026-11-14, and merged E8. Genuine current spec tests remain under the already-excluded directories.

- **Q2 plural test directory.** Keep `**/tests/**` alongside `**/test/**`. The approved category is tests, including future files. Letting a plural test directory enter the blocking program until another ruling contradicts that category. Evidence: `operator`, scope Taken and signposts N4, 2026-11-14T08:38:23Z. Cost is one glob, with no current coverage loss.

- **Q2 kit boundary.** Keep `dev-build-astro/kit/**/pattern-*.ts`. Excluding the whole kit to anticipate a future differently named file drops current portable modules unnecessarily. Evidence: `operator`, N4's client-pattern scope, 2026-11-14T08:38:23Z; `better-than-training`, B's 2026-11-14 measurements: the narrow rule restores seven roots and keeps the same 76 diagnostics. A hypothetical new non-pattern client module does not justify today's wider exclusion.

- **Q3 hooks fixture.** Still oppose the named include. A passing fixture does not establish an exception to the operator's fixtures-out rule. Drop its standalone type coverage and state that loss in the same clarification as the four Workers roots. If the operator wants it retained, record that explicit exception before handoff. Evidence: `operator`, scope Taken and N4, 2026-11-14T08:38:23Z; `better-than-training`, merged E9–E11 and the inspected hooks fixture path, 2026-11-14.

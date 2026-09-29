# Implementation report: ranked-list-heading

Base: `8b0a2b85d`. Head: `2c2e1360f` (cherry-picked worker commit `dda6730d0`, no B edits on top).

## Changed files and reasons

- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`: `firstRankedListItem` heading predicate canonicalizes h2 text (lowercase alnum runs joined by `-`, the renderer's own section-id derivation) and compares to `ranked-list`. `Ranked list` now matches; literal `ranked-list` still matches. Traversal, findings, reasons unchanged (plan D1, D2).
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`: new `mainFromMarkdown` helper routes all 7 rank scenarios through `markdownBodyToHtml`; client links as markdown `[text](url)`; `text-mismatch` keeps literal `## ranked-list` markdown for backward compatibility, rest use `## Ranked list` (plan D3, D4, D5).

No doc updates: plan names none, and the diff makes none stale (`check-link-payload.md` describes the section by key, still accurate).

## Commands and results

Worker (worktree `ranked-list-heading-u1`, since removed):

- `bun run test:audit-satellite-network`: red first — rank clean threw `CLIENT_LINK_PAYLOAD_MISSING` (`position_mismatch`, `/page-2`) on old code with new fixtures; green after the fix.
- `AKROGON_BASE=8b0a2b85d bun run hooks:parity && bun run contracts:verify`: 17 pass / 0 fail; `contracts: ok` (pre-existing backlink-portfolio warnings only).
- `bun run hooks:typecheck`: clean.

B verification on lane (`2c2e1360f`):

- Rank-only scratch runner (temporary copy of `run-fixtures.ts` with early exit after rank cases; deleted after): exit 0, all client-link cases PASS, including all 7 rank cases (`clean`, `link-missing`, `extra-route-link`, `second-item`, `unranked-list`, `text-mismatch`, `extra-item-link`).
- Fail-first rerun with `audit-core.ts` temporarily reverted to `HEAD~1`: exit 1, uncaught `CLIENT_LINK_PAYLOAD_MISSING` with `position_mismatch` on `/page-2` — the live-replay blocker #9 signature. Log: `/tmp/ranked-red.log`.
- `bun run test:audit-satellite-network`: exit 1, failure signature byte-identical to clean base (diffed): uncaught `LLM_TIC_DETECTED sentence_length_variance:0` in `runLocalQaNetwork`, which runs after all rank cases. Pre-existing, out of scope. Logs: `/tmp/ranked-base-audit.log`, `/tmp/ranked-lane-audit.log`.
- `bun run test:satellite-fixture-network`: exit 0.
- `bun run hooks:typecheck`: exit 0.
- `bun run hooks:parity && bun run contracts:verify`: exit 0 / `contracts: ok`.
- `bun run framework:verify`: fails at `skills:typecheck` (4 TS errors, all in `dev-render-satellite` files this diff does not touch: duplicate `noindex` ×2, duplicate object key, `contactForm` type) and `lint` (`useNodejsImportProtocol` in hooks infrastructure). Reproduced identically on a pristine base worktree at `8b0a2b85d` (same 4 TS errors, lint exit 1). Pre-existing contact-page-merge breakage; zero new failures from this diff. Logs: `/tmp/ranked-framework-verify.log`, `/tmp/ranked-base-skillstype.log`, `/tmp/ranked-base-lint.log`.

## Known limitations

- Full-suite proof is at body-HTML level through the sealed body function (plan's open limitation); true end-to-end is live-replay run 16 after merge.
- `bun run test:audit-satellite-network` cannot print its per-case summary because the pre-existing local-QA crash aborts the run first; rank results were verified via the temporary rank-only runner instead.

## Unverified criteria

- AC4 partially unverified: `test:audit-satellite-network` and `framework:verify` fail identically at base and lane for pre-existing reasons outside this leaf's locked scope (local-QA `LLM_TIC_DETECTED`, contact-page type/lint breakage). Read as "no new failures": satisfied — rank cases green, failure sets identical.
- AC1, AC2, AC3 verified per above.

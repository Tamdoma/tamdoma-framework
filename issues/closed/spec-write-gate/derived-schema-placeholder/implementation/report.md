# Implementation report: derived-schema-placeholder

## Changed files and reasons

- `.claude/hooks/validation/validate-placeholders.ts` — added `import { normalizeRepoRelative } from '../infrastructure/paths'` and one early return in `shouldEnforcePlaceholders`: `if (normalizeRepoRelative(normalized) === '.spec/schema.md') return false;`. Exempts only the repo-root derived schema; foreign-root and nested schema.md paths keep enforcement because `normalizeRepoRelative` preserves interior segments outside the repo root.
- `.claude/hooks/tests/write-lane-reachability.test.ts` — added `validatePlaceholders` require and test `derived root schema is exempt from placeholder enforcement` covering criteria 1–4 (nested schema.md blocked, config.md blocked, root schema.md allowed, `preWriteValidation` end-to-end allowed).

## Commands run and results

Worker (brief-1):

- Red: `bun test --isolate ./.claude/hooks/tests/write-lane-reachability.test.ts -t 'derived root schema is exempt'` → 1 fail (root schema.md blocked before edit); manual `preWriteValidation('.spec/schema.md', c)` → false. Criteria 2–3 passed pre-edit.
- Green: same test → 1 pass, 4 expect() calls. Root-scope spot check: `<root>/.spec/schema.md` and `.spec/schema.md` normalize to `.spec/schema.md` and allow; `other/repo/.spec/schema.md` does not.
- Full file: `bun test --isolate ./.claude/hooks/tests/write-lane-reachability.test.ts` → 35 pass, 0 fail.
- Changed-test command: `: "d6e72a03015913ca91dd87ffcc5e7f7af1b064ac" && bun run hooks:parity && bun run contracts:verify` → 13 pass, contracts ok (pre-existing test-audit-backlink-portfolio warnings), exit 0.

B (full suite and blocking checks):

- `bun run hooks:selftest` → 1430 pass, 0 fail, 98 files.
- `bun run hooks:parity && bun run contracts:verify` → 13 pass, `contracts: ok`, exit 0.

## Base and committed head

- Base: `d6e72a03015913ca91dd87ffcc5e7f7af1b064ac`
- Head: `d37684ccd` on branch `derived-schema-placeholder` (2 files, +15)

## Known limitations

- The exemption is path-based, not provenance-based: any Write to `.spec/schema.md` is exempt regardless of origin. Locked design choice; typed derived-output metadata was foreclosed.
- `contracts:verify` emits pre-existing warnings for `test-audit-backlink-portfolio` `outputs_written` entries; unrelated to this change and exit status is ok.

## Unverified criteria

None. All six acceptance criteria verified with pasted output above.

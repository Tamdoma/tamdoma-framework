# brief-3 report — headers-cache-region unit 3 (csp-spine region property + fixture check)

Commit: 89309553a43fe58b7486d9a4ed2b8f1fe01b35e3 (detached HEAD, one commit on 68818f2474, owned file only)

## Changed files and reasons

- .claude/hooks/tests/csp-spine.test.ts — the whole unit:
  - The whole-file pin at the former line 445 becomes the region property (lock 4a): `startsWith('# tamdoma:headers:begin\n/*\n')` replaces `startsWith('/*\n')`, plus `/_assets/*\n  Cache-Control: public, max-age=31536000, immutable` and `# tamdoma:headers:end` containment. Literal markers used; the file imports nothing from write-policy.
  - Doc comment for stages 2+3 extended to name the owned region shape; stage-4 section comment reworded to "the policy region" (the byte-equal assertion itself is the write-to-build copy contract and stays).
  - Nothing else needed changing: no other assertion assumes first-line `/*` or counts blocks; `cspLine`, `headerBlocks`, `assertPolicySurface` and the stage-4/5 byte-equality checks keep their semantics.
- .claude/hooks/tests/fixtures/csp-spine/site/sitemap-finalizer.cjs — verify-only: `diff -q` against .claude/skills/dev-build-astro/kit/pattern-sitemap-finalizer.cjs exits 0 (byte-identical, plan D10 holds). No edit.

## Tests run

- akrogon run-check --name 'u3-spine' -- bun test ./.claude/hooks/tests/csp-spine.test.ts
  -> check u3-spine: 0 .../check-u3-spine-1795022656640-918633.log — 20 pass / 0 fail, all 8 stages including the real fixture astro build (stage 4), both runPrep byte-equal cases (stage 5), the drift red case and stages 6-8.

## Known limitations

- The brief's read-first item `ponytail.md` does not exist anywhere under .claude or the issue folder (same finding unit 2 reported); nothing blocked.
- The region assertions pin the marker + first-region-line shape and the /_assets/* rule text, not every region byte; whole-region drift remains covered by csp-headers-region.test.ts.

## Unverified criteria

- None.

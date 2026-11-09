# Sub-brief 5 (check.fix, F5): wire the two new social tests into framework:verify

Worktree (already created, detached at `68cfdab366`): `/home/ivan/.akrogon/worktrees/framework/social-preview-card-u5`

## Task

Review F5: `.claude/hooks/tests/verify-aliases.test.ts` derives `framework:verify` coverage and rejects tracked test files no reached script runs. Two leaf-added files are unwired:

- `.claude/skills/dev-build-astro/test/social-card.test.ts`
- `.claude/skills/dev-build-astro/test/social-image-base.test.ts`

Both belong to the sitemap-shape gate family. Repair: extend the existing npm script `test:sitemap-shape` in `package.json`, which currently is:

```
"test:sitemap-shape": "node .claude/skills/dev-build-astro/scripts/verify-sitemap.js --self-test",
```

to also run both test files with bun (mirroring the `./`-prefixed bun-test convention used by `test:sb-composition-page-map`):

```
"test:sitemap-shape": "node .claude/skills/dev-build-astro/scripts/verify-sitemap.js --self-test && bun test ./.claude/skills/dev-build-astro/test/social-card.test.ts ./.claude/skills/dev-build-astro/test/social-image-base.test.ts",
```

`test:sitemap-shape` is already reached by `framework:verify:rest-d` — no other package.json script or lane changes. Do NOT touch the test files, the closure test, or anything else in package.json.

## Verify

Run exactly, from the u5 worktree:

```
akrogon run-check --name f5-closure -- bun test ./.claude/hooks/tests/verify-aliases.test.ts
```

The closure test must pass (no `unwired` entries). Then also:

```
akrogon run-check --name f5-script -- bun run test:sitemap-shape
```

which must exit 0 (self-test + both bun test files green).

## Commit

One commit, message following repo style. package.json is not a test-matched path — no Test-Change trailer needed unless the phase guard disagrees; if unsure, omit it and report.

## Report back

Commit hash, both `check` lines, and any mismatch found (return it, never silently fix outside your files).

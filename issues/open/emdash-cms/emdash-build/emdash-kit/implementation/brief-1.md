# Brief U1: version pins and package block

## 1. Goal

Add `EMDASH_BASELINE` to the kit baseline, ship the conversion's dependency block, and guard both with drift tests. Plan decisions D1, D9; acceptance AC2.

## 2. Numbered acceptance criteria

- U1.1: `.claude/skills/dev-build-astro/kit/astro-baseline.mjs` exports `EMDASH_BASELINE` with exact versions (no `^`/`~`) for `emdash` and `@emdash-cms/cloudflare` (equal), `@astrojs/cloudflare`, `@astrojs/react`, `react`, `react-dom`, `wrangler`. Key names mirror the `ASTRO_BASELINE` short-key style with a trailing comment mapping each key to its package.
- U1.2: A scratch install of astro 7.3.3 plus the pinned set exits 0 with zero peer warnings. Paste the install output (or its warning-free tail plus exit code) in the report.
- U1.3: `.claude/skills/dev-build-astro/kit/emdash/pattern-package.emdash.json` holds exactly `{ "dependencies": { astro, emdash, @emdash-cms/cloudflare, @astrojs/cloudflare, @astrojs/react, react, react-dom }, "devDependencies": { wrangler } }` with the baseline versions, and no `@astrojs/sitemap` key anywhere.
- U1.4: `.claude/skills/dev-build-astro/test/emdash-kit/baseline.test.ts` fails when any pin has a range, when the emdash pair differs, when the JSON block differs from the baselines, when the JSON mentions `@astrojs/sitemap`, and when `EMDASH_BASELINE.wrangler` differs from `.claude/skills/dev-cf-workers-deploy/data/wrangler-emdash-version.txt` (currently `4.143.1`).

## 3. Read-first list

- `plan.md` D1, D9, AC2 (in the leaf folder, read-only reference)
- `.claude/skills/dev-build-astro/kit/astro-baseline.mjs`
- `.claude/skills/dev-build-astro/kit/pattern-package.json` (pattern to copy for JSON shape)
- `.claude/skills/dev-cf-workers-deploy/data/wrangler-emdash-version.txt`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Verified facts: `emdash@1.0.1` and `@emdash-cms/cloudflare@1.0.1` both exist; `@astrojs/cloudflare@14.3.3` peers `astro ^7.2.0` and `wrangler ^4.125.0`; `@astrojs/react@7.0.0` peers react 17/18/19; framework astro is 7.3.3. Start from these; the scratch install is the judge.

## 4. Change list and needed interfaces

Files (this unit owns all three; no prerequisites):

- `.claude/skills/dev-build-astro/kit/astro-baseline.mjs`: append `EMDASH_BASELINE` export; do not touch `ASTRO_BASELINE`.
- `.claude/skills/dev-build-astro/kit/emdash/pattern-package.emdash.json`: new.
- `.claude/skills/dev-build-astro/test/emdash-kit/baseline.test.ts`: new (`bun:test`, `./` prefix when running).

Consumed output for U7: the baseline values plus the JSON block; record the exact pinned versions in the report. The fixture-lockfile test belongs to U7, not here.

## 5. Do-not, reasons and exceptions

- Do not touch any other kit file: criterion AC1 allows only the two indexes plus `astro-baseline.mjs` among pre-existing kit files. Exception: none.
- Do not guess versions or copy "latest": a wrong pin breaks every client install. Exception: none; the scratch install decides.
- Do not use `bun install` output as the peer-warning proof: npm prints peer warnings strictly. Exception: none; use `npm install --no-audit --no-fund` in the scratch dir.
- Do not widen scope to the fixture site or other checks: U7 owns them. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: only the three owned files change; versions come from a proving install; npm is the prover; no fixture work; mismatches come back to A.

## 6. Ordered steps

1. Write the failing `baseline.test.ts` first (U1.4), run it red. (~3 files, under 20 turns.)
2. Resolve versions: create a scratch dir with `mkdtemp`, write a `package.json` with astro 7.3.3 plus the candidate set (start: emdash 1.0.1, @emdash-cms/cloudflare 1.0.1, @astrojs/cloudflare 14.3.3, @astrojs/react 7.0.0, react/react-dom latest stable 19.x, wrangler 4.143.1), run `npm install --no-audit --no-fund`, assert exit 0 and no `peer|ERESOLVE` lines (case-insensitive). Adjust candidates only on failure. (U1.2)
3. Write `EMDASH_BASELINE` and `pattern-package.emdash.json` from the proven set. (U1.1, U1.3)
4. Run the test green, then section 7. Delete the scratch dir.

## 7. Commands

Run `bun install` at the worktree root first (fresh worktrees have no `node_modules`). Resolved changed-test command:

```sh
export AKROGON_BASE=384c2599f50283875587ec62d9128e34dddadc17
bun run hooks:parity && bun run contracts:verify
```

Targeted proof for this unit: `bun test ./.claude/skills/dev-build-astro/test/emdash-kit/baseline.test.ts`. Do not run the full suite.

## 8. Done-when, evidence and report

Done when U1.1-U1.4 hold with pasted command results. Paste the scratch-install evidence (versions installed plus the warning grep plus exit code).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

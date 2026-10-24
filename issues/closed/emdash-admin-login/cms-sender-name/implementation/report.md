# Implementation report: cms-sender-name

Delegated run: one wave, two workers (`implement: subagents`), briefs at `implementation/brief-1.md` and `brief-2.md`.

## Branch state

- Base (`AKROGON_BASE`): `c0d1796ddbef8b1ab4a5a68156ad58add408bfec`
- Committed head: `e8a89f9bf216af0cae1a52d6696222fa55c35398`
- Refresh: ran at implement start and after the last unit; `origin/main` unchanged both times, branch did not move — no prior/new head delta to record. Both worker worktrees removed.

## Commits on the lane

- `d603a93b5` plan.synthesis: planned tests (assertion update + new sender-name test), `Test-Change:` trailer.
- `d14de04d0` A's test correction: the planned test's own `layout.replace` expanded `$&` in its replacement string and corrupted the fixture input (`siteName: 'R&R const siteTitle = '` in the received config) — worker U1 returned a mismatch; fixed with a function replacer, `Test-Change:` trailer citing the failing log `check-u1-sender-test-1792655727659-3565494.log`. Red before product code on `test-fix-red` below.
- `1e569adac` cherry-picked U1 (`536319b3b` on `cms-sender-name-u1`): D1 pattern line + D2 function-replacer chain.
- `e8a89f9bf` cherry-picked U2 (`7db609dce` on `cms-sender-name-u2`): D3 fixture + D4 doc sentences, `Test-Change:` trailer on the fixture path.

## Changed files and reasons

- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-astro-config.mjs` — `from` now `{ email: '[EMAIL_FROM]', name: '[SITE_NAME]' }` (criterion 1).
- `.claude/skills/dev-build-emdash/scripts/write-profile.ts` — all five placeholders use `.replaceAll(token, () => escapeJsString(v))`; `replaceAll` covers the second `[SITE_NAME]`; function replacer makes `$`-sequences in values literal (criteria 1-2).
- `.claude/skills/dev-build-astro/test/emdash-kit/site/astro.config.mjs` — object `from`, `name: 'Fixture Site'` matching `siteName` (criterion 3).
- `.claude/skills/dev-build-astro/kit/README.md`, `.claude/skills/dev-build-astro/kit/quickref.md` — `[SITE_NAME]` documented as filling sender name + admin siteName (criterion 3).
- `.claude/skills/dev-build-emdash/test/write-profile.test.ts` — planned test changes (commits `d603a93b5`, `d14de04d0`).

## Proof results

| Criterion | Command | Head | Result | Wall time | Log |
|-----------|---------|------|--------|-----------|-----|
| 1+2 | `akrogon run-check --name c1-c2-proof -- bun test ./.claude/skills/dev-build-emdash/test/write-profile.test.ts -t "sender name|happy path converts the fixture"` | `1e569adac` | `check c1-c2-proof: 0` — 2 pass | 8.5 s | `implementation/check-c1-c2-proof-1792655832980-3569524.log` |
| 3 | `akrogon run-check --name c3-kit-docs -- sh -c "grep -nF …"` (plan's exact command) | `e8a89f9bf` | `check c3-kit-docs: 0` — all three matches | <1 s | `implementation/check-c3-kit-docs-1792655836461-3570219.log` |
| Changed-file suite | `akrogon run-check --name write-profile-full -- bun test ./.claude/skills/dev-build-emdash/test/write-profile.test.ts` | `e8a89f9bf` | `check write-profile-full: 0` — 47 pass | 62 s | `implementation/check-write-profile-full-1792655905300-3570623.log` |
| `checks` | `akrogon verify` (runs the printed `cheap` command on a fresh checkout) | `e8a89f9bf` | `verify leaf e8a89f9bf…: green`, `verify cheap: 0` | ~3 min | `implementation/check-cheap-1792655936663-3574670.log` |

Red evidence before product code (planning + test correction): `check-c1-c2-red-1792655615841-3553898.log`, `check-c1-happy-red-1792655624878-3555112.log`, `check-test-fix-red-1792655815937-3568887.log`.

## Worker returns

- U1 (`sa-2`, transcript `…-u1--/2026-10-22T07-54-52-677Z…jsonl`): committed the two owned files; happy-path green in worktree; returned a mismatch on the `$&` test — the test's own input write was corrupt. Resolved by A's `d14de04d0`, not by worker edits.
- U2 (`sa-1`, transcript `…-u2--/2026-10-22T07-54-52-638Z…jsonl`): committed the three owned files; grep check green in worktree.

## Known limitations / unverified criteria

None. No outside calls; the live send proof stays in `readiness.yaml` (shared with go-live-email-gate). The `$&` title path is proven at the generated-text boundary per standing design; no quote-case title exists (`extractSiteTitle` captures `[^'"]+`).

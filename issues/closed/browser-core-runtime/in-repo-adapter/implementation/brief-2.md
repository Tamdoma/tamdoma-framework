# Brief 2: delete install story, rewrite docs to checkout invocation

## 1. Goal

Implement plan decisions D1, D2, D7, D8 in the worktree `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/in-repo-adapter`: delete the install/uninstall/verify scripts and every surface that teaches the global-copy story, and make the connector contract the checkout invocation `node "$(git rev-parse --show-toplevel)/.claude/browser-core/scripts/browser-core.mjs" <op>`.

## 2. Numbered acceptance criteria

1. `.claude/browser-core/scripts/{install,uninstall,verify-install}.mjs` are deleted; root `package.json` loses `browser-core:install`, `browser-core:uninstall`, `browser-core:install-verify` (keep `browser-core:test`, `browser-core:test-render`); `.claude/browser-core/package.json` loses `install-skill`, `uninstall-skill`, `verify-install` and its `description` no longer narrates copying to `~/.claude|~/.codex/skills`.
2. `.claude/hooks/tests/browser-core-install.test.ts` is deleted (it asserts the removed global-install model).
3. `.claude/skills/_shared/subroutines/connectors/browser-automation.md`: frontmatter description drops "Shipped payload lives at ~/.claude|~/.codex"; Runtime shape entrypoint becomes the checkout path and Discovery states the checkout requirement (no more "installed globally … does not require the repo checkout"); "Resolve the entrypoint" shows the single `node "$(git rev-parse --show-toplevel)/.claude/browser-core/scripts/browser-core.mjs"` form and deletes the per-runtime global paths plus the `bun run browser-core:install` recovery paragraph; the error-code table gains `daemon_foreign` (a live daemon owned by another checkout path, or a legacy unowned daemon, was refused — run `stop` from the owning checkout or let it idle out; not retryable); Notes drops "only the install root differs".
4. `.claude/skills/dev-cf-workers-setup/subroutines/connectors/browser-automation.md` gains one line: the shared connector requires running from a repo checkout.
5. `write-network-link-plan/kit/quickref.md:26-34`, `kit/handoff-fieldmap.md:21`, `subroutines/validation/preflight.md:9` — global adapter paths become the checkout invocation; preflight step 1 resolves the adapter via `git rev-parse`.
6. `_shared/subroutines/connectors/_principles.md:145,162,164` and `_shared/subroutines/README.md:36` — "global skill" wording becomes checkout adapter; :164 spawn path becomes the checkout form.
7. `.claude/README.md:39`, `.claude/docs/browser-packs.md:89-92` — drop the "global skill is installed" verification item and the `browser-core:install-verify` readiness line.
8. `.claude/docs/browser-default.md:148`, `.claude/docs/architecture.md:157`, `.claude/docs/getting-started.md:84` — remove the `browser-core:install-verify` lane references (readiness is now the connector's own `--self-check` op; say so in one clause where a replacement reads naturally, delete where it does not).
9. The five identical fallback lines "the global `browser-core` install is unavailable" in `_shared/subroutines/validation/{build-check,page-speed,form-integration}.md` and `design-create-mockup/subroutines/validation/{above-the-fold,mobile-first}.md` become "the `browser-core` adapter is unavailable".
10. `dev-build-astro/scripts/verify-script-execution.js:57-59` — adapter resolution ladder drops the two `~/.claude|~/.codex/skills` candidates; the repo-checkout candidate stays.
11. `.claude/browser-core/SKILL.md`: line 8 drops "parallel installed copies"; layout block drops the three deleted script rows; CLI usage paths become the checkout invocation; Install/Uninstall sections (:120-143) deleted; Dev-home section rewritten to "runs from the checkout, no install step". `.claude/browser-core/README.md`: intro drops the shipped-form claim; the shipped table drops the three script rows and the installer paragraph; dev workflow drops install/verify commands. `cdp-core.mjs:6` header comment "at install-site" → neutral wording.
12. `.claude/hooks/tests/fixtures/browser-policy/classifier-cases.json` and `hook-cases.json`: remove the `browser-core:install|uninstall|install-verify` entries; keep `browser-core:test`, `test-render`, and the global-path `browser-core-adapter` entries (the allowance regex is path-agnostic and stays).
13. Regenerate `.claude/hooks/checksums.json` via `bun .claude/hooks/scripts/generate-checksums.ts` as the LAST write to the hook tree (a deleted test file leaves a stale entry otherwise).
14. `grep -rn "install.mjs\|browser-core:install\|verify-install\|\.claude/skills/browser-core\|\.codex/skills/browser-core" .claude/ package.json` returns only fixture strings that intentionally exercise blocking (`scanner-negative/`, `bypass-case.md`, `classifier-cases.json`, `hook-cases.json`) and historical `issues/` notes.

## 3. Read-first list

- `.claude/skills/_shared/subroutines/connectors/browser-automation.md` — the whole file; criterion 3 is the contract change
- `.claude/browser-core/{SKILL.md,README.md,package.json}`, root `package.json:18-22`
- `.claude/hooks/tests/fixtures/browser-policy/{classifier-cases.json,hook-cases.json}` — JSON arrays, edit entries only
- `.claude/hooks/scripts/generate-checksums.ts` — run it, do not read deeply
- `/home/ivan/.agents/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Deletions: three script files, one test file, three root package scripts, three browser-core package scripts.
- Doc edits: the files in criteria 3-11. Keep each edit minimal — replace the install/global claim with the checkout fact; do not rewrite surrounding prose.
- Fixture edits: remove three JSON entries from each of two arrays.
- `verify-script-execution.js`: delete two array elements in `adapterCandidates`.
- Final step: `bun .claude/hooks/scripts/generate-checksums.ts` from the worktree root, after every other `.claude/hooks/**` change has landed.

## 5. Do-not, reasons and exceptions

- Do not touch `cdp-core.mjs` logic, `browser-core.mjs`, tests under `.claude/browser-core/tests/`, or `pages.json` — brief 1 owns the runtime changes.
- Do not narrow `browser-policy.ts` regexes or remove the global-path `browser-core-adapter` fixture entries — the allowance is intentionally path-agnostic; narrowing is the sibling leaf `policy-segments`.
- Do not edit `scanner-negative/` or `bypass-case.md` fixtures — their global-path strings exist to exercise blocking.
- Do not rename `needs_browser_core_install` in `dev-cf-domain-purchase` — it is a contract identifier, not prose.
- Do not commit anything under `issues/` — artifacts live only in the authoritative checkout.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. These exclusions exist because the sibling-leaf boundary and the fixture intent are the locked design; violating either silently produces a wrong or conflicting implementation.

## 6. Ordered steps

1. Delete the three scripts + `browser-core-install.test.ts`; edit both `package.json` files → criteria 1, 2.
2. Rewrite the connector file → criterion 3.
3. Remaining skill/doc texts → criteria 4-9, 11.
4. `verify-script-execution.js` ladder → criterion 10.
5. Fixture JSON edits → criterion 12.
6. Regenerate `checksums.json` last → criterion 13.
7. Run the grep in criterion 14 and the changed-test command; paste both outputs.

Advisory size: about 20 files and under 60 turns.

## 7. Commands

```bash
cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/in-repo-adapter && AKROGON_BASE=3f7b9b6eab1661b2a842b57060cb9ba8c6fa2b65 bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

All fourteen criteria hold; the criterion-14 grep output pasted showing only intentional fixture strings; `hooks:parity` and `contracts:verify` green.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

# Report: site-design-suite

Mode: serial-solo (plan has one unit). Base `867f672f9` (origin/main merge-base), head `b4b52bc50`. Branch was already on base at refresh; no rebase move, no workers, no conflicts.

## Commits

- `2d288cbf6` test(site-design-suite): refuse action on the contact rule and guard new unwired test files (plan.synthesis test commit).
- `b4b52bc50` feat(site-design-suite): run both site-design suites through test:homepage-design.

## Changed files

- `.claude/skills/_shared/libraries/site-design.test.ts` — contact case renamed, asserts `SITE_PACKAGE_CONTACT_FORM` on the action detail (D2); obsolete synthetic case "a valid site exits 0" deleted, cover `design-instructions.test.ts` "published generic, list and chrome bindings pass the real save check" (D3).
- `.claude/hooks/tests/verify-aliases.test.ts` — `listTrackedFiles` + `unwiredNewTests` helpers, closure test `unwired` key, new scratch-git-repo guard test (D4).
- `package.json` — `test:homepage-design` lists `design-satellite-homepage/test/` plus both site-design test files, `--isolate` kept (D1).
- `.claude/skills/_shared/scripts/check-site-design.test.ts` — unchanged; wired by the script only.
- Docs: none affected (per plan).

## Criterion proofs

- C1 (both files run green inside framework:verify, one step each): `akrogon run-check --name c1-homepage-design -- bun run test:homepage-design` on `b4b52bc50` → 85 pass / 0 fail across 11 files, exit 0 (`check c1-homepage-design: 0 .../check-c1-homepage-design-1793222075770-1995242.log`). One step: both files appear only in `test:homepage-design`, verified by the closure `unwired`/conflict checks below.
- C2 (contact `action` refused on the detail): `akrogon run-check --name c2-contact-action -- bun test --isolate ./.claude/skills/_shared/libraries/site-design.test.ts` on `2d288cbf6` → 16 pass / 0 fail, exit 0 (`check c2-contact-action: 0 .../check-c2-contact-action-1793221978203-1987128.log`). Break-red: removing the `hasAttribute('action')` push in `site-design.ts` turned the case red (`check c2-contact-action: 1 .../check-c2-contact-action-1793221971609-1986859.log`); reverted.
- C3 (valid package passes save CLI): same C1 command and log — includes "the committed packages pass the save check silently" (real site-1/site-2 inputs) and the named cover, both green.
- C4 (unwired new file refused, orphan listed, no-base no-op): `akrogon run-check --name c4-unwired-guard -- bun test --isolate --test-name-pattern "tracked test file new" ./.claude/hooks/tests/verify-aliases.test.ts` → exit 0 (`.../check-c4-unwired-guard-1793221960840-1984746.log`); full file `akrogon run-check --name c4-verify-aliases -- bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts` on `b4b52bc50` → 29 pass / 0 fail (`.../check-c4-verify-aliases-1793222060553-1994322.log`). Red evidence in plan.md C4: missing-helper red and `return []` break-red.
- Checks: `akrogon verify` on committed head `b4b52bc50` → `verify leaf b4b52bc509f585477a8c3817b1915468e09448c3: green` (fresh checkout, all `checks` commands).

## Limitations

None. All four criteria verified on the committed head.

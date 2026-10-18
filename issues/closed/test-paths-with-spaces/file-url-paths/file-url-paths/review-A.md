# Review A: file-url-paths

Base `e8668e9fc9fceb661695d1297989c2de3748478f`, reviewed head `722fee4d0e9d4f8a7a4a44f766a9c1102a052c00`. Verify evidence: `verify leaf 722fee4d0...: green` (`check-cheap-1792275248682-3346081.log`); spaced-checkout green (`check-spaced-checkout-1792275119386-3285718.log`); file-url-lint green (`check-file-url-lint-1792274801063-3062038.log`).

Scope: 36 migrated sites (34 inventoried + 2 multi-line sites caught by the plugin at implement), one `.grit` plugin, `biome.json` registration, two new criterion tests, one new `upgrade.test.ts` case.

## Fix

**F1. `script-execution-base-url.test.ts` is missing from the spaced-checkout consumer list.** Its two migrated raw sites (`GATE` at :8, `STUB_BIN_DIR` at :12) are real consumers — `GATE` is spawned at :72 and :104, `STUB_BIN_DIR` lands in `PATH` — the file is green at base (2 pass 0 fail at `722fee4d0` and on the pre-leaf base), and it sits in neither `consumerSteps` nor the exclusions comment, which names only `run-gates.test.ts` and `write-profile.test.ts`. The file was absent from map B's 34-site inventory (its `new URL` spans lines), so it joined the diff late and was never added to the spaced run. Consequence today: criterion 1's "the EmDash consumers resolve their executable, fixture and repository paths" has no spaced-copy witness for these two sites; a `.pathname` reversion there escapes the positive case (the negative case only reverts `fixture-harness.ts`). Repair: add `./.claude/skills/dev-build-emdash/test/gates/script-execution-base-url.test.ts` to `consumerSteps` in `spaced-checkout.test.ts`. Criterion 1 / plan D5.

## Nits

**N1.** `spaced-checkout.test.ts` exclusions comment claims `run-gates`/`write-profile` sites "resolve through decodeURIComponent" — they are raw `.pathname` sites, not decoded (map B F1). The exclusion itself is right (both files red at base on unrelated drift); the mechanism stated is wrong and could mislead a later reader.

**N2.** `upgrade.test.ts` new case asserts `parsed.devDependencies?.["@playwright/test"]).toBe("1.63.0")` — couples the test to today's pin; a legitimate pin bump fails it. Existence plus non-empty pin would carry the same proof (the path capture already distinguishes fallback from real read).

**N3.** `file-url-lint.test.ts` criterion-4 case uses `execFileSync("git","grep",...)`, which throws on exit 1 (no matches). Today the two test files' literal strings guarantee hits, so the exclusion filter is load-bearing; if a future cleanup removes the literals the test fails exactly when the criterion holds.

## Verdict

`fix` — F1 leaves a criterion-1 consumer unproven. All other diff surfaces match the plan: `decodeURIComponent` dropped whole (no double-decode), imports added once per file, `path.normalize`/`path.dirname`/`path.resolve` wrappers preserved, plugin matches both one- and two-arg `new URL` forms at AST level (caught the multi-line sites), exclusions per locked design.

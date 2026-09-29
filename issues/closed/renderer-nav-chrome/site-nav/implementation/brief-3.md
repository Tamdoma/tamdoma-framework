# Brief U3: build freshness for chrome-plan (plan D6)

## 1. Goal

Implement plan D6: `chrome_plan` joins `input_hashes` so a chrome-plan-only
edit stales the build while existing recorded builds still validate.

## 2. Numbered acceptance criteria

1. `currentBuildInputHashes` returns `chrome_plan` as the sha256 of
   `03-ia/chrome-plan.json` bytes, or the empty-hash when absent.
2. `parseBuildRecord` accepts a record without the `chrome_plan` key
   (defaulting it to the empty hash) and rejects a record with a non-string
   `chrome_plan` value as `BUILD_RECORD_INVALID`.
3. A record written before this change validates, then `staleBuildInputs`
   reports `chrome_plan` (forcing one rebuild); after rebuild nothing is stale.
4. `build-record.schema.json` gains the optional `chrome_plan` property;
   existing tests plus new asserts green.

## 3. Read-first list

- `.claude/skills/_shared/libraries/build-record.ts` (the `chrome` key is the
  exact precedent: `hashFileBytes`, `EMPTY_SHA256` default, `INPUT_HASH_KEYS`)
- `.claude/skills/_shared/libraries/build-record.schema.json`
- `.claude/skills/_shared/libraries/build-record.test.ts`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Existing pattern to copy: the `chrome` key handling added by chrome-copy;
  mirror it line for line with the new key name.

## 4. Change list and needed interfaces

Files:

- EDIT `_shared/libraries/build-record.ts`
- EDIT `_shared/libraries/build-record.schema.json`
- EDIT `_shared/libraries/build-record.test.ts`

Interface (binding; U7 asserts on it):

```ts
BuildInputHashes gains chrome_plan: string  // sha256 hex of 03-ia/chrome-plan.json bytes
```

Chunks that must land first: none. Paths this unit owns: the three files
above. Shared test resources: none. Consumed output: none.

## 5. Do-not, reasons and exceptions

1. Do not rename or retype existing keys; old records must validate byte for
   byte. Exception: none.
2. Do not add a second hash or a version bump to the build record; one
   optional key is the whole change. Exception: none.
3. Do not touch any other library; U4 and U5 own sibling files. Exception: none.
4. On any conflict between this brief and the plan or live code, return a
   mismatch naming the requirement, the actual code, and the smallest brief
   correction instead of changing scope or an interface. Exception: a revised
   brief from B authorizing the change.

Reasons restated: back-compat is the entire point of this unit, so the diff
stays at three files; mismatches go back to B.

## 6. Ordered steps

1. Test first: old-record-validates, non-string rejects, stale-then-clean
   (criterion 3); run red.
2. `build-record.ts` + schema for criteria 1-2; run green.
3. Existing build-record tests green (criterion 4), then section 7 command.

Advisory size: about 3 files, under 12 turns.

## 7. Commands

Only this changed-test command (base supplied):

```bash
export AKROGON_BASE=e159f17eb62d5208b2faabed85d9dc70744f4c13
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Targeted unit check during development:

```bash
bun test ./.claude/skills/_shared/libraries/build-record.test.ts
```

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with the test file green and section 7 passing.
Paste command results.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

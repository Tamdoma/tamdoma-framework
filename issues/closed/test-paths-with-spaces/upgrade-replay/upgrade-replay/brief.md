# Brief: upgrade-replay

## What
The upgrade test's injected runner answers Wrangler through `.claude/skills/_shared/scripts/recording-replay.ts` on the EmDash pin: `d1 time-travel info <db> --json` from `p3-d1-time-travel-info`, and `d1 export <db> --remote --output <path>` from the named `p3-d1-export` case, with replay writing the SQL. An unknown argv fails. Call and order tracking stay. A labelled synthetic variation escapes one bookmark character as JSON (`\u002d`) (A,B).

## Why
The runner answers every call with `bookmark: bk-1` (`.claude/skills/dev-build-emdash/test/upgrade.test.ts:407-415`), which only the text fallback of `parseBookmark` reads (`run-upgrade.ts:665-675`), while real Wrangler 4.143.1 prints JSON (#275).

## Done-criteria
1. The recovery point saves the recorded bookmark, and the uploaded export holds the recorded SQL bytes.
2. Rollback instructions name the recorded bookmark.
3. The JSON-escape variation yields the decoded bookmark, and removing JSON parsing from `parseBookmark` makes it fail.
4. An unrecorded Wrangler argv and a failing export each fail the upgrade by name.
5. `d1 time-travel restore` is still never executed.

# Brief: first-boot-acceptance

## What

- `proveServedPage` (`.claude/skills/dev-build-emdash/scripts/content-update.ts`) decodes HTML entities in the served page in one pass (named `&amp; &lt; &gt; &quot; &apos;` and numeric `&#..;`/`&#x..;`) before checking `present` and `absent`, so every caller compares against text, not escapes.
- `scripts/run-acceptance.ts` keeps `mark` fail-fast. Each live write registers its undo right after it succeeds, and a `finally` runs the pending undos newest-first, so a throw from any step still reverts what was written before it. A failing undo is reported beside the original failure, never replacing it.
- First-boot check 5 (`scripts/verify-first-boot.ts`) clones home's live entry into `home.collection` and writes all six test values (unicode, two lines, the table cell `Col1`, the nested item `Nested 1a`, the link `/about`) into the first `type: "text"` field of a block home already holds, read from the seed at the lookup paths check 5 already uses (`.emdash/seed.json`, `seed/seed.json`). A home with no such field fails check 5 saying so. The served read uses the collection's `urlPattern`. The hard-coded title, eyebrow, heading and subheadline fields, the four `body_prose` blocks and the `pages` collection are deleted. A non-201 create logs the redacted response body.

## Why

Acceptance compared raw strings with HTML-escaped page text, so copy holding `&` or `'` failed, and a failed step skipped its revert and left the edit live on the client site (#909). Check 5 wrote fields and blocks only the kit fixture has into a `pages` collection a converted site may not have, and dropped the error body (#908).

## Done-criteria

1. `proveServedPage` finds `present` strings holding `&`, `'` and `"` in a page that escapes them as named or numeric entities, reports them under `absent` the same way, and decodes `&amp;lt;` to `&lt;` once. Proof: cases in `dev-build-emdash/test/served-page-proof.test.ts`, red on main.
2. When an acceptance step throws after its write (publish fails, image block missing, a non-applied menu or setting write), every write made so far is undone newest-first, the run's error is the original failure, and a failing undo is reported beside it; the run still stops at the first failure. Proof: cases in `dev-build-emdash/test/first-boot.test.ts` with a stubbed EmDash API recording the calls.
3. On a fixture site whose home collection is not `pages`, whose urlPattern is not `/{slug}`, and whose home block has a `text` field, check 5 creates the entry in that collection, writes the six values into that field and finds them at the urlPattern URL; a home with no `text` field fails check 5 with that reason; a non-201 create's failure holds the redacted body. Proof: cases in `dev-build-emdash/test/first-boot.test.ts`.

# env-example-format: rebuttal, slot D

Disagreements only. Numbers are the "Where slots differ" targets. All repository facts were checked 2026-11-14. Tiers: T2 named tool rule, T3 well-known project or vendor page.

## Target 1 · Sections: one per service. I hold.

- C's "SEO data and indexing" is a job bucket. B, C and D rejected job buckets because every new key needs a judgment (merged line 21). The pool already shows that judgment. SEO Spider collects SEO data and sits outside it. Monkey Indexer submits URLs, returns no data, and sits inside it.
- C's "Deploy accounts (Cloudflare, GitHub)" keeps the job label that put `OPENAI_API_KEY` under it (.env.example:1-5).
- One-key groups are normal in a well-known project. Laravel's `.env.example` has three groups of a single line: `BCRYPT_ROUNDS`, `MEMCACHED_HOST`, `VITE_APP_NAME` (T3, raw.githubusercontent.com/laravel/laravel/12.x/.env.example, fetched 2026-11-14).
- Cost, corrected: six sections have one key, not five. See "Merged lines to fix".

Scope (merged line 23). C's scope line under the heading is right in one place. "filled per client" sits on the Formspark heading today (.env.example:66), so it becomes a line under that heading. It is wrong for EmDash. "one per agency" is on lines 18, 27 and 31 and not on the backup bucket (lines 23-24). Hoisting it adds a claim about the bucket.

## Target 2 · Heading text: I change to service only (B, C).

- No heading today states a use. Without the source labels, six of nine headings are a service name and three are job labels (.env.example:1, :88, :96).
- My 13 use phrases would be 13 new claims written by the tidy. My own rule under question 3 was "changing a claim is not tidying".
- The use is already on the key lines (.env.example:90, :92, :98, :106).
- The DataForSEO heading becomes `# --- DataForSEO ---`. Its use text moves into the what-line (see target 8).

## Target 3 · First line: `What: where.` I hold.

- 11 comment lines already have this form (.env.example:7, 9, 11, 48, 50, 59, 68, 71, 74, 90, 92). They need no rewrite.
- A `Get it:` line adds one line per key and a label that carries no fact.
- Where a what-and-where line passes the width, break after the colon. That gives C's two lines without the label.

## Target 4 · Blank lines: I change half. Width: I hold 100.

New pick: exactly one blank line between entries and around a heading. Never two. None inside an entry. An entry is the comment lines plus their key or pair.

- I adopt "one between entries" (A, C). Evidence: .env.example:41-43. `EMDASH_TOKEN` sits directly under the OAuth pair and reads as covered by the OAuth comment. A blank between entries shows which keys a comment covers. It also removes my "except between the two EmDash groups" and B's "meaningful groups" judgment.
- I hold "never two". Today eight headings have two blank lines above and line 13 has one. The fork lists that mix as a defect. The banner already marks a section, so a second blank is only a count authors must keep. T2: dotenv-linter ExtraBlankLine. T3: Laravel has no two blank lines in a row (same fetch).
- Cost: about a dozen more lines than my first pick.

Width. The 11 what-and-where lines are 81 to 117 columns. Ten fit in 100. None fit in 80. A limit of 80 rewraps 22 lines. A limit of 100 rewraps 2 (lines 11 and 53). `biome.json` sets no line width. 80 only works with C's two-line form, which I reject above.

## Target 5 · Lens and Portal command names: keep. I hold, with one fact against my side.

- C's own test keeps them (merged line 44). The partner key is needed only for those commands, so the names tell the operator when to fill it. Operator: "Don't omit any info that we have there now."
- New fact: the Lens list is already incomplete. .env.example:52-53 names `mint-key`, `rotate-key` and `ensure-*`. integrations/lens/README.md:42 also names `partner` and `refresh-mockup-host`. This is the drift C warns about.
- The tidy keeps the three names as written and drops "consumed command-locally". Completing the list changes a claim. File it as a separate observation.
- Portal's two names match integrations/portal/README.md:25.
- If A takes C's side, the replacement must still say when the key is needed and keep the README pointer the Lens line has.

## Target 6 · Proof: I change. Use both.

- Add C's token compare, limited to literal text: backticked commands, numbers, URLs, value prefixes, example values. A literal must match exactly, so a mechanical compare fits.
- Each literal missing from the new file must appear in the removal list.
- The leaf runs it as a one-off and deletes it. No committed script (operator: "not invent new mechanisms").
- The ledger stays the proof for prose. "one per agency", "never here" and "Expiry Never" are words. A token compare cannot see a scope phrase moved to the wrong key.
- I withdraw my rejection as written. It applied to arrows and paths (`>` at .env.example:39). The compare skips punctuation.

## Target 7 · `EMDASH_TOKEN`: add the comment from code. I hold.

- Code: "POST admin/api-tokens name+scopes [admin] ... Writes EMDASH_TOKEN and EMDASH_ADMIN_PASSKEY to the client env file, never prints them" (.claude/skills/dev-build-emdash/scripts/setup-claim.playwright.ts:9-12).
- This answers B: the meaning is verified. It answers C: no how-to is missing, because a script writes the value.
- Comment: `# Site admin API token: written by the launch setup claim.` Nothing more. "Do not fill by hand" is not in the code.

## Target 8 · DataForSEO extras

- Daily-limit line: I hold. C's rule ("`.env.example` explains values, not account admin") does not match the file. Lines 19, 24 and 72 are account steps. This account's daily limit is 1000 (`money.limits.day.total`, free `user_data` call). The $50 step is the operator's and is "Pending" (forks/integration-shape.md:72).
- Doctor line: I hold. Lines 48 and 50 name their commands. The settled shape says "Done-check: `doctor` shows 50", so the same line checks the limit.
- B's recovery line: I change and add it. "Your API password is visible only during the first 24 hours after registration". After that, "Send by e-mail" sends it to the sign-up address (T3, dataforseo.com/help-center/dfs-dashboard-how-to-find-everything, updated 23.10.2026).
- "one agency account" (C): I hold it out. INTAKE.md and signposts.md have no such line. The settled shape only says the runner reads the `.env` of the project it runs from.

Entry now:

```
# --- DataForSEO ---

# API login and API password for search results, page content and business data:
# app.dataforseo.com -> API Access. The password is not your sign-in password.
# It is hidden 24 hours after sign-up: click "Send by e-mail" there.
# Paid per call. Set a daily spending limit: app.dataforseo.com -> API Settings.
# Check both: `bun run integration dataforseo doctor`.
DATAFORSEO_LOGIN=
DATAFORSEO_PASSWORD=
```

## Target 9 · Drift: top note only. I hold.

- Against C's clause in add-integration.md: line 15 already sends the author to "the root `.env.example`". The author opens the file and meets the note. A clause there is a second home.
- Against C's six lines of format rules: prose rules restate the file. One line is enough: new rows copy the shape of the section above. The note stays four lines.
- Against B's "nothing": `emdash-env.template:20-26` tells authors to add rows with placeholder values. The verifier rejects any value (verify-secret-env-index-shared.ts:80). "Values stay empty" has had no home an author sees since commit f8c62635bf.
- I grant B one point. The three mixed-style rows were added to a file that was already mixed. They do not prove a tidy file drifts. The note's case rests on the empty-values line, not on format.

## Merged lines to fix

- Line 18, "five with one key": six. GitHub, Ahrefs, PageSpeed, Monkey Indexer, OpenAI, ElevenLabs. The error is mine (my notes, question 1 cost).
- Line 35, "none inside a section (D)": my notes said "None inside a section, except between the two EmDash groups". Target 4 above replaces it.
- Line 51, "written to the project `.env`": my wording. The code says "the client env file". Use the code's words.
- Line 62, C's reason: disproved by .env.example:19, :24, :72.

## Outside scope, new

- The same script writes `EMDASH_ADMIN_PASSKEY` to the client env file (setup-claim.playwright.ts:11). `.env.example` has no such row. The fork says the verifier passes, so no index declares the name. Not checked further.
- Lens command list mismatch between .env.example:52-53 and integrations/lens/README.md:42 (target 5).

## Net position

Changed:

- C1. Headings are the service name only (target 2).
- C2. One blank line between entries, never two (target 4).
- C3. Literal-token compare added beside the ledger (target 6).
- C4. B's "Send by e-mail" recovery line added to the DataForSEO entry (target 8).

Held:

- H1. One section per service, 13 sections (target 1).
- H2. `What: where.` first line, 100 columns (targets 3, 4).
- H3. Lens and Portal command names stay as written (target 5).
- H4. `EMDASH_TOKEN` gets a one-line comment from code (target 7).
- H5. Daily-limit line and doctor line stay. "one agency account" stays out (target 8).
- H6. Four-line top note, no clause in add-integration.md (target 9).

# .env.example access (slot D)

## Answer

Claude Code has a documented carve-out for deny rules: a deny pattern that starts with `!`. Add one `!` rule per tool, right after the `.env.*` rule, in each settings file that holds that rule. Four lines in total. Nothing else changes.

## Matcher facts

Sources: the installed binary `~/.local/share/mise/installs/claude/2.1.325/claude` (JS is embedded as text, cited by byte offset) and the official docs, read 2026-11-14.

- M1. Read and Edit rules use gitignore syntax. Docs: "Read and Edit rules both use gitignore pattern syntax" (code.claude.com/docs/en/permissions, section "Read and Edit"). The binary embeds the npm `ignore` library (offset 307103334).
- M2. `!` at the start of a deny pattern is a negation. Docs, section "Special characters and `!` negation": "A deny or ask pattern that starts with `!` is a gitignore negation. It carves the paths it matches out of the `path` or `./path` rules listed before it. ... A `!` rule listed first carves nothing out." Binary: offset 307105393 (`if(h.indexOf("!")===0)s=!0`).
- M3. The carve-out works per settings file. Docs: "The carve-out reaches only rules from the same source." Binary: deny rules get one matcher per source (offset 307362675), and a path is denied when any matcher still ignores it (offset 307366923).
- M4. Read and Edit are separate rule lists. Editing also checks the Read list ("File is covered by a Read deny rule ... cannot be edited"). So both tools need the `!` rule. Write uses the Edit list.
- M5. `!` and `^` inside `[...]` are literal characters, not negation. The library escapes `^` (offset 307103980) and never translates `!`. So `.env.[!e]*` matches names that start with `e` or `!`. This is A's test 1 and 2 result. It is not a cache effect.
- M6. Matching is case-insensitive (offset 307106419, `ignorecase` defaults to true, and Claude Code passes no options). So `A-Z` in a class also matches `e`, `x` and `a`. That is why A's test 3 denied every name, `.env.exampletwo` included.
- M7. Extglob such as `!(example)` is not supported. `**/.env.!(example)` matches nothing, so every `.env.*` file would open.
- M8. Rules hot-reload. Docs: "Claude Code watches your settings files and reloads them when they change ... including edits to `permissions`" (code.claude.com/docs/en/settings, section "When edits take effect").
- M9. Deny beats allow at every level. Docs: "An allow rule can't carve an exception out of a deny rule" (permissions, section "Manage permissions").
- M10. A carve-out cannot reopen a file inside a directory that a rule blocks as a whole (same docs section). So `secrets/.env.example` stays blocked by `Read(**/secrets/**)`.

## How I tested

I did not edit any settings file, so I could not test live rules. I extracted the `ignore` library source from the installed binary and ran it with bun against pattern sets and file names. Each run was a new process with no Claude Code state, so caching cannot play a part. No dummy files were created in the repo. The scratch files are deleted.

Results with `**/.env`, `**/.env.*`, `!**/.env.example` in that order:
- Readable: `.env.example`, `pkg/.env.example`.
- Denied: `.env`, `.env.local`, `.env.production`, `.env.agency`, `.env.clinique-la-roya`, `.env.e2e`, `.env.export`, `.env.exampletwo`, `.env.examples`, `.env.example.local`, `.env.d/.env.example`.
- With the `!` rule listed first, everything is denied.

The same runs reproduced A's three results exactly (M5, M6).

## Recommendation

In `.claude/settings.json` and in `~/.claude/settings.json`, inside `permissions.deny`:

```json
"Read(**/.env)",
"Read(**/.env.*)",
"Read(!**/.env.example)",
```

```json
"Edit(**/.env)",
"Edit(**/.env.*)",
"Edit(!**/.env.example)",
```

Rules:
- Each `!` line must come after the `.env.*` line of the same tool in the same file.
- Both files need both lines. If one file lacks them, its `.env.*` rule still blocks the template.
- Leave the Bash deny rules as they are. Read and Edit are enough for the goal.
- Use the `**/` form, not `!/.env.example`. The anchored form matches only from the session's own directory. A session with a parent folder as an extra working directory would still be denied through that root. This is my reading of the code (offset 307366178), not a live test.

Check after applying (A, live):
1. Create a fresh folder under `slots/` with new names never read in the session, for example `.env.example`, `.env.zq7` and `.env.example.zq7`.
2. Read each. Expect the first to open and the other two to be denied.
3. Read and Edit the repo-root `.env.example`.
4. Delete the dummy folder and `env-example-snapshot.txt`.

## What it could break or invite

- R1. A real secret saved in a file named `.env.example` becomes readable at any depth. The repo-root file is already machine-checked to hold empty values by `verify-secret-env-index`. Nested ones are not.
- R2. It makes further exceptions easy to add. Each one is a visible line in the deny list.
- R3. A third source that denies `.env.*` (managed settings, `--disallowedTools`, a later `settings.local.json` rule) keeps the template blocked. This fails closed.
- R4. A wrong order, or a version that does not support `!`, also fails closed. I did not find which version added `!`.
- R5. A second reader of the Read deny list drops `!` patterns (offset 307358708). I think it builds the Bash sandbox path list. If sandboxing is on, shell reads of the template stay blocked as today. Unverified.

## Alternatives and why they lose

- O2. Ranges without `A-Z` (`.env.[a-df-z0-9_.-]*` and two more). They work, but need 12 lines, are hard to read, and miss names that start with a character outside the class. That is weaker protection.
- O3. Rename the template so no `.env.*` rule touches it. It needs no permission change, but it breaks the hardcoded name in `verify-secret-env-index.ts`, `verify-secret-env-index-shared.ts`, its self-test and `collect-all.test.ts`, the docs in `.claude/docs/secret-env-operator-setup.md` and `integrations/docs/`, the `dev-build-astro` kit, the `admin-factory-update` replay test, and every consumer repo that already has the file. It also drops a name every dotenv tool expects.
- O4. A PreToolUse hook in place of the deny rules. I agree with A. It adds a script, and a hook cannot override a deny rule, so the rules would have to go.
- O5. `[!e]`, `[^e]` or `!(example)`. They open real env files (M5, M7).
- O6. An allow rule or `settings.local.json`. Deny wins (M9).
- O7. Keep the snapshot copy. Two copies drift, and edits still fail.

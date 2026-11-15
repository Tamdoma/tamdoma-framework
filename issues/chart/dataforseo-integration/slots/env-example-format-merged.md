# env-example-format: merged notes

Sources: slots/env-example-format-{A,B,C,D}.md, blind, 2026-11-14. Only `.env.example` was opened. Tags name the slots whose own lines support the item.

## Shared facts

- Parser reads `KEY=` lines only; comments and blanks are skipped; text after `=` on the same line is a value, so comments must sit above keys (verify-secret-env-index-shared.ts:59-80). (C,D)
- Drift check is two-way: a name the code reads but the file lacks fails, and a name in the file no code declares fails (verify-secret-env-index-shared.ts:207-212). (D)
- No test or code reads comment text, headings or key order. (D)
- Scope facts ("one per agency", "one app per client site", "filled per client", "issued by the portal operator") exist only in these comments. (D)
- The file is replaced in client projects on every framework update (admin-factory-update/SKILL.md:14). (A,D)
- Three recent rows were added in three styles (commits 362b2f88e7, 3b01769ae3, abf845de2f). (D)
- Outside: dotenv-linter checks duplicates, at most one blank line in a row, trailing whitespace; nothing about comment prose. Laravel, Supabase and Cal.com group by service or area with comments above keys. 12factor silent. No named practitioner convention for comment prose found. (B,C,D)

## 1 · Grouping

- By service, the thing the key logs into, EmDash merged into one section with two labelled groups (agency/deploy-account values, per client site). (B,C,D)
  - One section per service, 13 sections, five with one key. Heading `# --- <Service>: <what it is used for> ---`, job order: Cloudflare, GitHub, EmDash CMS, Lens, Portal, Formspark, DataForSEO, Ahrefs, PageSpeed, SEO Spider, Monkey Indexer, OpenAI, ElevenLabs. A new integration adds one section and moves nothing; no judgment about which job a key belongs to (the judgment that put OpenAI under Deploy). (D; B same list, heading service name only)
  - Service grouping with two pooled headings to avoid one-key sections: "Deploy accounts (Cloudflare, GitHub)" and "SEO data and indexing" (Ahrefs, DataForSEO, Monkey Indexer, PageSpeed); 8 sections; keep today's order, move only misplaced keys. (C)
- By job, with the fill scope in each heading. (A)
  - Rejected by B,C,D: Cloudflare keys serve deploys, email sending and backups, so a job axis splits one dashboard's keys; job buckets need a judgment per new key.
- Rejected by all: mechanism headings ("secret-env literals", "framework-default secrets", config paths). Rejected by B,C,D: by-scope sections (split one service; scope unknown for most keys).
- Scope: state it only where today's comments state it, never invent (C,D). D: leave each scope phrase on the key that has it, never hoist it over a group ("one per agency" is on three EmDash keys, not the backup bucket). C: one scope line under the heading where already asserted. A: scope in heading.
- Botpoison stays inside Formspark (its config is in integrations/formspark/config.yaml:18; comment refers to the Formspark dashboard). (B,C,D)
- `<LABEL>_` note covers seven `TAMDOMA_` keys across Cloudflare, GitHub, EmDash; keep it once. (D)

## 2 · Comment shape

- Shared by all: comment directly above its key; true pairs share one comment (OAuth id/secret, SSH host/user, DataForSEO login/password); `->` only; headings and comments name no config path, no `settings.*_env`, no source file; keep commands the operator runs and guides the operator reads; keep value prefixes (`lenspk_`, `pk_`). (A,B,C,D)
- First-line form differs:
  - `# <What it is>: <where to get it>.` then rules and warnings one sentence each; matches most current lines. (D; B similar, no fixed fields)
  - What-line, then a labelled `Get it: <place> -> <path>` line, then a warning line when needed. (C)
  - What-line, `Where:` line, `When:` only for conditional keys. (A)
  - Rejected by B,D: fixed labelled fields pad keys where "when" is always.
- Blank lines: one between sections, none inside a section (D, dotenv-linter "at most one blank in a row"); one between entries, two before a heading (A,C); one between sections and meaningful groups (B).
- Width: 100 columns (A,D; B soft ~100); 80 (C). Break only between sentences or steps, never inside a path. (C,D)
- Banner `# --- X ---` kept; it is the file's form 9 times and `// --- X ---` appears in 94 source files. (D, B, C)

## 3 · Redundant comments and proof

- May go: config paths and "prod profile" in headings, "secret-env literals", "framework-default secrets", `settings.project_id_env` / `settings.*_env` tags, "via session exchange", source file names (`photo-generate.ts`). (A,B,C,D)
- "consumed command-locally by mint-key, rotate-key, ensure-*": reword and keep which commands need the key (D); drop, the command list is code routing (C). B,A: drop mechanism wording, keep purpose.
- Must stay: every dashboard path, command, scope phrase, quantity rule, limit, warning, prefix, example value, guide pointer, "optional", OAuth callbacks, 30-day bucket lock, Formspark scopes and "Expiry Never", 100-form limit, Botpoison secret never here, PageSpeed API restriction, Lens key revealed once, ElevenLabs fallback condition. (A,B,C,D)
- Test for a phrase: if deleting it changes when or how the operator acts, it is not redundant. (C)
- Proof:
  - verifier passes; sorted key list identical apart from the two DataForSEO names. (A,B,C,D)
  - per-fact ledger: one row per fact in the old file with its new line or "removed" with reason; checked by a reader who did not write the tidy; operator sees only removed rows. (D; A removal table; B manual fact tracing)
  - token extraction script (paths, numbers, literals) matched old vs new, plus deletion list review. (C)
  - Rejected by D: a token script demands exact words and fails on correct rewording (`>` to `->`).
- `EMDASH_TOKEN` has no comment today:
  - add one from code: site admin API token written to the project `.env` by the launch setup claim (.claude/skills/dev-build-emdash/scripts/setup-claim.playwright.ts:9-11). (D)
  - state what code names it and flag the missing how-to. (C)
  - do not invent; verify meaning first. (B)
- `<LABEL>_` note does not match the code (registry label `tamdoma-primary`, names are fixed strings, deploy-accounts.example.yaml:3-5). Keep as written; changing a claim is not tidying; file a separate observation. (D)

## 4 · DataForSEO

- One shared comment for the pair: API login and generated API password from `app.dataforseo.com -> API Access`; the API password is not the account/sign-in password. (A,B,C,D)
- Placement follows Q1: own section `DataForSEO: search results, page content and business data` (B,D); first in a shared SEO data section (A,C).
- Extra lines:
  - "Paid per call/use" (C,D).
  - "Set a daily spending limit: app.dataforseo.com -> API Settings" (D). C: no, `.env.example` explains values, not account admin.
  - "Check both: `bun run integration dataforseo doctor`" (D; Lens rows already name their commands).
  - "one agency account" (C). D: left out, operator practice not a citable fact.
  - email recovery if the API password is hidden (B).
- Pitfall: rows fail the verifier as "extra" if they land before `integrations/dataforseo/config.yaml` (status `planned` also counts, integration-contract.md:31). Rows land in the same change as the config, or tidy first and rows with the integration. (B,D)

## 5 · Drift

- Short note at the top of `.env.example`. (A,C,D)
  - D: 4 lines: what the file is, copy to `.env`, values stay empty, setup guide `.claude/docs/secret-env-operator-setup.md`, format rule. Restores the header removed in commit f8c62635bf (subject "add issues"), which read "Copy to .env and fill in values locally" and named the verifier and setup guide.
  - C: ~6 lines of format rules, plus one clause in integrations/docs/add-integration.md:15 pointing at it. D rejects the second home.
- Nothing; the tidied file is the example; the verifier covers keys. (B)
- Rejected by all: a verifier rule on comment format (new mechanism, blocks correct wording); dotenv-linter adoption (C).

## Outside scope, flagged

- `.claude/skills/dev-cf-workers-deploy/data/emdash-env.template:3-6, :20-26` tells authors to append rows with placeholder values to `.env.example`; placeholders fail the verifier, and a client-project edit stops framework updates. Separate observation. (D)
- Whether f8c62635bf removed the header on purpose. (D)

## Where slots differ (rebuttal targets)

1. One section per service (B,D) vs service with two pooled headings (C) vs job with scope (A).
2. Heading text: service plus use (D) vs service only (B,C).
3. First-line comment form: `What: where.` (B,D) vs labelled `Get it:` (C) vs `Where:`/`When:` (A).
4. Blank lines (one max, D) and width (100 vs 80).
5. Command lists in Lens/Portal comments: keep reworded (D) vs drop (C).
6. Proof: per-fact ledger by another reader (D) vs token script plus deletion list (C).
7. `EMDASH_TOKEN`: add from code (D) vs flag (C) vs verify first (B).
8. DataForSEO extras: daily-limit line, doctor line (D) vs none (C); "one agency account" (C).
9. Drift: top note (A,C,D) with or without add-integration clause (C); nothing (B).

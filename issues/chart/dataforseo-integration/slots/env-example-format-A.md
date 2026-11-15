# env-example-format: slot A notes

## 1 · Grouping

- Pick: one section per job, ordered as an operator meets them in a build, each section naming who fills it (per agency or per client project). Sections: Deploy (Cloudflare, GitHub); EmDash CMS, optional, both halves merged (agency keys, then per-site keys); Forms (Formspark, Botpoison), per client; SEO data (DataForSEO, Ahrefs, PageSpeed, SEO Spider, Monkey Indexer); Client review (Lens, Portal); Media (OpenAI photo generation, ElevenLabs). Reason: the operator fills the file by task ("I'm deploying", "I'm adding forms"); today EmDash is split across two sections (.env.example:15-31 and :35-41) and OpenAI sits under "Deploy accounts" though it serves photo generation (:3-5). Cost: one service can only sit in one job; the heading must say so.
- Rejected by-mechanism headings ("secret-env literals", "framework-default secrets", .env.example:84, :92): they describe how the verifier finds the name, not what the operator does.
- Rejected strict alphabetical by service: loses the per-agency vs per-client split and the optional-extension grouping.
- Evidence: the file (better-than-training, read 2026-11-14); verifier allows any order and free comments (verify-secret-env-index-shared.ts:60-90).
- Pitfall: per-agency keys in a per-client file. The file ships to client projects (replay-consumer.ts:290), so each heading states the scope.

Sample:

```text
# === SEO data ===

# DataForSEO API login and API password (not your account password).
# Where: app.dataforseo.com -> API Access. Used by `bun run integration dataforseo`.
DATAFORSEO_LOGIN=
DATAFORSEO_PASSWORD=

# Google Cloud API key restricted to PageSpeed Insights API and Chrome UX Report API.
# Used by `pagespeed collect` for lab and field speed data.
PAGESPEED_API_KEY=
```

## 2 · Comment shape

- Pick: per key (or per tight pair), first line says what it is, then `Where:` with the click path, then `When:` only for conditional keys. One arrow style `->`. Lines under 100 columns. One blank line between keys groups, two before a section heading. Headings in one style. Commands the operator runs stay (`bun run integration lens mint-key`), framework internals go.
- Rejected free prose per key: the cause of today's drift.
- Rejected heavy templates (Required/Optional/Example lines on every key): long and repeats the scope already in the heading.
- Pitfall: a pair (CLIENT_ID/SECRET, LOGIN/PASSWORD) split into two comments repeats the how-to. Pairs share one comment.

## 3 · Redundant comments and "nothing lost"

- Pick: may go: verifier-mechanism notes (`settings.*_env`, `settings.project_id_env`, "consumed command-locally by", "secret-env literals", config file paths in headings). Must stay: every click path, every command, every scope rule ("one per agency", "one app per client site"), every warning (Botpoison secret never here, 30-day bucket lock, 100-form limit), every linked doc (vps-setup.md, lens README bootstrap). Proof in the leaf: verifier passes; key set before and after identical plus the two DataForSEO keys (script diff of parsed keys); a removal table listing each dropped comment phrase with its reason, checked by the reviewer.
- Rejected "rewrite freely, reviewer judges": nothing to check against.
- Pitfall: "redundant" read as "anything the agent thinks obvious". The removal list above is closed.

## 4 · DataForSEO

- Pick: in SEO data, first in that section, one shared comment for the pair, as in the sample. The API password differs from the account password (docs.dataforseo.com/v3/auth/, 2026-11-14), so the comment says so.
- Rejected own section: two keys, same job as Ahrefs and PageSpeed.

## 5 · Drift

- Pick: a short format note at the top of `.env.example` (3-4 comment lines: sections by job, scope in heading, comment shape). The file documents itself; it ships to client projects too. Cost: nothing enforces it.
- Rejected verifier rule on comments: new mechanism, against "just a tidy up" and the free-comments rule.
- Rejected a line in add-integration.md only: the person adding a row reads the file, not the guide.
- Open: does the format note itself count as a comment the operator wants? It is short and says how to add a key, a quick how-to.

# Report: env-example-tidy

Serial-solo implement + check.fix, slot A.

Base: `41db52824ac07215c3cc8eaee97cb88af9bfc85f`. Head: `fc257e20236b6eed7771d861aeb01a8832516b25`.

Commits:
- `2efa39d696` refactor(env): rewrite .env.example comments and layout to one section per service
- `fc257e2023` fix(env): wrap comments at colon and sentence boundaries (B's F1 repair)

## Changed files

- `.env.example` — comments, blank lines, headings and layout only. 28 keys unchanged,
  all values empty.

## Commands and proof results

| Command | Commit | Result | Kept log |
|---|---|---|---|
| `bun envtidy-proof.ts structure .env.example` (v1, first draft) | uncommitted | exit 1, 2 failures | check-envtidy-structure-new-* |
| v1 structure, after reword | `2efa39d696` | exit 0 | check-envtidy-structure-new2-1794695130005-2564228.log |
| sorted-key diff vs base | `2efa39d696` | exit 0 | check-envtidy-keys-eq-1794695119484-2563891.log |
| `bun run validators:verify-secret-env-index` | `2efa39d696` | exit 0 | check-envtidy-validator-new-1794695119843-2563892.log |
| v1 literals vs base | `2efa39d696` | exit 1 by design: 7 MISSING (removal list), 3 ADDED | check-envtidy-literals-new-1794695130145-2564227.log |
| `akrogon verify` | `2efa39d696` | green | verify receipt |
| corrected v2 structure on base | `41db52824a` | exit 1, 53 failures (all original cases still fire) | check-envtidy-v2-base-red-1794695552440-2587170.log |
| corrected v2 structure on deliberate mid-phrase break | `fc257e2023`+sed | exit 1, "comment line ends mid-phrase" | check-envtidy-v2-break-red-1794695552439-2587168.log |
| corrected v2 structure | `fc257e2023` | exit 0 | check-envtidy-v2-structure-1794695554538-2587323.log |
| corrected v2 literals vs base | `fc257e2023` | exit 1 by design: same 7 MISSING / 3 ADDED | check-envtidy-v2-literals-1794695554684-2587387.log |
| sorted-key diff vs base (rerun) | `fc257e2023` | exit 0 | check-envtidy-v2-keys-1794695557843-2587622.log |
| `bun run validators:verify-secret-env-index` | `fc257e2023` | exit 0 (B, check.repair) | check-repair-f1-validator-1794695438774-2584763.log |
| `akrogon verify` | `fc257e2023` | green | verify receipt |

All proof sizes were seconds; no wall-time entries needed.

## Proof-command correction (plan.synthesis rule)

- Old command: `bun /tmp/envtidy-proof.ts structure .env.example` (plan D6, deleted at
  implement end per criterion 4's script rule).
- New command: `bun $TMPDIR/envtidy/envtidy-proof.ts structure .env.example` — same cases
  plus the missing break-position case: a non-final line of an entry comment block must
  end at `:` or `.` (design 2a "break after the colon or between sentences, never inside
  a path"), and may not end inside a path (`/`, `\`, `>`, or `-` line-tail).
- Reason: review F1 showed the v1 proof green while the file violated design 2a's break
  rule; the criterion C1 result (one comment shape) was not fully observed.
- Equivalence guard: v2 on base reproduces the original case failures
  (check-envtidy-v2-base-red, 53 failures incl. every planning case); v2 on a deliberately
  mid-phrase-broken copy fails (check-envtidy-v2-break-red); v2 green on `fc257e2023`.
- No live or paid action widened. Script lives under `$TMPDIR`, never committed, deleted
  after this pass.

## Literal compare (criterion 4), `fc257e2023`

MISSING — each a removal-list item: `claude/skills/_shared/libraries/secret-env`,
`config.yaml`, `integrations/{lens,pagespeed,portal,seo-spider}/config.yaml`,
`photo-generate.ts`.
ADDED — intentional: `.claude/docs/secret-env-operator-setup.md` (x2 forms, top-note guide),
`platform.openai.com` (D3 factual where).

## Per-fact ledger (criterion 5), destinations at `fc257e2023`

Base = `41db52824a:.env.example`; New = `fc257e2023:.env.example`.

| Base | Fact | New |
|---|---|---|
| L1 | heading "Deploy accounts" | removed — folded into Cloudflare + GitHub sections |
| L3-4 | OpenAI key, optional producer, satellite photo gate, dev-render-satellite | L130-131; `photo-generate.ts` removed |
| L5 | `OPENAI_API_KEY` | L132 |
| L7 | CF account id click-path | L8 |
| L8 | `TAMDOMA_CF_ACCOUNT_ID` | L9 |
| L9 | CF API token + click-path | L11 |
| L10 | `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN` | L12 |
| L11 | GitHub token + click-path | L16-17 |
| L12 | `TAMDOMA_GITHUB_REPO_TOKEN` | L18 |
| L14-15 | EmDash optional, only when a client site accepts it | L22 |
| L16 | `<LABEL>_` registry note | L25 (once, under "Agency values:") |
| L18-20 | sender domain: per agency, onboard in CF Email Sending, sends invites/links/recovery | L27-29 |
| L21 | `TAMDOMA_EMAIL_SENDER_DOMAIN` | L30 |
| L23-24 | R2 backups bucket, same account, 30-day lock, db + media | L32-33 |
| L25 | `TAMDOMA_EMDASH_BACKUP_BUCKET` | L34 |
| L27-28 | admin email: gate + setup claim, per agency, address + service token, admin claims | L36-37 |
| L29 | `TAMDOMA_EMDASH_ADMIN_EMAIL` | L38 |
| L31-32 | footer label: branding check, per agency, acceptance asserts | L40-41 |
| L33 | `TAMDOMA_EMDASH_FOOTER_LABEL` | L42 |
| L36 | heading "EmDash" | L20 |
| L38-40 | OAuth app: agency admin login, per client site, agency org path, workers.dev + real domain callbacks | L46-48 |
| L41-42 | `EMDASH_OAUTH_GITHUB_CLIENT_ID/SECRET` | L49-50 |
| L43 | `EMDASH_TOKEN` | L53 + comment L52 (criterion 2) |
| L46 | heading: Lens + config path + "prod profile" | L55 "Lens"; both removed |
| L48 | Lens project key, lenspk_, revealed once, mint-key | L57 |
| L49 | `LENS_PROJECT_API_KEY_PROD` | L58 |
| L50 | project id printed by ensure-project; `settings.project_id_env` removed | L60 |
| L51 | `LENS_PROJECT_ID_PROD` | L61 |
| L52-53 | partner key lenspp_, mint-key/rotate-key/ensure-*, bootstrap chain + README | L63-65; "consumed command-locally" → "used by" |
| L54 | `LENS_PARTNER_API_KEY_PROD` | L66 |
| L57 | heading: Portal + config path + "prod profile" | L68 "Portal"; both removed |
| L59 | client key: issued by portal operator, drives push/pull; "via session exchange" removed | L70 |
| L60 | `PORTAL_CLIENT_API_KEY_PROD` | L71 |
| L61-62 | partner key: issued by portal operator, create-info-request + list-modules | L73-74 |
| L63 | `PORTAL_PARTNER_API_KEY_PROD` | L75 |
| L66 | heading "Formspark integration, filled per client" | L77 heading + L78 "# Filled per client." |
| L68-69 | token: dashboard -> API tokens, three scopes, Expiry Never | L80-81 |
| L70 | `FORMSPARK_TOKEN` | L82 |
| L71-72 | paid workspace, workspace settings, replace on 100-form/submission limit | L84-85 |
| L73 | `FORMSPARK_WORKSPACE_ID` | L86 |
| L74-75 | Botpoison public key pk_, botpoison.com, secret pasted per form, never here | L88-89 |
| L76 | `BOTPOISON_PUBLIC_KEY` | L90 |
| L79 | heading: SEO Spider + config path | L114 "SEO Spider"; path removed |
| L81 | SSH key path, forward slashes, C:/ example | L116 |
| L82 | `SEO_SPIDER_SSH_KEY_PATH` | L117 |
| L83 | VPS SSH values, vps-setup.md pointer; `settings.*_env` removed | L119 |
| L84-85 | `SEO_SPIDER_SSH_HOST/USER` | L120-121 |
| L88 | heading "SEO / indexing APIs (secret-env literals)" | removed — split: Ahrefs L102, Monkey Indexer L123 |
| L90 | Ahrefs key, intel-gathering, app.ahrefs.com account settings | L104 |
| L91 | `AHREFS_API_KEY` | L105 |
| L92 | Monkey Indexer key, dev-index-urls, account dashboard | L125 |
| L93 | `MONKEY_INDEXER_API_KEY` | L126 |
| L96 | heading "Media (framework-default secrets, …)" | removed — ElevenLabs L134 |
| L98-99 | ElevenLabs key, per-client voice fallback, elevenlabs.io profile -> API keys | L136-137 |
| L100 | `TAMDOMA_ELEVENLABS_API_KEY` | L138 |
| L103 | heading: PageSpeed + config path | L107 "PageSpeed"; path removed |
| L105-106 | Google Cloud key, restricted to PageSpeed Insights + Chrome UX Report APIs, "pagespeed collect", lab + field | L109-111; added factual where `Google Cloud console -> Credentials` (D3) |
| L107 | `PAGESPEED_API_KEY` | L112 |
| L110-118 | DataForSEO block verbatim | L92-100, byte-identical |

New lines with no base fact: L1-4 top note (item 7a), L24/L44 group labels (D2),
L52 `EMDASH_TOKEN` comment (criterion 2), L78 scope line (kept L66 fact re-homed).

## check.fix entry — 2026-11-14

B's `Handed to A` items repaired:
1. Proof-command correction (C1/C2/C4): v2 script rebuilt with the break-position case,
   equivalence guard shown (red on base + deliberate break, green on head), literals
   rerun with identical delta, script deleted again.
2. C3/C5 rerun: sorted-key compare green on `fc257e2023`; ledger destinations refreshed;
   validator kept green from B's `check-repair-f1-validator` run on the same head.

Refresh at pass start: fetch + rebase, branch already on `origin/main`, no movement.
`akrogon verify` on `fc257e2023`: green. Worktree clean.

## Limitations

- Ledger rows are manual evidence; B re-reads them at re-check.
- The 3 ADDED literals are intentional (guide pointer + D3 where), not kept-fact drift.

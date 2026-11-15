# env-example-format: slot C notes

Blind position. Tiers: T1 operator words and fork carries, T2 repo files and primary sources I opened, T3 my reasoning. Outside sources checked 2026-11-14. I opened no env file other than `.env.example`.

## 1 · How keys are grouped

### Pick

Group by service: the thing the key logs into or pays for. The heading names the service only, in the existing `# --- Name ---` form. Where the fill scope is not obvious, one short scope line sits under the heading ("Filled per client project." or "One per agency."). Eight sections for the future 28 keys:

1. Deploy accounts (Cloudflare, GitHub) — the one heading that names two services, because these are agency accounts used across skills, not one integration.
2. EmDash — one section, two labelled groups inside: agency-wide keys, then per-client-site keys.
3. Lens
4. Portal
5. Formspark and Botpoison (per client, stated in the scope line)
6. SEO data and indexing (Ahrefs, DataForSEO, Monkey Indexer, PageSpeed)
7. SEO Spider
8. Media generation (OpenAI, ElevenLabs)

This fixes the two real miscategorisations without a reshuffle: `OPENAI_API_KEY` leaves Deploy accounts (it generates photos, .env.example:3), and PageSpeed stops being separated from Ahrefs by read mechanism ("secret-env literals" vs "integration"). Keep the current section order otherwise. Inside a section, keep setup order and keep issued-together pairs adjacent.

Cost: two headings name a job plus services (Deploy accounts, SEO data and indexing). Pure service purity would create one-key sections for GitHub, Monkey Indexer and PageSpeed. I accept the two compound headings to avoid section confetti.

### Rejected

- By job only (Deploy, CMS, Forms, SEO, Media). Cloudflare keys serve deploys, EmDash email sending and R2 backups. A job axis either splits one account's keys across sections or hides them under the first job. The operator goes to one dashboard per service when filling values, so service is the lookup key.
- By who fills it / how often (once per agency vs per client) as the primary axis. Every project has its own `.env`, so everything is filled per project file; the real difference is whether the value is copied or newly issued. That is a per-key fact to state, not a section axis. As sections it produces two long mixed lists where a missing-key error sends the operator hunting across services.
- One alphabetical list (the dotenv-linter "Unordered key" style). It destroys shared section notes (the EmDash extension warning, the Formspark per-client note) and forces every shared how-to to repeat per key. At 28 keys with prose, grouping carries information alphabetisation does not.
- Keep mechanism groupings ("secret-env literals", "framework-default secrets", config paths in headings). How the code reads a name does not help the person filling the value, and the heading breaks when the mechanism changes.

### Evidence

- T1 operator: "make sure they are all set up categorically correctly" and "just a tidy up" (fork Carries). A tidy keeps the working axis and fixes misfits.
- T2 repo: current headings mix purpose, paths and mechanism (fork Question). `OPENAI_API_KEY` sits under Deploy accounts (.env.example:1 and :5) though its comment describes photo generation. EmDash agency keys sit inside Deploy accounts under an unheaded "EmDash CMS (optional extension)" block (.env.example:10), then a second EmDash heading holds per-site keys (:29). The operator doc already groups the deploy keys under "Cloudflare Workers Deploy Accounts" (.claude/docs/secret-env-operator-setup.md:43).
- T2 outside: Cal.com's `.env.example` (github.com/calcom/cal.com, main branch, read 2026-11-14) groups by area (DATABASE, SHARED, E-MAIL SETTINGS) with banner headings and a top index. That supports area/service grouping at scale. Its banner and index machinery is oversized for a 107-line file, so I take the grouping and not the decoration.
- T2 outside: twelve-factor config (12factor.net/config, read 2026-11-14) governs config in the environment but says nothing about `.env.example` layout. Searched, silent on this question.

### Pitfalls

- Regrouping breaks muscle memory and makes the tidy diff huge. Removed by moving only misplaced keys (OpenAI, PageSpeed into its area, EmDash merge) and keeping section order.
- A future key fits two services (a Cloudflare token used by one integration). Removed by the rule: it goes under the service it authenticates to, and the comment names the consumer.
- Scope lines drift out of date when a service changes billing. Removed by stating scope only where the current comments already assert it ("one per agency", "per client"), never inventing new scope claims.

### Not asked by the fork

Should section order follow new-client setup order (deploy first, optional services last) so the file reads as a checklist top to bottom? My order above mostly does by keeping today's. If the operator wants a setup checklist, EmDash (optional extension) moving last would follow, at the cost of a bigger diff.

## 2 · What every key's comment looks like

### Pick

One comment block directly above each key, or above a tight pair issued together (OAuth id and secret, SSH host and user, the DataForSEO pair). Fixed shape:

- Line 1: what it is, plus scope or quantity when it is not the section default.
- Line 2 when needed: `Get it: <place> -> <click path>` or the command that produces the value. Always `->`, never `>` alone.
- Line 3 when needed: a warning or constraint (revealed once, expiry, never paste the secret here).

Wrap at 80 columns. One blank line between entries, two blank lines before a section heading, no blank inside a comment block. Headings name services only, never framework files. Comments name a framework path only when the operator must open or run it to get the value (the Lens bootstrap README, the SEO Spider VPS setup doc, `bun run integration lens mint-key`). Value-format hints stay where they exist today (`lenspk_...`, `pk_...`) because they tell the operator they copied the right string. Mechanism words go: `settings.*_env`, "consumed command-locally", config.yaml paths, "via session exchange", skill file paths.

Sample (my layout, real keys, comment text shortened only where Q3 allows):

```dotenv
# --- Deploy accounts (Cloudflare, GitHub) ---

# Cloudflare account id.
# Get it: Cloudflare dashboard -> Workers & Pages -> account home.
TAMDOMA_CF_ACCOUNT_ID=

# Cloudflare API token with Workers Builds permissions.
# Get it: Cloudflare dashboard -> My Profile -> API Tokens.
TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN=

# GitHub fine-grained repo token for deploy-time repository operations.
# Get it: github.com -> Settings -> Developer settings.
TAMDOMA_GITHUB_REPO_TOKEN=


# --- EmDash ---
# Optional extension. Needed only when a client site accepts EmDash.
# Names follow the accounts registry: <LABEL>_ matches the account's label.

# Agency email sender domain, one per agency. Invites, login links and
# account recovery send from it.
# Get it: onboard once in Cloudflare Email Sending on the agency account.
TAMDOMA_EMAIL_SENDER_DOMAIN=
```

Cost: existing one-line comments grow to two lines where the get-it step shares the sentence today. The file gets slightly longer while getting more uniform. Uniformity is what the operator asked for.

### Rejected

- Free-form comments kept per author. That is today's state and the complaint.
- A rigid three-line template for every key, padding missing parts. Several keys have no warning worth stating. Padding invents text and buries the real warnings.
- Comments on the same line after `KEY=`. The parser trims the value, so a trailing comment would become part of the value or trip the empty-value rule (verify-secret-env-index-shared.ts, `parseExampleKeys`). Above-the-key blocks are the only safe home.
- Banner headings and a top index (Cal.com style). Right at their scale, noise at 107 lines.

### Evidence

- T2 repo: the machine rules are only `KEY=` with empty value, no duplicates, comments and blanks free (.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index-shared.ts, `parseExampleKeys`). Everything else is convention, so the convention must be stated to be followable (Q5).
- T2 repo: today's file mixes `->` (most lines, .env.example:7) with `>` (.env.example:32), 1 vs 2 blank lines between sections, and mechanism phrases at :45 (`settings.project_id_env`), :47 and :66 ("consumed command-locally"), :76 (`settings.*_env`). `EMDASH_TOKEN=` (:35) has no comment at all, which a fixed shape catches.
- T2 outside: dotenv-linter's published check list (github.com/dotenv-linter/dotenv-linter README, read 2026-11-14) includes Duplicated key, Extra blank line, Ending blank line and Trailing whitespace. Blank-line discipline is a recognised mechanical convention; its checks say nothing about comment prose, which supports keeping prose shape as a written convention, not a lint rule.

### Pitfalls

- The fixed shape tempts the leaf to invent a get-it step for `EMDASH_TOKEN`, which today has none. Removed by a rule: where no source is known, write what the code says it is ("EmDash transfer token", .claude/skills/_shared/libraries/secret-env/index.ts:32) and flag the missing how-to to the operator instead of guessing a dashboard path.
- `Get it:` on keys whose value is generated locally (SSH key path, workspace id) reads wrong. Removed by allowing the second line to be the producing command or a one-line definition; the fixed part is the order (what, then how), not the literal words.
- Wrapping at 80 splits long dashboard names awkwardly. Acceptable; click paths stay whole words.

### Not asked by the fork

Should every secret key state its expected prefix or shape where one exists (as Lens and Botpoison already do), so a wrong paste is visible? I would add it only where the service documents a stable prefix. Inventing shape hints for opaque tokens would be guessing.

## 3 · What counts as redundant, and proving nothing was lost

### Pick

Redundant means one of three things: it describes code mechanism instead of an operator action; it repeats the key name or the section heading back in prose; or it repeats, per key, a fact the section note already states once. By that test these may go: `settings.*_env` and `settings.project_id_env` tags, "consumed command-locally by X, Y" (the command list is code routing), "secret-env literals", "framework-default secrets", config paths and "prod profile" in headings, the skill file path in the OpenAI comment, "drives push/pull commands via session exchange" (keep "Client API key issued by the portal operator").

Must stay, word for word in substance: every get-it path and producing command; every scope and quantity rule (one per agency, one app per client site, per client, `<LABEL>_` naming); every constraint (Formspark scopes and "Expiry Never", 30-day bucket lock, OAuth callbacks, forward slashes in the SSH path, replace the Formspark workspace at the form limit, Botpoison secret never here, PageSpeed key restricted to the two named APIs, Lens key revealed once); every pointer to a longer operator doc (Lens bootstrap README, SEO Spider VPS setup).

Nothing-lost proof, three layers: (1) machine — `bun run validators:verify-secret-env-index` passes, and the sorted key list before and after is identical apart from the two DataForSEO additions; (2) extraction — a script lists every URL-like token, dashboard path (lines containing `->` or `>`), number and quoted literal in the old comments, and the leaf shows each one still present in the new file or listed as deleted with a reason; (3) review — the deletion list (only the deleted phrases) is what a checker reviews, since kept text needs no judgement call. Git history remains the fallback record of the old wording.

Cost: the extraction step is leaf work beyond editing. It is small (107 lines) and it converts "don't omit any info" from a hope into a checkable list.

### Rejected

- Delete anything that "sounds internal" by feel. Two current internal-sounding items are operator-critical: "revealed once by mint-key" and the Lens bootstrap README pointer. A feel-based pass is how how-tos die.
- Keep everything and only reformat. The operator explicitly asked for redundant comments out.
- Move deleted mechanism notes into the operator setup doc "to be safe". That duplicates code-routing facts into prose where they rot, and the code remains the source for which command reads which name. Nothing in the operator doc needs them (.claude/docs/secret-env-operator-setup.md covers setup and resolution already).

### Evidence

- T1 operator: "Don't omit any info that we have there now, but remove redundant comments while still keeping and preserving the quick guide on how to do something." (fork Carries).
- T2 repo: examples of each class are cited in Q2 evidence (.env.example:45, :47, :66, :76 mechanism; :58 scopes and expiry; :72 never-here warning; :104 API restriction).
- T3: a deletion list is reviewable in minutes; a full-file diff of reworded prose is not, because every line changed. Function over form applies to the review too.

### Pitfalls

- A "redundant" phrase carries a hidden condition ("used when no per-client voice config names a client-specific env var", the ElevenLabs line). That condition decides when the key is needed, so it must stay even though it sounds internal. Removed by the test: if deleting a phrase changes when or how the operator acts, it is not redundant.
- Rewording a kept how-to subtly changes a click path. Removed by layer 2: arrow paths are extracted and matched, not paraphrased. Keep dashboard paths verbatim; only the leading label changes.
- The tidy slips in a scope change (calling something per-agency that is per-client). Removed by Q1's rule: no new scope claims, only relocation of stated ones.

### Not asked by the fork

`EMDASH_TOKEN` has no comment to preserve. The tidy must add information, not just keep it. Who supplies its how-to — the leaf from code research, or the operator? The fork's "nothing lost" framing does not cover filling gaps. My position is in Q2's pitfalls: state what the code names it and flag the missing how-to rather than inventing one.

## 4 · DataForSEO placement and text

### Pick

In the SEO data and indexing section, as one adjacent pair with one shared comment, after Ahrefs:

```dotenv
# DataForSEO API login and password, one agency account. The pair logs the
# dataforseo integration in for SERP and page data (paid per use).
# Get both: app.dataforseo.com -> API Access. The API password is generated
# there; it is not your account password.
DATAFORSEO_LOGIN=
DATAFORSEO_PASSWORD=
```

Placement reasons: it is an SEO data API bought with the same kind of account as Ahrefs, not a deploy credential and not per-client. One comment for the pair because the dashboard issues them together and neither works alone. "Paid per use" is the one warning worth its line: a filled value here can spend money, unlike most keys in the file.

Cost: naming the integration in the comment ties one line to a framework component. That matches the file's existing practice for keys whose consumer is not obvious from the name (the PageSpeed comment names `pagespeed collect`).

### Rejected

- A standalone DataForSEO section. "Make DataForSEO a staple" means a permanent, normal entry, not a billboard. A two-key section for one vendor invites one per vendor and the section count grows with every integration.
- Under Deploy accounts because it is agency-wide. Scope is not the axis (Q1), and the operator looking for an SEO data key will not look next to Cloudflare.
- One comment per key. It would repeat the get-it step twice and allow the pair to drift apart in a later edit.

### Evidence

- T1 operator: "Make DataForSEO a staple in `.env.example`." Key names taken from integration-shape (fork Carries).
- T2 primary: DataForSEO authenticates with an API login and API password from the dashboard API Access area, and the API password is not the account password (docs.dataforseo.com/v3/auth/, checked 2026-11-14 during the integration-shape round).
- T2 repo: pair-with-one-comment already exists for the EmDash OAuth id and secret (.env.example:31 to :34) and the SSH host and user (:76 to :78).

### Pitfalls

- The comment implies the framework `.env` is enough. The runner reads the `.env` of the project it runs from (integration-shape Taken, fork Carries), so client projects that run IA or wireframing need the pair in their own `.env`. Removed by "one agency account": same values copied per project, which the scope wording conveys; the copy step itself belongs to the consumer charts, not this comment.
- Someone pastes the website account password. Removed by the explicit "not your account password" line.

### Not asked by the fork

Should the comment warn that the account has a dashboard daily spending limit to set (operator action from integration-shape, $50)? My position: no. `.env.example` explains values, not account administration; the limit lives in the integration's doctor output and README. "Paid per use" is the right amount here.

## 5 · Keeping the format from drifting

### Pick

Two cheap things. First, a format note of about six comment lines at the top of `.env.example` itself: sections by service; comment block above each key (what it is, then how to get it, `->` paths); values always empty; one blank line between entries, two before a heading; keep pairs together. Second, one clause in the existing add-integration step that already sends people here: "follow the format note at the top of `.env.example`" (integrations/docs/add-integration.md:15). The note sits where the next editor's eyes already are, and the only documented path that adds rows points at it.

Cost: six lines every reader scrolls past, and a second doc touched. Both are trivial against re-tidying in a year.

### Rejected

- Nothing. New rows arrive exactly when someone adds an integration under time pressure; without a stated shape, today's mix regrows one author at a time.
- A new verifier rule for comment shape (heading style, arrow style, blank counts). Blank-line counts are mechanically checkable, but comment quality is prose; a rule demanding `Get it:` or a heading pattern will false-fire on legitimate entries and block real work. The operator asked for "just a tidy up", and the verifier already guards the drift that breaks things — a name the framework reads but the file lacks. Extend the verifier only if a future drift actually breaks a reader.
- Adopting dotenv-linter. It is a new tool dependency for one file, its rules target `.env` values, and its Unordered key rule fights the chosen grouping. Framework fit says no new mechanism for a prose convention.
- A separate format doc under `.claude/docs/`. Documentation away from the file gets skipped by the exact editor it exists for; the operator setup doc is about filling values, not editing the example.

### Evidence

- T2 repo: new rows enter through one documented step (integrations/docs/add-integration.md:15), and the drift check already exists and passes (`bun run validators:verify-secret-env-index`, fork Question). The gap is purely "what shape should my row take", which a top-of-file note answers at the point of edit.
- T2 outside: dotenv-linter treats blank-line and duplicate discipline as lintable and leaves comment content alone (check list, read 2026-11-14). That split — machine for structure, convention for prose — is the same split I propose, without adopting the tool.
- T1 operator: "all of the technical aspects must fit the framework and not invent new mechanisms" (fork Carries). A comment block and a doc clause are the smallest fit.

### Pitfalls

- The format note itself drifts from the file below it. Removed by keeping it to rules visible in the file (a reader can verify each rule by looking down one screen) and by the deletion-list review habit from Q3.
- Editors copy the note's rules but not its spirit and pad comments. Acceptable residual risk; the alternative (a prose linter) costs more than the drift it prevents.

### Not asked by the fork

Who owns removing a row when a key stops being read? The verifier's drift check already fails in that direction (file must list exactly the names the framework reads), so removal is forced by the same step that forces additions. No new owner is needed, but the format note could say so in half a line.

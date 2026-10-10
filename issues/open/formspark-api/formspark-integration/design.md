# Design: formspark-integration

## Binding decisions, verbatim
Source chart: issues/chart/formspark-api (CHART.md, proofs.md). Each fork's Taken section and amendments follow verbatim. In account-binding, the "Reshaped by provenance" section and the 2026-10-10 amendment supersede the shared agency record, rollover, workspaces:write and workspace-create proof lines of the original Taken text. In form-settings Q1, "Probe whether team members also receive emails" is superseded by the 2026-10-10 amendment (question dropped).

Exclusions for this leaf: coverage blueprint proofs, page wiring, forms.yaml, validator and blueprint text belong to formspark-build-wiring. This leaf owns only the integration and the receipt writer.

### Fork: spam-protection (issues/chart/formspark-api/forks/spam-protection.md)

#### Taken
Operator 2026-10-08: "1a |"
The agent runs every API step; for a protected form it pauses once with the exact dashboard paste (secret X into form Y), then PATCHes spamProtection and reads it back before the form counts as protected. One Botpoison key pair per client, reused across that client's forms. Binding: read-back is mandatory; a skipped paste never ships as protected; existing protected forms untouched; the per-form paste is a pending human prerequisite with the operator as owner. Foreclosed: honeypot-only (1b), dashboard browser automation (1c).

### Fork: coverage (issues/chart/formspark-api/forks/coverage.md)

#### Taken
Operator 2026-10-08: "1a"
Scope is new builds through framework blueprints: advertising landing page (unbound and offer-bound on static and EmDash hubs), local-business, national-brand and ecommerce websites, global template. Each proven by its real dispatch path with a test form, including a no-form control and a two-offer rerun with no duplicate creation. A read-only check lists every Formspark workspace the token sees and flags free-plan ones. Existing client sites untouched; their migration is a later chart. Foreclosed: client adoption check (1b), client rewire and redeploy (1c).

### Fork: account-binding (issues/chart/formspark-api/forks/account-binding.md)

#### Taken
Operator 2026-10-08: "1a - we already have this. Why is that a concern via the API? We have it all in one workspace now. And then we max out the forms 100 and then we create a new workspace. Is that a problem?" After clarification (1a per-client vs 1d shared with rollover): "1d"
Binding shape, with B final-check corrections (A,B):
- One shared paid agency workspace, used until it holds 100 forms. One authoritative agency record names `current` and optional `pending` workspace IDs; never chosen by name or list order.
- Before form creation: paginated form count and plan/submissionsQuota of `current`. Rollover only on confirmed form-cap (100, or quota_exceeded confirmed by recount as the form cap). Exhausted submission quota halts with the dashboard bundle-purchase step for that workspace; no rollover for it.
- Rollover is serialized: a recorded `pending` ID is always resumed before any POST /workspaces; an uncertain POST is reconciled before retry. New workspace recorded as `pending`, operator prints-and-halts upgrade step; `current` switches only after the exact pending ID reads back paid with usable quota.
- Each created form's workspaceId is read back and must equal `current`; stored with the form.
- No auto-switch on 404, scope or token errors; halt with code, workspace ID and repair step.
- Token: integrations profile env FORMSPARK_TOKEN, scopes workspaces:read, workspaces:write, forms:read, forms:write; expiry Never; operator owns rotation; never in generated sites. Holder location: open (provenance/mechanism fork).
- Workspace-create proof: admin owner (operator) named before creation, fixture ID recorded, operator deletes in dashboard, authenticated paginated listing confirms absence; handoff held until then.
Foreclosed: per-client workspace (1a), operator-made workspaces only (1c).

#### Reshaped by provenance
2026-10-08: provenance 1a replaces the agency record and agent rollover. The operator sets FORMSPARK_WORKSPACE_ID per client. On the 100-form cap or exhausted submissions the agent halts and prints the step: create and upgrade a workspace in the dashboard, paste its ID. Doctor still verifies the workspace reads back paid with usable quota before any write, and each created form's workspaceId is read back. The workspace-create proof and workspaces:write need drop out unless a later fork needs them.

#### Amendment 2026-10-10 (systems review)
Operator: "3a". The cap halt applies only when the build needs new forms. Room is checked against the count of missing keys before any POST, so a full workspace with zero missing keys keeps building and 99 forms + 2 missing halts before creating either. The provider's cap response is still handled.

### Fork: provenance (issues/chart/formspark-api/forks/provenance.md)

#### Taken
2026-10-08, operator: "1a | 2a" after round 4 and a clarification round.
- Operator correction (verbatim): "update the .env.example With all the variables that you need, we will be filling them out manually on a per-client basis. We're not going to be saving any tokens inside of the framework itself."
- Q1 (1a, reshaped): nothing saved in the framework. Each client repo's `.env` holds FORMSPARK_TOKEN, FORMSPARK_WORKSPACE_ID and BOTPOISON_PUBLIC_KEY, filled manually by the operator. The integration reads them as ambient profile values like Lens. No shared agency record, no lock, no agent workspace creation. Framework `.env.example` lists the three names (done 2026-10-08).
- Q2 (2a): one `/.spec/shared/business/integrations/formspark.yaml` per client repo, written only by the Formspark integration, replaces both form-access-key.txt paths. Entries: logical form key, owner, form_id, workspace_id, protection pending|ready, botpoison public key. Provisioning runs once in build prep before page batches and the intake check. Pages wire only their own exact entry when ready, keeping per-offer isolation (page-assembly.md:92-104). forms/formspark stays wiring; finalize stays the only forms.yaml writer. Reruns read each form in its recorded workspace.
- Reason: operator keeps tokens out of the framework; per-client env removes the shared record and its race.
- Limits: a repo cloned without `.spec` cannot recover its form IDs; deferred.

### Fork: form-identity (issues/chart/formspark-api/forks/form-identity.md)

#### Taken
2026-10-08, operator: "1a | 2a |".
- Q1 (1a): one Formspark form per declared purpose within a scope (site, or one offer). Placements, pages and variants of one purpose reuse its ID. An offer may declare several purposes; offers never share an entry. Only purposes the build actually renders get forms. Explicit persisted keys (e.g. `site/contact`, `offer/<slug>/lead`) chosen once in prep and saved in formspark.yaml; name or route edits never create a new form. Leaf must align forms-config/validator matching to route + action and check the selected entry (forms-config.md:68-71, form-integration.md:70-76).
- Q2 (2a): stale forms.yaml line after a route rename is existing finalize behavior; off route.

#### Amendment: form purpose source
2026-10-09, operator (verbatim): "One thing I forgot to add that inside of the info gathering process which would not be coupled in any way to the form building, but there will be the main goals and the metrics that already exist on the website, so check it. After you check it, this is how many forms in general we will need. o I just want to make sure that the main agent will be aware of that and then it will be actually handing it off to the subroutine properly. So the goals will be written in the info gathering phase or inside of the business shared business folders, right? Information, and then this is the how many forms will need to be used."
Recorded with B final-shape check (slots/form-source-final-check-B.md):
- Build prep reads `/.spec/shared/business/goals/conversion.md` (written in info gathering, free text, also the analytics goal source). It reads the whole file, not only CTA headings, and lists the purposes that are real website forms. Outbound booking tools (Calendly, Tebra, EMR), PDFs and phone CTAs are not forms. The analytics keyword table is not reused for this.
- Prep checks that list against the forms the build actually renders. Only confirmed Formspark purposes are created. An unclear purpose halts before any form is created. A rendered form with no listed purpose halts.
- Offers: shared goals give intent only. Each offer picks its purposes from its own campaign brief, copy and field mapping; keys stay `offer/<slug>/<purpose>`.
- The chosen keys are handed by the main agent to provisioning, then to page assembly and forms/formspark.
- A lead notification address in conversion.md feeds the form settings fork only when explicitly stated; never taken from a field list or "from" address.

#### Amendment 2026-10-10: form names
Operator (verbatim): "we need to create a naming convention for these forms ... Make that an elegant change that the agent always picks up. Client - Where - What" (example "Above N Beyond Office Cleaning - Website - Lead Form"), then "6 - yes".
- The provisioning input carries three required parts per form: client (business name from /.spec/shared/business/business/), where (`Website` for site scope, the offer's name from its campaign brief for offer scope), what (purpose label, e.g. Lead Form). The integration builds `<client> - <where> - <what>` and refuses an empty part or a name over 128 chars before any POST. The agent never writes the name string.
- The name is set at creation only. It is not part of drift checks, and a name change never creates a form. Proof fixtures keep akrogon-proof names.

### Fork: completion-evidence (issues/chart/formspark-api/forks/completion-evidence.md)

#### Taken
2026-10-09, operator: "1a". Keep the 2026-09-18 lock. Done = API read-back (form ID, workspaceId, BOTPOISON, settings) + deterministic browser wiring tests + real blueprint dispatch proof (no-form control, two offers, rerun). Delivery reported unverified; protected forms stay WARN. "ready" in formspark.yaml means setup verified. Charting API proofs still run before handoff.

#### Amendment 2026-10-10
Operator (verbatim): "4a, 5a - But you also need to test the submissions to the two emails that I gave you."
- This is the separate authorization the 2026-09-18 lock required. Labeled test submissions ("TAMDOMA VALIDATION TEST — ignore") to akrogon-proof fixtures with recipients ijuras@gmail.com and tamdomadoo@gmail.com are allowed in charting and in leaf proofs. Client forms still get no live submissions.
- Charting proofs P14-P18: delivery to both confirmed recipients, protection enforced, browser Botpoison submission accepted.
- New fact: each new recipient must click a Formspark confirmation link before it receives anything (P14). Done for a client form therefore reports unconfirmed recipients instead of claiming delivery.
- Retained fixtures 4a: four pre-pasted forms akrogon-proof-20261010-4..7 stay until both leaves land; leaves reuse them for ready-path builds and create new forms only for the pending path, deleting them after.

### Fork: form-settings (issues/chart/formspark-api/forks/form-settings.md)

#### Taken
2026-10-09, operator (verbatim): "1a - This is who the emails go to, am I correct? If yes, I'm leaning towards A. But we will need to include the botpoison private key, by default | 2 - here are the custom words that must be inserted every time: <list> . Put this into a library or something and use it when the formspark subroutine fires. |"
- Q1 (1a): notificationEmails = the people who get each lead email. Source is explicit lead routing in goals/conversion.md, bound per purpose; missing/PENDING/unclear halts before any create naming the purpose. Never omit on POST; full list read back and compared; rerun drift halts. Probe whether workspace team members also receive emails.
- Q2 (operator list): every new form gets customSpamWords from `.claude/skills/_shared/libraries/formspark/spam-words.txt` (operator list saved 2026-10-09, then filtered on operator request "remove all of the potential words that are not spam ... be very strict": 18 terms a real lead could write removed, 141 terms, 2266 of 2560 chars). Plus automaticSpamFilter true, customHoneypot null, emailThreading true, all read back. Provider matching on substrings means a real lead containing a listed term is dropped; operator accepted the list as mandatory.
- Q3 (operator "3a"): every new form gets Botpoison by default. Agent creates the form, pauses for the operator's per-form dashboard paste of the Botpoison secret, then PATCHes BOTPOISON and reads back. The secret never goes in .env or any file.

#### Amendment 2026-10-10 (systems review, slots/system-review-merged.md)
Operator: "1a | 2 - let's test multiple emails. The clients usually want to add multiple receiver emails (not team member emails). emails to test: ijuras@gmail.com, tamdomadoo@gmail.com | 3a"
- D1 1a: rerun verification compares an existing form to the settings recorded at its creation, not the latest spam-word library or conversion.md. Re-applying a new policy to old forms is a separate operation the operator asks for. Real provider drift from the recorded settings still halts.
- D2: recipients are a list of client receiver emails per purpose (often several). Proven at configuration level by P11 (create with two, PATCH replaces the whole list, read-back exact). Delivery to recipients stays unverified under the 2026-09-18 lock. The team-member question is dropped.
- D3 3a: recorded in account-binding.md.

### Systems review 2026-10-10 (issues/chart/formspark-api/slots/system-review-merged.md, adopted with operator answers "1a | 2 ... | 3a")
- C1 One resumable `provision` command for the build. Runs checks internally, creates missing, verifies existing, enables Botpoison where the secret is stored, leaves pending otherwise. Rerun after paste = same command. `doctor` stays for diagnosis only.
- C2 One stop with the full list: all problems before any POST, then all pending pastes together after creation.
- C3 Room check counts only missing keys; the provider cap response is still handled.
- C4 Compact command output; the integration loads spam-words itself; full error context goes to an artifact, not the prompt.
- C6 The receipt is the only form-ID source; no compatibility layer for form-access-key.txt.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf:
- Never mock auth: the done-criteria proofs use the real token from the holder `.env`. Unit tests may inject a fetch stub for parsing, comparison and halt logic, labelled as unit tests, and never count as the real-call proof.
- No hardcoded secrets: the token is read from the profile env only, never printed, never written to the receipt or artifacts. The Botpoison secret never touches this code.
- Cheapest sufficient test: pure input validation, name building, settings comparison and room arithmetic get unit tests under `integrations/tests/`. Create, read-back, rerun, ready and pending behavior get one real run each against the grant's workspace, with created forms deleted.
- Real outside calls are proof only for the property under test; each real run records command, identity reference, form IDs and cleanup in the implementation report.

## Leaf architecture
Owned surfaces:
- `integrations/formspark/config.yaml`, `index.ts`, `README.md`, `commands/doctor.ts`, `commands/provision.ts` and shared modules under `integrations/formspark/`. Follow the module shape of `integrations/portal/index.ts` and `integrations/lens/index.ts` (IntegrationModule, `writeCommands: ['provision']`).
- Tests under `integrations/tests/formspark*.test.ts`.
- The README section and status line required by `integrations/verify.ts`.

Config: `integration: formspark`, a `prod` profile whose credential env is FORMSPARK_TOKEN, settings naming FORMSPARK_WORKSPACE_ID and BOTPOISON_PUBLIC_KEY env names. No `auth` block: Formspark takes `Authorization: Bearer <token>` directly at `https://api.formspark.io/public/v1`, so the runner skips the session exchange and leaves `ctx.baseUrl` unset (integrations/_runner.ts:134-144). `settings.base_url: https://api.formspark.io/public/v1` supplies the base, and commands read `ctx.settings.base_url` and `ctx.apiKey`. No runner change. (A,B) Values come from the consumer repo `.env`, filled per client by the operator (framework `.env.example` already lists the three names).

Provision input (`--input <path>`, JSON):
```json
{ "client": "Above N Beyond Office Cleaning",
  "forms": [ { "key": "site/contact", "owner": "site", "where": "Website", "what": "Contact Form",
               "recipients": ["owner@client.com", "office@client.com"] } ] }
```
- `key`: `site/<purpose>` or `offer/<slug>/<purpose>`, lowercase hyphenated segments. `owner`: `site` or `offer/<slug>`, equal to the key's scope.
- Name = `<client> - <where> - <what>`, each part trimmed and non-empty, total at most 128 characters. Built only here.

Receipt `/.spec/shared/business/integrations/formspark.yaml` (relative to the runner's repo root), written only by this integration, one entry per key, saved after each create so an interrupted run never loses an ID:
```yaml
schema: formspark-receipt-v1
entries:
  - key: site/contact
    owner: site
    name: Above N Beyond Office Cleaning - Website - Contact Form
    form_id: AbCdEfGh
    workspace_id: <FORMSPARK_WORKSPACE_ID at creation>
    protection: pending        # creating | unverified | pending | ready (A,B)
    intent_at: <ISO time the create intent was saved>
    botpoison_public_key: pk_...
    recipients_confirmation: unknown   # the API exposes no confirmation state (A,B)
    applied:                   # settings sent at creation, the rerun comparison target (form-settings D1 1a)
      notification_emails: [owner@client.com, office@client.com]
      custom_spam_words_sha256: <hex of the exact string sent>
      automatic_spam_filter: true
      custom_honeypot: null
      email_threading: true
```
States: `creating` is saved before the POST (no form_id yet); `unverified` is saved with the returned form_id before any further call; `pending` after the read-back matches; `ready` after Botpoison reads back on. Only `ready` may be wired. Every save rewrites the whole file atomically (temp file plus rename) and preserves other entries. (A,B)

Run order:
1. Parse and validate the input; collect problems.
2. GET /me (scopes include workspaces:read, forms:read, forms:write). GET /workspaces: FORMSPARK_WORKSPACE_ID present, plan not FREE, submissionsQuota above zero.
3. Split keys into recorded and missing. A `creating` entry is a recovery problem: halt naming the key and intent time, never adopt a form by name match, never POST again (A,B). An `unverified` entry is read back and compared, then becomes `pending`. Other recorded entries: GET the form in its recorded workspace and compare to `applied`; a difference is a drift problem naming field, recorded and actual values. Input recipients differing from `applied.notification_emails` are information only (form-settings D1 1a): no halt, no PATCH, and the result states that no re-apply happened (A,B). Re-apply is a separate operation, off route.
4. When missing keys exist, count the workspace's forms (paginate) and require count + missing at most 100.
5. If any problem exists, print them all and exit with the action-needed status before any POST.
6. Per missing key: save `creating`, POST, save `unverified` with the returned ID, GET, compare every field, save `pending`. A POST with an unknown outcome leaves `creating` and the run halts. (A,B)
7. For every `pending` entry: PATCH spamProtection BOTPOISON, then GET. Spam-protection and form-settings Taken require PATCH then read-back; proof P16 shows the paste already enables it, so the PATCH is a no-op after a paste and a 400 validation_error before it (A,B). BOTPOISON read back means `ready`. A 400 means the paste is missing: list form name, form ID and "paste the client's Botpoison secret in this form's spam protection settings".
8. Result contract, printed by the existing runner (integrations/_runner.ts:203-214) (A,B):
   ```json
   { "ok": true, "status": "ready",
     "entries": [ { "key": "site/contact", "name": "...", "form_id": "...", "protection": "ready" } ],
     "actions": [], "problems": [], "info": [],
     "recipients_confirmation_unknown": [ { "key": "site/contact", "recipients": ["..."] } ],
     "artifact": ".temp/integrations/formspark/<run>.json" }
   ```
   `status: ready` with `ok: true` (exit 0) when every key is ready. `status: action-needed` with `ok: false` (exit 1) when pastes, problems or recovery remain. A thrown provider or config failure prints the runner's error on stderr with no stdout JSON (exit 1). Consumers parse stdout `status`, never the exit code alone.

Recipient confirmation: Formspark emails each newly added recipient a confirmation link and delivers nothing to it until clicked (proof P14). The API exposes no confirmation state, so the receipt records `recipients_confirmation: unknown` and every result lists the recorded recipients of each entry still pending or made ready in this run, carried across resumes, as "confirmation unknown: each address must click Formspark's confirmation email" (A,B). It never claims delivery.

Exclusions: no workspace creation, no submissions API, no deletion command, no recipient re-apply, no Botpoison secret handling, no dashboard automation.
Dependencies: none on other leaves. formspark-build-wiring consumes the command, input shape, exit statuses and receipt schema defined here.

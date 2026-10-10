# Form settings, Slot B

Date: 2026-10-09. Blind notes. Framework paths are relative to `/home/ivan/Work/infra/tamdoma/framework`. No .env files read or authenticated calls made.

## Q1. Who receives lead emails, where does the address come from, and what happens when missing?

### 1. Pick, reason and cost

**Pick: require an explicit, nonempty client-approved recipient list before creating each new form.** Build prep reads the whole `/.spec/shared/business/goals/conversion.md`, interprets its explicit lead-routing statements and binds the result to each selected logical purpose. A clearly stated sitewide lead destination may serve several purposes. Purpose-specific routing applies only to its named purpose. Offers need an explicit applicable recipient, not a recipient guessed from another offer.

Hand the resolved complete `notificationEmails` array and source evidence to the integration alongside the logical key. Parse the resolved API input once at the boundary. Include the list in POST rather than rely on omission, then read back and compare the full recipient set before setup is ready. Keep resolved routing with the existing per-form receipt if needed for replay/audit, not in a second settings store or public markup.

Missing, PENDING, contradictory or unclear routing halts before creation, naming the purpose and asking the operator to state its destination in the existing goals document. Info gathering remains independent of provisioning. No new env variable or fixed Markdown format is necessary. Cost: builds with incomplete lead routing wait for the operator instead of producing an unrouted form.

Reruns use the existing form ID/workspace. Compare declared routing with read-back. An unexplained change does not authorize replacing recipients. Halt for an explicit correction decision, then apply the complete approved list to the exact form and read it back. Existing clients remain outside this chart. Completion verifies settings, not inbox receipt, under the taken delivery-unverified limit.

### 2. Rejected options

- **O1 Omit notificationEmails and accept provider defaults:** the API-create omission default is undocumented in inspected sources. Shared agency membership cannot establish the correct client destination.
- **O2 Use the first email anywhere in client information:** a sender address, patient field, newsletter service or mailto CTA is not lead-notification approval.
- **O3 Use an agency catch-all or empty array when missing:** neither was selected. An empty list may be technically accepted but does not meet the proposed client-lead requirement.
- **O4 Append all workspace members or read-back addresses:** this can preserve unwanted recipients. A new form gets the exact approved set. An intentional add operation on an existing form must first read its complete set and explicitly decide the resulting list.

### 3. Evidence, tier, source and date

**Operator, read 2026-10-09:** form-identity amendment names explicit lead recipients in goals only, forbids extracting a form field or “from” address, and requires exact scoped purposes. Provenance keeps per-client input and one receipt. Completion-evidence keeps delivery unverified.

**Better-than-training, client documents inspected 2026-10-09:** all paths below are under `/home/ivan/Work/personal/MDConsultingNY/`, ending in `.spec/shared/business/goals/conversion.md`.

- **F1 Modern Medical Aesthetics:** `:16,20-24` explicitly names contact routing and Lead notification address. The “from” address is separately labeled.
- **F2 Skinsation Aesthetics:** `:25,27-29` names the same recipient under metrics and Lead Handling, demonstrating free-text placement rather than a fixed heading.
- **F3 Lilly & Oak Wellness Spa:** `:7-10` binds a contact/lead form to a named notification destination, while event inquiry uses email/phone.
- **F4 Albert Yang Facial Plastic Surgery:** `:10` explicitly marks Lead notification email PENDING. CosMedic LaserMD `:61-64` leaves staff-email versus CRM capture unresolved. These are missing decisions, not defaults to infer.

**Better-than-training, official docs checked 2026-10-09:** [API reference](https://documentation.formspark.io/api/reference.html) supports explicit recipients, max 100, each max 128 characters, and replaces the whole list on update. [OpenAPI](https://api.formspark.io/public/v1/openapi.json), fetched anonymously in memory, makes notificationEmails optional on POST, validates email format and maxItems, but declares no omission default. [Email notification settings](https://documentation.formspark.io/dashboard/email-notification-settings.html) distinguishes team-member and guest recipients without specifying API-create default selection. [Notification email](https://documentation.formspark.io/customization/notification-email.html) discusses sender display/subject and distinguishes notifications from autoresponders. “Notifications go to you” is not an exact API-create recipient rule. Searches for default recipient behavior in official documentation found no stronger contract. No actual default was measured.

### 4. Pitfalls and what removes each

- **R1 Cross-client leads reach agency/another client:** explicit purpose-bound list in creation and full read-back comparison. A disposable authorized API proof must also establish whether that list covers team notifications or only guests. If unseen team defaults can still receive messages, resolve that mechanism before handoff. Do not claim recipient exclusivity from an unproven API field.
- **R2 Repeated builds overwrite changed routing:** retain exact ID and source binding, detect disagreement and require a specific correction rather than recreate or silently replace the list.
- **R3 Presence or syntax mistaken for delivery:** record approved routing and provider read-back separately from inbox receipt. Keep protected WARN. The selected proof creates no test leads.
- **R4 Routing input missing halfway through provisioning:** preflight all selected purposes before any create, reporting the exact missing source and operator action.

### 5. Questions this fork does not ask

- Does notificationEmails represent every effective recipient, including enabled workspace members? The docs describe both but do not establish their API relationship. A scoped create/read/PATCH/read/delete proof must resolve this before an exclusivity claim.
- Is one stated client destination sitewide, or does a purpose/offer need a distinct recipient? Ask only when the source leaves applicability unclear.

## Q2. Which settings does each new form get beyond Botpoison?

### 1. Pick, reason and cost

**Pick: automaticSpamFilter true, customSpamWords null, customHoneypot null, emailThreading true.** Send these explicit settings for new forms and read them back. Retain the taken dashboard-secret/PATCH/read-back sequence for BOTPOISON. Protection pending remains pending until the exact form confirms its required settings. Do not send spamProtection null on a replay merely because another step is pending.

Automatic filtering complements Botpoison. Leave speculative word lists and a new frontend honeypot out of this automation. Threading true matches the documented notification default and groups messages per form. It is an email presentation setting, not spam protection. Cost: automatic filtering may reject legitimate messages, and grouping may be unsuitable for a particular team's workflow. Different choices require an explicit operator decision, not agent inference from marketing copy.

For replay, verify the configured fields on the recorded form. Unexpected drift halts for correction; do not silently disable filters, clear another person's rules or change notification presentation. This policy applies to forms created by this new-build flow. No rewrite of existing client forms or new wiring mode is included.

### 2. Rejected options

- **O5 automaticSpamFilter false:** knowingly allows the automatic filter's held messages to be stored and charged. Nothing in the current intake requests that policy change.
- **O6 Guess a spam-word list from client copy or industry:** words are checked across submitted values and can discard valid leads. No approved list exists in the inspected inputs.
- **O7 Configure customHoneypot without matching frontend wiring:** server and markup must agree. Current shared wiring has no honeypot input/contract. Adding a field and its behavior is extra work with no selected requirement.
- **O8 Turn threading off as a universal improvement:** this changes recipient workflow without evidence of a need. Keep the existing default explicitly.

### 3. Evidence, tier, source and date

**Operator, read 2026-10-09:** spam-protection Taken chooses Botpoison and forecloses honeypot-only. Completion-evidence Taken permits setup read-back with delivery unverified. It does not authorize sending spam samples or live challenges.

**Better-than-training, official sources checked 2026-10-09:** [OpenAPI](https://api.formspark.io/public/v1/openapi.json) POST schema includes automaticSpamFilter as boolean, description defaults true and explains the quota cost of false; customSpamWords/customHoneypot allow null with length limits 2560/128; emailThreading is boolean. The [API reference](https://documentation.formspark.io/api/reference.html) still says automatic filtering is not configurable, contradicting that schema. This discrepancy requires a real authorized settings proof before handoff, not a silent fallback that ignores a rejected field.

[Spam protection](https://documentation.formspark.io/setup/spam-protection.html) says filtering is on for new forms, complements the challenge provider, and custom words scan all submission values. Its honeypot section requires a matching form input and warns about weak protection. [Email notification settings](https://documentation.formspark.io/dashboard/email-notification-settings.html) states threading is on by default and can be turned off.

**Better-than-training, repository inspected 2026-10-09:** `.claude/skills/_shared/libraries/formspark/INDEX.md:14-24,79-116` defines controls and Botpoison, but no custom honeypot/spam-word wiring rule. `.claude/skills/_shared/subroutines/forms/formspark.md:26-34,59-75` exposes public-key/redirect inputs and emits existing control fields, with no custom honeypot input. Current delivery tests cannot prove real false-positive rates.

### 4. Pitfalls and what removes each

- **R5 API rejects a setting supported by OpenAPI:** charting proves the chosen POST/PATCH fields against a disposable form with read-back and cleanup. Record the provider error and hold that mechanism if incompatible. Never omit the field and report the chosen policy verified.
- **R6 Frontend and backend filtering disagree:** no custom honeypot is selected, so no unmatched trap field is introduced. Null custom word/trap settings are explicit new-form state, not permission to clear existing-client configuration.
- **R7 Successful read-back overclaims protection effectiveness:** distinguish configured Botpoison/filter from real pairing and spam acceptance. Preserve the completion-evidence limit.
- **R8 Rerun resets someone else's settings:** compare before mutation, halt on drift and correct only the approved owned fields on the exact receipt ID. Existing forms outside this flow are untouched.

### 5. Questions this fork does not ask

- Does the operator need separate emails instead of threading for any purpose, or an approved custom word policy? Neither is established by the inspected source, so no additional knobs are proposed by default.
- What observed API behavior resolves the automaticSpamFilter documentation conflict? The required proof is pending. Anonymous schema inspection is not that proof.

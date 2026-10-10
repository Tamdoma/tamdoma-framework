# Provenance and mechanism

## Question
Q1. Builds run inside each client repo (consumer install with its own integrations/ copy, .env and .spec). Where do the Formspark token and the shared agency `current`/`pending` workspace record live so every client build sees the same values and a rollover happens once?
Q2. Where is each created form's ID (and its workspaceId, protection state, Botpoison public key) recorded, which step creates the form, and what replaces the operator-typed form-access-key.txt intake (shared and offers/<slug>/) that forms.yaml source_ref, blueprint prechecks and offer-reservation currently require?

### Carries
- spam-protection Taken (1a), coverage Taken (1a), account-binding Taken (1d with B corrections) in forms/*.md.
- Operator: "the subroutine or whatever other mechanism you use, as long as it's not something new".
- Existing mechanisms: integrations runner profiles/settings (integrations/docs/integration-contract.md), profiles.ts env_file resolved against the running repo root and ambient env overriding; Lens profile uses ambient env only.
- Consumers: forms/formspark.md inputs form_id/source_ref/botpoison_public_key; forms-config.md source_ref must resolve to an intake file, strict fields; page-assembly.md:92-108 offer form_id from offers/<slug>/form-access-key.txt; offer-reservation.md formsKeyEnvFor; advertising-landing-page.md:402,425,865,1049 prechecks; website blueprints have no form-ID source.

## Findings
- Merged view: slots/provenance-merged.md (A: slots/provenance-A.md, B: slots/provenance-B.md).
- B rebuttal withdrew the keep-old-paths position for M9 and added: one file must still pick the exact entry per offer and check owner, form ID, workspace and readiness, keeping the per-offer isolation in page-assembly.md:92-104 (slots/provenance-rebuttal-B.md).

## Taken
2026-10-08, operator: "1a | 2a" after round 4 and a clarification round.
- Operator correction (verbatim): "update the .env.example With all the variables that you need, we will be filling them out manually on a per-client basis. We're not going to be saving any tokens inside of the framework itself."
- Q1 (1a, reshaped): nothing saved in the framework. Each client repo's `.env` holds FORMSPARK_TOKEN, FORMSPARK_WORKSPACE_ID and BOTPOISON_PUBLIC_KEY, filled manually by the operator. The integration reads them as ambient profile values like Lens. No shared agency record, no lock, no agent workspace creation. Framework `.env.example` lists the three names (done 2026-10-08).
- Q2 (2a): one `/.spec/shared/business/integrations/formspark.yaml` per client repo, written only by the Formspark integration, replaces both form-access-key.txt paths. Entries: logical form key, owner, form_id, workspace_id, protection pending|ready, botpoison public key. Provisioning runs once in build prep before page batches and the intake check. Pages wire only their own exact entry when ready, keeping per-offer isolation (page-assembly.md:92-104). forms/formspark stays wiring; finalize stays the only forms.yaml writer. Reruns read each form in its recorded workspace.
- Reason: operator keeps tokens out of the framework; per-client env removes the shared record and its race.
- Limits: a repo cloned without `.spec` cannot recover its form IDs; deferred.

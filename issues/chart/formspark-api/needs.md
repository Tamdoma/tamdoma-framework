# Needs sheet
Date: 2026-10-09. Status: complete 2026-10-10 (presence checked, proofs in proofs.md).

Proposed leaves (destination: framework):
- L1 formspark-integration: `integrations/formspark` (doctor, provision, read-back, formspark.yaml writer, spam-words library use).
- L2 formspark-build-wiring: prep reads goals/conversion.md, calls L1, replaces form-access-key.txt in 6 callers, forms/formspark reads formspark.yaml, schema/validator, 5 blueprints, real blueprint proofs. Blocked by L1.

| ID | Need | Purpose | Leaves | Exact permission / resource | Source, checked | Destination | Done looks like |
|---|---|---|---|---|---|---|---|
| N1 | Formspark API token | all API calls | L1, L2 | scopes workspaces:read, forms:read, forms:write; expiry Never | documentation.formspark.io/api/api-tokens.html, 2026-10-08 | FORMSPARK_TOKEN in the holder repo .env | doctor: GET /me lists exactly those scopes |
| N2 | Paid agency workspace ID | where proof and build forms go | L1, L2 | existing upgraded workspace, under 100 forms | documentation.formspark.io/api/reference.html, 2026-10-08 | FORMSPARK_WORKSPACE_ID in the holder repo .env | doctor reads it back paid with quota |
| N3 | Botpoison test key pair | protected-form proof | L1, L2 | one Botpoison configuration (public + secret) | documentation.formspark.io/setup/spam-protection.html, 2026-10-09 | public key: BOTPOISON_PUBLIC_KEY in holder .env; secret: kept by operator for the dashboard paste only | public key present; paste done on the proof form |
| N4 | Proof lead recipient | notificationEmails on proof forms | L1 | ijuras@gmail.com (operator, 2026-10-09); tamdomadoo@gmail.com added for the multi-recipient proof (operator, 2026-10-10) | API reference, 2026-10-09 | grant record | recorded |
| N5 | Live-change grant | create/PATCH/delete disposable forms | L1, L2 | max 3 forms named `akrogon-proof-<date>-<n>` in N2 workspace; POST/GET/PATCH/DELETE /forms; no submissions, no workspace changes | chart-issues Take rule | readiness.yaml grants | approved "2a" 2026-10-09 |
| N6 | Holder repo | where N1-N3 live for proofs and leaf tests | L1, L2 | new empty framework consumer repo created by the operator (operator 2026-10-09: "don't push anything ... maybe I can create a new completely empty framework consumer repo?"); not clinique-la-roya | akrogon config, 2026-10-09 | /home/ivan/Work/personal/MDConsultingNY/formspark-proof (no origin, push disabled) | done 2026-10-10 |

Human step during proof: paste the N3 secret into the proof form's Formspark dashboard settings when the door pauses.

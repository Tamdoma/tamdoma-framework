# Provenance merged view

Date: 2026-10-08. Sources: provenance-A.md, provenance-B.md.

## Q1 token and agency record
- M1 Token FORMSPARK_TOKEN, ambient env in every build process, read by a new Formspark integrations profile with `credentials.api_key_env` and no env_file, like Lens. (A,B)
- M2 Token value lives in the operator's framework `.env`; operator loads it into build processes and rotates it. Agents never print or copy it. (B)
- M3 One agency record file `framework/.spec/shared/business/integrations/formspark-agency.yaml`, located by a non-secret setting env (B: FORMSPARK_AGENCY_STATE_PATH). Missing record halts with an operator bootstrap step. No consumer copies. (A,B)
- M4 A lock on that path serializes cap check, form create, read-back and rollover across repos. Atomic rename for saves. Lock released while waiting for a human upgrade; pending is resumed after. (A,B)
- M5 One machine, shared filesystem. A second machine is out of scope and halts. (B)
- M6 Intent marker written before POST so an uncertain create is reconciled, not repeated. (B)
- Rejected: per-repo token and record copies; state in integrations config or .temp; ~/.config store; running everything from the framework checkout; Portal vault auto-reveal; env_file path edits in shipped config. (B, A agrees)

## Q2 per-form record
- M7 The integration is the only creator and receipt writer. Provisioning runs once in build prep before page batches and before the intake check. No-form builds make no calls. forms/formspark stays wiring only; its dashboard question is replaced by receipt state. finalize stays the only forms.yaml writer. (A,B)
- M8 Receipt entries: logical form key, owner, form_id, workspace_id, protection pending|ready, botpoison public key. Only ready entries wire. No secrets. (A,B)
- M9 Disagreement on location:
  - A: one new file per client repo `/.spec/shared/business/integrations/formspark.yaml` (google-analytics.yaml precedent), replacing both form-access-key.txt paths. Callers change anyway.
  - B: keep the existing `form-access-key.txt` paths, change their content to a parsed receipt, fewer caller path changes.
- M10 Rerun reads each form in its recorded workspace, never the current one. (B, A agrees)
- Open, passed to later forks: logical form identity (form-identity fork); first Botpoison key pair source per client (spam-protection carries); clone without .spec receipt recovery.

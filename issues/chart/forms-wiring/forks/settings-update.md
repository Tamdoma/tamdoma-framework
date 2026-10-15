# Settings update

## Question
Q1: Does an already-provisioned Formspark form get settings changes through a new explicit `update` command limited to provider-writable fields, leaving provision as create and verify?

### Carries
- Lock: [formspark-api form-settings](../../formspark-api/forks/form-settings.md) line 26, "Re-applying a new policy to old forms is a separate operation the operator asks for."

## Findings
- `provision-run.ts:208-216` reports recipient-diff and re-applies nothing. The commands are doctor and provision only (A,B,C).
- All slots pick an explicit update command (A,B,C). Limit it to fields the provider lets you write (B).
- Proof before handoff: one real settings update on a throwaway Formspark form.

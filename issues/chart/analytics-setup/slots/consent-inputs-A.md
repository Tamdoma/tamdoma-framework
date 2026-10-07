# consent-inputs: A view (written before reading B)

HEAD 09f8b8047, 2026-10-06.

## Facts
- Forked skill cannot ask (SKILL.md:15-20). Step 0c and clarity Step 2 assume it can. Blueprint text still says interactive prompts (:932).
- Supplying analytics_requirements replaces derivation wholesale (analyze-requirements.md:75-83).
- Jurisdiction also drives the privacy page (legal-page.md:137). One business fact, two consumers.

## D1 · Where answers come from
- 1a (recommended): info-gathering records consent jurisdiction and the Clarity choice as business facts in /.spec/shared/business (one file). analytics-config and legal pages read it. Missing fact: the skill returns a needs-input result to the orchestrator, which asks the operator and redispatches. No in-skill asking.
- 1b: blueprint gains a checkpoint right before analytics-config that asks and passes inputs. Analytics-only, legal pages still separate.
- 1c: make the skill main-context so it can ask. Breaks unattended runs and the fork model.

## D2 · Merge
- Derivation from conversion.md always runs. Supplied fields override derived fields by key. Goals never hand-written. A supplied goal list adds or replaces by goal id.

## D3 · Clarity default
- No silent default. Clarity records session video, which needs consent in many jurisdictions. Operator choice recorded with the jurisdiction.

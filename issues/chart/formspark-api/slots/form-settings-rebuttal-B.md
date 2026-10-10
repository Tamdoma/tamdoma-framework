# Form settings rebuttal, Slot B

Date: 2026-10-09. Disagreements only.

## M3. Keep explicit lead routing in conversion.md

I hold my recommendation. Free text and missing recipients justify interpretation and a missing-input halt, not a second routing source. The taken form-purpose amendment already says an explicitly stated lead destination in conversion.md feeds this fork. Modern Medical Aesthetics's `.spec/shared/business/goals/conversion.md:16,20-24` and Lilly & Oak Wellness Spa's same relative file at `:7-10`, under `/home/ivan/Work/personal/MDConsultingNY/`, explicitly bind lead routing. Albert Yang Facial Plastic Surgery's file at `:10` marks it PENDING. All inspected 2026-10-09. Filling that missing statement supplies both business intent and the provisioning input.

A single client env list also cannot express distinct purpose/offer destinations without another mapping decision. If A's env option is offered, state its cost: it deliberately makes one list apply to every selected form, or needs an explicit routing map, and must define which source wins when goals name another recipient. Do not silently copy between the two. The operator's earlier instruction to list needed env variables permits an env option, but does not settle this new routing choice. My preferred option remains goals as the source, with the resolved complete list handed to the integration per logical key.

## M7. Do not store an agency spam list in shipped integration config

Keep customSpamWords null for this new-form default. An operator-supplied list is a separate policy choice, not something to introduce merely because the API supports it. The provider checks words across submitted values, so an agency list could discard legitimate client leads ([Spam protection](https://documentation.formspark.io/setup/spam-protection.html), checked 2026-10-09).

If the operator selects such a list, settle its client/purpose applicability and storage before handoff. `integrations/formspark/config.yaml` is a shipped definition, not the existing client-owned input area. Snapshot update ownership outside protected `.spec` makes local runtime config edits unsuitable (`.claude/skills/admin-factory-update/scripts/run-factory-update.ts:290-310,321-338`, inspected 2026-10-08). Keep approved client policy with its existing source/receipt contract rather than invent an agency policy embedded in shipped config.

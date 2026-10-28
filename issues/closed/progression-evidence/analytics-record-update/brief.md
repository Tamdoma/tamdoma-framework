# Brief: analytics-record-update

## What

`arch-create-analytics-config` declares exactly `/.spec/shared/business/integrations/google-analytics.yaml` in its `produces`. Its targeted route records operator-confirmed analytics decisions and public IDs given in the handoff inputs: it reads the existing record, changes only the named fields, keeps every other value, validates the IDs with the rules `dev-build-astro` uses, and calls no provider API.

## Why

When the operator chooses GA4 after info-gathering, no agent path can update the existing integrations record: direct writes are outside info-gathering, the analytics producer does not declare the file, and the business record lane is create-only (#445). The build reads the IDs from that file and halts `MISSING_ANALYTICS_ID`.

## Done-criteria

1. A handoff for `arch-create-analytics-config` on its targeted route with `outputs.business_paths: [/.spec/shared/business/integrations/google-analytics.yaml]` is admitted outside info-gathering, and that window's write to the existing record is allowed by the business write gate.
2. In that window a write to any other business path or to `from-client` is still refused, and `admin-add-business-records` still refuses an existing record.
3. The targeted route's instructions name the handoff inputs that carry the operator-confirmed fields and decision, state that only those fields change and other values are kept, name the ID validation rules `apply-config.md` uses, and keep the no-live-API rule.

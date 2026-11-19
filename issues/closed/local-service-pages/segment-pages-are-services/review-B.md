# Slot B review

Base `a8cf0aa879f53ae39a8791b62cfa6dd5e9843953`  
Reviewed head `a27f06b8873604781feda95abcf31e747808b73c`  
Verdict **fix**

## Fixes

**F1. A national build with an e-commerce add-on fails IA validation.** The national-brand blueprint selects the `national-brand` IA route and then runs writer prep (`.claude/workspaces/website/blueprints/national-brand-website.md:27-34,55-59`). The IA quick reference and add-on checklist explicitly support that route for a national business that also sells online (`.claude/skills/arch-create-ia/kit/quickref.md:17-26`, `kit/process-ecommerce-addon.md:9-16`). The market record parser accepts `business_model` and `ecommerce_model` together. The new `planScope` turns every area-read plan with the latter key into `ECOMMERCE` (`ia-plan.ts:505-512`). That disables the writer's National mappings at the blocking IA check even though Step 4 runs the writer with the national primary scope and `--has-ecommerce`.

I added `ecommerce_model: DTC` to a scratch copy of the recorded national business, preserving its `business_model: B2B`, the national IA scope, and the recorded plan and area reads. I included `ecommerce-model: DTC` in the scratch IA to satisfy the existing frontmatter check and isolate the new refusal. Base exited 0. Head exited 1 with five `UNMAPPED_IA_PAGE` findings, including `/industries/restaurants | ECOMMERCE`. On the same tree, `map-unit-types.ts <ia> NATIONAL --has-ecommerce` exited 0 and mapped that route to `industry-page`. The probe recorded these expected outcomes in `check review-b-national-addon: 0 implementation/check-review-b-national-addon-1795056938237-4188629.log`.

Done-criteria 1 and 2 require national INDUSTRY to pass and the market key to drive the writer's e-commerce add-on. Preserve the primary scope of the route while enabling the add-on from the market key. Use the primary scope for the corresponding frontmatter validation as well. Cover the supported national add-on at the CLI boundary and preserve the pure e-commerce refusal. The existing four cases omit national with an add-on. D2 is a planning choice, and the locked design leaves the scope source open.

## Verification

- The planned whole-file command ran at the reviewed head after the test, code and doc commits. `check spas: 0 implementation/check-spas-1795056656563-4046034.log` shows 135 passed, including all four new cases and the Buffalo, national and e-commerce recording checks. `check-spas-base-red-final-1795056374515-3902062.log` shows the three expected base failures. The four kept scope and add-on break logs named in the plan show the corresponding cases turning red. No planned test or its runner configuration was disabled, filtered or removed. The report used the planned command directly.
- The `akrogon verify` record `486c114e-b762-49f8-a3e7-469fbaa56b9d` identifies this head and returned 0. `implementation/check-cheap-1795056679580-4055820.log` is the configured check log. `git diff --check` passed.
- The real Buffalo prep log records the eight original INDUSTRY refusals. The current Buffalo tree has those eight routes typed SERVICE. The current writer maps all eight to `service-page` in `check review-b-buffalo-writer: 0 implementation/check-review-b-buffalo-writer-1795056960245-28011.log`.
- The current client-side Buffalo plan is a separate, unrecorded snapshot. I compared the complete initial, retry and base logs (`implementation/check-review-b-buffalo-plan-1795056826668-4120199.log`, `check-review-b-buffalo-plan-retry-1795056846161-4124382.log`, `check-review-b-buffalo-plan-base-1795056938457-4189275.log` in the same directory). All exited 1 normally with identical output: 13 `MERGE_REFUSED`, 52 `SERVICES_MISMATCH`, 52 `READS_MISMATCH`. These are the existing Buffalo merge and geo findings documented under [#703](https://github.com/Tamdoma/tamdoma-framework/issues/703) and [#704](https://github.com/Tamdoma/tamdoma-framework/issues/704), including the chart's linked follow-up on the 12 service merges. The recorded Buffalo fixture passes the planned criterion.
- Read Step 4 and confirmed `--has-ecommerce` uses `<business_data_path>/facts/market.yaml` `ecommerce_model`. Read the local SERVICE registry row and confirmed the customer-segment wording and `page_role: service`. The IA code list names the new refusal, the audit rule accepts each diagnostic line as a finding, and the IA spine index links resolve. The chart assigns the deferred stage 4 re-record to `seo-targets-ia-keyword`.
- Reviewed the leaf timing entries and corresponding check logs. No covered launches or counts to reconcile.

## Test-Change trailers

`39b2ac757d957a351fc00d66bb168f47daab5ed6`

```text
Test-Change: .claude/hooks/tests/ia-spine.test.ts plan.synthesis — new segment-pages-are-services criterion 1 and 2 cases added to stage 4; refusal halves shown red on base a8cf0aa87, pass halves shown red under deliberate scope and addon breaks
```

This existing file matches the installed `src/test-files.ts` path rule. The cited criteria and red logs support all four appended CLI cases. The commit changed no existing expectations. No other `Test-Change` trailers or changed test paths appear in the target range.

## 2026-11-19 check.repair

**F1 repaired** in `123140de8`, with fail-first coverage in `24376f408`. The national IA frontmatter keeps area reads in NATIONAL scope when the market also declares e-commerce. Both frontmatter and TYPE validation use that scope. The market key independently enables the e-commerce mappings, so the same national plan accepts INDUSTRY and PRODUCT rows. The prior scope inference still applies to area plans without the canonical national declaration. Slot A identified the same scope issue as Nit 2 and recorded no additional Fixes.

- Before the product repair, the new CLI test failed with an e-commerce frontmatter mismatch and five unmapped national rows. `check spas-f1-red: 1 implementation/check-spas-f1-red-1795057123759-202645.log`.
- The same focused command passed after the product repair. `check spas-f1-green: 0 implementation/check-spas-f1-green-1795057148205-212885.log`.
- The planned whole-file command passed on `123140de8` with 136 tests and zero failures. It covers local INDUSTRY refusal, national INDUSTRY acceptance, pure e-commerce INDUSTRY refusal, the new national add-on case and all three recorded plans. `check spas: 0 implementation/check-spas-1795057188917-218491.log`.
- `akrogon verify` returned green on `123140de8615e55f91dbc808d474192a5dd24d21`, receipt `e6d397a4-b3ed-494d-8505-e215a0523742`. Configured check log `implementation/check-cheap-1795057232994-243860.log`.

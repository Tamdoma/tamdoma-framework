# Wireframe Notes

## Stems

- home (HOME): 1 route, evidence read
- solution (SOLUTION): 1 route, evidence read

## Evidence

- Units: 1 read carded
- Read notes: /: united-states--payroll-services-for-small-business usable_page1 4
- Read notes: /solutions/payroll-processing: united-states--payroll-services-for-small-business usable_page1 4
- Facts-only pages: none
- Locks not offered: none
- Borrowed bans: none
- Punished bans: none

## Custom Patterns

- home > industries-served: no library id lists the industries a business serves. `case-study-cards` needs customer stories and `feature-grid` lists capabilities.
- solution > industries-served: same concept and id as on home.

## Omission Waivers

- HOME > feature-grid: consensus Running payroll quickly with automation: Claim topic with no record: run speed, automated calculation and pay timing are claims about the business. solutions/payroll-processing.md states only weekly, biweekly and monthly runs with direct deposit, and nothing backs the sub-points 'How soon employees receive pay after a run' and 'Running payroll close to a deadline'.
- HOME > faq: rare How often payroll can be run: Claim topic with no record: run limits per month and off-cycle or correction runs are a policy of the business. solutions/payroll-processing.md names pay schedules, not run limits.
- HOME > trust-signals: consensus Payroll tax filing and compliance: Waived whole for unbacked claim sub-points: 'Regulatory rules such as ACA, HIPAA and ERISA' implies compliance support no business record states, and 'Federal, state and local payroll tax deposits and filings' claims local filings while solutions/payroll-tax-filing.md states federal and state filings only. The backed tax fact, the penalty guarantee, is carried by the client_fact trust-signals section. Rerun this read's topic-card unit to regain the neutral points.
- HOME > feature-grid: rare Year-end W-2 and 1099 forms: Claim topic with no record: producing and delivering W-2, 1099 and I-9 forms is a service claim no business record states.
- HOME > trust-signals: rare Payroll accuracy and reliability: Claim sub-points with no record: 'Accuracy checks before payroll is submitted' and 'On-time pay'. facts/trust.yaml#guarantees covers the business's own tax filing errors only.
- HOME > feature-grid: rare Payroll reporting and dashboard: Claim topic with no record: no business record states real-time totals, reports or a payroll dashboard.
- HOME > feature-grid: rare Running payroll from a phone: Claim topic with no record: no business record states mobile payroll.
- HOME > feature-grid: rare Time and hours tracking: Claim topic with no record: no business record states clock-in, overtime or hours tracking.
- HOME > feature-grid: consensus Employee self-service: Claim topic with no record: no business record states employee access to pay stubs, tax forms or personal details.
- HOME > trust-signals: consensus Customer support from real people: Claim topic with no record: no business record states support channels, response speed or the payroll expertise of support staff.
- HOME > process-steps: consensus Getting started and setup: Waived whole for unbacked claim sub-points: 'Time from sign-up to first payroll' and 'Ways to see the product before signing up' state a setup timeline and a demo or tour that no business record holds. Rerun this read's topic-card unit to regain the neutral setup points.
- HOME > process-steps: rare Switching from another payroll provider: Claim topic with no record: moving payroll history from another provider is a migration service no business record states.
- HOME > feature-grid: consensus Payroll that scales as the business grows: Waived whole for unbacked claim sub-points: 'Temporary and seasonal staff' and 'Adding HR features later'. business/info.md names HR software but states no add-on path and no seasonal staff support.
- HOME > feature-grid: rare Payroll for very small teams and businesses of one: Claim sub-points with no record: 'Paying yourself as the owner' and 'Payroll with one employee' claim owner-only payroll. business/info.md says small employers and states no support for businesses of one.
- HOME > integration-grid: consensus Integrations with business tools: Claim topic with no record: no business record states accounting software connections, accountant access or data sync.
- HOME > pricing-tiers: rare Plan tiers and included features: Claim topic with no record: no business record states plan levels. facts/trust.yaml#pricing_stance states per-employee monthly pricing only.
- HOME > pricing-tiers: rare Plan pricing and fees: Pricing policy claim with no record: the sub-point 'Fees not included in the base price' and a monthly base fee are not stated. facts/trust.yaml#pricing_stance states per-employee monthly pricing only.
- HOME > pricing-tiers: rare Contract and commitment terms: Claim topic with no record: no business record states contract length or cancellation terms.
- HOME > pricing-tiers: rare Promotional offers and rewards: Discount claim with no record: no business record states a free period, introductory discount or reward.
- HOME > feature-grid: rare Payroll delivered through a partner provider: Claim topic with no record: no business record names a partner processor. business/info.md describes the business's own payroll software.
- HOME > feature-grid: rare HR, benefits and add-on tools: Claim sub-points with no record: 'Retirement plans such as 401(k)', 'Health benefits' and 'Expense management'. business/info.md names HR software only.
- HOME > feature-grid: rare Workers' compensation setup: Claim topic with no record: no business record states workers' compensation coverage or setup.
- HOME > faq: rare Small business payroll FAQs: Waived whole for an unbacked claim sub-point: 'Paying contractors' claims contractor payments no business record states. Pay schedules and direct deposit are backed by solutions/payroll-processing.md. Rerun this read's topic-card unit to regain them.
- HOME > case-study-cards: rare Customer stories and reviews: Claim topic with no record: no customer quote, review or case study record exists under the business folder.
- HOME > press-awards: rare Awards and recognition: Claim topic with no record: no business record states an award or rating.
- HOME > resource-listing: rare Payroll and HR learning resources: Claim topic with no record: no business record lists published guides, and route facts hold no resource page to link.
- HOME > faq: rare How much payroll services cost: Does not fit the homepage: neutral cost education belongs on the payroll-processing solution page, whose faq hosts it. The homepage keeps to the business overview.
- HOME > faq: rare How to do payroll for a small business: Does not fit the homepage: the step-by-step how-to belongs on the payroll-processing solution page, whose faq hosts it. The homepage keeps to the business overview.
- SOLUTION > feature-grid: consensus Running payroll quickly with automation: Claim topic with no record: run speed, automated calculation and pay timing are claims about the business. solutions/payroll-processing.md states only weekly, biweekly and monthly runs with direct deposit, and nothing backs the sub-points 'How soon employees receive pay after a run' and 'Running payroll close to a deadline'.
- SOLUTION > faq: rare How often payroll can be run: Claim topic with no record: run limits per month and off-cycle or correction runs are a policy of the business. solutions/payroll-processing.md names pay schedules, not run limits.
- SOLUTION > credentials: consensus Payroll tax filing and compliance: Waived whole for unbacked claim sub-points: 'Regulatory rules such as ACA, HIPAA and ERISA' implies compliance support no business record states, and 'Federal, state and local payroll tax deposits and filings' claims local filings while solutions/payroll-tax-filing.md states federal and state filings only. The backed tax fact, the IRS reporting agent registration, is carried by the client_fact credentials section. Rerun this read's topic-card unit to regain the neutral points.
- SOLUTION > feature-grid: rare Year-end W-2 and 1099 forms: Claim topic with no record: producing and delivering W-2, 1099 and I-9 forms is a service claim no business record states.
- SOLUTION > credentials: rare Payroll accuracy and reliability: Claim sub-points with no record: 'Accuracy checks before payroll is submitted' and 'On-time pay'. facts/trust.yaml#guarantees covers the business's own tax filing errors only.
- SOLUTION > feature-grid: rare Payroll reporting and dashboard: Claim topic with no record: no business record states real-time totals, reports or a payroll dashboard.
- SOLUTION > feature-grid: rare Running payroll from a phone: Claim topic with no record: no business record states mobile payroll.
- SOLUTION > feature-grid: rare Time and hours tracking: Claim topic with no record: no business record states clock-in, overtime or hours tracking.
- SOLUTION > feature-grid: consensus Employee self-service: Claim topic with no record: no business record states employee access to pay stubs, tax forms or personal details.
- SOLUTION > credentials: consensus Customer support from real people: Claim topic with no record: no business record states support channels, response speed or the payroll expertise of support staff.
- SOLUTION > process-steps: consensus Getting started and setup: Waived whole for unbacked claim sub-points: 'Time from sign-up to first payroll' and 'Ways to see the product before signing up' state a setup timeline and a demo or tour that no business record holds. Rerun this read's topic-card unit to regain the neutral setup points.
- SOLUTION > process-steps: rare Switching from another payroll provider: Claim topic with no record: moving payroll history from another provider is a migration service no business record states.
- SOLUTION > feature-grid: consensus Payroll that scales as the business grows: Waived whole for unbacked claim sub-points: 'Temporary and seasonal staff' and 'Adding HR features later'. business/info.md names HR software but states no add-on path and no seasonal staff support.
- SOLUTION > feature-grid: rare Payroll for very small teams and businesses of one: Claim sub-points with no record: 'Paying yourself as the owner' and 'Payroll with one employee' claim owner-only payroll. business/info.md says small employers and states no support for businesses of one.
- SOLUTION > integration-grid: consensus Integrations with business tools: Claim topic with no record: no business record states accounting software connections, accountant access or data sync.
- SOLUTION > pricing-tiers: rare Plan tiers and included features: Claim topic with no record: no business record states plan levels. facts/trust.yaml#pricing_stance states per-employee monthly pricing only.
- SOLUTION > pricing-tiers: rare Plan pricing and fees: Pricing policy claim with no record: the sub-point 'Fees not included in the base price' and a monthly base fee are not stated. facts/trust.yaml#pricing_stance states per-employee monthly pricing only.
- SOLUTION > pricing-tiers: rare Contract and commitment terms: Claim topic with no record: no business record states contract length or cancellation terms.
- SOLUTION > pricing-tiers: rare Promotional offers and rewards: Discount claim with no record: no business record states a free period, introductory discount or reward.
- SOLUTION > feature-grid: rare Payroll delivered through a partner provider: Claim topic with no record: no business record names a partner processor. business/info.md describes the business's own payroll software.
- SOLUTION > feature-grid: rare HR, benefits and add-on tools: Claim sub-points with no record: 'Retirement plans such as 401(k)', 'Health benefits' and 'Expense management'. business/info.md names HR software only.
- SOLUTION > feature-grid: rare Workers' compensation setup: Claim topic with no record: no business record states workers' compensation coverage or setup.
- SOLUTION > faq: rare Small business payroll FAQs: Waived whole for an unbacked claim sub-point: 'Paying contractors' claims contractor payments no business record states. Pay schedules and direct deposit are backed by solutions/payroll-processing.md. Rerun this read's topic-card unit to regain them.
- SOLUTION > case-study-cards: rare Customer stories and reviews: Claim topic with no record: no customer quote, review or case study record exists under the business folder.
- SOLUTION > press-awards: rare Awards and recognition: Claim topic with no record: no business record states an award or rating.
- SOLUTION > resource-listing: rare Payroll and HR learning resources: Claim topic with no record: no business record lists published guides, and route facts hold no resource page to link.

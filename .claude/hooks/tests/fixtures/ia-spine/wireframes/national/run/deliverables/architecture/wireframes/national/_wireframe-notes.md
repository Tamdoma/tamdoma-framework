# Wireframe Notes

## Stems

- home (HOME): 1 route, evidence read
- solution (SOLUTION): 1 route, evidence read

## Evidence

- Units: 1 read carded (united-states--payroll-services-for-small-business, call `sections`)
- Read notes: /: united-states--payroll-services-for-small-business usable_page1 4
- Read notes: /solutions/payroll-processing: united-states--payroll-services-for-small-business usable_page1 4
- Facts-only pages: none
- Locks not offered: none
- Borrowed bans: none (0 borrow candidates)
- Punished bans: none (no counts row marked punished)

## Custom Patterns

- home > diy-vs-service: no library id covers the decision between running payroll yourself and using a service
- home > industries-served: no library id lists target industries from a client record
- solution > payroll-cost: `pricing-tiers` presents the business's own tiers, which no record holds; this section explains market pricing
- solution > choosing-payroll-service: no library id covers buyer criteria for picking a provider

## Omission Waivers

- HOME > payroll-cost: rare How much payroll services cost: Hosted on the solution stem, which uses the same read. The home page routes cost questions to the payroll processing page instead of repeating them.
- HOME > choosing-payroll-service: rare Choosing the best payroll service: Hosted on the solution stem, which uses the same read. Repeating the comparison criteria here would duplicate the payroll processing page.
- HOME > faq: rare Frequently asked payroll questions: Hosted on the solution stem, which uses the same read and carries the tax-advice disclosure next to the answers.
- HOME > payroll-handles: consensus What a small business payroll service handles: Waived whole for the sub-points "Paying employees and contractors" and "Automating recurring payroll steps". solutions/payroll-processing.md states weekly, biweekly and monthly payroll with direct deposit and says nothing about contractor payments or automation. The backed processing facts belong to the payroll processing page.
- HOME > payroll-tax-filing: consensus Payroll tax calculation, payment and filing: Waived whole for the sub-points "Federal, state and local payroll taxes", "Tax deposits on schedule" and "Quarterly and annual filings". solutions/payroll-tax-filing.md states federal and state filings for New York, New Jersey and Pennsylvania employers only, with no local taxes, deposits or filing schedule.
- HOME > payroll-compliance: rare Payroll compliance: Waived whole for the sub-points "New hire reporting" and "Benefit law requirements such as ACA, HIPAA and ERISA", which the page would state as Ledgerline practice. No business record states either.
- HOME > year-end-forms: rare Year-end and employment forms: No business record states that Ledgerline prepares or files W-2, 1099 or I-9 forms.
- HOME > pricing-plans: rare Pricing plans and fees: facts/trust.yaml pricing_stance states only per-employee monthly pricing published on the pricing page. The sub-points "Monthly price", "Per-employee or per-contractor fees" (contractor fees), "What the price includes" and "Hidden fee questions" have no record.
- HOME > contract-terms: rare Contract terms: No business record states contract length or cancellation terms.
- HOME > promotions: rare Promotions and introductory offers: No business record states a trial, discount, reward or other offer.
- HOME > plan-options: rare Payroll plan options compared: No business record lists plan levels, bundles or features per level.
- HOME > process-steps: rare Steps to run payroll: Waived whole for the sub-points "Entering hours and pay details", "Reviewing and confirming" and "Submitting the payroll run", which the page would state as how a Ledgerline run works. No business record states who enters, reviews or submits a run.
- HOME > processing-speed: rare Payroll processing speed: No business record states how long a run takes or when deposits reach employees.
- HOME > run-limits: rare Payroll run limits: solutions/payroll-processing.md states weekly, biweekly and monthly schedules but no limit on runs per month and nothing about off-cycle runs.
- HOME > getting-started: consensus Getting started and setup: Waived whole for the sub-points "Information needed to set up" and "Setup time". No business record states setup steps or how long setup takes.
- HOME > switching-providers: rare Switching from another payroll provider: No business record states that Ledgerline transfers pay history or year-to-date records or handles a mid-year switch.
- HOME > customer-support: consensus Customer support: No business record states support channels, support hours or human support staff.
- HOME > employee-self-service: consensus Employee self-service: No business record states employee accounts, pay stub or tax form access, or self-service changes.
- HOME > payroll-reporting: rare Payroll reporting and dashboard: No business record states payroll reports or a dashboard.
- HOME > time-tracking: rare Time tracking: No business record states time tracking, mobile clock-in or hours feeding payroll.
- HOME > integration-grid: consensus Integrations with accounting and business tools: No business record names an accounting integration or accountant access.
- HOME > technology-partner: rare Payroll technology partner: No business record names an underlying payroll platform or partner.
- HOME > accuracy-reliability: rare Payroll accuracy and reliability: Waived whole for the sub-points "On-time pay" and "Error prevention". No business record states either. The facts/trust.yaml guarantee covers only tax penalties from Ledgerline's own filing errors and is carried by trust-signals.
- HOME > scaling-payroll: consensus Scaling payroll as the business grows: Waived whole for the sub-points "Temporary and seasonal staff" and "Moving to fuller HR features". No business record states support for temporary or seasonal staff or HR feature levels.
- HOME > very-small-teams: rare Payroll for sole owners and very small teams: Waived whole for the sub-points "Paying yourself as the owner" and "Payroll with one employee". business/info.md states small employers only and says nothing about owner pay or one-person businesses.
- HOME > industries-served: rare Industries served: Waived whole for the sub-point "Tips, shifts or seasonal work". industries/restaurants.md states tip reporting and shift-based pay for restaurants but nothing about seasonal work. The backed industries are in industries-served, sourced from industries/overview.md.
- HOME > state-availability: rare State availability: Waived whole for the sub-point "Multi-state employees". business/info.md and solutions/payroll-tax-filing.md state service to employers in New York, New Jersey and Pennsylvania, not payroll for employees across several states. The covered states are in service-area-map.
- HOME > eligibility: rare Who can use the service: Waived whole for the sub-point "Required accounts". No business record states account or eligibility requirements beyond the small employers in business/info.md.
- HOME > online-mobile-access: rare Running payroll online and from a phone: No business record states online access, a mobile app or how clients log in.
- HOME > benefits-hr-add-ons: rare Benefits and HR add-ons: No business record states 401(k), health benefits, workers' compensation or expense tools.
- HOME > case-study-cards: rare Customer stories: No business record holds a customer story or testimonial.
- HOME > press-awards: rare Awards and recognition: No business record states an award or third-party recognition.
- HOME > resource-listing: rare Payroll guides and product tours: No business record states buyer guides, implementation material or a self-guided tour.
- SOLUTION > payroll-handles: consensus What a small business payroll service handles: Waived whole for the sub-points "Paying employees and contractors" and "Automating recurring payroll steps". solutions/payroll-processing.md states weekly, biweekly and monthly payroll with direct deposit and says nothing about contractor payments or automation. The backed processing facts are in service-intro.
- SOLUTION > diy-vs-service: consensus Doing payroll yourself versus using a service: Hosted on the home stem, which uses the same read. Repeating the same decision content here would duplicate the home page.
- SOLUTION > payroll-tax-filing: consensus Payroll tax calculation, payment and filing: Waived whole for the sub-points "Federal, state and local payroll taxes", "Tax deposits on schedule" and "Quarterly and annual filings". solutions/payroll-tax-filing.md states federal and state filings for New York, New Jersey and Pennsylvania employers only, with no local taxes, deposits or filing schedule.
- SOLUTION > payroll-compliance: rare Payroll compliance: Waived whole for the sub-points "New hire reporting" and "Benefit law requirements such as ACA, HIPAA and ERISA", which the page would state as Ledgerline practice. No business record states either.
- SOLUTION > year-end-forms: rare Year-end and employment forms: No business record states that Ledgerline prepares or files W-2, 1099 or I-9 forms.
- SOLUTION > pricing-plans: rare Pricing plans and fees: facts/trust.yaml pricing_stance states only per-employee monthly pricing published on the pricing page. The sub-points "Monthly price", "Per-employee or per-contractor fees" (contractor fees), "What the price includes" and "Hidden fee questions" have no record.
- SOLUTION > contract-terms: rare Contract terms: No business record states contract length or cancellation terms.
- SOLUTION > promotions: rare Promotions and introductory offers: No business record states a trial, discount, reward or other offer.
- SOLUTION > plan-options: rare Payroll plan options compared: No business record lists plan levels, bundles or features per level.
- SOLUTION > process-steps: rare Steps to run payroll: Waived whole for the sub-points "Entering hours and pay details", "Reviewing and confirming" and "Submitting the payroll run", which the page would state as how a Ledgerline run works. No business record states who enters, reviews or submits a run.
- SOLUTION > processing-speed: rare Payroll processing speed: No business record states how long a run takes or when deposits reach employees.
- SOLUTION > run-limits: rare Payroll run limits: solutions/payroll-processing.md states weekly, biweekly and monthly schedules but no limit on runs per month and nothing about off-cycle runs.
- SOLUTION > getting-started: consensus Getting started and setup: Waived whole for the sub-points "Information needed to set up" and "Setup time". No business record states setup steps or how long setup takes.
- SOLUTION > switching-providers: rare Switching from another payroll provider: No business record states that Ledgerline transfers pay history or year-to-date records or handles a mid-year switch.
- SOLUTION > customer-support: consensus Customer support: No business record states support channels, support hours or human support staff.
- SOLUTION > employee-self-service: consensus Employee self-service: No business record states employee accounts, pay stub or tax form access, or self-service changes.
- SOLUTION > payroll-reporting: rare Payroll reporting and dashboard: No business record states payroll reports or a dashboard.
- SOLUTION > time-tracking: rare Time tracking: No business record states time tracking, mobile clock-in or hours feeding payroll.
- SOLUTION > integration-grid: consensus Integrations with accounting and business tools: No business record names an accounting integration or accountant access.
- SOLUTION > technology-partner: rare Payroll technology partner: No business record names an underlying payroll platform or partner.
- SOLUTION > accuracy-reliability: rare Payroll accuracy and reliability: Waived whole for the sub-points "On-time pay" and "Error prevention". No business record states either. The facts/trust.yaml guarantee covers only tax penalties from Ledgerline's own filing errors and is carried by trust-signals.
- SOLUTION > scaling-payroll: consensus Scaling payroll as the business grows: Waived whole for the sub-points "Temporary and seasonal staff" and "Moving to fuller HR features". No business record states support for temporary or seasonal staff or HR feature levels.
- SOLUTION > very-small-teams: rare Payroll for sole owners and very small teams: Waived whole for the sub-points "Paying yourself as the owner" and "Payroll with one employee". business/info.md states small employers only and says nothing about owner pay or one-person businesses.
- SOLUTION > industries-served: rare Industries served: Waived whole for the sub-point "Tips, shifts or seasonal work". industries/restaurants.md states tip reporting and shift-based pay for restaurants but nothing about seasonal work.
- SOLUTION > state-availability: rare State availability: Waived whole for the sub-point "Multi-state employees". business/info.md and solutions/payroll-tax-filing.md state service to employers in New York, New Jersey and Pennsylvania, not payroll for employees across several states. The covered states are in hero.
- SOLUTION > eligibility: rare Who can use the service: Waived whole for the sub-point "Required accounts". No business record states account or eligibility requirements beyond the small employers in business/info.md.
- SOLUTION > online-mobile-access: rare Running payroll online and from a phone: No business record states online access, a mobile app or how clients log in.
- SOLUTION > benefits-hr-add-ons: rare Benefits and HR add-ons: No business record states 401(k), health benefits, workers' compensation or expense tools.
- SOLUTION > case-study-cards: rare Customer stories: No business record holds a customer story or testimonial.
- SOLUTION > press-awards: rare Awards and recognition: No business record states an award or third-party recognition.
- SOLUTION > resource-listing: rare Payroll guides and product tours: No business record states buyer guides, implementation material or a self-guided tour.

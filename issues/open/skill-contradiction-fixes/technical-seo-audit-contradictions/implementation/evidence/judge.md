# judge.md — blind picks on rows.md (R01..R52)

R01 | pick: no-conflict | contract-over-example: no
reason: Route keys are controller-dispatch targets, not scope values; the local-planning table only needs the 8 scope enum values it covers. Non-scope routes (analysis, prep, finalize, redirect-inventory) are reached by explicit route selection, which is the primary dispatch path, so nothing is unreachable.

R02 | pick: B | contract-over-example: yes
reason: SKILL.md's frontmatter description and scope enum are the contract and advertise setup/crawl spider modes plus the four validation sub-scopes; the quickref's "two modes" summary is stale prose. Update the quickref to name all advertised modes.

R03 | pick: B | contract-over-example: yes
reason: The context_loading config is the contract: always.libraries is empty and libraries attach per-target, so "default-loaded" misstates the mechanism (prep/ingest routes load none). Reword the prose in orchestration.md and SKILL.md's Library authority rule to say target-bound libraries.

R04 | pick: B | contract-over-example: yes
reason: The local-planning table and skill contract are authoritative: scope=validation routes to the validation phase that produces the audit report. The template's scope enum must include validation, so fix side A.

R05 | pick: B | contract-over-example: yes
reason: The contract side (produces consumers) is itself stale: dev-assemble-batch and dev-extract-batch declare no meta_mapping_path/schema_recommendations_path inputs, while dev-build-astro declares both. The templates naming dev-build-astro are accurate; fix the produces consumer entries, not the templates.

R06 | pick: no-conflict | contract-over-example: no
reason: findings.json and remediation-plan.md are emitted via the triage subroutine's outputs_written with shared promotion, not registered as handoff produces keys. Different registration mechanism for a different artifact, so no contradiction.

R07 | pick: no-conflict | contract-over-example: no
reason: error/warning/info plus fixability govern the machine-readable findings pack, while Critical/High/Medium/Low govern the human audit report. Two artifacts, two scales, nothing requires one taxonomy.

R08 | pick: B | contract-over-example: yes
reason: business_type is a 6-value input enum (the contract) and the planning-meta-mapping template is used for all planning scopes including national/ecommerce, so [PLB or SAB] cannot represent the real inputs. Widen the template enum (same for schema-recommendations-template).

R09 | pick: A | contract-over-example: yes
reason: The bindings frontmatter is the contract and binds all 8 libraries; the "When to Load Full Libraries" section claiming 5 are loaded on-demand is stale prose that breaks the binding. Remove or correct the on-demand section.

R10 | pick: no-conflict | contract-over-example: no
reason: The title-format table's SECONDARY row is a documented catch-all covering SERVICE-AREA/COMBO pages, and the meta-tag-generation subroutine uses the same table; schema template types and title formats are different enumerations. A coverage gap at most, not a contradiction.

R11 | pick: B | contract-over-example: yes
reason: dev-build-astro declares both meta_mapping_path and schema_recommendations_path; dev-assemble-batch/dev-extract-batch declare neither. The produces consumer entries are stale and should point to dev-build-astro.

R12 | pick: A | contract-over-example: no
reason: The library's 150-160 optimum matches SERP truncation reality and the dominant internal convention (local leaf, kit template, shared checklist). The national leaf's 140-155 optimal band is the outlier; set it to 150-160.

R13 | pick: A | contract-over-example: no
reason: Same conflict at the max boundary: the library's ~155-160 maximum display is consistent with the rest of the skill, so the national leaf's hard max of 155 should move to 160.

R14 | pick: A | contract-over-example: yes
reason: The shared severity classification and the crawling library both rate a missing sitemap High; the subroutine's Medium contradicts the severity contract it is bound to. Raise the subroutine row to High.

R15 | pick: B | contract-over-example: yes
reason: severity-classification.md is the stated severity source; its missing-sitemap=High beats the subroutine's Medium. Align the subroutine to High.

R16 | pick: B | contract-over-example: yes
reason: The classification (the contract the subroutine loads as a bound library) rates 404 URLs in a sitemap High. Align the subroutine's Medium to High.

R17 | pick: B | contract-over-example: yes
reason: Both the classification and the crawling guide rate missing canonicals High; the subroutine's Medium inflates nothing but under-rates against the shared rule. Align it to High.

R18 | pick: B | contract-over-example: yes
reason: The security guide's per-header table (Medium for missing HSTS) agrees with the classification's "missing security headers = Medium" row; the subroutine's High is severity inflation, which the skill prohibits. Align the subroutine to Medium.

R19 | pick: B | contract-over-example: yes
reason: The library's per-header severity (Low) is the check-level contract; the subroutine's Medium inflates a hygiene header. Align the subroutine to Low.

R20 | pick: B | contract-over-example: yes
reason: Same as R19: X-Frame-Options missing is Low in the library and matches the triage pipeline's info tier; align the subroutine's Medium to Low.

R21 | pick: B | contract-over-example: yes
reason: The library's own worked example flags a 2-hop chain as Medium and says flag chains over 1 hop, so the subroutine's "no chains longer than 2" limit is the inconsistent statement. Change the subroutine to flag chains of 2+ hops.

R22 | pick: A | contract-over-example: yes
reason: The severity classification is the contract and assigns 2-4-hop chains Medium, matching the library example; read charitably the subroutine wording is ambiguous but its literal limit would exempt 2-hop chains. Keep the classification rule and fix the subroutine's wording to flag chains of 2 or more.

R23 | pick: B | contract-over-example: yes
reason: The classification deliberately tiers mobile parity failures (content hidden = High, different content = Medium) while the mobile guide blanket-rates any difference High. The classification's graded rule is the contract; align the guide check.

R24 | pick: no-conflict | contract-over-example: no
reason: The classification's orphan finding is a site-wide discovery blocker (High), while the cluster subroutine's "orphaned content page" is a page outside the cluster map that may still be linked elsewhere (Medium). Different populations, reasonable severities.

R25 | pick: no-conflict | contract-over-example: no
reason: LocalBusiness subtypes are Organization subtypes, so a local business homepage satisfies the classification's "Organization schema" row with a richer type, exactly as the guide note describes. Coexists without edits.

R26 | pick: A | contract-over-example: yes
reason: offers.availability is required for merchant-listing eligibility, so the ecommerce subroutine's required marking is externally accurate; the generic library table's Recommended under-states the ecommerce check. Align the library row to required-for-product-pages or defer to the subroutine.

R27 | pick: B | contract-over-example: yes
reason: Google requires name, image, and offers (price, priceCurrency) for Product rich results; sku, description, and brand are recommended, not required, so the library's required set is more externally accurate. Downgrade the subroutine's extra required fields to recommended.

R28 | pick: no-conflict | contract-over-example: no
reason: Out of leaf scope (excluded-line flag; owned by the stale-and-math-facts leaf).

R29 | pick: A | contract-over-example: yes
reason: The variant-policy row (A) plus the line-182 flag together define the contract: self-canonical is allowed only where it does not create near-duplicates. The severity row at 273 drops that condition; narrow it to variant pages without canonical-to-parent that are near-duplicates.

R30 | pick: B | contract-over-example: yes
reason: The verdict rules are the contract: a High finding yields needs-work, not critical-issues, so "blocking" over-promises and invites a verdict-level misreading. Reword the subroutine line to drop "blocking".

R31 | pick: no-conflict | contract-over-example: no
reason: The triage scale (error/warning/info) applies to the findings.json/remediation-plan pack while the audit scale (Critical/High/Medium/Low) applies to the human report; different artifacts, intentionally different vocabularies, no defined mapping needed.

R32 | pick: A | contract-over-example: yes
reason: The phase file's step numbering is the contract: V6 is Security & Technical Audit, so security-audit's V6 label is correct while ecommerce-validation's "Step V2-V3" collides with the crawling/architecture steps it does not run. Fix the ecommerce and cluster-validation leaf labels.

R33 | pick: B | contract-over-example: yes
reason: The scope input enum is the contract and contains no ecommerce value; ECOMMERCE lives in business_scope. Fix the leaf's wording to reference business_scope instead of scope.

R34 | pick: no-conflict | contract-over-example: no
reason: Key pages within 3 clicks and most pages within 4 levels are different populations, and click depth differs from route nesting depth. Complementary bands, not a contradiction.

R35 | pick: no-conflict | contract-over-example: no
reason: "Most pages within 4 levels" is a population-wide check (Medium for systemic depth) while "5+ level pages" is a per-page hygiene flag (Low). Different granularity and severity-by-design, both Medium/Low intentionally.

R36 | pick: no-conflict | contract-over-example: no
reason: The architecture check flags a key page at depth 4 as Medium, and the classification flags important pages at 5+ as Medium; both produce Medium findings across the band with no severity inversion. Intentional banding, no change needed.

R37 | pick: B | contract-over-example: no
reason: Google has stated redirects pass full PageRank, so the "~90% link equity" figure is a retired 2010-era claim. Update the 301 row to drop the deprecated percentage.

R38 | pick: no-conflict | contract-over-example: no
reason: A missing BreadcrumbList block (Medium) and a missing required field inside a present BreadcrumbList (Critical/High) are different granularity findings; both severities coexist sensibly.

R39 | pick: B | contract-over-example: yes
reason: The phase file's P2-P4 block is the contract and attaches content-cluster-mapping as the national-scope Extra within it; the leaf's self-label "Step P3" collides with meta-description generation. Relabel the leaf to sit inside the P2-P4 national block.

R40 | pick: A | contract-over-example: yes
reason: The consistent convention across leaves and the phase table is meta tags = P2-P3 and schema = P4, matching the local leaf; the ecommerce meta leaf's P2-P4 label collides with the schema step. Fix the ecommerce leaf to P2-P3.

R41 | pick: B | contract-over-example: no
reason: The library's 150-160 optimum matches external SERP truncation and the shared checklist; the national leaf's 140-155 makes conforming national output fail the library criterion. Set the national leaf to 150-160.

R42 | pick: B | contract-over-example: yes
reason: The shared planning checklist (150-160) is the contract applied to every scope; the national leaf's 140-155 band produces descriptions that fail it. Align the national leaf's range and hard max to the checklist.

R43 | pick: B | contract-over-example: no
reason: Even though the two leaves are scope-split, the national range is the lone outlier versus the library, the shared checklist, and the local leaf, and it collides with the unscoped checklist item. Converge the national leaf to 150-160.

R44 | pick: B | contract-over-example: yes
reason: schema-recommendation.md declares itself the authoritative source and its self-contained-page rule (no cross-page @id) is externally accurate since Google does not resolve cross-page references; the national leaf prescribes exactly that dangling pattern. Rework the national leaf to include the org entity on every page.

R45 | pick: B | contract-over-example: yes
reason: The self-contained check is the stated contract shared with the local leaf and the schema library; the ecommerce leaf's HOME-only org leaves every non-homepage org reference dangling. Extend the ecommerce convention to a compact org entity on all pages.

R46 | pick: B | contract-over-example: yes
reason: The planning validation checklist is the contract and forbids cross-page @id references while requiring the org entity on every page; the national leaf's HOME-only org fails both. Change the national leaf to self-contained pages.

R47 | pick: A | contract-over-example: yes
reason: The FUNCTIONAL mapping row is the more specific, correct statement — noindex utility pages need no rich schema — while "BreadcrumbList recommended on all pages" is the over-general line. Restrict the all-pages recommendation to indexable page types.

R48 | pick: no-conflict | contract-over-example: no
reason: Out of leaf scope (byte-stable flag; fixing the duplicated frontmatter line touches all six planning leaves).

R49 | pick: B | contract-over-example: yes
reason: The local template taxonomy in schema-recommendation.md (including SERVICE-AREA and SERVICE-AREA-COMBO) is the contract; the batch enumeration silently drops SAB template types. Extend the compute-audit-batches list to the full taxonomy.

R50 | pick: B | contract-over-example: no
reason: Every other script invocation in the skill runs under bun, which is the project's sanctioned runner, so node is a stale runtime reference even though the script file exists. Change the three node invocations to bun.

R51 | pick: B | contract-over-example: no
reason: The planning phase file ends before the pointer target: no Output section exists in it, and the only Output section lives in the validation phase file. Fix the dangling pointer to name the actual location.

R52 | pick: no-conflict | contract-over-example: no
reason: The two log filename patterns sit under separate "Planning Mode Deliverables" and "Validation Mode Deliverables" headings, so they are per-mode conventions, and handoff.outputs.log_path overrides both anyway.

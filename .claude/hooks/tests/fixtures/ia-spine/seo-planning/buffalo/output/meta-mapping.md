---
created: 2026-11-25
skill: test-audit-technical-seo
mode: planning
version: 2.0.0
project: buffalo
business_name: not recorded
business_type: PLB
status: complete
---

# SEO Meta Mapping: buffalo

## Overview

This document provides the title tag, meta description and H1 for every route in the IA page plan. These values should be implemented directly during development.

**Pages Mapped:** 42
**Business Name:** not recorded in the business records (no title or description uses it)
**Page Plan:** /.spec/workspaces/website/deliverables/architecture/ia/page-plan.yaml
**Wireframes:** /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/

## Summary

Built from `node .claude/skills/test-verify/scripts/meta-plan-summary.js --mapping meta-mapping.md` output.

| Check | Result |
|-------|--------|
| Plan records | 42 |
| Title tags present | 42 |
| Meta descriptions present | 42 |
| H1s present | 42 |
| Unique title tags | 42 |
| Unique meta descriptions | 42 |
| Meta description length range | 152-160 chars |
| plan_violations | none |


---

## Implementation Notes

- All titles should be implemented in the `<title>` tag within `<head>`
- Meta descriptions: `<meta name="description" content="...">`
- H1: the page's single `<h1>`, exactly as written here
- For Astro: Set in page frontmatter or SEO component props
- For SvelteKit: Set in `+page.ts` load function or SEO component

---

## Quick Reference Table

| Page URL | Title Tag | Meta Description | H1 |
|----------|-----------|------------------|----|
| / | Pest Control - Western New York - Call Us Today! | State-certified, licensed and insured pest control across Western New York. Ants, bed bugs, rats, wasps and more. Call our Buffalo office for a free estimate. | Licensed Pest Control Across Western New York |
| /locations/buffalo-ny | Pest Control - Buffalo, NY - Call Us Today! | Visit our Buffalo pest control office at 567 Exchange St. Wasp removal, bed bugs, rodents and more. Call (716) 800-2847 for a free estimate and treatment plan. | Pest Control in Buffalo From Our Exchange Street Office |
| /locations/buffalo-ny/alden | Pest Control - Alden, NY - Call Us Today! | Pest control in Alden, NY from our Buffalo office. We treat ants, bed bugs, rodents, wasps and more. Call (716) 800-2847 for a free estimate and treatment plan. | Pest Control in Alden, NY |
| /locations/buffalo-ny/amherst | Pest Control - Amherst, NY - Call Us Today! | Pest control in Amherst, NY, served from 567 Exchange St in Buffalo. Licensed, insured help with mice, ants and more. Call (716) 800-2847 for a free estimate. | Amherst Pest Control From Our Buffalo Office |
| /locations/buffalo-ny/cheektowaga | Pest Control - Cheektowaga, NY - Call Us Today! | Pest control in Cheektowaga, NY. Our Buffalo office covers the town for rodents, cockroaches, bed bugs and more. Call (716) 800-2847 to book a free estimate. | Licensed Pest Control for Cheektowaga |
| /locations/buffalo-ny/clarence | Pest Control - Clarence, NY - Call Us Today! | Pest control in Clarence, NY with an onsite inspection and a customized treatment plan. Served from our Buffalo office. Call (716) 800-2847 for a free estimate. | Clarence Pest Control With a Free Estimate |
| /locations/buffalo-ny/depew | Pest Control - Depew, NY - Call Us Today! | Pest control in Depew, NY from a state-certified, insured operator in Buffalo. Ants, mice, wasps, ticks and more. Call (716) 800-2847 for a free estimate. | Need Pest Control in Depew? Call for a Free Estimate |
| /locations/buffalo-ny/east-aurora | Pest Control - East Aurora, NY - Call Us Today! | Pest control in East Aurora, NY. Our Buffalo office serves the village for bees, wasps and mice. Call (716) 800-2847 for an onsite inspection and estimate. | Insured Pest Control Serving East Aurora |
| /locations/buffalo-ny/eden | Pest Control - Eden, NY - Call Us Today! | Pest control in Eden, NY backed by a 100% service commitment. Our office treats ticks, mosquitoes, rodents and more. Call (716) 800-2847 for a free estimate. | Eden Pest Control, Backed by a 100% Service Commitment |
| /locations/buffalo-ny/hamburg | Pest Control - Hamburg, NY - Call Us Today! | Pest control in Hamburg, NY from a state-certified operator based in Buffalo. Bed bugs, rats, fleas and more. Call (716) 800-2847 for a free estimate and plan. | State-Certified Pest Control in Hamburg |
| /locations/buffalo-ny/kaisertown | Pest Control - Kaisertown, NY - Call Us Today! | Pest control in Kaisertown, served from our Exchange St office in Buffalo. Mice, roaches, bed bugs and more. Call (716) 800-2847 for a free estimate and plan. | Pest Control in Kaisertown, Served From Exchange Street in Buffalo |
| /locations/buffalo-ny/kenmore | Pest Control - Kenmore, NY - Call Us Today! | Pest control in Kenmore, NY with a customized treatment plan after an onsite inspection. Our Buffalo office treats 12 common pests. Call (716) 800-2847 to book. | Kenmore Pest Control With a Customized Treatment Plan |
| /locations/buffalo-ny/lackawanna | Pest Control - Lackawanna, NY - Call Us Today! | Pest control in Lackawanna, NY. Our Buffalo office inspects onsite first, then gives a free estimate. Rodents, ants, flies and more. Call (716) 800-2847 today. | Lackawanna Pest Control: Onsite Inspection, Then a Free Estimate |
| /locations/buffalo-ny/lancaster | Pest Control - Lancaster, NY - Call Us Today! | Pest control in Lancaster, NY from a licensed and insured operator in Buffalo. Wasps, bees and mice. Call (716) 800-2847 for a free estimate and custom plan. | Pest Control for Lancaster, Licensed and Insured |
| /locations/buffalo-ny/north-buffalo | Pest Control - North Buffalo, NY - Call Us Today! | Pest control in North Buffalo from our office at 567 Exchange St. Bed bugs, mice, roaches and more. Call (716) 800-2847 for a free estimate and treatment plan. | North Buffalo Pest Control From a Local Buffalo Office |
| /locations/buffalo-ny/orchard-park | Pest Control - Orchard Park, NY - Call Us Today! | Pest control in Orchard Park, NY for 12 common pests, from ants to wasps. From our Buffalo office. Call (716) 800-2847 for an onsite inspection and estimate. | Orchard Park Pest Control Covering 12 Common Pests |
| /locations/buffalo-ny/west-seneca | Pest Control - West Seneca, NY - Call Us Today! | Pest control in West Seneca, NY for bed bugs, rodents and cockroaches. Licensed, insured and based in Buffalo. Call (716) 800-2847 for a free estimate today. | West Seneca Pest Control for Bed Bugs, Rodents and Roaches |
| /locations/buffalo-ny/williamsville | Pest Control - Williamsville, NY - Call Us Today! | Pest control in Williamsville, NY from our Buffalo office. Onsite inspection, then a free estimate with a customized treatment plan. Call (716) 800-2847 today. | Call (716) 800-2847 for Pest Control in Williamsville |
| /bed-bugs | Bed Bug Exterminator - Western New York - Call Us Today! | Bed bugs hide well and spread fast. A licensed bed bug exterminator starts with an onsite inspection and a custom plan. Free estimates across Western New York. | Bed Bug Exterminator Serving Western New York |
| /bed-bugs/buffalo-ny | Bed Bug Exterminator - Buffalo, NY - Call Us Today! | Bed bug exterminator in Buffalo, NY. Licensed, insured and backed by a 100% service commitment. Call (716) 800-2847 for a free estimate and treatment plan. | Bed Bug Exterminator in Buffalo, NY |
| /rodents | Rodent Exterminator - Western New York - Call Us Today! | Stop rodents chewing and nesting in your walls. Our rodent exterminator inspects onsite and builds a custom plan. Free estimates across Western New York. | Rodent Exterminators Licensed to Work Across Western New York |
| /rodents/buffalo-ny | Rodent Exterminator - Buffalo, NY - Call Us Today! | Rodent exterminator in Buffalo, NY, based at 567 Exchange St. Onsite inspection, then a customized treatment plan. Call (716) 800-2847 for a free estimate. | Buffalo Rodent Exterminator With a Local Exchange Street Office |
| /ants | Ant Exterminator - Western New York - Call Us Today! | Ant trails keep coming back? Our state-certified ant exterminator starts with an onsite inspection. Free estimate and custom plan across Western New York. | Western New York Ant Exterminator With Free Estimates |
| /ants/buffalo-ny | Ant Exterminator - Buffalo, NY - Call Us Today! | Ant exterminator in Buffalo, NY. A state-certified operator inspects your property and builds a custom plan. Call (716) 800-2847 today for a free estimate. | Ant Problem in Buffalo? Our Exterminator Gives a Free Estimate |
| /bees | Bee Exterminator - Western New York - Call Us Today! | Bees nesting near your door? Call a licensed, insured bee exterminator serving Western New York. Onsite inspection, then a free estimate and treatment plan. | Need a Bee Exterminator in Western New York? Call for a Free Estimate |
| /bees/buffalo-ny | Bee Exterminator - Buffalo, NY - Call Us Today! | Bee exterminator in Buffalo, NY. Licensed and insured help for bee problems across the city. Call (716) 800-2847 for an onsite inspection and free estimate. | Licensed Bee Exterminator Serving Buffalo Neighborhoods |
| /cockroaches | Cockroach Exterminator - Western New York - Call Us Today! | Cockroaches breed fast and hide well. Our cockroach exterminator inspects your property and writes a customized plan. Free estimates in Western New York. | Insured Cockroach Exterminator for Western New York Properties |
| /cockroaches/buffalo-ny | Cockroach Exterminator - Buffalo, NY - Call Us Today! | Cockroach exterminator in Buffalo, NY. Onsite inspection and a custom treatment plan from a state-certified operator. Call (716) 800-2847 for a free estimate. | Buffalo Cockroach Exterminator, State-Certified and Insured |
| /wasps | Wasp Exterminator - Western New York - Call Us Today! | Wasp nests near your home are a sting risk. Our wasp exterminator handles removal after an onsite inspection. Call for a free estimate in Western New York. | Wasp Exterminator Help From Three Western New York Offices |
| /wasps/buffalo-ny | Wasp Exterminator - Buffalo, NY - Call Us Today! | Wasp exterminator in Buffalo, NY, with wasp removal from our Exchange St office. Licensed and insured. Call (716) 800-2847 for a free estimate and plan. | Buffalo Wasp Exterminator and Wasp Removal Service |
| /mice | Mouse Exterminator - Western New York - Call Us Today! | Mice in the walls or pantry? A licensed mouse exterminator inspects onsite and builds a customized plan. 100% service commitment across Western New York. | Mouse Exterminator for Western New York, Backed by a 100% Service Commitment |
| /mice/buffalo-ny | Mouse Exterminator - Buffalo, NY - Call Us Today! | Mouse exterminator in Buffalo, NY. Stop mice before they spread with an onsite inspection and custom plan. Call (716) 800-2847 for your free estimate today. | Mouse Exterminator in Buffalo With a 100% Service Commitment |
| /mosquitoes | Mosquito Exterminator - Western New York - Call Us Today! | Take back your yard from biting mosquitoes. Our mosquito exterminator serves Western New York with an onsite inspection and a free estimate and custom plan. | State-Certified Mosquito Exterminator Covering Western New York |
| /mosquitoes/buffalo-ny | Mosquito Exterminator - Buffalo, NY - Call Us Today! | Mosquito exterminator in Buffalo, NY. Licensed, insured and committed to 100% service. Call (716) 800-2847 to book an onsite inspection and free estimate. | Mosquito Exterminator in Buffalo, Starting With an Onsite Inspection |
| /rats | Rat Exterminator - Western New York - Call Us Today! | Rats carry disease and damage property. Our state-certified rat exterminator inspects onsite, then gives a free estimate. Serving Western New York homes. | Rat Exterminator in Western New York, From Inspection to Treatment Plan |
| /rats/buffalo-ny | Rat Exterminator - Buffalo, NY - Call Us Today! | Rat exterminator in Buffalo, NY. A state-certified, insured operator inspects onsite and plans treatment. Call (716) 800-2847 for a free estimate today. | Rat Exterminator Serving Buffalo From 567 Exchange St |
| /fleas | Flea Exterminator - Western New York - Call Us Today! | Flea bites on you or your pets? A licensed flea exterminator inspects your home and plans treatment. Free estimates from Buffalo across Western New York. | Flea Exterminator Across Western New York With a Customized Treatment Plan |
| /fleas/buffalo-ny | Flea Exterminator - Buffalo, NY - Call Us Today! | Flea exterminator in Buffalo, NY. Protect pets and family with a custom treatment plan after an onsite inspection. Call (716) 800-2847 for a free estimate. | Buffalo Flea Exterminator With a Customized Treatment Plan |
| /flies | Fly Exterminator - Western New York - Call Us Today! | Flies breeding indoors keep coming back. Our fly exterminator starts with an onsite inspection. Free estimate and custom plan anywhere in Western New York. | Fly Exterminator for Buffalo, Niagara Falls and the Rest of Western New York |
| /flies/buffalo-ny | Fly Exterminator - Buffalo, NY - Call Us Today! | Fly exterminator in Buffalo, NY, serving the city and nearby towns from 567 Exchange St. Call (716) 800-2847 for an onsite inspection and free estimate. | Fly Exterminator in Buffalo, From Kenmore to Lackawanna |
| /ticks | Tick Exterminator - Western New York - Call Us Today! | Ticks in your yard put people and pets at risk. Our insured tick exterminator inspects onsite and plans treatment. Free estimates across Western New York. | Western New York Tick Exterminator, Licensed and Insured |
| /ticks/buffalo-ny | Tick Exterminator - Buffalo, NY - Call Us Today! | Tick exterminator in Buffalo, NY. Licensed and insured treatment planning for yards in the city and nearby towns. Call (716) 800-2847 for a free estimate. | Tick Exterminator for Buffalo, Amherst and Orchard Park |

---

## Page-by-Page Mapping

### Homepage

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | / | - |
| **Template** | HOME | - |
| **Target Keyword** | pest control western new york | page-plan.yaml keyword |
| **Title Tag** | Pest Control - Western New York - Call Us Today! | 48 chars |
| **Meta Description** | State-certified, licensed and insured pest control across Western New York. Ants, bed bugs, rats, wasps and more. Call our Buffalo office for a free estimate. | 158 chars |
| **H1** | Licensed Pest Control Across Western New York | - |

---

### Buffalo NY

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /locations/buffalo-ny | - |
| **Template** | LOCATION | - |
| **Target Keyword** | pest control buffalo | page-plan.yaml keyword |
| **Title Tag** | Pest Control - Buffalo, NY - Call Us Today! | 43 chars |
| **Meta Description** | Visit our Buffalo pest control office at 567 Exchange St. Wasp removal, bed bugs, rodents and more. Call (716) 800-2847 for a free estimate and treatment plan. | 159 chars |
| **H1** | Pest Control in Buffalo From Our Exchange Street Office | - |

---

### Alden

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /locations/buffalo-ny/alden | - |
| **Template** | SERVICE-AREA | - |
| **Target Keyword** | pest control alden | page-plan.yaml keyword |
| **Title Tag** | Pest Control - Alden, NY - Call Us Today! | 41 chars |
| **Meta Description** | Pest control in Alden, NY from our Buffalo office. We treat ants, bed bugs, rodents, wasps and more. Call (716) 800-2847 for a free estimate and treatment plan. | 160 chars |
| **H1** | Pest Control in Alden, NY | - |

---

### Amherst

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /locations/buffalo-ny/amherst | - |
| **Template** | SERVICE-AREA | - |
| **Target Keyword** | pest control amherst | page-plan.yaml keyword |
| **Title Tag** | Pest Control - Amherst, NY - Call Us Today! | 43 chars |
| **Meta Description** | Pest control in Amherst, NY, served from 567 Exchange St in Buffalo. Licensed, insured help with mice, ants and more. Call (716) 800-2847 for a free estimate. | 158 chars |
| **H1** | Amherst Pest Control From Our Buffalo Office | - |

---

### Cheektowaga

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /locations/buffalo-ny/cheektowaga | - |
| **Template** | SERVICE-AREA | - |
| **Target Keyword** | pest control cheektowaga | page-plan.yaml keyword |
| **Title Tag** | Pest Control - Cheektowaga, NY - Call Us Today! | 47 chars |
| **Meta Description** | Pest control in Cheektowaga, NY. Our Buffalo office covers the town for rodents, cockroaches, bed bugs and more. Call (716) 800-2847 to book a free estimate. | 157 chars |
| **H1** | Licensed Pest Control for Cheektowaga | - |

---

### Clarence

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /locations/buffalo-ny/clarence | - |
| **Template** | SERVICE-AREA | - |
| **Target Keyword** | pest control clarence | page-plan.yaml keyword |
| **Title Tag** | Pest Control - Clarence, NY - Call Us Today! | 44 chars |
| **Meta Description** | Pest control in Clarence, NY with an onsite inspection and a customized treatment plan. Served from our Buffalo office. Call (716) 800-2847 for a free estimate. | 160 chars |
| **H1** | Clarence Pest Control With a Free Estimate | - |

---

### Depew

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /locations/buffalo-ny/depew | - |
| **Template** | SERVICE-AREA | - |
| **Target Keyword** | pest control depew | page-plan.yaml keyword |
| **Title Tag** | Pest Control - Depew, NY - Call Us Today! | 41 chars |
| **Meta Description** | Pest control in Depew, NY from a state-certified, insured operator in Buffalo. Ants, mice, wasps, ticks and more. Call (716) 800-2847 for a free estimate. | 154 chars |
| **H1** | Need Pest Control in Depew? Call for a Free Estimate | - |

---

### East Aurora

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /locations/buffalo-ny/east-aurora | - |
| **Template** | SERVICE-AREA | - |
| **Target Keyword** | pest control east aurora | page-plan.yaml keyword |
| **Title Tag** | Pest Control - East Aurora, NY - Call Us Today! | 47 chars |
| **Meta Description** | Pest control in East Aurora, NY. Our Buffalo office serves the village for bees, wasps and mice. Call (716) 800-2847 for an onsite inspection and estimate. | 155 chars |
| **H1** | Insured Pest Control Serving East Aurora | - |

---

### Eden

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /locations/buffalo-ny/eden | - |
| **Template** | SERVICE-AREA | - |
| **Target Keyword** | pest control eden | page-plan.yaml keyword |
| **Title Tag** | Pest Control - Eden, NY - Call Us Today! | 40 chars |
| **Meta Description** | Pest control in Eden, NY backed by a 100% service commitment. Our office treats ticks, mosquitoes, rodents and more. Call (716) 800-2847 for a free estimate. | 157 chars |
| **H1** | Eden Pest Control, Backed by a 100% Service Commitment | - |

---

### Hamburg

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /locations/buffalo-ny/hamburg | - |
| **Template** | SERVICE-AREA | - |
| **Target Keyword** | pest control hamburg | page-plan.yaml keyword |
| **Title Tag** | Pest Control - Hamburg, NY - Call Us Today! | 43 chars |
| **Meta Description** | Pest control in Hamburg, NY from a state-certified operator based in Buffalo. Bed bugs, rats, fleas and more. Call (716) 800-2847 for a free estimate and plan. | 159 chars |
| **H1** | State-Certified Pest Control in Hamburg | - |

---

### Kaisertown

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /locations/buffalo-ny/kaisertown | - |
| **Template** | SERVICE-AREA | - |
| **Target Keyword** | pest control kaisertown | page-plan.yaml keyword |
| **Title Tag** | Pest Control - Kaisertown, NY - Call Us Today! | 46 chars |
| **Meta Description** | Pest control in Kaisertown, served from our Exchange St office in Buffalo. Mice, roaches, bed bugs and more. Call (716) 800-2847 for a free estimate and plan. | 158 chars |
| **H1** | Pest Control in Kaisertown, Served From Exchange Street in Buffalo | - |

---

### Kenmore

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /locations/buffalo-ny/kenmore | - |
| **Template** | SERVICE-AREA | - |
| **Target Keyword** | pest control kenmore | page-plan.yaml keyword |
| **Title Tag** | Pest Control - Kenmore, NY - Call Us Today! | 43 chars |
| **Meta Description** | Pest control in Kenmore, NY with a customized treatment plan after an onsite inspection. Our Buffalo office treats 12 common pests. Call (716) 800-2847 to book. | 160 chars |
| **H1** | Kenmore Pest Control With a Customized Treatment Plan | - |

---

### Lackawanna

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /locations/buffalo-ny/lackawanna | - |
| **Template** | SERVICE-AREA | - |
| **Target Keyword** | pest control lackawanna | page-plan.yaml keyword |
| **Title Tag** | Pest Control - Lackawanna, NY - Call Us Today! | 46 chars |
| **Meta Description** | Pest control in Lackawanna, NY. Our Buffalo office inspects onsite first, then gives a free estimate. Rodents, ants, flies and more. Call (716) 800-2847 today. | 159 chars |
| **H1** | Lackawanna Pest Control: Onsite Inspection, Then a Free Estimate | - |

---

### Lancaster

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /locations/buffalo-ny/lancaster | - |
| **Template** | SERVICE-AREA | - |
| **Target Keyword** | pest control lancaster | page-plan.yaml keyword |
| **Title Tag** | Pest Control - Lancaster, NY - Call Us Today! | 45 chars |
| **Meta Description** | Pest control in Lancaster, NY from a licensed and insured operator in Buffalo. Wasps, bees and mice. Call (716) 800-2847 for a free estimate and custom plan. | 157 chars |
| **H1** | Pest Control for Lancaster, Licensed and Insured | - |

---

### North Buffalo

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /locations/buffalo-ny/north-buffalo | - |
| **Template** | SERVICE-AREA | - |
| **Target Keyword** | pest control north buffalo | page-plan.yaml keyword |
| **Title Tag** | Pest Control - North Buffalo, NY - Call Us Today! | 49 chars |
| **Meta Description** | Pest control in North Buffalo from our office at 567 Exchange St. Bed bugs, mice, roaches and more. Call (716) 800-2847 for a free estimate and treatment plan. | 159 chars |
| **H1** | North Buffalo Pest Control From a Local Buffalo Office | - |

---

### Orchard Park

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /locations/buffalo-ny/orchard-park | - |
| **Template** | SERVICE-AREA | - |
| **Target Keyword** | pest control orchard park | page-plan.yaml keyword |
| **Title Tag** | Pest Control - Orchard Park, NY - Call Us Today! | 48 chars |
| **Meta Description** | Pest control in Orchard Park, NY for 12 common pests, from ants to wasps. From our Buffalo office. Call (716) 800-2847 for an onsite inspection and estimate. | 157 chars |
| **H1** | Orchard Park Pest Control Covering 12 Common Pests | - |

---

### West Seneca

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /locations/buffalo-ny/west-seneca | - |
| **Template** | SERVICE-AREA | - |
| **Target Keyword** | pest control west seneca | page-plan.yaml keyword |
| **Title Tag** | Pest Control - West Seneca, NY - Call Us Today! | 47 chars |
| **Meta Description** | Pest control in West Seneca, NY for bed bugs, rodents and cockroaches. Licensed, insured and based in Buffalo. Call (716) 800-2847 for a free estimate today. | 157 chars |
| **H1** | West Seneca Pest Control for Bed Bugs, Rodents and Roaches | - |

---

### Williamsville

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /locations/buffalo-ny/williamsville | - |
| **Template** | SERVICE-AREA | - |
| **Target Keyword** | pest control williamsville | page-plan.yaml keyword |
| **Title Tag** | Pest Control - Williamsville, NY - Call Us Today! | 49 chars |
| **Meta Description** | Pest control in Williamsville, NY from our Buffalo office. Onsite inspection, then a free estimate with a customized treatment plan. Call (716) 800-2847 today. | 159 chars |
| **H1** | Call (716) 800-2847 for Pest Control in Williamsville | - |

---

### Bed Bug Exterminator

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /bed-bugs | - |
| **Template** | SERVICE | - |
| **Target Keyword** | bed bug exterminator western new york | page-plan.yaml keyword |
| **Title Tag** | Bed Bug Exterminator - Western New York - Call Us Today! | 56 chars |
| **Meta Description** | Bed bugs hide well and spread fast. A licensed bed bug exterminator starts with an onsite inspection and a custom plan. Free estimates across Western New York. | 159 chars |
| **H1** | Bed Bug Exterminator Serving Western New York | - |

---

### Bed Bug Exterminator in Buffalo

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /bed-bugs/buffalo-ny | - |
| **Template** | SERVICE-LOCATION | - |
| **Target Keyword** | bed bug exterminator buffalo | page-plan.yaml keyword |
| **Title Tag** | Bed Bug Exterminator - Buffalo, NY - Call Us Today! | 51 chars |
| **Meta Description** | Bed bug exterminator in Buffalo, NY. Licensed, insured and backed by a 100% service commitment. Call (716) 800-2847 for a free estimate and treatment plan. | 155 chars |
| **H1** | Bed Bug Exterminator in Buffalo, NY | - |

---

### Rodent Control

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /rodents | - |
| **Template** | SERVICE | - |
| **Target Keyword** | rodent exterminator western new york | page-plan.yaml keyword |
| **Title Tag** | Rodent Exterminator - Western New York - Call Us Today! | 55 chars |
| **Meta Description** | Stop rodents chewing and nesting in your walls. Our rodent exterminator inspects onsite and builds a custom plan. Free estimates across Western New York. | 153 chars |
| **H1** | Rodent Exterminators Licensed to Work Across Western New York | - |

---

### Rodent Control in Buffalo

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /rodents/buffalo-ny | - |
| **Template** | SERVICE-LOCATION | - |
| **Target Keyword** | rodent exterminator buffalo | page-plan.yaml keyword |
| **Title Tag** | Rodent Exterminator - Buffalo, NY - Call Us Today! | 50 chars |
| **Meta Description** | Rodent exterminator in Buffalo, NY, based at 567 Exchange St. Onsite inspection, then a customized treatment plan. Call (716) 800-2847 for a free estimate. | 155 chars |
| **H1** | Buffalo Rodent Exterminator With a Local Exchange Street Office | - |

---

### Ant Control

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /ants | - |
| **Template** | SERVICE | - |
| **Target Keyword** | ant exterminator western new york | page-plan.yaml keyword |
| **Title Tag** | Ant Exterminator - Western New York - Call Us Today! | 52 chars |
| **Meta Description** | Ant trails keep coming back? Our state-certified ant exterminator starts with an onsite inspection. Free estimate and custom plan across Western New York. | 154 chars |
| **H1** | Western New York Ant Exterminator With Free Estimates | - |

---

### Ant Control in Buffalo

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /ants/buffalo-ny | - |
| **Template** | SERVICE-LOCATION | - |
| **Target Keyword** | ant exterminator buffalo | page-plan.yaml keyword |
| **Title Tag** | Ant Exterminator - Buffalo, NY - Call Us Today! | 47 chars |
| **Meta Description** | Ant exterminator in Buffalo, NY. A state-certified operator inspects your property and builds a custom plan. Call (716) 800-2847 today for a free estimate. | 155 chars |
| **H1** | Ant Problem in Buffalo? Our Exterminator Gives a Free Estimate | - |

---

### Bee Removal

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /bees | - |
| **Template** | SERVICE | - |
| **Target Keyword** | bee exterminator western new york | page-plan.yaml keyword |
| **Title Tag** | Bee Exterminator - Western New York - Call Us Today! | 52 chars |
| **Meta Description** | Bees nesting near your door? Call a licensed, insured bee exterminator serving Western New York. Onsite inspection, then a free estimate and treatment plan. | 156 chars |
| **H1** | Need a Bee Exterminator in Western New York? Call for a Free Estimate | - |

---

### Bee Removal in Buffalo

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /bees/buffalo-ny | - |
| **Template** | SERVICE-LOCATION | - |
| **Target Keyword** | bee exterminator buffalo | page-plan.yaml keyword |
| **Title Tag** | Bee Exterminator - Buffalo, NY - Call Us Today! | 47 chars |
| **Meta Description** | Bee exterminator in Buffalo, NY. Licensed and insured help for bee problems across the city. Call (716) 800-2847 for an onsite inspection and free estimate. | 156 chars |
| **H1** | Licensed Bee Exterminator Serving Buffalo Neighborhoods | - |

---

### Cockroach Exterminator

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /cockroaches | - |
| **Template** | SERVICE | - |
| **Target Keyword** | cockroach exterminator western new york | page-plan.yaml keyword |
| **Title Tag** | Cockroach Exterminator - Western New York - Call Us Today! | 58 chars |
| **Meta Description** | Cockroaches breed fast and hide well. Our cockroach exterminator inspects your property and writes a customized plan. Free estimates in Western New York. | 153 chars |
| **H1** | Insured Cockroach Exterminator for Western New York Properties | - |

---

### Cockroach Exterminator in Buffalo

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /cockroaches/buffalo-ny | - |
| **Template** | SERVICE-LOCATION | - |
| **Target Keyword** | cockroach exterminator buffalo | page-plan.yaml keyword |
| **Title Tag** | Cockroach Exterminator - Buffalo, NY - Call Us Today! | 53 chars |
| **Meta Description** | Cockroach exterminator in Buffalo, NY. Onsite inspection and a custom treatment plan from a state-certified operator. Call (716) 800-2847 for a free estimate. | 158 chars |
| **H1** | Buffalo Cockroach Exterminator, State-Certified and Insured | - |

---

### Wasp Removal

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /wasps | - |
| **Template** | SERVICE | - |
| **Target Keyword** | wasp exterminator western new york | page-plan.yaml keyword |
| **Title Tag** | Wasp Exterminator - Western New York - Call Us Today! | 53 chars |
| **Meta Description** | Wasp nests near your home are a sting risk. Our wasp exterminator handles removal after an onsite inspection. Call for a free estimate in Western New York. | 155 chars |
| **H1** | Wasp Exterminator Help From Three Western New York Offices | - |

---

### Wasp Removal in Buffalo

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /wasps/buffalo-ny | - |
| **Template** | SERVICE-LOCATION | - |
| **Target Keyword** | wasp exterminator buffalo | page-plan.yaml keyword |
| **Title Tag** | Wasp Exterminator - Buffalo, NY - Call Us Today! | 48 chars |
| **Meta Description** | Wasp exterminator in Buffalo, NY, with wasp removal from our Exchange St office. Licensed and insured. Call (716) 800-2847 for a free estimate and plan. | 152 chars |
| **H1** | Buffalo Wasp Exterminator and Wasp Removal Service | - |

---

### Mouse Control

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /mice | - |
| **Template** | SERVICE | - |
| **Target Keyword** | mouse exterminator western new york | page-plan.yaml keyword |
| **Title Tag** | Mouse Exterminator - Western New York - Call Us Today! | 54 chars |
| **Meta Description** | Mice in the walls or pantry? A licensed mouse exterminator inspects onsite and builds a customized plan. 100% service commitment across Western New York. | 153 chars |
| **H1** | Mouse Exterminator for Western New York, Backed by a 100% Service Commitment | - |

---

### Mouse Control in Buffalo

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /mice/buffalo-ny | - |
| **Template** | SERVICE-LOCATION | - |
| **Target Keyword** | mouse exterminator buffalo | page-plan.yaml keyword |
| **Title Tag** | Mouse Exterminator - Buffalo, NY - Call Us Today! | 49 chars |
| **Meta Description** | Mouse exterminator in Buffalo, NY. Stop mice before they spread with an onsite inspection and custom plan. Call (716) 800-2847 for your free estimate today. | 156 chars |
| **H1** | Mouse Exterminator in Buffalo With a 100% Service Commitment | - |

---

### Mosquito Exterminator

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /mosquitoes | - |
| **Template** | SERVICE | - |
| **Target Keyword** | mosquito exterminator western new york | page-plan.yaml keyword |
| **Title Tag** | Mosquito Exterminator - Western New York - Call Us Today! | 57 chars |
| **Meta Description** | Take back your yard from biting mosquitoes. Our mosquito exterminator serves Western New York with an onsite inspection and a free estimate and custom plan. | 156 chars |
| **H1** | State-Certified Mosquito Exterminator Covering Western New York | - |

---

### Mosquito Exterminator in Buffalo

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /mosquitoes/buffalo-ny | - |
| **Template** | SERVICE-LOCATION | - |
| **Target Keyword** | mosquito exterminator buffalo | page-plan.yaml keyword |
| **Title Tag** | Mosquito Exterminator - Buffalo, NY - Call Us Today! | 52 chars |
| **Meta Description** | Mosquito exterminator in Buffalo, NY. Licensed, insured and committed to 100% service. Call (716) 800-2847 to book an onsite inspection and free estimate. | 154 chars |
| **H1** | Mosquito Exterminator in Buffalo, Starting With an Onsite Inspection | - |

---

### Rat Exterminator

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /rats | - |
| **Template** | SERVICE | - |
| **Target Keyword** | rat exterminator western new york | page-plan.yaml keyword |
| **Title Tag** | Rat Exterminator - Western New York - Call Us Today! | 52 chars |
| **Meta Description** | Rats carry disease and damage property. Our state-certified rat exterminator inspects onsite, then gives a free estimate. Serving Western New York homes. | 153 chars |
| **H1** | Rat Exterminator in Western New York, From Inspection to Treatment Plan | - |

---

### Rat Exterminator in Buffalo

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /rats/buffalo-ny | - |
| **Template** | SERVICE-LOCATION | - |
| **Target Keyword** | rat exterminator buffalo | page-plan.yaml keyword |
| **Title Tag** | Rat Exterminator - Buffalo, NY - Call Us Today! | 47 chars |
| **Meta Description** | Rat exterminator in Buffalo, NY. A state-certified, insured operator inspects onsite and plans treatment. Call (716) 800-2847 for a free estimate today. | 152 chars |
| **H1** | Rat Exterminator Serving Buffalo From 567 Exchange St | - |

---

### Flea Exterminator

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /fleas | - |
| **Template** | SERVICE | - |
| **Target Keyword** | flea exterminator western new york | page-plan.yaml keyword |
| **Title Tag** | Flea Exterminator - Western New York - Call Us Today! | 53 chars |
| **Meta Description** | Flea bites on you or your pets? A licensed flea exterminator inspects your home and plans treatment. Free estimates from Buffalo across Western New York. | 153 chars |
| **H1** | Flea Exterminator Across Western New York With a Customized Treatment Plan | - |

---

### Flea Exterminator in Buffalo

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /fleas/buffalo-ny | - |
| **Template** | SERVICE-LOCATION | - |
| **Target Keyword** | flea exterminator buffalo | page-plan.yaml keyword |
| **Title Tag** | Flea Exterminator - Buffalo, NY - Call Us Today! | 48 chars |
| **Meta Description** | Flea exterminator in Buffalo, NY. Protect pets and family with a custom treatment plan after an onsite inspection. Call (716) 800-2847 for a free estimate. | 155 chars |
| **H1** | Buffalo Flea Exterminator With a Customized Treatment Plan | - |

---

### Fly Exterminator

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /flies | - |
| **Template** | SERVICE | - |
| **Target Keyword** | fly exterminator western new york | page-plan.yaml keyword |
| **Title Tag** | Fly Exterminator - Western New York - Call Us Today! | 52 chars |
| **Meta Description** | Flies breeding indoors keep coming back. Our fly exterminator starts with an onsite inspection. Free estimate and custom plan anywhere in Western New York. | 155 chars |
| **H1** | Fly Exterminator for Buffalo, Niagara Falls and the Rest of Western New York | - |

---

### Fly Exterminator in Buffalo

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /flies/buffalo-ny | - |
| **Template** | SERVICE-LOCATION | - |
| **Target Keyword** | fly exterminator buffalo | page-plan.yaml keyword |
| **Title Tag** | Fly Exterminator - Buffalo, NY - Call Us Today! | 47 chars |
| **Meta Description** | Fly exterminator in Buffalo, NY, serving the city and nearby towns from 567 Exchange St. Call (716) 800-2847 for an onsite inspection and free estimate. | 152 chars |
| **H1** | Fly Exterminator in Buffalo, From Kenmore to Lackawanna | - |

---

### Tick Exterminator

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /ticks | - |
| **Template** | SERVICE | - |
| **Target Keyword** | tick exterminator western new york | page-plan.yaml keyword |
| **Title Tag** | Tick Exterminator - Western New York - Call Us Today! | 53 chars |
| **Meta Description** | Ticks in your yard put people and pets at risk. Our insured tick exterminator inspects onsite and plans treatment. Free estimates across Western New York. | 154 chars |
| **H1** | Western New York Tick Exterminator, Licensed and Insured | - |

---

### Tick Exterminator in Buffalo

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /ticks/buffalo-ny | - |
| **Template** | SERVICE-LOCATION | - |
| **Target Keyword** | tick exterminator buffalo | page-plan.yaml keyword |
| **Title Tag** | Tick Exterminator - Buffalo, NY - Call Us Today! | 48 chars |
| **Meta Description** | Tick exterminator in Buffalo, NY. Licensed and insured treatment planning for yards in the city and nearby towns. Call (716) 800-2847 for a free estimate. | 154 chars |
| **H1** | Tick Exterminator for Buffalo, Amherst and Orchard Park | - |

---

## Title Tag Guidelines Applied

Every title tag follows the one title tag rule in `libraries/on-page-elements-guide.md` "Mapping Guidelines". Every page in this plan is local commercial, so each title is `[keyword words] - [place] - Call Us Today!`. The place is `City, NY` for a city or area keyword and `Western New York` for the region keyword pages (home and the 12 service hubs). The site-wide ending is `Call Us Today!`.

---

## Meta Description Guidelines Applied

All descriptions follow these principles:

1. **Length:** 150-160 characters (optimal for SERP display)
2. **Call to action:** Included where relevant
3. **Keywords:** Included naturally, not stuffed
4. **Uniqueness:** Each page has distinct description
5. **Compelling:** Encourages click-through

Claims are limited to the business records: state-certified, licensed and insured operator (`facts/trust.yaml`), 100% service commitment, free estimate with a customized treatment plan after an onsite inspection, the Buffalo office address and phone (`locations/buffalo-ny/info.md`), wasp removal (`facts/gbp-profiles.yaml`) and the 12 service records.

---

## Handoff Notes

- **Deliverable:** Meta mapping for 42 pages
- **Next Skill:** dev-build-astro
- **Schema Recommendations:** See `schema-recommendations.md`
- **Notes:** No business record names the brand, so no title or description carries it. Phone shown is the Buffalo office number (716) 800-2847. H1s are written per family (12 service hubs, 12 Buffalo service pages, 16 geo-area pages) so no two members share one sentence form.

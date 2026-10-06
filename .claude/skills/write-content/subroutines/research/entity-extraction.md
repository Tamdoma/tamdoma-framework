---
name: entity-extraction
parent_skill: write-content
inputs:
  required:
  - key: output_path
    type: path
    description: Where to write deliverables
  - key: ia_path
    type: path
    description: Path to IA deliverable (provides structure and page taxonomy)
  - key: wireframes_path
    type: path
    description: Path to wireframe deliverables directory (provides canonical section names and order per template type)
  optional:
  - key: business_name
    type: string
    description: Business name (can be derived from IA)
  - key: business_type
    type: enum
    values:
    - PLB
    - SAB
    - B2B
    - B2C
    - ECOMMERCE
    description: Business type (PLB/SAB for local, B2B/B2C for national, ECOMMERCE for e-commerce)
  - key: business_scope
    type: enum
    values:
    - LOCAL
    - NATIONAL
    - ECOMMERCE
    description: Business scope (auto-detected from business_type if absent)
  - key: has_ecommerce
    type: boolean
    description: True if business has ecommerce addon pages (product, category, etc.)
  - key: brand_voice_path
    type: path
    description: Path to brand voice guidelines file
    embed_as: inputs.voice
  - key: user_files_path
    type: path
    description: Path to user-supplied source files.
---

# Subroutine: research/entity-extraction

## Purpose

Extract geographical and topical entity vectors from location and service data. Builds the semantic vocabulary used throughout content.

## When to Use

Invoke during Step 3 (Dispatch) of write-content, after `research/competitor-analysis` and before writing content.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `locations` | array | Yes | Target locations or service areas |
| `services` | array | Yes | Primary services offered |
| `user_files_path` | string | No | Path to geospecific data files |

## Process

### Step 1: Extract Geographical Entity Vectors

For each location in `locations`:

**Primary Geo Vectors:**
- City/town name
- County/region name
- State/province
- Neighborhood names within service area
- Nearby landmarks or well-known areas

**Secondary Geo Signals:**
- "near [landmark]" patterns
- "[service] in [location]" patterns
- "local [service] serving [area]"
- Physical address (if public-facing)

### Step 2: Process Geospecific Files

**If `user_files_path` provided:**
1. Read each location file for neighborhoods, ZIP codes, local details
2. Extract local trust signals (community involvement, local awards)
3. Note location-specific service variations

### Step 3: Extract Topical Entity Vectors

For each service in `services`:

**Primary Service Vectors:**
- Service category names
- Specific service offerings
- Industry-standard terminology
- Equipment/technology used
- Certifications and credentials

**Semantic Neighbors:**
- Related services in the same industry
- Problems solved by each service
- Outcomes and benefits

## Output

Returns entity vector maps:

```yaml
geographical_vectors:
  primary:
    - city: "West Chester"
      county: "Chester County"
      state: "PA"
      neighborhoods: ["Downtown", "West Goshen"]
      landmarks: ["Chester County Courthouse"]
  secondary_patterns:
    - "near Chester County Courthouse"
    - "plumbing in West Chester"
    - "local plumbers serving Chester County"
  trust_signals:
    - "serving Chester County since 1985"
    - "local family-owned business"

topical_vectors:
  primary:
    - service: "Electrical Panel Upgrades"
      terms: ["200-amp service", "circuit breaker", "load center"]
      certifications: ["Licensed Electrician", "Master Electrician"]
  semantic_neighbors:
    - "whole-house surge protection"
    - "electrical safety inspection"
  problem_solution_pairs:
    - problem: "flickering lights"
      solution: "panel capacity upgrade"
```

---

## National Scope Branches

### Topical Entity Vectors (National)

For national brands, replace geographic vectors with topical authority vectors:

**Solution Vectors:**
- Solution/product names and features
- Technical terminology specific to the solution space
- Competitive differentiators
- Use case descriptors

**Industry Vectors:**
- Industry-specific terminology and jargon
- Industry pain points and challenges
- Compliance/regulatory terms (HIPAA, SOC 2, etc.)
- Industry benchmarks and metrics

**Content Hub Vectors:**
- Pillar topic keywords (head terms)
- Spoke article keywords (long-tail variations)
- Related topic clusters
- Question-based keywords ("how to", "what is", "best way to")

---

## E-commerce Scope Branches

### Product Entity Vectors (E-commerce)

**Product Vectors:**
- Product names, model numbers, SKUs
- Product attributes (material, size, color, weight)
- Brand/manufacturer names
- Product category terminology

**Attribute Vocabularies:**
- Size scales (S/M/L, numeric, brand-specific)
- Color names (standard + marketing names)
- Material/composition terms
- Specification units and ranges

**Commerce Intent Vectors:**
- "buy [product]", "shop [category]"
- "[product] price", "[product] deals"
- "[product A] vs [product B]"
- "best [category] for [use case]"

---

## Validation

- [ ] All locations have primary geo vectors extracted (local scope)
- [ ] All services have topical vectors extracted (local scope)
- [ ] Solution and industry vectors extracted (national scope)
- [ ] Product and attribute vectors extracted (e-commerce scope)
- [ ] Semantic neighbors identified for cross-linking
- [ ] Local trust signals documented (if available, local scope)

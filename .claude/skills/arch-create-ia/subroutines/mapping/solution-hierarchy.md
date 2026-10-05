# Subroutine: mapping/solution-hierarchy

## Purpose

Build solution hierarchy for national brand IA, mapping solutions or products to personas, URLs, and cross-links.

## When to Use

Invoke after detection/business-model confirms `scope = NATIONAL` and business model is identified. This maps the core solutions or products into an IA-ready hierarchy with URL assignments.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `solutions` | array | Yes | List of solutions or products offered |
| `target_personas` | array | Yes | Buyer personas or audience segments |
| `business_model` | string | Yes | B2B, B2C, B2B2C, or D2C |

## Process

### Step 1: Identify Core Solutions

Select 3-7 core solutions that represent the primary offerings:
- Each solution should be distinct enough to warrant its own page
- Avoid overlapping solutions (merge if >70% overlap)
- Name solutions from the buyer's perspective, not internal jargon
- B2B: solutions framed as business outcomes (e.g., "Revenue Optimization")
- B2C: products framed as user benefits (e.g., "Sleep Better")

### Step 2: Group by Persona or Problem Area

Organize solutions by who they serve or what problem they solve:
```
Solutions Hub
├── For Marketing Teams
│   ├── Campaign Analytics
│   └── Content Optimization
├── For Sales Teams
│   ├── Pipeline Management
│   └── Revenue Forecasting
└── For Operations
    ├── Workflow Automation
    └── Resource Planning
```

Grouping strategies:
- **By persona:** "For [Role]" or "For [Industry]" (B2B preferred)
- **By problem:** "Grow Revenue", "Reduce Costs", "Improve Efficiency"
- **By product line:** When solutions are distinct product SKUs

### Step 3: Determine Sub-Solutions

Decide if solutions need feature-level sub-pages:
- If a solution has 4+ distinct features worth targeting keywords for, create sub-pages
- Sub-pages live under their parent solution
- Keep depth to max 2 page levels (solution > feature); URLs stay within 3 segments (`/solutions/[solution]/[feature]/`)

```
/solutions/campaign-analytics/
├── /solutions/campaign-analytics/attribution/
├── /solutions/campaign-analytics/reporting/
└── /solutions/campaign-analytics/ab-testing/
```

### Step 4: Map Cross-Links

Identify natural connections between solutions:
- Complementary solutions (frequently bought/used together)
- Upgrade paths (basic > advanced)
- Shared persona solutions (same buyer, different need)
- Document cross-links for internal linking strategy

### Step 5: Assign URLs

| Business Model | URL Pattern | Example | pageType |
|---------------|-------------|---------|----------|
| B2B | `/solutions/[slug]/` | /solutions/campaign-analytics/ | SOLUTION |
| B2C | `/products/[slug]/` or `/features/[slug]/` | /products/sleep-tracker/ | SOLUTION |
| B2B2C | `/solutions/[slug]/` (partner) + `/products/[slug]/` (consumer) | /solutions/partner-api/ | SOLUTION |
| D2C | `/products/[slug]/` | /products/classic-frame/ | SOLUTION |

Sub-solutions: `/solutions/[parent-slug]/[feature-slug]/` — pageType = SOLUTION (same as parent)

### Keyword Assignment

- Solution pages: `[solution name] software` or `[product name]`
  - Example: "campaign analytics software", "pipeline management tool"
- Sub-solution pages: `[feature name] for [use case]`
  - Example: "marketing attribution for SaaS"
- Use topical authority keywords, not geo-targeted

## Output

Returns:
- Solution hierarchy (3-7 core solutions with optional sub-solutions)
- Persona-to-solution mapping
- Cross-links between solutions
- URL assignments for all solution pages
- pageType assignments
- Keyword targets per page

## Validation

- [ ] 3-7 core solutions identified
- [ ] No overlapping solutions (merged if needed)
- [ ] Solutions grouped by persona or problem area
- [ ] Sub-solutions created only where warranted (4+ features)
- [ ] Cross-links mapped between complementary solutions
- [ ] URLs assigned following business model pattern
- [ ] Keywords assigned per page
- [ ] Max URL depth of 3 segments maintained (e.g. `/solutions/[solution]/[feature]/`)

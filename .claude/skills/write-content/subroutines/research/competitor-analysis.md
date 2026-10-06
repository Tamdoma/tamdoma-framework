# Subroutine: research/competitor-analysis

## Purpose

Research target word counts by analyzing competitor content. Uses WebSearch to find organic results and calculates average word counts per page type.

## When to Use

Invoke during Step 3 (Dispatch) of write-content, after `prep/init-manifest` and before writing content.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `pages_to_write` | array | Yes | Array of page types to research |
| `locations` | array | Yes | Target locations for geo-modified queries |
| `services` | array | No | Services for keyword inference |
| `keywords` | object | No | Target keywords per page (from IA) |
| `competitor_urls` | array | No | Pre-provided competitor URLs (skip WebSearch if provided) |

## Process

### Step 1: Normalize Page Types

Normalize page types for research:
- `homepage`, `about`, `contact` → keep as-is
- `service-*` → `service`
- `location-*` → `location`
- `service-area-*` → `service-area` (use `location` fallback if needed)

### Step 2: Select Keywords

For each page type:
1. Prefer IA keywords if available
2. Else use `keywords` input
3. Else infer from `services` + `locations`

Pick 1-2 representative keywords per page type.

### Step 3: Find Competitors

**If `competitor_urls` provided:** Use directly, skip WebSearch.

**Otherwise:**
1. Use `WebSearch` with geo-modified queries: `[primary keyword] + [location]`
2. Select 3-5 organic results matching the page intent
3. Avoid directories/aggregators when possible

### Step 4: Compute Word Counts

Run competitor analysis script:
```bash
bun .claude/skills/write-content/scripts/competitor-content-metrics.js --urls <url1> <url2> ...
```

Use `summary.avgWordCount` as `target_word_count` for that page type.

### Step 5: Apply Fallback Defaults

If WebSearch/fetch fails or yields unusable data, use fallback defaults:

**Local scope:**

| Page type | Default target words (range) |
|-----------|-------------------------------|
| homepage | 900-1400 |
| service | 800-1300 |
| location | 800-1300 |
| about | 600-1000 |
| contact | 350-700 |

**National scope:**

| Page type | Default target words (range) |
|-----------|-------------------------------|
| homepage | 1000-1600 |
| solution | 1200-2000 |
| industry | 1000-1600 |
| resource (pillar) | 2000-4000 |
| resource (spoke) | 800-1500 |
| case-study | 800-1200 |
| pricing | 600-1000 |
| about | 800-1200 |

**E-commerce scope:**

| Page type | Default target words (range) |
|-----------|-------------------------------|
| homepage | 800-1200 |
| product | 300-800 |
| category | 150-400 |
| buying-guide | 1500-3000 |
| comparison | 1200-2500 |
| functional | 100-300 |

**Note:** Approximate conversion: 1000 tokens ≈ 750 words.

## Output

Returns word count targets per page type:

```yaml
word_count_targets:
  homepage: 1200
  service: 1100
  location: 950
  about: 800
  contact: 500
source: competitor_analysis | fallback
```

## Validation

- [ ] All page types in `pages_to_write` have a target
- [ ] Targets are reasonable (within fallback ranges)
- [ ] Source documented (competitor_analysis or fallback)

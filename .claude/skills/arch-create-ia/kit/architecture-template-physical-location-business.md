---
created: [YYYY-MM-DD]
skill: arch-create-ia
business-type: physical-location-business
status: draft
project: [project-name]
---

# [Business Name] - Site Architecture

## Business Context

| Field | Value |
|-------|-------|
| Type | Physical Location Business |
| Headquarters | [main address] |
| Phone | [phone] |
| Locations | [count] physical locations |

## Legend

| Emoji | Type |
|-------|------|
| 🏠 | HOME (root page only) |
| 📂 | CUSTOM (hub/landing pages, 5-7 max) |
| 📍 | LOCATION (physical location pages) |
| 🔧 | SERVICE / SERVICE-LOCATION |
| 📄 | SECONDARY (utility pages) |

**Line Format:** `[emoji] Page Name | /url | TYPE | pageType | "keyword"`

## Page Hierarchy

```
🏠 Home | / | HOME | CUSTOM | "[primary keyword]"
├── 📂 Locations | /locations | CUSTOM | CUSTOM | -
│   ├── 📍 [Location 1] | /locations/[slug] | LOCATION | LOCATION | "[business] in [city]"
│   └── 📍 [Location 2] | /locations/[slug] | LOCATION | LOCATION | "[business] in [city]"
├── 📂 Services | /services | CUSTOM | CUSTOM | "[services keyword]"
│   └── 🔧 [Service] | /[service-slug] | SERVICE | SERVICE | "[service keyword]"
│       └── 🔧 [Service] in [City] | /[service-slug]/[city-slug] | SERVICE-LOCATION | SERVICE-LOCATION | "[service] [city]"
├── 📂 About | /about | CUSTOM | CUSTOM | -
├── 📂 Contact | /contact | CUSTOM | CUSTOM | -
├── 📄 Privacy Policy | /privacy | SECONDARY | SECONDARY | -
└── 📄 Terms | /terms | SECONDARY | SECONDARY | -
```

## Page Summary

| Template Type | Count | Pages |
|--------------|-------|-------|
| CUSTOM | [n] | [list] |
| LOCATION | [n] | [list] |
| SERVICE | [n] | [list] |
| SERVICE-LOCATION | [n] | [list] |
| SECONDARY | [n] | [list] |
| **Total** | **[n]** | |

## Handoff Notes

- **Completed:** [what was done]
- **Decisions:** [choices made and why]
- **Writer Note:** Location pages should mention surrounding geo areas for wider search reach
- **Open:** [questions or incomplete items]

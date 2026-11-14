---
created: [YYYY-MM-DD]
skill: arch-create-ia
business-type: service-area-business
status: draft
project: [project-name]
---

# [Business Name] - Site Architecture

## Business Context

| Field | Value |
|-------|-------|
| Type | Service Area Business |
| Base Location | [city, state where business is physically located] |
| Phone | [phone] |
| Service Areas | [list of counties/regions] |

## Legend

| Emoji | Type |
|-------|------|
| 🏠 | HOME (root page only) |
| 📂 | CUSTOM (hub/landing pages, 5-7 max) |
| 📍 | SERVICE-AREA (county/region geo-targeted pages) |
| 🔧 | SERVICE / SERVICE-AREA-COMBO |
| 📄 | SECONDARY (utility pages) |

**Line Format:** `[emoji] Page Name | /url | TYPE | pageType | "keyword"`

**Keyword Format:** `[business type] [county] ([base location])`

## Page Hierarchy

```
🏠 Home | / | HOME | CUSTOM | "[primary keyword]"
├── 📂 Service Areas | /service-areas | CUSTOM | CUSTOM | -
│   ├── 📍 [County] | /service-areas/[county-slug] | SERVICE-AREA | SERVICE-AREA | "[business type] [county] ([base])"
│   └── 📍 [County] | /service-areas/[county-slug] | SERVICE-AREA | SERVICE-AREA | "[business type] [county] ([base])"
├── 📂 Services | /services | CUSTOM | CUSTOM | "[services keyword]"
│   └── 🔧 [Service] | /[service-slug] | SERVICE | SERVICE | "[service keyword]"
│       └── 🔧 [Service] [County] | /[service-slug]/[county-slug] | SERVICE-AREA-COMBO | SERVICE-AREA-COMBO | "[service] [county] ([base])"
├── 📂 About | /about | CUSTOM | CUSTOM | -
├── 📂 Contact | /contact | CUSTOM | CUSTOM | -
├── 📄 Privacy Policy | /privacy | SECONDARY | SECONDARY | -
└── 📄 Terms | /terms | SECONDARY | SECONDARY | -
```

## Page Summary

| Template Type | Count | Pages |
|--------------|-------|-------|
| CUSTOM | [n] | [list] |
| SERVICE-AREA | [n] | [list] |
| SERVICE | [n] | [list] |
| SERVICE-AREA-COMBO | [n] | [list] |
| SECONDARY | [n] | [list] |
| **Total** | **[n]** | |

## Handoff Notes

- **Completed:** [what was done]
- **Decisions:** [choices made and why]
- **Base Location:** [where business is physically located]
- **Open:** [questions or incomplete items]

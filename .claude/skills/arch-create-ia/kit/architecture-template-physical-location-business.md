---
created: [YYYY-MM-DD]
skill: arch-create-ia
business-type: PLB
status: draft
project: [project-name]
---

# [Business Name] - Site Architecture

## Legend

| Emoji | Type |
|-------|------|
| 🏠 | HOME (root page only) |
| 📂 | CUSTOM (hub/landing pages, 5-7 max) |
| 📍 | LOCATION (office landing page) / SERVICE-AREA (geo page) |
| 🔧 | SERVICE / SERVICE-LOCATION |
| 📄 | SECONDARY (utility pages) |

**Line Format:** `[emoji] Page Name | /url | TYPE | pageType | "keyword"`

## Page Hierarchy

Offices in different towns. The tree shape follows `mapping/local-pages`.

```
🏠 Home | / | HOME | CUSTOM | "[homepage term]"
├── 📂 Locations | /locations | CUSTOM | CUSTOM | -
│   ├── 📍 [City 1] | /locations/[city-slug] | LOCATION | LOCATION | "[homepage term] [city]"
│   │   └── 📍 [Area] | [landing route]/[area-slug] | SERVICE-AREA | SERVICE-AREA | "[homepage term] [area]"
│   └── 📍 [City 2] | /locations/[city-slug] | LOCATION | LOCATION | "[homepage term] [city]"
├── 📂 Services | /services | CUSTOM | CUSTOM | "[services keyword]"
│   └── 🔧 [Service] | /[service-slug] | SERVICE | SERVICE | "[service query]"
│       └── 🔧 [Service] in [City] | /[service-slug]/[city-slug] | SERVICE-LOCATION | SERVICE-LOCATION | "[head term] [city]"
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
| SERVICE-AREA | [n] | [list] |
| SERVICE | [n] | [list] |
| SERVICE-LOCATION | [n] | [list] |
| SECONDARY | [n] | [list] |
| **Total** | **[n]** | |

## Page Details

| Page | URL | Sections |
|------|-----|----------|
| [Page] | [/url] | [sections] |

## Handoff Notes

### Decisions

- [every merge with its reason; kept live URLs; the homepage/offering keyword choice]

### Open

- [unread pages with reasons; title suggestions; geo pages; refused areas; recorded-fact conflicts]

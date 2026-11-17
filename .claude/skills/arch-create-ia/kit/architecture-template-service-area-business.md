---
created: [YYYY-MM-DD]
skill: arch-create-ia
business-type: SAB
status: draft
project: [project-name]
---

# [Business Name] - Site Architecture

## Legend

| Emoji | Type |
|-------|------|
| 🏠 | HOME (root page only) |
| 📂 | CUSTOM (hub/landing pages, 5-7 max) |
| 📍 | SERVICE-AREA (geo page) |
| 🔧 | SERVICE-LOCATION (service in the office city) |
| 📄 | SECONDARY (utility pages) |

**Line Format:** `[emoji] Page Name | /url | TYPE | pageType | "keyword"`

## Page Hierarchy

One office city: the homepage is the office landing page. The tree shape follows `mapping/local-pages`.

```
🏠 Home | / | HOME | CUSTOM | "[homepage term]"
├── 📍 [Area] | /locations/[office]/[area-slug] | SERVICE-AREA | SERVICE-AREA | "[homepage term] [area]"
├── 📂 Services | /services | CUSTOM | CUSTOM | "[services keyword]"
│   └── 🔧 [Service] | /[service-slug] | SERVICE-LOCATION | SERVICE-LOCATION | "[head term] [city]"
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
| SERVICE-LOCATION | [n] | [list] |
| SECONDARY | [n] | [list] |
| **Total** | **[n]** | |

## Page Details

| Page | URL | Sections |
|------|-----|----------|
| [Page] | [/url] | [sections] |

## Handoff Notes

### Decisions

- [every merge with its reason; kept live URLs]

### Open

- [unread pages with reasons; title suggestions; geo pages; refused areas; recorded-fact conflicts]

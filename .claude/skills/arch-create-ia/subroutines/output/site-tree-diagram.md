# Subroutine: output/site-tree-diagram

## Purpose

Build complete ASCII site tree diagram for IA deliverable. Supports all scopes.

## When to Use

Invoke during Common Steps (Step 4) of any IA process scope.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `pages` | array | Yes | All pages with URLs and types |
| `scope` | string | Yes | LOCAL, NATIONAL, or ECOMMERCE |
| `business_type` | string | Conditional | PLB or SAB (required if scope=LOCAL) |

## Process

### Format Specification

```
[emoji] Page Name | /url/ | TYPE | pageType | "target keyword"
```

### Emoji Legend (All Scopes)

| Emoji | Type(s) | Scope |
|-------|---------|-------|
| 🏠 | HOME | All — only for home page (root "/") |
| 📂 | CUSTOM | All — hub/landing pages |
| 📍 | LOCATION, SERVICE-AREA | Local — geo-targeted pages |
| 🔧 | SERVICE, SERVICE-LOCATION, SERVICE-AREA-COMBO | Local — service pages |
| 💡 | SOLUTION | National — solution/product offering pages |
| 🏭 | INDUSTRY | National — industry vertical pages |
| 📚 | RESOURCE | National — blog, guides, whitepapers |
| 🛒 | PRODUCT | E-commerce — individual product pages |
| 📦 | CATEGORY | E-commerce — department/category pages |
| 🏷️ | COLLECTION | E-commerce — curated/brand collection pages |
| 📖 | BUYING-GUIDE | E-commerce — buying guides |
| ⚖️ | COMPARISON | E-commerce — comparison pages |
| ⚙️ | FUNCTIONAL | E-commerce — cart, checkout, account |
| 📄 | SECONDARY | All — about, contact, privacy, terms |

### Tree Structure Rules

- Use `├──` for intermediate child nodes
- Use `└──` for last child node
- Use `│` for vertical continuation lines
- Indent child nodes with proper spacing
- All pages at same depth should align vertically

### Local SAB Example

```
🏠 Home | / | HOME | CUSTOM | "emergency plumber denver"
├── 📂 Service Areas | /service-areas/ | CUSTOM | CUSTOM | "plumbing service areas"
│   ├── 📍 Denver Metro | /service-areas/denver-metro/ | SERVICE-AREA | SERVICE-AREA | "plumber denver metro"
│   └── 📍 Boulder County | /service-areas/boulder-county/ | SERVICE-AREA | SERVICE-AREA | "plumber boulder county"
├── 📂 Services | /services/ | CUSTOM | CUSTOM | "plumbing services denver"
│   ├── 🔧 Drain Cleaning | /services/drain-cleaning/ | SERVICE | SERVICE | "drain cleaning denver"
│   └── 🔧 Water Heater Repair | /services/water-heater-repair/ | SERVICE | SERVICE | "water heater repair"
├── 📄 About | /about/ | CUSTOM | CUSTOM | "about us"
├── 📄 Contact | /contact/ | CUSTOM | CUSTOM | "contact plumber"
├── 📄 Privacy Policy | /privacy/ | SECONDARY | SECONDARY | "privacy policy"
└── 📄 Terms of Service | /terms/ | SECONDARY | SECONDARY | "terms of service"
```

### Local PLB Example

```
🏠 Home | / | HOME | CUSTOM | "med spa new jersey"
├── 📂 Locations | /locations/ | CUSTOM | CUSTOM | "med spa locations"
│   ├── 📍 Summit NJ | /locations/summit-nj/ | LOCATION | LOCATION | "med spa summit nj"
│   └── 📍 Morristown NJ | /locations/morristown-nj/ | LOCATION | LOCATION | "med spa morristown nj"
├── 📂 Services | /services/ | CUSTOM | CUSTOM | "med spa services"
│   ├── 🔧 Botox | /services/botox/ | SERVICE | SERVICE | "botox treatments"
│   └── 🔧 Laser Hair Removal | /services/laser-hair-removal/ | SERVICE | SERVICE | "laser hair removal"
├── 📄 About | /about/ | CUSTOM | CUSTOM | "about us"
├── 📄 Contact | /contact/ | CUSTOM | CUSTOM | "contact us"
├── 📄 Privacy Policy | /privacy/ | SECONDARY | SECONDARY | "privacy policy"
└── 📄 Terms of Service | /terms/ | SECONDARY | SECONDARY | "terms of service"
```

### National B2B Example

```
🏠 Home | / | HOME | CUSTOM | "project management software"
├── 📂 Solutions | /solutions/ | CUSTOM | CUSTOM | "project management solutions"
│   ├── 💡 Team Collaboration | /solutions/team-collaboration/ | SOLUTION | SOLUTION | "team collaboration software"
│   ├── 💡 Resource Planning | /solutions/resource-planning/ | SOLUTION | SOLUTION | "resource planning tool"
│   └── 💡 Time Tracking | /solutions/time-tracking/ | SOLUTION | SOLUTION | "time tracking software"
├── 📂 Industries | /industries/ | CUSTOM | CUSTOM | "industries we serve"
│   ├── 🏭 Healthcare | /industries/healthcare/ | INDUSTRY | INDUSTRY | "project management for healthcare"
│   └── 🏭 Construction | /industries/construction/ | INDUSTRY | INDUSTRY | "project management for construction"
├── 📂 Resources | /resources/ | CUSTOM | CUSTOM | "project management resources"
│   ├── 📚 Productivity Guide | /resources/productivity/ | RESOURCE | RESOURCE | "team productivity guide"
│   │   ├── 📚 Remote Work Tips | /resources/productivity/remote-work/ | RESOURCE | RESOURCE | "remote work productivity tips"
│   │   └── 📚 Meeting Best Practices | /resources/productivity/meetings/ | RESOURCE | RESOURCE | "effective meeting practices"
│   └── 📚 Case Study: Acme Corp | /case-studies/acme-corp/ | RESOURCE | RESOURCE | "Acme Corp case study"
├── 📂 Pricing | /pricing/ | CUSTOM | CUSTOM | "pricing plans"
├── 📄 About | /about/ | CUSTOM | CUSTOM | "about us"
├── 📄 Contact | /contact/ | SECONDARY | SECONDARY | "contact sales"
├── 📄 Privacy Policy | /privacy/ | SECONDARY | SECONDARY | -
└── 📄 Terms of Service | /terms/ | SECONDARY | SECONDARY | -
```

### E-commerce Example

```
🏠 Home | / | HOME | CUSTOM | "outdoor gear shop"
├── 📂 Shop | /shop/ | CUSTOM | CUSTOM | "shop outdoor gear"
│   ├── 📦 Camping | /shop/camping/ | CATEGORY | CATEGORY | "camping gear"
│   │   ├── 📦 Tents | /shop/camping/tents/ | CATEGORY | CATEGORY | "camping tents"
│   │   └── 📦 Sleeping Bags | /shop/camping/sleeping-bags/ | CATEGORY | CATEGORY | "sleeping bags"
│   └── 📦 Hiking | /shop/hiking/ | CATEGORY | CATEGORY | "hiking gear"
│       └── 📦 Backpacks | /shop/hiking/backpacks/ | CATEGORY | CATEGORY | "hiking backpacks"
├── 🛒 Ultralight Tent Pro | /products/ultralight-tent-pro/ | PRODUCT | PRODUCT | "ultralight tent pro"
├── 📂 Collections | /collections/ | CUSTOM | CUSTOM | "gear collections"
│   └── 🏷️ Summer Essentials | /collections/summer-essentials/ | COLLECTION | COLLECTION | "summer camping essentials"
├── 📂 Guides | /guides/ | CUSTOM | CUSTOM | "buying guides"
│   ├── 📖 Best Tents for Backpacking | /guides/best-tents-backpacking/ | BUYING-GUIDE | BUYING-GUIDE | "best tents for backpacking"
│   └── ⚖️ REI vs North Face Tents | /compare/rei-vs-north-face-tents/ | COMPARISON | COMPARISON | "REI vs North Face tents"
├── ⚙️ Cart | /cart/ | FUNCTIONAL | FUNCTIONAL | -
├── ⚙️ Checkout | /checkout/ | FUNCTIONAL | FUNCTIONAL | -
├── ⚙️ Account | /account/ | FUNCTIONAL | FUNCTIONAL | -
├── 📄 About | /about/ | CUSTOM | CUSTOM | "about us"
├── 📄 Shipping | /shipping/ | SECONDARY | SECONDARY | "shipping policy"
├── 📄 Returns | /returns/ | SECONDARY | SECONDARY | "returns policy"
├── 📄 Privacy Policy | /privacy/ | SECONDARY | SECONDARY | -
└── 📄 Terms of Service | /terms/ | SECONDARY | SECONDARY | -
```

### Generation Algorithm

```javascript
function buildTree(pages, scope) {
  const root = pages.find(p => p.url === '/');
  const tree = [formatNode(root, scope)];

  const hubs = pages.filter(p => p.type === 'CUSTOM' && p.url !== '/');
  for (const hub of hubs) {
    const children = pages.filter(p => p.url.startsWith(hub.url) && p !== hub);
    tree.push(formatBranch(hub, children, scope));
  }

  // Standalone pages (products in flat URL mode, functional, secondary)
  const standalone = pages.filter(p =>
    !['CUSTOM', 'HOME'].includes(p.type) &&
    !hubs.some(h => p.url.startsWith(h.url))
  );
  for (const page of standalone) {
    tree.push(formatNode(page, scope));
  }

  return tree.join('\n');
}
```

## Output

Returns complete ASCII tree diagram string.

## Validation

- [ ] Tree diagram included in deliverable
- [ ] Correct emojis used per type and scope
- [ ] Home page uses 🏠 with HOME type
- [ ] All five columns present: Name | URL | TYPE | pageType | Keyword
- [ ] Tree shows full hierarchy with proper indentation
- [ ] └── used for last children
- [ ] National: 💡/🏭/📚 emojis used correctly
- [ ] E-commerce: 🛒/📦/🏷️/📖/⚖️/⚙️ emojis used correctly

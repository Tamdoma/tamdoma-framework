---
created: 2026-11-25
skill: test-audit-technical-seo
mode: planning
version: 2.2.1
project: buffalo
business_type: PLB
business_schema_type: HomeAndConstructionBusiness
status: complete
---

# Schema Recommendations: buffalo

> Schema patterns defined in `subroutines/planning/schema-recommendation.md`. See that file for the authoritative templates.

## Overview

This document provides JSON-LD structured data recommendations for each template type. Every page includes the organization entity alongside page-specific schemas in a single `@graph` array, so all `@id` references resolve on the same page.

**Business Type:** PLB (`buffalo-ny` office, `office_type: plb`)
**Business Schema Type:** `HomeAndConstructionBusiness` (from the handoff; Schema.org has no pest-control subtype)
**Page Plan:** /.spec/workspaces/website/deliverables/architecture/ia/page-plan.yaml
**Wireframes:** /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/

| Template | Routes | Organization rendering | Geo |
|----------|--------|------------------------|-----|
| HOME | 1 | full | Buffalo office coordinates |
| LOCATION | 1 | branch + inlined parentOrganization | Buffalo office coordinates |
| SERVICE | 12 | compact | Buffalo office coordinates |
| SERVICE-LOCATION | 12 | compact | Buffalo office coordinates |
| SERVICE-AREA | 16 | compact | none (SERVICE-AREA carries no geo) |

The organization entity carries the Buffalo office address (`locations/buffalo-ny/info.md`). Its coordinates in `facts/office-coordinates.yaml` are `42.8754464, -78.8559144`, so every geo-bearing route binds its base template and no `-NO-GEO` variant is needed.

---

## Self-Contained Schema Pattern

Google processes structured data page by page and cannot resolve cross-page `@id` references. Each page includes the organization entity alongside page-specific schemas. The `@id` stays `[Home_URL]#organization` on every page. Only the property depth varies: full on HOME, compact elsewhere.

---

## Schema by Template Type

### HOME Template

**Schema Type:** HomeAndConstructionBusiness (full) + WebPage in `@graph`

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "HomeAndConstructionBusiness",
      "@id": "[Home_URL]#organization",
      "name": "[Business Name]",
      "description": "[Business description]",
      "url": "[Home_URL]",
      "telephone": "[Phone]",
      "email": "[Email]",
      "address": {
        "@type": "PostalAddress",
        "streetAddress": "[Street]",
        "addressLocality": "[City]",
        "addressRegion": "[State]",
        "postalCode": "[ZIP]",
        "addressCountry": "US"
      },
      "geo": {
        "@type": "GeoCoordinates",
        "latitude": "[LAT]",
        "longitude": "[LONG]"
      },
      "openingHoursSpecification": [
        {
          "@type": "OpeningHoursSpecification",
          "dayOfWeek": [
            "Monday",
            "Tuesday",
            "Wednesday",
            "Thursday",
            "Friday"
          ],
          "opens": "[Opens]",
          "closes": "[Closes]"
        }
      ],
      "sameAs": [
        "[Facebook_URL]",
        "[Instagram_URL]"
      ],
      "priceRange": "[Price Range]",
      "logo": {
        "@type": "ImageObject",
        "url": "[Logo_URL]"
      }
    },
    {
      "@type": "WebPage",
      "@id": "[Home_URL]#webpage",
      "url": "[Home_URL]",
      "mainEntity": {
        "@id": "[Home_URL]#organization"
      }
    }
  ]
}
```

---

### LOCATION Template

**Schema Type:** HomeAndConstructionBusiness (branch) + inlined parentOrganization + WebPage in `@graph`

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "HomeAndConstructionBusiness",
      "@id": "[Location_URL]#location",
      "name": "[Business Name] - [Location]",
      "url": "[Location_URL]",
      "parentOrganization": {
        "@type": "HomeAndConstructionBusiness",
        "@id": "[Home_URL]#organization",
        "name": "[Business Name]",
        "url": "[Home_URL]",
        "telephone": "[Phone]"
      },
      "address": {
        "@type": "PostalAddress",
        "streetAddress": "[Street]",
        "addressLocality": "[City]",
        "addressRegion": "[State]",
        "postalCode": "[ZIP]"
      },
      "geo": {
        "@type": "GeoCoordinates",
        "latitude": "[LAT]",
        "longitude": "[LONG]"
      }
    },
    {
      "@type": "WebPage",
      "@id": "[Location_URL]#webpage",
      "mainEntity": {
        "@id": "[Location_URL]#location"
      }
    }
  ]
}
```

---

### SERVICE Template

**Schema Type:** HomeAndConstructionBusiness (compact) + Service with `areaServed` City in `@graph`

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "HomeAndConstructionBusiness",
      "@id": "[Home_URL]#organization",
      "name": "[Business Name]",
      "url": "[Home_URL]",
      "telephone": "[Phone]",
      "address": {
        "@type": "PostalAddress",
        "streetAddress": "[Street]",
        "addressLocality": "[City]",
        "addressRegion": "[State]",
        "postalCode": "[ZIP]"
      },
      "geo": {
        "@type": "GeoCoordinates",
        "latitude": "[LAT]",
        "longitude": "[LONG]"
      }
    },
    {
      "@type": "Service",
      "@id": "[Service_URL]#service",
      "name": "[Service Name]",
      "provider": {
        "@id": "[Home_URL]#organization"
      },
      "areaServed": {
        "@type": "City",
        "name": "[Area Name]"
      },
      "description": "[15-20 word declarative description]"
    }
  ]
}
```

SERVICE-LOCATION uses the same graph. Its routes set `area-name` to `Buffalo`.

---

### SERVICE-AREA Template

**Schema Type:** HomeAndConstructionBusiness (compact, no geo) + Service with `areaServed` AdministrativeArea in `@graph`

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "HomeAndConstructionBusiness",
      "@id": "[Home_URL]#organization",
      "name": "[Business Name]",
      "url": "[Home_URL]",
      "telephone": "[Phone]",
      "address": {
        "@type": "PostalAddress",
        "streetAddress": "[Street]",
        "addressLocality": "[City]",
        "addressRegion": "[State]",
        "postalCode": "[ZIP]"
      }
    },
    {
      "@type": "Service",
      "@id": "[Service_URL]#service",
      "name": "[Service Name]",
      "provider": {
        "@id": "[Home_URL]#organization"
      },
      "areaServed": {
        "@type": "AdministrativeArea",
        "name": "[Area Name]"
      },
      "description": "[15-20 word declarative description]"
    }
  ]
}
```

The 16 geo-area routes under `/locations/buffalo-ny/` carry `template_type: SERVICE-AREA` in their wireframe views, so they bind this template even though their office is PLB.

---

### Unbound Templates

SERVICE-AREA-COMBO, CUSTOM, SECONDARY-ABOUT and SECONDARY-CONTACT are declared in the machine plan as the subroutine documents them. No page-plan route binds them.

---

## Machine Plan

The block below is the only machine-read region of this document. Route tokens carry the values the business records already give: `lat`/`long` from `facts/office-coordinates.yaml`, `service-name` from each `services/*.md` record, `area-name` from the page plan, and `location` for the Buffalo office.

<!-- schema-plan:v1 -->
```json
{
  "plan_format": "schema-plan/v1",
  "scope": "local",
  "producer_revision": "schema-recommendation@1.0.4",
  "tokens": [
    "home-url",
    "business-name",
    "business-description",
    "phone",
    "email",
    "street",
    "city",
    "state",
    "zip",
    "lat",
    "long",
    "opens",
    "closes",
    "facebook-url",
    "instagram-url",
    "price-range",
    "logo-url",
    "location-url",
    "location",
    "service-url",
    "service-name",
    "area-name",
    "area-name-1",
    "area-name-2",
    "15-20-word-declarative-description",
    "current-url"
  ],
  "templates": {
    "HOME": {
      "graph": [
        {
          "@type": "HomeAndConstructionBusiness",
          "@id": "[Home_URL]#organization",
          "name": "[Business Name]",
          "description": "[Business description]",
          "url": "[Home_URL]",
          "telephone": "[Phone]",
          "email": "[Email]",
          "address": {
            "@type": "PostalAddress",
            "streetAddress": "[Street]",
            "addressLocality": "[City]",
            "addressRegion": "[State]",
            "postalCode": "[ZIP]",
            "addressCountry": "US"
          },
          "geo": {
            "@type": "GeoCoordinates",
            "latitude": "[LAT]",
            "longitude": "[LONG]"
          },
          "openingHoursSpecification": [
            {
              "@type": "OpeningHoursSpecification",
              "dayOfWeek": [
                "Monday",
                "Tuesday",
                "Wednesday",
                "Thursday",
                "Friday"
              ],
              "opens": "[Opens]",
              "closes": "[Closes]"
            }
          ],
          "sameAs": [
            "[Facebook_URL]",
            "[Instagram_URL]"
          ],
          "priceRange": "[Price Range]",
          "logo": {
            "@type": "ImageObject",
            "url": "[Logo_URL]"
          }
        },
        {
          "@type": "WebPage",
          "@id": "[Home_URL]#webpage",
          "url": "[Home_URL]",
          "mainEntity": {
            "@id": "[Home_URL]#organization"
          }
        }
      ]
    },
    "LOCATION": {
      "graph": [
        {
          "@type": "HomeAndConstructionBusiness",
          "@id": "[Location_URL]#location",
          "name": "[Business Name] - [Location]",
          "url": "[Location_URL]",
          "parentOrganization": {
            "@type": "HomeAndConstructionBusiness",
            "@id": "[Home_URL]#organization",
            "name": "[Business Name]",
            "url": "[Home_URL]",
            "telephone": "[Phone]"
          },
          "address": {
            "@type": "PostalAddress",
            "streetAddress": "[Street]",
            "addressLocality": "[City]",
            "addressRegion": "[State]",
            "postalCode": "[ZIP]"
          },
          "geo": {
            "@type": "GeoCoordinates",
            "latitude": "[LAT]",
            "longitude": "[LONG]"
          }
        },
        {
          "@type": "WebPage",
          "@id": "[Location_URL]#webpage",
          "mainEntity": {
            "@id": "[Location_URL]#location"
          }
        }
      ]
    },
    "SERVICE": {
      "graph": [
        {
          "@type": "HomeAndConstructionBusiness",
          "@id": "[Home_URL]#organization",
          "name": "[Business Name]",
          "url": "[Home_URL]",
          "telephone": "[Phone]",
          "address": {
            "@type": "PostalAddress",
            "streetAddress": "[Street]",
            "addressLocality": "[City]",
            "addressRegion": "[State]",
            "postalCode": "[ZIP]"
          },
          "geo": {
            "@type": "GeoCoordinates",
            "latitude": "[LAT]",
            "longitude": "[LONG]"
          }
        },
        {
          "@type": "Service",
          "@id": "[Service_URL]#service",
          "name": "[Service Name]",
          "provider": {
            "@id": "[Home_URL]#organization"
          },
          "areaServed": {
            "@type": "City",
            "name": "[Area Name]"
          },
          "description": "[15-20 word declarative description]"
        }
      ]
    },
    "SERVICE-LOCATION": {
      "graph": [
        {
          "@type": "HomeAndConstructionBusiness",
          "@id": "[Home_URL]#organization",
          "name": "[Business Name]",
          "url": "[Home_URL]",
          "telephone": "[Phone]",
          "address": {
            "@type": "PostalAddress",
            "streetAddress": "[Street]",
            "addressLocality": "[City]",
            "addressRegion": "[State]",
            "postalCode": "[ZIP]"
          },
          "geo": {
            "@type": "GeoCoordinates",
            "latitude": "[LAT]",
            "longitude": "[LONG]"
          }
        },
        {
          "@type": "Service",
          "@id": "[Service_URL]#service",
          "name": "[Service Name]",
          "provider": {
            "@id": "[Home_URL]#organization"
          },
          "areaServed": {
            "@type": "City",
            "name": "[Area Name]"
          },
          "description": "[15-20 word declarative description]"
        }
      ]
    },
    "SERVICE-AREA": {
      "graph": [
        {
          "@type": "HomeAndConstructionBusiness",
          "@id": "[Home_URL]#organization",
          "name": "[Business Name]",
          "url": "[Home_URL]",
          "telephone": "[Phone]",
          "address": {
            "@type": "PostalAddress",
            "streetAddress": "[Street]",
            "addressLocality": "[City]",
            "addressRegion": "[State]",
            "postalCode": "[ZIP]"
          }
        },
        {
          "@type": "Service",
          "@id": "[Service_URL]#service",
          "name": "[Service Name]",
          "provider": {
            "@id": "[Home_URL]#organization"
          },
          "areaServed": {
            "@type": "AdministrativeArea",
            "name": "[Area Name]"
          },
          "description": "[15-20 word declarative description]"
        }
      ]
    },
    "SERVICE-AREA-COMBO": {
      "graph": [
        {
          "@type": "HomeAndConstructionBusiness",
          "@id": "[Home_URL]#organization",
          "name": "[Business Name]",
          "url": "[Home_URL]",
          "telephone": "[Phone]",
          "address": {
            "@type": "PostalAddress",
            "streetAddress": "[Street]",
            "addressLocality": "[City]",
            "addressRegion": "[State]",
            "postalCode": "[ZIP]"
          }
        },
        {
          "@type": "Service",
          "@id": "[Service_URL]#service",
          "name": "[Service Name]",
          "provider": {
            "@id": "[Home_URL]#organization"
          },
          "areaServed": [
            {
              "@type": "AdministrativeArea",
              "name": "[Area Name 1]"
            },
            {
              "@type": "AdministrativeArea",
              "name": "[Area Name 2]"
            }
          ],
          "description": "[15-20 word declarative description]"
        }
      ]
    },
    "CUSTOM": {
      "graph": [
        {
          "@type": "HomeAndConstructionBusiness",
          "@id": "[Home_URL]#organization",
          "name": "[Business Name]",
          "url": "[Home_URL]",
          "telephone": "[Phone]",
          "address": {
            "@type": "PostalAddress",
            "streetAddress": "[Street]",
            "addressLocality": "[City]",
            "addressRegion": "[State]",
            "postalCode": "[ZIP]"
          },
          "geo": {
            "@type": "GeoCoordinates",
            "latitude": "[LAT]",
            "longitude": "[LONG]"
          }
        },
        {
          "@type": "WebPage",
          "@id": "[Current_URL]#webpage",
          "url": "[Current_URL]",
          "mainEntity": {
            "@id": "[Home_URL]#organization"
          }
        }
      ]
    },
    "SECONDARY-ABOUT": {
      "graph": [
        {
          "@type": "HomeAndConstructionBusiness",
          "@id": "[Home_URL]#organization",
          "name": "[Business Name]",
          "url": "[Home_URL]",
          "telephone": "[Phone]",
          "address": {
            "@type": "PostalAddress",
            "streetAddress": "[Street]",
            "addressLocality": "[City]",
            "addressRegion": "[State]",
            "postalCode": "[ZIP]"
          },
          "geo": {
            "@type": "GeoCoordinates",
            "latitude": "[LAT]",
            "longitude": "[LONG]"
          }
        },
        {
          "@type": "AboutPage",
          "@id": "[Current_URL]#webpage",
          "url": "[Current_URL]",
          "mainEntity": {
            "@id": "[Home_URL]#organization"
          }
        }
      ]
    },
    "SECONDARY-CONTACT": {
      "graph": [
        {
          "@type": "HomeAndConstructionBusiness",
          "@id": "[Home_URL]#organization",
          "name": "[Business Name]",
          "url": "[Home_URL]",
          "telephone": "[Phone]",
          "address": {
            "@type": "PostalAddress",
            "streetAddress": "[Street]",
            "addressLocality": "[City]",
            "addressRegion": "[State]",
            "postalCode": "[ZIP]"
          },
          "geo": {
            "@type": "GeoCoordinates",
            "latitude": "[LAT]",
            "longitude": "[LONG]"
          }
        },
        {
          "@type": "ContactPage",
          "@id": "[Current_URL]#webpage",
          "url": "[Current_URL]",
          "mainEntity": {
            "@id": "[Home_URL]#organization"
          }
        }
      ]
    }
  },
  "routes": {
    "/": {
      "template": "HOME",
      "tokens": {
        "lat": "42.8754464",
        "long": "-78.8559144"
      }
    },
    "/locations/buffalo-ny": {
      "template": "LOCATION",
      "tokens": {
        "lat": "42.8754464",
        "long": "-78.8559144",
        "location": "Buffalo"
      }
    },
    "/locations/buffalo-ny/alden": {
      "template": "SERVICE-AREA",
      "tokens": {
        "service-name": "Pest Control",
        "area-name": "Alden"
      }
    },
    "/locations/buffalo-ny/amherst": {
      "template": "SERVICE-AREA",
      "tokens": {
        "service-name": "Pest Control",
        "area-name": "Amherst"
      }
    },
    "/locations/buffalo-ny/cheektowaga": {
      "template": "SERVICE-AREA",
      "tokens": {
        "service-name": "Pest Control",
        "area-name": "Cheektowaga"
      }
    },
    "/locations/buffalo-ny/clarence": {
      "template": "SERVICE-AREA",
      "tokens": {
        "service-name": "Pest Control",
        "area-name": "Clarence"
      }
    },
    "/locations/buffalo-ny/depew": {
      "template": "SERVICE-AREA",
      "tokens": {
        "service-name": "Pest Control",
        "area-name": "Depew"
      }
    },
    "/locations/buffalo-ny/east-aurora": {
      "template": "SERVICE-AREA",
      "tokens": {
        "service-name": "Pest Control",
        "area-name": "East Aurora"
      }
    },
    "/locations/buffalo-ny/eden": {
      "template": "SERVICE-AREA",
      "tokens": {
        "service-name": "Pest Control",
        "area-name": "Eden"
      }
    },
    "/locations/buffalo-ny/hamburg": {
      "template": "SERVICE-AREA",
      "tokens": {
        "service-name": "Pest Control",
        "area-name": "Hamburg"
      }
    },
    "/locations/buffalo-ny/kaisertown": {
      "template": "SERVICE-AREA",
      "tokens": {
        "service-name": "Pest Control",
        "area-name": "Kaisertown"
      }
    },
    "/locations/buffalo-ny/kenmore": {
      "template": "SERVICE-AREA",
      "tokens": {
        "service-name": "Pest Control",
        "area-name": "Kenmore"
      }
    },
    "/locations/buffalo-ny/lackawanna": {
      "template": "SERVICE-AREA",
      "tokens": {
        "service-name": "Pest Control",
        "area-name": "Lackawanna"
      }
    },
    "/locations/buffalo-ny/lancaster": {
      "template": "SERVICE-AREA",
      "tokens": {
        "service-name": "Pest Control",
        "area-name": "Lancaster"
      }
    },
    "/locations/buffalo-ny/north-buffalo": {
      "template": "SERVICE-AREA",
      "tokens": {
        "service-name": "Pest Control",
        "area-name": "North Buffalo"
      }
    },
    "/locations/buffalo-ny/orchard-park": {
      "template": "SERVICE-AREA",
      "tokens": {
        "service-name": "Pest Control",
        "area-name": "Orchard Park"
      }
    },
    "/locations/buffalo-ny/west-seneca": {
      "template": "SERVICE-AREA",
      "tokens": {
        "service-name": "Pest Control",
        "area-name": "West Seneca"
      }
    },
    "/locations/buffalo-ny/williamsville": {
      "template": "SERVICE-AREA",
      "tokens": {
        "service-name": "Pest Control",
        "area-name": "Williamsville"
      }
    },
    "/bed-bugs": {
      "template": "SERVICE",
      "tokens": {
        "lat": "42.8754464",
        "long": "-78.8559144",
        "service-name": "Bed Bug Exterminator"
      }
    },
    "/bed-bugs/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "lat": "42.8754464",
        "long": "-78.8559144",
        "service-name": "Bed Bug Exterminator",
        "area-name": "Buffalo"
      }
    },
    "/rodents": {
      "template": "SERVICE",
      "tokens": {
        "lat": "42.8754464",
        "long": "-78.8559144",
        "service-name": "Rodent Control"
      }
    },
    "/rodents/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "lat": "42.8754464",
        "long": "-78.8559144",
        "service-name": "Rodent Control",
        "area-name": "Buffalo"
      }
    },
    "/ants": {
      "template": "SERVICE",
      "tokens": {
        "lat": "42.8754464",
        "long": "-78.8559144",
        "service-name": "Ant Control"
      }
    },
    "/ants/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "lat": "42.8754464",
        "long": "-78.8559144",
        "service-name": "Ant Control",
        "area-name": "Buffalo"
      }
    },
    "/bees": {
      "template": "SERVICE",
      "tokens": {
        "lat": "42.8754464",
        "long": "-78.8559144",
        "service-name": "Bee Removal"
      }
    },
    "/bees/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "lat": "42.8754464",
        "long": "-78.8559144",
        "service-name": "Bee Removal",
        "area-name": "Buffalo"
      }
    },
    "/cockroaches": {
      "template": "SERVICE",
      "tokens": {
        "lat": "42.8754464",
        "long": "-78.8559144",
        "service-name": "Cockroach Exterminator"
      }
    },
    "/cockroaches/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "lat": "42.8754464",
        "long": "-78.8559144",
        "service-name": "Cockroach Exterminator",
        "area-name": "Buffalo"
      }
    },
    "/wasps": {
      "template": "SERVICE",
      "tokens": {
        "lat": "42.8754464",
        "long": "-78.8559144",
        "service-name": "Wasp Removal"
      }
    },
    "/wasps/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "lat": "42.8754464",
        "long": "-78.8559144",
        "service-name": "Wasp Removal",
        "area-name": "Buffalo"
      }
    },
    "/mice": {
      "template": "SERVICE",
      "tokens": {
        "lat": "42.8754464",
        "long": "-78.8559144",
        "service-name": "Mouse Control"
      }
    },
    "/mice/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "lat": "42.8754464",
        "long": "-78.8559144",
        "service-name": "Mouse Control",
        "area-name": "Buffalo"
      }
    },
    "/mosquitoes": {
      "template": "SERVICE",
      "tokens": {
        "lat": "42.8754464",
        "long": "-78.8559144",
        "service-name": "Mosquito Exterminator"
      }
    },
    "/mosquitoes/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "lat": "42.8754464",
        "long": "-78.8559144",
        "service-name": "Mosquito Exterminator",
        "area-name": "Buffalo"
      }
    },
    "/rats": {
      "template": "SERVICE",
      "tokens": {
        "lat": "42.8754464",
        "long": "-78.8559144",
        "service-name": "Rat Exterminator"
      }
    },
    "/rats/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "lat": "42.8754464",
        "long": "-78.8559144",
        "service-name": "Rat Exterminator",
        "area-name": "Buffalo"
      }
    },
    "/fleas": {
      "template": "SERVICE",
      "tokens": {
        "lat": "42.8754464",
        "long": "-78.8559144",
        "service-name": "Flea Exterminator"
      }
    },
    "/fleas/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "lat": "42.8754464",
        "long": "-78.8559144",
        "service-name": "Flea Exterminator",
        "area-name": "Buffalo"
      }
    },
    "/flies": {
      "template": "SERVICE",
      "tokens": {
        "lat": "42.8754464",
        "long": "-78.8559144",
        "service-name": "Fly Exterminator"
      }
    },
    "/flies/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "lat": "42.8754464",
        "long": "-78.8559144",
        "service-name": "Fly Exterminator",
        "area-name": "Buffalo"
      }
    },
    "/ticks": {
      "template": "SERVICE",
      "tokens": {
        "lat": "42.8754464",
        "long": "-78.8559144",
        "service-name": "Tick Exterminator"
      }
    },
    "/ticks/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "lat": "42.8754464",
        "long": "-78.8559144",
        "service-name": "Tick Exterminator",
        "area-name": "Buffalo"
      }
    }
  }
}
```

---

## Schema Sources

<!-- schema-sources:v1 -->
```json
{
  "routes": {
    "/": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Home_URL]#webpage": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny": {
      "[Location_URL]#location": {
        "section": "location-details"
      },
      "[Location_URL]#webpage": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/alden": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "fact": "locations/buffalo-ny/geo-areas.md"
      }
    },
    "/locations/buffalo-ny/amherst": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "fact": "locations/buffalo-ny/geo-areas.md"
      }
    },
    "/locations/buffalo-ny/cheektowaga": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "fact": "locations/buffalo-ny/geo-areas.md"
      }
    },
    "/locations/buffalo-ny/clarence": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "fact": "locations/buffalo-ny/geo-areas.md"
      }
    },
    "/locations/buffalo-ny/depew": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "fact": "locations/buffalo-ny/geo-areas.md"
      }
    },
    "/locations/buffalo-ny/east-aurora": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "fact": "locations/buffalo-ny/geo-areas.md"
      }
    },
    "/locations/buffalo-ny/eden": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "fact": "locations/buffalo-ny/geo-areas.md"
      }
    },
    "/locations/buffalo-ny/hamburg": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "fact": "locations/buffalo-ny/geo-areas.md"
      }
    },
    "/locations/buffalo-ny/kaisertown": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "fact": "locations/buffalo-ny/geo-areas.md"
      }
    },
    "/locations/buffalo-ny/kenmore": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "fact": "locations/buffalo-ny/geo-areas.md"
      }
    },
    "/locations/buffalo-ny/lackawanna": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "fact": "locations/buffalo-ny/geo-areas.md"
      }
    },
    "/locations/buffalo-ny/lancaster": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "fact": "locations/buffalo-ny/geo-areas.md"
      }
    },
    "/locations/buffalo-ny/north-buffalo": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "fact": "locations/buffalo-ny/geo-areas.md"
      }
    },
    "/locations/buffalo-ny/orchard-park": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "fact": "locations/buffalo-ny/geo-areas.md"
      }
    },
    "/locations/buffalo-ny/west-seneca": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "fact": "locations/buffalo-ny/geo-areas.md"
      }
    },
    "/locations/buffalo-ny/williamsville": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "fact": "locations/buffalo-ny/geo-areas.md"
      }
    },
    "/bed-bugs": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "fact": "services/bed-bugs.md"
      }
    },
    "/bed-bugs/buffalo-ny": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "fact": "services/bed-bugs.md"
      }
    },
    "/rodents": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "fact": "services/rodents.md"
      }
    },
    "/rodents/buffalo-ny": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "fact": "services/rodents.md"
      }
    },
    "/ants": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "fact": "services/ants.md"
      }
    },
    "/ants/buffalo-ny": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "fact": "services/ants.md"
      }
    },
    "/bees": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "fact": "services/bees.md"
      }
    },
    "/bees/buffalo-ny": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "fact": "services/bees.md"
      }
    },
    "/cockroaches": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "fact": "services/cockroaches.md"
      }
    },
    "/cockroaches/buffalo-ny": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "fact": "services/cockroaches.md"
      }
    },
    "/wasps": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "fact": "services/wasps.md"
      }
    },
    "/wasps/buffalo-ny": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "fact": "services/wasps.md"
      }
    },
    "/mice": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "fact": "services/mice.md"
      }
    },
    "/mice/buffalo-ny": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "fact": "services/mice.md"
      }
    },
    "/mosquitoes": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "fact": "services/mosquitoes.md"
      }
    },
    "/mosquitoes/buffalo-ny": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "fact": "services/mosquitoes.md"
      }
    },
    "/rats": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "fact": "services/rats.md"
      }
    },
    "/rats/buffalo-ny": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "fact": "services/rats.md"
      }
    },
    "/fleas": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "fact": "services/fleas.md"
      }
    },
    "/fleas/buffalo-ny": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "fact": "services/fleas.md"
      }
    },
    "/flies": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "fact": "services/flies.md"
      }
    },
    "/flies/buffalo-ny": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "fact": "services/flies.md"
      }
    },
    "/ticks": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "fact": "services/ticks.md"
      }
    },
    "/ticks/buffalo-ny": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "fact": "services/ticks.md"
      }
    }
  }
}
```

---

## Implementation Notes

1. **Self-contained pages:** Every page includes both the business entity and page-specific schema in a single `@graph`.
2. **Consistent @id:** The organization `@id` is always `[Home_URL]#organization`.
3. **Placement:** JSON-LD in `<script type="application/ld+json">` within `<head>`, ideally in the first 14KB.
4. **Entity ordering:** The organization comes first in each `@graph`, then the referencing entity.
5. **BreadcrumbList:** May be added to the same `@graph`. It is not part of the plan graphs because the subroutine's breadcrumb example carries no `@id`.
6. **Validation:** After substituting all tokens, JSON-encode values and validate with `JSON.parse()` or the [Google Rich Results Test](https://search.google.com/test/rich-results) and [Schema.org Validator](https://validator.schema.org/).

---

## Handoff Notes

- **Deliverable:** Schema recommendations for 42 routes across 5 bound template types
- **Next Skill:** dev-build-astro
- **Related:** See `meta-mapping.md` for title, description and H1 values
- **Known from records:** phone `716-800-2847`, street `567 Exchange St, Suite 303`, city `Buffalo`, state `NY`, ZIP `14210` (`locations/buffalo-ny/info.md`), coordinates (`facts/office-coordinates.yaml`)
- **Not in any business record:** `business-name`, `business-description`, `email`, `opens`/`closes`, `facebook-url`, `instagram-url`, `price-range`, `logo-url`. The HOME graph requires them. They must be added to the business records before the build, or the build will carry unresolved tokens. Do not invent them.
- **Page URL tokens:** `home-url` gets the build site origin. `service-url`, `location-url` and `current-url` are left for the build to set from each route under its trailing-slash policy.
- **SERVICE areaServed:** the 12 region service pages target Western New York, which is not a City. Their `area-name` is left unset for the build to decide.

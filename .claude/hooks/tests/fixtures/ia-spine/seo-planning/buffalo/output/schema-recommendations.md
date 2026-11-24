---
created: 2026-11-24
skill: test-audit-technical-seo
mode: planning
version: 2.2.1
project: buffalo
business_type: PLB
business_schema_type: HomeAndConstructionBusiness
status: complete
---

# Schema Recommendations: buffalo

> Schema patterns defined in `subroutines/planning/schema-recommendation.md` (version 1.0.4). See that file for the authoritative templates.

## Overview

JSON-LD recommendations for each template type the page plan uses. Every page carries the organization entity alongside its page-specific entity in one `@graph` array, so every `@id` reference resolves on the same page.

**Business Type:** PLB (`buffalo-ny` office, `office_type: plb` in the page plan and `facts/gbp-profiles.yaml`)
**Business Schema Type:** `HomeAndConstructionBusiness` (from the handoff)
**Page Plan:** /.spec/workspaces/website/deliverables/architecture/ia/page-plan.yaml (42 routes)
**Wireframes:** /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/

| Template | Routes bound | Geo |
|----------|--------------|-----|
| HOME | 1 | yes (buffalo-ny coordinates) |
| LOCATION | 1 | yes (buffalo-ny coordinates) |
| SERVICE | 12 | yes (buffalo-ny coordinates) |
| SERVICE-LOCATION | 12 | yes (buffalo-ny coordinates) |
| SERVICE-AREA | 16 | no (SERVICE-AREA carries no geo) |

No route binds a `-NO-GEO` variant: the organization address office and the LOCATION office are both `buffalo-ny`, whose row in `facts/office-coordinates.yaml` has coordinates (42.8754464, -78.8559144).

---

## Self-Contained Schema Pattern

Google processes structured data page by page and cannot resolve cross-page `@id` references. Each page includes the organization entity next to its page-specific entity. The `@id` stays `[Home_URL]#organization` on every page. Only the property depth varies: full on HOME, compact elsewhere.

---

## Schema by Template Type

### HOME Template

**Schema Type:** HomeAndConstructionBusiness (full) + WebPage. Route: `/`.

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

**Schema Type:** HomeAndConstructionBusiness (branch) + inlined parentOrganization + WebPage. Route: `/locations/buffalo-ny`.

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

**Schema Type:** HomeAndConstructionBusiness (compact) + Service with `areaServed` City. Routes: the 12 pest service pages (`/bed-bugs`, `/rodents`, ...).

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

---

### SERVICE-LOCATION Template

**Schema Type:** HomeAndConstructionBusiness (compact) + Service with `areaServed` City. Routes: the 12 `/<service>/buffalo-ny` pages.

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

---

### SERVICE-AREA Template

**Schema Type:** HomeAndConstructionBusiness (compact, no geo) + Service with `areaServed` AdministrativeArea. Routes: the 16 `/locations/buffalo-ny/<area>` pages.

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

**SERVICE-AREA-COMBO** (declared, no route binds it): the SERVICE-AREA graph with `areaServed` as an array of AdministrativeArea.

---

### CUSTOM and SECONDARY Templates

Declared for completeness. No page-plan route binds them. CUSTOM uses `WebPage`, SECONDARY-ABOUT uses `AboutPage`, SECONDARY-CONTACT uses `ContactPage`, each with `mainEntity` pointing at `[Home_URL]#organization`.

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
      "@type": "WebPage",
      "@id": "[Current_URL]#webpage",
      "url": "[Current_URL]",
      "mainEntity": {
        "@id": "[Home_URL]#organization"
      }
    }
  ]
}
```

---

## Machine Plan

This is the only machine-read region of this document. Route tokens stamp `lat`/`long` for geo-bearing routes and the per-route `service-name`, `area-name` and `location` values. Site-wide tokens come from the facts file at build.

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
    "15-20-word-declarative-description",
    "county-1",
    "county-2",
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
              "name": "[County 1]"
            },
            {
              "@type": "AdministrativeArea",
              "name": "[County 2]"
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
        "service-name": "Bed Bug Exterminator",
        "area-name": "Buffalo"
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
        "service-name": "Rodent Control",
        "area-name": "Buffalo"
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
        "service-name": "Ant Control",
        "area-name": "Buffalo"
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
        "service-name": "Bee Removal",
        "area-name": "Buffalo"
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
        "service-name": "Cockroach Exterminator",
        "area-name": "Buffalo"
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
        "service-name": "Wasp Removal",
        "area-name": "Buffalo"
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
        "service-name": "Mouse Control",
        "area-name": "Buffalo"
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
        "service-name": "Mosquito Exterminator",
        "area-name": "Buffalo"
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
        "service-name": "Rat Exterminator",
        "area-name": "Buffalo"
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
        "service-name": "Flea Exterminator",
        "area-name": "Buffalo"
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
        "service-name": "Fly Exterminator",
        "area-name": "Buffalo"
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
        "service-name": "Tick Exterminator",
        "area-name": "Buffalo"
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
        "section": "services-grid"
      }
    },
    "/locations/buffalo-ny/amherst": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "section": "services-grid"
      }
    },
    "/locations/buffalo-ny/cheektowaga": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "section": "services-grid"
      }
    },
    "/locations/buffalo-ny/clarence": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "section": "services-grid"
      }
    },
    "/locations/buffalo-ny/depew": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "section": "services-grid"
      }
    },
    "/locations/buffalo-ny/east-aurora": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "section": "services-grid"
      }
    },
    "/locations/buffalo-ny/eden": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "section": "services-grid"
      }
    },
    "/locations/buffalo-ny/hamburg": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "section": "services-grid"
      }
    },
    "/locations/buffalo-ny/kaisertown": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "section": "services-grid"
      }
    },
    "/locations/buffalo-ny/kenmore": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "section": "services-grid"
      }
    },
    "/locations/buffalo-ny/lackawanna": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "section": "services-grid"
      }
    },
    "/locations/buffalo-ny/lancaster": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "section": "services-grid"
      }
    },
    "/locations/buffalo-ny/north-buffalo": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "section": "services-grid"
      }
    },
    "/locations/buffalo-ny/orchard-park": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "section": "services-grid"
      }
    },
    "/locations/buffalo-ny/west-seneca": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "section": "services-grid"
      }
    },
    "/locations/buffalo-ny/williamsville": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "section": "services-grid"
      }
    },
    "/bed-bugs": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "section": "service-intro"
      }
    },
    "/bed-bugs/buffalo-ny": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "section": "service-intro"
      }
    },
    "/rodents": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "section": "service-intro"
      }
    },
    "/rodents/buffalo-ny": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "section": "service-intro"
      }
    },
    "/ants": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "section": "service-intro"
      }
    },
    "/ants/buffalo-ny": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "section": "service-intro"
      }
    },
    "/bees": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "section": "service-intro"
      }
    },
    "/bees/buffalo-ny": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "section": "service-intro"
      }
    },
    "/cockroaches": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "section": "service-intro"
      }
    },
    "/cockroaches/buffalo-ny": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "section": "service-intro"
      }
    },
    "/wasps": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "section": "service-intro"
      }
    },
    "/wasps/buffalo-ny": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "section": "service-intro"
      }
    },
    "/mice": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "section": "service-intro"
      }
    },
    "/mice/buffalo-ny": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "section": "service-intro"
      }
    },
    "/mosquitoes": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "section": "service-intro"
      }
    },
    "/mosquitoes/buffalo-ny": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "section": "service-intro"
      }
    },
    "/rats": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "section": "service-intro"
      }
    },
    "/rats/buffalo-ny": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "section": "service-intro"
      }
    },
    "/fleas": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "section": "service-intro"
      }
    },
    "/fleas/buffalo-ny": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "section": "service-intro"
      }
    },
    "/flies": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "section": "service-intro"
      }
    },
    "/flies/buffalo-ny": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "section": "service-intro"
      }
    },
    "/ticks": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "section": "service-intro"
      }
    },
    "/ticks/buffalo-ny": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "section": "service-intro"
      }
    }
  }
}
```

---

## Site-Wide Token Values From Business Records

| Token | Value | Source |
|-------|-------|--------|
| business-name | Buffalo Exterminators | Derived from the domain `buffaloexterminators.com` cited in `locations/buffalo-ny/info.md`. No explicit name record exists. Confirm. |
| phone | +1716-800-2847 | `facts/gbp-profiles.yaml#offices.0.phone` (`716-800-2847` in `locations/buffalo-ny/info.md`) |
| street | 567 Exchange St, Suite 303 | `locations/buffalo-ny/info.md` |
| city | Buffalo | `locations/buffalo-ny/info.md` |
| state | NY | `locations/buffalo-ny/info.md` |
| zip | 14210 | `locations/buffalo-ny/info.md` |
| lat / long | 42.8754464 / -78.8559144 | `facts/office-coordinates.yaml#offices.0.coordinates` |

No business record holds `email`, `opens`/`closes`, `facebook-url`, `instagram-url`, `price-range`, `logo-url`, `business-description` or `home-url`. These HOME and site-wide tokens stay unresolved until a record supplies them.

---

## Implementation Notes

1. **Self-contained pages:** Every page includes the business entity and its page-specific entity in one `@graph`.
2. **Machine plan:** `templates.<NAME>.graph` is the entity array downstream tooling emits for routes bound to that template.
3. **Consistent @id:** The organization `@id` is always `[Home_URL]#organization`.
4. **Placement:** JSON-LD in `<script type="application/ld+json">` within `<head>`.
5. **Entity ordering:** The organization comes first in each `@graph`, then the referencing entity.
6. **Geo:** SERVICE-AREA pages carry no `geo`. All other bound routes take `lat`/`long` from their route tokens.
7. **No FAQPage:** No template carries FAQPage, although wireframes include `faq` sections.
8. **BreadcrumbList:** Not in the plan graphs. The subroutine's base examples do not carry it and it has no `@id` pattern. Add it in the page's `@graph` at build if wanted.
9. **Validation:** After substituting tokens, JSON-encode values and validate with `JSON.parse()` or the [Google Rich Results Test](https://search.google.com/test/rich-results).

---

## Handoff Notes

- **Deliverable:** Schema recommendations for 42 routes across 5 bound templates
- **Next Skill:** dev-build-astro
- **Related:** `meta-mapping.md` for titles, descriptions and H1s
- **Notes:** The 16 area pages use SERVICE-AREA because their wireframe view names it, though the office is PLB. Pest control has no specific schema.org LocalBusiness subtype, so `HomeAndConstructionBusiness` from the handoff stays the business type.

---
created: 2026-11-23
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

This document provides JSON-LD structured data recommendations for each template type. Every page includes the organization entity alongside page-specific schemas in a single `@graph` array, so every `@id` reference resolves on the same page.

**Business Type:** PLB (Buffalo office `office_type: plb` in `facts/gbp-profiles.yaml`)
**Schema Type:** `HomeAndConstructionBusiness` (handoff `business_schema_type`; Schema.org has no pest control subtype, so this is the most specific valid type)
**Page Plan:** /.spec/workspaces/website/deliverables/architecture/ia/page-plan.yaml
**Wireframes:** /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/

---

## Self-Contained Schema Pattern

Google reads structured data page by page and cannot resolve cross-page `@id` references. Each page carries the organization entity next to its page-specific schema. The organization `@id` is always `[Home_URL]#organization`. Only the property depth varies: full on HOME, compact elsewhere, inlined as `parentOrganization` on LOCATION.

---

## Route Bindings

| Template | Routes | Route tokens set |
|----------|--------|------------------|
| HOME | `/` | none |
| LOCATION | `/locations/buffalo-ny` | `location` = Buffalo |
| SERVICE | 12 service hubs | `service-name` = service record name, `area-name` = Buffalo |
| SERVICE-LOCATION | 12 Buffalo service pages | `service-name` = service record name, `area-name` = Buffalo |
| SERVICE-AREA | 16 geo areas | `service-name` = Pest Control, `area-name` = page plan `area` |

---

## Schema by Template Type

### HOME Template

**Schema Type:** HomeAndConstructionBusiness (full) + WebPage in `@graph`

**Used by:** `/`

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

**Used by:** `/locations/buffalo-ny` (Buffalo office, `office_type: plb`)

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

**Schema Type:** HomeAndConstructionBusiness (compact) + Service (`areaServed` City) in `@graph`

**Used by:** 12 service hub routes (`/bed-bugs`, `/rodents`, ...)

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

**Schema Type:** HomeAndConstructionBusiness (compact) + Service (`areaServed` City) in `@graph`

**Used by:** 12 Buffalo service routes (`/bed-bugs/buffalo-ny`, ...)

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

**Schema Type:** HomeAndConstructionBusiness (compact) + Service (`areaServed` AdministrativeArea) in `@graph`

**Used by:** 16 geo-area routes under `/locations/buffalo-ny/`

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
        "@type": "AdministrativeArea",
        "name": "[Area Name]"
      },
      "description": "[15-20 word declarative description]"
    }
  ]
}
```

---

### SERVICE-AREA-COMBO Template

**Schema Type:** HomeAndConstructionBusiness (compact) + Service (`areaServed` array of AdministrativeArea) in `@graph`

**Used by:** No route in this page plan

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
}
```

---

### CUSTOM Template

**Schema Type:** HomeAndConstructionBusiness (compact) + WebPage in `@graph`

**Used by:** No route in this page plan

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

### SECONDARY (About) Template

**Schema Type:** HomeAndConstructionBusiness (compact) + AboutPage in `@graph`

**Used by:** No route in this page plan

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
      "@type": "AboutPage",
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

### SECONDARY (Contact) Template

**Schema Type:** HomeAndConstructionBusiness (compact) + ContactPage in `@graph`

**Used by:** No route in this page plan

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
      "@type": "ContactPage",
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

The block below is the only machine-read region of this document. Its `templates.<NAME>.graph` arrays are the entity arrays shown above.

<!-- schema-plan:v1 -->
```json
{
  "plan_format": "schema-plan/v1",
  "scope": "local",
  "producer_revision": "schema-recommendation@1.0.3",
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
    "\"monday\",-\"tuesday\",-\"wednesday\",-\"thursday\",-\"friday\"",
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
      "tokens": {}
    },
    "/locations/buffalo-ny": {
      "template": "LOCATION",
      "tokens": {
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
        "service-name": "Bed Bug Exterminator",
        "area-name": "Buffalo"
      }
    },
    "/bed-bugs/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "service-name": "Bed Bug Exterminator",
        "area-name": "Buffalo"
      }
    },
    "/rodents": {
      "template": "SERVICE",
      "tokens": {
        "service-name": "Rodent Control",
        "area-name": "Buffalo"
      }
    },
    "/rodents/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "service-name": "Rodent Control",
        "area-name": "Buffalo"
      }
    },
    "/ants": {
      "template": "SERVICE",
      "tokens": {
        "service-name": "Ant Control",
        "area-name": "Buffalo"
      }
    },
    "/ants/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "service-name": "Ant Control",
        "area-name": "Buffalo"
      }
    },
    "/bees": {
      "template": "SERVICE",
      "tokens": {
        "service-name": "Bee Removal",
        "area-name": "Buffalo"
      }
    },
    "/bees/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "service-name": "Bee Removal",
        "area-name": "Buffalo"
      }
    },
    "/cockroaches": {
      "template": "SERVICE",
      "tokens": {
        "service-name": "Cockroach Exterminator",
        "area-name": "Buffalo"
      }
    },
    "/cockroaches/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "service-name": "Cockroach Exterminator",
        "area-name": "Buffalo"
      }
    },
    "/wasps": {
      "template": "SERVICE",
      "tokens": {
        "service-name": "Wasp Removal",
        "area-name": "Buffalo"
      }
    },
    "/wasps/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "service-name": "Wasp Removal",
        "area-name": "Buffalo"
      }
    },
    "/mice": {
      "template": "SERVICE",
      "tokens": {
        "service-name": "Mouse Control",
        "area-name": "Buffalo"
      }
    },
    "/mice/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "service-name": "Mouse Control",
        "area-name": "Buffalo"
      }
    },
    "/mosquitoes": {
      "template": "SERVICE",
      "tokens": {
        "service-name": "Mosquito Exterminator",
        "area-name": "Buffalo"
      }
    },
    "/mosquitoes/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "service-name": "Mosquito Exterminator",
        "area-name": "Buffalo"
      }
    },
    "/rats": {
      "template": "SERVICE",
      "tokens": {
        "service-name": "Rat Exterminator",
        "area-name": "Buffalo"
      }
    },
    "/rats/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "service-name": "Rat Exterminator",
        "area-name": "Buffalo"
      }
    },
    "/fleas": {
      "template": "SERVICE",
      "tokens": {
        "service-name": "Flea Exterminator",
        "area-name": "Buffalo"
      }
    },
    "/fleas/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "service-name": "Flea Exterminator",
        "area-name": "Buffalo"
      }
    },
    "/flies": {
      "template": "SERVICE",
      "tokens": {
        "service-name": "Fly Exterminator",
        "area-name": "Buffalo"
      }
    },
    "/flies/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "service-name": "Fly Exterminator",
        "area-name": "Buffalo"
      }
    },
    "/ticks": {
      "template": "SERVICE",
      "tokens": {
        "service-name": "Tick Exterminator",
        "area-name": "Buffalo"
      }
    },
    "/ticks/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "service-name": "Tick Exterminator",
        "area-name": "Buffalo"
      }
    }
  }
}
```

---

## Schema Sources

Every top-level entity of each route's template cites a section of that route or a business record.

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

## Implementation Notes

1. **Self-contained pages:** Every page emits the business entity and its page-specific schema in one `@graph`.
2. **Consistent @id:** The organization `@id` is `[Home_URL]#organization` on every page. `[Home_URL]` is the homepage base URL.
3. **Per-page URL tokens:** `[Service_URL]`, `[Location_URL]` and `[Current_URL]` are the page's own absolute URL (`[Home_URL]` + route). They are left unbound in the plan because the deploy origin is set at build time.
4. **Placement:** JSON-LD in `<script type="application/ld+json">` within `<head>`, ideally in the first 14KB.
5. **BreadcrumbList:** Add as an extra `@graph` item at build time. It is kept out of the machine plan because it carries no `@id`.
6. **No FAQPage:** FAQ sections render as content only. No template carries FAQPage.
7. **Validation:** JSON-encode every substituted value, escape `</script>` as `<\/script>`, and check with `JSON.parse()` or the Rich Results Test.

---

## Handoff Notes

- **Deliverable:** Schema recommendations for 9 template types, 42 routes bound
- **Next Skill:** dev-build-astro
- **Related:** See `meta-mapping.md` for title, description and H1 values
- **Facts available:** Buffalo office address (567 Exchange St, Suite 303, Buffalo, NY 14210) and phone (716-800-2847) in `locations/buffalo-ny/info.md`
- **Facts missing from business records:** business name record, geo coordinates, email, opening hours, sameAs profiles, price range, logo, business description. These tokens stay unresolved until records exist. Do not fill them with guesses.
- **PLB note:** The page plan places 16 SERVICE-AREA pages under the PLB Buffalo office. They are bound to SERVICE-AREA as their views name. The compact organization keeps the office address, which is correct for a PLB.

---
created: 2026-11-17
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
**Schema Type:** `HomeAndConstructionBusiness` (from the handoff; Schema.org has no pest control subtype, so this is the most specific valid parent)
**Page Plan:** /.spec/workspaces/website/deliverables/architecture/ia/page-plan.yaml
**Wireframes:** /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/

| Template | Routes bound |
|----------|--------------|
| HOME | 1 |
| LOCATION | 17 (1 office landing page, 16 geo-area pages) |
| SERVICE | 12 |
| SERVICE-LOCATION | 12 |
| SERVICE-AREA, SERVICE-AREA-COMBO, CUSTOM, SECONDARY-ABOUT, SECONDARY-CONTACT | 0 (declared for completeness) |

---

## Self-Contained Schema Pattern

Google processes structured data page by page and cannot resolve cross-page `@id` references. Each page includes the organization entity alongside its page-specific schema. The `@id` stays `[site-url]#organization` on every page; only the property depth varies (full on HOME, compact elsewhere). `[page-url]` is the current route's absolute URL.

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
      "@id": "[site-url]#organization",
      "name": "[Business Name]",
      "description": "[Business description]",
      "url": "[site-url]",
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
      "@id": "[site-url]#webpage",
      "url": "[site-url]",
      "mainEntity": {
        "@id": "[site-url]#organization"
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
      "@id": "[page-url]#location",
      "name": "[Business Name] - [Location]",
      "url": "[page-url]",
      "parentOrganization": {
        "@type": "HomeAndConstructionBusiness",
        "@id": "[site-url]#organization",
        "name": "[Business Name]",
        "url": "[site-url]",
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
      "@id": "[page-url]#webpage",
      "mainEntity": {
        "@id": "[page-url]#location"
      }
    }
  ]
}
```

---

### SERVICE Template

**Schema Type:** HomeAndConstructionBusiness (compact) + Service (`areaServed`: City) in `@graph`

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "HomeAndConstructionBusiness",
      "@id": "[site-url]#organization",
      "name": "[Business Name]",
      "url": "[site-url]",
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
      "@id": "[page-url]#service",
      "name": "[Service Name]",
      "provider": {
        "@id": "[site-url]#organization"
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

**Schema Type:** HomeAndConstructionBusiness (compact) + Service (`areaServed`: City) in `@graph`

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "HomeAndConstructionBusiness",
      "@id": "[site-url]#organization",
      "name": "[Business Name]",
      "url": "[site-url]",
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
      "@id": "[page-url]#service",
      "name": "[Service Name]",
      "provider": {
        "@id": "[site-url]#organization"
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

### SERVICE-AREA Template (SAB only, unbound)

**Schema Type:** HomeAndConstructionBusiness (compact) + Service (`areaServed`: AdministrativeArea) in `@graph`

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "HomeAndConstructionBusiness",
      "@id": "[site-url]#organization",
      "name": "[Business Name]",
      "url": "[site-url]",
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
      "@id": "[page-url]#service",
      "name": "[Service Name]",
      "provider": {
        "@id": "[site-url]#organization"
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

**SERVICE-AREA-COMBO (unbound):** identical except `areaServed` is an array of AdministrativeArea:
```json
[
  {
    "@type": "AdministrativeArea",
    "name": "[Area Name 1]"
  },
  {
    "@type": "AdministrativeArea",
    "name": "[Area Name 2]"
  }
]
```

---

### CUSTOM and SECONDARY Templates (unbound)

Compact HomeAndConstructionBusiness + `WebPage` (CUSTOM), `AboutPage` (SECONDARY-ABOUT) or `ContactPage` (SECONDARY-CONTACT), each with `mainEntity` pointing to `[site-url]#organization`:

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "HomeAndConstructionBusiness",
      "@id": "[site-url]#organization",
      "name": "[Business Name]",
      "url": "[site-url]",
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
      "@id": "[page-url]#webpage",
      "url": "[page-url]",
      "mainEntity": {
        "@id": "[site-url]#organization"
      }
    }
  ]
}
```

---

## Machine Plan

This artifact carries exactly one marked machine plan block, placed after the prose and before the sources block. The block between the marker and its closing fence is the only machine-read region of this document.

<!-- schema-plan:v1 -->
```json
{
  "plan_format": "schema-plan/v1",
  "scope": "local",
  "producer_revision": "schema-recommendation@1.0.3",
  "tokens": [
    "site-url",
    "page-url",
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
    "location",
    "service-name",
    "area-name",
    "area-name-1",
    "area-name-2",
    "15-20-word-declarative-description"
  ],
  "templates": {
    "HOME": {
      "graph": [
        {
          "@type": "HomeAndConstructionBusiness",
          "@id": "[site-url]#organization",
          "name": "[Business Name]",
          "description": "[Business description]",
          "url": "[site-url]",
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
          "@id": "[site-url]#webpage",
          "url": "[site-url]",
          "mainEntity": {
            "@id": "[site-url]#organization"
          }
        }
      ]
    },
    "LOCATION": {
      "graph": [
        {
          "@type": "HomeAndConstructionBusiness",
          "@id": "[page-url]#location",
          "name": "[Business Name] - [Location]",
          "url": "[page-url]",
          "parentOrganization": {
            "@type": "HomeAndConstructionBusiness",
            "@id": "[site-url]#organization",
            "name": "[Business Name]",
            "url": "[site-url]",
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
          "@id": "[page-url]#webpage",
          "mainEntity": {
            "@id": "[page-url]#location"
          }
        }
      ]
    },
    "SERVICE": {
      "graph": [
        {
          "@type": "HomeAndConstructionBusiness",
          "@id": "[site-url]#organization",
          "name": "[Business Name]",
          "url": "[site-url]",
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
          "@id": "[page-url]#service",
          "name": "[Service Name]",
          "provider": {
            "@id": "[site-url]#organization"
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
          "@id": "[site-url]#organization",
          "name": "[Business Name]",
          "url": "[site-url]",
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
          "@id": "[page-url]#service",
          "name": "[Service Name]",
          "provider": {
            "@id": "[site-url]#organization"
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
          "@id": "[site-url]#organization",
          "name": "[Business Name]",
          "url": "[site-url]",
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
          "@id": "[page-url]#service",
          "name": "[Service Name]",
          "provider": {
            "@id": "[site-url]#organization"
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
          "@id": "[site-url]#organization",
          "name": "[Business Name]",
          "url": "[site-url]",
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
          "@id": "[page-url]#service",
          "name": "[Service Name]",
          "provider": {
            "@id": "[site-url]#organization"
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
          "@id": "[site-url]#organization",
          "name": "[Business Name]",
          "url": "[site-url]",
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
          "@id": "[page-url]#webpage",
          "url": "[page-url]",
          "mainEntity": {
            "@id": "[site-url]#organization"
          }
        }
      ]
    },
    "SECONDARY-ABOUT": {
      "graph": [
        {
          "@type": "HomeAndConstructionBusiness",
          "@id": "[site-url]#organization",
          "name": "[Business Name]",
          "url": "[site-url]",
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
          "@id": "[page-url]#webpage",
          "url": "[page-url]",
          "mainEntity": {
            "@id": "[site-url]#organization"
          }
        }
      ]
    },
    "SECONDARY-CONTACT": {
      "graph": [
        {
          "@type": "HomeAndConstructionBusiness",
          "@id": "[site-url]#organization",
          "name": "[Business Name]",
          "url": "[site-url]",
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
          "@id": "[page-url]#webpage",
          "url": "[page-url]",
          "mainEntity": {
            "@id": "[site-url]#organization"
          }
        }
      ]
    }
  },
  "routes": {
    "/": {
      "template": "HOME",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/"
      }
    },
    "/locations/buffalo-ny/": {
      "template": "LOCATION",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/locations/buffalo-ny/",
        "location": "Buffalo"
      }
    },
    "/locations/buffalo-ny/alden/": {
      "template": "LOCATION",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/locations/buffalo-ny/alden/",
        "location": "Buffalo"
      }
    },
    "/locations/buffalo-ny/amherst/": {
      "template": "LOCATION",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/locations/buffalo-ny/amherst/",
        "location": "Buffalo"
      }
    },
    "/locations/buffalo-ny/cheektowaga/": {
      "template": "LOCATION",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/locations/buffalo-ny/cheektowaga/",
        "location": "Buffalo"
      }
    },
    "/locations/buffalo-ny/clarence/": {
      "template": "LOCATION",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/locations/buffalo-ny/clarence/",
        "location": "Buffalo"
      }
    },
    "/locations/buffalo-ny/depew/": {
      "template": "LOCATION",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/locations/buffalo-ny/depew/",
        "location": "Buffalo"
      }
    },
    "/locations/buffalo-ny/east-aurora/": {
      "template": "LOCATION",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/locations/buffalo-ny/east-aurora/",
        "location": "Buffalo"
      }
    },
    "/locations/buffalo-ny/eden/": {
      "template": "LOCATION",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/locations/buffalo-ny/eden/",
        "location": "Buffalo"
      }
    },
    "/locations/buffalo-ny/hamburg/": {
      "template": "LOCATION",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/locations/buffalo-ny/hamburg/",
        "location": "Buffalo"
      }
    },
    "/locations/buffalo-ny/kaisertown/": {
      "template": "LOCATION",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/locations/buffalo-ny/kaisertown/",
        "location": "Buffalo"
      }
    },
    "/locations/buffalo-ny/kenmore/": {
      "template": "LOCATION",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/locations/buffalo-ny/kenmore/",
        "location": "Buffalo"
      }
    },
    "/locations/buffalo-ny/lackawanna/": {
      "template": "LOCATION",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/locations/buffalo-ny/lackawanna/",
        "location": "Buffalo"
      }
    },
    "/locations/buffalo-ny/lancaster/": {
      "template": "LOCATION",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/locations/buffalo-ny/lancaster/",
        "location": "Buffalo"
      }
    },
    "/locations/buffalo-ny/north-buffalo/": {
      "template": "LOCATION",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/locations/buffalo-ny/north-buffalo/",
        "location": "Buffalo"
      }
    },
    "/locations/buffalo-ny/orchard-park/": {
      "template": "LOCATION",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/locations/buffalo-ny/orchard-park/",
        "location": "Buffalo"
      }
    },
    "/locations/buffalo-ny/west-seneca/": {
      "template": "LOCATION",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/locations/buffalo-ny/west-seneca/",
        "location": "Buffalo"
      }
    },
    "/locations/buffalo-ny/williamsville/": {
      "template": "LOCATION",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/locations/buffalo-ny/williamsville/",
        "location": "Buffalo"
      }
    },
    "/bed-bugs/": {
      "template": "SERVICE",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/bed-bugs/",
        "service-name": "Bed Bug Exterminator",
        "area-name": "Buffalo"
      }
    },
    "/bed-bugs/buffalo-ny/": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/bed-bugs/buffalo-ny/",
        "service-name": "Bed Bug Exterminator in Buffalo, NY",
        "area-name": "Buffalo"
      }
    },
    "/rodents/": {
      "template": "SERVICE",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/rodents/",
        "service-name": "Rodent Control",
        "area-name": "Buffalo"
      }
    },
    "/rodents/buffalo-ny/": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/rodents/buffalo-ny/",
        "service-name": "Rodent Control in Buffalo, NY",
        "area-name": "Buffalo"
      }
    },
    "/ants/": {
      "template": "SERVICE",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/ants/",
        "service-name": "Ant Control",
        "area-name": "Buffalo"
      }
    },
    "/ants/buffalo-ny/": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/ants/buffalo-ny/",
        "service-name": "Ant Control in Buffalo, NY",
        "area-name": "Buffalo"
      }
    },
    "/bees/": {
      "template": "SERVICE",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/bees/",
        "service-name": "Bee Removal",
        "area-name": "Buffalo"
      }
    },
    "/bees/buffalo-ny/": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/bees/buffalo-ny/",
        "service-name": "Bee Removal in Buffalo, NY",
        "area-name": "Buffalo"
      }
    },
    "/cockroaches/": {
      "template": "SERVICE",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/cockroaches/",
        "service-name": "Cockroach Exterminator",
        "area-name": "Buffalo"
      }
    },
    "/cockroaches/buffalo-ny/": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/cockroaches/buffalo-ny/",
        "service-name": "Cockroach Exterminator in Buffalo, NY",
        "area-name": "Buffalo"
      }
    },
    "/wasps/": {
      "template": "SERVICE",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/wasps/",
        "service-name": "Wasp Removal",
        "area-name": "Buffalo"
      }
    },
    "/wasps/buffalo-ny/": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/wasps/buffalo-ny/",
        "service-name": "Wasp Removal in Buffalo, NY",
        "area-name": "Buffalo"
      }
    },
    "/mice/": {
      "template": "SERVICE",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/mice/",
        "service-name": "Mouse Control",
        "area-name": "Buffalo"
      }
    },
    "/mice/buffalo-ny/": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/mice/buffalo-ny/",
        "service-name": "Mouse Control in Buffalo, NY",
        "area-name": "Buffalo"
      }
    },
    "/mosquitoes/": {
      "template": "SERVICE",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/mosquitoes/",
        "service-name": "Mosquito Exterminator",
        "area-name": "Buffalo"
      }
    },
    "/mosquitoes/buffalo-ny/": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/mosquitoes/buffalo-ny/",
        "service-name": "Mosquito Exterminator in Buffalo, NY",
        "area-name": "Buffalo"
      }
    },
    "/rats/": {
      "template": "SERVICE",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/rats/",
        "service-name": "Rat Exterminator",
        "area-name": "Buffalo"
      }
    },
    "/rats/buffalo-ny/": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/rats/buffalo-ny/",
        "service-name": "Rat Exterminator in Buffalo, NY",
        "area-name": "Buffalo"
      }
    },
    "/fleas/": {
      "template": "SERVICE",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/fleas/",
        "service-name": "Flea Exterminator",
        "area-name": "Buffalo"
      }
    },
    "/fleas/buffalo-ny/": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/fleas/buffalo-ny/",
        "service-name": "Flea Exterminator in Buffalo, NY",
        "area-name": "Buffalo"
      }
    },
    "/flies/": {
      "template": "SERVICE",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/flies/",
        "service-name": "Fly Exterminator",
        "area-name": "Buffalo"
      }
    },
    "/flies/buffalo-ny/": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/flies/buffalo-ny/",
        "service-name": "Fly Exterminator in Buffalo, NY",
        "area-name": "Buffalo"
      }
    },
    "/ticks/": {
      "template": "SERVICE",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/ticks/",
        "service-name": "Tick Exterminator",
        "area-name": "Buffalo"
      }
    },
    "/ticks/buffalo-ny/": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/ticks/buffalo-ny/",
        "service-name": "Tick Exterminator in Buffalo, NY",
        "area-name": "Buffalo"
      }
    }
  }
}
```

---

## Schema Sources

Every top-level graph entity of each planned route's template is tied to a section of that route or a business record.

<!-- schema-sources:v1 -->
```json
{
  "routes": {
    "/": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[site-url]#webpage": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/": {
      "[page-url]#location": {
        "section": "location-details"
      },
      "[page-url]#webpage": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/alden/": {
      "[page-url]#location": {
        "section": "location-details"
      },
      "[page-url]#webpage": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/amherst/": {
      "[page-url]#location": {
        "section": "location-details"
      },
      "[page-url]#webpage": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/cheektowaga/": {
      "[page-url]#location": {
        "section": "location-details"
      },
      "[page-url]#webpage": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/clarence/": {
      "[page-url]#location": {
        "section": "location-details"
      },
      "[page-url]#webpage": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/depew/": {
      "[page-url]#location": {
        "section": "location-details"
      },
      "[page-url]#webpage": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/east-aurora/": {
      "[page-url]#location": {
        "section": "location-details"
      },
      "[page-url]#webpage": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/eden/": {
      "[page-url]#location": {
        "section": "location-details"
      },
      "[page-url]#webpage": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/hamburg/": {
      "[page-url]#location": {
        "section": "location-details"
      },
      "[page-url]#webpage": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/kaisertown/": {
      "[page-url]#location": {
        "section": "location-details"
      },
      "[page-url]#webpage": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/kenmore/": {
      "[page-url]#location": {
        "section": "location-details"
      },
      "[page-url]#webpage": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/lackawanna/": {
      "[page-url]#location": {
        "section": "location-details"
      },
      "[page-url]#webpage": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/lancaster/": {
      "[page-url]#location": {
        "section": "location-details"
      },
      "[page-url]#webpage": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/north-buffalo/": {
      "[page-url]#location": {
        "section": "location-details"
      },
      "[page-url]#webpage": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/orchard-park/": {
      "[page-url]#location": {
        "section": "location-details"
      },
      "[page-url]#webpage": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/west-seneca/": {
      "[page-url]#location": {
        "section": "location-details"
      },
      "[page-url]#webpage": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/williamsville/": {
      "[page-url]#location": {
        "section": "location-details"
      },
      "[page-url]#webpage": {
        "section": "hero"
      }
    },
    "/bed-bugs/": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "service-intro"
      }
    },
    "/bed-bugs/buffalo-ny/": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "service-intro"
      }
    },
    "/rodents/": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "service-intro"
      }
    },
    "/rodents/buffalo-ny/": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "service-intro"
      }
    },
    "/ants/": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "service-intro"
      }
    },
    "/ants/buffalo-ny/": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "service-intro"
      }
    },
    "/bees/": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "service-intro"
      }
    },
    "/bees/buffalo-ny/": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "service-intro"
      }
    },
    "/cockroaches/": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "service-intro"
      }
    },
    "/cockroaches/buffalo-ny/": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "service-intro"
      }
    },
    "/wasps/": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "service-intro"
      }
    },
    "/wasps/buffalo-ny/": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "service-intro"
      }
    },
    "/mice/": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "service-intro"
      }
    },
    "/mice/buffalo-ny/": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "service-intro"
      }
    },
    "/mosquitoes/": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "service-intro"
      }
    },
    "/mosquitoes/buffalo-ny/": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "service-intro"
      }
    },
    "/rats/": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "service-intro"
      }
    },
    "/rats/buffalo-ny/": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "service-intro"
      }
    },
    "/fleas/": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "service-intro"
      }
    },
    "/fleas/buffalo-ny/": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "service-intro"
      }
    },
    "/flies/": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "service-intro"
      }
    },
    "/flies/buffalo-ny/": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "service-intro"
      }
    },
    "/ticks/": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "service-intro"
      }
    },
    "/ticks/buffalo-ny/": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "service-intro"
      }
    }
  }
}
```

---

## LocalBusiness Subtypes

`HomeAndConstructionBusiness` is used as given. Schema.org lists no pest control subtype under it (its subtypes are Electrician, GeneralContractor, HVACBusiness, HousePainter, Locksmith, MovingCompany, Plumber, RoofingContractor), so no more specific type fits.

Full list: https://schema.org/LocalBusiness

---

## Implementation Notes

1. **Self-contained pages:** Every page includes both the business entity and page-specific schema in a single `@graph`.
2. **Machine plan:** The `## Machine Plan` block is the only machine-read region; its `templates.<NAME>.graph` is the entity array downstream tooling emits for routes bound to that template.
3. **Consistent @id:** The organization `@id` is always `[site-url]#organization`.
4. **Placement:** JSON-LD in `<script type="application/ld+json">` within `<head>`, ideally in the first 14KB.
5. **Entity ordering:** The organization is defined first, then the referencing entity.
6. **Compact vs Full:** Only the homepage carries the full organization (openingHours, sameAs, priceRange, logo, email, description).
7. **BreadcrumbList:** Not in the plan graphs. The per-template examples in the subroutine do not carry it and its example has no `@id`, which the plan reader requires. Add it in the same `@graph` only after the plan is revised to include it.
8. **Validation:** After substituting all placeholders, JSON-encode values and validate with `JSON.parse()` or Google's Rich Results Test.

---

## Handoff Notes

- **Deliverable:** Schema recommendations for all template types, 42 routes bound
- **Next Skill:** dev-build-astro
- **Related:** See `meta-mapping.md` for title, description and H1 values
- **Stamped route tokens:** `site-url` (`https://buffaloexterminators.com/`, from the location page URLs in `locations/*/info.md`), `page-url`, `location`, `service-name`, `area-name`. Route keys use the trailing-slash form the build emits.
- **Business-wide tokens:** `business-name`, `phone`, `street`, `city`, `state`, `zip` resolve from `locations/buffalo-ny/info.md` (567 Exchange St, Suite 303, Buffalo, NY 14210, 716-800-2847). The records hold no business name; the meta mapping uses "Buffalo Exterminators" from the domain and needs confirmation.
- **Missing records:** No geo coordinates, opening hours, email, logo, sameAs profiles, price range or business description exist under the business folder. Omit those optional properties or add the records before build.
- **Geo-area pages:** The 16 `/locations/buffalo-ny/<area>` routes have `template_type: LOCATION`, so each carries a branch entity at the Buffalo office address under its own `[page-url]#location` id. There is no office in those areas. A geo-area template (compact organization + WebPage + `areaServed`) would describe them more accurately.

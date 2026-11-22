---
created: 2026-11-22
skill: test-audit-technical-seo
mode: planning
version: 2.2.1
project: buffalo
business_type: PLB
business_schema_type: HomeAndConstructionBusiness
status: complete
---

# Schema Recommendations: buffalo

> Schema patterns follow `subroutines/planning/schema-recommendation.md` (v1.0.3).

## Overview

JSON-LD for each template type. Every page carries the organization entity beside its page-specific entities in one `@graph`, so every `@id` reference resolves on the same page.

**Business Type:** PLB (office `buffalo-ny`, `office_type: plb` in the page plan)
**Business Schema Type:** `HomeAndConstructionBusiness` (from the handoff). Schema.org has no pest control subtype, so this parent type is the most specific valid one.
**Page Plan:** /.spec/workspaces/website/deliverables/architecture/ia/page-plan.yaml
**Wireframes:** /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/

| Template | Routes bound |
|----------|--------------|
| HOME | 1 |
| LOCATION | 1 |
| SERVICE | 12 |
| SERVICE-LOCATION | 12 |
| SERVICE-AREA | 16 |
| SERVICE-AREA-COMBO | 0 |
| CUSTOM | 0 |
| SECONDARY-ABOUT | 0 |
| SECONDARY-CONTACT | 0 |

---

## Self-Contained Schema Pattern

Google reads structured data page by page and cannot resolve an `@id` defined on another page. Each page therefore defines the organization entity itself. The organization `@id` is always `[site-url]#organization`. Only the property depth changes: full on HOME, compact elsewhere. LOCATION inlines the organization as `parentOrganization` with the same `@id`.

Token spelling: `[site-url]` is the homepage base URL (the subroutine's `[Home_URL]`). `[page-url]` is the current page URL (the subroutine's `[Service_URL]`, `[Location_URL]` and `[Current_URL]`).

---

## Schema by Template Type

### HOME

**Schema:** HomeAndConstructionBusiness (full) + WebPage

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

### LOCATION

**Schema:** HomeAndConstructionBusiness (branch) + inlined parentOrganization + WebPage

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

### SERVICE

**Schema:** HomeAndConstructionBusiness (compact) + Service, `areaServed` City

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

### SERVICE-LOCATION

**Schema:** HomeAndConstructionBusiness (compact) + Service, `areaServed` City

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

### SERVICE-AREA

**Schema:** HomeAndConstructionBusiness (compact) + Service, `areaServed` AdministrativeArea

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

### SERVICE-AREA-COMBO (no routes bound)

Same as SERVICE-AREA except `areaServed` is an array of AdministrativeArea.

### CUSTOM, SECONDARY-ABOUT, SECONDARY-CONTACT (no routes bound)

HomeAndConstructionBusiness (compact) + WebPage, AboutPage or ContactPage with `mainEntity` pointing at `[site-url]#organization`. The full graphs are in the machine plan.

---

## Machine Plan

The block below is the only machine-read region of this document. The examples above are documentation.

<!-- schema-plan:v1 -->
```json
{
  "plan_format": "schema-plan/v1",
  "scope": "local",
  "producer_revision": "schema-recommendation@1.0.3",
  "tokens": [
    "site-url",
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
    "page-url",
    "location",
    "service-name",
    "area-name",
    "15-20-word-declarative-description",
    "area-1-name",
    "area-2-name"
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
              "name": "[Area 1 Name]"
            },
            {
              "@type": "AdministrativeArea",
              "name": "[Area 2 Name]"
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
      "tokens": {}
    },
    "/locations/buffalo-ny": {
      "template": "LOCATION",
      "tokens": {
        "page-url": "https://buffaloexterminators.com/locations/buffalo-ny/",
        "location": "Buffalo"
      }
    },
    "/locations/buffalo-ny/alden": {
      "template": "SERVICE-AREA",
      "tokens": {
        "page-url": "https://buffaloexterminators.com/locations/buffalo-ny/alden/",
        "service-name": "Pest Control in Alden",
        "area-name": "Alden"
      }
    },
    "/locations/buffalo-ny/amherst": {
      "template": "SERVICE-AREA",
      "tokens": {
        "page-url": "https://buffaloexterminators.com/locations/buffalo-ny/amherst/",
        "service-name": "Pest Control in Amherst",
        "area-name": "Amherst"
      }
    },
    "/locations/buffalo-ny/cheektowaga": {
      "template": "SERVICE-AREA",
      "tokens": {
        "page-url": "https://buffaloexterminators.com/locations/buffalo-ny/cheektowaga/",
        "service-name": "Pest Control in Cheektowaga",
        "area-name": "Cheektowaga"
      }
    },
    "/locations/buffalo-ny/clarence": {
      "template": "SERVICE-AREA",
      "tokens": {
        "page-url": "https://buffaloexterminators.com/locations/buffalo-ny/clarence/",
        "service-name": "Pest Control in Clarence",
        "area-name": "Clarence"
      }
    },
    "/locations/buffalo-ny/depew": {
      "template": "SERVICE-AREA",
      "tokens": {
        "page-url": "https://buffaloexterminators.com/locations/buffalo-ny/depew/",
        "service-name": "Pest Control in Depew",
        "area-name": "Depew"
      }
    },
    "/locations/buffalo-ny/east-aurora": {
      "template": "SERVICE-AREA",
      "tokens": {
        "page-url": "https://buffaloexterminators.com/locations/buffalo-ny/east-aurora/",
        "service-name": "Pest Control in East Aurora",
        "area-name": "East Aurora"
      }
    },
    "/locations/buffalo-ny/eden": {
      "template": "SERVICE-AREA",
      "tokens": {
        "page-url": "https://buffaloexterminators.com/locations/buffalo-ny/eden/",
        "service-name": "Pest Control in Eden",
        "area-name": "Eden"
      }
    },
    "/locations/buffalo-ny/hamburg": {
      "template": "SERVICE-AREA",
      "tokens": {
        "page-url": "https://buffaloexterminators.com/locations/buffalo-ny/hamburg/",
        "service-name": "Pest Control in Hamburg",
        "area-name": "Hamburg"
      }
    },
    "/locations/buffalo-ny/kaisertown": {
      "template": "SERVICE-AREA",
      "tokens": {
        "page-url": "https://buffaloexterminators.com/locations/buffalo-ny/kaisertown/",
        "service-name": "Pest Control in Kaisertown",
        "area-name": "Kaisertown"
      }
    },
    "/locations/buffalo-ny/kenmore": {
      "template": "SERVICE-AREA",
      "tokens": {
        "page-url": "https://buffaloexterminators.com/locations/buffalo-ny/kenmore/",
        "service-name": "Pest Control in Kenmore",
        "area-name": "Kenmore"
      }
    },
    "/locations/buffalo-ny/lackawanna": {
      "template": "SERVICE-AREA",
      "tokens": {
        "page-url": "https://buffaloexterminators.com/locations/buffalo-ny/lackawanna/",
        "service-name": "Pest Control in Lackawanna",
        "area-name": "Lackawanna"
      }
    },
    "/locations/buffalo-ny/lancaster": {
      "template": "SERVICE-AREA",
      "tokens": {
        "page-url": "https://buffaloexterminators.com/locations/buffalo-ny/lancaster/",
        "service-name": "Pest Control in Lancaster",
        "area-name": "Lancaster"
      }
    },
    "/locations/buffalo-ny/north-buffalo": {
      "template": "SERVICE-AREA",
      "tokens": {
        "page-url": "https://buffaloexterminators.com/locations/buffalo-ny/north-buffalo/",
        "service-name": "Pest Control in North Buffalo",
        "area-name": "North Buffalo"
      }
    },
    "/locations/buffalo-ny/orchard-park": {
      "template": "SERVICE-AREA",
      "tokens": {
        "page-url": "https://buffaloexterminators.com/locations/buffalo-ny/orchard-park/",
        "service-name": "Pest Control in Orchard Park",
        "area-name": "Orchard Park"
      }
    },
    "/locations/buffalo-ny/west-seneca": {
      "template": "SERVICE-AREA",
      "tokens": {
        "page-url": "https://buffaloexterminators.com/locations/buffalo-ny/west-seneca/",
        "service-name": "Pest Control in West Seneca",
        "area-name": "West Seneca"
      }
    },
    "/locations/buffalo-ny/williamsville": {
      "template": "SERVICE-AREA",
      "tokens": {
        "page-url": "https://buffaloexterminators.com/locations/buffalo-ny/williamsville/",
        "service-name": "Pest Control in Williamsville",
        "area-name": "Williamsville"
      }
    },
    "/bed-bugs": {
      "template": "SERVICE",
      "tokens": {
        "page-url": "https://buffaloexterminators.com/bed-bugs/",
        "service-name": "Bed Bug Exterminator",
        "area-name": "Buffalo"
      }
    },
    "/bed-bugs/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "page-url": "https://buffaloexterminators.com/bed-bugs/buffalo-ny/",
        "service-name": "Bed Bug Exterminator in Buffalo, NY",
        "area-name": "Buffalo"
      }
    },
    "/rodents": {
      "template": "SERVICE",
      "tokens": {
        "page-url": "https://buffaloexterminators.com/rodents/",
        "service-name": "Rodent Control",
        "area-name": "Buffalo"
      }
    },
    "/rodents/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "page-url": "https://buffaloexterminators.com/rodents/buffalo-ny/",
        "service-name": "Rodent Control in Buffalo, NY",
        "area-name": "Buffalo"
      }
    },
    "/ants": {
      "template": "SERVICE",
      "tokens": {
        "page-url": "https://buffaloexterminators.com/ants/",
        "service-name": "Ant Control",
        "area-name": "Buffalo"
      }
    },
    "/ants/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "page-url": "https://buffaloexterminators.com/ants/buffalo-ny/",
        "service-name": "Ant Control in Buffalo, NY",
        "area-name": "Buffalo"
      }
    },
    "/bees": {
      "template": "SERVICE",
      "tokens": {
        "page-url": "https://buffaloexterminators.com/bees/",
        "service-name": "Bee Removal",
        "area-name": "Buffalo"
      }
    },
    "/bees/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "page-url": "https://buffaloexterminators.com/bees/buffalo-ny/",
        "service-name": "Bee Removal in Buffalo, NY",
        "area-name": "Buffalo"
      }
    },
    "/cockroaches": {
      "template": "SERVICE",
      "tokens": {
        "page-url": "https://buffaloexterminators.com/cockroaches/",
        "service-name": "Cockroach Exterminator",
        "area-name": "Buffalo"
      }
    },
    "/cockroaches/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "page-url": "https://buffaloexterminators.com/cockroaches/buffalo-ny/",
        "service-name": "Cockroach Exterminator in Buffalo, NY",
        "area-name": "Buffalo"
      }
    },
    "/wasps": {
      "template": "SERVICE",
      "tokens": {
        "page-url": "https://buffaloexterminators.com/wasps/",
        "service-name": "Wasp Removal",
        "area-name": "Buffalo"
      }
    },
    "/wasps/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "page-url": "https://buffaloexterminators.com/wasps/buffalo-ny/",
        "service-name": "Wasp Removal in Buffalo, NY",
        "area-name": "Buffalo"
      }
    },
    "/mice": {
      "template": "SERVICE",
      "tokens": {
        "page-url": "https://buffaloexterminators.com/mice/",
        "service-name": "Mouse Control",
        "area-name": "Buffalo"
      }
    },
    "/mice/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "page-url": "https://buffaloexterminators.com/mice/buffalo-ny/",
        "service-name": "Mouse Control in Buffalo, NY",
        "area-name": "Buffalo"
      }
    },
    "/mosquitoes": {
      "template": "SERVICE",
      "tokens": {
        "page-url": "https://buffaloexterminators.com/mosquitoes/",
        "service-name": "Mosquito Exterminator",
        "area-name": "Buffalo"
      }
    },
    "/mosquitoes/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "page-url": "https://buffaloexterminators.com/mosquitoes/buffalo-ny/",
        "service-name": "Mosquito Exterminator in Buffalo, NY",
        "area-name": "Buffalo"
      }
    },
    "/rats": {
      "template": "SERVICE",
      "tokens": {
        "page-url": "https://buffaloexterminators.com/rats/",
        "service-name": "Rat Exterminator",
        "area-name": "Buffalo"
      }
    },
    "/rats/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "page-url": "https://buffaloexterminators.com/rats/buffalo-ny/",
        "service-name": "Rat Exterminator in Buffalo, NY",
        "area-name": "Buffalo"
      }
    },
    "/fleas": {
      "template": "SERVICE",
      "tokens": {
        "page-url": "https://buffaloexterminators.com/fleas/",
        "service-name": "Flea Exterminator",
        "area-name": "Buffalo"
      }
    },
    "/fleas/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "page-url": "https://buffaloexterminators.com/fleas/buffalo-ny/",
        "service-name": "Flea Exterminator in Buffalo, NY",
        "area-name": "Buffalo"
      }
    },
    "/flies": {
      "template": "SERVICE",
      "tokens": {
        "page-url": "https://buffaloexterminators.com/flies/",
        "service-name": "Fly Exterminator",
        "area-name": "Buffalo"
      }
    },
    "/flies/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "page-url": "https://buffaloexterminators.com/flies/buffalo-ny/",
        "service-name": "Fly Exterminator in Buffalo, NY",
        "area-name": "Buffalo"
      }
    },
    "/ticks": {
      "template": "SERVICE",
      "tokens": {
        "page-url": "https://buffaloexterminators.com/ticks/",
        "service-name": "Tick Exterminator",
        "area-name": "Buffalo"
      }
    },
    "/ticks/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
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
    "/locations/buffalo-ny": {
      "[page-url]#location": {
        "section": "location-details"
      },
      "[page-url]#webpage": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/alden": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/amherst": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/cheektowaga": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/clarence": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/depew": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/east-aurora": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/eden": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/hamburg": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/kaisertown": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/kenmore": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/lackawanna": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/lancaster": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/north-buffalo": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/orchard-park": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/west-seneca": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/williamsville": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "hero"
      }
    },
    "/bed-bugs": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "service-intro"
      }
    },
    "/bed-bugs/buffalo-ny": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "service-intro"
      }
    },
    "/rodents": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "service-intro"
      }
    },
    "/rodents/buffalo-ny": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "service-intro"
      }
    },
    "/ants": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "service-intro"
      }
    },
    "/ants/buffalo-ny": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "service-intro"
      }
    },
    "/bees": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "service-intro"
      }
    },
    "/bees/buffalo-ny": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "service-intro"
      }
    },
    "/cockroaches": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "service-intro"
      }
    },
    "/cockroaches/buffalo-ny": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "service-intro"
      }
    },
    "/wasps": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "service-intro"
      }
    },
    "/wasps/buffalo-ny": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "service-intro"
      }
    },
    "/mice": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "service-intro"
      }
    },
    "/mice/buffalo-ny": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "service-intro"
      }
    },
    "/mosquitoes": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "service-intro"
      }
    },
    "/mosquitoes/buffalo-ny": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "service-intro"
      }
    },
    "/rats": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "service-intro"
      }
    },
    "/rats/buffalo-ny": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "service-intro"
      }
    },
    "/fleas": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "service-intro"
      }
    },
    "/fleas/buffalo-ny": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "service-intro"
      }
    },
    "/flies": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "service-intro"
      }
    },
    "/flies/buffalo-ny": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "service-intro"
      }
    },
    "/ticks": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "service-intro"
      }
    },
    "/ticks/buffalo-ny": {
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

## Implementation Notes

1. **Placement:** One `<script type="application/ld+json">` in `<head>`, within the first 14KB.
2. **Entity order:** The organization comes first in `@graph`, then the entities that reference it.
3. **Encoding:** JSON-encode every substituted value and escape any `</script>` as `<\/script>`. Validate with `JSON.parse()` and the [Google Rich Results Test](https://search.google.com/test/rich-results) or the [Schema.org Validator](https://validator.schema.org/).
4. **Route tokens:** `page-url` is stamped per route in the trailing-slash form the business record uses (`https://buffaloexterminators.com/locations/buffalo-ny/`). If the build drops trailing slashes, update `page-url` to match the canonical URL.

---

## Handoff Notes

- **Deliverable:** Schema plan for 42 routes across 5 bound templates
- **Next Skill:** dev-build-astro
- **Related:** See `meta-mapping.md` for title, description and H1 values
- **Values without a business record:** `[LAT]`, `[LONG]`, `[Email]`, `[Opens]`, `[Closes]`, `[Facebook_URL]`, `[Instagram_URL]`, `[Price Range]`, `[Logo_URL]` and `[Business description]`. `[Business Name]` has no record either (the domain suggests "Buffalo Exterminators"). These need records before build, or the build will carry unresolved tokens.
- **Organization address:** The Buffalo office (`locations/buffalo-ny/info.md`) is the only office in the page plan, so `[Street]`, `[City]`, `[State]`, `[ZIP]` and `[Phone]` come from it.
- **SERVICE-AREA on a PLB office:** The 16 `/locations/buffalo-ny/*` routes carry `template_type: SERVICE-AREA`, which the subroutine marks SAB-only, while `buffalo-ny` is `plb`. They are bound to SERVICE-AREA as their views name. The areas are towns and neighborhoods, not counties.
- **BreadcrumbList:** Not in the machine plan. The subroutine's template graphs do not carry it, and its item list differs by route depth. Add it in the build if wanted.

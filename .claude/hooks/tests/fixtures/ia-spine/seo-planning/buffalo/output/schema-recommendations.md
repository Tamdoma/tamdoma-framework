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

> Schema patterns defined in `subroutines/planning/schema-recommendation.md`. See that file for the authoritative templates.

## Overview

This document provides JSON-LD structured data recommendations for each template type. Every page includes the organization entity alongside page-specific schemas in a single `@graph` array, so all `@id` references resolve on the same page.

**Business Type:** PLB (office `buffalo-ny`, `office_type: plb` in the page plan)
**Business Schema Type:** HomeAndConstructionBusiness (handoff input)
**Page Plan:** /.spec/workspaces/website/deliverables/architecture/ia/page-plan.yaml
**Wireframes:** /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/

---

## Self-Contained Schema Pattern

Google processes structured data page by page and cannot resolve cross-page `@id` references. Each page carries the organization entity alongside its page-specific schema. The organization `@id` stays `[site-url]#organization` on every page. Only the property depth varies: full on HOME, compact elsewhere.

The organization entity carries the Buffalo office address (`locations/buffalo-ny/info.md`: 567 Exchange St, Suite 303, Buffalo, NY 14210, 716-800-2847). Its coordinates come from `facts/office-coordinates.yaml` (`buffalo-ny`: 42.8754464, -78.8559144), so every geo-bearing route binds its base template and no `-NO-GEO` variant is needed.

---

## Schema by Template Type

### HOME Template

**Routes:** `/`
**Schema Type:** HomeAndConstructionBusiness (full) + WebPage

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

**Routes:** `/locations/buffalo-ny`
**Schema Type:** HomeAndConstructionBusiness (branch) + inlined parentOrganization + WebPage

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

**Routes:** `/bed-bugs`, `/rodents`, `/ants`, `/bees`, `/cockroaches`, `/wasps`, `/mice`, `/mosquitoes`, `/rats`, `/fleas`, `/flies`, `/ticks`
**Schema Type:** HomeAndConstructionBusiness (compact) + Service, `areaServed` City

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

**Routes:** `/bed-bugs/buffalo-ny`, `/rodents/buffalo-ny`, `/ants/buffalo-ny`, `/bees/buffalo-ny`, `/cockroaches/buffalo-ny`, `/wasps/buffalo-ny`, `/mice/buffalo-ny`, `/mosquitoes/buffalo-ny`, `/rats/buffalo-ny`, `/fleas/buffalo-ny`, `/flies/buffalo-ny`, `/ticks/buffalo-ny`
**Schema Type:** HomeAndConstructionBusiness (compact) + Service, `areaServed` City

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

### SERVICE-AREA Template

**Routes:** `/locations/buffalo-ny/alden`, `/locations/buffalo-ny/amherst`, `/locations/buffalo-ny/cheektowaga`, `/locations/buffalo-ny/clarence`, `/locations/buffalo-ny/depew`, `/locations/buffalo-ny/east-aurora`, `/locations/buffalo-ny/eden`, `/locations/buffalo-ny/hamburg`, `/locations/buffalo-ny/kaisertown`, `/locations/buffalo-ny/kenmore`, `/locations/buffalo-ny/lackawanna`, `/locations/buffalo-ny/lancaster`, `/locations/buffalo-ny/north-buffalo`, `/locations/buffalo-ny/orchard-park`, `/locations/buffalo-ny/west-seneca`, `/locations/buffalo-ny/williamsville`
**Schema Type:** HomeAndConstructionBusiness (compact, no `geo`) + Service, `areaServed` AdministrativeArea

These are the Buffalo office's geo-area pages. The wireframe views name them SERVICE-AREA, so they bind that template and carry no `geo`.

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

**SERVICE-AREA-COMBO** (no route in this plan): same graph, with `areaServed` as an array of AdministrativeArea.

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
}
```

---

### CUSTOM and SECONDARY Templates

No route in this plan binds CUSTOM, SECONDARY-ABOUT or SECONDARY-CONTACT. Their graphs are in the machine plan for completeness: compact organization plus WebPage, AboutPage or ContactPage, each with `mainEntity` pointing at `[site-url]#organization`.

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

<!-- schema-plan:v1 -->
```json
{
  "plan_format": "schema-plan/v1",
  "scope": "local",
  "producer_revision": "schema-recommendation@1.0.4",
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
        "site-url": "https://buffaloexterminators.com/",
        "lat": "42.8754464",
        "long": "-78.8559144"
      }
    },
    "/locations/buffalo-ny": {
      "template": "LOCATION",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/locations/buffalo-ny/",
        "location": "Buffalo",
        "lat": "42.8754464",
        "long": "-78.8559144"
      }
    },
    "/locations/buffalo-ny/alden": {
      "template": "SERVICE-AREA",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/locations/buffalo-ny/alden/",
        "service-name": "Pest Control",
        "area-name": "Alden"
      }
    },
    "/locations/buffalo-ny/amherst": {
      "template": "SERVICE-AREA",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/locations/buffalo-ny/amherst/",
        "service-name": "Pest Control",
        "area-name": "Amherst"
      }
    },
    "/locations/buffalo-ny/cheektowaga": {
      "template": "SERVICE-AREA",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/locations/buffalo-ny/cheektowaga/",
        "service-name": "Pest Control",
        "area-name": "Cheektowaga"
      }
    },
    "/locations/buffalo-ny/clarence": {
      "template": "SERVICE-AREA",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/locations/buffalo-ny/clarence/",
        "service-name": "Pest Control",
        "area-name": "Clarence"
      }
    },
    "/locations/buffalo-ny/depew": {
      "template": "SERVICE-AREA",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/locations/buffalo-ny/depew/",
        "service-name": "Pest Control",
        "area-name": "Depew"
      }
    },
    "/locations/buffalo-ny/east-aurora": {
      "template": "SERVICE-AREA",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/locations/buffalo-ny/east-aurora/",
        "service-name": "Pest Control",
        "area-name": "East Aurora"
      }
    },
    "/locations/buffalo-ny/eden": {
      "template": "SERVICE-AREA",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/locations/buffalo-ny/eden/",
        "service-name": "Pest Control",
        "area-name": "Eden"
      }
    },
    "/locations/buffalo-ny/hamburg": {
      "template": "SERVICE-AREA",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/locations/buffalo-ny/hamburg/",
        "service-name": "Pest Control",
        "area-name": "Hamburg"
      }
    },
    "/locations/buffalo-ny/kaisertown": {
      "template": "SERVICE-AREA",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/locations/buffalo-ny/kaisertown/",
        "service-name": "Pest Control",
        "area-name": "Kaisertown"
      }
    },
    "/locations/buffalo-ny/kenmore": {
      "template": "SERVICE-AREA",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/locations/buffalo-ny/kenmore/",
        "service-name": "Pest Control",
        "area-name": "Kenmore"
      }
    },
    "/locations/buffalo-ny/lackawanna": {
      "template": "SERVICE-AREA",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/locations/buffalo-ny/lackawanna/",
        "service-name": "Pest Control",
        "area-name": "Lackawanna"
      }
    },
    "/locations/buffalo-ny/lancaster": {
      "template": "SERVICE-AREA",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/locations/buffalo-ny/lancaster/",
        "service-name": "Pest Control",
        "area-name": "Lancaster"
      }
    },
    "/locations/buffalo-ny/north-buffalo": {
      "template": "SERVICE-AREA",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/locations/buffalo-ny/north-buffalo/",
        "service-name": "Pest Control",
        "area-name": "North Buffalo"
      }
    },
    "/locations/buffalo-ny/orchard-park": {
      "template": "SERVICE-AREA",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/locations/buffalo-ny/orchard-park/",
        "service-name": "Pest Control",
        "area-name": "Orchard Park"
      }
    },
    "/locations/buffalo-ny/west-seneca": {
      "template": "SERVICE-AREA",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/locations/buffalo-ny/west-seneca/",
        "service-name": "Pest Control",
        "area-name": "West Seneca"
      }
    },
    "/locations/buffalo-ny/williamsville": {
      "template": "SERVICE-AREA",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/locations/buffalo-ny/williamsville/",
        "service-name": "Pest Control",
        "area-name": "Williamsville"
      }
    },
    "/bed-bugs": {
      "template": "SERVICE",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/bed-bugs/",
        "service-name": "Bed Bug Exterminator",
        "area-name": "Buffalo",
        "lat": "42.8754464",
        "long": "-78.8559144"
      }
    },
    "/bed-bugs/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/bed-bugs/buffalo-ny/",
        "service-name": "Bed Bug Exterminator in Buffalo",
        "area-name": "Buffalo",
        "lat": "42.8754464",
        "long": "-78.8559144"
      }
    },
    "/rodents": {
      "template": "SERVICE",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/rodents/",
        "service-name": "Rodent Control",
        "area-name": "Buffalo",
        "lat": "42.8754464",
        "long": "-78.8559144"
      }
    },
    "/rodents/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/rodents/buffalo-ny/",
        "service-name": "Rodent Control in Buffalo",
        "area-name": "Buffalo",
        "lat": "42.8754464",
        "long": "-78.8559144"
      }
    },
    "/ants": {
      "template": "SERVICE",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/ants/",
        "service-name": "Ant Control",
        "area-name": "Buffalo",
        "lat": "42.8754464",
        "long": "-78.8559144"
      }
    },
    "/ants/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/ants/buffalo-ny/",
        "service-name": "Ant Control in Buffalo",
        "area-name": "Buffalo",
        "lat": "42.8754464",
        "long": "-78.8559144"
      }
    },
    "/bees": {
      "template": "SERVICE",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/bees/",
        "service-name": "Bee Removal",
        "area-name": "Buffalo",
        "lat": "42.8754464",
        "long": "-78.8559144"
      }
    },
    "/bees/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/bees/buffalo-ny/",
        "service-name": "Bee Removal in Buffalo",
        "area-name": "Buffalo",
        "lat": "42.8754464",
        "long": "-78.8559144"
      }
    },
    "/cockroaches": {
      "template": "SERVICE",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/cockroaches/",
        "service-name": "Cockroach Exterminator",
        "area-name": "Buffalo",
        "lat": "42.8754464",
        "long": "-78.8559144"
      }
    },
    "/cockroaches/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/cockroaches/buffalo-ny/",
        "service-name": "Cockroach Exterminator in Buffalo",
        "area-name": "Buffalo",
        "lat": "42.8754464",
        "long": "-78.8559144"
      }
    },
    "/wasps": {
      "template": "SERVICE",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/wasps/",
        "service-name": "Wasp Removal",
        "area-name": "Buffalo",
        "lat": "42.8754464",
        "long": "-78.8559144"
      }
    },
    "/wasps/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/wasps/buffalo-ny/",
        "service-name": "Wasp Removal in Buffalo",
        "area-name": "Buffalo",
        "lat": "42.8754464",
        "long": "-78.8559144"
      }
    },
    "/mice": {
      "template": "SERVICE",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/mice/",
        "service-name": "Mouse Control",
        "area-name": "Buffalo",
        "lat": "42.8754464",
        "long": "-78.8559144"
      }
    },
    "/mice/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/mice/buffalo-ny/",
        "service-name": "Mouse Control in Buffalo",
        "area-name": "Buffalo",
        "lat": "42.8754464",
        "long": "-78.8559144"
      }
    },
    "/mosquitoes": {
      "template": "SERVICE",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/mosquitoes/",
        "service-name": "Mosquito Exterminator",
        "area-name": "Buffalo",
        "lat": "42.8754464",
        "long": "-78.8559144"
      }
    },
    "/mosquitoes/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/mosquitoes/buffalo-ny/",
        "service-name": "Mosquito Exterminator in Buffalo",
        "area-name": "Buffalo",
        "lat": "42.8754464",
        "long": "-78.8559144"
      }
    },
    "/rats": {
      "template": "SERVICE",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/rats/",
        "service-name": "Rat Exterminator",
        "area-name": "Buffalo",
        "lat": "42.8754464",
        "long": "-78.8559144"
      }
    },
    "/rats/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/rats/buffalo-ny/",
        "service-name": "Rat Exterminator in Buffalo",
        "area-name": "Buffalo",
        "lat": "42.8754464",
        "long": "-78.8559144"
      }
    },
    "/fleas": {
      "template": "SERVICE",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/fleas/",
        "service-name": "Flea Exterminator",
        "area-name": "Buffalo",
        "lat": "42.8754464",
        "long": "-78.8559144"
      }
    },
    "/fleas/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/fleas/buffalo-ny/",
        "service-name": "Flea Exterminator in Buffalo",
        "area-name": "Buffalo",
        "lat": "42.8754464",
        "long": "-78.8559144"
      }
    },
    "/flies": {
      "template": "SERVICE",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/flies/",
        "service-name": "Fly Exterminator",
        "area-name": "Buffalo",
        "lat": "42.8754464",
        "long": "-78.8559144"
      }
    },
    "/flies/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/flies/buffalo-ny/",
        "service-name": "Fly Exterminator in Buffalo",
        "area-name": "Buffalo",
        "lat": "42.8754464",
        "long": "-78.8559144"
      }
    },
    "/ticks": {
      "template": "SERVICE",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/ticks/",
        "service-name": "Tick Exterminator",
        "area-name": "Buffalo",
        "lat": "42.8754464",
        "long": "-78.8559144"
      }
    },
    "/ticks/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "site-url": "https://buffaloexterminators.com/",
        "page-url": "https://buffaloexterminators.com/ticks/buffalo-ny/",
        "service-name": "Tick Exterminator in Buffalo",
        "area-name": "Buffalo",
        "lat": "42.8754464",
        "long": "-78.8559144"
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
        "section": "services-grid"
      }
    },
    "/locations/buffalo-ny/amherst": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "services-grid"
      }
    },
    "/locations/buffalo-ny/cheektowaga": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "services-grid"
      }
    },
    "/locations/buffalo-ny/clarence": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "services-grid"
      }
    },
    "/locations/buffalo-ny/depew": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "services-grid"
      }
    },
    "/locations/buffalo-ny/east-aurora": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "services-grid"
      }
    },
    "/locations/buffalo-ny/eden": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "services-grid"
      }
    },
    "/locations/buffalo-ny/hamburg": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "services-grid"
      }
    },
    "/locations/buffalo-ny/kaisertown": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "services-grid"
      }
    },
    "/locations/buffalo-ny/kenmore": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "services-grid"
      }
    },
    "/locations/buffalo-ny/lackawanna": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "services-grid"
      }
    },
    "/locations/buffalo-ny/lancaster": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "services-grid"
      }
    },
    "/locations/buffalo-ny/north-buffalo": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "services-grid"
      }
    },
    "/locations/buffalo-ny/orchard-park": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "services-grid"
      }
    },
    "/locations/buffalo-ny/west-seneca": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "services-grid"
      }
    },
    "/locations/buffalo-ny/williamsville": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "section": "services-grid"
      }
    },
    "/bed-bugs": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "fact": "services/bed-bugs.md"
      }
    },
    "/bed-bugs/buffalo-ny": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "fact": "services/bed-bugs.md"
      }
    },
    "/rodents": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "fact": "services/rodents.md"
      }
    },
    "/rodents/buffalo-ny": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "fact": "services/rodents.md"
      }
    },
    "/ants": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "fact": "services/ants.md"
      }
    },
    "/ants/buffalo-ny": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "fact": "services/ants.md"
      }
    },
    "/bees": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "fact": "services/bees.md"
      }
    },
    "/bees/buffalo-ny": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "fact": "services/bees.md"
      }
    },
    "/cockroaches": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "fact": "services/cockroaches.md"
      }
    },
    "/cockroaches/buffalo-ny": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "fact": "services/cockroaches.md"
      }
    },
    "/wasps": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "fact": "services/wasps.md"
      }
    },
    "/wasps/buffalo-ny": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "fact": "services/wasps.md"
      }
    },
    "/mice": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "fact": "services/mice.md"
      }
    },
    "/mice/buffalo-ny": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "fact": "services/mice.md"
      }
    },
    "/mosquitoes": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "fact": "services/mosquitoes.md"
      }
    },
    "/mosquitoes/buffalo-ny": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "fact": "services/mosquitoes.md"
      }
    },
    "/rats": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "fact": "services/rats.md"
      }
    },
    "/rats/buffalo-ny": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "fact": "services/rats.md"
      }
    },
    "/fleas": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "fact": "services/fleas.md"
      }
    },
    "/fleas/buffalo-ny": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "fact": "services/fleas.md"
      }
    },
    "/flies": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "fact": "services/flies.md"
      }
    },
    "/flies/buffalo-ny": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "fact": "services/flies.md"
      }
    },
    "/ticks": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "fact": "services/ticks.md"
      }
    },
    "/ticks/buffalo-ny": {
      "[site-url]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[page-url]#service": {
        "fact": "services/ticks.md"
      }
    }
  }
}
```

---

## Implementation Notes

1. **Self-contained pages:** Every page includes both the business entity and page-specific schema in a single `@graph`.
2. **Machine plan:** The `## Machine Plan` block is the only machine-read region. Its `templates.<NAME>.graph` is the entity array emitted for routes bound to that template.
3. **Consistent @id:** The organization `@id` is always `[site-url]#organization`.
4. **Placement:** JSON-LD in `<script type="application/ld+json">` within `<head>`.
5. **Route tokens:** Each route stamps `site-url` and `page-url` (production domain from the office records, trailing slash). Geo-bearing routes stamp `lat`/`long`. Service routes stamp `service-name` from the services record and `area-name`. Geo-area routes stamp `service-name` "Pest Control" (GBP primary category) and `area-name` from the area record.
6. **Validation:** After substituting all placeholders, JSON-encode values and validate with `JSON.parse()` or Google's Rich Results Test.

---

## Handoff Notes

- **Deliverable:** Schema recommendations for 42 routes across 5 bound template types (HOME, LOCATION, SERVICE, SERVICE-LOCATION, SERVICE-AREA)
- **Next Skill:** dev-build-astro
- **Related:** See `meta-mapping.md` for title, description and H1 values
- **Missing business records:** No record supplies business name, business description, email, opening hours, sameAs URLs, price range or logo. HOME carries these properties per the template, and the verifier treats every graph property as required. The build must supply them or the HOME graph will fail conformance.
- **Service description:** `[15-20 word declarative description]` has no record source. The build must write it per service route from the service page copy.
- **BreadcrumbList:** Not in the template graphs, because the base templates do not carry it.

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

This document provides JSON-LD structured data recommendations for each template type. Every page includes the organization entity alongside page-specific schemas in a single `@graph` array, ensuring all `@id` references resolve on the same page.

**Business Type:** PLB (the Buffalo office, `office_type: plb` in the page plan)
**Page Plan:** /.spec/workspaces/website/deliverables/architecture/ia/page-plan.yaml
**Wireframes:** /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/

| Template | Routes | Organization rendering | Geo |
|----------|--------|------------------------|-----|
| HOME | 1 | full | Buffalo office coordinates |
| LOCATION | 1 | branch + inlined parentOrganization | Buffalo office coordinates |
| SERVICE | 12 | compact | Buffalo office coordinates |
| SERVICE-LOCATION | 12 | compact | Buffalo office coordinates |
| SERVICE-AREA | 16 | compact | none (SERVICE-AREA carries no geo) |

The organization entity carries the Buffalo office address (567 Exchange St, Suite 303, Buffalo, NY 14210, `locations/buffalo-ny/info.md`). Its row in `facts/office-coordinates.yaml` has coordinates (42.8754464, -78.8559144), so every geo-bearing route binds its base template and no `-NO-GEO` variant is needed.

---

## Self-Contained Schema Pattern

Google processes structured data page-by-page; cross-page `@id` references are dangling pointers that Google cannot resolve. Each page must include the organization entity alongside page-specific schemas. Each inclusion serves a semantic purpose (`provider`, `mainEntity`, `parentOrganization`). The `@id` stays `[Home_URL]#organization` on every page; only the property depth varies (full on HOME, compact elsewhere).

---

## Schema by Template Type

### HOME Template

**Schema Type:** HomeAndConstructionBusiness (full) + WebPage in `@graph`. Route: `/`.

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

**Schema Type:** HomeAndConstructionBusiness (branch) + inlined parentOrganization + WebPage in `@graph`. Route: `/locations/buffalo-ny`.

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

**Schema Type:** HomeAndConstructionBusiness (compact) + Service in `@graph`, `areaServed` City. Routes: the 12 service hubs (`/bed-bugs`, `/rodents`, ...).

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

**Schema Type:** HomeAndConstructionBusiness (compact) + Service in `@graph`, `areaServed` City. Routes: the 12 `/<service>/buffalo-ny` pages.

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

**Schema Type:** HomeAndConstructionBusiness (compact, no geo) + Service in `@graph`, `areaServed` AdministrativeArea. Routes: the 16 `/locations/buffalo-ny/<area>` pages.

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

**SERVICE-AREA-COMBO:** no route binds it. Only `areaServed` differs (an array of AdministrativeArea), shown in the machine plan.

---

### CUSTOM and SECONDARY Templates

No page-plan route binds CUSTOM, SECONDARY-ABOUT or SECONDARY-CONTACT. Their graphs (compact organization + WebPage, AboutPage or ContactPage with `mainEntity` pointing to `[Home_URL]#organization`) are in the machine plan for later pages.

---

### BreadcrumbList

Add a BreadcrumbList to the same `@graph` on every page. It references no `@id`, so it is not part of the machine plan:

```json
{
  "@type": "BreadcrumbList",
  "itemListElement": [
    { "@type": "ListItem", "position": 1, "name": "Home", "item": "[Home_URL]" },
    { "@type": "ListItem", "position": 2, "name": "[Page Name]", "item": "[Page_URL]" }
  ]
}
```

---

## Machine Plan

This artifact carries exactly one marked machine plan block. The block between the marker and its closing fence is the only machine-read region of this document; prose and the fenced examples above are human documentation only.

Route tokens set here: `lat`/`long` from the Buffalo office row of `facts/office-coordinates.yaml`, page URLs on the business's site `https://buffaloexterminators.com` (from `locations/buffalo-ny/info.md`), service and area names from the page plan, and a 15-20 word description per Service built only from record facts. Site-wide tokens (`home-url`, `business-name`, `phone`, `street`, `city`, `state`, `zip`, and the HOME-only tokens) come from the build's facts file.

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
        "location-url": "https://buffaloexterminators.com/locations/buffalo-ny",
        "location": "Buffalo",
        "lat": "42.8754464",
        "long": "-78.8559144"
      }
    },
    "/locations/buffalo-ny/alden": {
      "template": "SERVICE-AREA",
      "tokens": {
        "service-url": "https://buffaloexterminators.com/locations/buffalo-ny/alden",
        "service-name": "Pest Control in Alden",
        "area-name": "Alden",
        "15-20-word-declarative-description": "Pest control in Alden, NY from the Buffalo office of a state-certified, licensed and insured pest control operator."
      }
    },
    "/locations/buffalo-ny/amherst": {
      "template": "SERVICE-AREA",
      "tokens": {
        "service-url": "https://buffaloexterminators.com/locations/buffalo-ny/amherst",
        "service-name": "Pest Control in Amherst",
        "area-name": "Amherst",
        "15-20-word-declarative-description": "Pest control in Amherst, NY from the Buffalo office of a state-certified, licensed and insured pest control operator."
      }
    },
    "/locations/buffalo-ny/cheektowaga": {
      "template": "SERVICE-AREA",
      "tokens": {
        "service-url": "https://buffaloexterminators.com/locations/buffalo-ny/cheektowaga",
        "service-name": "Pest Control in Cheektowaga",
        "area-name": "Cheektowaga",
        "15-20-word-declarative-description": "Pest control in Cheektowaga, NY from the Buffalo office of a state-certified, licensed and insured pest control operator."
      }
    },
    "/locations/buffalo-ny/clarence": {
      "template": "SERVICE-AREA",
      "tokens": {
        "service-url": "https://buffaloexterminators.com/locations/buffalo-ny/clarence",
        "service-name": "Pest Control in Clarence",
        "area-name": "Clarence",
        "15-20-word-declarative-description": "Pest control in Clarence, NY from the Buffalo office of a state-certified, licensed and insured pest control operator."
      }
    },
    "/locations/buffalo-ny/depew": {
      "template": "SERVICE-AREA",
      "tokens": {
        "service-url": "https://buffaloexterminators.com/locations/buffalo-ny/depew",
        "service-name": "Pest Control in Depew",
        "area-name": "Depew",
        "15-20-word-declarative-description": "Pest control in Depew, NY from the Buffalo office of a state-certified, licensed and insured pest control operator."
      }
    },
    "/locations/buffalo-ny/east-aurora": {
      "template": "SERVICE-AREA",
      "tokens": {
        "service-url": "https://buffaloexterminators.com/locations/buffalo-ny/east-aurora",
        "service-name": "Pest Control in East Aurora",
        "area-name": "East Aurora",
        "15-20-word-declarative-description": "Pest control in East Aurora, NY from the Buffalo office of a state-certified, licensed and insured pest control operator."
      }
    },
    "/locations/buffalo-ny/eden": {
      "template": "SERVICE-AREA",
      "tokens": {
        "service-url": "https://buffaloexterminators.com/locations/buffalo-ny/eden",
        "service-name": "Pest Control in Eden",
        "area-name": "Eden",
        "15-20-word-declarative-description": "Pest control in Eden, NY from the Buffalo office of a state-certified, licensed and insured pest control operator."
      }
    },
    "/locations/buffalo-ny/hamburg": {
      "template": "SERVICE-AREA",
      "tokens": {
        "service-url": "https://buffaloexterminators.com/locations/buffalo-ny/hamburg",
        "service-name": "Pest Control in Hamburg",
        "area-name": "Hamburg",
        "15-20-word-declarative-description": "Pest control in Hamburg, NY from the Buffalo office of a state-certified, licensed and insured pest control operator."
      }
    },
    "/locations/buffalo-ny/kaisertown": {
      "template": "SERVICE-AREA",
      "tokens": {
        "service-url": "https://buffaloexterminators.com/locations/buffalo-ny/kaisertown",
        "service-name": "Pest Control in Kaisertown",
        "area-name": "Kaisertown",
        "15-20-word-declarative-description": "Pest control in Kaisertown, NY from the Buffalo office of a state-certified, licensed and insured pest control operator."
      }
    },
    "/locations/buffalo-ny/kenmore": {
      "template": "SERVICE-AREA",
      "tokens": {
        "service-url": "https://buffaloexterminators.com/locations/buffalo-ny/kenmore",
        "service-name": "Pest Control in Kenmore",
        "area-name": "Kenmore",
        "15-20-word-declarative-description": "Pest control in Kenmore, NY from the Buffalo office of a state-certified, licensed and insured pest control operator."
      }
    },
    "/locations/buffalo-ny/lackawanna": {
      "template": "SERVICE-AREA",
      "tokens": {
        "service-url": "https://buffaloexterminators.com/locations/buffalo-ny/lackawanna",
        "service-name": "Pest Control in Lackawanna",
        "area-name": "Lackawanna",
        "15-20-word-declarative-description": "Pest control in Lackawanna, NY from the Buffalo office of a state-certified, licensed and insured pest control operator."
      }
    },
    "/locations/buffalo-ny/lancaster": {
      "template": "SERVICE-AREA",
      "tokens": {
        "service-url": "https://buffaloexterminators.com/locations/buffalo-ny/lancaster",
        "service-name": "Pest Control in Lancaster",
        "area-name": "Lancaster",
        "15-20-word-declarative-description": "Pest control in Lancaster, NY from the Buffalo office of a state-certified, licensed and insured pest control operator."
      }
    },
    "/locations/buffalo-ny/north-buffalo": {
      "template": "SERVICE-AREA",
      "tokens": {
        "service-url": "https://buffaloexterminators.com/locations/buffalo-ny/north-buffalo",
        "service-name": "Pest Control in North Buffalo",
        "area-name": "North Buffalo",
        "15-20-word-declarative-description": "Pest control in North Buffalo, NY from the Buffalo office of a state-certified, licensed and insured pest control operator."
      }
    },
    "/locations/buffalo-ny/orchard-park": {
      "template": "SERVICE-AREA",
      "tokens": {
        "service-url": "https://buffaloexterminators.com/locations/buffalo-ny/orchard-park",
        "service-name": "Pest Control in Orchard Park",
        "area-name": "Orchard Park",
        "15-20-word-declarative-description": "Pest control in Orchard Park, NY from the Buffalo office of a state-certified, licensed and insured pest control operator."
      }
    },
    "/locations/buffalo-ny/west-seneca": {
      "template": "SERVICE-AREA",
      "tokens": {
        "service-url": "https://buffaloexterminators.com/locations/buffalo-ny/west-seneca",
        "service-name": "Pest Control in West Seneca",
        "area-name": "West Seneca",
        "15-20-word-declarative-description": "Pest control in West Seneca, NY from the Buffalo office of a state-certified, licensed and insured pest control operator."
      }
    },
    "/locations/buffalo-ny/williamsville": {
      "template": "SERVICE-AREA",
      "tokens": {
        "service-url": "https://buffaloexterminators.com/locations/buffalo-ny/williamsville",
        "service-name": "Pest Control in Williamsville",
        "area-name": "Williamsville",
        "15-20-word-declarative-description": "Pest control in Williamsville, NY from the Buffalo office of a state-certified, licensed and insured pest control operator."
      }
    },
    "/bed-bugs": {
      "template": "SERVICE",
      "tokens": {
        "service-url": "https://buffaloexterminators.com/bed-bugs",
        "service-name": "Bed Bug Exterminator",
        "area-name": "Buffalo",
        "15-20-word-declarative-description": "Bed Bug Exterminator across Western New York from a state-certified, licensed and insured pest control operator, with a free estimate.",
        "lat": "42.8754464",
        "long": "-78.8559144"
      }
    },
    "/bed-bugs/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "service-url": "https://buffaloexterminators.com/bed-bugs/buffalo-ny",
        "service-name": "Bed Bug Exterminator in Buffalo",
        "area-name": "Buffalo",
        "15-20-word-declarative-description": "Bed Bug Exterminator in Buffalo, NY from a state-certified, licensed and insured pest control operator on Exchange Street.",
        "lat": "42.8754464",
        "long": "-78.8559144"
      }
    },
    "/rodents": {
      "template": "SERVICE",
      "tokens": {
        "service-url": "https://buffaloexterminators.com/rodents",
        "service-name": "Rodent Control",
        "area-name": "Buffalo",
        "15-20-word-declarative-description": "Rodent Control across Western New York from a state-certified, licensed and insured pest control operator, with a free estimate.",
        "lat": "42.8754464",
        "long": "-78.8559144"
      }
    },
    "/rodents/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "service-url": "https://buffaloexterminators.com/rodents/buffalo-ny",
        "service-name": "Rodent Control in Buffalo",
        "area-name": "Buffalo",
        "15-20-word-declarative-description": "Rodent Control in Buffalo, NY from a state-certified, licensed and insured pest control operator on Exchange Street.",
        "lat": "42.8754464",
        "long": "-78.8559144"
      }
    },
    "/ants": {
      "template": "SERVICE",
      "tokens": {
        "service-url": "https://buffaloexterminators.com/ants",
        "service-name": "Ant Control",
        "area-name": "Buffalo",
        "15-20-word-declarative-description": "Ant Control across Western New York from a state-certified, licensed and insured pest control operator, with a free estimate.",
        "lat": "42.8754464",
        "long": "-78.8559144"
      }
    },
    "/ants/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "service-url": "https://buffaloexterminators.com/ants/buffalo-ny",
        "service-name": "Ant Control in Buffalo",
        "area-name": "Buffalo",
        "15-20-word-declarative-description": "Ant Control in Buffalo, NY from a state-certified, licensed and insured pest control operator on Exchange Street.",
        "lat": "42.8754464",
        "long": "-78.8559144"
      }
    },
    "/bees": {
      "template": "SERVICE",
      "tokens": {
        "service-url": "https://buffaloexterminators.com/bees",
        "service-name": "Bee Removal",
        "area-name": "Buffalo",
        "15-20-word-declarative-description": "Bee Removal across Western New York from a state-certified, licensed and insured pest control operator, with a free estimate.",
        "lat": "42.8754464",
        "long": "-78.8559144"
      }
    },
    "/bees/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "service-url": "https://buffaloexterminators.com/bees/buffalo-ny",
        "service-name": "Bee Removal in Buffalo",
        "area-name": "Buffalo",
        "15-20-word-declarative-description": "Bee Removal in Buffalo, NY from a state-certified, licensed and insured pest control operator on Exchange Street.",
        "lat": "42.8754464",
        "long": "-78.8559144"
      }
    },
    "/cockroaches": {
      "template": "SERVICE",
      "tokens": {
        "service-url": "https://buffaloexterminators.com/cockroaches",
        "service-name": "Cockroach Exterminator",
        "area-name": "Buffalo",
        "15-20-word-declarative-description": "Cockroach Exterminator across Western New York from a state-certified, licensed and insured pest control operator, with a free estimate.",
        "lat": "42.8754464",
        "long": "-78.8559144"
      }
    },
    "/cockroaches/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "service-url": "https://buffaloexterminators.com/cockroaches/buffalo-ny",
        "service-name": "Cockroach Exterminator in Buffalo",
        "area-name": "Buffalo",
        "15-20-word-declarative-description": "Cockroach Exterminator in Buffalo, NY from a state-certified, licensed and insured pest control operator on Exchange Street.",
        "lat": "42.8754464",
        "long": "-78.8559144"
      }
    },
    "/wasps": {
      "template": "SERVICE",
      "tokens": {
        "service-url": "https://buffaloexterminators.com/wasps",
        "service-name": "Wasp Removal",
        "area-name": "Buffalo",
        "15-20-word-declarative-description": "Wasp Removal across Western New York from a state-certified, licensed and insured pest control operator, with a free estimate.",
        "lat": "42.8754464",
        "long": "-78.8559144"
      }
    },
    "/wasps/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "service-url": "https://buffaloexterminators.com/wasps/buffalo-ny",
        "service-name": "Wasp Removal in Buffalo",
        "area-name": "Buffalo",
        "15-20-word-declarative-description": "Wasp Removal in Buffalo, NY from a state-certified, licensed and insured pest control operator on Exchange Street.",
        "lat": "42.8754464",
        "long": "-78.8559144"
      }
    },
    "/mice": {
      "template": "SERVICE",
      "tokens": {
        "service-url": "https://buffaloexterminators.com/mice",
        "service-name": "Mouse Control",
        "area-name": "Buffalo",
        "15-20-word-declarative-description": "Mouse Control across Western New York from a state-certified, licensed and insured pest control operator, with a free estimate.",
        "lat": "42.8754464",
        "long": "-78.8559144"
      }
    },
    "/mice/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "service-url": "https://buffaloexterminators.com/mice/buffalo-ny",
        "service-name": "Mouse Control in Buffalo",
        "area-name": "Buffalo",
        "15-20-word-declarative-description": "Mouse Control in Buffalo, NY from a state-certified, licensed and insured pest control operator on Exchange Street.",
        "lat": "42.8754464",
        "long": "-78.8559144"
      }
    },
    "/mosquitoes": {
      "template": "SERVICE",
      "tokens": {
        "service-url": "https://buffaloexterminators.com/mosquitoes",
        "service-name": "Mosquito Exterminator",
        "area-name": "Buffalo",
        "15-20-word-declarative-description": "Mosquito Exterminator across Western New York from a state-certified, licensed and insured pest control operator, with a free estimate.",
        "lat": "42.8754464",
        "long": "-78.8559144"
      }
    },
    "/mosquitoes/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "service-url": "https://buffaloexterminators.com/mosquitoes/buffalo-ny",
        "service-name": "Mosquito Exterminator in Buffalo",
        "area-name": "Buffalo",
        "15-20-word-declarative-description": "Mosquito Exterminator in Buffalo, NY from a state-certified, licensed and insured pest control operator on Exchange Street.",
        "lat": "42.8754464",
        "long": "-78.8559144"
      }
    },
    "/rats": {
      "template": "SERVICE",
      "tokens": {
        "service-url": "https://buffaloexterminators.com/rats",
        "service-name": "Rat Exterminator",
        "area-name": "Buffalo",
        "15-20-word-declarative-description": "Rat Exterminator across Western New York from a state-certified, licensed and insured pest control operator, with a free estimate.",
        "lat": "42.8754464",
        "long": "-78.8559144"
      }
    },
    "/rats/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "service-url": "https://buffaloexterminators.com/rats/buffalo-ny",
        "service-name": "Rat Exterminator in Buffalo",
        "area-name": "Buffalo",
        "15-20-word-declarative-description": "Rat Exterminator in Buffalo, NY from a state-certified, licensed and insured pest control operator on Exchange Street.",
        "lat": "42.8754464",
        "long": "-78.8559144"
      }
    },
    "/fleas": {
      "template": "SERVICE",
      "tokens": {
        "service-url": "https://buffaloexterminators.com/fleas",
        "service-name": "Flea Exterminator",
        "area-name": "Buffalo",
        "15-20-word-declarative-description": "Flea Exterminator across Western New York from a state-certified, licensed and insured pest control operator, with a free estimate.",
        "lat": "42.8754464",
        "long": "-78.8559144"
      }
    },
    "/fleas/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "service-url": "https://buffaloexterminators.com/fleas/buffalo-ny",
        "service-name": "Flea Exterminator in Buffalo",
        "area-name": "Buffalo",
        "15-20-word-declarative-description": "Flea Exterminator in Buffalo, NY from a state-certified, licensed and insured pest control operator on Exchange Street.",
        "lat": "42.8754464",
        "long": "-78.8559144"
      }
    },
    "/flies": {
      "template": "SERVICE",
      "tokens": {
        "service-url": "https://buffaloexterminators.com/flies",
        "service-name": "Fly Exterminator",
        "area-name": "Buffalo",
        "15-20-word-declarative-description": "Fly Exterminator across Western New York from a state-certified, licensed and insured pest control operator, with a free estimate.",
        "lat": "42.8754464",
        "long": "-78.8559144"
      }
    },
    "/flies/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "service-url": "https://buffaloexterminators.com/flies/buffalo-ny",
        "service-name": "Fly Exterminator in Buffalo",
        "area-name": "Buffalo",
        "15-20-word-declarative-description": "Fly Exterminator in Buffalo, NY from a state-certified, licensed and insured pest control operator on Exchange Street.",
        "lat": "42.8754464",
        "long": "-78.8559144"
      }
    },
    "/ticks": {
      "template": "SERVICE",
      "tokens": {
        "service-url": "https://buffaloexterminators.com/ticks",
        "service-name": "Tick Exterminator",
        "area-name": "Buffalo",
        "15-20-word-declarative-description": "Tick Exterminator across Western New York from a state-certified, licensed and insured pest control operator, with a free estimate.",
        "lat": "42.8754464",
        "long": "-78.8559144"
      }
    },
    "/ticks/buffalo-ny": {
      "template": "SERVICE-LOCATION",
      "tokens": {
        "service-url": "https://buffaloexterminators.com/ticks/buffalo-ny",
        "service-name": "Tick Exterminator in Buffalo",
        "area-name": "Buffalo",
        "15-20-word-declarative-description": "Tick Exterminator in Buffalo, NY from a state-certified, licensed and insured pest control operator on Exchange Street.",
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
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/amherst": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/cheektowaga": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/clarence": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/depew": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/east-aurora": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/eden": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/hamburg": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/kaisertown": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/kenmore": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/lackawanna": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/lancaster": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/north-buffalo": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/orchard-park": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/west-seneca": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "section": "hero"
      }
    },
    "/locations/buffalo-ny/williamsville": {
      "[Home_URL]#organization": {
        "fact": "locations/buffalo-ny/info.md"
      },
      "[Service_URL]#service": {
        "section": "hero"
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

The organization entity cites the Buffalo office record that holds its address and phone. WebPage entities cite each page's `hero`, the branch entity cites `location-details`, Service entities on service pages cite `service-intro`, and Service entities on geo-area pages cite the `hero` that names the area and the Buffalo office serving it.

---

## LocalBusiness Subtypes

`HomeAndConstructionBusiness` is the handoff's `business_schema_type`. Schema.org has no pest control subtype under it, so this category type is the most specific valid choice.

Full list: https://schema.org/LocalBusiness

---

## Implementation Notes

1. **Self-contained pages:** Every page includes both the business entity and page-specific schema in a single `@graph`.
2. **Machine plan:** `templates.<NAME>.graph` is the authoritative entity array downstream tooling emits for routes bound to that template.
3. **Consistent @id:** The organization `@id` is always `[Home_URL]#organization` on every page.
4. **Placement:** JSON-LD in `<script type="application/ld+json">` within `<head>`, ideally in the first 14KB.
5. **Entity ordering:** The organization comes first in the `@graph`, then the referencing entity.
6. **Compact vs Full:** Only the homepage carries the full organization. SERVICE-AREA routes carry no `geo`.
7. **Validation:** After substituting all placeholders, JSON-encode values and validate with `JSON.parse()` or Google's Rich Results Test.

---

## Handoff Notes

- **Deliverable:** Schema recommendations for 42 routes across 5 bound templates
- **Next Skill:** dev-build-astro
- **Related:** See `meta-mapping.md` for title, description and H1 values
- **Notes:** No business record states the business name, email, opening hours, social profiles, price range, logo or a business description. The HOME graph keeps those properties as the template defines them, so the build must source each value or the schema check will report the unresolved token. SERVICE-AREA is bound to the 16 geo-area pages because their route views name it, although the Buffalo office is PLB.

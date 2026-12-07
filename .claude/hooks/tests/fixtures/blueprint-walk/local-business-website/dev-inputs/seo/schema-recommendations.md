# Schema recommendations

Local scope: Walk Plumbing.

<!-- schema-plan:v1 -->
```json
{
  "plan_format": "schema-plan/v1",
  "scope": "local",
  "producer_revision": "fixture-local@1",
  "tokens": [
    "site-url",
    "page-url",
    "location-slug"
  ],
  "templates": {
    "HOME": {
      "graph": [
        {
          "@type": "Plumber",
          "@id": "[site-url]#organization",
          "name": "Walk Plumbing",
          "url": "[site-url]"
        },
        {
          "@type": "WebPage",
          "@id": "[site-url]#webpage",
          "url": "[site-url]",
          "mainEntity": {
            "@id": "[site-url]#organization"
          }
        },
        {
          "@type": "BreadcrumbList",
          "@id": "[site-url]#breadcrumb",
          "itemListElement": [
            {
              "@type": "ListItem",
              "position": 1,
              "name": "Home",
              "item": "[site-url]"
            }
          ]
        }
      ]
    },
    "SERVICE": {
      "graph": [
        {
          "@type": "Plumber",
          "@id": "[site-url]#organization",
          "name": "Walk Plumbing",
          "url": "[site-url]"
        },
        {
          "@type": "Service",
          "@id": "[page-url]#service",
          "name": "Drain Cleaning",
          "provider": {
            "@id": "[site-url]#organization"
          },
          "areaServed": {
            "@type": "City",
            "name": "Austin"
          }
        }
      ]
    }
  },
  "routes": {
    "/": {
      "template": "HOME",
      "tokens": {
        "site-url": "https://walk.example/"
      }
    },
    "/contact/": {
      "template": "HOME",
      "tokens": {
        "site-url": "https://walk.example/"
      }
    },
    "/services/plumbing/": {
      "template": "SERVICE",
      "tokens": {
        "site-url": "https://walk.example/",
        "page-url": "https://walk.example/services/plumbing/"
      }
    },
    "/services/drain-cleaning/": {
      "template": "SERVICE",
      "tokens": {
        "site-url": "https://walk.example/",
        "page-url": "https://walk.example/services/drain-cleaning/"
      }
    }
  }
}
```

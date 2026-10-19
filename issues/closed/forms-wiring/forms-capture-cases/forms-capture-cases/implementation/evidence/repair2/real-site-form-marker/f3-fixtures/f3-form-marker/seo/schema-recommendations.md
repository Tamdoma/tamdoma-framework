# Schema recommendations

Local scope: Fixture Business.

<!-- schema-plan:v1 -->
```json
{
  "plan_format": "schema-plan/v1",
  "scope": "local",
  "producer_revision": "f3-fixture@1",
  "tokens": [
    "site-url",
    "page-url"
  ],
  "templates": {
    "BASIC": {
      "graph": [
        {
          "@type": "LocalBusiness",
          "@id": "[site-url]#organization",
          "name": "Fixture Business",
          "url": "[site-url]"
        },
        {
          "@type": "WebPage",
          "@id": "[page-url]#webpage",
          "url": "[page-url]"
        }
      ]
    }
  },
  "routes": {
    "/": {
      "template": "BASIC",
      "tokens": {
        "site-url": "http://localhost:8143",
        "page-url": "http://localhost:8143/"
      }
    },
    "/contact/": {
      "template": "BASIC",
      "tokens": {
        "site-url": "http://localhost:8143",
        "page-url": "http://localhost:8143/contact/"
      }
    }
  }
}
```

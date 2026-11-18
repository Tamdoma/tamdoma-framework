# Schema recommendations

<!-- schema-plan:v1 -->
```json
{
  "plan_format": "schema-plan/v1",
  "scope": "local",
  "producer_revision": "fixture-site-no-slash@1",
  "tokens": [
    "site-url"
  ],
  "templates": {
    "LOC": {
      "graph": [
        {
          "@type": "Plumber",
          "@id": "[site-url]locations/austin/#location",
          "name": "Co - Austin"
        }
      ]
    }
  },
  "routes": {
    "/": {
      "template": "LOC",
      "tokens": {}
    }
  }
}
```

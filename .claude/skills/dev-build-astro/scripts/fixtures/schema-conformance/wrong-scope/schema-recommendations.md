# Schema recommendations

National page emitting a local-scope business type under the plan's declared @id.

<!-- schema-plan:v1 -->
```json
{
  "plan_format": "schema-plan/v1",
  "scope": "national",
  "producer_revision": "fixture-wrong-scope@1",
  "tokens": ["site-url"],
  "templates": {
    "HOME": {
      "@type": ["Organization", "WebSite"],
      "ids": {"organization": "[site-url]#organization"},
      "required_entities": ["Organization"],
      "required_properties": {},
      "required_relationships": []
    }
  },
  "routes": {
    "/": {"template": "HOME", "tokens": {"site-url": "https://national.example/"}}
  }
}
```

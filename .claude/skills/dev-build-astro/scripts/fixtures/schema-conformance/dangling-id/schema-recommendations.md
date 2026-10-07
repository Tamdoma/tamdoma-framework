# Schema recommendations

Service page referencing an organization @id the page does not define.

<!-- schema-plan:v1 -->
```json
{
  "plan_format": "schema-plan/v1",
  "scope": "local",
  "producer_revision": "fixture-dangling-id@1",
  "tokens": ["site-url", "page-url"],
  "templates": {
    "SERVICE": {
      "@type": ["Service"],
      "ids": {"service": "[page-url]#service"},
      "required_entities": ["Service"],
      "required_properties": {},
      "required_relationships": [{"from": "service", "via": "provider", "to": "[site-url]#organization"}]
    }
  },
  "routes": {
    "/": {"template": "SERVICE", "tokens": {"site-url": "https://local.example/", "page-url": "https://local.example/"}}
  }
}
```

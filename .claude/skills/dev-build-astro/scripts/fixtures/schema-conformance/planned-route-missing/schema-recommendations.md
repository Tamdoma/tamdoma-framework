# Schema recommendations

Local scope: Austin Pipe Co.

<!-- schema-plan:v1 -->
```json
{
  "plan_format": "schema-plan/v1",
  "scope": "local",
  "producer_revision": "fixture-planned-route-missing@1",
  "tokens": ["site-url", "page-url", "location-slug"],
  "templates": {
    "HOME": {
      "@type": ["Plumber", "WebPage", "BreadcrumbList", "ListItem"],
      "ids": {
        "organization": "[site-url]#organization",
        "webpage": "[site-url]#webpage"
      },
      "required_entities": ["Plumber", "WebPage", "BreadcrumbList"],
      "required_properties": {"Plumber": ["name", "url"]},
      "required_relationships": [{"from": "webpage", "via": "mainEntity", "to": "organization"}]
    },
    "SERVICE": {
      "@type": ["Plumber", "Service"],
      "ids": {
        "organization": "[site-url]#organization",
        "service": "[page-url]#service"
      },
      "required_entities": ["Plumber", "Service"],
      "required_properties": {"Service": ["name"]},
      "required_relationships": [{"from": "service", "via": "provider", "to": "organization"}]
    },
    "LOCATION": {
      "@type": ["Plumber", "WebPage"],
      "ids": {
        "organization": "[site-url]#organization",
        "location": "[site-url]locations/[location-slug]/#location",
        "webpage": "[page-url]#webpage"
      },
      "required_entities": ["Plumber", "WebPage"],
      "required_properties": {"Plumber": ["name"]},
      "required_relationships": [
        {"from": "location", "via": "parentOrganization", "to": "organization"},
        {"from": "webpage", "via": "mainEntity", "to": "location"}
      ]
    }
  },
  "routes": {
    "/": {"template": "HOME", "tokens": {"site-url": "https://local.example/"}},
    "/services/": {"template": "SERVICE", "tokens": {"site-url": "https://local.example/", "page-url": "https://local.example/services/"}},
    "/locations/austin/": {"template": "LOCATION", "tokens": {"site-url": "https://local.example/", "page-url": "https://local.example/locations/austin/", "location-slug": "austin"}},
    "/contact/": {"template": "HOME", "tokens": {"site-url": "https://local.example/"}}
  }
}
```

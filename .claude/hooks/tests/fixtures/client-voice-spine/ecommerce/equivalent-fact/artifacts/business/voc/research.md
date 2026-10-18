---
scope:
  offer: "Camp kitchen gear sold direct online: pantry food packs, cooler totes and camp cooking kits."
  audience: "Car campers and overlanders who cook real meals at camp and buy gear online."
  market: online
  sources: [client reviews, client support email]
built: 2026-10-02
route: default
sources_tried:
  - { source: client reviews (store review page), url: "https://graniterunsupply.example/reviews/2026-09", result: found, reason: "Two reviews left on the store's own review page after delivery." }
  - { source: client support email, url: "https://graniterunsupply.example/support/2026-09-18", result: found, reason: "One pre-purchase question answered by the owner, kept verbatim." }
entries:
  - quote: "I got exactly what the page said, right down to the pouch count."
    source_url: "https://graniterunsupply.example/reviews/2026-09"
    context: "Review left by a customer after a four-day trip with the pantry pack."
    retrieved: 2026-10-02
    source_tag: client
    bucket: desired_outcomes
  - quote: "Nobody else tells you the bundle arrives in two boxes. That was the reason I bought."
    source_url: "https://graniterunsupply.example/reviews/2026-09"
    context: "Review left by a customer who had been surprised by a split shipment from another store."
    retrieved: 2026-10-02
    source_tag: client
    bucket: objections
  - quote: "Does the tote have to go straight in a fridge, or can it sit in the car overnight?"
    source_url: "https://graniterunsupply.example/support/2026-09-18"
    context: "Pre-purchase question from a customer about cooler tote storage before a weekend trip."
    retrieved: 2026-10-02
    source_tag: client
    bucket: pains
---

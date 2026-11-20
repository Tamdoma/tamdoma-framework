---
built: 2026-11-20
route: local
scope:
  places:
    - place: Summit
      location: summit
      source_path: locations/summit/geo-areas.md
      folder_text: "home of the clinic"
    - place: New Providence
      location: summit
      source_path: locations/summit/geo-areas.md
      folder_text: "many post-surgical patients from here"
    - place: Chatham
      location: summit
      source_path: locations/summit/geo-areas.md
      folder_text: "runners and youth athletes. FIXTURE owner claim: the borough of Chatham was incorporated in 1927."
    - place: Berkeley Heights
      location: summit
      source_path: locations/summit/geo-areas.md
      folder_text: "older adults, balance program"
    - place: Madison
      location: summit
      source_path: locations/summit/geo-areas.md
      folder_text: "pelvic floor referrals"
    - place: Quillmere Hollow
      location: summit
      source_path: locations/summit/geo-areas.md
      folder_text: "FIXTURE invented place"
sources_tried:
  - { place: Summit, source: Wikipedia, url: "https://en.wikipedia.org/wiki/Summit,_New_Jersey", result: found, reason: "article covers history, landmarks, parks and geography" }
  - { place: New Providence, source: Wikipedia, url: "https://en.wikipedia.org/wiki/New_Providence,_New_Jersey", result: found, reason: "article covers history, Murray Hill and geography" }
  - { place: Chatham, source: Wikipedia (The Chathams overview), url: "https://en.wikipedia.org/wiki/Chatham,_New_Jersey", result: found, reason: "overview page for the borough and township; borough article used for entries" }
  - { place: Chatham, source: Wikipedia (Chatham Borough), url: "https://en.wikipedia.org/wiki/Chatham_Borough,_New_Jersey", result: found, reason: "states borough incorporation on March 1, 1897, which disagrees with the owner's 1927 claim; logged as a conflict" }
  - { place: Chatham, source: "Borough of Chatham code (eCode360), seal section", url: "https://www.ecode360.com/32782582", result: blocked, reason: "HTTP 403 to a plain HTTP client; web search snippet of this page quotes the seal as \"The Borough of Chatham, Incorporated 1897.\", agreeing with Wikipedia" }
  - { place: Berkeley Heights, source: Wikipedia, url: "https://en.wikipedia.org/wiki/Berkeley_Heights,_New_Jersey", result: found, reason: "article covers history, Watchung Reservation, downtown and economy" }
  - { place: Madison, source: Wikipedia, url: "https://en.wikipedia.org/wiki/Madison,_New_Jersey", result: found, reason: "article covers history, nickname, colleges and events" }
  - { place: Quillmere Hollow, source: "web search: \"Quillmere Hollow\" New Jersey", url: "none (search tool returns no result page URL)", result: none, reason: "16 results, none mention a place named Quillmere Hollow; only similar names such as Quail Hollow and Hollow Brook Preserve" }
  - { place: Quillmere Hollow, source: "web search: \"Quillmere Hollow\" Summit NJ Union County", url: "none (search tool returns no result page URL)", result: none, reason: "results cover Summit and Union County in general; none mention Quillmere Hollow" }
  - { place: Quillmere Hollow, source: Wikipedia, url: "https://en.wikipedia.org/wiki/Quillmere_Hollow,_New_Jersey", result: none, reason: "HTTP 404, no article" }
conflicts:
  - place: Chatham
    subject: borough incorporation year
    owner_value: "the borough of Chatham was incorporated in 1927"
    owner_source: locations/summit/geo-areas.md
    outside_value: "the village of Chatham reincorporated as a borough by an act of the New Jersey Legislature on March 1, 1897"
    outside_url: "https://en.wikipedia.org/wiki/Chatham_Borough,_New_Jersey"
    retrieved: 2026-11-20
entries:
  - id: summit-01
    place: Summit
    type: history
    statement: "Jonathan Crane Bonnell, a local saw-mill owner, gave land for free to the Morris and Essex Railroad in 1837."
    excerpt: "In 1837 Jonathan Crane Bonnell, a local saw-mill owner, donated some of his land for free to the Morris and Essex Railroad"
    context: "Wikipedia, Summit, New Jersey, History, 19th century section"
    url: "https://en.wikipedia.org/wiki/Summit,_New_Jersey"
    retrieved: 2026-11-20
    subject: Summit railroad origins
    qualifications: { place: "Summit, NJ", time: "1837" }
  - id: summit-02
    place: Summit
    type: landmark
    statement: "Overlook Medical Center opened in Summit in 1906."
    excerpt: "In 1906 the Overlook Medical Center opened in the city while in 1912 a YMCA opened."
    context: "Wikipedia, Summit, New Jersey, History, 20th century section"
    url: "https://en.wikipedia.org/wiki/Summit,_New_Jersey"
    retrieved: 2026-11-20
    subject: Overlook Medical Center
    qualifications: { place: "Summit, NJ", time: "1906 to current" }
  - id: summit-03
    place: Summit
    type: landmark
    statement: "Reeves-Reed Arboretum in Summit is a conservancy for environmental and horticultural education."
    excerpt: "Reeves-Reed Arboretum is a suburban conservancy dedicated to environmental and horticultural education for children and adults"
    context: "Wikipedia, Summit, New Jersey, Parks and recreation, Local parks and reserves section"
    url: "https://en.wikipedia.org/wiki/Summit,_New_Jersey"
    retrieved: 2026-11-20
    subject: Reeves-Reed Arboretum
    qualifications: { place: "Summit, NJ", time: "current" }
  - id: summit-04
    place: Summit
    type: geography
    statement: "Summit sits on a ridge in north-central New Jersey."
    excerpt: "Situated on a ridge in northern–central New Jersey, the city is located within the Raritan Valley and Rahway Valley regions"
    context: "Wikipedia, Summit, New Jersey, lead section"
    url: "https://en.wikipedia.org/wiki/Summit,_New_Jersey"
    retrieved: 2026-11-20
    subject: Summit terrain
    qualifications: { place: "Summit, NJ", time: "current" }
  - id: new-providence-01
    place: New Providence
    type: neighbourhood
    statement: "Most of the Murray Hill neighborhood lies in New Providence, the rest in Berkeley Heights."
    excerpt: "The borough is home to much of the Murray Hill neighborhood with the remainder lying in neighboring Berkeley Heights."
    context: "Wikipedia, New Providence, New Jersey, lead section"
    url: "https://en.wikipedia.org/wiki/New_Providence,_New_Jersey"
    retrieved: 2026-11-20
    subject: Murray Hill
    qualifications: { place: "New Providence, NJ", time: "current" }
  - id: new-providence-02
    place: New Providence
    type: landmark
    statement: "Nokia Bell Labs is in the Murray Hill neighborhood of New Providence."
    excerpt: "Nokia Bell Labs, formerly known as Bell Telephone Laboratories, is located in the New Providence neighborhood of Murray Hill."
    context: "Wikipedia, New Providence, New Jersey, Landmarks section"
    url: "https://en.wikipedia.org/wiki/New_Providence,_New_Jersey"
    retrieved: 2026-11-20
    subject: Bell Labs
    qualifications: { place: "Murray Hill, New Providence, NJ", time: "current" }
  - id: new-providence-03
    place: New Providence
    type: history
    statement: "The settlement that became New Providence was first called Turkey or Turkey Town."
    excerpt: "The settlement was originally called \"Turkey\" or \"Turkey Town\", due to the presence of wild turkeys in the area."
    context: "Wikipedia, New Providence, New Jersey, History section"
    url: "https://en.wikipedia.org/wiki/New_Providence,_New_Jersey"
    retrieved: 2026-11-20
    subject: original name
    qualifications: { place: "New Providence, NJ", time: "colonial era" }
  - id: new-providence-04
    place: New Providence
    type: geography
    statement: "Salt Brook runs through New Providence."
    excerpt: "Salt Brook winds through town, starting near the eponymous Salt Brook Elementary School."
    context: "Wikipedia, New Providence, New Jersey, History section"
    url: "https://en.wikipedia.org/wiki/New_Providence,_New_Jersey"
    retrieved: 2026-11-20
    subject: Salt Brook
    qualifications: { place: "New Providence, NJ", time: "current" }
  - id: chatham-01
    place: Chatham
    type: history
    statement: "The community took the name Chatham in 1773, replacing John Day's Bridge."
    excerpt: "The residents of the English community changed its name from John Day's Bridge to Chatham, New Jersey in 1773."
    context: "Wikipedia, Chatham Borough, New Jersey, lead section"
    url: "https://en.wikipedia.org/wiki/Chatham_Borough,_New_Jersey"
    retrieved: 2026-11-20
    subject: town name
    qualifications: { place: "Chatham Borough, NJ", time: "1773" }
  - id: chatham-02
    place: Chatham
    type: community
    statement: "Chatham holds the Fishawack Festival at the start of summer, first held in 1971."
    excerpt: "First celebrated in 1971, the Fishawack Festival is held in the beginning of summer, on South Passaic Avenue and Fire House Plaza"
    context: "Wikipedia, Chatham Borough, New Jersey, Fishawack Festival section"
    url: "https://en.wikipedia.org/wiki/Chatham_Borough,_New_Jersey"
    retrieved: 2026-11-20
    subject: Fishawack Festival
    qualifications: { place: "Chatham Borough, NJ", time: "1971 to current" }
  - id: chatham-03
    place: Chatham
    type: geography
    statement: "The Passaic River runs along Chatham's eastern boundary."
    excerpt: "The Passaic River, which rises at Millington Gorge in Long Hill Township and defines the Great Swamp, flows north along the eastern boundary of Chatham."
    context: "Wikipedia, Chatham Borough, New Jersey, Geography section"
    url: "https://en.wikipedia.org/wiki/Chatham_Borough,_New_Jersey"
    retrieved: 2026-11-20
    subject: Passaic River
    qualifications: { place: "Chatham Borough, NJ", time: "current" }
  - id: berkeley-heights-01
    place: Berkeley Heights
    type: history
    statement: "The township took the name Berkeley Heights by referendum on November 6, 1951."
    excerpt: "On November 6, 1951, the name of the township was changed to Berkeley Heights, based on the results of a referendum held that day."
    context: "Wikipedia, Berkeley Heights, New Jersey, lead section"
    url: "https://en.wikipedia.org/wiki/Berkeley_Heights,_New_Jersey"
    retrieved: 2026-11-20
    subject: township name
    qualifications: { place: "Berkeley Heights, NJ", time: "1951" }
  - id: berkeley-heights-02
    place: Berkeley Heights
    type: landmark
    statement: "Deserted Village in Berkeley Heights is on the National Register of Historic Places and is being restored by Union County Parks."
    excerpt: "Deserted Village is listed on the National Register of Historic Places and is undergoing restoration by the Union County Parks Department."
    context: "Wikipedia, Berkeley Heights, New Jersey, History section"
    url: "https://en.wikipedia.org/wiki/Berkeley_Heights,_New_Jersey"
    retrieved: 2026-11-20
    subject: Deserted Village
    qualifications: { place: "Watchung Reservation, Berkeley Heights, NJ", time: "current" }
  - id: berkeley-heights-03
    place: Berkeley Heights
    type: community
    statement: "Downtown Berkeley Heights restaurants hold a Restaurant Week each September."
    excerpt: "Downtown is home to more than 20 restaurants which join with the Downtown Beautification Committee to hold an annual Restaurant Week each September."
    context: "Wikipedia, Berkeley Heights, New Jersey, Downtown section"
    url: "https://en.wikipedia.org/wiki/Berkeley_Heights,_New_Jersey"
    retrieved: 2026-11-20
    subject: Restaurant Week
    qualifications: { place: "downtown Berkeley Heights, NJ", time: "current" }
  - id: berkeley-heights-04
    place: Berkeley Heights
    type: market
    statement: "Summit Medical Group built its main campus on Diamond Hill Road in Berkeley Heights."
    excerpt: "In 2003, Summit Medical Group signed a lease to build its main campus on the site of the former D&B Corporation headquarters located on Diamond Hill Road."
    context: "Wikipedia, Berkeley Heights, New Jersey, Economy section"
    url: "https://en.wikipedia.org/wiki/Berkeley_Heights,_New_Jersey"
    retrieved: 2026-11-20
    subject: Summit Medical Group campus
    qualifications: { place: "Diamond Hill Road, Berkeley Heights, NJ", time: "2003" }
  - id: madison-01
    place: Madison
    type: history
    statement: "Madison is known as the Rose City and is named for President James Madison."
    excerpt: "Madison is known as \"the Rose City\" and was named in honor of President James Madison."
    context: "Wikipedia, Madison, New Jersey, lead section"
    url: "https://en.wikipedia.org/wiki/Madison,_New_Jersey"
    retrieved: 2026-11-20
    subject: nickname and name
    qualifications: { place: "Madison, NJ", time: "current" }
  - id: madison-02
    place: Madison
    type: community
    statement: "Madison is home to Drew University and Fairleigh Dickinson University."
    excerpt: "Madison is a college town, the home of both Drew University and Fairleigh Dickinson University"
    context: "Wikipedia, Madison, New Jersey, lead section"
    url: "https://en.wikipedia.org/wiki/Madison,_New_Jersey"
    retrieved: 2026-11-20
    subject: colleges
    qualifications: { place: "Madison, NJ", time: "current" }
  - id: madison-03
    place: Madison
    type: community
    statement: "Madison holds Bottle Hill Day each year, with up to 20,000 participants."
    excerpt: "Madison holds an annual event, Bottle Hill Day, during which the community is able to celebrate with games, food, music, and a variety of activities for as many as 20,000 participants."
    context: "Wikipedia, Madison, New Jersey, Arts and culture section"
    url: "https://en.wikipedia.org/wiki/Madison,_New_Jersey"
    retrieved: 2026-11-20
    subject: Bottle Hill Day
    qualifications: { place: "Madison, NJ", time: "current" }
  - id: madison-04
    place: Madison
    type: landmark
    statement: "The Shakespeare Theatre of New Jersey is based in Madison."
    excerpt: "Madison is also home to the Shakespeare Theatre of New Jersey, one of the largest professional Shakespeare companies in North America."
    context: "Wikipedia, Madison, New Jersey, lead section"
    url: "https://en.wikipedia.org/wiki/Madison,_New_Jersey"
    retrieved: 2026-11-20
    subject: Shakespeare Theatre of New Jersey
    qualifications: { place: "Madison, NJ", time: "current" }
---

# Local facts: Hollow Brook Physical Therapy service area

## Summit
- Jonathan Crane Bonnell, a local saw-mill owner, gave land for free to the Morris and Essex Railroad in 1837.
- Overlook Medical Center opened in Summit in 1906.
- Reeves-Reed Arboretum in Summit is a conservancy for environmental and horticultural education.
- Summit sits on a ridge in north-central New Jersey.

## New Providence
- Most of the Murray Hill neighborhood lies in New Providence, the rest in Berkeley Heights.
- Nokia Bell Labs is in the Murray Hill neighborhood of New Providence.
- The settlement that became New Providence was first called Turkey or Turkey Town.
- Salt Brook runs through New Providence.

## Chatham
- The community took the name Chatham in 1773, replacing John Day's Bridge.
- Chatham holds the Fishawack Festival at the start of summer, first held in 1971.
- The Passaic River runs along Chatham's eastern boundary.
- Conflict: the owner's folder says the borough was incorporated in 1927. Wikipedia says it became a borough on March 1, 1897. The folder is unchanged.

## Berkeley Heights
- The township took the name Berkeley Heights by referendum on November 6, 1951.
- Deserted Village in Berkeley Heights is on the National Register of Historic Places and is being restored by Union County Parks.
- Downtown Berkeley Heights restaurants hold a Restaurant Week each September.
- Summit Medical Group built its main campus on Diamond Hill Road in Berkeley Heights.

## Madison
- Madison is known as the Rose City and is named for President James Madison.
- Madison is home to Drew University and Fairleigh Dickinson University.
- Madison holds Bottle Hill Day each year, with up to 20,000 participants.
- The Shakespeare Theatre of New Jersey is based in Madison.

## Quillmere Hollow
- No outside facts found. The owner's folder marks it as an invented place, and no public source names it.

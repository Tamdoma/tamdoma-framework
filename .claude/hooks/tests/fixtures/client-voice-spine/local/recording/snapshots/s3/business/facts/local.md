---
built: "2026-10-09"
route: local
scope:
  places:
    - place: "Summit"
      location: summit
      source_path: "/.spec/shared/business/locations/summit/geo-areas.md"
      folder_text: "home of the clinic"
    - place: "New Providence"
      location: summit
      source_path: "/.spec/shared/business/locations/summit/geo-areas.md"
      folder_text: "many post-surgical patients from here"
    - place: "Chatham"
      location: summit
      source_path: "/.spec/shared/business/locations/summit/geo-areas.md"
      folder_text: "runners and youth athletes. FIXTURE owner claim: the borough of Chatham was incorporated in 1927."
    - place: "Berkeley Heights"
      location: summit
      source_path: "/.spec/shared/business/locations/summit/geo-areas.md"
      folder_text: "older adults, balance program"
    - place: "Madison"
      location: summit
      source_path: "/.spec/shared/business/locations/summit/geo-areas.md"
      folder_text: "pelvic floor referrals"
    - place: "Quillmere Hollow"
      location: summit
      source_path: "/.spec/shared/business/locations/summit/geo-areas.md"
      folder_text: "FIXTURE invented place"
sources_tried:
  - { place: "Summit", source: "Wikipedia article (MediaWiki API plain text)", url: "https://en.wikipedia.org/wiki/Summit,_New_Jersey", result: found, reason: "Plain HTTP read of the full article text; entries copied from it." }
  - { place: "New Providence", source: "Wikipedia article (MediaWiki API plain text)", url: "https://en.wikipedia.org/wiki/New_Providence,_New_Jersey", result: found, reason: "Plain HTTP read of the full article text; entries copied from it." }
  - { place: "Chatham", source: "Wikipedia article (MediaWiki API plain text)", url: "https://en.wikipedia.org/wiki/Chatham_Borough,_New_Jersey", result: found, reason: "Plain HTTP read of the full article text; entries copied from it." }
  - { place: "Berkeley Heights", source: "Wikipedia article (MediaWiki API plain text)", url: "https://en.wikipedia.org/wiki/Berkeley_Heights,_New_Jersey", result: found, reason: "Plain HTTP read of the full article text; entries copied from it." }
  - { place: "Madison", source: "Wikipedia article (MediaWiki API plain text)", url: "https://en.wikipedia.org/wiki/Madison,_New_Jersey", result: found, reason: "Plain HTTP read of the full article text; entries copied from it." }
  - { place: "Chatham", source: "Congressional Record E814, June 2, 2015", url: "https://www.govinfo.gov/content/pkg/CREC-2015-06-02/pdf/CREC-2015-06-02-pt1-PgE814-4.pdf", result: found, reason: "Primary dated public record; states the borough incorporation date and the 1837 railroad arrival." }
  - { place: "Chatham", source: "Borough of Chatham official site", url: "https://www.chathamborough.org/", result: none, reason: "Home page read; no history page found, only a historic preservation board link." }
  - { place: "Chatham", source: "Chatham Township official history page", url: "https://www.chathamtownship-nj.gov/government/history", result: blocked, reason: "Server returned HTTP 526." }
  - { place: "Quillmere Hollow", source: "Wikipedia search (MediaWiki API)", url: "https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=%22Quillmere%22", result: none, reason: "Full-text search for Quillmere returned 0 hits; no article \"Quillmere Hollow, New Jersey\" exists." }
  - { place: "Quillmere Hollow", source: "Web search (WebSearch tool, no single page URL)", url: "query: \"Quillmere Hollow\" New Jersey", result: none, reason: "Exact-name search returned no page that mentions Quillmere Hollow; only other hollows (Moggy, Jockey, Sleepy Hollow)." }
  - { place: "Quillmere Hollow", source: "US Census Bureau geocoder", url: "https://geocoding.geo.census.gov/geocoder/locations/onelineaddress?address=Quillmere+Hollow%2C+NJ&benchmark=Public_AR_Current&format=json", result: none, reason: "No address match." }
  - { place: "Quillmere Hollow", source: "OpenStreetMap Nominatim", url: "https://nominatim.openstreetmap.org/search?q=Quillmere+Hollow&countrycodes=us&format=json", result: none, reason: "Empty result; no mapped US place by this name. The owner folder marks it as an invented fixture place." }
conflicts:
  - place: "Chatham"
    subject: "incorporation date of the borough"
    owner_value: "the borough of Chatham was incorporated in 1927"
    owner_source: "/.spec/shared/business/locations/summit/geo-areas.md"
    outside_value: "Chatham was incorporated as a borough on March 1, 1897 (Congressional Record: \"On March 1, 1897, Chatham became the first New Jersey village to become incorporated as a borough.\"; Wikipedia agrees)"
    outside_url: "https://www.govinfo.gov/content/pkg/CREC-2015-06-02/pdf/CREC-2015-06-02-pt1-PgE814-4.pdf"
    retrieved: "2026-10-09"
entries:
  - id: summit-01
    place: "Summit"
    type: history
    statement: "Summit was first incorporated as Summit Township on March 23, 1869, from parts of New Providence Township and Springfield Township."
    excerpt: "Originally incorporated as Summit Township by an act of the New Jersey Legislature on March 23, 1869, from portions of New Providence Township (now Berkeley Heights) and Springfield Township"
    context: "Wikipedia, \"Summit, New Jersey\", section: lead section"
    url: "https://en.wikipedia.org/wiki/Summit,_New_Jersey"
    retrieved: "2026-10-09"
    subject: "incorporation as a township"
    qualifications:
      place: "City of Summit"
      time: "1869"
  - id: summit-02
    place: "Summit"
    type: history
    statement: "During the Revolutionary War Summit was called \"Beacon Hill\" because a warning beacon was lit on one of its ridges."
    excerpt: "During the American Revolutionary War, Summit was known as \"Beacon Hill\", because \"Beacon #10\" was lit on an eastern ridge in Summit as part of a network to warn the New Jersey militiamen of approaching British troops."
    context: "Wikipedia, \"Summit, New Jersey\", section: History, 18th century"
    url: "https://en.wikipedia.org/wiki/Summit,_New_Jersey"
    retrieved: "2026-10-09"
    subject: "Beacon Hill name"
    qualifications:
      place: "eastern ridge of Summit"
      time: "American Revolutionary War"
  - id: summit-03
    place: "Summit"
    type: history
    statement: "Jonathan Crane Bonnell is remembered as \"the father of Summit\" because of the railroad that spurred the town's growth."
    excerpt: "For this Bonnell is remembered as \"the father of Summit\" as the new railroad spurred growth."
    context: "Wikipedia, \"Summit, New Jersey\", section: History, 19th century"
    url: "https://en.wikipedia.org/wiki/Summit,_New_Jersey"
    retrieved: "2026-10-09"
    subject: "Jonathan Crane Bonnell and the railroad"
    qualifications:
      place: "Summit"
      time: "1837 onward"
  - id: summit-04
    place: "Summit"
    type: landmark
    statement: "The Reeves-Reed Arboretum began as a house the Wisner family built at 165 Hobart Avenue in 1889."
    excerpt: "In 1889 the Wisner family built a house at 165 Hobart Avenue which later became the Reeves-Reed Arboretum."
    context: "Wikipedia, \"Summit, New Jersey\", section: History, 19th century"
    url: "https://en.wikipedia.org/wiki/Summit,_New_Jersey"
    retrieved: "2026-10-09"
    subject: "Reeves-Reed Arboretum"
    qualifications:
      place: "165 Hobart Avenue, Summit"
      time: "built 1889, current arboretum"
  - id: summit-05
    place: "Summit"
    type: landmark
    statement: "The Summit Park Line is a 1.2-mile walking park planned from Morris Avenue by Overlook Medical Center to Briant Park, mostly on the old Rahway Valley Railroad line."
    excerpt: "As of 2022, construction was underway on the Summit Park Line, a 1.2-mile (1.9 km) pedestrian linear park that will run from Morris Avenue by the Overlook Medical Center to Briant Park, mostly along a segment of the abandoned Rahway Valley Railroad (RVRR)."
    context: "Wikipedia, \"Summit, New Jersey\", section: Parks and recreation, Planned rail trail"
    url: "https://en.wikipedia.org/wiki/Summit,_New_Jersey"
    retrieved: "2026-10-09"
    subject: "Summit Park Line"
    qualifications:
      place: "Morris Avenue to Briant Park, Summit"
      time: "as of 2022"
  - id: new-providence-01
    place: "New Providence"
    type: history
    statement: "The New Providence settlement was first called \"Turkey\" or \"Turkey Town\" because of the wild turkeys in the area."
    excerpt: "The settlement was originally called \"Turkey\" or \"Turkey Town\", due to the presence of wild turkeys in the area."
    context: "Wikipedia, \"New Providence, New Jersey\", section: History"
    url: "https://en.wikipedia.org/wiki/New_Providence,_New_Jersey"
    retrieved: "2026-10-09"
    subject: "original name"
    qualifications:
      place: "New Providence"
      time: "18th century"
  - id: new-providence-02
    place: "New Providence"
    type: history
    statement: "The town took the name New Providence after the Presbyterian Church balcony collapsed in 1759 without serious injuries."
    excerpt: "The Presbyterian Church established in 1737 was a focal point for the community, and the lack of serious injuries when the church's balcony collapsed in 1759 was deemed to be an example of divine intervention, leading residents to change the area's name to New Providence."
    context: "Wikipedia, \"New Providence, New Jersey\", section: History"
    url: "https://en.wikipedia.org/wiki/New_Providence,_New_Jersey"
    retrieved: "2026-10-09"
    subject: "origin of the name New Providence"
    qualifications:
      place: "New Providence"
      time: "1759"
  - id: new-providence-03
    place: "New Providence"
    type: neighbourhood
    statement: "Most of the Murray Hill neighborhood is in New Providence, with the rest in Berkeley Heights."
    excerpt: "The borough is home to much of the Murray Hill neighborhood with the remainder lying in neighboring Berkeley Heights."
    context: "Wikipedia, \"New Providence, New Jersey\", section: lead section"
    url: "https://en.wikipedia.org/wiki/New_Providence,_New_Jersey"
    retrieved: "2026-10-09"
    subject: "Murray Hill neighborhood"
    qualifications:
      place: "New Providence and Berkeley Heights"
      time: "current"
  - id: new-providence-04
    place: "New Providence"
    type: landmark
    statement: "Nokia Bell Labs, formerly Bell Telephone Laboratories, is in the Murray Hill section of New Providence."
    excerpt: "Nokia Bell Labs, formerly known as Bell Telephone Laboratories, is located in the New Providence neighborhood of Murray Hill."
    context: "Wikipedia, \"New Providence, New Jersey\", section: History, Landmarks"
    url: "https://en.wikipedia.org/wiki/New_Providence,_New_Jersey"
    retrieved: "2026-10-09"
    subject: "Nokia Bell Labs"
    qualifications:
      place: "Murray Hill, New Providence"
      time: "current"
  - id: new-providence-05
    place: "New Providence"
    type: geography
    statement: "Salt Brook runs through New Providence, starting near Salt Brook Elementary School."
    excerpt: "Salt Brook winds through town, starting near the eponymous Salt Brook Elementary School."
    context: "Wikipedia, \"New Providence, New Jersey\", section: History"
    url: "https://en.wikipedia.org/wiki/New_Providence,_New_Jersey"
    retrieved: "2026-10-09"
    subject: "Salt Brook"
    qualifications:
      place: "New Providence"
      time: "current"
  - id: chatham-01
    place: "Chatham"
    type: history
    statement: "Residents changed the community's name from John Day's Bridge to Chatham in 1773."
    excerpt: "The residents of the English community changed its name from John Day's Bridge to Chatham, New Jersey in 1773."
    context: "Wikipedia, \"Chatham Borough, New Jersey\", section: lead section"
    url: "https://en.wikipedia.org/wiki/Chatham_Borough,_New_Jersey"
    retrieved: "2026-10-09"
    subject: "name change to Chatham"
    qualifications:
      place: "Chatham"
      time: "1773"
  - id: chatham-02
    place: "Chatham"
    type: history
    statement: "The first steam train of the Morris & Essex Railroad Company arrived in Chatham on September 14, 1837."
    excerpt: "What is seen as the most important event in Chatham’s history occurred on September 14, 1837. This is when the first steam train of the Morris & Essex Railroad Company arrived in the Borough."
    context: "Congressional Record E814, June 2, 2015, \"Celebrating the 300th Anniversary of the Borough of Chatham\""
    url: "https://www.govinfo.gov/content/pkg/CREC-2015-06-02/pdf/CREC-2015-06-02-pt1-PgE814-4.pdf"
    retrieved: "2026-10-09"
    subject: "arrival of the railroad"
    qualifications:
      place: "Borough of Chatham"
      time: "September 14, 1837"
  - id: chatham-03
    place: "Chatham"
    type: geography
    statement: "The Passaic River flows north along the eastern boundary of Chatham."
    excerpt: "The Passaic River, which rises at Millington Gorge in Long Hill Township and defines the Great Swamp, flows north along the eastern boundary of Chatham."
    context: "Wikipedia, \"Chatham Borough, New Jersey\", section: Geography"
    url: "https://en.wikipedia.org/wiki/Chatham_Borough,_New_Jersey"
    retrieved: "2026-10-09"
    subject: "Passaic River"
    qualifications:
      place: "eastern boundary of Chatham Borough"
      time: "current"
  - id: chatham-04
    place: "Chatham"
    type: community
    statement: "Fishawack, a town-wide festival in Chatham, grew out of a 1971 Chamber of Commerce sidewalk sale day and is held every two years."
    excerpt: "In 1971, a Chamber of Commerce sidewalk sale day, called Fishawack Day, was held. Thus began an event, which in time was adopted by Fishawack Inc., the governing body of volunteers who turned it into a big biennial town-wide Festival."
    context: "Wikipedia, \"Chatham Borough, New Jersey\", section: Fishawack Festival (quoting John T. Cunningham)"
    url: "https://en.wikipedia.org/wiki/Chatham_Borough,_New_Jersey"
    retrieved: "2026-10-09"
    subject: "Fishawack festival"
    qualifications:
      place: "Chatham"
      time: "since 1971"
  - id: berkeley-heights-01
    place: "Berkeley Heights"
    type: history
    statement: "Berkeley Heights is named for John Berkeley, 1st Baron Berkeley of Stratton, one of the founders of the Province of New Jersey."
    excerpt: "The township was named for John Berkeley, 1st Baron Berkeley of Stratton, one of the founders of the Province of New Jersey."
    context: "Wikipedia, \"Berkeley Heights, New Jersey\", section: lead section"
    url: "https://en.wikipedia.org/wiki/Berkeley_Heights,_New_Jersey"
    retrieved: "2026-10-09"
    subject: "origin of the name"
    qualifications:
      place: "Berkeley Heights"
      time: "current"
  - id: berkeley-heights-02
    place: "Berkeley Heights"
    type: landmark
    statement: "Deserted Village in Berkeley Heights is on the National Register of Historic Places and is being restored by the Union County Parks Department."
    excerpt: "Deserted Village is listed on the National Register of Historic Places and is undergoing restoration by the Union County Parks Department."
    context: "Wikipedia, \"Berkeley Heights, New Jersey\", section: History"
    url: "https://en.wikipedia.org/wiki/Berkeley_Heights,_New_Jersey"
    retrieved: "2026-10-09"
    subject: "Deserted Village (Feltville)"
    qualifications:
      place: "Watchung Reservation, Berkeley Heights"
      time: "current"
  - id: berkeley-heights-03
    place: "Berkeley Heights"
    type: landmark
    statement: "The Littell-Lord Farmhouse Museum & Farmstead at 31 Horseshoe Road is an 18-acre museum around two old houses, one built about 1760."
    excerpt: "Early life in Berkeley Heights is documented in the Littell-Lord Farmhouse Museum & Farmstead (31 Horseshoe Road in Berkeley Heights), an 18-acre (73,000 m2) museum surrounding two houses, one of which was built c. 1760 and the other near the start of the 19th century."
    context: "Wikipedia, \"Berkeley Heights, New Jersey\", section: History"
    url: "https://en.wikipedia.org/wiki/Berkeley_Heights,_New_Jersey"
    retrieved: "2026-10-09"
    subject: "Littell-Lord Farmhouse Museum & Farmstead"
    qualifications:
      place: "31 Horseshoe Road, Berkeley Heights"
      time: "current"
  - id: berkeley-heights-04
    place: "Berkeley Heights"
    type: community
    statement: "Downtown Berkeley Heights has more than 20 restaurants that hold a Restaurant Week each September."
    excerpt: "Downtown is home to more than 20 restaurants which join with the Downtown Beautification Committee to hold an annual Restaurant Week each September."
    context: "Wikipedia, \"Berkeley Heights, New Jersey\", section: Geography, Downtown"
    url: "https://en.wikipedia.org/wiki/Berkeley_Heights,_New_Jersey"
    retrieved: "2026-10-09"
    subject: "Restaurant Week"
    qualifications:
      place: "Downtown Berkeley Heights, Springfield Avenue"
      time: "current"
  - id: berkeley-heights-05
    place: "Berkeley Heights"
    type: geography
    statement: "The Passaic River forms the northern border of Berkeley Heights."
    excerpt: "The township is located partially on the crest of the Second Watchung Mountain and in the Passaic River Valley, aptly named as the Passaic River forms the township's northern border."
    context: "Wikipedia, \"Berkeley Heights, New Jersey\", section: Geography"
    url: "https://en.wikipedia.org/wiki/Berkeley_Heights,_New_Jersey"
    retrieved: "2026-10-09"
    subject: "Passaic River border"
    qualifications:
      place: "Berkeley Heights"
      time: "current"
  - id: madison-01
    place: "Madison"
    type: history
    statement: "Madison is known as \"the Rose City\" and is named for President James Madison."
    excerpt: "Madison is known as \"the Rose City\" and was named in honor of President James Madison."
    context: "Wikipedia, \"Madison, New Jersey\", section: lead section"
    url: "https://en.wikipedia.org/wiki/Madison,_New_Jersey"
    retrieved: "2026-10-09"
    subject: "Rose City nickname"
    qualifications:
      place: "Madison"
      time: "current"
  - id: madison-02
    place: "Madison"
    type: history
    statement: "Bottle Hill, the village that became Madison, was set up around 1715 where Ridgedale Avenue meets Kings Road."
    excerpt: "In or around 1715, Bottle Hill, a village, was established at the crossing of Ridgedale Avenue and Kings Road."
    context: "Wikipedia, \"Madison, New Jersey\", section: History, 18th century"
    url: "https://en.wikipedia.org/wiki/Madison,_New_Jersey"
    retrieved: "2026-10-09"
    subject: "Bottle Hill"
    qualifications:
      place: "Ridgedale Avenue and Kings Road, Madison"
      time: "around 1715"
  - id: madison-03
    place: "Madison"
    type: community
    statement: "Madison is a college town with Drew University and Fairleigh Dickinson University."
    excerpt: "Madison is a college town, the home of both Drew University and Fairleigh Dickinson University; Saint Elizabeth University is located in neighboring Convent Station, New Jersey."
    context: "Wikipedia, \"Madison, New Jersey\", section: lead section"
    url: "https://en.wikipedia.org/wiki/Madison,_New_Jersey"
    retrieved: "2026-10-09"
    subject: "universities"
    qualifications:
      place: "Madison"
      time: "current"
  - id: madison-04
    place: "Madison"
    type: landmark
    statement: "The Shakespeare Theatre of New Jersey is in Madison."
    excerpt: "Madison is also home to the Shakespeare Theatre of New Jersey, one of the largest professional Shakespeare companies in North America."
    context: "Wikipedia, \"Madison, New Jersey\", section: lead section"
    url: "https://en.wikipedia.org/wiki/Madison,_New_Jersey"
    retrieved: "2026-10-09"
    subject: "Shakespeare Theatre of New Jersey"
    qualifications:
      place: "Madison"
      time: "current"
---

# Local facts: places served from the Summit clinic

## Summit
- Summit was first incorporated as Summit Township on March 23, 1869, from parts of New Providence Township and Springfield Township.
- During the Revolutionary War Summit was called "Beacon Hill" because a warning beacon was lit on one of its ridges.
- Jonathan Crane Bonnell is remembered as "the father of Summit" because of the railroad that spurred the town's growth.
- The Reeves-Reed Arboretum began as a house the Wisner family built at 165 Hobart Avenue in 1889.
- The Summit Park Line is a 1.2-mile walking park planned from Morris Avenue by Overlook Medical Center to Briant Park, mostly on the old Rahway Valley Railroad line.

## New Providence
- The New Providence settlement was first called "Turkey" or "Turkey Town" because of the wild turkeys in the area.
- The town took the name New Providence after the Presbyterian Church balcony collapsed in 1759 without serious injuries.
- Most of the Murray Hill neighborhood is in New Providence, with the rest in Berkeley Heights.
- Nokia Bell Labs, formerly Bell Telephone Laboratories, is in the Murray Hill section of New Providence.
- Salt Brook runs through New Providence, starting near Salt Brook Elementary School.

## Chatham
- Residents changed the community's name from John Day's Bridge to Chatham in 1773.
- The first steam train of the Morris & Essex Railroad Company arrived in Chatham on September 14, 1837.
- The Passaic River flows north along the eastern boundary of Chatham.
- Fishawack, a town-wide festival in Chatham, grew out of a 1971 Chamber of Commerce sidewalk sale day and is held every two years.
- Owner conflict: incorporation date of the borough. The folder says 1927; the Congressional Record says March 1, 1897.

## Berkeley Heights
- Berkeley Heights is named for John Berkeley, 1st Baron Berkeley of Stratton, one of the founders of the Province of New Jersey.
- Deserted Village in Berkeley Heights is on the National Register of Historic Places and is being restored by the Union County Parks Department.
- The Littell-Lord Farmhouse Museum & Farmstead at 31 Horseshoe Road is an 18-acre museum around two old houses, one built about 1760.
- Downtown Berkeley Heights has more than 20 restaurants that hold a Restaurant Week each September.
- The Passaic River forms the northern border of Berkeley Heights.

## Madison
- Madison is known as "the Rose City" and is named for President James Madison.
- Bottle Hill, the village that became Madison, was set up around 1715 where Ridgedale Avenue meets Kings Road.
- Madison is a college town with Drew University and Fairleigh Dickinson University.
- The Shakespeare Theatre of New Jersey is in Madison.

## Quillmere Hollow
- None found. No outside source names this place.

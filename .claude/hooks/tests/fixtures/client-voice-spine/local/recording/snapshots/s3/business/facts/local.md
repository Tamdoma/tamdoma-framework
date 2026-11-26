---
built: "2026-11-26"
route: local
scope:
  places:
    - place: Summit
      location: summit
      source_path: /.spec/shared/business/locations/summit/geo-areas.md
      folder_text: "home of the clinic"
    - place: New Providence
      location: summit
      source_path: /.spec/shared/business/locations/summit/geo-areas.md
      folder_text: "many post-surgical patients from here"
    - place: Chatham
      location: summit
      source_path: /.spec/shared/business/locations/summit/geo-areas.md
      folder_text: "runners and youth athletes. FIXTURE owner claim: the borough of Chatham was incorporated in 1927."
    - place: Berkeley Heights
      location: summit
      source_path: /.spec/shared/business/locations/summit/geo-areas.md
      folder_text: "older adults, balance program"
    - place: Madison
      location: summit
      source_path: /.spec/shared/business/locations/summit/geo-areas.md
      folder_text: "pelvic floor referrals"
    - place: Quillmere Hollow
      location: summit
      source_path: /.spec/shared/business/locations/summit/geo-areas.md
      folder_text: "FIXTURE invented place"
sources_tried:
  - { place: Summit, source: "Wikipedia: Summit, New Jersey", url: "https://en.wikipedia.org/wiki/Summit,_New_Jersey", result: found, reason: "Dated, cited encyclopedia article covering history, geography, landmarks and transit." }
  - { place: New Providence, source: "Wikipedia: New Providence, New Jersey", url: "https://en.wikipedia.org/wiki/New_Providence,_New_Jersey", result: found, reason: "Dated, cited encyclopedia article covering history, neighborhoods and landmarks." }
  - { place: Chatham, source: "Wikipedia: Chatham Borough, New Jersey", url: "https://en.wikipedia.org/wiki/Chatham_Borough,_New_Jersey", result: found, reason: "Dated, cited encyclopedia article. Its borough incorporation date (March 1, 1897, by act of the New Jersey Legislature) disagrees with the owner's 1927 claim, so it is logged as a conflict." }
  - { place: Chatham, source: "Borough of Chatham code (eCode360), borough seal section", url: "https://www.ecode360.com/32782582", result: blocked, reason: "HTTP 403 Forbidden to WebFetch, and the plain HTTP client got a page without the code text. A web search snippet says the seal reads Incorporated 1897, but the page itself could not be read." }
  - { place: Berkeley Heights, source: "Wikipedia: Berkeley Heights, New Jersey", url: "https://en.wikipedia.org/wiki/Berkeley_Heights,_New_Jersey", result: found, reason: "Dated, cited encyclopedia article covering history, geography, landmarks and economy." }
  - { place: Madison, source: "Wikipedia: Madison, New Jersey", url: "https://en.wikipedia.org/wiki/Madison,_New_Jersey", result: found, reason: "Dated, cited encyclopedia article covering history, nickname and institutions." }
  - { place: Quillmere Hollow, source: "web search: \"Quillmere Hollow\" New Jersey", url: "https://www.google.com/search?q=%22Quillmere+Hollow%22+New+Jersey", result: none, reason: "The URL shows the query only and was not opened. The search ran through the web search tool, which returned 16 results, none naming Quillmere Hollow. Only similarly named places (Quail Hollow, Hollow Brook Preserve, Moggy Hollow). The owner's folder marks the place as invented." }
  - { place: Quillmere Hollow, source: "web search: \"Quillmere Hollow\"", url: "https://www.google.com/search?q=%22Quillmere+Hollow%22", result: none, reason: "The URL shows the query only and was not opened. The search ran through the web search tool, which returned 16 results, none naming Quillmere Hollow anywhere. Closest were Quillen Hollow valleys in Virginia and Tennessee, which are different places." }
  - { place: Quillmere Hollow, source: "Wikipedia: Quillmere Hollow", url: "https://en.wikipedia.org/wiki/Quillmere_Hollow", result: none, reason: "HTTP 404 Not Found. No article exists." }
conflicts:
  - place: Chatham
    subject: borough incorporation date
    owner_value: "the borough of Chatham was incorporated in 1927"
    owner_source: /.spec/shared/business/locations/summit/geo-areas.md
    outside_value: "Chatham adopted that new government form and the village reincorporated for governance as a borough by an act of the New Jersey Legislature on March 1, 1897, with complete independence from Chatham Township."
    outside_url: "https://en.wikipedia.org/wiki/Chatham_Borough,_New_Jersey"
    retrieved: "2026-11-26"
entries:
  - id: summit-01
    place: Summit
    type: history
    statement: "Summit was incorporated as the City of Summit on April 11, 1899."
    excerpt: "The present-day incarnation of Summit, known formally as the City of Summit, was incorporated on April 11, 1899."
    context: "Wikipedia, Summit, New Jersey, History section"
    url: "https://en.wikipedia.org/wiki/Summit,_New_Jersey"
    retrieved: "2026-11-26"
    subject: city incorporation
    qualifications:
      place: "City of Summit"
      time: "1899"
  - id: summit-02
    place: Summit
    type: geography
    statement: "Summit sits on the Second Watchung Mountain and is a commuter town in the New York metropolitan area."
    excerpt: "Situated on the Second Watchung Mountain, the city is a suburban community, commercial hub, and commuter town in the New York metropolitan area."
    context: "Wikipedia, Summit, New Jersey, lead section"
    url: "https://en.wikipedia.org/wiki/Summit,_New_Jersey"
    retrieved: "2026-11-26"
    subject: terrain and setting
    qualifications:
      place: "City of Summit"
      time: "current"
  - id: summit-03
    place: Summit
    type: landmark
    statement: "The Reeves-Reed Arboretum at 165 Hobart Avenue began as a house the Wisner family built in 1889."
    excerpt: "In 1889, the Wisner family built a house at 165 Hobart Avenue, which later became the Reeves-Reed Arboretum."
    context: "Wikipedia, Summit, New Jersey, article text on the Wisner house"
    url: "https://en.wikipedia.org/wiki/Summit,_New_Jersey"
    retrieved: "2026-11-26"
    subject: Reeves-Reed Arboretum
    qualifications:
      place: "165 Hobart Avenue, Summit"
      time: "built 1889, arboretum current"
  - id: summit-04
    place: Summit
    type: geography
    statement: "NJ Transit's Morristown Line and Gladstone Branch meet at Summit station, with frequent trains to Penn Station and Hoboken."
    excerpt: "Morristown Line and Gladstone Branch merge at Summit station, providing frequent passenger service to New York's Penn Station and Hoboken Terminal."
    context: "Wikipedia, Summit, New Jersey, Public transportation text"
    url: "https://en.wikipedia.org/wiki/Summit,_New_Jersey"
    retrieved: "2026-11-26"
    subject: Summit train station
    qualifications:
      place: "Summit station"
      time: "current"
  - id: summit-05
    place: Summit
    type: landmark
    statement: "Overlook Medical Center opened in Summit in 1906."
    excerpt: "In 1906 the Overlook Medical Center opened, and a YMCA was constructed in 1912."
    context: "Wikipedia, Summit, New Jersey, article text on Overlook Medical Center"
    url: "https://en.wikipedia.org/wiki/Summit,_New_Jersey"
    retrieved: "2026-11-26"
    subject: Overlook Medical Center
    qualifications:
      place: "Summit"
      time: "opened 1906"
  - id: new-providence-01
    place: New Providence
    type: history
    statement: "New Providence was first called Turkey or Turkey Town, after the wild turkeys in the area."
    excerpt: "The settlement was originally called \"Turkey\" or \"Turkey Town\", due to the presence of wild turkeys in the area."
    context: "Wikipedia, New Providence, New Jersey, History section"
    url: "https://en.wikipedia.org/wiki/New_Providence,_New_Jersey"
    retrieved: "2026-11-26"
    subject: original settlement name
    qualifications:
      place: "New Providence settlement"
      time: "colonial era"
  - id: new-providence-02
    place: New Providence
    type: history
    statement: "New Providence left New Providence Township and became a borough on March 14, 1899."
    excerpt: "On March 14, 1899, New Providence also withdrew from New Providence Township and was reincorporated as a borough."
    context: "Wikipedia, New Providence, New Jersey, History section"
    url: "https://en.wikipedia.org/wiki/New_Providence,_New_Jersey"
    retrieved: "2026-11-26"
    subject: borough incorporation
    qualifications:
      place: "Borough of New Providence"
      time: "1899"
  - id: new-providence-03
    place: New Providence
    type: landmark
    statement: "Nokia Bell Labs, formerly Bell Telephone Laboratories, is in the Murray Hill neighborhood of New Providence."
    excerpt: "Nokia Bell Labs, formerly known as Bell Telephone Laboratories, is located in the New Providence neighborhood of Murray Hill."
    context: "Wikipedia, New Providence, New Jersey, Landmarks section"
    url: "https://en.wikipedia.org/wiki/New_Providence,_New_Jersey"
    retrieved: "2026-11-26"
    subject: Nokia Bell Labs
    qualifications:
      place: "Murray Hill, New Providence"
      time: "current"
  - id: new-providence-04
    place: New Providence
    type: neighbourhood
    statement: "Most of the Murray Hill neighborhood is in New Providence, and the rest is in Berkeley Heights."
    excerpt: "Much of the Murray Hill neighborhood lies in New Providence, with the remainder in Berkeley Heights"
    context: "Wikipedia, New Providence, New Jersey, article text on neighborhoods and place names"
    url: "https://en.wikipedia.org/wiki/New_Providence,_New_Jersey"
    retrieved: "2026-11-26"
    subject: Murray Hill neighborhood
    qualifications:
      place: "Murray Hill"
      time: "current"
  - id: new-providence-05
    place: New Providence
    type: geography
    statement: "Salt Brook runs through New Providence, starting near Salt Brook Elementary School."
    excerpt: "Salt Brook winds through town, starting near the eponymous Salt Brook Elementary School."
    context: "Wikipedia, New Providence, New Jersey, article text on Salt Brook"
    url: "https://en.wikipedia.org/wiki/New_Providence,_New_Jersey"
    retrieved: "2026-11-26"
    subject: Salt Brook
    qualifications:
      place: "New Providence"
      time: "current"
  - id: chatham-01
    place: Chatham
    type: history
    statement: "In 1773 the village was renamed Chatham to honor William Pitt, the first Earl of Chatham."
    excerpt: "In 1773, the village was renamed to \"Chatham\" to honor a member of the British Parliament, William Pitt, the first Earl of Chatham, who was an outspoken advocate of the rights of the colonists in America."
    context: "Wikipedia, Chatham Borough, New Jersey, History section"
    url: "https://en.wikipedia.org/wiki/Chatham_Borough,_New_Jersey"
    retrieved: "2026-11-26"
    subject: origin of the name
    qualifications:
      place: "Chatham village"
      time: "1773"
  - id: chatham-02
    place: Chatham
    type: community
    statement: "The Fishawack Festival, first held in 1971, closes South Passaic Avenue and Fire House Plaza each early summer for up to 20,000 visitors."
    excerpt: "First celebrated in 1971, the Fishawack Festival is held in the beginning of summer, on South Passaic Avenue and Fire House Plaza, which are blocked off so up to 20,000 attendees may walk freely in the streets."
    context: "Wikipedia, Chatham Borough, New Jersey, Fishawack Festival subsection"
    url: "https://en.wikipedia.org/wiki/Chatham_Borough,_New_Jersey"
    retrieved: "2026-11-26"
    subject: Fishawack Festival
    qualifications:
      place: "South Passaic Avenue and Fire House Plaza, Chatham"
      time: "annual since 1971"
  - id: chatham-03
    place: Chatham
    type: geography
    statement: "Chatham Borough lies in southeastern Morris County along the Passaic River, bordering Essex and Union counties."
    excerpt: "The borough is situated in southeastern Morris County bordering both Essex and Union counties along the Passaic River."
    context: "Wikipedia, Chatham Borough, New Jersey, article text on location"
    url: "https://en.wikipedia.org/wiki/Chatham_Borough,_New_Jersey"
    retrieved: "2026-11-26"
    subject: location and river
    qualifications:
      place: "Chatham Borough"
      time: "current"
  - id: berkeley-heights-01
    place: Berkeley Heights
    type: history
    statement: "The township took the name Berkeley Heights by referendum on November 6, 1951."
    excerpt: "On November 6, 1951, the name of the township was changed to Berkeley Heights, based on the results of a referendum held that day."
    context: "Wikipedia, Berkeley Heights, New Jersey, article text on the township name"
    url: "https://en.wikipedia.org/wiki/Berkeley_Heights,_New_Jersey"
    retrieved: "2026-11-26"
    subject: township name
    qualifications:
      place: "Township of Berkeley Heights"
      time: "1951"
  - id: berkeley-heights-02
    place: Berkeley Heights
    type: geography
    statement: "Berkeley Heights sits partly on the Second Watchung Mountain and partly in the Passaic River Valley, with the river as its northern border."
    excerpt: "The township is located partially on the crest of the Second Watchung Mountain and in the Passaic River Valley, aptly named as the Passaic River forms the township's northern border."
    context: "Wikipedia, Berkeley Heights, New Jersey, article text on geography"
    url: "https://en.wikipedia.org/wiki/Berkeley_Heights,_New_Jersey"
    retrieved: "2026-11-26"
    subject: terrain and river border
    qualifications:
      place: "Township of Berkeley Heights"
      time: "current"
  - id: berkeley-heights-03
    place: Berkeley Heights
    type: landmark
    statement: "Deserted Village in the Watchung Reservation is on the National Register of Historic Places and is being restored by Union County Parks."
    excerpt: "Deserted Village is listed on the National Register of Historic Places and is undergoing restoration by the Union County Parks Department."
    context: "Wikipedia, Berkeley Heights, New Jersey, History section"
    url: "https://en.wikipedia.org/wiki/Berkeley_Heights,_New_Jersey"
    retrieved: "2026-11-26"
    subject: Deserted Village
    qualifications:
      place: "Watchung Reservation, Berkeley Heights"
      time: "current"
  - id: berkeley-heights-04
    place: Berkeley Heights
    type: market
    statement: "Nokia's Murray Hill Bell Labs headquarters is in Berkeley Heights."
    excerpt: "Berkeley Heights is home to the Murray Hill Bell Labs headquarters of Nokia."
    context: "Wikipedia, Berkeley Heights, New Jersey, Economy section"
    url: "https://en.wikipedia.org/wiki/Berkeley_Heights,_New_Jersey"
    retrieved: "2026-11-26"
    subject: major employer
    qualifications:
      place: "Murray Hill, Berkeley Heights"
      time: "current"
  - id: madison-01
    place: Madison
    type: history
    statement: "Madison is called the Rose City and was named for President James Madison."
    excerpt: "Madison is known as \"the Rose City\" and was named in honor of President James Madison."
    context: "Wikipedia, Madison, New Jersey, lead section"
    url: "https://en.wikipedia.org/wiki/Madison,_New_Jersey"
    retrieved: "2026-11-26"
    subject: name and nickname
    qualifications:
      place: "Borough of Madison"
      time: "current"
  - id: madison-02
    place: Madison
    type: history
    statement: "The railroad enabled a rose growing industry in Madison, which gave it the Rose City nickname."
    excerpt: "The railroad made possible the establishment of a flourishing rose growing industry, still commemorated in Madison's nickname, the Rose City."
    context: "Wikipedia, Madison, New Jersey, History section, 19th century"
    url: "https://en.wikipedia.org/wiki/Madison,_New_Jersey"
    retrieved: "2026-11-26"
    subject: rose growing industry
    qualifications:
      place: "Madison"
      time: "19th century"
  - id: madison-03
    place: Madison
    type: community
    statement: "Madison is a college town, home to Drew University and Fairleigh Dickinson University."
    excerpt: "Madison is a college town, the home of both Drew University and Fairleigh Dickinson University; Saint Elizabeth University is located in neighboring Convent Station, New Jersey."
    context: "Wikipedia, Madison, New Jersey, article text on colleges"
    url: "https://en.wikipedia.org/wiki/Madison,_New_Jersey"
    retrieved: "2026-11-26"
    subject: universities
    qualifications:
      place: "Madison"
      time: "current"
  - id: madison-04
    place: Madison
    type: community
    statement: "Madison holds Bottle Hill Day each year, with games, food and music for up to 20,000 people."
    excerpt: "Madison holds an annual event, Bottle Hill Day, during which the community is able to celebrate with games, food, music, and a variety of activities for as many as 20,000 participants."
    context: "Wikipedia, Madison, New Jersey, Arts and culture section"
    url: "https://en.wikipedia.org/wiki/Madison,_New_Jersey"
    retrieved: "2026-11-26"
    subject: Bottle Hill Day
    qualifications:
      place: "Madison"
      time: "annual, current"
---

# Local facts: Hollow Brook Physical Therapy (Summit clinic)

## Summit
- Incorporated as the City of Summit on April 11, 1899.
- Sits on the Second Watchung Mountain, a commuter town in the New York metropolitan area.
- Reeves-Reed Arboretum at 165 Hobart Avenue began as an 1889 Wisner family house.
- Morristown Line and Gladstone Branch meet at Summit station.
- Overlook Medical Center opened in 1906.

## New Providence
- First called Turkey or Turkey Town.
- Became a borough on March 14, 1899.
- Nokia Bell Labs is in its Murray Hill neighborhood.
- Most of Murray Hill is in New Providence, the rest in Berkeley Heights.
- Salt Brook runs through town.

## Chatham
- Renamed Chatham in 1773 to honor William Pitt, the first Earl of Chatham.
- Fishawack Festival each early summer since 1971.
- Lies in southeastern Morris County along the Passaic River.
- Conflict: the owner's folder says the borough was incorporated in 1927. Wikipedia says March 1, 1897. The folder is unchanged.

## Berkeley Heights
- Named Berkeley Heights by referendum on November 6, 1951.
- Partly on the Second Watchung Mountain, partly in the Passaic River Valley.
- Deserted Village in the Watchung Reservation is on the National Register of Historic Places.
- Home to Nokia's Murray Hill Bell Labs headquarters.

## Madison
- Called the Rose City, named for President James Madison.
- A 19th-century rose growing industry gave it the nickname.
- College town with Drew University and Fairleigh Dickinson University.
- Bottle Hill Day each year for up to 20,000 people.

## Quillmere Hollow
- No outside facts found. No public source names this place.

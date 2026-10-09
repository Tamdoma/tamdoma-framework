---
built: 2026-10-09
route: local
scope:
  places:
    - place: Union County
      location: null
      source_path: /.spec/shared/business/business/info.md
      folder_text: "home base, most post-surgical home visits"
    - place: Morris County
      location: null
      source_path: /.spec/shared/business/business/info.md
      folder_text: "runners and new mothers"
sources_tried:
  - { place: Union County, source: Wikipedia (Union County, New Jersey), url: "https://en.wikipedia.org/wiki/Union_County,_New_Jersey", result: found, reason: "History and geography sections read in the browser." }
  - { place: Union County, source: Union County official site (Watchung Reservation page), url: "https://ucnj.org/parks-recreation/parks/watchung-reservation/", result: none, reason: "Page not found; site search also returned no Watchung link." }
  - { place: Union County, source: Union County official site (Trailside Nature & Science Center), url: "https://ucnj.org/trailside-nature-and-science-center/", result: found, reason: "County page states the Watchung Reservation acreage and trail miles; chosen over the NY-NJ Trail Conference figure because the county runs the park." }
  - { place: Union County, source: Wikipedia (Summit, New Jersey), url: "https://en.wikipedia.org/wiki/Summit,_New_Jersey", result: found, reason: "Summit is the owner's base town in Union County; history and landmark paragraphs read." }
  - { place: Union County, source: Atlantic Health System (Overlook Medical Center page), url: "https://www.atlantichealth.org/locations/hospitals/overlook-medical-center", result: blocked, reason: "Browser could not resolve the domain (ERR_NAME_NOT_RESOLVED); the Overlook fact uses Wikipedia instead." }
  - { place: Morris County, source: Wikipedia (Morris County, New Jersey), url: "https://en.wikipedia.org/wiki/Morris_County,_New_Jersey", result: found, reason: "History, geography and economy paragraphs read. Two different median household income figures appear on the page, so no income median was used." }
  - { place: Morris County, source: National Park Service (Morristown National Historical Park), url: "https://www.nps.gov/morr/index.htm", result: found, reason: "Official park page read." }
  - { place: Morris County, source: Morris County Park Commission (Patriots' Path), url: "https://www.morrisparks.net/parks_trails/patriots-path/", result: found, reason: "Official trail page read." }
conflicts: []
entries:
  - id: union-county-01
    place: Union County
    type: history
    statement: "Union County was formed in 1857 from parts of Essex County and was the last of New Jersey's 21 counties to be created."
    excerpt: "Union County was formed on March 19, 1857, from portions of Essex County; it was the last of New Jersey's 21 counties to be established."
    context: "Wikipedia, Union County, New Jersey, History section"
    url: "https://en.wikipedia.org/wiki/Union_County,_New_Jersey"
    retrieved: 2026-10-09
    subject: county founding
    qualifications:
      place: Union County
      time: "1857"
  - id: union-county-02
    place: Union County
    type: geography
    statement: "Most of Union County is flat and low, with real hills only in the northwest where the Watchung Mountains cross it."
    excerpt: "Much of Union County is relatively flat and low-lying. Only in the northwestern corner does any significant relief appear as the Watchung Mountains cross the county."
    context: "Wikipedia, Union County, New Jersey, Geography section"
    url: "https://en.wikipedia.org/wiki/Union_County,_New_Jersey"
    retrieved: 2026-10-09
    subject: terrain
    qualifications:
      place: Union County
      time: current
  - id: union-county-03
    place: Union County
    type: landmark
    statement: "The Watchung Reservation is a 2,065-acre county preserve with more than 13 miles of hiking trails and the Trailside Nature & Science Center."
    excerpt: "Trailside Nature & Science Center is Union County’s Environmental Education Center, located in the Watchung Reservation, a 2,065-acre preserve containing woodlands, fields, lakes, streams and more than 13 miles of hiking trails."
    context: "Union County official site, Trailside Nature & Science Center welcome page"
    url: "https://ucnj.org/trailside-nature-and-science-center/"
    retrieved: 2026-10-09
    subject: Watchung Reservation
    qualifications:
      place: Watchung Reservation, Union County
      time: current
  - id: union-county-04
    place: Union County
    type: history
    statement: "Summit became Summit Township in 1869 and was reincorporated as a city in 1899."
    excerpt: "Originally incorporated as Summit Township by an act of the New Jersey Legislature on March 23, 1869, from portions of New Providence Township (now Berkeley Heights) and Springfield Township, Summit was reincorporated as a city on March 8, 1899."
    context: "Wikipedia, Summit, New Jersey, lead section"
    url: "https://en.wikipedia.org/wiki/Summit,_New_Jersey"
    retrieved: 2026-10-09
    subject: Summit incorporation
    qualifications:
      place: Summit, Union County
      time: "1869 and 1899"
  - id: union-county-05
    place: Union County
    type: landmark
    statement: "Overlook Medical Center in Summit sits on a hill with views of the Manhattan skyline and is run by Atlantic Health System."
    excerpt: "Overlook Medical Center is located on a hill with views of the Manhattan skyline and is operated by the Atlantic Health System and features the Atlantic Neuroscience Institute, the Carol G. Simon Cancer Center and the Gagnon Cardiovascular Institute."
    context: "Wikipedia, Summit, New Jersey, Economy section list"
    url: "https://en.wikipedia.org/wiki/Summit,_New_Jersey"
    retrieved: 2026-10-09
    subject: Overlook Medical Center
    qualifications:
      place: Summit, Union County
      time: current
  - id: union-county-06
    place: Union County
    type: landmark
    statement: "As of 2022, the Summit Park Line, a 1.2-mile walking park from Morris Avenue by Overlook Medical Center to Briant Park, was being built mostly on the old Rahway Valley Railroad."
    excerpt: "As of 2022, construction was underway on the Summit Park Line, a 1.2-mile (1.9 km) pedestrian linear park that will run from Morris Avenue by the Overlook Medical Center to Briant Park, mostly along a segment of the abandoned Rahway Valley Railroad (RVRR)."
    context: "Wikipedia, Summit, New Jersey, Planned rail trail section"
    url: "https://en.wikipedia.org/wiki/Summit,_New_Jersey"
    retrieved: 2026-10-09
    subject: Summit Park Line
    qualifications:
      place: Summit, Union County
      time: "under construction as of 2022"
  - id: morris-county-01
    place: Morris County
    type: history
    statement: "Morris County was created in 1739 from parts of Hunterdon County."
    excerpt: "Morris County was created on March 15, 1739 [O.S. 1738], from portions of Hunterdon County."
    context: "Wikipedia, Morris County, New Jersey, History section, Dutch and English colonization"
    url: "https://en.wikipedia.org/wiki/Morris_County,_New_Jersey"
    retrieved: 2026-10-09
    subject: county founding
    qualifications:
      place: Morris County
      time: "1739"
  - id: morris-county-02
    place: Morris County
    type: geography
    statement: "Morristown is the Morris County seat, in the southeast of the county."
    excerpt: "Its county seat is Morristown, in the southeast."
    context: "Wikipedia, Morris County, New Jersey, lead section"
    url: "https://en.wikipedia.org/wiki/Morris_County,_New_Jersey"
    retrieved: 2026-10-09
    subject: county seat
    qualifications:
      place: Morris County
      time: current
  - id: morris-county-03
    place: Morris County
    type: landmark
    statement: "Morristown National Historical Park marks where Washington's Continental Army spent the winter of 1779-1780, the coldest winter on record."
    excerpt: "Morristown National Historical Park commemorates the sites of General Washington and the Continental Army’s winter encampment from December 1779 to June 1780, where soldiers survived the coldest winter on record."
    context: "National Park Service, Morristown National Historical Park home page"
    url: "https://www.nps.gov/morr/index.htm"
    retrieved: 2026-10-09
    subject: Morristown National Historical Park
    qualifications:
      place: Morristown, Morris County
      time: "December 1779 to June 1780"
  - id: morris-county-04
    place: Morris County
    type: landmark
    statement: "Patriots' Path has more than 70 miles of hiking, cycling and riding trails along the Whippany and Black Rivers and the South Branch of the Raritan River."
    excerpt: "Patriots’ Path offers more than 70 miles of hiking, cycling, and riding trails, following the corridors of the Whippany and Black Rivers and the South Branch of the Raritan River."
    context: "Morris County Park Commission, Patriots' Path page"
    url: "https://www.morrisparks.net/parks_trails/patriots-path/"
    retrieved: 2026-10-09
    subject: Patriots' Path
    qualifications:
      place: Morris County
      time: current
  - id: morris-county-05
    place: Morris County
    type: geography
    statement: "Morris County holds New Jersey's largest lake, Lake Hopatcong, plus Budd Lake, Lake Parsippany and the Boonton Reservoir."
    excerpt: "There are several large lakes in Morris County; among them are the state's largest lake, Lake Hopatcong, Budd Lake, Lake Parsippany, and the Boonton Reservoir, also known as the Jersey City Reservoir."
    context: "Wikipedia, Morris County, New Jersey, Geography and geology section"
    url: "https://en.wikipedia.org/wiki/Morris_County,_New_Jersey"
    retrieved: 2026-10-09
    subject: lakes
    qualifications:
      place: Morris County
      time: current
  - id: morris-county-06
    place: Morris County
    type: market
    statement: "In 2021 Morris County had the highest per capita personal income in New Jersey, $61,915."
    excerpt: "In 2021, the county had a per capita personal income of $61,915, the highest in New Jersey and ranked 16th of 3,113 counties in the United States."
    context: "Wikipedia, Morris County, New Jersey, lead section"
    url: "https://en.wikipedia.org/wiki/Morris_County,_New_Jersey"
    retrieved: 2026-10-09
    subject: per capita income
    qualifications:
      place: Morris County
      time: "2021"
---

# Local facts: Hollow Brook Physical Therapy

## Union County
- Union County was formed in 1857 from parts of Essex County and was the last of New Jersey's 21 counties to be created.
- Most of Union County is flat and low, with real hills only in the northwest where the Watchung Mountains cross it.
- The Watchung Reservation is a 2,065-acre county preserve with more than 13 miles of hiking trails and the Trailside Nature & Science Center.
- Summit became Summit Township in 1869 and was reincorporated as a city in 1899.
- Overlook Medical Center in Summit sits on a hill with views of the Manhattan skyline and is run by Atlantic Health System.
- As of 2022, the Summit Park Line, a 1.2-mile walking park from Morris Avenue by Overlook Medical Center to Briant Park, was being built mostly on the old Rahway Valley Railroad.

## Morris County
- Morris County was created in 1739 from parts of Hunterdon County.
- Morristown is the Morris County seat, in the southeast of the county.
- Morristown National Historical Park marks where Washington's Continental Army spent the winter of 1779-1780, the coldest winter on record.
- Patriots' Path has more than 70 miles of hiking, cycling and riding trails along the Whippany and Black Rivers and the South Branch of the Raritan River.
- Morris County holds New Jersey's largest lake, Lake Hopatcong, plus Budd Lake, Lake Parsippany and the Boonton Reservoir.
- In 2021 Morris County had the highest per capita personal income in New Jersey, $61,915.

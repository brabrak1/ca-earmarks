# California Earmark Tracker

Where California's project money goes: every project the state Budget Acts have funded by name since 2017, and every federal earmark (Community Project Funding) for California since fiscal year 2022, by district, member of Congress and recipient.

A companion to [District Pulse](https://github.com/brabrak1/DistrictPulse), whose pipeline collects the projects and places them in districts.

## Pages

- `/`: statewide totals by year, top districts, top House members, biggest recipients
- `/projects`: search and filter every project (source, year, district, free text); filters live in the URL so a view can be shared
- `/districts`: every Senate, Assembly and U.S. House district ranked by project dollars
- `/district/[id]`: one district's projects, with charts by year, by kind of recipient (rules in `lib/recipient-types.ts`) and against the median district
- `/members`, `/member/[bioguide]`: federal earmarks by the House member who requested them
- `/methodology`: sources, how projects are placed, and caveats

## Run it

Requires Node 24.

```bash
npm install
npm run sync    # pull the latest data from District Pulse into data/
npm run dev     # http://localhost:3000
npm test        # checks on the district, member and recipient totals
```

## Data

`data/` holds a copy of District Pulse's `web/data/projects.json` plus trimmed district and legislator files. A GitHub Action (`.github/workflows/sync-data.yml`) re-copies them on the 2nd of each month and commits any change, which redeploys the site on Vercel.

District totals count each placed project times the share of its place's residents in the district, so a project's shares add up to its amount. County-wide projects and projects naming no place are in statewide totals and search, not district totals.

## Deploy

Import the repo in Vercel as a new project. No environment variables are needed.

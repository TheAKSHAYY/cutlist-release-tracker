# Cutlist

A film and music release tracker for a small studio. Find the next premiere, check what still needs work, and look up past releases by title, artist, date or platform.

[Open the live demo](https://theakshayy.github.io/cutlist-release-tracker/) · [Go straight to releases](https://theakshayy.github.io/cutlist-release-tracker/#releases) · [Preview release cards](https://theakshayy.github.io/cutlist-release-tracker/#cards)

![Solar Drift, a fictional short film in the demo](docs/assets/solar-drift.webp)

## Run locally

From the project root, serve the static site with Python 3.

```sh
python -m http.server 8000 --directory docs
```

Open [Cutlist](http://localhost:8000/) or [go straight to the release tracker](http://localhost:8000/#releases). The app needs no install, API keys or sign-in. Use HTTP for PNG export because some browsers limit canvas downloads from local image files.

## Try it in a minute

1. Choose **Open tracker**. Switch between **Upcoming** and **Released**. The banner follows your results. Use **Filters** to narrow releases by format, status, platform, launch window or date range.
2. Open **Solar Drift** in the sample catalog. Tick **Schedule premiere** and check the progress ring. **Copy brief** includes the date, platforms and open tasks, leaving out notes.
3. Choose **Make card** to preview a portrait, square or story PNG. The export includes the cover, title, artist, type, date and platforms. It leaves out workflow status, tasks and notes.
4. In **Calendar**, choose a day to add another launch. The editor flags dates that already have a release. Export an event or the full calendar as an ICS file.
5. In **Insights**, select **Tasks left** to open the releases with unfinished work.

## Design choices

The homepage shows three real entries from the current catalog. Its guided tour uses separate sample data so experimenting never edits a release. The grid keeps the art and credits visible on touchscreens. List view is for comparing dates and stages. The animations respect the device’s reduced motion setting.

Ten fictional releases are dated from the first visit. Changes stay in this browser on this site. Use the **AS** menu to back up the catalog before clearing storage or moving devices. Missed launches stay visible under **All → Filters → Past due** until someone changes their status. Cutlist does not distribute media. A shared workspace with task assignments would be the next step for a team.

## Implementation

Plain HTML, CSS and JavaScript. The app uses localStorage for persistence, Canvas for release cards and local calendar dates for the schedule. GitHub Pages can serve the `docs` directory from `main` without a build step.

Run the tests with Node.js 20 or newer.

```sh
node --test tests/release.test.cjs tests/views.test.cjs
```

Built with OpenAI Codex assistance. The sample artwork was generated with OpenAI image generation. Bundled fonts are licensed under the SIL Open Font License. See [Bebas Neue](docs/assets/BebasNeue-OFL.txt), [Space Grotesk](docs/assets/SpaceGrotesk-OFL.txt) and [Inter](docs/assets/Inter-OFL.txt).

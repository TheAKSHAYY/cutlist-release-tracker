# Cutlist

A release tracker for a small music and film studio. Open the next premiere, check what still needs doing, and find past releases by artist, platform or format.

[**Open the live demo**](https://theakshayy.github.io/cutlist-release-tracker/)

![Solar Drift, the featured film in the sample catalog](docs/assets/solar-drift.webp)

## Run locally

Open `docs/index.html` in a modern browser. For consistent local storage, you can also serve the folder over HTTP from the project root.

```sh
python -m http.server 8000 --directory docs
```

Open [localhost on port 8000](http://localhost:8000). There are no dependencies to install, API keys or sign-ins. GitHub Pages serves the `/docs` directory on `main` with no build step.

## Try it in a minute

1. Select **Start planning** or [open the studio directly](https://theakshayy.github.io/cutlist-release-tracker/#releases). Open **Solar Drift** and check **Schedule premiere**. The task count updates in **Insights**. **Copy brief** copies the date, platforms and unfinished tasks without the notes.
2. Select **Upcoming**, filter by **Short film** and switch to list view. Tap a status to change it.
3. Open **Calendar** and choose a day to plan a release. Export an individual event or the entire calendar as an `.ics` file.
4. Use **New release** to add a title, artist, cover and date. Save it to open the checklist. Select the date to find the release on the calendar.

The **AS** menu contains JSON backup, restore and sample reset. Keyboard shortcuts include `/` for search, `N` for new release and `Esc` to dismiss a panel.

## Design and scope

- The homepage walkthrough has its own sample state. Try a cover, a date and a checklist without changing the catalog. Artwork switches on tap or swipe, and the interface respects reduced motion.
- The artwork grid helps identify a project visually. List view brings dates, stages and checklist progress together. On a phone, selecting a date opens that day's releases.
- Ten fictional examples use dates relative to the first visit. A release stays in its chosen stage until someone changes it. Missed dates stay in **All** and **Insights**.
- Data stays in the current browser on the current site. A different device or site uses a separate catalog. Save a backup before clearing browser data. Large cover collections can reach the browser storage limit.
- The calendar export is a snapshot. The app does not publish media to streaming services. A shared workspace with task owners would be the next step for a larger team.

## Implementation

HTML, CSS and plain JavaScript. `core.js` handles dates, filtering, validation and calendar export. `views.js` and `icons.js` render the interface. `story.js` runs the walkthrough and `motion.js` handles transitions. `app.js` handles navigation, editing and local persistence.

Run the tests with Node.js 20 or newer.

```sh
node --test tests/release.test.cjs tests/views.test.cjs
```

Built with OpenAI Codex assistance. The sample cover art was generated with OpenAI image generation. The bundled fonts use the SIL Open Font License. See [Bebas Neue](docs/assets/BebasNeue-OFL.txt), [Space Grotesk](docs/assets/SpaceGrotesk-OFL.txt) and [Inter](docs/assets/Inter-OFL.txt).

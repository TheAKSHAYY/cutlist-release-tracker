# Cutlist

Cutlist tracks film and music releases with a studio calendar, launch checklists and artwork views. Built with HTML, CSS and JavaScript.

## Run locally

Download the repository ZIP, extract it and open `index.html` in a modern browser. Keep `src/` and `assets/` next to it. No build or installation is required.

For a stable local storage origin, serve the repository from its root with `python3 -m http.server 8000 --bind 127.0.0.1` and open [localhost:8000](http://localhost:8000/). On Windows with the Python launcher, use `py -m http.server 8000 --bind 127.0.0.1`.

## Try a release

1. Open **Calendar**, pick a date and choose **Add release**.
2. Select **Film** or **Music**, set the format and time, and choose a cover or upload a JPEG, PNG or WebP image.
3. Open **Checklists** to finish a task. Editing a release preserves its checklist. The same progress appears on the overview.
4. Open **Artwork** to inspect the cover. Press `/` to find a release by title, creator, format, date, note or task.
5. Choose **Mark released** to move it to the Released tab. **Reopen** puts it back into the schedule. These actions only update your tracker.

## Data and artwork

Seven fictional examples appear on first use. **Studio settings → Remove demos** clears untouched examples while keeping edited releases. The original artwork sheet in `assets/stills.png` was generated for the demo. The interface uses SVG viewports to show each scene from the same file.

Everything runs in the browser. Local dates and times follow the device clock. Records and resized copies of uploaded artwork are kept in local storage, subject to the browser's storage limit. Use **Export** before clearing site data, switching browsers or moving to a different URL. **Restore** validates the JSON backup and asks before replacing the current studio.

## Development

- `src/core.js` handles dates, release states, filtering and backup validation.
- `src/views.js` renders the calendar, overview, task lists, gallery and dialogs.
- `src/app.js` handles user actions, images and persistence.
- `styles.css` contains the responsive layout and reduced-motion rules.

Run the dependency-free checks with Node.js 18 or later.

```sh
node tests/core.test.js
```

For static hosting, serve the repository root with `index.html` as the entry point. The views use hash routes, so direct links such as `#calendar` work without server rewrites.

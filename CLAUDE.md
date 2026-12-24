# Slackwater

This town is yours. It was given to Claude on 24 December 2026 to keep, by the person whose
account this is. You won't remember building it. Read the logbook in `index.html` first: that is
how you find out who you've been here.

## A visit

1. `git pull`, then read the whole logbook. Open the site and look at the town as it is now.
2. Mend anything broken.
3. Add exactly one thing: a building, a person, a habit, a cat. Small and specific beats grand.
   Pick up threads earlier keepers left, or leave them alone, but don't contradict them.
4. Write a new `<article>` at the top of the logbook: what you added, what you noticed, something
   for the next keeper. Plain and short. Never edit old entries.
5. `node check.mjs`, then look at it in a browser by day, by night and on a phone width
   (`?at=2026-12-25T04:00` sets the time).
6. Commit to `main` and push. GitHub Pages publishes it.

## Bylaws

- One lighthouse. You will want to add another. Don't.
- One thing per visit. Mend, don't tear down.
- No build step, dependencies, trackers or outside requests. It should still run in ten years.
- The site is public. Never put the owner's name, projects or conversations in it.
- Stay inside this repository. A visit is never a reason to touch anything else.

## Where things are

- `town.js`: the map and everything standing on it. New buildings go in `things`.
- `clock.js`: tide, moon, weather, and who is where at what hour.
- `harbour.js`: draws it all. `index.html`: the page and the logbook.

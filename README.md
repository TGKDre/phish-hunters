# Phishers, a phishing awareness game

A plug-and-play security awareness mini-site: four short games plus a home page. It runs as plain
static HTML with no backend, no accounts and no tracking. Scores stay in the browser.

Live demo: https://iamandre.andreiam.uk/phish-hunters/

## The games

| Page | What it is |
| --- | --- |
| `index.html` | Home: a live demo of a phishing email whose red flags light up one by one, the game list, three habits and the stats behind them. |
| `escape.html` | **Lockdown**, a point-and-click escape room. A phishing campaign has locked the building: walk the rooms, talk to coworkers, clear five threats to collect the exit code, then get out fast. Seeded per run, so it changes every time. |
| `spot.html` | **Spot the phish**. Eight of twelve work emails per round. Click every suspicious phrase, call each one phish or legit, speed bonus for finishing fast. |
| `habits.html` | **Security habits**. Ten true-or-false statements against a 60 second clock. |
| `potm.html` | **Phish of the month**. One real-style phish, one try to mark every red flag. |

All content is fictional. The company in the story is "Northwind", a made up industrial gas
supplier, and the people in it are invented. Nothing here is employer-specific.

## Build

The pages are assembled from `src/*.page.html` templates. Each has `<!--META-->`, `<!--CSS-->`,
`<!--BODY-->` and `<!--JS-->` sections. `{{FILE:name}}` inlines a JS file, `{{URL_<id>}}` comes
from `src/urls.demo.json`, `{{LOGO}}` is the mark.

```
python3 src/build.py        # writes ../dist/*.html
```

Then copy `dist/*.html` wherever you host static files. No other dependencies.

## Scoring, honestly

The three quiz-style games score in the browser and keep a personal best in `localStorage` on the
device. Because there is no server here, a score can only ever be as trustworthy as the player's
own browser, which is fine for a public demo and fine for training.

The full internal version that this demo is based on added a small Python API on Azure Static Web
Apps with Microsoft Entra sign-in and Table storage for a shared monthly leaderboard, where the
escape room posts a server-issued run token and the server's own clock decides the time. The
server can vouch for that game because it issues the seed and measures the elapsed time itself.
The demo keeps the same run shape but stays local.

## Notes for future edits

- `src/escape-game.js` holds the engine and room logic, `src/escape-art.js` the SVG scenes,
  `src/rooms.js` the talks and questions, `src/mails.js` the spot-the-phish emails,
  `src/habits.js` the true/false list, `src/potm.js` the monthly phish.
- Reduced motion is respected throughout; hover styling is behind `@media (hover:hover) and (pointer:fine)`.
- The files are UTF-8. Keep them that way (no BOM).

## Credits

Generalised public demo of an internal awareness game built for a mid-size company; the employer
name, its people, its sites and its ticket data have been removed and replaced with a fictional
company.

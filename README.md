# DPL Talks & Presentations (Astro prototype)

A test rebuild of [dontpaniclabs.com/talks-presentations](https://dontpaniclabs.com/talks-presentations/) in [Astro](https://astro.build). It is the first step in testing a move away from WordPress.

## What's different from the WordPress page

| | WordPress today | This prototype |
|---|---|---|
| Where talks live | WordPress database, custom post types | Three JSON files in `src/data/` |
| How the list loads | AJAX call after the page opens ("Loading events...") | Already in the HTML, so search engines and AI crawlers see every talk |
| Filters | Search box and date | Search, Upcoming/Past, speaker, format, year, event, and topics |
| Filter speed | Server round trip per change, 5 per page | Instant, in the browser |
| Shareable filters | No | Yes, every filter is saved in the URL |
| Talk pages | WordPress "topic" posts | Generated from the same data, with schema.org Event markup |
| Hosting | Flywheel (PHP + database) | Any static host (GitHub Pages, Netlify, Cloudflare Pages) |

## The data

```
src/data/
  speakers.json   one entry per DPL speaker (name, photo, profile link)
  events.json     one entry per conference or meetup (name, link, city)
  talks.json      one entry per talk; points to a speaker ID and an event ID
```

`src/content.config.ts` checks every entry at build time. If a talk names a speaker that does not exist, uses a bad date, or uses an unknown format, the build stops and tells you which entry is wrong.

### Add a talk

1. If the speaker or event is new, add them to `speakers.json` or `events.json`.
2. Add an entry to `talks.json`:

```json
{
  "id": "my-talk-nebraska-code-2027",
  "title": "My Talk",
  "speakers": ["brian-zimmer"],
  "event": "nebraska-code-2027",
  "start": "2027-07-22T10:00",
  "format": "Talk",
  "topics": ["AI", "Leadership"],
  "description": "<p>What the talk is about.</p>",
  "slidesUrl": "https://...",
  "videoUrl": "https://..."
}
```

- `start` is Lincoln (Central) time. Daylight saving is handled for you.
- `format` is one of: `Talk`, `Panel`, `Workshop`, `Lightning Talk`.
- `topics` are free text. New topics appear in the filter by themselves.
- `slidesUrl` and `videoUrl` are optional. When present, they show on the talk page.

3. Commit to `main`. GitHub Actions rebuilds and publishes the site in about a minute.

You can edit these files right in the GitHub web editor. No local setup is needed.

## Run it on your computer

```sh
npm install
npm run dev
```

Then open http://localhost:4321/talks-presentations/.

## Deploys

`.github/workflows/deploy.yml` builds the site on every push to `main` and once each morning, so "Upcoming" labels in the HTML stay current. (The browser also checks the date when the page opens.)

One-time setup: in the repo, go to **Settings → Pages** and set **Source** to **GitHub Actions**.

## Notes for a full migration

- Speaker photos still load from dontpaniclabs.com. A full move would copy them into the repo so Astro can resize them.
- The "Opportunistic Active Learning" description links to an old staging site (`instawp.xyz`). That link is broken on the live site too.
- Topic tags were added by hand for this prototype. The live site has no topics.
- A content editor (Decap, TinaCMS, Keystatic, or a headless CMS) can sit on top of these same JSON files so non-developers never touch code.

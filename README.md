# Resort Wait Sign

A single-page Walt Disney World wait-time board for a TV. It is plain HTML, CSS, and JavaScript on GitHub Pages: no build step and no backend. Open it in TV Bro, Fully Kiosk, or a signage player’s web component.

Live URL: https://ntbonner.github.io/Disney-Wait-Screens/

Wait times and showtimes come from [ThemeParks.wiki](https://themeparks.wiki). The credit line stays on the wait screens, which their terms require. This is an unofficial fan-made display, not affiliated with Disney. It does not use Disney logos or park audio. The countdown sky is drawn in the page. Fireworks video, when a creator is live, plays inside YouTube’s own player.

## Remote

The bottom bar is Home, Parks, Fireworks, Countdown, Resort, and a gear for Settings. The focused pill has a gold outline.

| Key | Action |
| --- | --- |
| Left / Right | Move along the bar, or between buttons on the current screen |
| Up | Leave the bar and enter the screen |
| Down | From the bottom of a screen, return to that screen’s pill |
| OK / Enter | Activate the focused button. On Home or Parks, OK on the current pill also accepts the pre-show banner |
| Back, Escape | Close the ride list, dismiss the pre-show banner, leave Settings, or return Home |

Arrow key codes 37–40 are handled, plus Android DPAD codes 19–22. OK is 13 and 23. Back is also key codes 8, 27, and 4 (the TV back key). Backspace still deletes text while a text field is focused. Media play/pause toggles board rotation (and mute on the Fireworks screen). Media next/previous move the wait-time pages.

The bar hides after about 10 seconds without a key and comes back on the next key. Park rotation pauses while the bar or a popup is open.

TV Bro only forwards arrows in **Direct Navigation** mode. Long-press OK and turn that on. A one-line reminder sits above the bar.

Opening the ride list adds a history entry. The TV’s Back button closes it with the browser’s back navigation (`popstate`) as well as Escape.

## Screens

- **Home** — welcome line, clock, date, tonight’s fireworks, and a card per park.
- **Parks** — the ride board. Left and right on the park pills change parks. Switching parks plays a sliding-doors wipe (white panels, red stripe) and a short synthesized chime. `fx=0` turns both off. **Spotlight** replaces the board with one large ticket and a split-flap wait. **Pick a ride** opens a translucent list of pills.
- **Fireworks** — YouTube’s IFrame Player for a Magic Kingdom fireworks stream. The player is at least 760×428 (1280×720 in single view). The LIVE badge, the channel name, and the buttons sit outside the iframe, never on top of it. Playback starts muted. OK on the focused **Unmute** button turns sound on. **Side by side** adds a second tile. You can open this screen any time, not only at showtime.
- **Countdown** — night sky and `<Name> Vacation Begins In...` with a large `N Days!`. The date is the trip date from settings or `trip=`.
- **Resort** — today’s hours and posted events.
- **Settings** — family name, trip date, parks in the rotation, seconds per page, autoscroll, and fireworks auto-switch. **Save** writes them to `localStorage` on that TV. A URL parameter still wins the next time the page loads, so the signage app can preset everything and nobody has to type with the remote.

## Fireworks schedule

Showtimes are read from ThemeParks.wiki:

- Happily Ever After — `https://api.themeparks.wiki/v1/entity/22b78ed9-a692-47cb-b6a4-6d1224ff67e3/live`
- Minnie’s Wonderful Christmastime Fireworks — `https://api.themeparks.wiki/v1/entity/bb28947d-a747-44f0-ac71-1fa8188f4cee/live`
- Magic Kingdom’s live feed — `https://api.themeparks.wiki/v1/entity/75ea578a-adc8-4116-a54d-dccb60765ef9/live`, any show whose name contains “fireworks” or “Happily Ever After”

Home and Parks show a line like `Fireworks tonight at 8:00 PM`. About 10 minutes before showtime, if auto-switch is on, a banner slides up: `Happily Ever After starts in 10 min. Press OK to watch.` At showtime the Fireworks screen opens on its own and the sign returns to where it was about 25 minutes later. Leaving that screen yourself cancels the return. `?demo=showtime` holds the 10-minute banner with a sample show (it does not auto-switch) so you can preview it.

## YouTube streams

There is no official 24/7 castle camera. The page tries these channels in order:

| Channel | Channel ID |
| --- | --- |
| ResortTV1 | `UCAjpFyA7FCRoGOuj5i4kq9g` |
| Tony o Tower | `UCuQTzvsd_G7BxzISFgB-hxA` |
| GloriaSwansong | `UCvweVVA1L3rFHGhXfDDP6oQ` |
| Oldmandisney | `UCMZD47KpFn2u-jlJEzk8KmQ` |
| Fun to be Free | `UCFVMYZTVSjiJ8MeE3O-igkg` |

Without an API key it embeds `https://www.youtube.com/embed/live_stream?channel=ID` through the IFrame Player API. Some channels refuse embedding (YouTube errors 150 and 101). On an error, or if nothing is playing after about 15 seconds, the page tries the next channel. If none of them are live it shows **No live stream found yet**, keeps the show time on that card, and tries again every 2 minutes. It does not scrape YouTube and it does not restream.

To change the list, edit the `CHANNELS` array at the top of `js/app.js`, or pass `channels=` with a comma-separated list of channel IDs (the `UC…` values).

### YouTube Data API key

`ytkey` is optional. When it is set, the page asks the Data API which of those channels are actually live, then embeds the video by ID:

1. In Google Cloud, enable **YouTube Data API v3** and create an API key. Restrict the key to that API.
2. Add it only on the TV’s URL: `&ytkey=YOUR_KEY`. It is not written to `localStorage`.
3. For each channel the page reads the uploads playlist (`playlistItems`, playlist id `UU` + the rest of the channel id), then `videos.list` with `snippet` and `liveStreamingDetails`. Those are inexpensive calls.
4. A live video whose title matches `fireworks`, `happily ever after`, or `magic kingdom` is preferred. If none match, any live video from the list is used, still in channel order.
5. If the key is rejected, the page falls back to the `live_stream?channel=` embeds.

`yt=VIDEOID` forces one video and does not walk the channel list.

## URL parameters

Saved settings are the family name, trip date, park list, rotate seconds, autoscroll, and fireworks auto-switch. Anything below can be set from the URL. If the same value is both saved and in the URL, the URL wins on each load.

| Param | Default | Meaning |
| --- | --- | --- |
| `name` or `family` | empty | Welcome line and countdown name |
| `trip` | empty | `YYYY-MM-DD` trip date |
| `parks` | `mk,epcot,hs,ak` | Parks to rotate, in order. Aliases: `magic`, `hollywood`, `dhs`, `animal`, `dak` |
| `rotate` | `25` | Seconds per board page (10–300). With more than one page, each page gets a share of this |
| `autoscroll` or `scroll` | `1` | `0` stops the board advancing on its own |
| `fwauto` | `1` | `0` disables the pre-show banner and the automatic switch |
| `refresh` | `5` | Minutes between data refreshes (minimum 1) |
| `sort` | `wait` | `wait` (longest first) or `name` |
| `closed` | `1` | `0` hides closed rides. Down rides still show |
| `nowait` | `0` | `1` includes open attractions with no posted wait |
| `meets` | `0` | `1` includes character meets that post a wait |
| `cols` | `3` | `2`–`4`. If you omit it, parks with 16 or fewer rides use 2 columns |
| `clock` | `12` | `24` for a 24-hour clock |
| `tz` | `eastern` | `eastern`, `central`, `mountain`, `pacific` (also `ET`, `CT`, `America/New_York`, …). Use Eastern for Walt Disney World |
| `title` | `Walt Disney World · Live Wait Times` | Small line under the welcome |
| `fx` | `1` | `0` turns off twinkling stars, the door wipe, the chime, and countdown bursts |
| `api` | `https://api.themeparks.wiki/v1` | Alternate API base |
| `yt` | empty | YouTube video id to play on the Fireworks screen |
| `ytkey` | empty | YouTube Data API key. Not stored on the device |
| `channels` | the list above | Comma-separated channel IDs to try, in order |
| `demo` | empty | `showtime` holds the 10-minute pre-show banner for a preview |

Example for a signage URL:

```text
https://ntbonner.github.io/Disney-Wait-Screens/?name=The%20Bonners&trip=2026-12-20&parks=mk,epcot&rotate=30&fwauto=1
```

## Files

- `index.html` — page structure
- `css/app.css` — layout, at a 1920×1080 stage scaled to the TV
- `js/app.js` — data, screens, remote focus, fireworks player
- `.nojekyll` — so GitHub Pages serves the files as they are

The board reloads once a day around 4:00 in the sign’s time zone to clear a player that has been up all night.

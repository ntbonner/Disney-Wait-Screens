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

The bar stays on screen. Auto-hide is off unless you set `hidebar=1` or turn on **Hide menu bar** in Settings. While that option is on, the bar hides after about 10 seconds and comes back on the next key, and park rotation pauses until it hides. A popup (the ride list or the pre-show banner) always pauses rotation.

TV Bro only forwards arrows in **Direct Navigation** mode. Long-press OK and turn that on. A one-line reminder sits above the bar.

Opening the ride list adds a history entry. The TV’s Back button closes it with the browser’s back navigation (`popstate`) as well as Escape.

## Screens

- **Home** — welcome line, clock, date, tonight’s fireworks, and a card per park.
- **Parks** — the ride board, plus **Lightning Lane** and **Dining**. Left and right on the park pills change parks. Switching parks plays a sliding-doors wipe (white panels, red stripe) and a short synthesized chime. `fx=0` turns both off. **Spotlight** replaces the board with one large ticket and a split-flap wait. **Pick a ride** opens a translucent list of pills. `ll=1` adds the Lightning Lane board to the automatic rotation.
- **Fireworks** — YouTube’s IFrame Player for a Magic Kingdom fireworks stream. The player is at least 760×428 (1280×720 in single view). The LIVE badge, the channel name, and the buttons sit outside the iframe, never on top of it. Playback starts muted. OK on the focused **Unmute** button turns sound on. **Side by side** adds a second tile. You can open this screen any time, not only at showtime.
- **Countdown** — night sky and a large `N Days!`. With no family name it says `Your Vacation Begins In...`. With a name it says `Vacation for The Bonners begins in...`, using the name exactly as it was typed.
- **Resort** — pick a Walt Disney World hotel. The list is typical recurring activities (movie under the stars, campfire, pool, marina), not today’s official calendar. It also shows tonight’s fireworks, how that resort reaches the parks, and today’s hours for those parks from ThemeParks.wiki. Plans for that resort show above the typical list.
- **Countdown** — the trip countdown, plus **Trip plans** grouped by day.
- **Settings** — family name, trip date (a date field plus month/day/year steppers), parks, seconds per page, autoscroll, fireworks auto-switch, menu-bar auto-hide, park music, and a plan editor. **Save** writes them to `localStorage`. Focusing the name or plan note and pressing OK opens the TV keyboard. Up and Down leave a text field. Done or Enter saves the name and date, or leaves the note and moves to **Add plan**. Left and Right change a plan’s date, time, and place. **Share this setup** shows the full URL and a QR code.

A `name=` or `trip=` link overrides whatever was saved on that TV, then the new values are stored locally so the next visit without the parameters keeps them.

## Fireworks schedule

Showtimes are read from ThemeParks.wiki:

- Happily Ever After — `https://api.themeparks.wiki/v1/entity/22b78ed9-a692-47cb-b6a4-6d1224ff67e3/live`
- Minnie’s Wonderful Christmastime Fireworks — `https://api.themeparks.wiki/v1/entity/bb28947d-a747-44f0-ac71-1fa8188f4cee/live`
- Magic Kingdom’s live feed — `https://api.themeparks.wiki/v1/entity/75ea578a-adc8-4116-a54d-dccb60765ef9/live`, any show whose name contains “fireworks” or “Happily Ever After”

Home and Parks show a line like `Fireworks tonight at 8:00 PM`. About 10 minutes before showtime, if auto-switch is on, a banner slides up: `Happily Ever After starts in 10 min. Press OK to watch.` At showtime the Fireworks screen opens on its own and the sign returns to where it was about 25 minutes later. Leaving that screen yourself cancels the return. `?demo=showtime` holds the 10-minute banner with a sample show (it does not auto-switch) so you can preview it.

## YouTube streams

There is no official 24/7 castle camera. The sign tries Walt Disney World channels from `data/fireworks-channels.json`, most reliable first. The first five are the ones this sign already used. The rest were added after checking each channel’s public Streams tab on 2026-12-13. Disneyland-primary channels are not in the file. Notes in the JSON say what was live and when. The TV shows the channel name above the player.

| Channel | Channel ID |
| --- | --- |
| ResortTV1 | `UCAjpFyA7FCRoGOuj5i4kq9g` |
| Tony o Tower | `UCuQTzvsd_G7BxzISFgB-hxA` |
| GloriaSwansong | `UCvweVVA1L3rFHGhXfDDP6oQ` |
| Oldmandisney | `UCMZD47KpFn2u-jlJEzk8KmQ` |
| Fun to be Free | `UCFVMYZTVSjiJ8MeE3O-igkg` |
| Disney Magic and Mayhem | `UCIJDRyXGSIJCUC-6mUZ3j5g` |
| Steamboat Wesley | `UCy7VgR5SxnqKb63HMCABHXA` |
| RON ON THE GO | `UCStgfMG5QH2mhqBA5btOzOw` |
| Daily FastPass | `UCbcaxxBSf7S9uqF23RajCZQ` |
| GooToYou! | `UCVnDlQUazl0h6EDBYxwBQTA` |
| Park Pass TV | `UCHcEMGhDO5zIhI2mHohIA9g` |
| Ear To Ear Magic | `UCz3IaZoDJghjsWVaZk_XqEQ` |
| Mouse Talk | `UCvbMrky1ATkElpgDlGD2yQQ` |
| In The Park Daze | `UCJT197NMc7xe5NIn6xFaWQw` |
| Marky Mouse | `UCJQmiyRNklxaVOQAkGwuxbw` |
| Disney Parks with Love - Janel | `UCUE2McDzxy_VDCaZDbcjKsw` |
| The Weekly Hop | `UC09Gaey5nbuXghOYPbvFWLQ` |

Without an API key it embeds `https://www.youtube.com/embed/live_stream?channel=ID` through the IFrame Player API, one channel at a time. The player stays visible and at least 760×428 (1280×720 in the single view). Nothing is drawn on top of it. Playback starts muted. **Next channel** skips to the following channel. YouTube errors (including 150 and 101) skip immediately. If the player is still not playing after about 15 seconds, or after a longer wait while it is buffering, the page tries the next channel. The name above the player changes with each try, and stays as the channel name once a stream is playing. If none of them are live it shows **No live stream found yet**, keeps the show time on that card, and tries again every 2 minutes. It does not scrape YouTube and it does not restream.

To change the list, edit `data/fireworks-channels.json`. If that file cannot be read, the sign uses the original five channels hard-coded in `js/app.js`. `channels=` still overrides the list with a comma-separated set of channel IDs.

### YouTube Data API key

`ytkey` is optional. When it is set, the page searches the Data API for a live video on these channels before it tries blind embeds:

1. In Google Cloud, enable **YouTube Data API v3** and create an API key. Restrict the key to that API.
2. Add it only on the TV’s URL: `&ytkey=YOUR_KEY`. It is not written to `localStorage`.
3. For each channel, in the order above, the page calls `search.list` with `type=video` and `eventType=live`. A live title that matches `fireworks`, `happily ever after`, or `magic kingdom` is preferred. Other live videos from the list are kept as backups. The walk stops after six live videos so a busy night does not search every channel. Each search costs about 100 quota units.
4. If a search call fails, that channel falls back to the uploads playlist (`playlistItems`, playlist id `UU` + the rest of the channel id) and `videos.list` with `snippet` and `liveStreamingDetails`.
5. The player then tries those live video ids in order. **Next channel** skips to the next one the search found. If the search finds nothing, or the key is rejected, the page falls back to the `live_stream?channel=` embeds.

`yt=VIDEOID` forces one video and does not walk the channel list.

## Park music

Music is off until someone presses **Music** (or OK on that button). Browsers block autoplay with sound, so the first start has to be a remote press. After that the choice is remembered. If the next visit cannot start audio on its own, the screen says **Press OK to start music**.

The **Music** button cycles Off → Loop'd → Atmospheres → Sorcerer Radio → Off. **−** and **+** on the bar, labeled **Magic Noise Level**, raise and lower the level. The same control is in Settings. Pressing either one shows **Magic Noise Level 60%** (with the current number). The same stations are buttons in Settings. Fireworks pauses every source, including a resort or park loop, and the previous music resumes when you leave that screen.

**Match music to park/resort** is on by default once music is on. On Home it plays the Magic Kingdom area loop from `home` in `data/parks.json` instead of the radio. On the Parks screen the visible 220×220 player switches to that park’s area loop when the park changes (rotation or remote). On the Resort screen it switches to that hotel’s loop. Each of those videos is a long upload. The player does not download it. `start` and `end` in the JSON are a 60-second window (30 to 90, because these files have no chapter markers). YouTube’s player starts at `start`, and when playback reaches `end` the page calls `seekTo(start)` so that minute loops. The same window is not restarted if you stay on that screen. Leaving Home, Parks, or Resort returns to the radio station or your own `musicyt`, which still plays in full. If a place has no verified id, the radio keeps playing. `matchmusic=0` turns matching off. `resortmusic=0` still works and means the same thing. If YouTube will not unmute without another gesture, the screen says **Press OK for home music**, **Press OK for park music**, or **Press OK for resort music**. Fireworks still pauses the player, and the first start is still one OK press.

Headless Chrome often returns YouTube error 150 or 101 for these embeds even when oEmbed says the video allows embedding. The player stays visible and the chip says the browser blocked the loop. A normal TV browser is where playback has to be confirmed.

Radio uses Sorcerer Radio’s public HTTPS streams. Nothing is downloaded into this repo. The default station is **Loop’d** (Disney park area music):

`https://playerservices.streamtheworld.com/api/livestream-redirect/SP_R4852369_SC`

Checked from this environment on 2026-12-13: that URL redirects to `https://*.live.streamtheworld.com` and returns `audio/mpeg` (MP3). The now-playing feed `https://np.tritondigital.com/public/nowplaying?mountName=SP_R4852369` allows cross-origin reads, so the chip can show the track title (for example a park loop name). These alternates use the same kind of HTTPS redirect and also returned MP3:

| Station | What it is | Stream |
| --- | --- | --- |
| Loop'd | Park area music | `https://playerservices.streamtheworld.com/api/livestream-redirect/SP_R4852369_SC` |
| Atmospheres | Park atmosphere beds | `https://playerservices.streamtheworld.com/api/livestream-redirect/SP_R3956612_SC` |
| Sorcerer Radio | Their main Disney music channel | `https://samcloud.spacial.com/api/listen?sid=67046&m=sc&rid=155533&t=ssl` |

Those addresses are the ones published by Sorcerer Radio’s own player at [srsounds.com](https://srsounds.com/wp/). Rope Drop, Seasons, Spa Day, and Mocha are further channels on that same player if you want a custom `musicurl`.

YouTube music is a visible 220×220 player (above the 200×200 minimum). Nothing is drawn on top of it. It is not a hidden audio element. Set `musicyt` to a video id or a playlist id that starts with `PL` for the source used when matching is off, including on Home. That personal video is not cut to 60 seconds.

Park and home loops live in `data/parks.json`. Each id returned HTTP 200 from `https://www.youtube.com/oembed` on 13 December 2026. Home uses the same Main Street loop as Magic Kingdom, checked again the same day: title `Main Street, U.S.A. 4 Hour Music Loop | Disney's Magic Kingdom`, id `iMcJHoTzPN4`.

| Place | Video | Id | Window |
| --- | --- | --- | --- |
| Home | Main Street, U.S.A. 4 Hour Music Loop | `iMcJHoTzPN4` | 30–90 |
| Magic Kingdom | Main Street, U.S.A. 4 Hour Music Loop | `iMcJHoTzPN4` | 30–90 |
| EPCOT | Epcot Entrance and World Celebration Background Music Loop | `r-0Kc_fcrp0` | 30–90 |
| Hollywood Studios | Hollywood Boulevard full source audio loop | `yAJf5UxzWeY` | 30–90 |
| Animal Kingdom | Oasis relaxing scenery and music | `ukrGZ5nBfI0` | 30–90 |

Each resort’s `musicyt` in `data/resorts.json` was checked the same way, and each one loops 30–90 seconds. Titles include Contemporary (`Kkx9y9WbFRU`), Polynesian (`6L_omYO4pHY`), Grand Floridian (`sub5i5FHY_0`), Wilderness Lodge (`_9iBpr11ydA`), Fort Wilderness (`exrwQYV5gCI`), Beach Club (`zvFGN4JHsPw`), Yacht Club (`1ckl6RO97AI`), BoardWalk (`EEY-x8NsksM`), Riviera (`oAvZHUiAGW4`), Caribbean Beach (`q4GQtcvUgfA`), Pop Century (`LW0yJudTQUQ`), Art of Animation (`7sj-QLgGSDA`), Animal Kingdom Lodge (`x5_h08oUWkU`), Coronado Springs (`bC3JTQqaRjY`), All-Star Music (`gtReE4y_tbM`), Port Orleans French Quarter (`vz0TIIqyyzQ`), Port Orleans Riverside (`4EmJ-c6O68Q`), Saratoga Springs (`eAz1wAu-PSU`), and Old Key West (`PGdX_5V68No`).

On park Dining and on the resort restaurant list, the My Disney Experience QR sits in the same box as the sentence “Live reservation availability isn't public. Scan to check times in My Disney Experience.”

## Resort activities

ThemeParks.wiki’s Walt Disney World destination lists parks, attractions, shows, and restaurants. It does not publish hotel recreation calendars. `https://disneyworld.disney.go.com` recreation and resort endpoints either reject a browser origin, require authorization, or are not a public JSON calendar. This page does not scrape those sites and has no backend.

The resort screen therefore uses `data/resorts.json`: a name, how you get to the parks, typical recurring activities, and that hotel’s restaurants. The on-screen line says to check My Disney Experience for today’s times. Live pieces are tonight’s fireworks and park hours from ThemeParks.wiki. Edit the JSON to change the typical list or the restaurants. `resort=` picks the hotel. Resort Day, restaurant, and other plans for that hotel show on this screen.

## Lightning Lane

The Lightning Lane board reads `queue.RETURN_TIME` (Multi Pass) and `queue.PAID_RETURN_TIME` (Single Pass) from each park’s ThemeParks.wiki live feed. A row shows the next return window when `returnStart` / `returnEnd` are set, the state (`AVAILABLE`, `TEMPORARILY_FULL`, `FINISHED`, or whatever else the feed sends), and `price.formatted` on Single Pass when it is present.

Checked against the live API on the evening of 12 December 2026 (Eastern):

| Park | Multi Pass rows | Single Pass rows | What came back |
| --- | --- | --- | --- |
| Magic Kingdom | 17 (9 `AVAILABLE`, 8 `FINISHED`) | 2, both `FINISHED` | Available windows such as Mad Tea Party 9:30–10:30 PM. TRON Lightcycle / Run and Seven Dwarfs Mine Train had prices (`$25.00`, `$18.00`) and `FINISHED` with no window. |
| EPCOT | 11, all `FINISHED` | 1, Guardians of the Galaxy: Cosmic Rewind, `$25.00`, `FINISHED` | The park was closed. No open return window. |
| Hollywood Studios | 13, all `FINISHED` | 1, Star Wars: Rise of the Resistance, `$25.00`, `FINISHED` | Includes a couple of shows that report a return-time queue. |
| Animal Kingdom | 8, all `FINISHED` | 1, Avatar Flight of Passage, `$20.00`, `FINISHED` | The park was closed. |

`state` is `AVAILABLE`, `FINISHED`, or (when the feed sends it) `TEMPORARILY_FULL`. There is no separate slot list beyond the one return window. `ll=1` rotates to this board after the wait-time pages. The Lightning Lane button always opens it.

## Dining

No public feed exposes reservation slot times. ThemeParks.wiki restaurant entities are a name, a parent, and sometimes a live `OPERATING` / `CLOSED` status. None of the park live records included a queue or a reservation time. Disney’s dining availability endpoints are not usable from this page without authorization, and this site does not scrape them.

So the Dining view lists that park’s restaurants from the ThemeParks.wiki children list (table service and quick service together; the API does not label which is which) and shows live open/closed when the live feed has it. A QR code points at Disney’s public dining page for that park. Each resort’s restaurants are a curated list in `data/resorts.json`, with a QR code to [disneyworld.disney.go.com/dining](https://disneyworld.disney.go.com/dining/). The screen says: **Live reservation availability isn't public. Scan to check times in My Disney Experience.**

**Plans** are added in Settings with the remote: date (Left and Right change the day; a date field is there too), time in 5-minute steps with AM/PM or All day, a type (Park Day, Restaurant, Resort Day, Food Plan, Lightning Lane, or Other), an optional place, and a one-line note. Saved plans are a list with Edit and Delete. They are stored as JSON in `localStorage`. Home shows the next plan, with a countdown, and today’s plans. A park screen shows Park Day, Restaurant, and Lightning Lane rows for that park. A resort screen shows that hotel’s plans. The countdown screen lists every plan by day.

The share link puts the list in `plans` as base64url JSON. Older links still load: `plans` with `|` between lines becomes Other plans, and `dining` entries `Time | Restaurant | Park or resort` separated by `;` become Restaurant plans.

## URL parameters

Saved settings include the family name, trip date, resort, plans, park list, rotate seconds, autoscroll, fireworks auto-switch, menu-bar auto-hide, and music. A URL parameter overrides the saved value and is then written to `localStorage`, so the TV keeps it. `demo` is not saved.

| Param | Default | Meaning |
| --- | --- | --- |
| `name` or `family` | empty | Welcome line. Countdown says `Vacation for {name} begins in...`. Empty uses `Your Vacation Begins In...` |
| `trip` | empty | `YYYY-MM-DD` trip date |
| `resort` | `contemporary` | Resort screen hotel. Ids are in `data/resorts.json` |
| `plans` | empty | Trip plans. New links use base64url JSON. Older links can still use `\|` between lines |
| `dining` | empty | Older reservation list, separated by `;`. Each entry is `Time \| Restaurant \| Park or resort`. New links fold these into `plans` |
| `ll` | `0` | `1` rotates the Lightning Lane board in with the wait times |
| `hidebar` | `0` | `1` auto-hides the menu bar after 10 seconds |
| `music` | `off` | `radio`, `youtube`, or `off` |
| `musicurl` | Loop'd stream | Custom HTTPS radio URL |
| `musicyt` | empty | YouTube video id or playlist id (`PL…`) used when matching is off. Home, Parks, and Resort use the JSON loops instead |
| `matchmusic` | `1` | `0` keeps the radio or your own YouTube id instead of switching with the park or resort. `resortmusic=0` is the same switch |
| `vol` | `40` | Magic Noise Level, 0–100. The parameter name stays `vol` |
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
| `channels` | `data/fireworks-channels.json` | Comma-separated channel IDs to try, in order |
| `demo` | empty | `showtime` holds the 10-minute pre-show banner for a preview |

Example for a signage URL:

```text
https://ntbonner.github.io/Disney-Wait-Screens/?name=The%20Bonners&trip=2026-12-20&parks=mk,epcot&rotate=30&fwauto=1
```

## Files

- `index.html` — page structure
- `css/app.css` — layout, at a 1920×1080 stage scaled to the TV
- `js/app.js` — data, screens, remote focus, fireworks player, music
- `js/qrcode.js` — MIT-licensed QR generator (Kazuhiko Arase) for the share code
- `data/resorts.json` — typical resort activities, restaurants, and each hotel’s music loop
- `data/parks.json` — area-music loop for each theme park
- `data/fireworks-channels.json` — Walt Disney World live channels, in the order the Fireworks screen tries them
- `.nojekyll` — so GitHub Pages serves the files as they are

The board reloads once a day around 4:00 in the sign’s time zone to clear a player that has been up all night.

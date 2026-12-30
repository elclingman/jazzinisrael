# Jazz in Israel: style guide

For Lawrence, Claude (design) and Muse (shows and social). Read this before designing anything.
The site itself (`index.html`, `styles.css`, `app.js`) is the source for part 1. The social posts in part 2 are drawn by
`social/make_post.py` from `social/templates.json`. If a number here and in those files ever differ, the files win; fix this page.

**In one line:** a cream page, navy ink, and one flat color per place. The color does the decorating, so everything else stays quiet.

## Lawrence's rules

1. Simple over busy. If something can go, take it out.
2. As few words as possible on an image. Details go in the caption.
3. Never crop a face or the text on a poster. Pictures are always shown whole.
4. No cheesy illustrations: no drawn instruments, notes, clip art or made-up scenes. No picture is better than a generic one.
5. Never put text, a logo or a color wash on top of someone's photo or poster.

---

# Part 1: the site

## Palette

| Name | Hex | Used for |
|---|---|---|
| Paper | `#faf1e0` | page background, text on navy and teal |
| Navy | `#161a25` | text, top bar, header, footer, chosen buttons |
| Gold | `#d98a2b` | **Jerusalem** |
| Teal | `#2a5357` | **Tel Aviv** |
| Coral | `#e2644d` | **festivals, and everywhere outside the two cities** |
| Bright gold | `#ecb244` | small accents on navy only: "in" and the dot in the logo, links, the 6px line under the header |
| Field | `#fffaf0` | menus and input boxes |
| Hover | `#f1e4cb` | a menu row under the pointer |
| Soft | `#6a6356` | quiet text on paper, such as "Updated today" |
| Red | `#d24a33` | focus outline only |

### Color means place

| Place | Background | Text | Contrast |
|---|---|---|---|
| Jerusalem | gold `#d98a2b` | navy `#161a25` | 6.3 : 1 |
| Tel Aviv | teal `#2a5357` | paper `#faf1e0` | 7.6 : 1 |
| Festival, or elsewhere in Israel | coral `#e2644d` | navy `#161a25` | 5.1 : 1 |

- Never use gold, teal or coral as decoration. If it's gold, it's Jerusalem.
- A festival is coral wherever it happens. On the site a card follows its city, so a festival show in Tel Aviv is teal there and coral on Instagram.
- Text on gold and coral is always navy, never paper. Bright gold never goes on paper.
- Flat colors only: no gradients, tints, shadows or outlines on cards. The one gradient on the site darkens the header art behind the headline.
- No Spotify green. A listening link looks like any other button.

## Type

| Font | Role | Site size (phone / computer) |
|---|---|---|
| **Newsreader** 500 | headline | 14.6vw, 50 to 84px / 7.6vw, 60 to 116px. Line height .95, spacing -.035em |
| **Newsreader** 600 | dates | 28px / 3.4vw, up to 40px. Spacing -.025em |
| **Newsreader** 700 | logo | 24px / 27px. Spacing -.025em |
| **Josefin Sans** 600 | time and show name on cards | 19px / 20.5px. Spacing -.02em |
| **DM Sans** 400 italic | venue line on cards | 13.5px / 14px |
| **Jost** 400, 500 | everything else | 17px body, 15px smallest |
| **Frank Ruhl Libre** 500 | Hebrew headline and dates | follows Newsreader |
| **Assistant** 400, 600 | Hebrew everywhere else | follows Josefin Sans and Jost |

- Serif for the headline, dates and logo. Sans serif for shows.
- The show name is upright and the venue is italic. Hebrew has no italic: the venue is lighter instead.
- Sentence case. No all caps, no gold or italic words inside a headline.
- Josefin Sans sits high in its line, so cards add `.12em` padding on top to center it.

**Logo:** `jazzinisrael.` in Newsreader 700, with "in" and the dot in bright gold `#ecb244` on navy. On any other color it is one color. Always lowercase, always with the dot.

## Spacing and shape

| | Phone | Computer |
|---|---|---|
| Side margin | 5vw, at least 18px | 5vw, up to 72px |
| Content width | full | 1080px |
| Card height, closed | 70px | 76px |
| Card padding | 7px 14px 7px 12px | 8px 14px |
| Time column | 56px | 60px |
| Gap between cards | 6px | 8px, two columns |
| Space above a date | 28px | 36px |

Corners: cards 14px, menus 10px, open menu 12px, posters 8px, round buttons 22px. Anything you tap is at least 44px high.
Lines: 6px bright gold under the header and above the footer, 3px navy under the place buttons, 2px on menus.

## Patterns

- **Show card.** Time on the left, name and venue in the middle, plus on the right, on the flat place color. One line for the name on phones, two on computers. Tap to open: poster first, then About, Venue, Info, Cost, Listen, Links under a 2px line.
- **Names.** Short on the card ("Sol Monk"), full title inside. Venue and city each said once ("Jazz Kissa, Tel Aviv").
- **Place buttons.** Raised, with a 2px navy edge and a 4px navy base. The chosen one is pushed in and turns navy. "All" comes first. They are also the color key.
- **Browse by.** One underlined link that opens three menus: Venue, Musician, Date. A chosen menu turns navy and shows the choice.
- **Link buttons inside a card.** Paper background, navy text, 22px corners.
- **Hebrew** (`?lang=he`). The whole page runs right to left and the header art is mirrored. Times, the logo and @names stay left to right.
- The header art (`assets/jazz-art.webp`) belongs to the site header. Don't reuse it on posts.

## Voice

A friend who knows the scene. Plain and short, no hype, no "don't miss" or "unforgettable".
Say what it is, where and when. Credit: "curated by @elclingman". Never show visitors where a listing came from.

---

# Part 2: Instagram posts, @jazzinisrael

Every post is a site card made big: one flat place color, the same fonts, the same order of information.

## Making a post

Python 3.9+ and Pillow (`pip install pillow`) are all it needs. The fonts are in `social/fonts`.

```bash
python3 social/make_post.py artist  --id EVENT_ID
python3 social/make_post.py venue   --venue "Jazz Kissa"
python3 social/make_post.py tonight
python3 social/make_post.py weekend
python3 social/make_post.py sacred  --id EVENT_ID
python3 social/make_post.py listen  --id EVENT_ID
python3 social/make_post.py tag
```

| Option | Does |
|---|---|
| `--size 4x5` / `1x1` / `both` | 1080 x 1350 (default), 1080 x 1080, or both |
| `--lang he` | the Hebrew version |
| `--image FILE_OR_LINK` | uses this picture instead of the one in `events.json` |
| `--no-image` | draws the version without a picture |
| `--ids a,b,c` | tonight and weekend: exactly these shows, in this order (first 5, or 4 on a 1x1) |
| `--date 2026-12-31` | pretend today is this day |
| `--out FOLDER` | where to save (default `social/out`, which git ignores) |

`EVENT_ID` is `events[].id` in `data/events.json`. The script reads names, corrections, hidden posters and Hebrew from `data/` exactly
as the site does, and it never changes those files. **Use the script; don't redraw the posts by hand or with an image generator.**
Examples of every template are in `social/examples`; `social/index.html` shows them all on one page.

## Canvas

| | 4x5 (use this one) | 1x1 |
|---|---|---|
| Size | 1080 x 1350 | 1080 x 1080 |
| Side margins | 64 | 144 |
| Top and bottom margins | 64 | 72 |
| Space for content | 952 x 1222 | 792 x 936 |

The profile grid shows the middle 3:4 of every post, so it hides 34px on each side of a 4x5 and 135px on each side of a 1x1.
The margins keep everything inside that. Don't mix the two sizes in one carousel.

All measures below are in pixels of the final image. Letter spacing is a share of the font size.

## On every post

| Part | Font | Size | Spacing | Where |
|---|---|---|---|---|
| Logo `jazzinisrael.` | Newsreader 700 | 34 | -.025em | bottom right, baseline on the bottom margin |
| Venue, city | DM Sans 400 italic | 38, down to 30 | 0 | bottom left, same baseline |
| Date and time, `Thu 31 Dec, 21:00` | Josefin Sans 600 | 40 | -.02em | |

In Hebrew, left and right swap. Text that doesn't fit takes the next smaller size in its list; only after the smallest is it cut with "…".
If that happens to a name, add a shorter one to `data/short-titles.json` instead of posting it.

## Pictures

- Shown whole, never cropped, never covered. Scaled to the largest size that fits its space, centered across, square corners.
- The place color fills whatever is left around it. Don't blur or stretch the picture to fill the space.
- At least 600px wide, and never enlarged more than 1.6 times. Smaller, missing or expired: the script draws the version without a picture.
- It must be this show's own poster, or a photo of this artist or venue. Check it by eye every time.
- Use pictures the artist or venue published to promote the show, and tag them in the post and the caption. If anyone asks, take it down.

## 1. Artist feature: `artist`

Background: the place color. Text: that color's text.

| Part | With a picture | Without |
|---|---|---|
| Picture | top margin down to 48 above the date | |
| Date and time | 30 above the name | top left |
| Name, Josefin Sans 600 | 88, 80, 72, 64, 56 or 48, up to 2 lines, line height 1.04, -.02em | 168 down to 72, up to 4 lines, line height 1, -.03em |
| Venue, city | bottom left | bottom left |

## 2. Venue spotlight: `venue`

Background: the city's color.

- Name in Newsreader 500, 176 down to 80, up to 2 lines, line height .95, -.035em, top left. City at the bottom left.
- Without a picture: the next 3 shows as rows 100 high, each with a 3px line on top. Day (`Thu 31`) in a 172-wide column, then the name, Josefin Sans 600 at 40, down to 32.
- With `--image`: the room, shown whole at the top, and the name (112 down to 68) under it. No rows.

## 3. Tonight and weekend: `tonight`, `weekend`

Background: paper. Text: navy.

| Part | Measures |
|---|---|
| "Tonight" / "This weekend" | Newsreader 500, 168 down to 104, one line, -.035em, top left |
| Date | Newsreader 500, 46, soft `#6a6356`, baseline 76 under the headline |
| Cards | 5 on a 4x5, 148 high. 4 on a 1x1, 132 high. Gap 14, corners 28, side padding 30, place color |
| Time | Josefin Sans 600, 42, in a 142-wide column |
| Day (weekend only) | Josefin Sans 600, 30, above the time, which becomes 40 |
| Name / venue | Josefin Sans 600, 44, down to 34 / DM Sans italic, 31, down to 26 |
| "+ 21 more on the site" | DM Sans italic, 34, bottom left |

Weekend means Thursday to Saturday, as on the site. Without `--ids` the script picks shows that have a time, one per venue and act,
taking the days and places in turn. Better: pick the strongest five yourself with `--ids`.

## 4. Sacred and piyut: `sacred`

Background: navy. Text: paper. The quietest post: no ornaments, candles, Stars of David or old-paper textures.

| Part | Measures |
|---|---|
| Place color | a 24 band across the very top |
| Hebrew name | Frank Ruhl Libre 500, 176 down to 76, up to 3 lines, line height 1, right side, top. With a picture: 96 down to 56, up to 2 lines, under it |
| English name | Newsreader 500, 64 down to 40, up to 2 lines, left side |
| Date and time | Josefin Sans 600, 40, bright gold `#ecb244` |
| Logo | paper, with "in" and the dot in bright gold |

Only for shows with `category: "sacred"`. Hebrew appears only if the name is on file (`titleHe` or `data/he.json`), spelled the way
the artist or venue spells it. With no Hebrew on file, the English name takes the large size.

## 5. Listen: `listen`

Background: paper. Text: navy.

| Part | Measures |
|---|---|
| "Listen first" | Newsreader 500, 152 down to 104, top left |
| Picture, or the artist's name | whole picture between headline and card, or Josefin Sans 600, 168 down to 68, up to 3 lines |
| The show | one weekend card, 78 above the bottom margin |
| "On Spotify" | DM Sans italic, 34, bottom left. Words only: no Spotify logo or green |

Works only when `musicians[].spotify` has a checked link. Never use album art as the picture.

## 6. Tag us: `tag`

Background: navy.

| Part | Measures |
|---|---|
| @ | Newsreader 500, 560, bright gold, top left |
| "Playing live? Tag us." | Newsreader 500, 152 down to 104, two lines, line height .98, paper |
| `@jazzinisrael` | Josefin Sans 600, 48, bright gold, bottom left. No logo on this one |

## Captions

1. First line: the act and why it's worth hearing, in one plain sentence. Facts only from `about`, the post or the venue page.
2. Day, time, venue, city, price.
3. "Full calendar at jazzinisrael.com". For a listen post: the artist's name and "on Spotify".
4. Tag the artist and the venue.
5. Three to five hashtags, last.

Write the Hebrew name only as the artist spells it. Always add alt text: "Poster for (act), (venue), (date)".

## Before posting

- [ ] Day, time and venue match the venue's own post, today.
- [ ] The picture is whole, and it's the right show.
- [ ] The color matches the place.
- [ ] No name ends in "…".
- [ ] Artist and venue are tagged.
- [ ] Nothing was added to the image that isn't in the template.

Vary the grid: don't post two of the same template or the same color in a row.

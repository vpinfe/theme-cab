# Cab

A plain cabinet theme for the playfield screen of a three screen cabinet, on a red swirl. The
table's name and authors run across the top, a strip of seven wheels sits to the left of the
playfield picture, and a panel along the bottom shows what the table was built with, its
year, manufacturer, type and themes, and a picture of the cabinet it was made for. On a wide
screen the panel moves to the right edge and the wheels run along the bottom.

![Cab](preview.png)

Requires VPinFE 3.0 or later (`min_vpinfe` in `manifest.json`). This is the 3.0 rebuild of
Cab, so its version is 2.0.0.

## What is here

```
manifest.json         name, version, author, min_vpinfe and the windows the theme draws
options.json          the options a person can change, with their defaults
index_playfield.html  the playfield page
style.css             the look
theme.js              the behavior
locales/en.json       the theme's own words; add <language>.json to translate them
fonts/                Rocket Command Expanded and Rocket Command Gradient, for the name
assets/full-bg.jpg    the red swirl behind the page
assets/manufacturer/  logos for the manufacturers core has none installed for
preview.png           shown in the theme list
```

The page fills whatever screen it is on. The layout switches on the screen's shape: a tall
screen gets the wheels down the left and the panel along the bottom, a wide one gets the
panel down the right and the wheels along the bottom. Most lengths are a fraction of the
smaller side of the screen, so the page looks the same at any size. On a screen too short
or too narrow for seven wheels, the outer ones are cut off and the selection stays in the
middle.

## The two JSON files

JSON cannot carry comments, so what each field does is here.

`manifest.json`

| Field | What it does |
| --- | --- |
| `name`, `version`, `author`, `description` | Shown in the theme list. `version` is the theme's own release number |
| `preview_image` | The screenshot shown in the theme list |
| `type` | `cab`: the theme is made for a cabinet screen |
| `min_vpinfe` | The oldest VPinFE that can run the theme |
| `windows` | The pages the theme draws. Cab draws `playfield` only, so core's backglass and score view pages are used |
| `change_log` | A string, shown as "What's new" to someone installing or updating the theme |

`options.json` declares what a person can change under the theme's settings.

| Key | Type | Default | What it does |
| --- | --- | --- | --- |
| `playfieldVideo` | boolean | off | Plays the table's playfield video in place of its picture, for a table that has one. A table without a video shows its picture |

## The parts of theme.js

`theme.js` has four parts, in this order, each commented:

1. **Options** - read what `options.json` declared from `vpin.themeConfig`.
2. **The selection** - draw the selected table: name, authors, year, type, themes,
   manufacturer logo, the playfield picture or video, the cabinet picture and the tags
   (Fleep, Nfozzy, SSF, FastFlips, LUT, Scorbit under Detected Features; AltSound, AltColor,
   PuP-Pack under Add-ons). A tag the table has is lit green; one it lacks is dark red. A
   name over 16 characters is set smaller. In the collection picker the page shows the
   collection's name, its table count and its picture, and hides what only a table has. A
   fader keeps the picture on screen: a new one loads at the back and fades in over the old
   one, and a later one replaces it, so a slow load for a table no longer selected never
   shows. A picture that fails to load is replaced by "No preview".
3. **The wheel** - seven pictures with the selection in the middle one. A table with no
   wheel picture is named instead. A list shorter than seven shows fewer and keeps the
   selection in the middle.
4. **Messages** - hand every message to core, then redraw.

The manufacturer logo is the one core has installed, then the one in `assets/manufacturer/`,
then the name as text.

## The page

| Element | What it holds |
| --- | --- |
| `#name`, `#authors` | The title and the authors |
| `#wheels` | The wheel strip, drawn by `theme.js` |
| `#art` | The playfield picture or video, drawn by `theme.js` |
| `#features-heading`, `#features` | The "Detected Features" heading (core's own wording) and its tags |
| `#addons` | The Add-ons tags |
| `#year`, `#maker`, `#type`, `#themes` | Year, manufacturer logo or name, type, and themes |
| `#cab` | The picture of the cabinet the table was made for |
| `#empty` | "No tables found", shown when the list is empty |

The page's outermost element carries `vpinfe-upright`, so core can turn the whole page for a
cabinet screen mounted on its side. The stage is styled by class, not by id, so the rules in
`vpinfe-style.css` that size it for a turned screen still win.

The playfield picture is turned a quarter when its shape is the wrong way round for the
screen. Core measures it and sets `data-vpinfe-turned` and `--vpinfe-playfield-media-rotation`
through `vpin.applyPlayfieldMediaRotation`; `style.css` fits the turned picture to its frame.

## What core does, so this theme does not

| Core handles | The theme's part |
| --- | --- |
| Keys, buttons and the remote: stepping, paging, the menu and the collection picker | Launch on `select` |
| Moving the selection and wrapping around the list | Draw the selected table (`activeList().current`) and the wheels around it (`indexAfter`) |
| Choosing the table's media and its fallbacks | Ask for the wheel, the cabinet picture and the playfield picture or video by name. The playfield is drawn by the theme, not by a `data-vpin-media` element, because the theme fades one picture into the next and the option decides picture or video; it falls back from the playfield picture to the full single screen one |
| Audio for the selected table | Nothing |
| Preloading the neighbors | Nothing |
| Turning the page for a sideways cabinet screen | `vpinfe-upright` on the stage |
| The loading indicator while a table starts | Restyle `.vpinfe-launch-spinner` |
| Attract mode | Nothing |
| The backglass and score view pages | Nothing: Cab ships none, so core's are used |

## Opt-outs

Cab uses none. There is no `config.json`.

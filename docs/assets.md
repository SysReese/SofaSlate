# Asset generation

The app includes all runtime JPEGs, thumbnails, registered material fields, public fonts and icons. A clone can preview the current app without the original Downloads folder or any generation step. Keep photo and icon credits and third-party licences with the assets. The private Pangram overlay is described in [development](development.md).

## Current List and Dock materials

The 0.6.5 runtime uses twelve Norwegian photographs. Each has a background, a thumbnail, a small panel backdrop and four full-stage material JPEGs. The runtime never generates blur or reads photo pixels. Generate selected materials with:

```sh
node scripts/build-materials.mjs geiranger,segla,jotunheimen
```

Omit the argument to regenerate every catalogue entry. Output goes to ignored `.local/materials/builder/`. Review it, then copy `*-panel.jpg` to `app/assets/wallpapers/` and the other four JPEGs to `app/assets/materials/`.

- `field-blur`: 28px blur, saturation .92, mirrored edge padding and highlight soft clipping.
- `field-frost`: the same registered crop with 42px blur.
- `field-clear`: 2px blur and saturation 1.06, with no baked veil.
- `study-soft`: the retained name for the reviewed Dock Soft recipe, including the lower scrim, 14px blur and compressed local variation. The original nine preserve their calibrated tint. New photos use a bounded tint selected from the dock band.

All fields use the bundled 1920 x 1080 crop. The small panel backdrop comes from that same Frost field. Norwegian backgrounds use baseline RGB JPEG at quality 92 with full chroma; thumbnails use quality 87. Crops are centred except Segla, which uses vertical centring 0.35 to retain the mountain peak. Their originals remain unchanged.

`app/assets/wallpapers/catalog.js` stores names and surface parameters; `app/assets/adaptive-ink.js` stores offline colour choices. New photographs need a rendered review of their List, Dock, clock, controls and all three materials before their metadata is accepted. An average image colour alone does not establish readable text.

## Icon metrics

`node scripts/build-icon-metrics.mjs` measures the SVGs in an aspect-preserved 240px viewport, matching the CSS mask renderer. Output is ignored `.local/materials/metrics.js`; review before copying it into `app/assets/icons/metrics.js`. The TV reads these bounds and does not scan icon pixels.

## New or replacement photographs

Full-size original photographs are local inputs and are not required for glass regeneration: the bundled 1920px JPEGs are the rendering inputs. To recreate the Norwegian JPEGs/thumbnails with Python and Pillow:

```sh
python3 scripts/prepare-norway-wallpapers.py /path/to/originals
```

Use `<id>-original.jpg` filenames and the original downloads recorded in `SOURCES.json`. The generator verifies their hashes before writing `.local/materials/norway-wallpapers/`. Pillow is a development dependency only. The older `prepare-wallpapers.py` remains a historical recipe for the replaced fifteen-photo collection and is not the current generator.

For another photo, add its source/credit and verified location to `SOURCES.json`, prepare its background and thumbnail, add the gallery entry in `catalog.js`, generate the four registered materials and panel backdrop, then measure and review its foreground metadata. The location caption follows the displayed photo and is hidden on flat backgrounds. Keep the crop identical across all assets. Run source and browser checks before packaging.

## Themes

Each gallery entry carries a `theme` value. The twelve Norwegian photographs are `fjord`; the ten added in 1.2.0 cover `nature`, `city`, `neon`, `animals`, `cars`, `sky` and `minimal`. The setup wizard groups the gallery by this field, so a new theme needs at least one entry in `catalog.js` and `SOURCES.json`, and a name and note in the wizard's `SETUP_THEMES` list.

The new photographs were cropped to 1920 x 1080 at quality 92 from 3840-pixel originals, then run through `node scripts/build-materials.mjs` with the same recipe as the Norwegian set. Their `Soft`, `Frost` and `Clear tint` materials still need a per-photo visual review on the TV before a release claims them; the browser checks only prove that every registered file loads.

Source pages and licence observations are recorded in [asset sources](asset-sources.md).

## Optional live winter scenes

`app/assets/live/library/` contains eleven real videos, their matching posters and thumbnails. `catalog.js` defines the UI library; `SOURCES.json` and `CREDITS.md` retain titles, authors, source pages, licence URLs, source/output checksums and modifications. Each adapted clip and poster keeps the source licence (CC0, CC BY or CC BY-SA), separately from the application licence. Do not claim the recorded locations are Norway; only verified source locations are shown. The replaced generated artwork is retained in the private 0.8.0 backup, not the package.

`app/live.js` uses a single silent HTML5 video element, released when Home is covered or left. Clips are H.264 Main, level 4.1, YUV420p, 30 fps and at most 1920 by 1080, with no audio track. A 0.7-second crossfade joins the end to the beginning offline. There is no runtime media network access, canvas animation, pixel analysis or live filter. Live scenes use dark translucent control backings; returning to a photo restores the retained material. Review actual playback, looping, bright scenes, Home and the Settings preview on both viewport sizes.

To regenerate assets, download the exact originals listed in `SOURCES.json` as `<id>-original.webm` or `<id>-original.mp4`, then use `python3 scripts/prepare-live-library.py /path/to/originals --ffmpeg /path/to/ffmpeg`. Source hashes are verified. Output is staged in ignored `.local/materials/live-library/`; inspect it and update output hashes before replacing the bundled files. FFmpeg is a development tool, not bundled on the TV.

# Third-party notices

The root MIT licence covers CleanFrame's original code and documentation. Third-party material retains the terms below. Keep these notices and the adjacent licence texts when sharing source or a build.

## Fonts

| Material | Terms and source record |
| --- | --- |
| Manrope | SIL Open Font License 1.1; `app/assets/manrope-OFL.txt` |
| Geist and Newsreader | SIL Open Font License 1.1; licences beside the files in `app/assets/fonts/`, with exact sources and hashes in `app/assets/fonts/SOURCES.json` |
| Optional PP Neue Montreal, PP Mori and PP Pangram Sans | Proprietary. Binaries stay in ignored `.local/` storage and are excluded from Git and public exports. The optional local overlay requires the user's own permission to use and embed those files. |

The public app uses Manrope, Geist and Newsreader. A personal widget containing proprietary fonts must stay private. See [Pangram's licensing information](https://pangrampangram.com/pages/eula).

## Icons and trademarks

| Material | Provenance and terms |
| --- | --- |
| Simple Icons service marks | CC0; exact revisions and adaptations in `app/assets/icons/SOURCES.json` and `ADDITIONAL-SOURCES.json`. The CC0 text is retained beside the icons. |
| Disney+, ABC and SBS marks | [Custom Brand Icons](https://github.com/elax46/custom-brand-icons), MIT. The retained licence is `app/assets/icons/CUSTOM-BRAND-ICONS-LICENSE.txt`. ABC and SBS sources were replaced during the public-source review. Exact revisions, source files and extraction/recolour notes are in `SOURCES.json`. |
| StashZen mark | Unmodified transparent `icon.png` from the [StashZen v0.45.0 widget](https://github.com/Stashified/StashZen/releases/tag/v0.45.0). MIT, retained in `app/assets/icons/STASHZEN-LICENSE.txt`. |
| Art, apps, settings and home outlines | Original CleanFrame drawings, covered by the project's MIT licence. |

Brand marks identify services. Their owners retain trademark rights; this project claims no endorsement or affiliation. The older Australian TV icon archive's GPL text is retained for historical provenance only; no current icon uses that archive.

## Photographs and derived materials

The twelve Norwegian photo pages were individually checked on 22 October 2026. Each displayed its credited author and free use under the [Unsplash License](https://unsplash.com/license). The [asset source register](docs/asset-sources.md) links every page. Runtime paths are in `app/assets/wallpapers/SOURCES.json`.

Ten theme photographs were added on 7 December 2026: Nature (two), City lights (two), Neon nights (two), Animals, Cars, Night sky and Minimal. Each page was checked the same day for the credited author, free use under the Unsplash License, and a source image of at least 3000 pixels wide. Previews from the paid Unsplash collections were rejected. Their author, page, download and licence links are in `SOURCES.json` beside the files, and the app shows the location caption and credit path for each.

Photographers retain their rights. Wallpapers, thumbnails, panel backgrounds and material fields derive from the credited photographs and retain their terms. The Unsplash licence permits copying, modification and distribution subject to its restrictions, including on selling unmodified images and building a competing image service.

## Winter video library

Six real filmed clips replace the generated winter artwork. [Library credits](app/assets/live/CREDITS.md) and `app/assets/live/SOURCES.json` contain source pages, authors, licence URLs and modifications, checked on 14 November 2026. Snowfall in pines (Coverr/Pexels) and Above the winter forest (Beta Films/ISO Republic) are CC0; Snowy woodland and Winter sunset (Lukas Beck) are CC BY 4.0; Log fireplace (Larvis) is CC BY-SA 4.0; Evening campfire (Virginia State Parks) is CC BY 2.0. The trimmed, resized, muted, looped clips and extracted stills retain those respective licences, including share-alike for the fireplace adaptation. They are separate works from the application code and are not relicensed under its MIT licence. Credits and licence URLs are also shown in Settings. Retain this register with any redistribution.

The 1.0 additions were checked on 23 November 2026: Snowy mountain cabin is Dareful's “Remote Snowy Cabin in Rocky Mountains 4k”, CC BY 4.0; Rain on the window (Jeffrey Betts), Icy woodland stream (Free Nature Stock) and Rain after dark (DistillVideos), from ISO Republic, are CC0 1.0; Lightning over the forest (Pixabay/Pexels) is marked CC0 by its source page. Their source links, download hashes, trim/crop details and licences are retained in the same library register. No Norwegian filming location is claimed for these clips.

## Weather and locations

Current conditions are provided by [Open-Meteo](https://open-meteo.com/), and location data by [GeoNames](https://www.geonames.org/) through the Open-Meteo geocoding API. API data are licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); see [Open-Meteo's licence](https://open-meteo.com/en/licence). The UI rounds temperatures to whole Celsius degrees and groups weather codes into short descriptions. Attribution is displayed beside weather data and in settings. No provider source code or icon font is bundled.

## Development dependencies and exports

Development dependencies retain the licences in their npm packages. They are not copied into the TV JavaScript runtime.

`npm run export:public` excludes private fonts and includes this notice and the root MIT licence. Preserve the included font and icon licence texts. Review [public release preparation](docs/public-release.md) before publishing a repository or download.

# Acoustic Conditions Forecast

Plan outdoor recordings by comparing three upcoming recording periods. Each card gives a score out of 10, a description such as **Calm and quiet** or **Wind and precipitation**, and an hourly chart and table. Higher scores indicate less expected interference from the sources included in the score.

## Nocturnal flight call recording

Originally developed for recording nocturnal flight calls (NFCs) of migrating birds, the app can also help field recordists listening for other faint sounds. Astronomical night remains the default. For migration forecasts, see [BirdCast](https://birdcast.org/migration-tools/migration-forecast-maps/). A noisy night can still be worth recording.

## Get started

Open `index.html` or run `python3 -m http.server 8000` and visit http://localhost:8000. No build or installation is required. Static hosting works, including GitHub Pages.

1. Check the site. The app uses your last selected saved site or tries an approximate location from your internet connection. If that fails, choose a site or try the labeled example.
2. Open **Change site** to select saved coordinates or choose **New site**. Use the map, enter coordinates, or request device location. Leave the time zone on **auto** to follow the site.
3. Choose your recording period, vegetation, expected insect sounds and units. If insects are the subject of your recording, choose **Ignore insect sounds when scoring**. Site settings also apply to past dates.
4. Choose **Remember site on this device** to store coordinates and settings in this browser. To change a saved site permanently, choose **Save changes to site**. Use **Forget site** to remove it. Choose **Update forecast** to recalculate after edits.

Internet access is required. IP location uses api.country.is. Forecasts send coordinates to Open-Meteo, sunrise-sunset.org for solar periods, and FCC or OpenStreetMap place services. Map tiles use CARTO and OpenStreetMap. Optional roads and airports use map queries and provide context only. Device location requires browser permission. Downloads can identify sensitive recording locations.

## Read the forecast

Astronomical night runs from astronomical dusk through astronomical dawn. Other choices include sunset to sunrise, dawn (the sunrise hour and adjacent hours), daytime, full calendar days and custom local hours. Custom periods cross midnight if the last hour is earlier than the first. Both displayed hours are included. Solar boundaries round down to the hour. Approximate solar times are marked. A period already underway includes only remaining timestamps.

The chart runs from left to right. A dashed outline indicates missing data. Expand **Hourly conditions** for exact values. Download the report for a breakdown of deductions. Comparisons treat half-point differences as similar. A trend appears when the average scores of the two halves differ by at least one point over four or more hours.

| Score | Rating |
| --- | --- |
| 9–10 | Excellent |
| 7–8.5 | Good |
| 5–6.5 | Fair |
| 3–4.5 | Poor |
| 0–2.5 | Very poor |

Each hour starts at 10. Wind and gusts together can cost up to 7 points, precipitation up to 7, wind-driven leaf rustle up to 1 and insects up to 3. Scores stop at zero. The app rounds the mean of raw hourly scores to the nearest half point. A missing wind, gust or precipitation estimate prevents a period rating. Microphone height is optional metadata.

The score is an **unvalidated planning heuristic**. It does not measure sound levels, predict animal activity or estimate detection probability. It assumes wind, precipitation and rustling leaves can mask your target. See [the model and validation notes](acoustic-model.md).

## History and downloads

Forecasts can display while historical weather and optional context load. TXT and JSON include results available at download time. Historical CSV and JSON use completed periods with start dates in the selected range (up to 366 dates). JSON always includes hourly data. Machine-readable wind speeds use m/s and precipitation uses mm regardless of display preferences.

Past weather is modeled. Vegetation and insect settings reflect your current choices. Completed-night precipitation retains the separate 18:00–06:00 local estimate shared with NFC Tools. See [the precipitation contract](rainfall-contract.md).

## Development

Run `node --test tests/*.test.cjs`. The [altitude and refraction study](research/experimental-v3.1/README.md) and [conditional absorption study](research/conditional-v3.2/README.md) remain archived outside the active app.

[MIT license](LICENSE)

# Recording-noise score v5.0

## Scope and evidence

Version 5 retains the numerical weights of version 4 and applies the same scoring rules to selectable recording periods.

Wind can create microphone noise, and sufficiently strong wind noise can cause clipping that affects higher-frequency sounds ([Wildlife Acoustics SM5 documentation](https://answers.wildlifeacoustics.com/r/en-US/Song-Meter-SM5-User-Guide/Left-and-Right-Acoustic-High-Pass-Filter)). Rain and insect choruses can interfere with bird recordings ([primary research: Automatic Rain and Cicada Chorus Filtering of Bird Acoustic Data](https://arxiv.org/abs/1804.05502)). Moving leaves can add sound near the microphone. These mechanisms justify retaining noise factors; **the cited evidence does not validate this application's thresholds, weights or labels**.

This is a heuristic index of possible masking conditions, not a measured signal-to-noise ratio, audibility probability, predicted number of detections, or calibrated recording-quality model. Wind shelter, windscreen performance, microphone response, insect frequency overlap, source distance and strength are unknown. The same weather can produce different recordings at different sites. Low scores do not mean recordings are unusable.

## Exact rules

`recording-score.js` implements linear interpolation between the following knots, holding the final deduction above the last knot. All speeds refer to model wind at 10 m above ground, with no microphone-height extrapolation.

| Factor | Input → deduction (points) |
| --- | --- |
| Sustained wind (m/s) | 0→0, 1→0, 3→1, 5→2.5, 8→5, 12→7 |
| Gust (m/s) | 0→0, 3→0, 6→1, 10→2.5, 15→5, 20→7 |
| Precipitation (mm in preceding hour) | 0→0, 0.1→0.5, 0.5→2, 1→3.5, 2.5→5.5, 5→7 |
| Insect setting | ignore or low→0, moderate→1.5, heavy→3 |

The wind deduction is the **maximum** of sustained-wind and gust deductions, not their sum. Leaf rustle adds 0 / 0.25 / 0.6 / 1 point for open / light / moderate / heavy foliage, multiplied by wind activation. Activation uses the maximum of sustained wind and half the gust speed: zero at or below 1 m/s, increasing linearly to one at 5 m/s. This is a planning rule, not a vegetation sound-level model. Insects are user input, not a forecast of insect activity.

Each hourly score is `max(0, 10 − wind − precipitation − leaves − insects)`. Maximum deductions sum to more than 10 because more than one source can independently obscure sounds. A dry but severely windy hour and a calm but heavily wet hour can each be Poor without needing unrelated atmospheric penalties.

The period score averages raw hourly values, then rounds to the nearest 0.5. Labels use the rounded score. Excellent begins at 9, Good at 7, Fair at 5 and Poor at 3. Lower scores are Very poor. Mean deductions may differ from the displayed score change because of hourly flooring and rounding.

The outlook names the two largest mean deductions reaching 0.25 points. Wind and precipitation use light below 1, strong or heavy from 4 and an unqualified label in between. Below the display threshold, “Calm and quiet” describes only included factors. It cannot establish that a site is silent.

## Missing data and timing

Missing, non-finite or negative wind, gust or precipitation prevents an hourly score. Each period includes both endpoint timestamps. Missing and duplicate local timestamps count as unavailable, including at the edges. A partial forecast starts at the first hourly timestamp at or after the request time. Precipitation at that timestamp may include elapsed minutes. Weather timestamps use local wall time, so clock changes can limit coverage. The separate overnight precipitation contract resolves UTC intervals independently.

When solar events are unavailable, the affected boundary uses a local fallback hour. Astronomical dusk and dawn use 20:00 and 05:00. Sunrise and sunset use 06:00 and 18:00. The interface and exports flag approximations. Custom hours avoid solar lookups.

Precipitation is water equivalent over the preceding hour; wind is timestamp-based. Total precipitation does not identify phase: snowfall and rainfall can produce different recording interference. Its score is a potential-noise proxy, not predicted tapping loudness. The separate completed-night 18:00–06:00 precipitation estimate is unchanged and is not silently substituted for hourly score inputs.

Historical values are modeled weather. Current user-selected foliage and insects apply to historical exports too; they are not reconstructed historical observations. Microphone height is metadata only. Optional roads and airports are factual map context, never scored.

## Removed factors and archived work

No standalone temperature, humidity, pressure, cloud or visibility metric remains in the score. No conditional dB coefficient is presented as a clarity score or path loss. No bird height/distance, sound bending, best window or identification-detail prediction is made.

The experimental v3.1 model and conditional v3.2 calculations remain separately archived, with no active script import. They can support future work once flight-altitude data and recording validation become available.

## Export contract

Version 5 keeps the existing night-based JSON field names for all recording periods. Each period includes the selected period settings, partial and approximate flags, coverage, hourly inputs, ratings and deductions. The dynamic description is available as `rating.outlook` and in the legacy `top_issue` field. CSV summaries also include both names. Missing scores are null in JSON, blank in CSV and unavailable in the interface and text report.

## Field validation plan

Before changing weights, pair archived forecasts with recordings from multiple sites and seasons. Save the original forecast before recording, including local settings, timestamps and equipment. Have listeners rate masking in matched hourly clips without seeing scores. Record wind, precipitation, vegetation, insects and unrelated noise separately. Distinguish an absent target from a masked one.

Compare the ordering of scores with listener ratings, including disagreement among listeners. Report sample counts and errors by site and source. Reserve whole sites or dates for testing any proposed changes. No paired field data or validation results are included here.

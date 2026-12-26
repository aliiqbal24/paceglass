# Paceglass

**Is my Tari node catching up?** A single local height can’t tell you. Paceglass plots the distance to the moving tip, flags a flat run and turns the trend into a small support card you can share.

[Open Paceglass](https://aliiqbal24.github.io/paceglass/) · [Replay the stall](https://aliiqbal24.github.io/paceglass/#gap1-BE-0.1800.0_60.1650.1_120.1502.2_180.1340.3_240.1195.4_300.1043.5_360.1044.6_420.1045.7) · [28-second tour](https://aliiqbal24.github.io/paceglass/demo.html) · [Transcript](Transcript.md)

For offline use, download the repository and open `web/index.html` in a recent browser. There is no build step or sign-in. The calculator runs offline. To host a copy, serve the contents of `web/` from any static host.

![Example of a stall in a simulated session](example.png)

## Take a reading

1. In Tari Universe, look under **Settings → Connections → Local node sync**. While a local node is syncing it may show a pair such as `80410 / 80600`. Remote node mode, startup and completed sync may not show this pair. The displayed stage matters. See Universe’s [Connections view](https://github.com/tari-project/universe/blob/v1.6.24/src/containers/floating/Settings/sections/connections/ConnectionsSettings.tsx) and [height display](https://github.com/tari-project/universe/blob/v1.6.24/src/components/sync/LocalNodeSync.tsx) for version 1.6.24.
2. In Paceglass, choose **New session**, then select Block or Header. Add an optional release number to help compare runs. Only enter numeric heights. Never paste a wallet address, seed phrase, logs or credentials.
3. Record at least three readings over 30 seconds or more. Try a minute between samples. Start again if the stage changes. Keep your device awake and the tab open while measuring.
4. When an estimate appears, you can **Pin pace** and start a second session. Comparison requires the same stage. No two environments are identical, so a different pace alone does not establish a release regression.
5. Export a PNG or copy a summary. Check it before sharing. Each includes the stage, any release you supplied, relative timing and gap information. Original local and tip heights, absolute times and machine details are excluded.

## Let someone step through a stall

Choose **Make a replay link** after two or more readings. **Try it first** opens a separate tab. Press **Play changes** or focus the slider and use the arrow keys. At sample six of the stalled example, you see a 6–7 minute estimate. At sample eight, local progress has stopped and the estimate disappears.

A link contains the last twelve readings at most. The part after `#` records the stage, an example flag, elapsed seconds, gaps and tip changes. The player derives local changes. There is no upload of readings to a server. The copied link points to the hosted player even when made offline. A browser can keep the link in history, sync it across devices or hand it to an extension. Anyone who gets the link can read and change it. Someone who knows the network tip at that time may be able to infer the original heights. Treat it as public. Use the PNG or keep your observations local if in doubt.

## Try a known example

Select **New session** and then **Paste a series**. Each line is an elapsed second and a local/tip pair. These are invented readings.

```
0, 80410 / 80600
60, 80470 / 80601
120, 80530 / 80602
```

The local height advanced 120 while the tip gained 2. The gap fell by 118 in two minutes, a net 59 blocks per minute. There are 72 left. Add the next two rows to the same series and paste it again. The chart levels off and the time estimate disappears.

```
180, 80530 / 80603
240, 80530 / 80604
```

## What the estimate means

The rate is the median of every pairwise closing speed over the most recent six readings or fewer. The time band divides the latest gap by the high and low quartile speeds and rounds outward. A height decrease starts a fresh analysis segment. Flat local height across three points, a non-closing gap over the last two intervals or an unstable rate suppresses the projection. This is an empirical pace range for the current stage. It gives no assurance about node health, network conditions or future completion time.

The example scenarios and version comparisons use synthetic readings. No live node, funds or wallet are involved. This is an independent community project.

## Data and tests

Manual sessions and pins live in memory. Reload to discard them. Reloading a replay link restores that replay. The optional **Refresh** button fetches the [latest public release metadata](https://api.github.com/repos/tari-project/universe/releases/latest) directly from GitHub. GitHub receives an ordinary web request, including a network address. The request contains no readings. The default bundled release is [v1.6.24, December 9](https://github.com/tari-project/universe/releases/tag/v1.6.24).

Run the dependency-free test suite with Node.js 22 or newer.

```sh
node --test test/*.cjs
```

The suite includes 1,000 deterministic trajectories, 1,000 replay round trips, uneven sample times, stalls, counter resets, malformed input and privacy checks. It tests the estimator against known inputs. These checks do not validate arrival predictions on a real node.

Paceglass is MIT licensed. Space Grotesk is bundled under the [SIL Open Font License](web/fonts/OFL-SpaceGrotesk.txt).

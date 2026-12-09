# Alpha 6.2 Portable Playtest — Platform Status

## Runs now from the portable HTML
The file `DungeonsAndCrows_Portable_Playtest.html` has no npm, React, Vite, Base44, cloud, or external asset dependency. It is a single-file browser playtest.

### Chromebook / ChromeOS
**Yes.** Open the HTML file in Chrome. Keyboard works; touchscreen controls are included.

### Windows PC
**Yes.** Open in Chrome, Edge, Firefox, or another modern browser.

### macOS
**Yes.** Open in Safari, Chrome, Firefox, or another modern browser.

### Android
**Yes, browser playtest.** Open the downloaded HTML with a modern browser or HTML viewer. Touch controls are built in.
A native `.apk` is **not yet produced**.

### iPhone / iPad
**Browser-compatible, but local-file launching varies by iOS/iPadOS version and browser.**
The reliable distribution form will be a hosted PWA or a signed iOS wrapper.
A native signed `.ipa` is **not yet produced**.

## Not yet generated
- Android APK/AAB
- Windows native installer / executable wrapper
- macOS signed app bundle / DMG
- iOS signed IPA
- console packages

Those are packaging layers around the sovereign game core; they are not required to continue gameplay development.

## Current playtest scope
This portable slice is intentionally smaller than the planned MMO. It currently exercises:
- five corvid archetypes,
- movement,
- real-time attacks,
- class skill,
- enemy crowds and elites,
- a multi-phase boss,
- XP and leveling,
- loot pickup,
- resource regeneration,
- the flat-screen Fractal Phase visual effect,
- keyboard and touch controls.

It does not yet provide the authoritative network MMO shard in the single-file HTML. That remains in the Alpha 6 source package.

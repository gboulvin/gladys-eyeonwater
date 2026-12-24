# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-17

### Added

- First version of the EyeOnWater integration, created from the Gladys JavaScript template.
- Water meters read from the EyeOnWater cloud (US and Canada), with the meter reading in cubic meters.
- Scene triggers `reading_updated` and `sync_failed`, scene action `refresh_readings`, dashboard widget `water_meters`.
- Connection test action, descriptions and texts in English, French, German and Spanish, cover image.

### Changed

- `@gladysassistant/integration-sdk` checked: `0.16.1` is already the latest version.

### Removed

- The template demo devices (weather station, plug, light, switch, motion sensor, camera) and `src/weather.js`.

[Unreleased]: https://github.com/gboulvin/gladys-eyeonwater/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-eyeonwater/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-eyeonwater/releases/tag/v1.1.0

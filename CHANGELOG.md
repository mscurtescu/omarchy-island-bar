# Changelog

All notable changes to [Island Bar](https://github.com/mscurtescu/omarchy-island-bar)
are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html)
in `manifest.json`. Omarchy’s plugin updater follows git `HEAD`, not this
version string.

## [Unreleased]

### Added

- Local marketplace listing monitor (`task listing:check`) to catch missing
  listings, retired IDs, compatibility regressions, and failed upstream
  checks before they become silent, with weekly local desktop notifications.

### Changed

- Opened [marketplace feedback #18663](https://github.com/omacom/omarchy-plugin-marketplace/issues/18663)
  requesting author notification before compatibility delisting and permanent
  ID retirement, following the silent retirement of `mscurtescu.island-bar`
  that led to the `1.3.0` plugin ID switch.

## [1.3.0] - 2026-12-16

### Changed

- Switched the plugin ID from the marketplace-retired `mscurtescu.island-bar`
  to `io.github.mscurtescu.island-bar` so Island Bar can be submitted as a
  fresh marketplace listing. Existing installs should follow the README
  upgrade steps to remove the old ID, re-add the plugin, and select the new
  bar ID. Updated install/remove instructions, development and task paths,
  and added a test that the README matches the manifest ID.

## [1.2.1] - 2026-12-16

### Changed

- Adopted `build-omarchy-plugins` v0.11.0 validation and release preflight,
  added portable `tests/run` and plugin manifest/publish-surface checks, and
  documented the workflow in `DEVELOPMENT.md`. No runtime bar changes.

## [1.2.0] - 2026-12-16

### Fixed

- Rebased the bar engine on Omarchy 4.6.1 so Island Bar loads again after the
  4.5 shell changes (`ScreenMoveRemap` removal, scoped plugin bar API, tray
  section, and new background layout). Three-island overlay preserved.

## [1.1.0] - 2026-09-01

### Added

- Stock-style transparency toggle: double-click empty center space, **Style →
  Menu Bar → Transparency**, or `omarchy bar transparent toggle`.
  - Off (default): three islands on a transparent strip
  - On: islands hidden; widgets sit on the wallpaper with contrast text

## [1.0.0] - 2026-08-31

### Added

- Omarchy Quattro bar replacement (`mscurtescu.island-bar`) with three rounded
  islands (left, center, right) on a transparent strip.
- Fork of first-party `omarchy.bar` from Omarchy 4.0.2-1; widget layout, clicks,
  and panels unchanged.
- README install/remove, copy-install notes (Omarchy rejects plugin-folder
  symlinks), screenshot, and badges.

[Unreleased]: https://github.com/mscurtescu/omarchy-island-bar/compare/v1.3.0...HEAD
[1.3.0]: https://github.com/mscurtescu/omarchy-island-bar/compare/v1.2.1...v1.3.0
[1.2.1]: https://github.com/mscurtescu/omarchy-island-bar/compare/v1.2.0...v1.2.1
[1.2.0]: https://github.com/mscurtescu/omarchy-island-bar/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/mscurtescu/omarchy-island-bar/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/mscurtescu/omarchy-island-bar/releases/tag/v1.0.0

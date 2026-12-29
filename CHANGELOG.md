# Changelog

All notable changes to this project. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/).

## [0.2.0] - 2026-12-29

### Added

- **Browse days**: arrows in the widget open any past or future day, and a Today button leads
  back. Other days show their work schedule and events.
- **Categories** with a name, a color and title keywords. The order of the list sets the
  priority, and each calendar can have a default category. Work, Study and Leisure are offered to
  start with.
- **Monthly hours**: how much time each category took since the 1st of the month. Overlapping
  events count once.
- The "Work today" keywords can also count towards a category.

### Changed

- With categories set up, the colored bar of an event shows its category and a small dot shows its
  calendar.
- The next event is marked with a bar instead of a dot.
- Calendars are read once per download instead of on every update.

### Fixed

- Recurring events without a time zone moved by an hour after a daylight saving change.

Settings from 0.1.0 are kept.

## [0.1.0] - 2026-12-16

First release: today, tomorrow and the next event from iCal links, a work schedule from keywords,
three window modes, offline cache, encrypted links, tray menu, start at login, light and dark
themes, English, Russian and Czech.

[0.2.0]: ../../compare/v0.1.0...v0.2.0
[0.1.0]: ../../releases/tag/v0.1.0

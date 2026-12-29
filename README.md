# Glance Calendar

[![CI](../../actions/workflows/ci.yml/badge.svg)](../../actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

A desktop calendar widget for Windows, macOS and Linux. It shows today, tomorrow and the next
event with a countdown, and adds up your hours of work or study, straight from the iCal (`.ics`)
links of Google Calendar, Outlook or iCloud. No account, no server, no tracking.

<p align="center">
  <img src="docs/demo.gif" width="360" alt="The widget over one day: the current event is highlighted, past ones fade, other days open with the arrows, then the theme and language change">
</p>

## Features

- **Today and tomorrow** at a glance: the current event is highlighted with its progress, past
  events are dimmed.
- **Next event** with a live countdown.
- **Work schedule**: choose keywords such as "shift" and the widget answers the morning question,
  "Work today: 7:00–15:30" or "Day off".
- **Other days**: browse back and forth with the arrows, as far as your calendar goes.
- **Categories** such as Work, Study and Leisure, set by keywords in the title or per calendar.
- **Monthly hours**: see how much time each category has taken since the 1st of the month.
  Overlapping events count once.
- **Several calendars**, each with its own name and color. Recurring events, exceptions and time
  zones are handled.
- **Lives on the desktop**: under your windows and still visible after <kbd>Win</kbd>+<kbd>D</kbd>,
  always on top, or as a normal window.
- **Works offline**: the last loaded data stays, marked with its update time.
- **Private**: links are encrypted with the operating system's key store and never logged.
- English, Russian and Czech; light and dark theme; tray menu; start at login.

|                       Today                        |             Another day             |                       Dark                       |     Categories in settings     |
| :------------------------------------------------: | :---------------------------------: | :----------------------------------------------: | :----------------------------: |
| ![Today in the light theme](docs/widget-light.png) | ![Another day](docs/widget-day.png) | ![Today in the dark theme](docs/widget-dark.png) | ![Settings](docs/settings.png) |

All pictures show the built-in demo mode with fictional events.

## Install

Download the file for your system from the [latest release](../../releases/latest).

| System                | File              |
| --------------------- | ----------------- |
| Windows (x64)         | `…-win-x64.exe`   |
| macOS (Apple Silicon) | `…-mac-arm64.dmg` |
| macOS (Intel)         | `…-mac-x64.dmg`   |
| Ubuntu, Debian        | `.deb`            |
| Other Linux           | `.AppImage`       |

The app is **not signed with a paid certificate**, so Windows and macOS warn about it. Each
release includes `SHA256SUMS.txt`, so you can check that your download is the published file.
You can also [build it yourself](#development).

> **Tested on:** Windows 11. The macOS and Linux builds have not been tested on real machines
> yet. Reports are welcome.

### Windows

- **SmartScreen** ("Windows protected your PC"): click **More info**, then **Run anyway**.
  _Needs verification on current Windows 11 builds._
- **Smart App Control**, if it is on, blocks unsigned apps, and
  [Microsoft offers no exception for a single app](https://support.microsoft.com/en-us/topic/what-is-smart-app-control-285ea03d-fa88-4d56-882e-6698afdb7003).
  Turning it off lowers the protection of the whole computer, so I do not recommend doing that
  for this widget.

### macOS

1. Drag the app to Applications and try to open it. macOS refuses.
2. Open **System Settings → Privacy & Security**, scroll down to Security and click
   **Open Anyway**. The button is there for about an hour after step 1.
3. Confirm with your password.

This follows [Apple's instructions](https://support.apple.com/en-us/102445) as of December 2026.
_Not yet tried with this app._

### Linux

- On Ubuntu prefer the `.deb`. Ubuntu 24.04 and later restrict the sandbox that Electron uses, which
  [can stop AppImages from starting](https://docs.appimage.org/user-guide/troubleshooting/electron-sandboxing.html).
  Avoid the common advice to add `--no-sandbox`: it removes a security layer.
- For an AppImage, make the file executable first: `chmod +x glance-calendar-*.AppImage`.
- See [Platform notes](#platform-notes) about encryption and Wayland.

## Get your iCal link

Paste the link in the settings window, which opens on the first launch.

**Google Calendar** (in a browser): Settings → your calendar under _Settings for my calendars_ →
_Integrate calendar_ → copy **Secret address in iCal format**. On work and school accounts the
administrator may have hidden it. [Google's help](https://support.google.com/calendar/answer/37648)

**Outlook.com / Microsoft 365** (in a browser): Settings → Calendar → Shared calendars → under
_Publish a calendar_ choose the calendar and how much detail to show → Publish → copy the **ICS**
link. [Microsoft's help](https://support.microsoft.com/en-us/office/share-your-calendar-in-outlook-com-7ecef8ae-139c-40d9-bae2-a23977ee58d5)

**iCloud** (iCloud.com/calendar): open the sharing options of the calendar, turn on **Public
Calendar** and choose Copy.
[Apple's help](https://support.apple.com/guide/icloud/mm6b1a9479/icloud)

> **Treat the link like a password.** Anyone who has it can read the calendar. If it leaks, reset
> it in Google, or stop publishing the calendar in Outlook or iCloud.

Calendar providers do not update these feeds instantly, so a new event can take a while to appear
even after a manual refresh.

## Categories and hours

Open the settings and add the suggested categories or your own. For every event the widget checks:

1. the keywords of each category, from the top of the list down; the first one found in the title
   wins, and upper or lower case does not matter;
2. otherwise the default category of the event's calendar.

The words under _Work schedule_ can count towards one category too, so you do not enter them twice.

Hours run from the 1st of the month up to now. An event that crosses the start of the month counts
only from midnight, the current one only up to now. All-day events are left out and breaks are not
deducted.

## Platform notes

### Window modes

|                 | On desktop                                                | Always on top | Normal |
| --------------- | --------------------------------------------------------- | :-----------: | :----: |
| Windows         | Under all windows, stays visible after Win+D              |      Yes      |  Yes   |
| macOS           | Uses Electron's `desktop` window type; see the note below |      Yes      |  Yes   |
| Linux (X11)     | Same; the result depends on the window manager            |      Yes      |  Yes   |
| Linux (Wayland) | Not possible                                              | Not possible  |  Yes   |

- On macOS and X11 a desktop window may not react to the mouse, so its buttons, including the day
  arrows, may not work. To move the widget, choose **Move widget** in the tray menu. To browse days,
  use another window mode.
- Wayland does not let apps choose their place among other windows or their position on the screen.
  The widget becomes a normal window, and its position cannot be restored.

### Encryption of links on Linux

Links are encrypted with a key from GNOME Keyring or KWallet. If Electron finds neither, it falls
back to a fixed key (`basic_text`), which is **no real protection**: anyone who can read your files
can read the links. The app shows a warning in settings when this happens.

To fix it, install a keyring, restart the app and paste the links again. On desktops that Electron
does not recognise, such as Sway or Hyprland, also start the app with
`--password-store=gnome-libsecret`.

## Development

You need Node.js 22.12 or newer; CI uses the version in `.nvmrc`.

```bash
npm install
npm run demo       # bundled fictional calendars, separate profile
npm run dev        # your own calendars, hot reload
npm test
npm run lint
npm run typecheck
npm run dist       # installer for the current system, in release/
```

On Windows, keep the project in a folder with a short path: the installer builder fails on paths
longer than 260 characters.

**Release:** run `npm version minor`, then `git push --follow-tags`. The tag starts
[a workflow](.github/workflows/release.yml) that runs all checks, builds on the three systems and
publishes to GitHub Releases.

## Architecture

Electron, TypeScript, React and Vite. The main process owns the data, the network and the secrets;
the interface is an untrusted sandboxed page that receives ready-made events.

```mermaid
flowchart LR
  feeds["iCal feeds"] -->|HTTPS| service
  subgraph main["Main process"]
    scheduler["Scheduler"] --> service["Calendar service"]
    secrets[("Encrypted links")] --> service
    service <--> cache[("Offline cache")]
    settings[("Settings")]
    shell["Window, tray, auto-launch"]
  end
  subgraph renderer["Renderer (sandboxed)"]
    widget["Widget"]
    settingsUi["Settings"]
  end
  service -->|events| preload["Preload: typed IPC"]
  settings <--> preload
  preload <--> widget
  preload <--> settingsUi
  core["shared/core: pure functions"] -.-> service
  core -.-> widget
```

| Folder            | What is inside                                                                      |
| ----------------- | ----------------------------------------------------------------------------------- |
| `src/shared/core` | What to show: days, next event, work schedule, categories, hours. Pure, no Electron |
| `src/shared`      | IPC contract, settings schema, formatting, translations                             |
| `src/main`        | Feeds, cache, encrypted storage, windows, tray. Wired together in `index.ts`        |
| `src/preload`     | The only bridge between the two processes                                           |
| `src/renderer`    | React interface of the widget and the settings window                               |
| `resources/demo`  | Fictional calendars for demo mode                                                   |

Decisions worth knowing:

- **Time is a parameter.** Core functions receive `now` instead of reading the clock, so midnight,
  daylight saving and night shifts are ordinary unit tests.
- **Raw `.ics` files are cached, not a list of events.** Reading a large feed takes about 100 ms and
  expanding one day of it about 2 ms, so the app keeps the parsed feed in memory and expands
  whatever day is asked for. That works offline and without a limit on distance.
- **"Today" is stored as nothing.** The widget remembers a day only when you browse to it; otherwise
  the day follows from the current time, so there is nothing to update at midnight.
- **Links travel one way.** The interface can send a link to the main process but only ever gets a
  masked version back.
- **The Windows desktop mode** makes the desktop window (Progman) the owner of the widget. Windows
  draws a window above its owner, so "Show desktop" does not hide it. It avoids the popular
  WorkerW trick, which depends on undocumented internals.

See [CHANGELOG.md](CHANGELOG.md) for what changed in each version.

## Roadmap

- [ ] Sign in with Google (OAuth) as an alternative to iCal links
- [ ] Better support for several monitors
- [ ] Test on real macOS and Linux machines
- [ ] Signed installers

## License

[MIT](LICENSE)

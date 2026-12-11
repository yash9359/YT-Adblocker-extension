<p align="center">
  <img src="icons/icon128.png" alt="YT AdBlocker Icon" width="96" />
</p>

<h1 align="center">YT AdBlocker (Manifest V3)</h1>

A lightweight, open-source **Chrome Extension (Manifest V3)** built to block and skip YouTube ads across network, player-data, DOM, and cosmetic layers.

> [!NOTE]
> **Educational Purpose Disclaimer:** This project is created strictly for **educational and learning purposes** to demonstrate how Chrome Extension Manifest V3 APIs (`declarativeNetRequest`, `MAIN` vs `ISOLATED` execution worlds, `MutationObserver`, and `chrome.storage`) work together.

---

## Features

- **Network-Level Ad Blocking (`rules.json`):** Blocks known ad-serving and telemetry endpoints (`doubleclick.net`, `googlesyndication.com`, `googleadservices.com`, `/pagead/`, `/api/stats/ads`, `/ptracking`, `/get_midroll_info`) natively via Chrome's `declarativeNetRequest` API.
- **Player Config Stripping (`main_world.js`):** Runs in the page's `MAIN` JavaScript world at `document_start` to strip `adPlacements`, `playerAds`, and `adSlots` from `ytInitialPlayerResponse` and `/youtubei/v1/player` `fetch` responses.
- **Auto-Skip & Mute Fallback (`content.js`):** Uses a `requestAnimationFrame`-throttled `MutationObserver` to click skip buttons automatically, fast-forward/mute active video ads, and restore your original volume mute state and playback speed afterward.
- **Cosmetic Ad Hiding (`styles.css`):** Hides homepage feed ads, sidebar companion ads, masthead banners, and player overlay ads when protection is enabled.
- **Popup Controls (`popup.html` & `popup.js`):** Dark-themed popup with a real-time **On/Off** toggle, **Ads Blocked** counter, and **Reset Counter** button.

---

## Quick Install (From GitHub)

Anyone can install and test this extension locally in Chrome in under a minute:

1. **Download the code:**
   - Click **Code -> Download ZIP** on GitHub and extract the ZIP file to a folder (e.g., `YT-Adblocker-extension`).
   - *(Optional for developers)* Clone with Git:
     ```bash
     git clone https://github.com/yash9359/YT-Adblocker-extension.git
     ```
2. **Open Chrome Extensions:**
   - Open Google Chrome and go to `chrome://extensions/`.
3. **Enable Developer Mode:**
   - Turn on the **Developer mode** toggle in the top-right corner.
4. **Load the Extension:**
   - Click **Load unpacked** (top-left) and select the extracted `YT-Adblocker-extension` folder (the folder containing `manifest.json`).
5. **Pin & Verify:**
   - Click the Extensions puzzle icon in Chrome's toolbar and pin **YT AdBlocker**.

---

## How to Use

1. Open [YouTube](https://www.youtube.com/) and play any video.
2. Click the **YT AdBlocker** icon in the Chrome toolbar to open the popup:
   - **Toggle Switch:** Turn protection **Active** (ON) or **Paused** (OFF) in real time without needing to reload the browser.
   - **Ads Blocked Counter:** View how many ad configs/video ads have been blocked or skipped.
   - **Reset Counter:** Click **Reset Counter** to clear the counter back to `0`.

---

## How It Works (Architecture & Flow)

YouTube delivers ads through multiple mechanisms (network requests, player JSON metadata, video player states, and DOM banner slots). This extension handles them using **4 coordinated layers**:

### 1. 4-Layer Ad-Blocking Flow

```mermaid
flowchart TD
    A["User Opens YouTube"] --> B["Layer 1: Network Rules (rules.json)"]
    B -->|"Blocks ad & tracking URLs"| C["Chrome declarativeNetRequest"]
    A --> D["Layer 2: Player Data (main_world.js)"]
    D -->|"Intercepts ytInitialPlayerResponse & fetch"| E["Strips adPlacements, playerAds, adSlots"]
    E -->|"Notifies via postMessage"| F["Layer 3: DOM & Video (content.js)"]
    F -->|"MutationObserver + rAF"| G["Clicks Skip / Mutes & Fast-Forwards Ad"]
    F -->|"Toggles html.yt-adblock-enabled"| H["Layer 4: Cosmetic CSS (styles.css)"]
    H -->|"display: none !important"| I["Hides Feed, Sidebar & Banner Ads"]
```

### 2. Extension State & Runtime Communication

```mermaid
sequenceDiagram
    participant Popup as "Popup UI (popup.js)"
    participant Storage as "chrome.storage.local"
    participant BG as "Service Worker (background.js)"
    participant Content as "Isolated World (content.js)"
    participant Main as "Main World (main_world.js)"

    Popup->>Storage: "Set enabled (true/false) or reset count"
    Storage-->>BG: "onChanged -> updateEnabledRulesets"
    Storage-->>Content: "onChanged -> toggle CSS class"
    Content->>Main: "postMessage (YT_ADBLOCK_STATE)"
    Main->>Content: "postMessage (YT_ADBLOCK_STRIPPED)"
    Content->>Storage: "Increment blockedCount (throttled)"
```

---

## Project Structure

```text
YT-Adblocker-extension/
├── manifest.json     # Manifest V3 configuration, permissions, and icons
├── rules.json        # declarativeNetRequest network blocking rules
├── main_world.js     # MAIN world script stripping player ad metadata
├── content.js        # ISOLATED world DOM observer & auto-skip fallback
├── styles.css        # Cosmetic CSS rules for hiding ad containers
├── background.js     # Service worker syncing rulesets on install/startup/toggle
├── popup.html        # Dark-themed extension popup UI
├── popup.js          # Popup state and counter controls
├── icons/            # Extension icons (16x16, 48x48, 128x128)
└── README.md         # Documentation
```

# 🎬 YouTube Auto Speed (Chrome Extension)

A simple Chrome extension that **automatically sets the playback speed on YouTube videos** — either **globally** for all channels or **individually per channel / per playlist**.

This is useful for students, developers, and anyone who watches a lot of content at faster speeds and is tired of changing it manually every time.

---

## 🚀 Features

✔️ Set a **global default speed** (e.g., 1.25x, 1.5x, 1.75x, 2x)  
✔️ Set **per-channel speeds** (e.g., Gate Smashers → 1.75x, Jenney’s Lectures → 1.5x)  
✔️ Supports playlist videos (`&list=…`)  
✔️ Auto-applies speed when navigating YouTube’s SPA (single-page-app) transitions  
✔️ Lightweight — doesn’t track anything  
✔️ 100% local — no external API usage

---

## ⚙️ How It Works

The extension injects a small content script into YouTube pages that:

- Detects the channel ID or playlist source.  
- Matches it with your saved preferences.  
- Sets the `<video>` element’s `playbackRate` accordingly.  
- Keeps it updated even if YouTube reloads the player dynamically.

---

## 🛠 Installation (Developer Mode)

1. Download or clone this repository:
   ```bash
   git clone https://github.com/yourusername/yt-videos-autospeed-modified

# Sound Explorers – Museum Storyteller

A children's (6–10) interactive music-learning kiosk for the **Indian Music Experience Museum, Bengaluru**, guided by Kabir.

**Journey:** Welcome → Instrument → Story → Learning topics → Final quiz → Mood → Music Studio → Completion & sharing → automatic return to Welcome.

## Project files

| File | What it is |
|---|---|
| `index.html` | Kiosk page (original markup + new controls) |
| `styles.css` | All kiosk styles (original design preserved, new styles at the end) |
| `script.js` | Kiosk logic (original app, extended) |
| `audio-engine.js` | Tabla / sitar / bansuri synthesis + WAV export, shared by kiosk and phone page |
| `config.js` | Backend + sharing + timer settings (**fill in to turn on QR sharing**) |
| `share.html`, `share.js` | Mobile page opened by the QR code |
| `manifest.json`, `service-worker.js` | Installable PWA + offline support |
| `assets/` | Kabir images, icons, QR library, local MediaPipe library (`assets/vision`) |
| `supabase/schema.sql` | Database setup for sharing |
| `scripts/fetch-vision-models.sh` | Downloads the 2 camera-tracking model files for fully offline camera use |
| `tests/` | Automated end-to-end test (`e2e_test.py`) + local test server (`server.mjs`) |
| `original-backup/` | Your untouched original HTML file |
| `HOSTING_AND_BACKEND.md` | Supabase, deployment, QR setup |
| `STATUS.md` | What is done, what needs setup, what is not done |

## Run it on your Mac

Service workers, the camera and the microphone need `http://localhost` or `https://` (not a double-clicked file).

```sh
cd sound-explorers
python3 -m http.server 8080
```
Open **http://localhost:8080** in Chrome (recommended) or Safari. Choose **START WITH TOUCH** or **START WITH CAMERA**.

Optional, for camera tracking without internet: `sh scripts/fetch-vision-models.sh` (once, while online).

Mac permissions: System Settings ▸ Privacy & Security ▸ Camera / Microphone ▸ allow your browser. For Safari voice commands, turn on System Settings ▸ Keyboard ▸ Dictation.

## Controls

- **👍 NEXT / 👎 BACK** – large touch buttons on every screen (also thumbs-up / thumbs-down hand signals in camera mode). No swipe navigation.
- **Voice** – "next", "back", "repeat", "start", "stop". Optional: the 🎤 pill in the top bar shows *LISTENING / OFF / BLOCKED* and can be tapped to switch voice on or off. Touch always works.
- **Top bar** – 🔊 volume (3 levels), ⛶ full screen, 🎤 voice status, ONLINE/OFFLINE.
- **Keys (staff)** – W wave · ←/→ back/next · 1–4 choose · A S D F G play · R repeat · Esc stop sound.
- `?instrument=tabla` (or `sitar` / `bansuri`) locks the kiosk to one instrument.

## Timers

- Completion screen: **10-second countdown**, then back to Welcome (any touch restarts it; paused while the QR is open).
- Inactivity: **90 seconds** without interaction → Welcome, with a 15-second warning. Kabir talking, a demonstration, a replay or an upload in progress does not count as inactivity.
- Change both in `config.js` (`IDLE_RESET_MS`, `COMPLETION_COUNTDOWN_MS`).

## Running in a museum kiosk

A web page **cannot force full screen by itself**: browsers allow it only after a tap (the ⛶ button), and the visitor can always leave with Esc. For a locked kiosk, start the browser in kiosk mode:

**Chrome on macOS**
```sh
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --kiosk --app=http://localhost:8080 \
  --autoplay-policy=no-user-gesture-required --overscroll-history-navigation=0 --disable-pinch \
  --use-fake-ui-for-media-stream
```
(`--use-fake-ui-for-media-stream` auto-accepts camera/mic prompts – only use it on a dedicated kiosk machine.)

**Chrome on Windows**: same flags on `chrome.exe`. **Chromebook / Android tablets**: use the device's kiosk / screen-pinning mode. **iPad**: Settings ▸ Accessibility ▸ Guided Access.

Also: turn off sleep/screen saver, set the browser to open on start-up, and install the page once (Chrome ▸ ⋮ ▸ Cast, save and share ▸ Install page as app) so it works offline.

## Offline

After one visit over `http(s)`, the service worker caches the app. The full learning journey, quiz, studio, playback and WAV export then work offline (all sounds are synthesised – there are no audio files). Kabir's voice uses the device's built-in speech voices; the app prefers voices installed on the device so it keeps talking offline. Camera tracking works offline only after `scripts/fetch-vision-models.sh` (or after one online camera session, which the service worker caches). **Phone sharing always needs the internet.**

## Tests

```sh
cd tests && npm i @electric-sql/pglite@0.3 && node server.mjs &   # static site :8000 + Supabase-compatible test API :54321
python3 tests/e2e_test.py                                           # needs: pip install playwright opencv-python numpy
```
The test server runs the real `supabase/schema.sql` in an embedded Postgres (PGlite), so the QR/sharing flow is tested against the same SQL you deploy.

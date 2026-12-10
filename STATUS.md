# Status report – Sound Explorers v8 (10 Dec 2026)

Tested with the automated suite `tests/e2e_test.py` in headless Google Chrome (75/75 checks passed), against a local stand-in for Supabase that runs the real `supabase/schema.sql` in an embedded Postgres. "Tested" below means *in that environment*. No real Supabase project, public deployment, physical phone, touchscreen, webcam or microphone was available.

## A. Completed and tested (automated, headless Chrome)

- Journey order: Welcome → Instrument → Story → Learning topics → Final quiz → Mood → Studio → Completion → auto-return. Mood/studio cannot be reached before the quiz is passed; questions cannot be skipped.
- Large 👍 NEXT / 👎 BACK touch buttons on every applicable screen (NEXT glows when ready, dims when an answer is needed). No swipe navigation. Children can skip narration; the double-tap guard prevents skipping two screens.
- Story HEAR AGAIN, learning HEAR AGAIN, quiz wrong/right feedback and first-try score.
- Music creation by tapping lanes and keys; recording, completion screen, playback.
- **Real QR code**: composition saved through `save_composition`, unique 12-character ID returned, QR encodes `SHARE_BASE_URL/share.html?id=…`, and decoding the on-screen QR (OpenCV) gave exactly that URL. Reopening reuses the same ID.
- Failure handling: server error → "We couldn't save your music" + TRY AGAIN (no QR, no false success); retry works; offline → "No internet right now"; not configured → "Phone sharing is not set up yet" + WAV.
- share.html (iPhone 13 emulation): loads by ID, shows instrument/mood/notes, play / stop / replay, WAV download; friendly errors for unknown ID, missing ID and offline.
- WAV export (kiosk and phone): file length covers the last note, non-silent, 8 note onsets detected for 8 notes played; the earlier 18-second cut-off was removed.
- Completion countdown 10 s → Welcome with a fresh session; inactivity reset with warning (tested at 20 s; the default is 90 s).
- Voice command handling for next / back / start / repeat / stop (recognised text injected; see B for the real microphone).
- Volume (3 levels), full screen (entered in Chrome), online/offline pill, mic status pill.
- Offline: after one visit, the app reloads with the network off and the journey works; Kabir's image is cached.
- Camera: starts after permission (fake device); when tracking models cannot load the app keeps working with a clear status; camera denial shows the reason and touch mode still works.
- Layout fits 1280×800, 1366×768, 1920×1080, 2560×1440 and portrait 1080×1920 (letterboxed); no JavaScript errors.
- SQL security (PGlite): the anon role cannot list, insert or read the table directly; invalid notes, instruments and empty compositions are rejected.
- **Bug fixed**: on touchscreens (and fast mouse clicks), the button that appeared under the finger after a tap was auto-selected 0.9 s later by "point and hold". For example, the completion screen's PLAY MORE would trigger by itself so the countdown never finished. Point-and-hold now works only for the camera hand cursor and a deliberately held mouse.

## B. Implemented but requires external setup or real-device checks

- **Supabase**: create the project, run `supabase/schema.sql`, fill `config.js` (see HOSTING_AND_BACKEND.md). Until then the kiosk honestly reports that sharing is not set up.
- **Public HTTPS deployment** of the folder (Netlify / GitHub Pages / Vercel) and `SHARE_BASE_URL`. QR scanning with a real phone camera and audio on a real phone must be checked after this.
- **Real microphone speech recognition**: uses the browser's Web Speech API (Chrome uses Google's online service; Safari needs Dictation turned on). Not testable here; the 🎤 pill shows LISTENING / OFF / BLOCKED / N/A.
- **Camera tracking offline**: run `scripts/fetch-vision-models.sh` once (model host was blocked from the build environment). Online, the app loads models from Google's CDN as before. Hand and face tracking accuracy needs checking with a real webcam at the kiosk.
- **Kiosk-mode browser** launch, sleep settings and the installed PWA on the museum machine.
- Kabir's voice offline depends on the device having a built-in English voice (macOS does; the app prefers on-device voices).
- Removing the kiosk WAV button: deliberately **kept** until you confirm QR sharing works (one CSS line in HOSTING_AND_BACKEND.md §5).

## C. Not completed

- No real cloud save was made and no real phone scan was done: there are no credentials or deployment yet (by design, nothing is faked).
- Portrait screens show the landscape kiosk layout letterboxed (smaller, fully usable); a separate portrait layout was not designed, to keep the existing visual identity unchanged.
- Rate limiting for public abuse of the save function is documented but not implemented (not needed for a single kiosk).

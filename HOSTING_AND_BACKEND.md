# Hosting, backend storage and QR sharing

## Why Supabase (not Firebase)

| Need | Supabase | Firebase |
|---|---|---|
| Save / load one composition by ID from a plain web page | One `fetch()` to a database function – no SDK to bundle | Needs the Firebase SDK (≈100 KB+) or REST with security-rule tuning |
| Lock it down so the public key can **only** save one and read one by ID | Two SQL functions + row-level security; the table itself is not reachable (verified in tests) | Possible with Firestore rules, but "no listing" rules are easier to get wrong |
| Free tier for a museum pilot | Yes | Yes |
| Data region | Choose **Mumbai (ap-south-1)** for low latency in Bengaluru | Mumbai available too |

Both would work. Supabase keeps the app dependency-free and the security model small enough to read in one file (`supabase/schema.sql`).

**What is stored:** instrument, mood, the list of notes (time + pitch), note count, duration, timestamp. No names, photos, audio recordings of children, or device data. Phones regenerate the audio from the notes with the same engine as the kiosk.

## 1. Create the Supabase project

1. Sign up at supabase.com → **New project** → region **South Asia (Mumbai)** → set a database password (keep it private; it is never needed in the app).
2. **SQL Editor → New query** → paste all of `supabase/schema.sql` → **Run**.
3. **Project Settings → API Keys**: copy the **Project URL** and the **anon public** (or **publishable**) key.

> ✅ The anon / publishable key is designed to be public. It can only call `save_composition` and `get_composition`.
> ❌ Never put the **service_role** / **secret** key or the database password in any file of this project.

Optional: auto-delete old compositions after 90 days (instructions at the bottom of `schema.sql`).

## 2. Deploy the files online (HTTPS)

`share.html` must be reachable from a phone over HTTPS. Any static host works. The simplest options:

- **Netlify Drop**: drag the `sound-explorers` folder onto app.netlify.com/drop → you get e.g. `https://sound-explorers-xyz.netlify.app/`.
- **GitHub Pages**: push the folder to a repository → Settings ▸ Pages → deploy from branch.
- **Vercel / Cloudflare Pages**: import the folder as a static site (no build command).

`tests/`, `original-backup/` and `supabase/` do not need to be deployed (harmless if they are).

## 3. Configure

Edit `config.js` (both the kiosk and the deployed copy):

```js
SUPABASE_URL: "https://YOUR-PROJECT.supabase.co",
SUPABASE_ANON_KEY: "YOUR-ANON-OR-PUBLISHABLE-KEY",
SHARE_BASE_URL: "https://sound-explorers-xyz.netlify.app/",   // where share.html lives, ending with /
```

The kiosk itself can run locally (`http://localhost:8080`) or from the same hosted address. Only `SHARE_BASE_URL` must be the public one, because that is what the QR code contains.

After changing files on a deployed site, bump `VERSION` in `service-worker.js` so kiosks pick up the new version.

## 4. Test QR sharing (please do this before removing the WAV button)

1. Open the kiosk, finish a journey, play a few notes, tap **I'M DONE → SHARE TO PHONE**.
2. You should see "Saving your music…" and then a QR code with the URL printed under it.
3. Scan it with an ordinary phone camera (iPhone Camera app / Android Camera or Google Lens). The page should show "My … Music"; tap **PLAY MY MUSIC** and **DOWNLOAD**.
4. Check the row in Supabase → Table Editor → `compositions`.
5. Turn Wi-Fi off on the kiosk and try again: it should say "No internet right now" and offer the WAV download.

If the kiosk says **"Phone sharing is not set up yet"**, `config.js` is still empty. If it says **"We couldn't save your music"** with *Server error 404*, the SQL was not run; with *401*, the key is wrong.

## 5. When QR sharing is confirmed working

The kiosk-side **⬇ SAVE AUDIO (.WAV)** button is kept as a fallback (also useful for staff). To hide it only when sharing is working, add to `styles.css`:

```css
#shareModal[data-state="ok"] #dlWav{display:none}
```
It will still appear whenever sharing fails or is offline.

## Limits and good practice

- Supabase free projects pause after a week without activity; daily kiosk use keeps it awake, or use a paid plan for the museum.
- The database function rejects anything that is not a valid composition (max 1000 notes, valid instruments/moods/pitches).
- For heavy public use, consider putting a rate-limited Supabase Edge Function in front of `save_composition`. That is not needed for a single kiosk.

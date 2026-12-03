# COVID-19 Live Tracker (web app for everyone)

Static, installable PWA: live stats for any country or worldwide, 14/30/90-day trend,
top-10 countries, offline fallback, and browser notifications when numbers change.
Data from the free [disease.sh](https://disease.sh) API (no key needed).

Run locally: `cd app && python3 -m http.server 8000` → http://localhost:8000
(Service worker / notifications need `localhost` or HTTPS.)
Deploy: upload the `app/` folder to any static host (GitHub Pages, Netlify, ...).
Install: use "Install app" / "Add to Home Screen" in your browser.
Notifications fire while the app is open or running in the background (checks every 5 min).

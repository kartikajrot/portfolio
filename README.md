# Kartik's Story

Portfolio site, live at https://kartikajrot.vercel.app (Vercel project `portfolio`, deployed on every push to `main`).

- `site/` is the whole website: plain static HTML, CSS and JavaScript (three.js is vendored in `site/vendor/`). There is no build step; `vercel.json` tells Vercel to serve this folder as is. GitHub Pages serves the same folder through `.github/workflows/deploy.yml`.
- `tools/` holds the scripts that made some of the assets (voice notes, captions, tape covers, the film strip, the sketch pages) and a `README.md` explaining every part of the site. Large originals (photos, recordings, sketch photos) live outside this repo in `new-portfolio/kartik-story-source/`.
- `legacy/` is the previous React/Vite portfolio, kept for reference. It is no longer deployed.

Run it locally: `python3 tools/serve.py site 4803`, then open http://localhost:4803.

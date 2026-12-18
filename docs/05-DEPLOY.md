# 05 · Deploy

The game is static files: `index.html`, `styles.css`, `favicon.svg` and `src/`.

- **Local**: `npm start` serves it on `http://127.0.0.1:5173` (ES modules do not load from `file://`).
- **GitHub Pages**: `.github/workflows/pages.yml` copies the static files and deploys on every push to `main`. Enable *Settings → Pages → Source: GitHub Actions*.
- **Any static host** works: upload the same files.
- Saves live in the player's own browser (`localStorage` key `linhthuky.save.v1`).

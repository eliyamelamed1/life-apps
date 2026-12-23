# Life Dashboard

My Life Dashboard (Home for now; Progress, Finance, Travel and Styler are being designed, see [`onlook`](../../onlook)), one HTML file that runs as a Claude artifact and reads Notion live.
This folder keeps its versions. The live artifact stays the place it runs.

- `src/index.html` is the dashboard with every private value (Notion ids, emails) replaced by `{{ENV:KEY}}`.
- The real values live in a private `.env` file that is never committed.
- Embedded fonts are kept as files in `src/fonts/`.
- Images (try-on layers, wardrobe, looks) are not in this repo.

```bash
# new version from the live HTML (updates src/ and the private .env)
node scripts/sanitize.mjs live.html /path/to/private.env keep-images.txt
# back to a publishable file
node scripts/build.mjs /path/to/private.env   # -> dist/index.html
```

`keep-images.txt` lists image file names (content hashes) that are safe to keep.

# MAYYSH TINY

**Smart Product Image Resizer & Compressor** — Powered by MAYYSH TECH · CEO & Founder: Mahir Zain

Upload a product photo, get a compressed **500 × 500 JPG**: full product visible (never cropped or stretched), centered, white background, adjustable quality (default 80%). All processing happens in the browser with Canvas. Nothing is uploaded, stored or tracked.

## Project structure

```
mayysh-tiny/
├── index.html          # page markup (header, uploader, previews, controls, footer)
├── css/styles.css      # responsive styling
├── js/
│   ├── config.js       # all settings: size, quality, limits, accepted types
│   ├── processor.js    # image logic: fit math, validation, naming, canvas render, JPG encode
│   └── app.js          # UI controller: events, state, previews, download, cleanup
├── tests/processor.test.js   # unit tests (Node built-in runner)
├── package.json        # scripts only, no dependencies
└── README.md
```

Future features (presets, multiple sizes, bulk, ZIP, plans) can be added by reading settings from `config.js` and reusing `processor.js` functions (`renderToCanvas`, `encodeJpeg`), which don't touch the DOM beyond creating a canvas.

## Run locally

Any static server works (opening index.html directly also works in most browsers):

```
cd mayysh-tiny
python3 -m http.server 8080     # or: npm start
# open http://localhost:8080
```

## Deploy free

Upload the folder as-is (no build step). Publish directory = project root.

- **Cloudflare Pages / Netlify**: create a site, drag-and-drop the `mayysh-tiny` folder (or connect a Git repo). Leave build command empty.
- **GitHub Pages**: push to a repo → Settings → Pages → deploy from branch `main`, folder `/ (root)`.
- **Vercel**: import the repo, framework "Other", no build command.

All hosts serve over HTTPS, which is fine; the app makes no network requests.

## Test

Automated: `npm test` (fit math, validation, filename rules).

Manual (2 minutes):
1. Upload a wide photo (e.g. 2000×1000). Final preview shows 500×500 with white bars top and bottom; info shows `500 × 500 px · size · JPG`.
2. Upload a tall photo. White bars left and right; product fully visible.
3. Upload a transparent PNG. Transparent areas appear white, not black.
4. Move the quality slider to 30%: file size shown drops; move to 100%: it rises.
5. Click **Download JPG**; file is named `yourfile-500x500.jpg`. Check properties: 500 × 500, JPEG.
6. Upload a GIF/PDF or a renamed text file: a clear error appears.
7. **Process another image** returns to the upload screen.

## Limits and notes

- Accepted: JPG, JPEG, PNG, WebP; max 25 MB and 50 megapixels (edit in `config.js`).
- Very small or already-tiny inputs can produce a JPG larger than the original (500×500 white-padded output); the app tells you when that happens.
- Images with embedded rotation (EXIF) are shown as the browser decodes them, which modern browsers orient correctly.

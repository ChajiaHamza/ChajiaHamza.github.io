# Faster portfolio root page (20261228)

Target: https://chajiahamza.github.io/ (root). Nothing about the design changes; only
how the page is delivered.

## What changed

1. `index.html`
   - Google Fonts `<link>` + the two `preconnect`s removed. The font faces are now
     declared inline in the page and served from `assets/fonts/` (same woff2 files
     Google was serving, same families/weights/unicode-ranges, `font-display: swap`).
     This removes a third-party stylesheet and a second origin from the critical path.
   - `assets/fonts/kanit-400-latin.woff2` is preloaded (body text of the English page).
   - Hero portrait is now a `<picture>`: AVIF at 660w/880w with the WebP as fallback.
     Same image, same crop, same width/height attributes.
   - The four decorative icons use the new `.webp` files.
   - The four project screenshots have `srcset` (840w / 1120w) + `sizes`, so a phone
     downloads the 840 version instead of the 1120 one.
2. New files: `assets/fonts/*.woff2` (16), `assets/hamza-face-{660,880}.{avif,webp}`,
   `assets/icons/*.webp` (4), `assets/work/*-hero-{840,1120}.webp` (8).
3. Nothing deleted. The old `hamza-face.webp`, `icons/*.png` and `work/*-hero.webp`
   stay in the repo but are no longer referenced by the root page.
4. `assets/styles.css` and `assets/app.js` are untouched, so their `?v=` stays.

## Push

Extract this zip over the repo root (it only adds files and replaces `index.html`), then:

    git add -A
    git commit -m "Faster root page: self-hosted fonts, AVIF/WebP hero, responsive project images"
    git push

## Measured locally (headless Chrome, 412x823 DPR 1.75, 1.6 Mbps / 150 ms RTT, gzip on)

| metric | before | after |
|---|---|---|
| LCP | 1845 ms | 640 ms |
| FCP | 512 ms | 552 ms |
| CLS | 0.0066 | 0.0016 |
| bytes on first load | ~303 KB | 167 KB |

First-load bytes before include the Google font files, which do not appear in
`performance.getEntriesByType('resource')` (cross-origin), so they were added by hand
from the files Google served.

## Verified

- Typography identical: `.hero-title` 368 x 43.2 px at the same position, `.nav` 280.1 px,
  `.proj-name` 258.5 px in English; in Arabic `.hero-title` 368 x 50.5, `.nav` 206.2,
  `.proj-name` 253.9. Same families and weights computed.
- Full-page screenshots (412 and 1440 wide, Arabic and English) differ only inside the
  photos (re-encoding); text, layout and section positions are pixel-identical.
- Language switch EN/AR works, the contact modal opens with the WhatsApp form
  (wa.me/212635070498, 4 fields), no console errors, no failed requests, no 404s.

# rajpaik.com

Static site: plain HTML/CSS/JS, with no build step. Upload the folder to any static host (Netlify, Vercel, Cloudflare Pages, cPanel).

## Pages
- `index.html`: Home (Hero, About, Ventures, Insights, Bigger Picture, Media, Contact)
- `about.html`: Read My Story
- `admire.html`, `digital-monarchy.html`: venture pages
- `insights.html`: all insights, with a category filter

## Drop in your assets (keep these exact filenames)
| File | Used for |
|---|---|
| `assets/rp-logo-dark.png` | RP monogram on black (cropped, unaltered) — nav and footer. Original: `assets/src/rp-logo-dark-original.png` |
| `assets/favicon.svg`, `favicon-48.png`, `apple-touch-icon.png`, `icon-192/512.png` | Browser-tab, iPhone and Android icons (logo on black); `site.webmanifest` lists them |
| `assets/apple-touch-icon.png` | 180×180 icon for iOS home screens |
| `assets/photos/portrait.jpg` | Hero portrait ✓ added |
| `assets/photos/about.jpg` | Secondary photo in the About section (3:4) |
| `assets/photos/admire-cover.jpg`, `dm-cover.jpg` | Venture cards (16:11) |
| `assets/photos/admire-1..3.jpg`, `dm-1..3.jpg` | Venture page galleries |
| `assets/photos/bigger-picture.jpg` | Full-width cinematic background |
| `assets/photos/og-image.jpg` | Preview image for social sharing (1200×630) |

Until a photo is added, its space shows a styled dark panel labelled with the expected filename.

## Insights
Every article is marked **Draft / Unpublished**, and its link is disabled. To publish one, remove the `draft-badge`, add a date, and point the link to the article page.

## Local preview
`ruby -run -e httpd . -p 4173`, then open http://localhost:4173

## Stock photography
Venture, About, Insights and Bigger Picture images are free-licence photos from **Unsplash** (unsplash.com/license — free for commercial use, no attribution required), loaded directly from Unsplash's image CDN. They're illustrative stand-ins, **not photos of Admire or Digital Monarchy** — swap in real company photography when you have it by replacing the `src`/`srcset` of the `<img class="stock">` tags. A muted colour grade is applied to them in CSS so they match the dark palette; full colour returns on hover.

## Motion
- `js/motion.js` — scroll reveals, parallax, custom cursor, magnetic buttons.
- `js/cursors.js` — flying "multiplayer" cursors. Edit the labels in its `CONFIG` object.
All motion switches off for visitors with reduced-motion turned on.

## Devices & performance
- Tested layouts: 320px phones, standard phones, phones in landscape, tablets (portrait & landscape), laptops, 1920px desktops and 2560px ultra-wide screens. Notched/rounded screens are handled (`viewport-fit=cover` + safe-area padding), and touch screens get 44px tap targets.
- Speed: scripts load with `defer`; the hero portrait is preloaded and served at 640/860/1086px depending on the screen; the 4K Build Sequence photos only download after the page has finished loading; below-the-fold sections render lazily (`content-visibility`); animation loops sleep when nothing is moving.
- Caching: `_headers` (Netlify / Cloudflare Pages) and `.htaccess` (Apache / cPanel) cache CSS, JS and images for a year. Files are linked with `?v=` numbers — **bump the number whenever you edit a file** so visitors get the new version.

## Lighthouse results (Google's benchmark engine, v12.8)
All pages, mobile + desktop: **Performance 100 · Accessibility 100 · Best Practices 100 · SEO 100** (About on mobile: Performance 99). Full reports are in `lighthouse-reports/`.
Keep it that way:
- New photos: add `srcset` sizes (400–1600w) and an accurate `sizes`, as the existing `<img class="stock">` tags do.
- New local images: export an AVIF alongside the JPG/PNG and use `<picture>`, like the hero portrait and logo.
- The `?v=` rule above still applies.

## SEO
- Every page has a unique title, description, canonical URL, Open Graph and Twitter tags (`assets/og-image.jpg`, source in `assets/src/og-card.html`).
- Structured data (JSON-LD `@graph`): WebSite + Person on the homepage, ProfilePage on About, Organization + BreadcrumbList on each venture page, CollectionPage on Insights.
- `robots.txt` and `sitemap.xml`. Insights is `noindex` until real articles are published; then remove the tag and add it to the sitemap.
- `404.html` is a branded, `noindex` error page. Netlify, Cloudflare Pages and GitHub Pages use it automatically; Apache uses the `ErrorDocument` line in `.htaccess`.

## Hosting with Node.js
The site is static, but it also ships with a zero-dependency Node server for hosts that run a Node process.
- Start command: `npm start` (runs `server.js`). Listens on `0.0.0.0`, port `$PORT` or `3000`.
- Serves brotli/gzip-compressed files, the same cache and security headers as `_headers`, and `404.html` for missing pages.
- Never serves `server.js`, `package.json`, dotfiles (`.git`, `.htaccess`) or `assets/src/`.

## Managing content
- **`js/site-config.js`** holds everything that changes over time: social links, YouTube videos ("Conversations with Raj"), real operations photos ("Behind the Businesses"), media appearances and the GA4 ID. Sections stay hidden until their list has entries, so nothing empty or fake is ever shown. Bump the `?v=` on its script tag after editing.
- **Insights**: `templates/article.html` is the article page (steps are inside the file). Until articles are published, Insights shows the six upcoming topics with no dates, and `insights.html` stays `noindex`.
- **Contact form**: hidden until email delivery is configured. On the host, set these environment variables for the Node worker and restart it:
  - `RESEND_API_KEY`: API key from resend.com (free tier is enough). Verify the `rajpaik.com` domain there first.
  - `CONTACT_FROM`: e.g. `Raj Paik Website <website@rajpaik.com>` (must be on the verified domain).
  - `CONTACT_TO`: optional, defaults to `hello@rajpaik.com`.
  Spam protection: hidden honeypot field, minimum fill time, 5 messages per 10 minutes per IP, 16 KB body limit.
- **Analytics**: set `analytics.ga4Id` in `js/site-config.js`. Visitors are asked for consent first, and GA loads only if they accept. Tracked events: `cta_click`, `venture_click`, `outbound_click`, `youtube_click`, `email_click`, `video_play`, `generate_lead`.
- **Redirects**: `/ventures`, `/media`, `/contact`, `/ventures/admire-furniture`, `/ventures/digital-monarchy`, `/about`, `/insights` and `www.rajpaik.com` all 301 to the canonical pages (`server.js`, mirrored in `.htaccess`).

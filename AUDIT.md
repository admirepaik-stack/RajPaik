# rajpaik.com — Website Audit (1 December 2026)

Inspected: live site (https://rajpaik.com, https://www.rajpaik.com), the GitHub repository `admirepaik-stack/RajPaik` (branch `main`) and every page at 1920, 1440, 1024, 768, 430, 390 and 375px.
Git checkpoint before changes: tag `pre-audit-2026-12-01`.

## Technical baseline (verified)

| Item | Finding |
|---|---|
| Framework | None. Hand-written static HTML/CSS/vanilla JS, no build step. Next.js does not apply. |
| Dependencies | None. `package.json` only defines `npm start`. |
| Server | `server.js`: zero-dependency Node static server (brotli/gzip, cache + security headers, branded 404). The host runs it behind LiteSpeed and auto-deploys from GitHub `main`. |
| Structure | 6 pages (`index`, `about`, `admire`, `digital-monarchy`, `insights`, `404`). Header and footer are repeated in every page. |
| CSS | One stylesheet (`css/style.css`) with design tokens on `:root`, day/night themes and responsive layers. |
| Images | Real portrait (AVIF + JPEG, responsive `srcset`). All other photos are Unsplash stock, served via its CDN at sized widths. |
| Integrations | None: no analytics, no form backend, no video embeds. |
| HTTPS | Valid Let's Encrypt certificate. HTTP redirects to HTTPS. |
| Console errors | None. |
| Broken internal links | None (18 internal links checked). |
| Horizontal overflow | None on any page at any of the 7 widths. |
| Image alt text | Present on every image. |
| Lighthouse (homepage) | Performance 100 (mobile LCP 1.8s, CLS 0), Accessibility 100, Best Practices 100, SEO 100. |

## Audit table

| Category | Current condition | Identified issue | Recommended correction |
|---|---|---|---|
| Branding | Approved palette, Sora/Inter, exact RP logo across nav, footer and favicon. | Footer lacks the positioning line. Copyright reads "All rights reserved." | Keep the identity unchanged. Add "Entrepreneur • Business Builder" to the footer and use "All Rights Reserved." |
| Homepage | Strong hero with the real portrait, tagline, focus areas and both CTAs. | Title and description differ from the approved SEO copy. The Build Sequence shows "X 0000 · Y 000" and "Construction 00%". Both are intentional scroll-progress decoration, but they read as debugging output. | Use the approved title and description. Remove the coordinate readout and replace the % counter with a named stage track (Blueprint → Foundation → Structure → Future). |
| About | "A Builder at Heart." with generic copy and a stock woodworking photo. Timeline has 4 thin entries, one undated "—". | Not personal, and no real portrait. The timeline doesn't tell the 1,000 sq. ft. / two workers / soft-seating story. | Approved copy, Raj's real office portrait and a 5-milestone journey timeline (home + About page). |
| Ventures | Two venture cards and dedicated pages. Founding years shown. | Stock photos (not actual company photos). Digital Monarchy description differs from the approved text. Admire page lacks the verified origin story. | Approved descriptions. Add the verified facts (2012, ~1,000 sq. ft., two workers, college soft seating, wooden furniture). Keep stock photos temporarily and list them for replacement. |
| Insights | 6 draft cards (home) and 9 (Insights page) with stock covers, "Draft · Unpublished · Coming soon". Page is `noindex`. | Honest, but nine image cards of unpublished work make the site look unfinished. No article template or search. | Replace with a clean editorial list of the 6 recommended topics, marked "Upcoming" (no covers, no dates). Add category filter + search, and a ready-made article template for publishing. |
| Media | "Conversations & Features" with three "No features listed yet" boxes. | Reads as an empty section. | "Media, Conversations & Appearances.", the five categories and one tasteful "coming soon" line. Driven by a config list, so real items replace it automatically. |
| Contact | Email display, Copy Email and mailto button. | No contact form. | Add a validated form with spam protection and a real backend (`/api/contact`). It stays hidden until an email-delivery key is configured, so it never fakes a success. |
| New sections | — | "Behind the Businesses" and "Conversations with Raj" don't exist. No real operations photos or videos have been supplied. | Build both as config-driven sections that stay hidden until real photos / videos are added. Stock is never shown as company operations. |
| Mobile | No overflow at 430/390/375. Mosaic black-screen fixed today. | — | Re-test every change at all 7 widths. |
| SEO | Unique titles, canonicals, OG/Twitter, JSON-LD, sitemap, robots. | `www.rajpaik.com` serves a duplicate copy (200) instead of redirecting. `/ventures`, `/contact`, `/media` return 404. No HSTS header. | 301 `www` → apex. Clean-URL redirects. HSTS. |
| Performance | 100/100. Previews + right-sized mosaic photos. | — | Keep new features out of the critical path (deferred scripts, no extra blocking requests). |
| Analytics | None installed. | No measurement of CTAs, venture/social clicks or form conversions. | Prepare GA4 with a consent banner and event tracking. It stays off until a GA4 ID is supplied. |

## Correction plan

1. **Priority 1 — Visible issues:** Build Sequence debug-looking readouts. Empty-looking Media section. Image-heavy draft Insights cards.
2. **Priority 2 — Credibility and story:** approved About copy, real portrait, journey timeline, venture facts and descriptions.
3. **Priority 3 — Visual refinement:** editorial Insights list, media board, footer line, form styling.
4. **Priority 4 — SEO and technical:** approved homepage title/description, `www` → apex, clean-URL redirects, HSTS.
5. **Priority 5 — Features:** contact form + backend, config-driven gallery / videos / media, GA4 + consent, article template, privacy notice.

## Result after implementation (1 December 2026)
- No horizontal overflow on 7 pages × 7 widths. No console errors. No broken internal links.
- Lighthouse (mobile / desktop), Performance · Accessibility · Best Practices · SEO:
  - Home 100·100·100·100 / 100·100·100·100
  - About 99·100·100·100 / 100·100·100·100
  - Admire 100·100·100·100 / 100·100·100·100
  - Digital Monarchy 100·100·100·100 / 100·100·100·100
  - Insights and Privacy: SEO 69 only because they are intentionally `noindex`.

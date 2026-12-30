# Locweb Studio

Static portfolio website for Locweb Studio. Plain HTML, CSS, and vanilla JavaScript with no framework and no build step required for deployment.

## Self-Hosted Vendor Versions

- GSAP: `3.15.1` (`assets/js/vendor/gsap.min.js`)
- ScrollTrigger: `3.15.1` (`assets/js/vendor/ScrollTrigger.min.js`)
- Manrope variable font (Latin subset): `@fontsource-variable/manrope` `6.0.0` (`assets/fonts/manrope-latin.woff2`)

## Project Structure

- `index.html`: main single-page studio site (`#top`, `#work`, `#benefits`, `#packages`, `#process`, `#about`, `#faq`, `#contact`)
- `404.html`: branded not-found page (`noindex,nofollow`)
- `demo/dental/index.html`: sample dental chamber demo home page, English (`noindex,nofollow`)
- `demo/dental/services/index.html`: sample dental chamber 8-service detail page, English (`noindex,nofollow`)
- `demo/dental/bn/index.html`: sample dental chamber demo home page, Bangla (`lang="bn"`, `noindex,nofollow`)
- `demo/dental/bn/services/index.html`: sample dental chamber 8-service detail page, Bangla (`lang="bn"`, `noindex,nofollow`)
- `favicon.svg`: exact `locweb-icon.svg` copy with white background tile
- `assets/css/`: `tokens.css`, `base.css`, `layout.css`, `components.css`, `motion.css`, `demo-dental.css`
- `assets/js/`: `config.js`, `main.js`, `intro.js`, `reveal.js`, `work.js`, `journey.js`, `interactions.js`, `demo-dental.js`
- `assets/img/source/`: original icon SVG and supplied PNG preview references (excluded from `dist/`)
- `assets/img/demo/dental/`: local WebP demo photos (`hero.webp`, `room.webp`, `checkup.webp`, `treatment.webp`, `tools.webp`, each under 150 KB)
- `assets/img/work/`: compressed WebP work screenshots (`dental.webp`, `deposit.webp`, `lifeline.webp`)
- `assets/img/`: `hero.webp`, `hero-mobile.webp`, derived transparent and reversed SVGs, `mapgrid.svg`, `og-image.png`, `favicon-32.png`, `apple-touch-icon.png`
- `assets/tools/`: `build-site.mjs`, `make-logos.mjs`, `verify-logos.mjs`, `qa-checks.mjs` (excluded from `dist/`)
- `wrangler.jsonc`, `_headers`, `robots.txt`, `sitemap.xml`: Cloudflare Worker static assets configuration

## Credits

- Hero background photography: Photo by Rejaul Karim on Unsplash.
- Sample dental chamber photography (`assets/img/demo/dental/`):
  - `hero.webp`, `room.webp`, `tools.webp`: Photo by Ozkan Guner on Unsplash.
  - `checkup.webp`: Photo by Shedrack Salami on Unsplash.
  - `treatment.webp`: Photo by Erfan Amiri on Unsplash.

## How to Edit

- Copy, packages, and links live directly in `index.html` and `demo/dental/index.html` so the site works with JavaScript turned off.
- Design tokens (colors, typography scale, spacing) live in `assets/css/tokens.css`.
- The live site URL is set to `https://locwebstudio.bond` in `index.html`, `robots.txt`, and `sitemap.xml`.

## How to Add LinkedIn

Edit `assets/js/config.js` and fill in your HTTPS LinkedIn URL:

```js
window.LOCWEB_CONFIG = {
  linkedin: 'https://www.linkedin.com/company/your-page',
};
```

While empty, the LinkedIn anchor remains hidden with no `href`.

## How to Add Real Work Screenshots

Save compressed screenshots in `assets/img/work/` and replace the `.placeholder-tile` blocks inside `index.html` (both the mobile accordion preview and the desktop `#work-preview-float` panel) with `<img src="/assets/img/work/..." width="..." height="..." loading="lazy" alt="">`.

## How to Supply Original Source SVGs

Only PNG preview references were available in the build workspace. When you have the original `locweb-horizontal.svg`, `locweb-icon.svg`, and `locweb-stacked.svg`, place them in `assets/img/source/` and run:

```bash
node assets/tools/make-logos.mjs
node assets/tools/verify-logos.mjs
```

The script removes white backgrounds and metadata blocks, keeps exact path and circle geometry, generates reversed white-on-navy variants, and copies `locweb-icon.svg` to `favicon.svg`.

## Deploy on Cloudflare Workers

1. Connect this repository to the Cloudflare Worker named `locweb` (configured in `wrangler.jsonc` with `"assets": { "directory": "./dist", "not_found_handling": "404-page" }`).
2. Keep the **Build command** set to `npm run build`, which runs `node assets/tools/build-site.mjs` (do not run `vite build` for deployment).
3. The build script outputs only `index.html`, `404.html`, `demo/`, `assets/` (excluding `assets/tools` and `assets/img/source`), `favicon.svg`, `_headers`, `robots.txt`, and `sitemap.xml` into `dist/`.
4. Run `npm run build && node assets/tools/qa-checks.mjs` before deploying, or deploy directly with `npx wrangler deploy`.

## Decisions

- **Logo lockups**: Used the exact icon `<path d=...>` and `<circle cx=200 cy=200 r=16>` geometry specified in the brief for `locweb-icon.svg`, `/favicon.svg`, and the inline hero icon. Paired that exact mark with geometric `Manrope` lowercase wordmark text (`locweb` / `studio`) matching the supplied horizontal PNG aspect ratio because the three original SVG files were not attached.
- **Self-hosted assets**: Downloaded pinned GSAP `3.15.1` and variable Latin Manrope (`23.6 KB`) locally so the site runs with zero third-party network calls and strict `default-src 'self'` CSP.
- **Button contrast on teal demo**: Used dark ink (`#072226`) on `#1FA3A0` teal buttons in `/demo/dental/` and `#147472` for small teal labels on white so every label passes WCAG AA contrast.
- **Hero icon visibility**: Kept the hero SVG icon complete and unmasked in static HTML; `intro.js` creates and removes `<mask id="hero-mark-mask">` only when animating so no-JS and reduced-motion states always display the full mark.
- **No external forms or trackers**: Excluded contact forms, analytics scripts, and third-party embeds to keep the page fast, static, and focused on WhatsApp.

## Copy to Review

- Hero headline, supporting line, and CTA labels (`index.html`).
- Work row descriptions, especially the neutral one-line description for Security Deposit Calculator (`A web calculator for security deposit deadlines.`).
- Benefits station headlines and descriptions.
- Package feature wording and `Included in every package` notes.
- Process step wording and FAQ answers.
- About section statement and paragraph.
- Sample Dental Chamber copy on `/demo/dental/`, `/demo/dental/services/`, `/demo/dental/bn/`, and `/demo/dental/bn/services/`.

## Dental Chamber Demo (`/demo/dental/`)

The dental demo is a self-contained static sub-site across four pages sharing `assets/css/demo-dental.css` and `assets/js/demo-dental.js`:

- `/demo/dental/` (English home)
- `/demo/dental/services/` (English 8-service details and after-visit guidance)
- `/demo/dental/bn/` (Bangla home)
- `/demo/dental/bn/services/` (Bangla 8-service details and after-visit guidance)

All four pages are listed in `REQUIRED_DIST` inside `assets/tools/build-site.mjs` so production builds verify every demo route is present.

### Single config & `DEMO_MODE`

All contact links, WhatsApp messages, Google Maps directions, Google reviews, Facebook URL, optional closure notice, and `Asia/Dhaka` visiting hours live in `CHAMBER_CONFIG` at the top of `assets/js/demo-dental.js`:

- While `DEMO_MODE: true`, clicking Call, WhatsApp, Get directions, Facebook, or Google reviews (`data-demo-link="google"`) intercepts navigation and opens `#sample-dialog`.
- Set `DEMO_MODE: false` after replacing placeholders to make every `tel:`, `wa.me`, Maps, Facebook, and `googleReviewsUrl` anchor work natively with no other code changes.
- **Closure / holiday notice (`CHAMBER_CONFIG.notice`):** Set `enabled: true` and edit `textEn` / `textBn` for Eid, public holidays, or temporary doctor absence. Set `enabled: false` to hide the notice bar cleanly without changing HTML.

### Handing the demo to a real clinic

1. Replace all placeholder details (`01XXXXXXXXX`, `৳ XXX`, `Dr. Your Name`, `A-XXXXX`, `Your chamber address here`, `Near ___, ___ Road`, languages spoken, chamber team, and serial policy) across all four HTML files and inside `CHAMBER_CONFIG` in `assets/js/demo-dental.js`.
2. Update the practical location rows (building & floor, lift availability, parking nearby, elderly / wheelchair access) and confirm whether X-rays are done on site or referred.
3. Replace the sample `After your visit` notes on `/demo/dental/services/` and `/demo/dental/bn/services/` with the dentist’s own written aftercare instructions, and update the WhatsApp privacy note in the footer.
4. Confirm and link the dentist’s BMDC registration number (the demo includes an outbound verification link to `https://www.bmdc.org.bd`).
5. Replace the 5 stock photos in `assets/img/demo/dental/` and the doctor illustration placeholder with real, consented clinic photos.
6. Add verified patient reviews or real links to the clinic’s Google reviews (`CHAMBER_CONFIG.googleReviewsUrl`) and Facebook page in `#reviews`.
7. Remove the `SAMPLE: Locweb Studio demo. Not a real clinic.` banner, `<aside class="d-studio-band">`, `<dialog id="sample-dialog">`, and `noindex,nofollow`, then uncomment the `Dentist` JSON-LD template in `<head>` and update the canonical/`hreflang`/`og:url` domain.
8. Set `DEMO_MODE: false` (and update or disable `CHAMBER_CONFIG.notice`) in `assets/js/demo-dental.js`.
9. **CSP note for Bangla font (`Hind Siliguri`):** The root `_headers` file currently sets `style-src 'self' 'unsafe-inline'; font-src 'self'`, which blocks `fonts.googleapis.com` / `fonts.gstatic.com` in production Cloudflare Workers. Either allow those origins for `/demo/dental/*` in `_headers` or self-host `Hind Siliguri` under `assets/fonts/`.
10. **QA script note:** The existing `assets/tools/qa-checks.mjs` checks for zero Bengali characters and zero `৳` symbols across the repo, so it will intentionally flag `/demo/dental/` once the Bangla pages and `৳ XXX` fee placeholders are present.

## Owner Must Confirm

- **Domain ownership wording**: Current FAQ states only that `.com` domain is included for year one and renewal is paid by the client thereafter. Confirm who holds registrant ownership.
- **Monthly care scope**: Defined on the pricing cards (Basic: site kept running + 1 small update/month; Standard: 3 updates/month + Map profile upkeep; Premium: 6 updates/month + Map posts + monthly report; year in advance for the price of 10 months).
- **Hosting after year one**: Confirm whether hosting is included in the monthly maintenance fee or billed separately after year one.
- **Domain renewal price**: Confirm the renewal amount or registrar rate.
- **Security Deposit Calculator details**: Confirm whether additional factual details should be added after reviewing the live site.
- **Original logo SVG files**: Supply `locweb-horizontal.svg`, `locweb-icon.svg`, and `locweb-stacked.svg` to replace the fallback wordmark typography.

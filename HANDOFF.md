# Cyberflight Website - HANDOFF
_Last updated: 2026-12-19 - Machine: COLE-LAPTOP (Windows) - Maintained by agent chats_

> New chat: read this first, then confirm the current state with the user before acting.

## Current state
- Development checkout: `C:\Users\coled\Documents\Cyberflight Studios Website`
- Branch `main`, clean tree, pushed to `origin/main` (deploys GitHub Pages + Cloudflare Pages automatically).
- Four live services on the hub (`services/index.html`), in this card order:
  1. Professional Portraits (`services/portraits/`)
  2. Wedding Photography (`services/wedding/`)
  3. Graduation Portraits (`services/graduation/`)
  4. Real Estate Photography (`services/realestate/`)
- **Drone Services is parked, not live.** `services/drone/index.html` stays in the repo for a future launch, but is hidden from the public:
  - 301s in `_redirects` (`/services/drone` and `/services/drone/*` → `/services/`)
  - removed from `sitemap.xml`
  - page carries `<meta name="robots" content="noindex, nofollow">`
  - hub card in `services/index.html` still commented out (`TEMP`)
  - To launch later: remove the redirects and noindex meta, re-add the sitemap entry, uncomment the hub card, and review the page copy/content first.
- Cache versions: `booking/app.js?v=23`, `booking/booking.css?v=56`, `site-pages.css?v=36`, `site-shell.css?v=10` (note `booking/index.html` still loads `site-shell.css?v=7`; align on next shell CSS change).

## Gallery (2026-12-19)
- Hub (`gallery/index.html`) renders albums as square full-bleed tiles, 3-up on desktop (2-up at ≤736px), title overlaid on the cover image, no description text. Styles: `.album-list` / `.album-card` in `site-pages.css`; title drops to 1.15rem at ≤736px.
- Seven albums, hub order: **Portraits**, **Weddings**, **Motorcycle Bike Nights**, **Film Photos**, **Shooting Competitions**, **Airshows**, **Nature**.
- Display names vs slugs (folders/URLs kept): Film Photos = `film/`, Shooting Competitions = `hyattshootingcompetitions/`, Airshows = `monroeairshow/`.
- Charlotte album removed; `/gallery/charlotte/` 301s to `/gallery/` in `_redirects`.
- All gallery media is WebP: gallery images resized to 2000px long edge (q82, never upscaled); hub covers 800×800 square (q80) named `<name>_cover.webp`. File bases: `cyclegearN`, `filmN`, `hyattN`, `monroeairshowN`, `natureN`, `weddingN`, `portraitN`.
- Portraits album square thumbs crop to the top of the frame (`#gallery-portraits .gallery-grid > img { object-position: top; }`) so vertical portraits keep faces in view.
- Source originals lived in `Downloads/<folder>` (not in the repo); some have been cleaned up, so future cover re-crops can be generated from the already-converted `.webp` files in the repo.

## Wedding service — what's done
- `services/wedding/index.html` built on the shared `.packages-page` template. Sections: intro, one info box (Before / During / After Your Wedding), showcase image, CTA.
- CTA links to `/booking/?service=wedding` ("Request Your Wedding Shoot").
- Wedding images: `images/services/wedding/wedding{1..4}.webp` (all 1200px WebP). `wedding1`/`wedding2` are square, `wedding3`/`wedding4` landscape.
- No pricing is published; weddings are custom-quoted.
- Info strip in `services/wedding/index.html` still mentions "Half & Full Day Coverage" — Cole to decide if that stays now that the booking form no longer asks coverage.

## Booking form — what it does now (2026-12-19)
- Wedding branch (`#wedding-branch` in `booking/index.html`): **date**, **venue/location**, **optional rough guest count** only. The Half Day / Full Day radio picker was deliberately removed — coverage, add-ons, and pricing are discussed at the proposal consultation. No coverage field is submitted, validated, or emailed.
- Sidebar summary for Wedding shows "Quoted individually for your wedding" / "By proposal" and **hides the Time of day row** (`#summary-time-row`).
- Server validation + email for wedding live in `lib/booking-form.mjs` (`shot === 'wedding'` case). Booking object uses `gradPackage: null`, `wedGuests` (digits only, max 6), `address: venue`, `timeLabel: null`. Subject: `Shoot Request — Wedding Photography — <name>`. Text/HTML emails omit the time row when `timeLabel` is null and include `Guests: ~N` only when provided.
- `functions/api/booking/submit.js` allowlist includes `wedDate`, `wedVenue`, `wedGuests` (previously missing, which broke every live wedding submission).
- `SUBMIT_ERRORS` in `booking/app.js` maps server errors to user-facing copy and now also covers `invalid_fields` and `invalid_re_tier`.
- **CTA preselection:** all four service CTAs link to `/booking/?service=<shot>` (`graduation`, `portraits`, `real-estate`, `wedding`). On load `booking/app.js` whitelists the param, sets `#shot-select`, reveals the branch, and refreshes the summary. Unknown/missing param falls back to blank. Header/nav Booking link stays plain `/booking/`.
- Tests: `tests/booking-form.test.mjs` has 3 wedding tests (validation, subject/text/html, guest sanitizing, missing venue/invalid date). `npm test` = 21/21.

## Wedding business rules (source of truth for proposals/email replies)
- Coverage options: **Half day** (up to 5 hours, 60+ edited photos), **Full day** (getting ready through last dance, 120+ edited photos), **Additional coverage** (rehearsal dinner, welcome party, engagement session, extra hours/second day). **Not asked on the booking form anymore** — Cole handles this in the proposal consultation.
- **Second photographer** is available as an add-on (adds coverage + photos, priced into the quote).
- **Payment:** retainer holds the date; balance due ~2 weeks before (per the Ben & Sally proposal).
- **Delivery:** within ~4 weeks, download link open for 60 days.
- **Travel:** Charlotte area included; farther destinations quoted case-by-case (no fixed radius for weddings).
- **Terms reference:** `terms/index.html` has `#payments`, `#reschedules`, `#gallery`, `#licensing` anchors.

## Decisions made
- Wedding CTA points at the booking form, not the contact page.
- Em-dashes and colons are avoided in wedding page prose (Cole dislikes them in content).
- Photo counts (60+/120+) are stated only in "After Your Wedding".
- Card titles on the services hub are `1.35rem` with `.service-item p { margin-bottom: 0 }`.
- Drone page is parked until Cole has proper info to publish it officially.

## Known gotchas (new this session)
- **Use `npm run dev` (wrangler, http://127.0.0.1:8788) for booking tests.** VS Code Live Server (port 5500) serves static files only: `POST /api/booking/submit` returns 405 with no body, and the browser shows the generic "The request could not be sent. Check your connection..." message. `?service=` works on any static server because it is client-side only.
- The generic "could not be sent" message also appears for any unmapped server error code; if a new validation code is added to `lib/booking-form.mjs`, add a matching entry to `SUBMIT_ERRORS` in `booking/app.js`.
- Test dates must be in the future relative to Charlotte (`America/New_York`); `futureDate` rejects past dates with `invalid_date`.

## Unresolved / next steps
- Pre-existing quirk: selecting Graduation on `/booking/` (manually or via `?service=graduation`) leaves the sidebar spec as "The form adapts once you choose." until a package radio is clicked, because the default-checked Standard radio is not reflected in `state.gradPackage` on load. Small fix if Cole wants it.
- `booking/index.html` loads `site-shell.css?v=7` while all other pages use `v=10`; align when touching shell CSS.
- Drone page official launch content pending Cole.
- Google may keep showing `/services/drone/` in results briefly until it recrawls the 301; Search Console Removals can speed that up.
- Gallery slug `monroeairshow/` could be renamed to `airshows/` to match its display name ("Airshows"); deferred — would need folder rename + 301 + sitemap/canonical update.

## How to work with me
- Keep changes scoped; show the diff or summary before committing.
- Do not push to production unless Cole says to (pushing to `main` deploys live).
- I dislike em-dashes and colons in page copy; avoid adding them.
- Cache-busting: bump `?v=` on any cached asset (`booking/app.js`, `booking/booking.css`, `site-pages.css`, etc.) whenever that file changes.

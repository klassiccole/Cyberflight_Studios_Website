# Cyberflight Website - HANDOFF
_Last updated: 2026-12-12 - Machine: COLE-LAPTOP (Windows) - Maintained by agent chats_

> New chat: read this first, then confirm the current state with the user before acting.

## Current state
- Development checkout: `C:\Users\coled\Documents\Cyberflight Studios Website`
- Branch `main`, clean work committed locally but **NOT pushed** (see "Unresolved").
- Four live services on the hub (`services/index.html`), in this card order:
  1. Professional Portraits (`services/portraits/`)
  2. Wedding Photography (`services/wedding/`)  ← new this session
  3. Graduation Portraits (`services/graduation/`)
  4. Real Estate Photography (`services/realestate/`)
- Drone card remains commented out (`TEMP`) in `services/index.html`.
- `site-pages.css` is at `?v=34`; `site-shell.css` at `?v=10`. Bump per README on any CSS change.

## Wedding service — what's done
- `services/wedding/index.html` built on the shared `.packages-page` template. Sections: intro, one info box (Before / During / After Your Wedding), showcase image, CTA.
- CTA now points to `/booking/` (button "Request Your Wedding Shoot"). The booking form does **not** yet have a wedding branch — that is the next task.
- Wedding images: `images/services/wedding/wedding{1..4}.webp` (all 1200px WebP). `wedding1`/`wedding2` are square, `wedding3`/`wedding4` landscape.
- No pricing is published; weddings are custom-quoted.

## Wedding business rules (source of truth for the booking branch)
- Coverage options: **Half day** (up to 5 hours, 60+ edited photos), **Full day** (getting ready through last dance, 120+ edited photos), **Additional coverage** (rehearsal dinner, welcome party, engagement session, extra hours/second day).
- **Second photographer** is available as an add-on (adds coverage + photos, priced into the quote).
- **Payment:** retainer holds the date; balance due ~2 weeks before (per the Ben & Sally proposal).
- **Delivery:** within ~4 weeks, download link open for 60 days.
- **Travel:** Charlotte area included; farther destinations quoted case-by-case (no fixed radius for weddings).
- **Terms reference:** `terms/index.html` has `#payments`, `#reschedules`, `#gallery`, `#licensing` anchors.

## Booking form — where to add wedding
- `booking/index.html` — `<select id="shot-select">` currently lists `graduation`, `real-estate`, `portraits`, `other`. Add a `wedding` option + a matching `<fieldset id="wedding-branch" hidden>` (mirror the existing branch fieldsets).
- `booking/app.js` — `SHOT_LABELS`, `PACKAGE_IMAGE`, `SUMMARY_ALTS`, and `syncGradRequired()` (the reveal logic) all need a `wedding` entry. `updateSummary()` needs a wedding case.
- `lib/booking-form.mjs` — server validation has per-shot rules for `graduation`, `portraits`, `real-estate`, `other`. Add a `wedding` case (validate date/venue/coverage; no fixed price).
- Wedding is custom-quoted, so the branch likely needs: date, venue/location, coverage choice (half/full/additional), and optionally guest count — not a package-price picker.

## Decisions made
- Wedding CTA points at the booking form, not the contact page.
- Em-dashes and colons are avoided in wedding page prose (Cole dislikes them in content).
- Photo counts (60+/120+) are stated only in "After Your Wedding" so half-day expectations stay accurate.
- Card titles on the services hub are `1.35rem` with `.service-item p { margin-bottom: 0 }`.

## Unresolved / next steps
- Add the wedding branch to the booking form (task for the next agent) and push.
- Committed-but-unpushed work includes: wedding service page, services card reorder, wedding images, card title styling, plus earlier real estate/portraits/graduation copy tweaks and terms rewrite from prior sessions.
- `contact/index.html` already referenced `site-pages.css?v=32` ahead of the rest; now unified at `v=34`.
- `images/services/wedding/` and `services/wedding/` are new/untracked; stage them in the commit.

## How to work with me
- Keep changes scoped; show the diff or summary before committing.
- Do not push to production unless I say to.
- I dislike em-dashes and colons in page copy; avoid adding them.
- Cache-busting: bump `?v=` on `site-pages.css` (and any other cached asset) whenever that file changes.

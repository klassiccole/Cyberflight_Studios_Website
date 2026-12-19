# Cyberflight Studios Website

Source for [cyberflight.studio](https://cyberflight.studio), the site of Cyberflight Studios LLC (photography, videography, drone media; Charlotte, NC). A dependency-free static site whose booking and contact flows run as Cloudflare Pages Functions backed by Resend and Zoho Mail.

This file is the operational handbook for humans and coding agents.

## Tech stack

- **Frontend:** hand-written HTML5 / CSS3 / vanilla JS. **No frameworks, no bundler, no build step — by deliberate policy.** Do not add one. Started from the HTML5 UP "Dimension" template, heavily customized.
- **Backend:** Cloudflare Pages Functions (`functions/api/**`) — serverless edge handlers, no Node server.
- **Email:** Resend (contact form + shoot-request notifications) → owner mailbox on Zoho Mail. Zoho handles inbound MX/DKIM/SPF for the domain.
- **Spam protection:** Cloudflare Turnstile on contact and booking forms.
- **Tests:** `node:test` + `assert/strict`, no test framework.
- **Hosting:** GitHub Pages (static assets) + Cloudflare Pages (functions). Pushing to `main` deploys both automatically.

## Repo layout

```
index.html                 Home page
about/ contact/ gallery/   Static pages, one dir + index.html per clean URL
gallery/                   nature, film, cyclegearbikenights,
                           hyattshootingcompetitions, monroeairshow, wedding,
                           portraits (flat, no intermediate hubs)
services/                  Graduation, Professional Portraits, Real Estate,
                           Wedding, Drone
booking/                   Shoot-request form (the only booking flow)
  index.html               Adaptive single-page form: shoot-type branches
                           (Graduation / Real Estate / Professional Portraits
                           / Other) reveal their own fields; contact block
                           and notes are shared; submit emails the owner
  app.js                   Reveal logic, live summary sidebar, Turnstile
  booking.css              Shared with booking/confirmed and contact/confirmed
  confirmed/index.html     Static "request sent" screen
functions/api/             Pages Functions (the entire backend)
  contact.js               Contact form: Turnstile verify + Resend send
  booking/submit.js        Shoot request: Turnstile verify + Resend send;
                           relays to the owner mailbox after validation
lib/                       Shared logic imported by the functions
  booking-form.mjs         Shoot-request validation (per-branch rules) + email
                           text/HTML templates (Text / Call, Maps, calendar
                           template link)
tests/                     node:test suites (booking-form validation + email
                           templates)
assets/ images/ videos/    Static media
components/                Shared HTML fragments + include loader (see "Shared fragments" below)
_redirects                 Cloudflare Pages redirects (301s from retired URLs:
                           the old /gallery/events/* plus the retired
                           /services/photography and /services/videography
                           pages; see "Gallery structure" below)
wrangler.jsonc             Local dev config (Pages project; no bindings)
.dev.vars.example          Template for local secrets (copy to .dev.vars)
```

## Local development

```bash
npm install              # first time only (installs wrangler)
npm run dev              # serves http://localhost:8788
```

`npm run dev` runs the **real stack locally**: static site and `functions/api/*` handlers.

### Environment files (local vs production)

Both use the same `KEY=VALUE` format; the template for both is `.dev.vars.example`. Neither is ever committed.

| File | Scope | Used by | Git status |
|---|---|---|---|
| `.dev.vars` | Local dev | `npm run dev` (wrangler reads it automatically) | gitignored |
| `.secrets.production` | Production | pushed to Cloudflare via `npm run secrets:sync` | gitignored |

Setup: copy `.dev.vars.example` to each file and fill in real values per environment. No manual swapping: local dev always reads `.dev.vars`, production secrets live in Cloudflare and are updated by the sync script.

```bash
npm run secrets:sync -- <pages-project-name>   # pushes .secrets.production to Cloudflare Pages secrets
```

Run it after changing any production secret (Turnstile, Resend). It does not touch local `.dev.vars`, and it only adds/updates the keys present in the file. Bindings live in `wrangler.jsonc`, not secrets — keep them out of `.secrets.production`.

- Turnstile ships official test keys: the secret in `.dev.vars.example` (`1x000...AA`) always passes verification locally, so forms work end to end without real keys.
- Leave Resend blank and everything non-mail still works; the affected endpoints fail with a clear error.

**Test everything at localhost before pushing.** Localhost exercises the identical handlers and bindings that production runs. The old failure mode was verifying changes only after deploying to production; do not do that.

## Testing

```bash
npm test
```

Runs `node --test tests/*.test.mjs`. Suites cover shoot-request validation (per-branch field rules, group-size bounds, date sanity) and the email templates (subject lines, text body, tappable SMS/call/calendar links). Suites are plain `node:test`; add a `test('name', ...)` in the relevant file rather than introducing a framework.

The shoot request is email-as-truth: validated form data goes straight to the owner mailbox; the real scheduling happens in the follow-up conversation. No database, no calendar integration.

## Deployment

Push to `main` (GitHub). Two deploy targets pick it up:

1. **GitHub Pages** serves the static site.
2. **Cloudflare Pages** builds and serves the Functions; production bindings/secrets are set in the Cloudflare dashboard (Workers & Pages → the site project → Settings → Variables & Secrets), or managed from the repo via `.secrets.production` + `npm run secrets:sync` (see Environment files above).

**Cache-busting convention:** every cached asset is loaded with a query version and bumped on change — site-wide assets (`main.js?v=NN`, `site-shell.css?v=NN`, `site-pages.css?v=NN`, `noscript.css?v=NN`), homepage (`homepage.css?v=NN`), booking (`booking.css?v=NN`, `app.js?v=NN`), and every `data-include` fragment URL (`components/footer.html?v=NN`). Any change to a cached asset requires bumping that `v=` in the pages that load it — site-wide assets are referenced by ~22 pages, so a bump touches all of them. Forgetting this makes correct fixes appear broken (stale browser JS), and has wasted entire sessions before. Check it every time.

## SEO conventions

The site's search setup is deliberately simple; these rules keep it that way.

- **Canonical tags:** every indexable page carries a self-referencing canonical immediately after the charset meta:
  ```html
  <link rel="canonical" href="https://cyberflight.studio/about/" />
  ```
  Apex domain, trailing slash, always. New pages don't ship without one.
- **`sitemap.xml`** at the repo root lists every indexable page (no redirect sources, no confirmed pages). Adding/moving/retiring a page means updating it in the same change.
- **`robots.txt`** at the repo root allows everything and points to the sitemap. It must NOT `Disallow` pages that carry `noindex` — a robots-blocked page can never be fetched, so Google can't read its `noindex` meta and the URL lingers in Search Console as "Blocked by robots.txt" forever. The exclusion mechanism for the confirmation pages is their own `noindex,nofollow` meta tag.
- **Confirmed pages** (`booking/confirmed/`, `contact/confirmed/`): `noindex,nofollow` meta, no canonical, never in the sitemap. Their GSC entry reads "Excluded by 'noindex' tag" — that state is intentional and validates as Passed.
- **Retired/moved URLs** get a 301 rule in `_redirects` (repo root). Expect a "Page with redirect" row in GSC afterward; it is informational, cannot pass validation by design, and needs no action.
- **`404.html`** at the repo root is load-bearing: its presence switches Cloudflare Pages from SPA fallback (serve the homepage HTML for ANY unknown path with a 200) to real 404 responses. Without it, every junk URL becomes a homepage duplicate. Never delete it.
- **Domain canonicalization** is handled outside the repo: Cloudflare zone rules 301 `www` → apex and HTTP → HTTPS. Canonical tags assume the apex form; GSC "Duplicate without user-selected canonical" or www-URL entries usually mean one of those zone rules was disturbed.
- **GSC practice:** submit `sitemap.xml` once under the apex property; re-validate noindex/canonical-type rows after fixing them; use URL Inspection → Request indexing sparingly (a handful of key pages, never the whole list). "Discovered / Crawled – currently not indexed" on a small site after a restructure is normal backlog and self-resolves.

## Shared fragments (components/)

Shared HTML lives in `components/` so it is written once and adopted per page. No build step: each page holds a placeholder plus the loader, and the loader swaps the placeholder for the fetched fragment at runtime.

```html
<div data-include="/components/footer.html?v=1"></div>
<script src="/components/html-include.js?v=1"></script>
```

Current fragments:

- `header.html` — full header tile (brand row + nav bar with section menu). Used by every page except the homepage; see "Shared header component" below.
- `footer.html` — standard site footer (`footer#footer` > `.site-footer`: brand + links row: "Contact Me", Privacy, Terms). Used by every page except the homepage; booking/ and booking/confirmed/ inject it too (booking.css restyles it for the booking theme). Footer styling lives in `assets/css/site-pages.css` (`#footer .site-footer` rules); do not duplicate it into other stylesheets.

Not adopted (deliberately): the homepage (`index.html`) and the booking confirmation page (`booking/confirmed/`, whose footer carries context-specific links) keep their own inline footers and styles (`homepage.css`, `booking/booking.css`). `site-shell.css` is loaded by all pages including those, so do not move fragment-specific CSS there — it would leak onto the excluded pages.

Conventions:

- Bump `?v=` on the `data-include` attribute in every page that references a fragment whenever that fragment's markup changes (same rule as booking assets, above).
- Links inside fragments use absolute paths (`/contact/`); all pages are served from the domain root, so fragments need no per-page path logic.
- The pattern is not footer-specific: any future shared fragment follows the same form — one placeholder + one fragment file in `components/`, styled by whichever stylesheet family the adopting pages already load.

## Shared header component (components/header.html)

Every page except the homepage renders its header tile from **one fragment** — the full tile (brand row + unified nav bar with back disc, 4-button section menu, home disc) lives in `components/header.html`; the former per-page tile markup and the separate `page-nav.html` menu fragment were absorbed into it. Each page is a single line:

```html
<div class="intro-tile-slot" data-include="/components/header.html?v=NN"></div>
```

- **Slot reservation:** while the fetch is in flight, the placeholder's `.intro-tile-slot` class (CSS in `site-shell.css`) holds the tile's final height (184px desktop, 116px mobile) so content below never jumps. The class is consumed on injection.
- **Back link:** defaults to `href="../"` — which only works because tiles exist at exactly one directory depth site-wide (keep that rule). Override with `data-back="/services/"` (booking does this); omit entirely with `data-no-back` (the two confirmation pages). The back link carries `id="nav-back"`; `booking/app.js` and `main.js` hook it for same-site history behavior — don't remove the id.
- **Current-section highlight:** `html-include.js` marks the menu link matching the URL's first path segment with `aria-current="page"` + `.is-active` (filled white chip).
- **Brand row:** `logo_icon.png` + the studio name link home; legibility over the animated background via drop-shadow/text-shadow; scales down on small phones (40px mark / 20px name).
- **Pixel-locked nav:** sizes in px with an explicit typeface so booking's 17px `CFBooking` root can't inflate or re-typeface the bar.
- **Booking flow:** `booking/index.html` uses the fragment with `data-back="/services/"`; the nav-back fallback in `app.js` is a plain history step (the form has no wizard steps anymore). The two confirmation pages place the header above their centered success panel.
- **Excluded:** the homepage keeps its own full-page header design (not this component). The old banner-image header design (full-bleed `images/headers/*.webp` + `:has()` overlay) was removed with the brand-row tile; no page carries `.page-banner` and the banner CSS is deleted.
- **No-JS:** pages without JavaScript show no header tile (fragment requires the loader). Accepted trade-off; the homepage and booking forms remain fully usable without it.

## Gallery structure

The gallery is **flat**: seven albums sit directly under `/gallery/` — `portraits`, `wedding`, `cyclegearbikenights`, `film`, `hyattshootingcompetitions`, `monroeairshow`, and `nature`. The former `/gallery/events/` hub was removed and the three event galleries moved up one level; the Charlotte album was retired (301 to `/gallery/`).

- Hub (`gallery/index.html`) renders albums as square full-bleed tiles, 3-up (2-up on mobile), with the title overlaid on the cover image. See `.album-list` / `.album-card` in `site-pages.css`.
- Display names differ from slugs: Film Photos = `film/`, Shooting Competitions = `hyattshootingcompetitions/`, Airshows = `monroeairshow/` (slug kept for URL stability; may later move to `airshows/` with a 301 + sitemap/canonical update).
- Old URLs 301-redirect via `_redirects` at the repo root (Cloudflare Pages). If a gallery page moves again, add a redirect line there.
- Canonical tags and `sitemap.xml` point at the new URLs; keep them in sync with any move.
- Image folders mirror the page folders: `images/gallery/<name>/`. All gallery media is WebP — gallery images are resized to 2000px long edge (q82, no upscaling); hub covers are 800×800 square (q80), named `<name>_cover.webp`.
- `images/services/` mirrors the service pages; `booking/app.js` maps each shoot type to its sidebar photo (see `PACKAGE_IMAGE` there) — those paths are load-bearing for the booking form. The professional-portraits branch reads `images/services/portraits/portrait*.webp`.

## Variables

All read via `env.*` inside Functions; set in Cloudflare dashboard (prod) or `.dev.vars` (local).

| Variable | Purpose | Required |
|---|---|---|
| `TURNSTILE_SECRET` | Server side of the Turnstile widget | Yes |
| `RESEND_API_KEY` | Sends contact + booking notification email | Yes |
| `BOOKING_OWNER_EMAIL` | Owner mailbox notifications are sent to | Yes |

## Domain/email infrastructure (context you shouldn't touch casually)

- DNS is Cloudflare. MX points to **Zoho** (3 records), plus SPF/DKIM (`zoho` selector TXT) and DMARC. Cloudflare Email Routing is **disabled** — it was removed when mail moved to Zoho.
- The contact/booking notification path is: form → `functions/api/*` → Turnstile verify → Resend send → `cole@cyberflight.studio` (Zoho).
- Changing MX/DKIM/SPF affects all mail for the domain. Ask before touching DNS or Cloudflare account settings.

## Design principles (enforced, not aspirational)

1. **No frontend frameworks or new dependencies.** Vanilla only. If a change seems to need a library, it doesn't.
2. **Never trust the client.** Every booking field is revalidated in `lib/booking-form.mjs` (branch rules, group-size bounds, future-date sanity, phone digits); the server owns email composition, and prices stay out of the form entirely — they live on the services pages and are confirmed by the owner offline.
3. **Clean URLs via directory structure:** each page is `<dir>/index.html`. Keep that pattern for new pages.

## Stylesheet ownership

- `site-shell.css` — shared blueprint, loads on all 20 pages: reset, fonts, typography, background, header tile, footer, page states, the floating-box layout and the unified nav bar. Homepage and booking load it, so it must stay page-agnostic.
- `site-pages.css` — content-page layer (about / gallery / services / contact / privacy / terms + the footer fragment styling). The homepage and booking pages must never be affected by it.
- `homepage.css` / `booking.css` — the two single-purpose files. The homepage footer is intentionally its own copy; keep it in sync manually.
- **Shared page family:** the `.packages-page` CSS family (intro, tagline, package-card tiles, information, CTA) is used by `services/graduation`, `services/realestate`, `services/portraits`, and `services/wedding` — do not rename or trim members without checking all four pages.
- **Booking form rhythm:** spacing is owned by one rule set in `booking.css` ("Vertical rhythm"): 24px between direct children of `#booking-form`, 12px between fields inside a block, and a block's last field contributes no margin (blocks own their spacing). Never adjust individual seams; new branches inherit the model.

## Working conventions for agents (learned the hard way)

- **Never push, commit, deploy, delete data, or change Cloudflare settings without explicit per-action approval.** When asked for "comment and code", reply with exactly the pastable commands and nothing else.
- **Verify locally before proposing any push.** The deploy-then-see loop is the most expensive mistake this project has.
- **Ask, don't assume, on scope.** The author fixes scope precisely (e.g. "only the booking folder"). Confirm which files a change touches before making it.
- **One real fix beats three guesses.** Before "fixing" an error, reproduce it locally and name the failing line. Guess-fix cycles burned more trust than any other behavior.
- **Windows note:** use npm scripts (`npm run ...`), not bare `npx` — `npx.ps1` trips PowerShell's execution policy on this machine.

## Known gotchas

- One Turnstile widget/sitekey pair covers any page on the domain; don't create per-form widgets.
- `booking/app.js` is the single frontend brain for the whole flow; large string-surgery edits on it have corrupted files before. Prefer small, verified edits.
- New shoot type = one dropdown option + one branch fieldset + one section in `lib/booking-form.mjs` + a `PACKAGE_IMAGE` entry + tests. Nothing else moves.
- Owner-email buttons are plain deep links: Text / Call = `tel:`, calendar = a Google Calendar **template link**, Maps = `maps/search/?api=1`. Any new button is a link built in `lib/booking-form.mjs` — no APIs, no tokens.

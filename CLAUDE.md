# Eurostyle Landscape website: notes for Claude

The live site is https://eurostylelandscape.com. The business name is **Eurostyle Landscape** (one word: the DBA on
the NJ HIC registration and the Google Business Profile name); the legal name is SN Landscaping LLC. This repo's `main` branch is the real source and matches what is
deployed. Read `README.md` for the structure, lead flow and tracking. This file covers how to work on it safely,
including from a cloud session.

## Setup

- **Node 22.22 or newer** (Astro 7 requires it). Check `node -v` first; if it is older, install Node 24 before
  anything else.
- `npm ci`
- Create `.env` (git-ignored) with the two public tracking IDs listed in `README.md` → Tracking:
  `PUBLIC_META_PIXEL_ID` and `PUBLIC_GA4_ID`. Without them the build silently drops the Meta Pixel and GA4 from
  every page, so never deploy a build made without `.env`.
- Secrets (`GHL_TOKEN`, `LEAD_BACKUP_URL`, `META_CAPI_TOKEN`, `TURNSTILE_SECRET_KEY`) exist only in Cloudflare. They are never in this
  repo, `.env` or chat, and you don't need them to build.

## Commands

| Task | Command |
| --- | --- |
| Build | `npm run build` |
| Type check | `npm i --no-save @astrojs/check typescript`, then `npx astro check` (expect 0 errors) |
| Run the built Worker locally | `npx wrangler dev --config dist/server/wrangler.json --port 8788` |
| Deploy | `npx wrangler deploy` (needs `CLOUDFLARE_API_TOKEN` set in the environment; see below) |

On Windows PowerShell use `npm.cmd` / `npx.cmd`.

## Rules

1. **Keep the live setup.** When handoff notes or designs conflict with what is live, the live setup wins:
   - leads go to GoHighLevel, with the Google Apps Script sheet as backup (not Brevo or other form services)
   - every quote form requires **email** and **"When are you ready to start?"** (`timeline`); the GoHighLevel
     thank-you email and Meta match quality depend on email. Main-site forms also require **Property type**
     (`property_type`: Home / Commercial property); `/api/lead` checks the value but accepts a lead without it, so a
     page cached from before the field still gets through
   - phone taps send GA4 `click_to_call` (a key event) and Meta `Contact`
   - Microsoft Clarity (project "Eurostyle Landscape", `CLARITY_ID` in `src/lib/site.ts`, loaded by
     `src/components/Tracking.astro` on every page including `/lp/*`) runs only on the hostname eurostylelandscape.com,
     so local and preview builds don't record sessions. Live since 2026-12-16 (PR #12); the privacy policy's
     "Advertising and analytics" section describes it (added 2026-12-16 at the owner's request)
   - the bot trap field is `website`; every lead form also has Cloudflare Turnstile and a hidden `ts` (page-load time),
     both from `src/components/Turnstile.astro` (site key hardcoded there). `/api/lead` drops a filled `website` or a
     form sent under 3 seconds after page load with a quiet 200, and verifies the Turnstile token with the
     `TURNSTILE_SECRET_KEY` Cloudflare secret (400 "Please confirm you're not a robot" if it fails) before anything is
     saved or sent. Local tests: pass Cloudflare's test secret `1x0000000000000000000000000000000AA` (passes) or
     `2x0000000000000000000000000000000AA` (fails) with `--var TURNSTILE_SECRET_KEY:...`; without it the check is skipped
   - the header and footer use the client's own logo, the transparent `src/assets/logo/esl-logo-on-light.png` (light
     backgrounds) and `esl-logo-on-dark.png` (dark backgrounds, including the `/lp/*` pages)
   - the main website never links to the ad pages (`/lp/*`)
   - the GoHighLevel chat widget (`GHL_CHAT_WIDGET_ID` in `src/lib/site.ts`, see README) stays off the ad pages
     (`/lp/*`, `/free-design-consultation`)
2. **Ask before deploying** and before pushing to `main`. Deploys go live immediately.
3. **Never send a valid lead to the live site without asking.** It creates a real GoHighLevel contact, emails the
   client an owner alert, and counts as a real Lead in Meta. Test against a local Worker with a fake backup:
   `wrangler dev ... --var LEAD_BACKUP_URL:http://127.0.0.1:8799/` plus a tiny server that answers `{"ok":true}`.
4. **Keep test traffic out of real analytics.** Local pages built with the real `.env` send real GA4 hits. Env
   overrides don't beat `.env` here, so for tests swap the IDs in the build output only
   (`sed -i 's/<GA4 id>/G-TEST000000/g; s/<pixel id>/1234567890/g'` over `dist/client` and `dist/server`), and
   run a clean `npm run build` before any deploy. The Meta dataset only accepts events from
   eurostylelandscape.com.
5. **This repo is public.** Don't commit `.env`, tokens or anyone's account login email. The street address
   (`STREET_ADDRESS` in `src/lib/site.ts`) was approved for the website on 2026-11-21. Since 2026-12-01 it is also
   shown on the Google Business Profile (66 Douglas St, Sayreville, NJ 08872, with the service areas kept), so the
   website, schema and GBP use the same address.
6. Check results yourself before reporting them (open the live page, read the Worker log with
   `npx wrangler tail euro-style-landscape`).

## Deploying from a cloud session

`wrangler deploy` needs a Cloudflare API token in the environment as `CLOUDFLARE_API_TOKEN`. The site owner creates
it in the Cloudflare dashboard (My Profile → API Tokens → "Edit Cloudflare Workers" template, limited to this
account) and adds it to the cloud environment's settings. Never paste it into chat or commit it. Without the
token, build and push, and the owner deploys from their computer.

## SMS consent (A2P 10DLC)

- Every quote form includes `src/components/SmsConsent.astro`: two optional, unticked boxes (texts about the
  request, marketing texts) linking `/terms` and `/privacy-policy`. Never make them required or pre-tick them;
  carriers reject the A2P registration if you do.
- `/api/lead` tags the GoHighLevel contact `sms-consent-service`, `sms-consent-marketing` or `sms-no-consent` and
  adds an "SMS consent" line to the note. GoHighLevel text workflows should only text contacts with the matching tag.
- `/terms` holds the SMS terms; keep its wording, the consent boxes and the privacy policy's Text messages section
  in step.

## Ad campaign pages (`src/pages/lp/`)

- Eight `noindex` pages for the fall cleanup and rebuild-or-refresh ads, kept out of the sitemap. They use
  `src/layouts/CampaignLayout.astro`, not the site header and footer.
- They were converted from the `lp-*.dc.html` design files in the client handoff folder (not in this repo). The
  converter was a one-off, so edit the `.astro` files directly.
- `src/lib/campaigns.ts` holds each form's `source`, the extra service options `/api/lead` accepts from those
  sources, and `OFFER_ON` (the "first month free" offer, off until the client confirms it in writing).
- **20% new client offer** (handoff `UPDATE-3-OFFERS.md`, matches the running ads): `NEW_CLIENT_OFFER_ON` in
  `src/lib/campaigns.ts` turns it on or off on all eight pages. Off hides every offer piece and the offer FAQ, puts
  back the regular wording, and makes the forms send `offer: none`. The client ends it after the season. The
  pieces are in `src/components/campaign/offer/` and `src/styles/campaign-offer.css`; keep the offer copy word for
  word. The lead forms send `offer: new-client-20-off` (on `/lp/rebuild-or-refresh` only with the Refresh choice),
  which shows in the GoHighLevel note, and the Lead / `generate_lead` events carry `offer: new_client_20` or `none`.
- The same `NEW_CLIENT_OFFER_ON` switch also controls the offer on the main site: the olive top bar, the hero pills,
  the offer bands, the Services and Home service-card tags, the Contact "Reach us" row, the sidebar "New client offer"
  link and the offer FAQs (wrapped in `{NEW_CLIENT_OFFER_ON && (...)}` in `src/components/pages/`; `offer: true` in
  `src/data/faqs.json`).
- Their colours follow the update 7 restyle (website greens, olive, tint); each campaign keeps its own accent colour
  and script font. `/free-design-consultation` also uses Barlow / Barlow Condensed (overrides in `LandingLayout`).
- Update 9 (`UPDATE-9-AD-PAGES.md`): `/lp/leaf-cleanup-quote` has the hero line, the "Fall spots booking now" pill, a
  Google rating line above the submit button and a reviews section; `/lp/leaf-cleanup` has a hero rating line, reviews
  and a "Good to know" FAQ (the offer question follows `NEW_CLIENT_OFFER_ON`); `/free-design-consultation` has the new
  hero, reviews after Before & after, and `ConsultForm` (QuoteForm's `consult` variant: "What's your project?" sent as
  `service`, optional budget, rating line, "Book My Free Consultation" since Dec 22) in both places. The ad pages' reviews are the website's
  real Google reviews, word for word (reviewer name + "Google review" only), with no review schema. The rating, count
  and "Read more on Google" link come from `src/data/reviews.json`.
- `?h=` swaps the headline on `/lp/landscape-cleanup-quote` (`fall`, `overgrown`, `offer`) and the hero on
  `/lp/rebuild-or-refresh` (`2027`, `fall`).

## Website pages (handoff updates 6–7 redesign)

- All website pages share `src/styles/site.css` and `src/components/site/` (top bar, header with Services / Areas
  dropdowns and "Who We Serve" after Commercial, footer with social icons, mobile bar, sidebar, quote section, review
  cards). Don't import `global.css` on website pages: its `.btn`, `.h2` etc. clash with `site.css`.
- Page bodies are in `src/components/pages/` (converted from the handoff's `design/*.dc.html`, last in update 10; edit
  them directly, copy word for word from the designs). Routes keep the SEO values and JSON-LD; service and town SEO values
  are in `src/data/service-pages.json` and `src/data/towns.json`. Captions and alt text: where the owner named a photo (job + town, e.g. "Paver patio
  installation and seating wall in Milltown, NJ"), the caption and alt text are that name and nothing else (on Our Work
  it's the card title); photos he didn't name have a short title plus a one-sentence description (`.phd`), and the alt
  text is that sentence.
- FAQPage JSON-LD comes from `src/data/faqs.json`: when you change a question on a page, change it there too.
- 16 services in two groups (`src/data/service-pages.json`, in menu order, each with `group`; update 10, plus Landscape
  design and Driveways in the Dec 2 SEO update): **Build**: Construction & landscape construction, Landscape design,
  Pavers & patios, Driveways, Retaining walls, Masonry, Decks, Outdoor kitchens, Landscape lighting, Drainage, Fencing; **Care**: Landscape maintenance (`/services/lawn-maintenance`), Cleanups &
  property refresh, Snow removal, Planting & landscape install, Commercial services. The header Services dropdown is a
  2-column Build / Care grid (`.dd-menu.svc`), and the mobile menu (`.msh`) and footer (`.fth`) have the same headings
  (`serviceGroups` in `src/lib/servicePages.ts`). 19 towns (`src/data/towns.json`). Header, footer, Services page, Home,
  "Other services" and "Other towns we serve" follow those lists. The header and mobile menu button says "Book a free consultation" (Dec 22).
- The 19 town pages and About each list all 16 services as cards (same text on every town page); the Construction page
  opens with "Our design and hardscape services" (9 blocks), and the related service pages carry "Recent work nearby" /
  "We work in" lines linking the Monroe, Marlboro, Manalapan, Freehold and East Brunswick pages.
- The quote form's service options are in `src/data/services.json`; `/api/lead` also accepts the older names in
  `LEGACY_SERVICES`. `QuoteForm` takes an optional `cta` (submit label, default "Book my free consultation"; the
  `consult` variant defaults to "Book My Free Consultation").
- Each quote form sends a hidden `source` (`home`, `about`, `contact`, `our-work`, `services`, `service-areas`,
  `who-we-serve`, `service-<key>`, `service-area-<town>`); `/api/lead` accepts only those and tags the contact.
  Service pages preselect their service (Commercial: property type).
- Google rating, review count, the "Read all on Google" link and the six reviews (word for word) are in
  `src/data/reviews.json`. The link opens the Google Business Profile (Maps CID link). No review or rating markup.
- `SOCIAL` in `src/lib/site.ts` feeds the footer icons and the JSON-LD `sameAs` (`business()` in `src/lib/schema.ts`).
- Photos go through `src/components/site/Img.astro` (AVIF/WebP srcset, lazy below the fold; the first hero image is
  eager with `fetchpriority="high"`). Videos (`public/videos/`) are silent: controls, poster, `playsinline`,
  `preload="none"`, never autoplay.
- `/services` keeps the anchors `#construction`, `#lawn-maintenance`, `#cleanups`, `#snow-removal`, `#fencing`,
  `#planting`, `#commercial` (ad pages link to some). `/our-work` has a sidebar link per project group.
- `/service-areas` (a list of the towns) isn't in the designs; it exists so the breadcrumb JSON-LD points to a real page.
- The address (`LOCATION`, now the full street address) links to `MAPS_URL` = `GBP_URL` in `src/lib/site.ts`, the
  Google Business Profile's Maps CID link. The NJ HIC number (`LICENSE`) is in every footer's copyright line, the
  Contact page and the "Are you licensed and insured?" FAQ answers (keep `src/data/faqs.json` in step). NJ law requires
  it in all advertisements.
- SEO update (Nov 27–Dec 1 2026, `SEO-UPDATE-NOV27-DEC1.md`): new titles (60 characters or fewer) on Home, Services,
  `/service-areas` and 9 service pages; service-and-area H1s on all 14 service pages; the Construction page opens with
  "Our hardscape services" (7 blocks linking the build pages); Landscape maintenance has "Your lawn care, season by
  season" and "How pricing works"; the Home construction rows link their service pages.
- Cost guides: `/guides` (hub, CollectionPage JSON-LD) and `/guides/french-drain-cost-nj`, `/guides/retaining-wall-cost-nj`,
  `/guides/paver-patio-cost-nj` (Article + BreadcrumbList + FAQPage) from `src/pages/guides/` and `src/lib/guides.ts`,
  bodies in `src/components/pages/guide*.astro`. No dollar figures, on purpose. Forms send `source` `guides` or
  `guide-<key>` and preselect the guide's service. Linked from the footer Company column ("Guides") and the "Wondering
  what it costs?" line on Drainage, Retaining walls and Pavers & patios.
- SEO update (Dec 2 2026, `SEO-UPDATE-DEC2.md`): `/services/driveways` and `/services/landscape-design`; Masonry concrete,
  Outdoor kitchens pergola, Fencing types, Drainage cost, Lighting gallery groups, Planting sod and Commercial
  properties sections; Edison, Old Bridge, Woodbridge, Perth Amboy and Sayreville rebuilt with local photos first and a
  short local FAQ; driveways in every services FAQ; no aeration or fertilization anywhere; 96 reviews; every title in
  the handoff's table.
- The SEO handoff designs say "Euro Style Landscape" in page text (the Dec 2 notes keep it until the client confirms)
  and have no street address or HIC number: the live site's Eurostyle name, address and HIC number win (rule 1). The
  page bodies were re-converted from the Dec 2 designs and those live edits re-applied (`Eurostyle`, the HIC number in
  the licensed-and-insured answers, `{LOCATION}` on Home); Contact keeps its live body.
- SEO update (Dec 16 2026, `SEO-UPDATE-DEC16.md`): `alternateName` ["Euro Style Landscape", "Euro Style"] on the business
  JSON-LD (`business()` and the guides' publisher), homepage title "Eurostyle Landscape | Landscaping Company in
  Sayreville, NJ" plus WebSite JSON-LD, the 19 town titles and metas in `src/data/towns.json`, "snow removal" linked to
  `/services/snow-removal` in the home and town services FAQs. Held back at the owner's request (Dec 16): the Snow
  removal page part (three new sections #who, #options, #work, 9 FAQs, new meta description); the snow page is as
  before. The Dec 16 designs' footer ("Powered by Digital Services Master", copyright without the business
  name or HIC number) was not part of the listed changes and was not applied.
- Town pages update (Dec 18 2026, `TOWN-PAGES-UPDATE-DEC18.md`): project spotlights (#spotlight) on Sayreville, Perth
  Amboy, New Brunswick, South River, Monroe and Edison; Monroe and Edison service sections (#popular); New Brunswick and
  South River work sections show nearby jobs (captions say the town); 2 new FAQs each on New Brunswick and South River,
  whose services FAQ answer now uses the shorter list ending "See all services"; town links in the "in your town"
  sections of 10 service pages. The designs' footer was again not applied.
- Monroe and Edison update (Dec 29 2026, `MONROE-EDISON-UPDATE-DEC29.md`, SEO plan item 4): Monroe has the new hero
  intro, "Landscape design and hardscaping in Monroe" (#design, before #popular, sidebar "Design & hardscaping") and 2
  new FAQs (8); Edison has "Clearing overgrown yards in Edison" (#clearing, before #know, sidebar "Clearing overgrown
  yards"), its "Bush, tree & stump removal" item links to #clearing, and 1 new FAQ (7). New meta descriptions for both
  in `src/data/towns.json`; titles unchanged. The clearing text covers yard-scale bush, tree and stump removal only.
- Consultation buttons (Dec 22 2026, `CONSULTATION-BUTTONS-DEC22.md`, labels only): the header and mobile menu button
  on every website page (the owner chose every page, not only Home) and the Home hero button say "Book a free
  consultation"; on `/free-design-consultation` the mobile hero button says "Book a free consultation", the sticky bar
  "Book my free consultation" (wraps onto two centered lines at 320px), and `ConsultForm` has the heading "Book your
  free consultation" and the submit button "Book My Free Consultation".
- `/privacy-policy` and `/terms` use `BaseLayout minimal` (logo + "Back to website"); keep their live text.

## Open items (as of 2026-12-29)

- Client to confirm (Dec 29): whether he does larger lot or land clearing in Edison (the #clearing text covers
  yard-scale work only), the 12 Monroe and 12 Edison neighborhoods named on those pages, and Google reviews and one
  case study (problem, materials, timeline, client quote) from Monroe and from Edison.
- After the Dec 29 update goes live: request indexing for /service-areas/monroe and /service-areas/edison.

- Client to provide (Dec 18): 2–3 Google reviews from clients in or near Perth Amboy, Sayreville, South River and New
  Brunswick (first name and town), more job photos from inside Perth Amboy, South River and New Brunswick, case study
  details for one job per town, and permit and timeline answers before those FAQs are added. Edison's service list
  shows "Bush, tree & stump removal" (tree work is still on the client's to-confirm list).
- Not yet applied (Dec 16 handoff, section 5): the new Snow removal page sections, FAQs and meta. Before adding them,
  the client confirms per-storm snow service, plowing for residential driveways, and the "every time it snows"
  seasonal-contract wording (same text as the snow ad pages).
- After the Dec 16 update goes live: request indexing for the home page and the 19 town pages.

- Client to confirm (update 10): that he builds decks (decks aren't on his list of construction services, but the
  new /services/decks page and the "Deck installation" form option say he does), and whether he offers lawn aeration
  and fertilization, which the older "Local know-how" text on six town pages mentions (East Brunswick, Freehold,
  Manalapan, Marlboro, Old Bridge, Woodbridge).
- Client to confirm (SEO update): snow removal contract terms and response times, whether he offers aeration and
  overseeding (left out of the lawn care season plan on purpose), and whether he builds decks.
- Client to confirm (Dec 2): price ranges and the materials and brands he uses, Perth Amboy job photos, and whether to use
  "Eurostyle Landscape" in the page text (the site already does, since the rename commit).
- After the Dec 2 update goes live: request indexing for /services/driveways, /services/landscape-design and the Perth
  Amboy, Sayreville, Edison, Old Bridge and Woodbridge pages.
- After the SEO update goes live: request indexing in Search Console for the 4 guide pages and the changed service pages.
- After update 10 goes live: request indexing in Google Search Console for the 5 new service URLs and the Monroe,
  Marlboro, Manalapan, Freehold and East Brunswick pages.

- Client to confirm: haul-away and whether they need to be home for the estimate, the town list, 2027 start
  timing, and the privacy policy text. ("Licensed & insured" was confirmed by the client in handoff update 3.) Remove the privacy page's
  `noindex` only after they approve it.
- Client to confirm (updates 4–7): whether snow removal is offered to homes as well as commercial properties, the
  Monroe page's lines about adult communities / HOAs, which fence materials they install (the Fencing page names
  none), that they did the church paver project and are happy to show it, that they want the tree work shown (tree removal
  isn't one of the listed services), any other commercial audiences for Who We Serve (HOAs, retail, offices),
  "Belgian" vs "Belgium" block, whether "Property refresh" stays in the new-client offer, names for the photos
  without owner names, and whether to keep "Eurostyle" inside Jennifer W.'s quote (written as she posted it).
- Reviews are a snapshot (4.9 from 100, per the Dec 29 handoff `REVIEW-COUNT-100-DEC29.md`; count in `src/data/reviews.json`). Pulling them live needs a Google Places API key.
- The Google Apps Script backup (`docs/google-apps-script-lead-backup.gs`) now has Property type and Source columns;
  paste the new version into the script and redeploy it for the backup sheet to show them.
- No ads point at the campaign pages yet.
- Real lead delivery from a campaign page has been tested once (GoHighLevel and Meta received it), but it updated
  an existing test contact, so the GoHighLevel thank-you and owner-alert emails are not yet confirmed for these
  pages.
- Lighthouse mobile 90+ on the campaign pages is unmeasured. On large desktops four hero photos are 219–406 KB,
  over the ~200 KB target; on phones they are 25–41 KB.

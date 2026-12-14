# BradleyMinnich.com

The official creator website for Bradley Minnich / Brad the Fun Man. Warm ivory backgrounds, editorial serif headlines, authentic Instagram photography, compact destination cards, real YouTube content, and consistent pages for fans and partners.

## Architecture and deployment

This keeps the existing dependency-free static architecture, GitHub repository, custom domain, HTTPS, and GitHub Pages hosting. Node 20+ builds static HTML to `_site/`; only that directory is deployed. Python's standard library retrieves official YouTube metadata. No framework or paid dependency is required in production.

GitHub Pages uses `.github/workflows/site.yml` to validate and publish on `main` pushes and daily at 10:27 UTC. Branches and PRs run validation without publishing. `CNAME` retains `bradleyminnich.com`; DNS is unchanged. GitHub Pages must have `build_type: workflow` (Actions source). `npm run build` creates a complete local preview; `python3 -m http.server 8765 --directory _site` serves it. `npm test` checks HTML, links, structured data, form security, and stale-video behavior. `npm run check` checks JavaScript syntax.

## Pages

`/`, `/watch/`, `/watch/<YouTube-ID>/`, `/links/`, `/shop/`, `/partnerships/`, `/media-kit/`, `/giving-back/`, `/real-estate/`, `/about/`, `/contact/`, `/privacy/`, `/terms/`, `/sitemap/`, plus a branded 404.

Product pages `/shop/<slug>/` are generated only for verified, available products with a price, authentic images, and hosted checkout URL. No unavailable products or fabricated prices are published.

Legacy `/sponsor/` and `/collaborate/` lead to `/partnerships/`; `/work/` leads to `/real-estate/`; `/blog/` leads to `/about/`; `/videos/` leads to `/watch/`; `/merch/` leads to `/shop/`. On GitHub Pages these are immediate HTML redirects with canonical targets. `_redirects` supplies HTTP 301 rules for compatible hosts. GitHub Pages cannot configure arbitrary HTTP 301 status codes. Old title changes do not change permanent YouTube-ID URLs.

## Updating content

Edit `content/site.json`, run `npm test`, review locally, commit, and push to `main`:

- `intro`, `portrait`, `socials`, and `bioLinks`: homepage, profile, social destinations, bio links and order.
- `featuredVideoIds`: featured video filter.
- `videoOverrides`: `{ "VIDEO_ID": { "format": "shorts" | "long" | "unknown", "hidden": true } }`; run sync after changing classification.
- `audienceStats`: verified values with source URL and verification date. Values older than 90 days are hidden from the website. Refresh the PDF separately when changing statistics.
- `partnerships`: real case studies with `brand`, `description`, `url`; hidden when empty.
- `offers`: `brand`, `description`, `code`, `url`, `visible`, `startsAt`, `expiresAt`, `disclosure`; inactive/expired offers are hidden automatically.
- `initiatives`: factual `title`, `description`, `url`, optional `image` and `date`.
- `projects`: public title, location, status, description. Keep private parcel, financial, and legal details out of this file.
- `commerce`, `contact`, and `analytics`: see below.

No admin interface, database, newsletter form, fake reviews, unsupported impact claims, or unverified brands are exposed. Optional email subscriptions and press content should only be enabled after a provider or verified content exists.

## YouTube: working daily recent-upload sync

Channel: `UC_NRDckd5kGhQE586q6jJTQ` / `@bradthefunman`. The launch imports 15 recent public videos from the **official YouTube Atom feed**, including original titles, descriptions, thumbnail URLs, publication dates and public view counts. The feed identifies Shorts through its official `/shorts/` URLs. Duration is displayed only when supplied by the Data API. No YouTube pages or videos are scraped or rehosted.

`npm run sync:youtube` refreshes the catalog. The scheduled deployment does this automatically. Generated catalog metadata is ignored by Git and never committed to repository history. A last-known catalog is retained in the expiring Actions cache during temporary failures and stops appearing in newly built pages after 30 days. Public pages and video sitemap are generated for eligible videos; metadata is escaped and JSON-LD is serialized safely. Players load from `youtube-nocookie.com` only after a visitor clicks Play. Share, search, formats, latest/popular sort, featured filter, and progressive loading work in the browser.

### Enable the complete catalog

1. Enable YouTube Data API v3 in a Google Cloud project.
2. Create an API key restricted to YouTube Data API v3. Store it as the repository Actions secret `YOUTUBE_API_KEY`, never in `site.json` or browser JavaScript.
3. Run the website workflow manually once.
4. Confirm the log says `YouTube Data API v3`, not `Atom feed`, and check `/build-info.json` after publication.

With a key, the script pages through the channel's full uploads playlist, fetches videos in batches of 50, deduplicates IDs, refreshes all public metadata daily, and excludes unavailable/private/deleted and region-restricted items. Embedding restrictions produce a direct YouTube handoff instead of a player. An API failure preserves the complete prior catalog rather than replacing it with a partial feed. The Data API does not expose an authoritative Shorts flag: known feed classifications are retained, everything else remains `unknown` until a manual classification override is set. Never classify Shorts from duration alone.

The Atom feed only exposes recent uploads; the 207-video full-channel import is pending the API key. Daily publishing needs GitHub Actions enabled; scheduled workflows in inactive public repositories can be disabled by GitHub after prolonged repository inactivity. Check Actions if content stops refreshing.

Official references: [Data API channels](https://developers.google.com/youtube/v3/docs/channels/list), [YouTube developer policies](https://developers.google.com/youtube/terms/developer-policies).

## Commerce: existing Fourthwall preserved, Printify prepared

The prior repository linked four Fourthwall products, but public verification on December 14, 2026 redirects the store to its password page. Availability and current prices cannot be verified. The new shop retains a clearly labeled hosted-store link and existing-order guidance, with no purchasable placeholder products. No products were published, orders placed, or payments changed.

Recommended supported architecture: connect Printify to a supported hosted storefront (for example an existing Shopify or WooCommerce store). That provider owns secure checkout, payment confirmation, order IDs, fulfillment submission, shipping notifications, support, refunds, webhooks and duplicate-order prevention. This website only presents verified catalog data and hands off to provider product pages. Do not build a second order pipeline that would submit duplicate Printify orders.

`python3 scripts/sync-printify.py` supports authenticated GET-only, paginated catalog previews using `PRINTIFY_API_TOKEN` and `PRINTIFY_SHOP_ID`. It normalizes authentic mockups, variants, prices, availability and configured checkout links into ignored `.cache/printify-catalog.json` for review. It never publishes merchandise or submits orders. No Printify credentials or previous implementation exist in this repository or its Actions secrets.

To activate:

1. Complete the Printify shop and hosted-commerce connection, shipping settings, taxes, payment provider, size charts and return terms in those providers.
2. Add Printify token/shop ID as server-side environment values to inspect the real catalog. Keep `.cache` private.
3. Configure `commerce.checkoutLinks` by Printify product ID to the supported hosted product URLs. Verify in a provider's test environment, not with real customer orders.
4. Add only verified available entries to `commerce.products` with `slug`, `name`, plain-text `description`, `category`, `collection`, `currency`, `price` in integer minor units, `images`, `variants`, `available`, `checkoutUrl`, `sizeGuide` and `shipping`.
5. Set `commerce.status` to `live` and update `provider`, `url`, and `verifiedAt` only after public checkout works. The build automatically adds product pages, filters, structured data and sitemap entries.
6. Retain Fourthwall access until the replacement is operational. Use the hosted provider's own Printify integration for fulfillment webhooks and order idempotency.

[Printify official API documentation](https://developers.printify.com/).

## Contact and optional email delivery

Public business address approved by Bradley: **collabwithbradley@gmail.com**. The live site uses explicit email links that open a visitor's mail application. This does not claim server-side delivery. Instagram remains available as another contact route.

`functions/api/contact.js` is a prepared Cloudflare handler. GitHub Pages cannot run it. The form stays hidden unless `contact.endpoint` is configured. To use website submission, deploy the static site plus this function to a compatible serverless host or mount an equivalent same-origin `/api/contact` endpoint while preserving the public domain.

Required server-only configuration:

- `RESEND_API_KEY` and `CONTACT_FROM_EMAIL`: a verified Resend sender.
- `CONTACT_TO_EMAIL=collabwithbradley@gmail.com`.
- `TURNSTILE_SECRET_KEY`; set the matching `contact.turnstileSiteKey` in site config.
- `CONTACT_RATE_LIMITER`: a Cloudflare Rate Limiting binding with `limit({key})`; for example 5 requests per 60 seconds. The function refuses requests if protection is not configured. If using Pages instead of Workers, supply an equivalent supported rate limiter binding/adapter rather than relying on process memory.
- Optional `SITE_ORIGIN` (defaults to `https://bradleyminnich.com`), `PARTNERSHIP_TO_EMAIL`, and `MERCH_TO_EMAIL`.

Set `contact.endpoint` to `/api/contact` only after a staging request actually reaches the configured inbox. The handler enforces same-origin POSTs, JSON and length limits, field validation, honeypot, Turnstile success and hostname, rate limits, routing, and Resend idempotency. It reports success only after Resend returns a message ID. Tests mock all external services and send no emails. Production end-to-end form delivery remains pending hosting and credentials.

## SEO, privacy and analytics

Static, indexable HTML has unique titles, descriptions, canonical URLs, Open Graph JPEGs, sharing cards, semantic headings, descriptive image alt text, internal links, Person/WebSite/ProfilePage/BreadcrumbList/VideoObject schema, XML and video sitemaps, robots.txt, privacy and terms pages. Product schema is emitted only for available verified products. Add a Google Search Console HTML verification file under `assets` with a copy step, or add the exact verification meta tag to the build template; no verification identifier is fabricated.

Optional Plausible is off by default. Set `analytics.plausibleDomain` only after activating the matching domain. Named click events cover destinations, social/bio links, video opens and plays, affiliate offers, product/checkout handoffs, and delivered form submissions. Events exclude form text, visitor emails, searches and arbitrary URL parameters. Do Not Track disables event loading. Plausible attribution can handle UTM-tagged entrances when configured. No newsletter or email subscription is shown without a working provider and consent/unsubscribe workflow.

AdSense automatic ads were removed from rendered pages to maintain the requested simple, nonintrusive experience; the existing publisher's `ads.txt` remains. No account settings were changed. `_headers` supplies extra response headers for compatible future hosting, while a meta CSP and referrer policy work on GitHub Pages. GitHub Pages controls response-level security and cache headers; custom `_headers` is not interpreted by that host.

## Photography and media kit

The smiling portrait is from Bradley's authorized [Instagram post](https://www.instagram.com/p/Df00lzBgMlf/?img_index=2), November 16, 2026, image 2. The generated design-reference portrait was not used. Optimized local WebP sizes avoid expiring Instagram CDN links and provide responsive image sources. YouTube thumbnails remain official YouTube URLs.

`assets/bradley-minnich-media-kit.pdf` is the downloadable one-page media kit, containing verified Instagram follower information dated December 14, 2026, official links, a factual creator introduction, partnership formats, and the approved business email. No rates or invented campaign results are included. `scripts/create-media.py` regenerates it and the social image locally using Pillow, ReportLab and PyMuPDF, plus the listed system fonts; these authoring dependencies are not needed to build or deploy the website. Review the rendered PDF after content changes.

## Remaining external setup

- Full YouTube catalog: `YOUTUBE_API_KEY`.
- Commerce: public storefront and verified available catalog; Printify/checkout connection if replacing Fourthwall.
- Contact form: serverless endpoint, Resend, Turnstile and rate limiter; mailto links work now.
- Optional analytics: activate Plausible and set its domain.
- Optional Search Console: supply the actual verification value.
- Add verified campaigns, demographics, charities, press and project updates as they become available.

## Rollback

Revert the overhaul commit and restore the Pages source to `main` / root (`build_type: legacy`) to restore the previous static deployment. DNS and HTTPS do not need to change. Keep provider storefronts independent of website rollback.

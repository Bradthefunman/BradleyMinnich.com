import fs from "node:fs";
import path from "node:path";
import { icon } from "./icons.mjs";
const out = "_site";
const data = JSON.parse(fs.readFileSync("content/site.json", "utf8"));
const catalog = fs.existsSync("content/videos.json")
  ? JSON.parse(fs.readFileSync("content/videos.json", "utf8"))
  : { videos: [], updatedAt: null, source: "unavailable" };
const fresh =
  catalog.updatedAt &&
  Date.now() - Date.parse(catalog.updatedAt) < 30 * 86400000;
const videos = fresh ? catalog.videos.filter((v) => !v.hidden) : [];
const products =
  data.commerce.status === "live"
    ? data.commerce.products.filter(
        (p) => p.available && p.price && p.images?.length && p.checkoutUrl,
      )
    : [];
const esc = (x = "") =>
  String(x).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const json = (x) => JSON.stringify(x).replace(/</g, "\\u003c");
const nav = [
  ["Home", "/"],
  ["Watch", "/watch/"],
  ["Links", "/links/"],
  ["Shop", "/shop/"],
  ["Partnerships", "/partnerships/"],
  ["Giving Back", "/giving-back/"],
  ["Real Estate", "/real-estate/"],
  ["Contact", "/contact/"],
];
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
fs.cpSync("assets", `${out}/assets`, { recursive: true });
for (const f of [
  "CNAME",
  ".nojekyll",
  "ads.txt",
  "site.webmanifest",
  "_headers",
])
  if (fs.existsSync(f)) fs.copyFileSync(f, `${out}/${f}`);
const routes = [];
const social = (compact = false) =>
  data.socials
    .map(
      (s) =>
        `<a href="${esc(s.url)}" data-track="social-${s.icon}" target="_blank" rel="noopener noreferrer">${icon(s.icon, s.icon)}<strong>${esc(s.name)}</strong>${compact ? "" : `<span>${esc(s.handle)}</span>`}</a>`,
    )
    .join("");
const button = (label, href, dark = true) =>
  `<a class="button ${dark ? "dark" : ""}" href="${esc(href)}" data-track="${href.includes("/shop/") ? "merch-open" : label === "Choose options & checkout" ? "checkout-handoff" : esc(label)}">${esc(label)}${icon("arrow")}</a>`;
const portrait = (cls = "", lazy = true) =>
  `<img class="${cls}" src="${data.portrait}" srcset="/assets/media/bradley-portrait-320.webp 320w, /assets/media/bradley-portrait-640.webp 640w, /assets/media/bradley-portrait-960.webp 960w" sizes="(max-width:700px) 100vw, 40vw" width="1080" height="1350" alt="${esc(data.portraitAlt)}" ${lazy ? 'loading="lazy"' : 'fetchpriority="high"'} decoding="async">`;
const date = (value) =>
  new Date(value).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
const duration = (d) => {
  const m = d?.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  return m
    ? `${m[1] ? m[1] + ":" : ""}${m[2] || "0"}:${(m[3] || "0").padStart(2, "0")}`
    : "";
};
const videoCard = (v) =>
  `<article class="video-card" data-video-card data-title="${esc((v.title + " " + v.description).toLowerCase())}" data-format="${esc(v.format)}" data-popularity="${v.views || 0}" data-featured="${data.featuredVideoIds.includes(v.id)}" data-published="${esc(v.publishedAt)}"><a href="/watch/${v.id}/" data-track="video-open"><div class="video-image ${v.format === "shorts" ? "short" : ""}"><img src="${esc(v.thumbnail)}" alt="YouTube thumbnail: ${esc(v.title)}" width="480" height="360" loading="lazy" decoding="async"><span class="play-chip">${icon("youtube", "youtube")}<span>${v.format === "shorts" ? "Short" : duration(v.duration) || "YouTube"}</span></span></div><h3>${esc(v.title)}</h3></a><p class="meta"><time datetime="${esc(v.publishedAt)}">${date(v.publishedAt)}</time>${v.views != null ? " · " + Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(v.views) + " views" : ""}</p></article>`;
const productCard = (p) =>
  `<article class="product-card" data-product-category="${esc(p.category || "")}"><a href="/shop/${esc(p.slug)}/"><img src="${esc(p.images[0])}" alt="${esc(p.name)}" width="600" height="600" loading="lazy"><div><h3>${esc(p.name)}</h3><p>${new Intl.NumberFormat("en-US", { style: "currency", currency: p.currency || "USD" }).format(p.price / 100)}</p><span class="small-cta">Shop now ${icon("arrow")}</span></div></a></article>`;
const header = (current) =>
  `<a class="skip-link" href="#main">Skip to content</a><header class="site-header wrap"><a class="wordmark" href="/">Bradley Minnich</a><button class="menu-toggle" aria-controls="navigation" aria-expanded="false" aria-label="Open navigation"><span>Menu</span><svg width="21" height="18" aria-hidden="true"><path d="M1 3h19M1 9h19M1 15h19" stroke="currentColor" stroke-width="1.5"/></svg></button><nav id="navigation" aria-label="Main navigation">${nav.map(([label, href]) => `<a href="${href}"${href === current || (href !== "/" && current.startsWith(href)) || (href === "/partnerships/" && current === "/media-kit/") ? ' aria-current="page"' : ""}>${label}</a>`).join("")}${button("Work With Me", "/partnerships/")}</nav></header>`;
const footer = () =>
  `<footer class="site-footer"><div class="wrap footer-grid"><div class="footer-bio"><a class="wordmark" href="/">Bradley Minnich</a><p>Official site for Bradley Minnich — creator, entrepreneur, and the guy behind Brad the Fun Man. Videos, everyday adventures, and projects beyond the camera. Based in New Hampshire.</p></div><div><h2>Explore</h2><a href="/">Home</a><a href="/watch/">Watch</a><a href="/shop/">Official merchandise</a><a href="/links/">Links</a></div><div><h2>Work With Me</h2><a href="/partnerships/">Sponsor / Partner</a><a href="/media-kit/">Media kit</a><a href="/contact/">Contact</a></div><div><h2>More</h2><a href="/giving-back/">Giving Back</a><a href="/real-estate/">Real Estate & Ventures</a><a href="/about/">About</a></div><div class="footer-social"><h2>Follow Bradley</h2>${data.socials.map((s) => `<a href="${s.url}" data-track="social-${s.icon}" target="_blank" rel="noopener noreferrer">${icon(s.icon, s.icon)}${esc(s.handle)}</a>`).join("")}</div></div><div class="wrap footer-bottom"><span>© <span data-year>${new Date().getUTCFullYear()}</span> Bradley Minnich. All rights reserved.</span><div><a href="/privacy/">Privacy Policy</a><a href="/terms/">Terms</a><a href="/sitemap/">Sitemap</a></div></div></footer>`;
function page(
  route,
  title,
  description,
  body,
  { schema = [], noindex = false, type = "website" } = {},
) {
  const url = data.url + route;
  const breadcrumbs =
    route === "/"
      ? []
      : [
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              {
                "@type": "ListItem",
                position: 1,
                name: "Home",
                item: data.url + "/",
              },
              {
                "@type": "ListItem",
                position: 2,
                name: title.split(" | ")[0],
                item: url,
              },
            ],
          },
        ];
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#F8F5F0"><title>${esc(title)}</title><meta name="description" content="${esc(description)}"><link rel="canonical" href="${url}">${noindex ? '<meta name="robots" content="noindex,follow">' : ""}<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:type" content="${type}"><meta property="og:url" content="${url}"><meta property="og:image" content="${data.url}/assets/media/social-card.jpg"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${data.url}/assets/media/social-card.jpg"><link rel="icon" href="/assets/favicon.svg" type="image/svg+xml"><link rel="manifest" href="/site.webmanifest"><link rel="stylesheet" href="/assets/styles.css"><script defer src="/assets/site-data.js"></script><script defer src="/assets/app.js"></script>${[...breadcrumbs, ...schema].map((s) => `<script type="application/ld+json">${json(s)}</script>`).join("")}<meta http-equiv="Content-Security-Policy" content="default-src 'self'; img-src 'self' https://*.ytimg.com https://images.fourthwall.com https://imgproxy.fourthwall.com data:; script-src 'self' https://plausible.io https://challenges.cloudflare.com; style-src 'self'; frame-src https://www.youtube-nocookie.com https://challenges.cloudflare.com; connect-src 'self' https://plausible.io; base-uri 'self'; form-action 'self'"><meta name="referrer" content="strict-origin-when-cross-origin"></head><body class="${route === "/" ? "home" : "interior"}">${header(route)}<main id="main" class="wrap">${route !== "/" ? `<div class="breadcrumbs"><a href="/">Home</a><span aria-hidden="true">/</span><span>${esc(title.split(" | ")[0])}</span></div>` : ""}${body}</main>${footer()}</body></html>`;
  const file =
    route === "/404.html" ? `${out}/404.html` : `${out}${route}index.html`;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
  if (!noindex) routes.push({ route, title });
}
const heading = (eyebrow, title, intro = "", buttons = "") =>
  `<section class="page-heading"><p class="eyebrow">${esc(eyebrow)}</p><h1>${title}</h1>${intro ? `<p class="intro">${intro}</p>` : ""}${buttons ? `<div class="button-row">${buttons}</div>` : ""}</section>`;
const dest = (name, sub, href, i, dark = false) =>
  `<a class="destination ${dark ? "dark" : ""}" href="${href}" data-track="home-${i}">${icon(i, i)}<div><h2>${name}</h2><p>${sub}</p></div>${icon("arrow", "destination-arrow")}</a>`;
const sectionHeading = (title, desc, cta, href) =>
  `<div class="section-heading"><div><h2>${title}</h2><p>${desc}</p></div>${button(cta, href, false)}</div>`;
const merchEmpty = (home = false) =>
  `<div class="merch-announcement"><div class="merch-mark" aria-hidden="true">SOOOO<br><em>CLOSEEEE.</em><span>BRAD THE FUN MAN</span></div><div><p class="eyebrow">Official merchandise</p><h${home ? "3" : "2"}>Good things in the making.</h${home ? "3" : "2"}><p>The next chapter of the shop is on its way. Follow along for drop announcements and availability.</p>${button(home ? "Visit the shop" : "Follow on Instagram", home ? "/shop/" : data.socials[2].url)}</div></div>`;
const person = {
  "@context": "https://schema.org",
  "@type": "Person",
  "@id": data.url + "/#bradley",
  name: data.name,
  alternateName: data.alias,
  url: data.url,
  image: data.url + data.portrait,
  description: data.description,
  sameAs: data.socials.map((s) => s.url),
};
page(
  "/",
  "Bradley Minnich | Official Website · Brad the Fun Man",
  data.description,
  `
<section class="hero"><div class="hero-photo">${portrait("", false)}<span class="photo-note">Brad the Fun Man. In real life.</span><svg class="doodle" viewBox="0 0 80 72" aria-hidden="true"><path d="m19 36-15-5m28-12L24 4m23 18 4-18M19 52 4 57" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg></div><div class="hero-copy"><p class="eyebrow">THE OFFICIAL HOME OF BRAD THE FUN MAN</p><h1>Official site for<br> Bradley Minnich<span class="headline-period">.</span></h1><svg class="underline" viewBox="0 0 290 20" aria-hidden="true"><path d="M3 15C80-2 202-2 287 11" fill="none" stroke="#b3a499" stroke-width="3" stroke-linecap="round"/></svg><p>${esc(data.intro)}</p></div></section>
<section class="destinations" aria-label="Find your next stop"><div class="primary-destinations">${dest("Watch", "My latest videos.", "/watch/", "youtube")}${dest("Links", "All my platforms in one place.", "/links/", "link")}${dest("Shop", "Official merch.", "/shop/", "bag")}${dest("Sponsor /<br>Partner", "Work with me.", "/partnerships/", "handshake", true)}</div><div class="secondary-destinations">${dest("Giving Back", "The causes I support.", "/giving-back/", "heart")}${dest("Real Estate", "Projects & ventures.", "/real-estate/", "home")}${dest("Contact", "Get in touch.", "/contact/", "mail")}</div></section>
<div class="social-strip"><span>Find me on social:</span>${social()}</div>
<section class="home-section" aria-label="Latest Videos">${sectionHeading("Latest Videos", "The latest uploads, challenges, and whatever else I’m up to.", "View All Videos", "/watch/")}<div class="video-grid home-videos">${videos.slice(0, 3).map(videoCard).join("") || `<p>Catch the latest on ${button("YouTube", data.socials[1].url)}.</p>`}</div><p class="source-note">From the official Bradthefunman YouTube channel · Updated ${fresh ? date(catalog.updatedAt) : "on YouTube"}</p></section>
<section class="home-section">${sectionHeading("Official Merch", "A little bit of Brad, beyond your screen.", "Shop & Drop Updates", "/shop/")}${products.length ? `<div class="product-grid">${products.slice(0, 3).map(productCard).join("")}</div>` : merchEmpty(true)}</section>
<section class="editorial-grid" aria-label="Beyond the videos"><article class="editorial-card partner-card">${icon("handshake")}<h2>Partner With Me /<br>Media Kit</h2><p>Have a brand, a campaign, or a good idea? Let’s make something people want to watch.</p>${button("View Media Kit", "/media-kit/")}</article><article class="editorial-card giving-card">${icon("heart")}<h2>Giving Back</h2><p>There’s more to a platform than the content. A home for causes and community projects worth sharing.</p>${button("Giving Back", "/giving-back/")}</article><article class="editorial-card estate-card">${icon("home")}<h2>Real Estate & Ventures</h2><p>Beyond content, I’m building in New Hampshire. Explore my real estate and entrepreneurial interests.</p>${button("Explore Projects", "/real-estate/")}</article></section>`,
  {
    schema: [
      person,
      {
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: data.name,
        url: data.url,
      },
    ],
  },
);
page(
  "/watch/",
  "Watch | Bradley Minnich",
  "Watch real Bradthefunman videos, Shorts, trick shots, challenges, and funny moments from Bradley Minnich’s official YouTube channel.",
  heading(
    "BRAD THE FUN MAN ON YOUTUBE",
    "Watch.",
    "The latest videos, viral moments, and everything in between.",
    button("Subscribe on YouTube", data.socials[1].url + "?sub_confirmation=1"),
  ) +
    `<section class="library" aria-label="Video library"><div class="library-tools"><label class="search-label">Search videos<input type="search" id="video-search" placeholder="Search titles & descriptions…" autocomplete="off"></label><label>Sort by<select id="video-sort"><option value="latest">Latest</option><option value="popular">Most popular</option></select></label></div><div class="filters" role="group" aria-label="Filter videos">${[
      ["all", "All videos"],
      ["shorts", "Shorts"],
      ["long", "Long-form"],
      ["featured", "Featured"],
    ]
      .map(
        ([v, l], i) =>
          `<button type="button" data-filter="${v}" aria-pressed="${!i}">${l}</button>`,
      )
      .join(
        "",
      )}</div><p class="source-note">${catalog.fullCatalog ? "Public uploads" : "Recent uploads"} from YouTube · ${fresh ? "Updated " + date(catalog.updatedAt) : "Catalog temporarily unavailable"}. ${catalog.fullCatalog ? "" : '<a href="https://www.youtube.com/@bradthefunman">Explore the complete channel ↗</a>'}</p><p id="video-count" class="sr-only" aria-live="polite"></p><div class="video-grid" id="video-library">${videos.map(videoCard).join("")}</div><div class="empty-state" id="video-empty" hidden><h2>No videos in this view.</h2><p>Try another filter or search term. The complete archive is on YouTube.</p>${button("Visit YouTube", data.socials[1].url)}</div><button class="button" id="load-videos" type="button" hidden>Load more videos ${icon("arrow")}</button></section>`,
);
for (const v of videos) {
  const schema = {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    name: v.title,
    description: v.description || v.title,
    thumbnailUrl: [v.thumbnail],
    uploadDate: v.publishedAt,
    url: data.url + "/watch/" + v.id + "/",
    ...(v.duration ? { duration: v.duration } : {}),
    ...(v.embeddable === false
      ? {}
      : { embedUrl: "https://www.youtube-nocookie.com/embed/" + v.id }),
    ...(v.views == null
      ? {}
      : {
          interactionStatistic: {
            "@type": "InteractionCounter",
            interactionType: { "@type": "WatchAction" },
            userInteractionCount: v.views,
          },
        }),
  };
  page(
    "/watch/" + v.id + "/",
    v.title + " · " + v.id + " | Bradley Minnich",
    `${(v.description || v.title).slice(0, 115)} Published ${date(v.publishedAt)} on Bradthefunman.`,
    `<article class="watch-detail"><div class="player ${v.format === "shorts" ? "vertical-player" : ""}" data-video-id="${v.id}">${v.embeddable === false ? `<div class="player-unavailable"><p>This video is available on YouTube.</p>${button("Watch on YouTube", "https://www.youtube.com/watch?v=" + v.id)}</div>` : `<button type="button" class="load-player" aria-label="Play ${esc(v.title)}"><img src="${esc(v.thumbnail)}" width="480" height="360" alt="${esc(v.title)}"><span class="player-label">${icon("youtube", "youtube")} Play on YouTube</span></button>`}</div><h1>${esc(v.title)}</h1><p class="meta">Published <time datetime="${v.publishedAt}">${date(v.publishedAt)}</time>${v.views == null ? "" : " · " + v.views.toLocaleString("en-US") + " views on YouTube"}${v.duration ? " · " + duration(v.duration) : ""}</p><div class="button-row">${button("Watch on YouTube", "https://www.youtube.com/watch?v=" + v.id)}${button("Subscribe", data.socials[1].url + "?sub_confirmation=1", false)}<button class="button" data-share type="button">Share ${icon("link")}</button></div><p data-share-status role="status"></p><p class="source-note">YouTube loads only when you press play. If playback is unavailable, use Watch on YouTube.</p>${v.description ? `<div class="video-description"><h2>About this video</h2><p>${esc(v.description)}</p></div>` : ""}</article><section class="home-section">${sectionHeading("Keep Watching", "More from Brad the Fun Man.", "All Videos", "/watch/")}<div class="video-grid">${videos
      .filter((x) => x.id !== v.id)
      .slice(0, 3)
      .map(videoCard)
      .join("")}</div></section>`,
    { schema: [schema] },
  );
}
const offers = data.offers.filter(
  (o) =>
    o.visible &&
    (!o.startsAt || Date.parse(o.startsAt) <= Date.now()) &&
    (!o.expiresAt || Date.parse(o.expiresAt) > Date.now()),
);
page(
  "/links/",
  "Links | Bradley Minnich · Brad the Fun Man",
  "All official Bradley Minnich social accounts, latest videos, official merch, and partnership links in one place.",
  `<section class="bio-links">${portrait("avatar", false)}<p class="eyebrow">THE OFFICIAL LINKS</p><h1>Bradley Minnich</h1><p class="alias">Brad the Fun Man</p><p>“Soooo closeeee.”<br>Don’t take the internet too seriously. All love.</p><div class="link-stack">${data.bioLinks
    .filter((l) => l.visible)
    .map(
      (l) =>
        `<a class="bio-link ${l.icon === "handshake" ? "dark" : ""}" href="${l.label === "Latest video" && videos[0] ? "/watch/" + videos[0].id + "/" : esc(l.url)}" data-track="bio-${esc(l.icon)}">${icon(l.icon, l.icon)}<span><strong>${esc(l.label)}</strong><small>${esc(l.description)}</small></span>${icon("arrow")}</a>`,
    )
    .join(
      "",
    )}</div>${offers.length ? `<section class="offers"><h2>Partner offers</h2>${offers.map((o) => `<a class="bio-link" href="${esc(o.url)}" rel="sponsored noopener" data-track="affiliate"><strong>${esc(o.brand)}</strong><span>${esc(o.description)}${o.code ? " · Code: " + esc(o.code) : ""}</span></a><p class="source-note">${esc(o.disclosure || "I may earn a commission when you use this link.")}</p>`).join("")}</section>` : ""}</section>`,
  {
    schema: [
      {
        "@context": "https://schema.org",
        "@type": "ProfilePage",
        mainEntity: person,
      },
    ],
  },
);
page(
  "/shop/",
  "Shop | Official Bradley Minnich Merchandise",
  "Official Bradley Minnich merchandise and upcoming drop announcements. Secure checkout and made-to-order fulfillment through the official hosted store.",
  heading(
    "BRADLEY MINNICH / OFFICIAL MERCH",
    "A little Brad.<br>A lot of personality.",
    "The official place for merch, new collections, and future drops.",
  ) +
    (products.length
      ? `<div class="filters" role="group" aria-label="Product categories"><button data-product-filter="all" aria-pressed="true">All products</button>${[
          ...new Set(products.map((p) => p.category)),
        ]
          .filter(Boolean)
          .map(
            (c) =>
              `<button data-product-filter="${esc(c)}" aria-pressed="false">${esc(c)}</button>`,
          )
          .join(
            "",
          )}</div><div class="product-grid">${products.map(productCard).join("")}</div>`
      : merchEmpty()) +
    `<section class="info-grid section-space"><article class="paper-card">${icon("bag")}<h2>The official store</h2><p>The hosted Fourthwall store is currently password protected. Public shopping will appear here when the catalog opens.</p><a class="text-link" href="${data.commerce.url}" rel="noopener noreferrer" target="_blank">Visit hosted store ${icon("arrow")}</a></article><article class="paper-card">${icon("mail")}<h2>Existing order?</h2><p>Use the support link in your Fourthwall order confirmation for shipping, sizing, returns, and order questions.</p><a class="text-link" href="https://fourthwall.com/contact">Fourthwall help ${icon("arrow")}</a></article></section><div class="policy-note"><h2>Shipping & returns</h2><p>For orders placed through Fourthwall, the product’s hosted checkout provides available sizes and colors, shipping destinations, costs, delivery estimates, and return terms before purchase. Your order confirmation is the best starting point for order support.</p></div>`,
);
for (const p of products) {
  const money = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: p.currency || "USD",
  }).format(p.price / 100);
  page(
    "/shop/" + p.slug + "/",
    p.name + " | Bradley Minnich",
    p.description,
    `<section class="product-detail"><div class="product-gallery">${p.images.map((src, i) => `<img src="${esc(src)}" alt="${esc(p.name)} — view ${i + 1}" width="800" height="800" ${i ? 'loading="lazy"' : ""}>`).join("")}</div><div><p class="eyebrow">${esc(p.collection || "Official merch")}</p><h1>${esc(p.name)}</h1><p class="price">${money}</p><p>${esc(p.description)}</p>${p.variants?.length ? `<h2>Available options</h2><p>${p.variants.map((v) => esc(v.title)).join(" · ")}</p>` : ""}<p>Choose size and color in the secure hosted store.</p>${button("Choose options & checkout", p.checkoutUrl)}<h2>Size guide</h2><p>${esc(p.sizeGuide || "View the size guide on the product page in the hosted store before ordering.")}</p><h2>Shipping & returns</h2><p>${esc(p.shipping || "Shipping costs, estimated delivery, and return terms are provided by the hosted store before checkout.")}</p></div></section><section class="home-section"><h2>More official merch</h2><div class="product-grid">${products
      .filter((x) => x.slug !== p.slug)
      .slice(0, 3)
      .map(productCard)
      .join("")}</div></section>`,
    {
      schema: [
        {
          "@context": "https://schema.org",
          "@type": "Product",
          name: p.name,
          image: p.images,
          description: p.description,
          offers: {
            "@type": "Offer",
            url: p.checkoutUrl,
            price: (p.price / 100).toFixed(2),
            priceCurrency: p.currency || "USD",
            availability: "https://schema.org/InStock",
          },
        },
      ],
    },
  );
}
const formats = [
  "Sponsored Instagram Reels",
  "TikTok campaigns",
  "YouTube Shorts integrations",
  "Product demonstrations & unboxings",
  "Affiliate campaigns",
  "Brand ambassadorships",
  "Long-term partnerships",
  "Custom creative campaigns",
];
const contactAction = data.contact.publicEmail
  ? "mailto:" + data.contact.publicEmail
  : data.socials[2].url;
const form = (partnership = false) =>
  `<section class="inquiry-section" id="inquire"><div><p class="eyebrow">LET’S TALK</p><h2>${partnership ? "Tell me about<br>your idea." : "Send a note."}</h2><p>${data.contact.endpoint ? "Use the form below to get in touch." : data.contact.publicEmail ? "Email me about a partnership, a project, press, or a simple hello. For business inquiries, include your company, the idea, and your timeline." : "Reach me through my official Instagram. Include your company, the idea, your timeline, and the best way to reach you."}</p>${button(data.contact.publicEmail ? data.contact.publicEmail : "Message on Instagram", contactAction)}</div>${data.contact.endpoint ? `<form action="${esc(data.contact.endpoint)}" data-contact-form><input type="hidden" name="formType" value="${partnership ? "sponsorship" : "general"}"><div class="form-grid"><label>Name<input name="name" required maxlength="120" autocomplete="name"></label><label>Email<input name="email" type="email" required maxlength="180" autocomplete="email"></label><label>Company<input name="company" maxlength="180" autocomplete="organization" ${partnership ? "required" : ""}></label><label>Website<input name="website" type="url" maxlength="240" placeholder="https://"></label><label>Inquiry type<select name="inquiryType"><option>Brand partnerships</option><option>Business opportunities</option><option>Media and press</option><option>Merchandise support</option><option>General inquiries</option></select></label>${partnership ? `<label>Partnership type<select name="collaborationType">${formats.map((f) => `<option>${f}</option>`).join("")}</select></label><label>Estimated budget<select name="budget"><option>Let’s discuss</option><option>Under $2,500</option><option>$2,500–$5,000</option><option>$5,000–$10,000</option><option>$10,000+</option></select></label><label>Campaign timeline<input name="timeline" maxlength="120"></label>` : ""}</div><label>Message<textarea name="message" required maxlength="5000" rows="6"></textarea></label><div class="honeypot" aria-hidden="true"><label>Leave this empty<input name="honeypot" tabindex="-1" autocomplete="off"></label></div><div data-turnstile></div><p class="source-note">Your inquiry is used to respond to your message. <a href="/privacy/">Privacy Policy</a>.</p><button type="submit" class="button dark">Send inquiry ${icon("arrow")}</button><p data-form-status role="status"></p></form>` : `<aside class="inquiry-aside">${icon("instagram", "instagram")}<h3>@bradleyminnich</h3><p>The verified account. The person behind the videos.</p><p class="source-note">Merchandise support: use the support link in your Fourthwall order confirmation.</p></aside>`}</section>`;
const stats = data.audienceStats.filter(
  (s) => Date.now() - Date.parse(s.verifiedAt) < 90 * 86400000,
);
const statsHtml = stats.length
  ? `<div class="stats-grid">${stats.map((s) => `<a class="stat" href="${esc(s.source)}"><strong>${esc(s.value)}</strong><span>${esc(s.label)}</span><small>Verified ${date(s.verifiedAt)}</small></a>`).join("")}<div class="stat stat-note"><h2>Let’s find the right fit.</h2><p>Current audience details and campaign examples are available on request.</p></div></div>`
  : "";
page(
  "/partnerships/",
  "Partnerships | Work With Bradley Minnich",
  "Partner with Bradley Minnich, Brad the Fun Man, on Instagram Reels, TikTok, YouTube Shorts, and long-term creative campaigns.",
  `<section class="split-heading"><div>${heading("BRANDS / CREATORS / GOOD IDEAS", "Let’s create something people actually watch.", "Short-form entertainment, a sense of humor, and room for a brand that fits. Let’s build a campaign that feels at home in the content.", button("Discuss a Partnership", "#inquire") + button("View Media Kit", "/media-kit/", false))}</div>${portrait("editorial-portrait", false)}</section>${statsHtml}<section class="section-space"><div class="section-heading"><div><h2>There’s more than one way to work together.</h2><p>A single idea or a longer collaboration. Let’s start with the fit.</p></div></div><div class="opportunity-grid">${formats.map((f, i) => `<article class="paper-card"><span class="card-number">0${i + 1}</span><h3>${esc(f)}</h3></article>`).join("")}</div></section>${data.partnerships.length ? `<section class="section-space"><h2>Selected collaborations</h2>${data.partnerships.map((p) => `<article class="paper-card"><h3>${esc(p.brand)}</h3><p>${esc(p.description)}</p>${button("View campaign", p.url, false)}</article>`).join("")}</section>` : ""}${form(true)}`,
);
page(
  "/media-kit/",
  "Media Kit | Bradley Minnich",
  "Bradley Minnich’s official media kit: creator background, official channels, content examples, partnership formats, and business inquiries.",
  heading(
    "BRADLEY MINNICH / MEDIA KIT",
    "Meet Brad the Fun Man.",
    "A New Hampshire creator making short-form entertainment, trick shots, funny fails, and the moments in between.",
    button("Download Media Kit PDF", "/assets/bradley-minnich-media-kit.pdf") +
      button("Discuss a Partnership", "/partnerships/#inquire", false),
  ) +
    statsHtml +
    `<div class="social-strip">${social()}</div><section class="section-space"><h2>Made for the feed. Built around personality.</h2><p class="intro">My content brings a lighthearted approach to sports, challenges, and everyday moments. I’m interested in brand collaborations that give people a reason to stop scrolling.</p><div class="opportunity-grid">${formats.map((f) => `<div class="paper-card"><h3>${esc(f)}</h3></div>`).join("")}</div></section><section class="home-section">${sectionHeading("A feel for the content", "Real uploads from my official YouTube channel.", "More Videos", "/watch/")}<div class="video-grid">${videos.slice(0, 3).map(videoCard).join("")}</div></section><div class="paper-card section-space"><h2>Start a conversation.</h2><p>Audience details, campaign examples, and a tailored proposal are available on request.</p>${button("Get in touch", "/contact/")}</div>`,
);
page(
  "/giving-back/",
  "Giving Back | Bradley Minnich",
  "Community, causes, and future giving-back updates from Bradley Minnich.",
  heading(
    "BEYOND THE FEED",
    "Good things are<br>worth sharing.",
    "I want this platform to be useful beyond the videos. This is a place for community projects, causes, and opportunities to help.",
  ) +
    (data.initiatives.length
      ? `<div class="info-grid">${data.initiatives.map((i) => `<article class="paper-card">${i.image ? `<img src="${esc(i.image)}" alt="${esc(i.title)}" width="600" height="400" loading="lazy">` : icon("heart")}<h2>${esc(i.title)}</h2><p>${esc(i.description)}</p>${i.date ? `<p class="meta">${esc(i.date)}</p>` : ""}${button("Visit the organization", i.url, false)}</article>`).join("")}</div>`
      : `<section class="quiet-feature">${icon("heart")}<div><h2>A little more good.</h2><p>I’ll share specific initiatives here when there’s something concrete to share. If you’re organizing a community project and think I could help, I’d like to hear about it.</p>${button("Share a Community Project", "/contact/")}</div></section>`),
);
page(
  "/real-estate/",
  "Real Estate & Ventures | Bradley Minnich",
  "Explore Bradley Minnich’s New Hampshire land, real estate, and entrepreneurial interests, with public project updates.",
  heading(
    "NEW HAMPSHIRE / IDEAS TAKING SHAPE",
    "Building beyond<br>the camera.",
    "I’m interested in what happens when an idea becomes something you can walk through. Outside of content, that means land, real estate, and entrepreneurial projects in New Hampshire.",
  ) +
    `<section class="project-grid">${data.projects.map((p) => `<article class="project-card"><div class="project-art" aria-hidden="true">${icon("home")}<span>NEW HAMPSHIRE</span></div><div><p class="eyebrow">${esc(p.location)} · ${esc(p.status)}</p><h2>${esc(p.title)}</h2><p>${esc(p.description)}</p></div></article>`).join("")}</section><section class="quiet-feature"><div><h2>A long view of place.</h2><p>Development takes planning, patience, and attention to the community around it. Project details and milestones will be shared here when they’re ready for a public update.</p>${button("Business Inquiries", "/contact/")}</div></section>`,
);
page(
  "/about/",
  "About | Bradley Minnich · Brad the Fun Man",
  "Meet Bradley Minnich, also known as Brad the Fun Man: a New Hampshire creator and entrepreneur behind short-form videos, challenges, and projects.",
  `<section class="split-heading about-heading">${portrait("editorial-portrait", false)}<div>${heading("HEY, I’M BRADLEY.", "You might know me<br>as Brad the Fun Man.")}<p>I’m Bradley Minnich, a creator and entrepreneur from New Hampshire. Online, you’ll usually find me making short-form videos, taking on a challenge, or getting “Soooo closeeee.”</p><p>I like content that leaves room for a laugh. Don’t take the internet too seriously. All love.</p><p>Beyond the camera, I’m interested in building things — from media and software to land and real estate here in New Hampshire. This site brings those parts of my world together.</p><div class="button-row">${button("Watch the Videos", "/watch/")}${button("Work With Me", "/partnerships/", false)}</div></div></section><div class="social-strip">${social()}</div><div class="info-grid section-space"><a class="paper-card" href="/giving-back/"><h2>Giving Back ${icon("arrow")}</h2><p>Community and causes beyond the content.</p></a><a class="paper-card" href="/real-estate/"><h2>Real Estate & Ventures ${icon("arrow")}</h2><p>What I’m building beyond the camera.</p></a></div>`,
  { schema: [person] },
);
page(
  "/contact/",
  "Contact | Bradley Minnich",
  "Get in touch with Bradley Minnich about brand partnerships, business opportunities, press, merchandise support, and general inquiries.",
  heading(
    "HAVE SOMETHING IN MIND?",
    "Let’s talk.",
    "A partnership, a project, or a simple hello. Find the right place to start below.",
  ) +
    `<div class="opportunity-grid">${["Brand partnerships", "Business opportunities", "Media & press", "General inquiries"].map((s, i) => `<a href="${i === 0 ? "/partnerships/#inquire" : "#inquire"}" class="paper-card"><h2>${s} ${icon("arrow")}</h2></a>`).join("")}</div>${form()}<div class="social-strip">${social()}</div>`,
);
page(
  "/privacy/",
  "Privacy Policy | Bradley Minnich",
  "How BradleyMinnich.com handles website visits, contact inquiries, analytics, and links to third-party services.",
  heading(
    "PRIVACY",
    "Your privacy matters.",
    "Last updated December 14, 2026.",
  ) +
    `<article class="prose"><h2>Website visits</h2><p>This site is hosted on GitHub Pages. GitHub may process technical information, including IP addresses, to deliver and secure the site. See <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">GitHub’s privacy statement</a>.</p><h2>Contact</h2><p>Messages sent through Instagram are handled by Meta under its privacy policy. If a website inquiry form is enabled, the information you submit is used to respond to your inquiry and is delivered through the configured email service, Resend. Don’t include sensitive personal information. Contact information is never included in analytics events.</p><h2>Videos and YouTube data</h2><p>Video information is retrieved from the official YouTube feed or YouTube Data API. Embedded YouTube players connect to YouTube only after you press play. Your interactions with YouTube are governed by the <a href="https://www.youtube.com/t/terms">YouTube Terms of Service</a> and <a href="https://policies.google.com/privacy">Google Privacy Policy</a>. You can manage Google access in <a href="https://security.google.com/settings/security/permissions">your Google account permissions</a>. This website does not request access to your private YouTube account.</p><h2>Analytics</h2><p>Optional cookieless analytics can measure page visits and clicks on site destinations, videos, social accounts, and shopping links. Analytics is currently ${data.analytics.plausibleDomain ? "enabled using Plausible" : "disabled"}. Form contents, search queries, and personal contact details are not sent to analytics. The site does not set advertising cookies or load automatic advertising scripts.</p><h2>Shopping and other links</h2><p>Checkout, payment, shipping, and order support are handled by the linked commerce provider. Its privacy and shopping policies apply. Social platforms process visits under their own policies.</p><h2>Your choices</h2><p>To ask about personal information you have provided, contact Bradley through the official contact page. Public YouTube catalog data can be corrected or removed from this website on request without changing the original YouTube upload.</p>${button("Contact Bradley", "/contact/", false)}</article>`,
);
page(
  "/terms/",
  "Terms of Use | Bradley Minnich",
  "Terms for using Bradley Minnich’s official website, videos, links, and merchandise storefront.",
  heading(
    "TERMS OF USE",
    "The everyday details.",
    "Last updated December 14, 2026.",
  ) +
    `<article class="prose"><h2>Using the site</h2><p>This is Bradley Minnich’s official website. Use the site and its content lawfully and respect the rights of creators and other visitors. Content is provided for general information and entertainment.</p><h2>Content and platforms</h2><p>Videos remain hosted on YouTube and subject to YouTube’s terms. Photos, branding, and original website content may not be used commercially without permission. Links to outside platforms are provided for convenience; those services have their own terms and policies.</p><h2>Merchandise</h2><p>Products are sold through the configured hosted store. Prices, availability, shipping, fulfillment, and returns are governed by the terms shown by that provider before checkout. No orders or payment information are collected on this website.</p><h2>Partnerships and projects</h2><p>Partnership inquiries do not create an agreement. Any collaboration is subject to a separate agreement. Real estate pages describe general interests and public project updates; they are not investment offers.</p><h2>Sponsorship disclosures</h2><p>Paid placements and affiliate offers, when present, are labeled. Bradley may earn a commission when you purchase through a disclosed affiliate link.</p><h2>Questions</h2><p>Use the official contact page to ask about these terms or permission to use content.</p>${button("Contact Bradley", "/contact/", false)}</article>`,
);
page(
  "/sitemap/",
  "Sitemap | Bradley Minnich",
  "Explore all pages of Bradley Minnich’s official website.",
  heading("FIND YOUR WAY", "Everything, in one place.") +
    `<div class="sitemap-list">${routes.map((r) => `<a href="${r.route}">${esc(r.title.split(" | ")[0])}${icon("arrow")}</a>`).join("")}</div>`,
);
page(
  "/404.html",
  "Page Not Found | Bradley Minnich",
  "This page could not be found. Explore Bradley Minnich’s official website.",
  heading(
    "SOOOO CLOSEEEE.",
    "That page got away.",
    "Let’s get you back to the good stuff.",
    button("Back Home", "/") + button("Watch Videos", "/watch/", false),
  ),
  { noindex: true },
);
const redirects = {
  "/sponsor/": "/partnerships/",
  "/collaborate/": "/partnerships/",
  "/work/": "/real-estate/",
  "/blog/": "/about/",
  "/videos/": "/watch/",
  "/merch/": "/shop/",
};
for (const [from, to] of Object.entries(redirects)) {
  const file = `${out}${from}index.html`;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(
    file,
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=${to}"><link rel="canonical" href="${data.url}${to}"><meta name="robots" content="noindex,follow"><title>Page moved | Bradley Minnich</title></head><body><p>This page has moved. <a href="${to}">Continue to Bradley Minnich’s website</a>.</p></body></html>`,
  );
}
fs.writeFileSync(
  `${out}/_redirects`,
  Object.entries(redirects)
    .map(([from, to]) => `${from} ${to} 301`)
    .join("\n"),
);
fs.writeFileSync(
  `${out}/assets/site-data.js`,
  `window.siteData = ${json({ contact: data.contact, analytics: data.analytics })};\n`,
);
const xmlEsc = esc;
fs.writeFileSync(
  `${out}/sitemap.xml`,
  `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${routes.map((r) => `<url><loc>${data.url}${xmlEsc(r.route)}</loc></url>`).join("")}</urlset>`,
);
fs.writeFileSync(
  `${out}/video-sitemap.xml`,
  `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">${videos
    .filter((v) => v.embeddable !== false)
    .map(
      (v) =>
        `<url><loc>${data.url}/watch/${v.id}/</loc><video:video><video:thumbnail_loc>${xmlEsc(v.thumbnail)}</video:thumbnail_loc><video:title>${xmlEsc(v.title)}</video:title><video:description>${xmlEsc((v.description || v.title).slice(0, 2048))}</video:description><video:player_loc>https://www.youtube-nocookie.com/embed/${v.id}</video:player_loc><video:publication_date>${v.publishedAt}</video:publication_date></video:video></url>`,
    )
    .join("")}</urlset>`,
);
fs.writeFileSync(
  `${out}/robots.txt`,
  `User-agent: *\nAllow: /\nSitemap: ${data.url}/sitemap.xml\nSitemap: ${data.url}/video-sitemap.xml\n`,
);
fs.writeFileSync(
  `${out}/build-info.json`,
  json({
    builtAt: new Date().toISOString(),
    videoCount: videos.length,
    source: catalog.source,
  }),
);
console.log(
  `Built ${routes.length} indexable pages, ${videos.length} videos, ${products.length} available products.`,
);

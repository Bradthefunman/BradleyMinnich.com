import fs from "node:fs";
import path from "node:path";
const root = "_site";
const failures = [];
const files = fs
  .readdirSync(root, { recursive: true })
  .filter((f) => f.endsWith(".html"));
const titles = new Set();
for (const file of files) {
  const html = fs.readFileSync(path.join(root, file), "utf8");
  if (html.includes('http-equiv="refresh"')) continue;
  const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
  if (!title || titles.has(title))
    failures.push(`${file}: missing or duplicate title`);
  titles.add(title);
  for (const tag of [
    '<meta name="description"',
    '<link rel="canonical"',
    '<meta property="og:image"',
    'class="skip-link"',
    "<main",
    "<nav",
    "<footer",
  ])
    if (!html.includes(tag)) failures.push(`${file}: missing ${tag}`);
  if ((html.match(/<h1(?:\s|>)/g) || []).length !== 1)
    failures.push(`${file}: expected one H1`);
  for (const m of html.matchAll(
    /<script type="application\/ld\+json">(.*?)<\/script>/g,
  )) {
    try {
      const s = JSON.parse(m[1]);
      if (!s["@type"] || !s["@context"]) throw Error();
      if (
        s["@type"] === "VideoObject" &&
        (!s.uploadDate || !s.name || !s.thumbnailUrl?.length)
      )
        throw Error();
    } catch {
      failures.push(`${file}: invalid structured data`);
    }
  }
  for (const m of html.matchAll(/(?:href|src)="([^"#]+)(?:#[^"]*)?"/g)) {
    const url = m[1].split("?")[0];
    if (!url.startsWith("/")) continue;
    const target = path.join(
      root,
      url.endsWith("/") ? url + "index.html" : url,
    );
    if (!fs.existsSync(target))
      failures.push(`${file}: broken internal reference ${url}`);
  }
  for (const img of html.matchAll(/<img\b[^>]*>/g))
    if (
      !/alt="[^"]*"/.test(img[0]) ||
      !/width="\d+"/.test(img[0]) ||
      !/height="\d+"/.test(img[0])
    )
      failures.push(`${file}: image missing alt/dimensions`);
  if (
    /bradleymminnich@gmail\.com|lorem ipsum|2\.4M views|BM Logo Tee/.test(html)
  )
    failures.push(`${file}: unapproved content`);
  if (/adsbygoogle/.test(html))
    failures.push(`${file}: automatic advertising enabled unexpectedly`);
}
const xml = fs.readFileSync(`${root}/sitemap.xml`, "utf8");
for (const route of [
  "/",
  "/watch/",
  "/links/",
  "/shop/",
  "/partnerships/",
  "/giving-back/",
  "/real-estate/",
  "/contact/",
  "/about/",
  "/media-kit/",
])
  if (!xml.includes(`<loc>https://bradleyminnich.com${route}</loc>`))
    failures.push(`Sitemap missing ${route}`);
const homepage = fs.readFileSync(`${root}/index.html`, "utf8");
if ((homepage.match(/class="destination /g) || []).length !== 7)
  failures.push("Homepage needs seven destination cards");
if (!fs.existsSync(`${root}/assets/bradley-minnich-media-kit.pdf`))
  failures.push("Media kit PDF missing");
if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}
console.log(
  `Site checks passed: ${files.length} HTML files; internal links, metadata, images, and structured data verified.`,
);

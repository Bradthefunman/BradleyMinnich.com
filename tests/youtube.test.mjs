import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
test("stale video data is excluded from HTML and sitemaps", () => {
  const original = fs.existsSync("content/videos.json")
    ? fs.readFileSync("content/videos.json", "utf8")
    : null;
  try {
    const data = {
      videos: [
        {
          id: "abcdefghijk",
          title: "Stale fixture",
          publishedAt: "2020-01-01T00:00:00Z",
          format: "unknown",
        },
      ],
    };
    data.updatedAt = "2020-01-01T00:00:00Z";
    fs.writeFileSync("content/videos.json", JSON.stringify(data));
    execFileSync("node", ["scripts/build.mjs"]);
    assert.doesNotMatch(
      fs.readFileSync("_site/video-sitemap.xml", "utf8"),
      /<video:video>/,
    );
    assert.doesNotMatch(
      fs.readFileSync("_site/watch/index.html", "utf8"),
      /data-video-card/,
    );
  } finally {
    if (original === null) fs.rmSync("content/videos.json", { force: true });
    else fs.writeFileSync("content/videos.json", original);
    execFileSync("node", ["scripts/build.mjs"]);
  }
});
test("imported catalog has unique IDs and reliable Shorts classification", () => {
  const data = fs.existsSync("content/videos.json")
    ? JSON.parse(fs.readFileSync("content/videos.json", "utf8"))
    : { videos: [] };
  assert.equal(new Set(data.videos.map((v) => v.id)).size, data.videos.length);
  for (const v of data.videos) {
    assert.match(v.id, /^[\w-]{11}$/);
    assert.ok(["shorts", "long", "unknown"].includes(v.format));
    assert.ok(Date.parse(v.publishedAt));
  }
});

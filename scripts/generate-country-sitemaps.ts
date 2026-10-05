// Regenerates every country sitemap from COUNTRY_DATA so all country x game URLs
// are submitted to Google. Run: bunx tsx scripts/generate-country-sitemaps.ts
import fs from "fs";
import path from "path";
import { COUNTRY_DATA } from "../src/utils/gameSeoConfigs";
import { getCountryAlternates } from '../src/utils/countryAlternates';
import { readPublishedBlogs } from './blogPrerender';
import { blogPath } from '../src/utils/blogContent';

const BASE = "https://www.midazbuy.com";
const codes = Object.keys(COUNTRY_DATA).map((c) => c.toLowerCase());

interface Group {
  file: string;
  build: (cc: string) => string;
  priority: string;
  changefreq: string;
}

const groups: Group[] = [
  // NOTE: /midasbuy/{cc} (country root) is an in-app redirect to the PUBG store page,
  // so it is intentionally NOT submitted; it would be 222 duplicate/thin URLs.

  { file: "sitemap_countries_pubg.xml", build: (cc) => `/midasbuy/${cc}/buy/pubgm`, priority: "1.0", changefreq: "daily" },
  { file: "sitemap_countries_wow.xml", build: (cc) => `/midasbuy/${cc}/buy/pubgm/wow`, priority: "0.9", changefreq: "daily" },
  { file: "sitemap_countries_redeem.xml", build: (cc) => `/midasbuy/${cc}/buy/pubgm/redeem`, priority: "0.8", changefreq: "weekly" },
  { file: "sitemap_countries_shop.xml", build: (cc) => `/midasbuy/${cc}/buy/pubgm/shop`, priority: "0.8", changefreq: "weekly" },
  { file: "sitemap_countries_events.xml", build: (cc) => `/midasbuy/${cc}/buy/pubgm/events`, priority: "0.7", changefreq: "daily" },
];

let total = 0;

for (const group of groups) {
  const section = group.build('us').replace('/midasbuy/us/buy/pubgm', '');
  const alternates = getCountryAlternates(section)
    .map((tag) => `    <xhtml:link rel="alternate" hreflang="${tag.hreflang}" href="${tag.href}" />`)
    .join('\n');
  const urls = codes
    .map(
      (cc) => `  <url>
    <loc>${BASE}${group.build(cc)}</loc>
${alternates}
    <changefreq>${group.changefreq}</changefreq>
    <priority>${group.priority}</priority>
  </url>`,
    )
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls}
</urlset>`;

  fs.writeFileSync(path.resolve("public", group.file), xml, "utf8");
  total += codes.length;
  console.log(`✅ ${group.file}: ${codes.length} URLs`);
}

console.log(`🌍 Total country URLs in sitemaps: ${total}`);

// Keep the existing sitemap index synchronized with generated country groups.
const blogs = readPublishedBlogs();
const sitemapFiles = [...groups.map((group) => group.file), 'sitemap_static.xml', ...(blogs.length ? ['sitemap_blogs.xml'] : [])];
if (blogs.length) {
  fs.writeFileSync(path.resolve('public/sitemap_blogs.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${blogs.map(b => `  <url>\n    <loc>${BASE}${blogPath(b)}</loc>\n  </url>`).join('\n')}\n</urlset>\n`);
  console.log(`Reviewed blog sitemap: ${blogs.length} URLs`);
}
fs.writeFileSync(path.resolve('public/sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapFiles.map((file) => `  <sitemap>\n    <loc>${BASE}/${file}</loc>\n  </sitemap>`).join('\n')}
</sitemapindex>\n`, 'utf8');

// UC price content now lives inside each country store page; no separate sitemap.


import fs from 'fs';
import path from 'path';
import { blogDirection, blogPath, blogWordCount, type BlogRecord } from '../src/utils/blogContent';

const escape = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export function readPublishedBlogs(): BlogRecord[] {
  const file = path.resolve('src/data/blogSnapshot.json');
  const blogs: BlogRecord[] = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : [];
  return blogs.filter(b => b.published && (!b.country_code || (b.editorial_status === 'reviewed' && blogWordCount(b.content, b.language || 'en') > 1000)));
}

export function prerenderBlogs(template: string, createHtml: (options: { template: string; lang: string; title: string; description: string; canonicalUrl: string; body: string; extraHead?: string }) => string) {
  const blogs = readPublishedBlogs();
  const base = 'https://www.midazbuy.com';
  const write = (route: string, html: string) => {
    const dir = path.resolve(`dist${route}`);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), html);
    fs.writeFileSync(`${dir}.html`, html);
  };
  const cleanTemplate = template.replace(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/gi, '').replace(/<link\b[^>]*hreflang=["'][^"']+["'][^>]*>/gi, '');
  for (const b of blogs) {
    const canonical = base + blogPath(b);
    const direction = blogDirection(b.language);
    const body = `<main class="bg-background text-foreground min-h-screen" lang="${escape(b.language || 'en')}" dir="${direction}"><article class="max-w-4xl mx-auto px-4 sm:px-8 py-10"><nav class="mb-8"><a href="/blogs">Midazbuy · PUBG Mobile UC Guides</a></nav><h1 class="text-3xl md:text-4xl font-bold leading-tight mb-6">${escape(b.title)}</h1><p class="text-lg leading-relaxed text-muted-foreground mb-6">${escape(b.excerpt)}</p><p class="text-sm text-muted-foreground mb-8">${escape(b.author)} · <time datetime="${escape(b.updated_at)}">${escape(b.updated_at.slice(0, 10))}</time></p>${b.featured_image_url ? `<img class="w-full aspect-video object-cover rounded-lg mb-8" src="${escape(b.featured_image_url)}" alt="${escape(b.title)}">` : ''}<div class="blog-copy prose dark:prose-invert max-w-none leading-8">${b.content}</div><nav class="border-t border-border mt-8 pt-6"><a href="/midasbuy/${escape(b.country_code || 'us')}/buy/pubgm">PUBG Mobile UC · ${escape((b.country_code || '').toUpperCase())}</a> · <a href="/blogs">All guides</a></nav></article></main>`;
    const schema = { '@context': 'https://schema.org', '@type': 'Article', headline: b.title, description: b.meta_description || b.excerpt, inLanguage: b.language, datePublished: b.created_at, dateModified: b.updated_at, author: { '@type': 'Organization', name: b.author }, publisher: { '@type': 'Organization', name: 'Midazbuy' }, mainEntityOfPage: canonical, ...(b.featured_image_url ? { image: base + b.featured_image_url } : {}) };
    const breadcrumb = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Midazbuy', item: base + '/' }, { '@type': 'ListItem', position: 2, name: 'PUBG Mobile UC Guides', item: base + '/blogs' }, { '@type': 'ListItem', position: 3, name: b.title, item: canonical }] };
    let html = createHtml({ template: cleanTemplate, lang: b.language || 'en', title: b.meta_title || b.title, description: b.meta_description || b.excerpt, canonicalUrl: canonical, body, extraHead: `<meta name="keywords" content="${escape((b.tags || []).join(', '))}"><script type="application/ld+json">${JSON.stringify(schema).replace(/</g, '\\u003c')}</script><script type="application/ld+json">${JSON.stringify(breadcrumb).replace(/</g, '\\u003c')}</script>` });
    html = html.replace(/<html\b[^>]*>/i, `<html lang="${escape(b.language || 'en')}" dir="${direction}">`).replace(/<meta\s+property="og:type"\s+content="[^"]*"\s*\/?>/i, '<meta property="og:type" content="article">');
    write(blogPath(b), html);
  }
  const body = `<main class="min-h-screen bg-background text-foreground"><section class="max-w-7xl mx-auto px-4 sm:px-8 py-10"><h1 class="text-3xl md:text-4xl font-bold mb-8">PUBG Mobile UC Guides</h1><p class="text-muted-foreground mb-8">${blogs.length} country guides</p><div class="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">${blogs.map(b => `<article class="border border-border rounded-lg p-5" lang="${escape(b.language || 'en')}" dir="${blogDirection(b.language)}"><h2 class="font-bold text-xl mb-4"><a href="${blogPath(b)}">${escape(b.title)}</a></h2><p class="text-muted-foreground leading-7">${escape(b.excerpt)}</p></article>`).join('')}</div></section></main>`;
  write('/blogs', createHtml({ template: cleanTemplate, lang: 'en', title: 'PUBG Mobile UC Guides by Country | Midazbuy', description: 'Country-specific PUBG Mobile UC guides in local languages: compare packages, check payment options and verify your player ID before topping up.', canonicalUrl: base + '/blogs', body }));
  console.log(`Prerendered ${blogs.length} reviewed blog articles and directory`);
}
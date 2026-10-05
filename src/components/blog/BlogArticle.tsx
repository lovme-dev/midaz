import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import DOMPurify from 'dompurify';
import { ArrowLeft, ArrowRight, Clock, Share2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { blogDirection, blogLabels, blogPath, blogWordCount, type BlogRecord } from '@/utils/blogContent';
import { COUNTRY_DATA } from '@/utils/gameSeoConfigs';
import { toast } from 'sonner';

export default function BlogArticle({ blog, related = [] }: { blog: BlogRecord; related?: BlogRecord[] }) {
  const language = blog.language || 'en';
  const labels = blogLabels[language] || blogLabels.en;
  const canonical = `https://www.midazbuy.com${blogPath(blog)}`;
  const country = blog.country_code ? COUNTRY_DATA[blog.country_code.toUpperCase()] : undefined;
  const { html, headings } = useMemo(() => {
    const sanitized = DOMPurify.sanitize(blog.content, { ALLOWED_TAGS: ['p', 'br', 'strong', 'em', 'a', 'ul', 'ol', 'li', 'h2', 'h3', 'blockquote', 'table', 'thead', 'tbody', 'tr', 'th', 'td'], ALLOWED_ATTR: ['href'] });
    const headings: Array<{ id: string; text: string }> = [];
    const html = sanitized.replace(/<h2>(.*?)<\/h2>/gs, (_, text: string) => {
      const id = `section-${headings.length + 1}`;
      headings.push({ id, text: text.replace(/<[^>]*>/g, '') });
      return `<h2 id="${id}">${text}</h2>`;
    });
    return { html, headings };
  }, [blog.content]);
  const count = blogWordCount(blog.content, language);
  const schema = {
    '@context': 'https://schema.org', '@type': 'Article', headline: blog.title,
    description: blog.meta_description || blog.excerpt, inLanguage: language,
    datePublished: blog.created_at, dateModified: blog.updated_at,
    author: { '@type': 'Organization', name: blog.author },
    publisher: { '@type': 'Organization', name: 'Midazbuy' },
    mainEntityOfPage: canonical,
    ...(blog.featured_image_url ? { image: blog.featured_image_url } : {}),
  };
  return <main className="bg-background text-foreground min-h-screen" lang={language} dir={blogDirection(language)}>
    <Helmet>
      <html lang={language} dir={blogDirection(language)} />
      <title>{blog.meta_title || blog.title}</title>
      <meta name="description" content={blog.meta_description || blog.excerpt} />
      <meta name="keywords" content={blog.tags?.join(', ') || ''} />
      <meta name="robots" content="index, follow" />
      <meta name="language" content={language} />
      <link rel="canonical" href={canonical} />
      <meta property="og:title" content={blog.meta_title || blog.title} />
      <meta property="og:description" content={blog.meta_description || blog.excerpt} />
      <meta property="og:type" content="article" />
      <meta property="og:url" content={canonical} />
      <meta name="twitter:card" content="summary" />
      <script type="application/ld+json">{JSON.stringify(schema)}</script>
      <script type="application/ld+json">{JSON.stringify({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Midazbuy', item: 'https://www.midazbuy.com/' }, { '@type': 'ListItem', position: 2, name: labels.back, item: 'https://www.midazbuy.com/blogs' }, { '@type': 'ListItem', position: 3, name: blog.title, item: canonical }] })}</script>
    </Helmet>
    <div className="max-w-6xl mx-auto px-4 sm:px-8 py-8 md:py-12">
      <Link to="/blogs" className="inline-flex items-center gap-2 text-muted-foreground mb-8"><ArrowLeft className="w-4 h-4" />{labels.back}</Link>
      <header className="max-w-4xl border-b border-border pb-8 mb-8">
        <div className="text-primary text-sm font-medium mb-4">PUBG MOBILE · {country?.name || 'Midazbuy'}</div>
        <h1 className="text-3xl md:text-4xl font-bold leading-tight break-words mb-5">{blog.title}</h1>
        <p className="text-lg leading-relaxed text-muted-foreground mb-6">{blog.excerpt}</p>
        <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
          <span>{blog.author}</span><time dateTime={blog.updated_at}>{new Intl.DateTimeFormat(language, { dateStyle: 'medium' }).format(new Date(blog.updated_at))}</time>
          <span className="inline-flex items-center gap-1"><Clock className="w-4 h-4" />{Math.ceil(count / 200)} {labels.minutes}</span>
          <Button variant="ghost" size="icon" aria-label="Share article" onClick={async () => { try { await navigator.clipboard.writeText(canonical); toast.success('Link copied'); } catch { toast.error('Unable to copy link'); } }}><Share2 className="w-4 h-4" /></Button>
        </div>
      </header>
      {blog.featured_image_url && <img src={blog.featured_image_url} alt={blog.title} className="w-full max-w-4xl aspect-[16/7] object-cover rounded-lg mb-10" />}
      <div className="grid lg:grid-cols-[minmax(0,1fr)_260px] gap-10">
        <article className="min-w-0 blog-copy prose dark:prose-invert prose-headings:text-foreground prose-p:text-foreground prose-li:text-foreground prose-a:text-primary max-w-none leading-8 prose-h2:scroll-mt-24 break-words" dangerouslySetInnerHTML={{ __html: html }} />
        <aside className="lg:order-last order-first min-w-0">
          <nav aria-label={labels.contents} className="lg:sticky lg:top-24 border-s border-border ps-5">
            <h2 className="font-semibold mb-4">{labels.contents}</h2>
            <ol className="space-y-3 text-sm text-muted-foreground">{headings.map(h => <li key={h.id}><a className="hover:text-primary" href={`#${h.id}`}>{h.text}</a></li>)}</ol>
            {blog.country_code && <Button asChild className="mt-6 w-full h-auto whitespace-normal text-start"><Link to={`/midasbuy/${blog.country_code}/buy/pubgm`}>{labels.store}<ArrowRight className="w-4 h-4 shrink-0 ms-2" /></Link></Button>}
          </nav>
        </aside>
      </div>
      {related.length > 0 && <section className="border-t border-border pt-8 mt-12"><h2 className="text-2xl font-bold mb-6">{labels.related}</h2><div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">{related.map(b => <Link key={b.id} to={blogPath(b)} className="border border-border rounded-lg p-5 hover:border-primary"><h3 className="font-semibold mb-3" lang={b.language || 'en'}>{b.title}</h3><p className="text-muted-foreground text-sm line-clamp-3">{b.excerpt}</p></Link>)}</div></section>}
    </div>
  </main>;
}
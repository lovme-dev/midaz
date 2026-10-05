import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Search, ArrowUpRight, Clock } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import snapshot from '@/data/blogSnapshot.json';
import { blogDirection, blogPath, blogWordCount, type BlogRecord } from '@/utils/blogContent';
import { COUNTRY_DATA } from '@/utils/gameSeoConfigs';

export default function BlogsPage() {
  const [blogs, setBlogs] = useState<BlogRecord[]>(snapshot as BlogRecord[]);
  const [query, setQuery] = useState('');
  const [language, setLanguage] = useState('all');
  const [visible, setVisible] = useState(18);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    supabase.from('blogs').select('*').eq('published', true).order('created_at', { ascending: false }).then(({ data, error }) => {
      if (error) { setFailed(true); return; }
      const records = new Map((snapshot as BlogRecord[]).map(b => [b.slug, b]));
      (data || []).forEach(b => records.set(b.slug, b as BlogRecord));
      setBlogs([...records.values()]);
    });
  }, []);
  const filtered = blogs.filter(b => (language === 'all' || b.language === language) && `${b.title} ${b.excerpt} ${b.country_code} ${b.country_code ? COUNTRY_DATA[b.country_code.toUpperCase()]?.name : ''}`.toLocaleLowerCase().includes(query.toLocaleLowerCase()));
  const languages = [...new Set(blogs.map(b => b.language || 'en'))].sort();
  return <main className="min-h-screen bg-background text-foreground">
    <Helmet><title>PUBG Mobile UC Guides by Country | Midazbuy</title><meta name="description" content="Country-specific PUBG Mobile UC guides in local languages: compare packages, check payment options and learn how to verify your player ID before topping up." /><link rel="canonical" href="https://www.midazbuy.com/blogs" /><meta property="og:title" content="PUBG Mobile UC Guides by Country | Midazbuy" /><meta property="og:description" content="Local-language UC buying guides, package comparisons and payment safety." /><meta property="og:url" content="https://www.midazbuy.com/blogs" /><meta property="og:type" content="website" /><meta name="robots" content="index, follow" /></Helmet>
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-10 md:py-16">
      <header className="border-b border-border pb-8 mb-8"><p className="text-primary text-sm font-semibold mb-4">MIDAZBUY JOURNAL</p><h1 className="text-3xl md:text-4xl font-bold mb-4">PUBG Mobile UC Guides</h1><p className="text-muted-foreground text-lg">{blogs.length} articles · {languages.length} languages</p></header>
      <div className="flex flex-col sm:flex-row gap-4 mb-8"><div className="relative flex-1"><Search className="absolute start-3 top-3 w-4 h-4 text-muted-foreground" /><Input aria-label="Search country or article" placeholder="Search country or article" className="ps-10" value={query} onChange={e => { setQuery(e.target.value); setVisible(18); }} /></div><select aria-label="Article language" className="bg-background border border-input rounded-md px-3 h-10 text-foreground sm:w-56" value={language} onChange={e => { setLanguage(e.target.value); setVisible(18); }}><option value="all">All languages</option>{languages.map(l => <option key={l} value={l}>{new Intl.DisplayNames(['en'], { type: 'language' }).of(l) || l}</option>)}</select></div>
      {failed && blogs.length === 0 && <p role="alert" className="text-destructive">Articles could not be loaded. Please try again.</p>}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">{filtered.slice(0, visible).map(b => <article key={b.slug} className="border border-border rounded-lg overflow-hidden bg-card flex flex-col">
        {b.featured_image_url && <Link to={blogPath(b)} tabIndex={-1} aria-hidden="true"><img src={b.featured_image_url} alt="" loading="lazy" className="w-full aspect-video object-cover" /></Link>}
        <div className="p-5 flex flex-col flex-1"><div className="flex justify-between text-xs text-muted-foreground mb-4"><span>{b.country_code ? COUNTRY_DATA[b.country_code.toUpperCase()]?.name : 'PUBG Mobile'}</span><span>{new Intl.DisplayNames(['en'], { type: 'language' }).of(b.language || 'en')}</span></div><div lang={b.language || 'en'} dir={blogDirection(b.language)}><h2 className="font-bold text-xl leading-relaxed mb-3"><Link to={blogPath(b)} className="hover:text-primary">{b.title}</Link></h2><p className="text-muted-foreground line-clamp-3 text-sm leading-7">{b.excerpt}</p></div><div className="mt-auto pt-5 flex justify-between items-center border-t border-border text-xs text-muted-foreground"><span className="inline-flex gap-1 items-center"><Clock className="w-3 h-3" />{Math.ceil(blogWordCount(b.content, b.language || 'en') / 200)} min</span><Link to={blogPath(b)} aria-label={b.title} className="text-primary"><ArrowUpRight className="w-5 h-5" /></Link></div></div>
      </article>)}</div>
      {filtered.length === 0 && <p className="text-muted-foreground py-12 text-center">No articles found.</p>}
      {filtered.length > visible && <div className="text-center mt-8"><Button variant="outline" onClick={() => setVisible(v => v + 18)}>More articles</Button></div>}
    </div>
  </main>;
}

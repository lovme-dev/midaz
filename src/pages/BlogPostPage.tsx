import { useEffect, useState } from 'react';
import { Link, useParams, Navigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { supabase } from '@/integrations/supabase/client';
import snapshot from '@/data/blogSnapshot.json';
import BlogArticle from '@/components/blog/BlogArticle';
import { blogPath, blogWordCount, type BlogRecord } from '@/utils/blogContent';

export default function BlogPostPage() {
  const { slug, countryCode } = useParams();
  const initial = (snapshot as BlogRecord[]).find(b => b.slug === slug && (!countryCode || b.country_code === countryCode));
  const [blog, setBlog] = useState<BlogRecord | undefined>(initial);
  const [loading, setLoading] = useState(!initial);
  const [error, setError] = useState(false);
  useEffect(() => {
    setBlog((snapshot as BlogRecord[]).find(b => b.slug === slug && (!countryCode || b.country_code === countryCode)));
    setError(false);
    setLoading(true);
    let cancelled = false;
    let request = supabase.from('blogs').select('*').eq('slug', slug || '').eq('published', true);
    if (countryCode) request = request.eq('country_code', countryCode);
    request.maybeSingle().then(({ data, error }) => {
      if (cancelled) return;
      if (!error) setBlog(data && (!data.country_code || (data.editorial_status === 'reviewed' && blogWordCount(data.content, data.language || 'en') > 1000)) ? data as BlogRecord : undefined);
      if (error) setError(true);
      setLoading(false);
    });
    return () => { cancelled = true; };
  }, [slug, countryCode]);
  if (blog) {
    if (blog.country_code && !countryCode) return <Navigate to={blogPath(blog)} replace />;
    return <BlogArticle blog={blog} related={(snapshot as BlogRecord[]).filter(b => b.slug !== blog.slug && b.language === blog.language).slice(0, 3)} />;
  }
  if (loading) return <main className="max-w-4xl mx-auto p-8 animate-pulse"><div className="h-10 bg-muted mb-6" /><div className="h-80 bg-muted" /></main>;
  return <main className="min-h-screen bg-background text-foreground p-8"><Helmet><title>Article not found | Midazbuy</title><meta name="robots" content="noindex, follow" /></Helmet><h1 className="text-2xl font-bold mb-4">{error ? 'Unable to load article' : 'Article not found'}</h1><Link to="/blogs" className="text-primary">All guides</Link></main>;
}
